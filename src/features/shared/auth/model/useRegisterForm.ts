'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { loginWithKakao, registerWithKakao } from '@/api/auth/calls';
import type { KakaoProfile } from '@/api/auth/schema';
import { errorMessageOf, notifyError } from '@/api/error-toast';
import { trackErrorShown } from '@/api/error-tracking';
import { getErrorCode, getErrorStatus, isUncertainChange } from '@/api/errors';
import { AGREEMENT_REJECTED_CODE } from '@/api/shared/agreement';
import { log } from '@/utils/log';

import { classifyAuthFailure } from './auth-outcome';
import { finishLogin } from './finish-login';
import { startKakaoEmailConsent } from './kakao-email-consent';
import {
  AGE_OVER_14_FIELD,
  canSubmitRegister,
  formatPhoneInput,
  hasAllConsents,
  hasRequiredConsents,
  initialRegisterValues,
  KAKAO_EMAIL_REQUIRED_CODE,
  NAME_INVALID_CODE,
  NO_CONSENTS,
  PHONE_INVALID_CODE,
  type RegisterConsent,
  type RegisterConsents,
  type RegisterEditableField,
  type RegisterErrors,
  type RegisterValues,
  toRegisterBody,
  validateRegister,
  withAllConsents,
} from './register-form';

/** 가입에 필요한 것 — 카카오 콜백(`useKakaoCallback`)이 신규 사용자로 판정하면 넘긴다 */
export type RegisterInput = { idToken: string; profile: KakaoProfile };

/**
 * 제출 실패 뒤 화면에 남는 상태. 그 밖 실패(검증 · 동의 거절 `Agreement_400_1` · 5xx · 네트워크 · 카카오 id 토큰 만료)는 토스트로만 알린다.
 * (400 `USER_400_2` 무효 전화번호 · `USER_400_10` 닉네임 길이는 칸 오류 `phoneInvalid` · `nameInvalid`다 — 백엔드 #896 · #1070)
 * - `suspended` — 이미 가입한 정지 계정(`USER_400_1` → 로그인 → `USER_403_1`)
 * - `emailConsent` — 카카오 id_token에 이메일이 없다(400 `USER_400_9` — Backend #991). 같은 토큰으로는 다시 내도 같다 —
 *   카카오 이메일 동의를 다시 받는다(`reconsentEmail`)
 */
export type RegisterSubmitError = 'suspended' | 'emailConsent';

/** 카카오 이메일 재동의 이동 — `starting`이면 버튼을 막고, `failed`면 링크를 못 받음(다시 누를 수 있다) */
export type EmailReconsentState = 'idle' | 'starting' | 'failed';

const ALREADY_REGISTERED = 'USER_400_1';

const EMPTY_VALUES: RegisterValues = { name: '', email: '', phoneNumber: '' };

/**
 * 회원가입 폼 상태(5b `POST /oauth/kakao/register`). 값·동의·제출·에러만 돌려주고 오버레이를 열고 닫지 않는다(V).
 * 값은 카카오 프로필로 채워 시작한다. 성공하면 로그인과 같이 `finishLogin()`(세션 표시 + 돌아올 곳으로 하드 이동).
 * 이미 가입한 사람(`USER_400_1` — 두 번 누름, 다른 탭에서 먼저 가입)이면 같은 id 토큰으로 로그인한다.
 */
export function useRegisterForm(input: RegisterInput | null) {
  const [values, setValues] = useState<RegisterValues>(EMPTY_VALUES);
  const [consents, setConsents] = useState<RegisterConsents>(NO_CONSENTS);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<RegisterSubmitError | null>(null);
  /** 서버가 `USER_400_2`로 거절한 전화번호 — 칸 값이 이것과 같은 동안 칸 오류 `phoneInvalid` */
  const [rejectedPhone, setRejectedPhone] = useState<string | null>(null);
  /** 서버가 `USER_400_10`으로 거절한 이름 — 칸 값이 이것과 같은 동안 칸 오류 `nameInvalid` */
  const [rejectedName, setRejectedName] = useState<string | null>(null);
  const [reconsent, setReconsent] = useState<EmailReconsentState>('idle');
  // 카카오에서 뒤로 와 이 화면이 bfcache로 복원되면 `starting`에 멈춰 있지 않게 `idle`로 돌린다(`useKakaoLogin`과 같다)
  useEffect(() => {
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) setReconsent('idle');
    };
    window.addEventListener('pageshow', onPageShow);
    return () => window.removeEventListener('pageshow', onPageShow);
  }, []);
  const inflight = useRef(false);
  // 끊긴 가입 요청 — 서버에는 가입됐을 수 있다. 다시 눌러 "이미 가입"이면 방금 가입한 것이다
  const lost = useRef(false);

  // 입력(카카오 프로필)이 처음 오거나 바뀌면 폼을 새로 채운다(렌더 중 상태 조정 — effect를 쓰지 않는다)
  const [filledFor, setFilledFor] = useState<RegisterInput | null>(null);
  if (input !== filledFor) {
    setFilledFor(input);
    setValues(input ? initialRegisterValues(input.profile) : EMPTY_VALUES);
    setConsents(NO_CONSENTS);
    setError(null);
    setRejectedPhone(null);
    setRejectedName(null);
    setReconsent('idle');
  }

  /**
   * 전화번호는 입력하는 대로 `010-XXXX-XXXX` 모양으로 하이픈을 넣는다(`formatPhoneInput`, 사용자 결정 2026-10-31).
   * 이메일은 고칠 수 없다 — 서버가 카카오 이메일만 저장한다(Frontend #444)
   */
  const setValue = useCallback((field: RegisterEditableField, value: string) => {
    setValues((v) => ({
      ...v,
      [field]: field === 'phoneNumber' ? formatPhoneInput(value) : value,
    }));
  }, []);
  const setConsent = useCallback((key: RegisterConsent, value: boolean) => {
    setConsents((c) => ({ ...c, [key]: value }));
  }, []);
  /** "전체 동의" — 화면에 있는 항목만, 선택 항목까지 모두(칸 없는 만 14세는 건드리지 않는다 — `AGE_OVER_14_FIELD`) */
  const setAllConsents = useCallback((value: boolean) => {
    setConsents((c) => withAllConsents(c, value));
  }, []);

  const errors = useMemo<RegisterErrors>(() => {
    const all = validateRegister(values);
    if (!all.name && values.name.trim() === rejectedName) all.name = 'nameInvalid';
    if (!all.phoneNumber && values.phoneNumber.trim() === rejectedPhone) {
      all.phoneNumber = 'phoneInvalid';
    }
    return all;
  }, [values, rejectedName, rejectedPhone]);
  // 서버가 거절한 이름 · 번호 그대로는 다시 내지 않는다(같은 400이 난다)
  const valueRejected = errors.name === 'nameInvalid' || errors.phoneNumber === 'phoneInvalid';
  /** 미리 채운 카카오 닉네임이 2~7자가 아닌지 — 건드리지 않아도 이유를 처음부터 보인다(#274) */
  const prefilledNameInvalid = useMemo(
    () =>
      input !== null &&
      validateRegister(initialRegisterValues(input.profile)).name === 'nameLength',
    [input],
  );
  /**
   * 카카오 이메일 제공 동의가 필요한지 — 카카오 프로필 이메일이 비었거나(보내기 전에 안다 — #991 전 서버는 빈 이메일을 400 `BAD_REQUEST`로,
   * 뒤 서버는 `USER_400_9`로 거절한다) 서버가 `USER_400_9`로 거절했다. 이메일 칸을 고칠 수 없어 제출이 아니라 재동의가 답이다
   */
  const emailConsentRequired = values.email.trim() === '' || error === 'emailConsent';
  const canSubmit =
    canSubmitRegister(values, consents) && !valueRejected && !emailConsentRequired && !submitting;

  const submit = useCallback(async () => {
    if (
      !input ||
      inflight.current ||
      !canSubmitRegister(values, consents) ||
      valueRejected ||
      emailConsentRequired
    )
      return;
    inflight.current = true;
    setSubmitting(true);
    setError(null);
    let event: 'login' | 'sign_up' = 'sign_up';
    try {
      try {
        await registerWithKakao(
          toRegisterBody({
            idToken: input.idToken,
            values,
            consents,
            profileImage: input.profile.profileImage,
          }),
        );
      } catch (e) {
        if (isUncertainChange(e)) lost.current = true;
        if (getErrorCode(e) !== ALREADY_REGISTERED) throw e;
        await loginWithKakao(input.idToken);
        if (!lost.current) event = 'login';
      }
      // 이동하는 동안 submitting을 유지해 다시 누를 수 없게 둔다
      finishLogin(event);
    } catch (e) {
      inflight.current = false;
      setSubmitting(false);
      // 칸 오류 · 창 안 안내로 보이는 실패도 센다
      trackErrorShown(e);
      log('warn', 'auth.register_failed', { status: getErrorStatus(e), code: getErrorCode(e) });
      if (getErrorCode(e) === PHONE_INVALID_CODE) {
        setRejectedPhone(values.phoneNumber.trim());
        return;
      }
      if (getErrorCode(e) === NAME_INVALID_CODE) {
        setRejectedName(values.name.trim());
        return;
      }
      if (getErrorCode(e) === KAKAO_EMAIL_REQUIRED_CODE) {
        setError('emailConsent');
        return;
      }
      if (getErrorCode(e) === AGREEMENT_REJECTED_CODE) {
        // 지금 보이는 문구로 다시 동의받는다 — 체크해 둔 것을 모두 푼다(버튼이 다시 막힌다)
        setConsents(NO_CONSENTS);
      }
      if (classifyAuthFailure(e) === 'suspended') {
        setError('suspended');
        return;
      }
      // 로그인 전이라 401도 알린다(`toastError`는 세션 상실을 알리지 않는다)
      notifyError(errorMessageOf(e), `mutation:${getErrorCode(e) ?? 'UNKNOWN'}`);
    }
  }, [input, values, consents, valueRejected, emailConsentRequired]);

  /** 카카오 이메일 동의 화면으로 다시(`USER_400_9` 안내의 버튼). 이동하는 동안 `starting`을 유지한다 */
  const reconsentEmail = useCallback(async () => {
    if (reconsent === 'starting') return;
    setReconsent('starting');
    try {
      await startKakaoEmailConsent();
    } catch (e) {
      trackErrorShown(e);
      log('warn', 'auth.kakao_email_reconsent_failed', {
        status: getErrorStatus(e),
        code: getErrorCode(e),
      });
      setReconsent('failed');
    }
  }, [reconsent]);

  return {
    values,
    setValue,
    consents,
    setConsent,
    setAllConsents,
    /** 동의 칸 플래그 — `ageOver14`: 만 14세 확인 칸을 그리는지(2026-11-01 켬 — 위치는 Q42 답 전 잠정). 켜지면 필수 */
    consentFields: { ageOver14: AGE_OVER_14_FIELD },
    /** 필수 동의를 마쳤는지 */
    requiredAgreed: hasRequiredConsents(consents),
    /** 선택까지 모두 동의했는지("전체 동의" 체크 표시) */
    allAgreed: hasAllConsents(consents),
    /** 지금 값의 칸 오류(서버가 거절한 `nameInvalid` · `phoneInvalid` 포함). 언제 보여 줄지는 화면이 정한다 */
    errors,
    prefilledNameInvalid,
    canSubmit,
    submitting,
    error,
    submit,
    /** 카카오 이메일 제공 동의가 필요한지(프로필 이메일이 비었거나 `USER_400_9`) — 화면은 안내 + [카카오에서 이메일 동의하기] */
    emailConsentRequired,
    reconsent,
    reconsentEmail,
  };
}

export type RegisterForm = ReturnType<typeof useRegisterForm>;
