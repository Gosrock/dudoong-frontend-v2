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

/**
 * 새 호스트 만들기 폼 — GUI `61:3484`(공연준비_홈_새 호스트 만들기_모바일, Design Sync #427). 간편 공연 만들기 Step1 안의 같은 폼
 * (`41:2343` · `2252:36353`)도 이것을 쓴다 — 머리(← · 진행 막대)는 부르는 쪽이 그린다.
 *
 * 제목 "새 호스트 만들기" 20/700 + 4 + 안내 14 → 24 → 묶음(위아래 16, 제목 ↔ 칸 10) 셋: 호스트 이름* · 소개글(한 줄 DS `input Field`) ·
 * 호스트 대표 연락처*(안내 + DS `dropdown` 116 + 8 + `input Field`). 아래 고정 바 DS Button Primary Large 342×56(위아래 36).
 * 버튼은 이름 · 연락처 값이 비면 Disabled(`61:3484` 빈 폼), 형식 오류는 누른 뒤 칸 아래에(`attempted`).
 * [+ 연락처 추가] · 줄 ✕는 GUI에 없지만(한 줄만 그려짐) 연락처 10줄 동작을 그대로 둔다 — 호스트 설정 [+ 문의처 추가]와 같은 primary 2 small(🤖).
 */
export function CreateHostForm({
  host,
  submitLabel,
  titleAs = 'h2',
}: {
  host: ReturnType<typeof useCreateHost>;
  /** 제목 태그 — 독립 화면은 h1(화면에 h1 하나 — a11y), 간편 공연 만들기 안에서는 h2 */
  titleAs?: 'h1' | 'h2';
  /** 아래 버튼 글자 — 독립 화면 "만들기"(design-requests Q19), 간편 공연 만들기 "다음" */
  submitLabel: string;
}) {
  const formId = useId();
  const titleId = useId();
  const { contacts } = host;
  const show = (error: string | null) => (host.attempted && error ? error : undefined);

  return (
    <section aria-labelledby={titleId} className={s.root}>
      <div className={s.intro}>
        <Txt as={titleAs} typography="headingMdEmphasized" color={colors.textPrimary}>
          <span id={titleId}>새 호스트 만들기</span>
        </Txt>
        <Txt as="p" typography="bodyMd" color={colors.textPrimary}>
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
            label="호스트 이름"
            required
            placeholder={`최대 ${HOST_NAME_MAX}자까지 쓸 수 있어요.`}
            maxLength={HOST_NAME_MAX}
            showCount={false}
            error={show(host.errors.name)}
            {...host.form.register('name')}
          />
        </div>
        {/* 소개글은 한 줄 DS `input Field`(GUI `467:3316` — 옛 와이어 여러 줄 칸). 글자 수 상한은 서버 255(GUI 견본 "최대 100자"는 쓰지 않음). 글자 수 표시는 GUI에 없어 끈다 */}
        <div className={s.field}>
          <Input
            label="소개글"
            placeholder={`최대 ${HOST_INTRODUCE_MAX}자까지 쓸 수 있어요.`}
            maxLength={HOST_INTRODUCE_MAX}
            showCount={false}
            error={show(host.errors.introduce)}
            {...host.form.register('introduce')}
          />
        </div>
        <FormSection title="호스트 대표 연락처" required description="호스트 홈에 보이는 정보예요.">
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
              classes={s.contactClasses}
            />
            <FieldError>{contacts.serverError}</FieldError>
            {contacts.canAdd && (
              <Button
                variant="tonal"
                size="sm"
                className={s.addButton}
                icon={<Icon name="add" className={s.addIcon} />}
                onClick={contacts.add}
              >
                연락처 추가
              </Button>
            )}
          </div>
        </FormSection>
      </form>
      <div className={s.bottom}>
        <EditorBottomBar
          formId={formId}
          saveLabel={submitLabel}
          large
          canSave={isCreateHostFilled(host.values) && !host.submitting}
          saving={host.submitting}
        />
      </div>
    </section>
  );
}
