'use client';

import { useId, useState } from 'react';

import { AGREEMENT_REJECTED_MESSAGE } from '@/api/shared/agreement';
import { ResponsiveOverlay } from '@/ui/components/BottomSheet/ResponsiveOverlay';
import { Button } from '@/ui/components/Button/Button';
import { Checkbox } from '@/ui/components/Checkbox/Checkbox';
import { Input } from '@/ui/components/Input/Input';
import * as field from '@/ui/components/Input/Input.css';
import { Divider } from '@/ui/primitives/Divider';
import { Flex } from '@/ui/primitives/Flex';
import { Txt } from '@/ui/primitives/Txt';
import { colors } from '@/ui/theme/colors';

import { AUTH_FAILURE_MESSAGE } from '../model/auth-outcome';
import { isLeavingAfterLogin } from '../model/finish-login';
import {
  KAKAO_EMAIL_REQUIRED_MESSAGE,
  NAME_LENGTH_MESSAGE,
  PHONE_FORMAT_MESSAGE,
  PHONE_INVALID_MESSAGE,
  type RegisterField,
  type RegisterFieldError,
} from '../model/register-form';
import type { RegisterForm, RegisterSubmitError } from '../model/useRegisterForm';
import * as s from './RegisterOverlay.css';

const SUBMIT_ERROR_MESSAGE: Record<RegisterSubmitError, string> = {
  invalid: '입력한 정보를 확인해 주세요.',
  agreement: AGREEMENT_REJECTED_MESSAGE,
  // 이메일 칸 아래 안내가 답이라 바닥 문구는 두지 않는다(`emailConsentRequired`)
  emailConsent: KAKAO_EMAIL_REQUIRED_MESSAGE,
  ...AUTH_FAILURE_MESSAGE,
};

/** 카카오 재동의 링크를 못 받았을 때(5xx · 네트워크) */
const RECONSENT_FAILED_MESSAGE = '카카오로 이동하지 못했어요. 다시 시도해 주세요.';

/** 칸 오류 문구. `required`는 칸마다(문구 잠정 — implementation-log P4b-V 결정) */
function fieldErrorMessage(field: RegisterField, error: RegisterFieldError | undefined) {
  switch (error) {
    case undefined:
      return undefined;
    case 'nameLength':
    case 'nameInvalid':
      return NAME_LENGTH_MESSAGE;
    case 'phoneFormat':
      return PHONE_FORMAT_MESSAGE;
    case 'phoneInvalid':
      return PHONE_INVALID_MESSAGE;
    case 'required':
      // 이메일은 읽기 전용이라 `required`가 나지 않는다 — 비면 이메일 동의 안내(`emailConsentRequired`)가 대신
      return '이름을 입력해 주세요';
  }
}

export type RegisterOverlayProps = {
  form: RegisterForm;
  /** 가입을 그만둠(닫기 버튼·Esc·뒤로가기). 제출 중에는 버튼·Esc로 닫히지 않는다(뒤로가기는 그만둠 — 성공 뒤 `finishLogin`의 뒤로는 빼고) */
  onCancel: () => void;
};

/**
 * 회원가입 오버레이(콜백에서 신규 사용자) — **디자인 없음**(GUI·와이어 모두 없음, design-requests Q25). DS 컴포넌트로만:
 * ResponsiveOverlay(모바일 바텀시트 · PC 모달) + Input 3칸 + Checkbox 동의 + 검정 버튼.
 * 열림은 훅 상태(`status === 'register'`)가 원본이라 `overlay.open`이 아니라 선언형으로 연다(patterns §6 — URL로 여는 오버레이와 같은
 * 이유: 상태가 바뀔 때마다 폼을 다시 그려야 한다). 뒤로가기로 닫히는 것은 ResponsiveOverlay가 맡는다.
 *
 * 동의 문구는 L(P4b-L)의 것 그대로다 — 바꾸면 `AGREEMENT_VERSION`을 올린다. 만 14세 칸(legal-copy B-3 "만 14세 이상입니다", 약관 제7조①)은
 * 2026-11-01 붙였다(`form.consentFields.ageOver14` — 백엔드 #905 1-1 출시 전 필수. 디자인 Q42 답 전이라 v1 순서대로 이용약관 위에 DS Checkbox로,
 * 디자인이 오면 옮긴다). 서버가 동의를 거절하면(`Agreement_400_1`) 체크가 모두 풀리고 안내가 동의 묶음에 이어진다.
 * 약관 링크는 새 탭 — 이 탭을 떠나면 메모리의 카카오 토큰과 입력이 사라진다.
 * 칸 오류는 그 칸을 떠난 뒤부터 보인다. 서버가 거절한 이름 · 전화번호(`nameInvalid` · `phoneInvalid`)는 바로 보인다.
 * 카카오 닉네임이 2~7자가 아니면 이름 오류는 처음부터 보인다(#274 — 버튼만 막히고 이유를 모르는 일이 없게). 이름 칸에 `maxLength`를 두지
 * 않는다: 긴 닉네임이 채워진 채로는 글자를 바꿔 넣을 수 없고, 붙여넣은 긴 이름이 말없이 잘린다(🤖 Claude 판단).
 * 이메일은 **읽기 전용**(카카오 이메일 그대로 — 서버가 id_token 이메일만 저장, Frontend #444 · Backend #991). 비었거나 서버가 `USER_400_9`로
 * 거절하면 칸 아래 안내 + [카카오에서 이메일 동의하기](카카오 동의 화면으로 다시). 🤖 Claude 판단(Q311 — 디자인 없음): 칸은 그대로 두고
 * `readOnly` + 도움말, 안내는 칸 오류 자리, 버튼은 DS Button secondary. 되돌리려면 이메일 Input을 지우고 안내만 남긴다.
 */
export function RegisterOverlay({ form, onCancel }: RegisterOverlayProps) {
  const formId = useId();
  const errorId = useId();
  const [touched, setTouched] = useState<Partial<Record<RegisterField, boolean>>>({});
  const touch = (field: RegisterField) => () => setTouched((t) => ({ ...t, [field]: true }));
  const show = (field: RegisterField) => {
    const error = form.errors[field];
    const visible =
      touched[field] ||
      error === 'nameInvalid' ||
      error === 'phoneInvalid' ||
      (field === 'name' && form.prefilledNameInvalid);
    return visible ? fieldErrorMessage(field, error) : undefined;
  };

  return (
    <ResponsiveOverlay
      open
      onOpenChange={(open) => {
        // 가입 성공 뒤 `finishLogin`이 오버레이 기록을 뒤로 소비하는 popstate는 그만두기가 아니다. 사용자의 뒤로가기는
        // 제출 중에도 그만두기 — 막으면 기록만 빠진 채 창이 남아, 가입이 실패한 뒤 뒤로가기가 창을 닫지 못한다(tap-review #549)
        if (!open && !isLeavingAfterLogin()) onCancel();
      }}
      dismissible={!form.submitting}
      holdBack={false}
      title="회원가입"
      footer={
        <Flex direction="column" gap={3} fullWidth>
          {form.error && form.error !== 'emailConsent' && (
            <div role="alert" id={errorId}>
              <Txt as="p" typography="bodyMd" color={colors.textDangerLabel} align="center">
                {SUBMIT_ERROR_MESSAGE[form.error]}
              </Txt>
            </div>
          )}
          <Button
            type="submit"
            form={formId}
            variant="dark"
            size="lg"
            fullWidth
            disabled={!form.canSubmit}
            loading={form.submitting}
          >
            동의하고 시작하기
          </Button>
        </Flex>
      }
    >
      <form
        id={formId}
        noValidate
        className={s.form}
        onSubmit={(e) => {
          e.preventDefault();
          void form.submit();
        }}
      >
        <Input
          name="name"
          label="이름"
          required
          autoComplete="name"
          value={form.values.name}
          onChange={(e) => form.setValue('name', e.target.value)}
          onBlur={touch('name')}
          error={show('name')}
        />
        <Flex direction="column" gap={2}>
          <Input
            name="email"
            type="email"
            label="이메일"
            readOnly
            value={form.values.email}
            helper={form.emailConsentRequired ? undefined : '카카오 계정 이메일로 가입해요'}
            error={form.emailConsentRequired ? KAKAO_EMAIL_REQUIRED_MESSAGE : undefined}
          />
          {form.emailConsentRequired && (
            <Flex direction="column" gap={1}>
              <Button
                type="button"
                variant="secondary"
                size="md"
                fullWidth
                loading={form.reconsent === 'starting'}
                disabled={form.submitting}
                onClick={() => void form.reconsentEmail()}
              >
                카카오에서 이메일 동의하기
              </Button>
              {form.reconsent === 'failed' && (
                <p role="alert">
                  <Txt typography="bodySm" color={colors.textDangerLabel}>
                    {RECONSENT_FAILED_MESSAGE}
                  </Txt>
                </p>
              )}
            </Flex>
          )}
        </Flex>
        <Input
          name="phoneNumber"
          type="tel"
          inputMode="numeric"
          label="전화번호"
          autoComplete="tel-national"
          placeholder="010-1234-5678"
          value={form.values.phoneNumber}
          onChange={(e) => form.setValue('phoneNumber', e.target.value)}
          onBlur={touch('phoneNumber')}
          error={show('phoneNumber')}
        />

        <fieldset
          className={s.consents}
          aria-describedby={form.error === 'agreement' ? errorId : undefined}
        >
          <legend className={`${field.label} ${s.legend}`}>약관 동의</legend>
          <Checkbox
            label="전체 동의"
            checked={form.allAgreed}
            onCheckedChange={form.setAllConsents}
          />
          <Divider />
          {form.consentFields.ageOver14 && (
            <Checkbox
              label="(필수) 만 14세 이상입니다"
              checked={form.consents.ageOver14}
              onCheckedChange={(v) => form.setConsent('ageOver14', v)}
            />
          )}
          <Checkbox
            label={
              <span>
                (필수){' '}
                <a href="/meta/term" target="_blank" rel="noopener noreferrer" className={s.link}>
                  서비스 이용약관
                </a>{' '}
                동의
              </span>
            }
            checked={form.consents.terms}
            onCheckedChange={(v) => form.setConsent('terms', v)}
          />
          <Checkbox
            label={
              <span>
                (필수){' '}
                <a
                  href="/meta/privacy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={s.link}
                >
                  개인정보 처리방침
                </a>{' '}
                동의
              </span>
            }
            checked={form.consents.privacy}
            onCheckedChange={(v) => form.setConsent('privacy', v)}
          />
          <Checkbox
            label="(선택) 마케팅 정보 수신 동의"
            checked={form.consents.marketing}
            onCheckedChange={(v) => form.setConsent('marketing', v)}
          />
        </fieldset>
      </form>
    </ResponsiveOverlay>
  );
}
