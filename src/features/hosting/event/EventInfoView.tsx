'use client';

import { useRouter } from 'next/navigation';
import { useId } from 'react';

import { EVENT_NAME_MAX } from '@/api/event/schema';
import {
  EditorBottomBar,
  FormSection,
  useLeaveGuard,
} from '@/features/hosting/shared/ui/EditorParts';
import { ReadOnlyNotice } from '@/features/hosting/shared/ui/ReadOnlyNotice';
import { openConfirm } from '@/ui/components/EasyOverlay/EasyOverlay';
import { Input } from '@/ui/components/Input/Input';
import { Txt } from '@/ui/primitives/Txt';

import * as s from './EventInfoView.css';
import { isPlaceEmpty } from './model/place';
import { useEventBasicInfo } from './model/useEventBasicInfo';
import {
  ContactsSection,
  HasTicketSection,
  PlaceSection,
  PosterSection,
  RefundPolicySection,
  ScheduleSection,
  TagsSection,
} from './ui/BasicInfoSections';
import { openInfoPreview } from './ui/InfoPreview';
import { REGISTERED_SAVE_DESCRIPTION, REGISTERED_SAVE_TITLE, SavedNotice } from './ui/SavedNotice';

/**
 * `/hosting/events/[eventId]/info` 기본 정보 — GUI Ready 모바일 `2959:56845`(입력 전)·`748:33451`(입력 후) · PC `748:34006`(1440).
 * 모바일 한 열, PC 1280~ 두 열(왼쪽 342 포스터 | 간격 48 | 오른쪽 칸 최대 600), 1024~1279는 한 열(Q39 7번 — 2열 접힘 폭이 Figma에 없다).
 * 하단 고정 바 [미리보기][저장하기] — 등록된 공연은 저장 전 확인 "변경 내용을 저장할까요?"(`1595:2407`, #319), 뒤에는 토스트. 주소는 Daum 우편번호 창 → 카카오 Geocoder 좌표 → 지도 미리보기(카카오맵 SDK).
 * 칸 묶음은 `ui/BasicInfoSections.tsx` — 묶음마다 훅 결과에서 자기 몫만 받는다.
 */
export function EventInfoView({ eventId }: { eventId: string }) {
  // 다시 들어오면 새 폼(뒤로 · 앞으로 가기는 이어서) — patterns §6 `bfcacheId`. 버리고 나간 값이 남지 않게
  const { bfcacheId } = useRouter();
  return <EventInfo key={bfcacheId} eventId={eventId} />;
}

function EventInfo({ eventId }: { eventId: string }) {
  const info = useEventBasicInfo(eventId);
  const { form, values, errors, serverErrors, status } = info;
  const formId = useId();
  const readOnly = !info.canEdit;
  useLeaveGuard(info.canEdit && status.dirty);
  const show = (error: string | null | undefined) =>
    status.attempted && error ? error : undefined;

  return (
    <section aria-labelledby="info-title" className={s.page}>
      <div className={s.body}>
        <h1 id="info-title" className={s.desktopTitle}>
          <Txt typography="headingLgEmphasized">기본 정보</Txt>
        </h1>
        <ReadOnlyNotice eventId={eventId} className={s.readOnly} />
        <form
          id={formId}
          noValidate
          className={s.columns}
          onSubmit={(e) => {
            e.preventDefault();
            // 등록된 공연은 저장 전에 묻는다(GUI `1595:2407`, #319). 칸 오류가 있으면 묻지 않고 저장 시도로 오류를 보인다.
            // 서버 칸 오류면 `save()`가 'shown'을 돌려 창이 닫힌다 — 열린 채면 창이 칸 오류를 가린다(patterns §6)
            if (info.registered && status.canSave && status.valid) {
              void openConfirm({
                title: REGISTERED_SAVE_TITLE,
                description: REGISTERED_SAVE_DESCRIPTION,
                cancelLabel: '취소',
                confirmLabel: '저장하기',
                onConfirm: () => info.save(),
              });
              return;
            }
            void info.save();
          }}
        >
          <PosterSection poster={info.poster} readOnly={readOnly} />
          <div className={s.fields}>
            <FormSection title="공연 이름" required responsive>
              <Input
                aria-label="공연 이름"
                placeholder={`최대 ${EVENT_NAME_MAX}자까지 쓸 수 있어요.`}
                maxLength={EVENT_NAME_MAX}
                showCount={false}
                readOnly={readOnly}
                error={show(errors.name)}
                {...form.register('name')}
              />
            </FormSection>
            <ScheduleSection
              register={form.register}
              schedule={info.schedule}
              error={show(errors.schedule)}
              serverError={serverErrors.schedule}
              readOnly={readOnly}
            />
            <PlaceSection
              register={form.register}
              value={values.place}
              place={info.place}
              // 모두 비우면 [저장하기]가 켜지지 않을 수 있어 누르기 전에도 이유를 보인다
              error={status.attempted || isPlaceEmpty(values.place) ? errors.place : null}
              readOnly={readOnly}
            />
            <HasTicketSection
              value={values.hasTicket}
              hasTicket={info.hasTicket}
              serverError={serverErrors.hasTicket}
              readOnly={readOnly}
            />
            <ContactsSection
              register={form.register}
              values={values.contacts}
              contacts={info.contacts}
              errors={errors.contacts}
              serverError={serverErrors.contacts}
              show={show}
              readOnly={readOnly}
            />
            <RefundPolicySection
              register={form.register}
              error={show(errors.refundPolicy)}
              readOnly={readOnly}
            />
            <TagsSection
              value={values.tagIds}
              tags={info.tags}
              serverError={serverErrors.tags}
              readOnly={readOnly}
            />
          </div>
        </form>
      </div>
      {info.canEdit && (
        <EditorBottomBar
          formId={formId}
          canPreview={status.canPreview}
          onPreview={() => openInfoPreview(values, info.tags.groups)}
          fade
          canSave={status.canSave}
          saving={status.saving}
        />
      )}
      <SavedNotice notice={info.savedNotice} confirmedBeforeSave />
    </section>
  );
}
