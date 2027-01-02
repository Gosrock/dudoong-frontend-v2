'use client';

import { useRouter } from 'next/navigation';
import { useId } from 'react';

import { EVENT_NAME_MAX } from '@/api/event/schema';
import { roleChipOf, UNNAMED_HOST } from '@/features/hosting/shared/model/home-cards';
import { CreateHostForm } from '@/features/hosting/shared/ui/CreateHostForm';
import * as frame from '@/features/hosting/shared/ui/CreatePageFrame.css';
import {
  confirmLeave,
  EditorBottomBar,
  FieldError,
  FormSection,
  useLeaveGuard,
} from '@/features/hosting/shared/ui/EditorParts';
import { SHELL_IMMERSIVE_ATTR } from '@/features/shared/shell/shell.css';
import { Avatar } from '@/ui/components/Avatar/Avatar';
import { Button } from '@/ui/components/Button/Button';
import { Chip } from '@/ui/components/Chip/Chip';
import { DatePicker } from '@/ui/components/DatePicker/DatePicker';
import { Header } from '@/ui/components/Header/Header';
import { InlineError } from '@/ui/components/InlineError/InlineError';
import { Input } from '@/ui/components/Input/Input';
import { Radio, RadioGroup } from '@/ui/components/Radio/Radio';
import { Skeleton } from '@/ui/components/Skeleton/Skeleton';
import { TimePicker } from '@/ui/components/TimePicker/TimePicker';
import { toast, ToastBottomArea } from '@/ui/components/Toast/Toast';
import { useActivityMarker } from '@/ui/hooks/useActivityMarker';
import { Icon } from '@/ui/icons/Icon';
import { Txt } from '@/ui/primitives/Txt';
import { colors } from '@/ui/theme/colors';

import { GUEST_HOST_TOAST, isCreateEventFilled } from './model/create-event-form';
import { useNewEventWizard } from './model/useNewEventWizard';
import * as s from './NewEventView.css';

type Wizard = ReturnType<typeof useNewEventWizard>;

/**
 * `/hosting/new/events?step=1|2` 간편 공연 만들기 — 모바일 **GUI 근거**(Design Sync #428, Ready 2026-12-07):
 * `41:1996` 호스트 선택 · `41:2343` · `2252:36353` 새 호스트 만들기(빈 폼 / 입력) · `55:3164` · `82:2978` 공연 정보(빈 폼 / 입력) ·
 * `298:2617` 완료(토스트 — 대시보드에서, design-requests Q7).
 * 셸 로고 헤더 없이 DS Top app bar `no title`(←) → 짧은 진행 막대 72×7 → 단계 제목 20/700 → 내용 → 아래 고정 Primary Large.
 * PC는 GUI 데스크탑1440(Design Sync #514 — 완료 `2332:3763` 외 6장): 같은 DOM, 셸 상단 바 아래 가운데 960 · 안쪽 24 · 밑줄 칸 912(#841) · 아래 바 Large 342.
 */
export function NewEventView() {
  // 다시 들어오면 새 폼(뒤로 · 앞으로 가기는 이어서) — patterns §6 `bfcacheId`. `?step=2`로 가는 이동에서는 key가 그대로다
  const { bfcacheId } = useRouter();
  return <NewEventWizard key={bfcacheId} />;
}

function NewEventWizard() {
  const wizard = useNewEventWizard();
  const router = useRouter();
  useLeaveGuard(wizard.unsaved);
  const step =
    wizard.step === 1 && wizard.creatingHost ? 'createHost' : wizard.step === 1 ? 'pick' : 'event';
  const back = () => {
    if (step === 'createHost') wizard.cancelCreateHost();
    else if (step === 'event') router.back();
    else void confirmLeave().then((ok) => ok && router.push('/hosting'));
  };
  return (
    <main className={`${s.page} ${frame.page}`}>
      <WizardHeader onBack={back} />
      <div className={s.body}>
        {/* 진행 막대(gui `2252:36173` — 회색 72 위에 진한 35). 2단계는 끝까지 채운다(Figma `55:3164`는 1단계와 같은 그림 🤖 — Figma 코멘트 2026-12-11) */}
        <div
          className={s.progress}
          role="progressbar"
          aria-label="진행"
          aria-valuemin={1}
          aria-valuemax={2}
          aria-valuenow={wizard.step}
          aria-valuetext={`${wizard.step}/2단계`}
          data-testid="wizard-step"
          data-step={wizard.step}
        >
          <span className={s.progressFill} data-step={wizard.step} />
        </div>
        {step === 'pick' && <PickHostStep w={wizard} />}
        {step === 'createHost' && (
          <div className={s.createHost}>
            <CreateHostForm host={wizard.createHost} submitLabel="다음" />
          </div>
        )}
        {step === 'event' && <EventStep w={wizard} />}
      </div>
    </main>
  );
}

/**
 * 맨 위 ←(DS Top app bar `no title` — `523:3080` · `2257:45384`). 화면 이름 줄은 없다(`82:2978`만 "간편 공연 만들기" 제목형 —
 * 나머지 다섯 장을 따른다 🤖). 셸 로고 헤더는 숨긴다(`SHELL_IMMERSIVE_ATTR` — 호스트 만들기와 같다)
 */
function WizardHeader({ onBack }: { onBack: () => void }) {
  const ref = useActivityMarker<HTMLDivElement>();
  return (
    <div ref={ref} className={s.headerRow} {...{ [SHELL_IMMERSIVE_ATTR]: '' }}>
      <Header onBack={onBack} backLabel="뒤로" />
    </div>
  );
}

/**
 * Step1(GUI `41:1996`) — DS `List`(호스트 행: 아바타 60 · 이름 16/700 · "등록된 공연 N" 14 · 역할 칩 large, #801) 사이 12, 끝에 `Type=new host`
 * "새 호스트 추가"(보라 점선 원 + ＋). 줄을 누르면 바로 Step2([다음] 없음). 누를 때 바탕 #F7F7F6 r12(줄 바깥 좌우 12 · 위아래 8 —
 * `2320:2674` · PC `2332:4379`, Design Sync #497). 일반 멤버인 호스트는 고를 수 없다 — 아바타 · 글자 30%(칩은 100%, #496 · `2332:4302`),
 * 누름 효과 없음(#497), 누르면 토스트 "마스터, 매니저인 호스트만 공연을 만들 수 있어요."(#507 `2331:55767`)
 */
function PickHostStep({ w }: { w: Wizard }) {
  const h = w.hosts;
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className={s.step}>
      {/* 모바일 토스트는 화면 아래에서 97(GUI `2331:55767`) */}
      <ToastBottomArea bottom={97} />
      <Txt as="h1" typography="headingMdEmphasized" color={colors.textPrimary}>
        <span id={titleId}>호스트를 선택해 주세요.</span>
      </Txt>
      <div className={s.hostList}>
        {h.status === 'pending' && (
          <>
            <Skeleton height={76} />
            <Skeleton height={76} />
          </>
        )}
        {h.status === 'error' && (
          <InlineError layout="row" message="호스트 목록을 불러오지 못했어요." onRetry={h.retry} />
        )}
        {h.status === 'empty' && (
          <p data-testid="no-hosts" className={s.plain}>
            <Txt typography="bodyMd" color={colors.textSecondaryLabel}>
              등록한 호스트가 없어요. 새 호스트를 만들어 시작하세요.
            </Txt>
          </p>
        )}
        {h.items.length > 0 && (
          <ul aria-label="호스트" className={s.list}>
            {h.items.map((host) => {
              const chip = roleChipOf(host.myRole);
              return (
                <li key={host.hostId}>
                  <button
                    type="button"
                    aria-disabled={!host.selectable || undefined}
                    // 고른 호스트(호스트 홈 `?hostId=` · Step2에서 뒤로) — GUI에 고른 모양이 없어 표시만 하고 모양은 같다(🤖)
                    aria-current={w.selectedHost?.hostId === host.hostId || undefined}
                    className={s.hostRow}
                    onClick={() =>
                      host.selectable ? w.pickHost(host.hostId) : toast(GUEST_HOST_TOAST)
                    }
                  >
                    <Avatar
                      size={60}
                      src={host.profileImageUrl}
                      alt=""
                      fallback="host"
                      className={s.dimmable}
                    />
                    <span className={`${s.hostText} ${s.dimmable}`}>
                      <Txt typography="labelLgEmphasized" color={colors.textPrimary} lines={1}>
                        {host.name ?? UNNAMED_HOST}
                      </Txt>
                      <Txt typography="bodyMd" color={colors.textSecondaryLabel}>
                        {`등록된 공연 ${host.eventCount}`}
                      </Txt>
                    </span>
                    {chip && (
                      <Chip size="lg" color={chip.color} theme={chip.theme}>
                        {chip.label}
                      </Chip>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {h.nextPageError && (
          <InlineError layout="row" message="더 불러오지 못했어요." onRetry={h.retry} />
        )}
        {h.hasNextPage && !h.nextPageError && (
          <Button variant="secondary" size="sm" loading={h.isFetchingNextPage} onClick={h.loadMore}>
            더 보기
          </Button>
        )}
        <button type="button" className={s.hostRow} onClick={w.startCreateHost}>
          <span className={s.addCircle} aria-hidden>
            {/* 점선 원 — 굵기 2 · 선 4 · 틈 4가 한 바퀴에 24개(위에서 시작) */}
            <svg className={s.addCircleLine} viewBox="0 0 60 60" fill="none">
              <circle
                cx="30"
                cy="30"
                r="29"
                stroke="currentColor"
                strokeWidth="2"
                pathLength={192}
                strokeDasharray="4 4"
                strokeDashoffset="2"
              />
            </svg>
            <Icon name="add" />
          </span>
          <Txt typography="labelLgEmphasized" color={colors.textSecondaryLabel}>
            새 호스트 추가
          </Txt>
        </button>
      </div>
    </section>
  );
}

/**
 * Step2(GUI `55:3164` 빈 폼 · `2788:17784` 입력됨, PC `2332:4586` · `2332:4687` — 밑줄 칸 · 제목 24) — 제목 "<호스트>의\n공연을 새로 만들어볼까요?" + 안내 → 묶음(위아래 16) 셋: 공연 이름 ·
 * 공연 일정(날짜 + 시작 ~ 종료, 사이 12) · 티켓 여부(안내 + 라디오, 처음 "티켓 있음"). 아래 고정 [완료]는 칸이 비면 Disabled
 */
function EventStep({ w }: { w: Wizard }) {
  const formId = useId();
  const titleId = useId();
  const show = (error: string | null) => (w.attempted && error ? error : undefined);
  return (
    <section aria-labelledby={titleId} className={s.eventStep}>
      <div className={s.intro}>
        <Txt as="h1" typography="headingLgEmphasized" color={colors.textPrimary}>
          <span id={titleId} className={s.title}>
            {w.selectedHost && (
              <>
                <span data-testid="selected-host">{w.selectedHost.name ?? UNNAMED_HOST}</span>의
                {'\n'}
              </>
            )}
            공연을 새로 만들어볼까요?
          </span>
        </Txt>
        {/* 안내 문구는 `55:3164` · PC `2332:4586` 판으로 통일(Design Sync #498 — 옛 "언제든 수정할 수 있어요.") */}
        <Txt as="p" typography="bodyMd" color={colors.textSecondary} className={s.introNote}>
          {'공연이 확정되기 전까지 수정할 수 있어요.\n자세한 정보는 나중에 더 추가할 수 있어요.'}
        </Txt>
      </div>
      <form
        id={formId}
        noValidate
        className={s.form}
        onSubmit={(e) => {
          e.preventDefault();
          void w.submit();
        }}
      >
        <div className={s.field}>
          <Input
            look="line"
            label="공연 이름"
            required
            placeholder={`최대 ${EVENT_NAME_MAX}자까지 쓸 수 있어요.`}
            // 글자 수 n/25 — PC `2332:4687` "14/25"(Design Sync #514) · 모바일 `55:3164` "0/25"
            maxLength={EVENT_NAME_MAX}
            value={w.values.name}
            onChange={(e) => w.setName(e.target.value)}
            error={show(w.errors.name)}
          />
        </div>
        <FormSection title="공연 일정" required line className={s.schedule}>
          <DatePicker
            aria-label="날짜"
            look="line"
            iconWeight="bold"
            placeholder="날짜 선택"
            value={w.values.schedule.date}
            onChange={(e) => w.setSchedule({ date: e.target.value })}
          />
          <div className={s.times}>
            <TimePicker
              aria-label="시작 시각"
              look="line"
              iconWeight="bold"
              className={s.time}
              placeholder="시작 시간"
              value={w.values.schedule.startTime}
              onChange={(e) => w.setSchedule({ startTime: e.target.value })}
            />
            <Txt typography="headingSm" color={colors.textPrimary} className={s.tilde} aria-hidden>
              ~
            </Txt>
            <TimePicker
              aria-label="종료 시각"
              look="line"
              iconWeight="bold"
              className={s.time}
              placeholder="종료 시간"
              value={w.values.schedule.endTime}
              onChange={(e) => w.setSchedule({ endTime: e.target.value })}
            />
          </div>
          {w.scheduleRange?.overnight && (
            <p data-testid="overnight" className={s.plain}>
              <Txt typography="bodySm" color={colors.textSecondaryLabel}>
                종료 시각이 시작보다 빨라 다음 날 끝나는 공연으로 만들어요.
              </Txt>
            </p>
          )}
          <FieldError>{show(w.errors.schedule) ?? w.scheduleServerError}</FieldError>
        </FormSection>
        <FormSection
          title="티켓 여부"
          required
          loose
          line
          className={s.ticketSection}
          description={
            '버스킹처럼 티켓 없이 진행되는 공연은 티켓 없음을 선택하세요.\n무료 티켓을 발급하는 경우에도 티켓 있음을 선택해야 해요.'
          }
        >
          <RadioGroup
            aria-label="티켓 여부"
            className={s.radios}
            value={w.values.hasTicket === null ? '' : w.values.hasTicket ? 'yes' : 'no'}
            onValueChange={(v) => w.setHasTicket(v === 'yes')}
          >
            <Radio size="sm" labelGap="md" value="yes" label="티켓 있음" />
            <Radio size="sm" labelGap="md" value="no" label="티켓 없음" />
          </RadioGroup>
          <FieldError>{show(w.errors.hasTicket)}</FieldError>
        </FormSection>
      </form>
      <div className={`${s.bottom} ${frame.bottom}`}>
        <EditorBottomBar
          formId={formId}
          saveLabel="완료"
          large
          canSave={isCreateEventFilled(w.values) && !w.submitting}
          saving={w.submitting}
        />
      </div>
    </section>
  );
}
