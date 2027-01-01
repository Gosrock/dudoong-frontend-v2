'use client';

import { useId } from 'react';

import { HOST_INTRODUCE_MAX, HOST_NAME_MAX } from '@/api/host/schema';
import { isCreateHostFilled } from '@/features/hosting/shared/model/create-host-form';
import { hostContactMaxLength } from '@/features/hosting/shared/model/host-fields';
import type { useCreateHost } from '@/features/hosting/shared/model/useCreateHost';
import { ContactRows } from '@/features/hosting/shared/ui/ContactRows';
import { EditorBottomBar, FieldError, FormSection } from '@/features/hosting/shared/ui/EditorParts';
import { Button } from '@/ui/components/Button/Button';
import { Input } from '@/ui/components/Input/Input';
import { Icon } from '@/ui/icons/Icon';
import { Txt } from '@/ui/primitives/Txt';
import { colors } from '@/ui/theme/colors';

import * as s from './CreateHostForm.css';
import * as frame from './CreatePageFrame.css';

/** 유형을 고르기 전 값 칸 견본(GUI `467:3325` — 처음 줄은 이메일 견본) */
const CONTACT_EMPTY_PLACEHOLDER = 'example@dudoong.com';

/** 연락처 제목 안내 — 모바일은 제목 옆 괄호(`61:3484`), PC는 제목 아래 줄(`2331:55337`) */
const CONTACT_NOTE = '호스트 홈에 보이는 정보예요';

/**
 * 새 호스트 만들기 폼 — GUI `61:3484`(공연준비_홈_새 호스트 만들기_모바일, Design Sync #427). 간편 공연 만들기 Step1 안의 같은 폼
 * (`41:2343` · `2252:36353`)도 이것을 쓴다 — 머리(← · 진행 막대)는 부르는 쪽이 그린다.
 *
 * 모바일(Design Sync #825 `61:3484` · `2769:100857` · `2783:110000`)은 밑줄 칸(라벨 14 · 글자 20) · 연락처 유형은 바텀시트 · [+ 추가] medium,
 * 독립 화면 제목 24/700 + 12 + 안내 16. 간편 공연 만들기 안은 같은 칸에 제목 20 · 안내 14 그대로(`41:2343`). 아래는 PC 값이다.
 *
 * 제목 "새 호스트 만들기" 20/700 + 4 + 안내 14 → 24 → 묶음(위아래 16, 제목 ↔ 칸 12) 셋: 호스트 이름*(글자 수 0/15) · 소개글(한 줄 DS
 * `input Field`, 0/255) · 호스트 대표 연락처*(안내 + DS `dropdown` 116 "유형 선택" + 8 + `input Field` + 여러 줄이면 ✕ — Design Sync #494 · #495).
 * [+ 문의처 추가](DS Button primary 2 small, `2314:47604`). 아래 고정 바 DS Button Primary Large 342×56(위아래 36), PC는 독립 화면 md 342×48
 * (`2331:55348`) · 간편 공연 만들기 안 Large(`2332:4390`). 버튼은 이름 · 연락처 값이 비면 Disabled, 형식 오류는 누른 뒤 칸 아래에(`attempted`).
 * PC(Design Sync #513 `2331:55316` · `2332:4048`)는 칸 520 · 연락처 116 + 8 + 396(+ 8 + ✕ 24).
 */
export function CreateHostForm({
  host,
  submitLabel,
  titleAs = 'h2',
  desktopButton = 'large',
}: {
  host: ReturnType<typeof useCreateHost>;
  /** 제목 태그 — 독립 화면은 h1(화면에 h1 하나 — a11y), 간편 공연 만들기 안에서는 h2 */
  titleAs?: 'h1' | 'h2';
  /** 아래 버튼 글자 — 독립 화면 "완료"(GUI `61:3484`, Design Sync #494 — 옛 "만들기" Q19), 간편 공연 만들기 "다음" */
  submitLabel: string;
  /** PC 아래 버튼 — 독립 화면은 md 342×48(`2331:55348`), 간편 공연 만들기 안은 Large 342×56(`2332:4390`) */
  desktopButton?: 'md' | 'large';
}) {
  const formId = useId();
  const titleId = useId();
  const { contacts } = host;
  const standalone = titleAs === 'h1';
  const show = (error: string | null) => (host.attempted && error ? error : undefined);

  return (
    <section aria-labelledby={titleId} className={s.root}>
      <div className={s.intro} data-page={standalone ? '' : undefined}>
        <Txt as={titleAs} typography="headingMdEmphasized" color={colors.textPrimary}>
          <span id={titleId}>새 호스트 만들기</span>
        </Txt>
        <Txt as="p" typography="bodyMd" className={s.introNote}>
          지금 입력한 정보는 나중에 수정할 수 있어요.
        </Txt>
      </div>
      <form
        id={formId}
        noValidate
        className={s.form}
        onSubmit={(e) => {
          e.preventDefault();
          void host.submit();
        }}
      >
        <div className={s.field}>
          <Input
            look="line"
            label="호스트 이름"
            required
            placeholder={`최대 ${HOST_NAME_MAX}자까지 쓸 수 있어요.`}
            maxLength={HOST_NAME_MAX}
            error={show(host.errors.name)}
            {...host.form.register('name')}
          />
        </div>
        {/* 소개글은 한 줄 DS `input Field`(GUI `467:3316`). 상한 · 안내는 서버 255(Design Sync #494), 글자 수 0/255(`2331:46808`) */}
        <div className={s.field}>
          <Input
            look="line"
            label="소개글"
            placeholder={`최대 ${HOST_INTRODUCE_MAX}자까지 쓸 수 있어요.`}
            maxLength={HOST_INTRODUCE_MAX}
            error={show(host.errors.introduce)}
            {...host.form.register('introduce')}
          />
        </div>
        <FormSection
          title={
            <>
              호스트 대표 연락처
              <span className={s.mobileNote}> ({CONTACT_NOTE})</span>
            </>
          }
          required
          description={<span className={s.desktopNote}>{CONTACT_NOTE}.</span>}
          className={s.contactSection}
        >
          <div className={s.contacts}>
            <ContactRows
              noun="연락처"
              rows={contacts.rows}
              values={host.values.contacts}
              register={(i) => host.form.register(`contacts.${i}.value`)}
              setType={contacts.setType}
              errorOf={(i) => show(host.errors.contacts[i] ?? null)}
              maxLengthOf={hostContactMaxLength}
              canRemove={contacts.canRemove}
              onRemove={contacts.remove}
              emptyPlaceholder={CONTACT_EMPTY_PLACEHOLDER}
              typePlaceholderTone="primary"
              mobileLine
              classes={s.contactClasses}
            />
            <FieldError>{contacts.serverError}</FieldError>
            {/* 모바일은 [+ 추가] medium 48, PC는 [+ 문의처 추가] small 32 — 둘 다 그리고 CSS로 하나만 보인다 */}
            {contacts.canAdd && (
              <>
                <Button
                  variant="tonal"
                  size="md"
                  className={s.addMobile}
                  icon={<Icon name="add" />}
                  aria-label="문의처 추가"
                  onClick={contacts.add}
                >
                  추가
                </Button>
                <Button
                  variant="tonal"
                  size="sm"
                  className={s.addDesktop}
                  icon={<Icon name="add" className={s.addIcon} />}
                  onClick={contacts.add}
                >
                  문의처 추가
                </Button>
              </>
            )}
          </div>
        </FormSection>
      </form>
      <div className={`${s.bottom} ${frame.bottom}`} data-desktop-button={desktopButton}>
        <EditorBottomBar
          formId={formId}
          saveLabel={submitLabel}
          large={desktopButton === 'large'}
          canSave={isCreateHostFilled(host.values) && !host.submitting}
          saving={host.submitting}
        />
      </div>
    </section>
  );
}
