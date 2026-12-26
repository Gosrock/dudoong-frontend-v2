'use client';

import Link from 'next/link';
import { type ReactNode, useState } from 'react';

import type { CheckInTicket } from '@/api/check-in/schema';
import { formatKstDotDateTimeWeekday } from '@/api/shared/date';
import type {
  CheckInResultView,
  CheckInTone,
} from '@/features/shared/checkin-result/model/checkin-result';
import { CHECKIN_TONE } from '@/features/shared/checkin-result/ui/checkin-tone';
import { CheckInTicketInfo } from '@/features/shared/checkin-result/ui/CheckInTicketInfo';
import { UNNAMED_EVENT } from '@/features/shared/event-labels';
import { ticketQrHref, ticketsTabHref } from '@/features/shared/routes';
import { Button } from '@/ui/components/Button/Button';
import { button } from '@/ui/components/Button/Button.css';
import { Checkbox } from '@/ui/components/Checkbox/Checkbox';
import { ScreenLoader } from '@/ui/components/Loader/Loader';
import { UploadedImage } from '@/ui/components/UploadedImage/UploadedImage';
import { Icon } from '@/ui/icons/Icon';
import { Flex } from '@/ui/primitives/Flex';
import { Txt } from '@/ui/primitives/Txt';
import { colors } from '@/ui/theme/colors';

import type { SelfCheckInErrorView } from './model/self-check-in-errors';
import type { SelfCheckInEvent } from './model/self-check-in-preview';
import { type BatchRow, useSelfCheckIn } from './model/useSelfCheckIn';
import * as s from './ui/SelfCheckIn.css';

/**
 * 셀프 체크인(`/check-in?token=…`) — GUI `2488:6920`~`2488:7439` · 여러 장 결과 `2497:7246` · `2497:7344` · 나머지 상태
 * `2498:7331`~`2498:7449`(모바일, Design Sync #604 · #608 · #609). PC는 GUI가 없어 같은 열.
 *
 * 공연 포스터 · 이름 · 일시와 입장 전 티켓은 미리보기(PQ-5b)가 준다. 못 받으면 공연 정보 없이 같은 흐름(`event === null`). 비로그인은 안내 없이 바로 로그인으로(디자이너 답 2026-12-25, Q325).
 */
export function SelfCheckInView({ token }: { token: string | null }) {
  const { state, event, start, enter, retry, reselect, submitting } = useSelfCheckIn(token);

  if (state.status === 'previewing') {
    return <ScreenLoader label="티켓을 확인하는 중" fullScreen />;
  }
  if (state.status === 'checking' && state.candidates === null) {
    return <ScreenLoader label="체크인하는 중" fullScreen />;
  }

  return (
    <main className={s.page}>
      {state.status === 'ready' && <Ready event={event} ticket={state.ticket} onStart={start} />}
      {(state.status === 'select' || state.status === 'checking') && (
        <SelectTicket
          event={event}
          candidates={state.candidates ?? []}
          submitting={submitting}
          onEnter={enter}
        />
      )}
      {state.status === 'result' && (
        <Result event={event} view={state.view} qrTicketNo={state.qrTicketNo} />
      )}
      {state.status === 'batch' && (
        <BatchResult event={event} rows={state.rows} submitting={submitting} onRetry={retry} />
      )}
      {state.status === 'error' && (
        <Failure error={state.error} onRetry={retry} onReselect={reselect} />
      )}
    </main>
  );
}

/** 공연 포스터(`2490:17089` · `2490:17091`) — 없거나 못 읽으면 빈 상자(Q26 기본안) */
function EventPoster({ event, size }: { event: SelfCheckInEvent; size: 'sm' | 'md' }) {
  return (
    <span className={s.poster} data-size={size} data-testid="check-in-poster">
      {event.posterImageUrl && (
        <UploadedImage
          src={event.posterImageUrl}
          alt=""
          width={120}
          height={170}
          sizes={size === 'md' ? '120px' : '94px'}
          className={s.posterImage}
        />
      )}
    </span>
  );
}

/** 입장 전 — 이름과 일시를 두 줄로, 요일을 붙인다(`2488:6962`) */
const eventLines = ({ name, startAt }: SelfCheckInEvent) =>
  [name ?? UNNAMED_EVENT, startAt && formatKstDotDateTimeWeekday(startAt)]
    .filter(Boolean)
    .join('\n');

/** 입장 완료 — 한 줄, 요일 없이 서버 값 그대로(`2488:7099`) */
const eventLine = ({ name, startAt }: SelfCheckInEvent) =>
  [name ?? UNNAMED_EVENT, startAt].filter(Boolean).join(' · ');

/** 아이콘 · 제목 · 설명 — 아이콘 ↔ 글자 16, 제목 ↔ 설명 8(`2488:7092`) */
function Heading({
  icon,
  title,
  description,
}: {
  icon?: ReactNode;
  title: string;
  description: string | null;
}) {
  return (
    <Flex direction="column" align="center" gap={4}>
      {icon}
      <Flex direction="column" align="center" gap={2} fullWidth>
        <Txt as="h1" typography="headingMdEmphasized" align="center">
          {title}
        </Txt>
        {description && (
          <Txt
            as="p"
            typography="bodyMd"
            color={colors.textSecondary}
            align="center"
            className={s.lines}
          >
            {description}
          </Txt>
        )}
      </Flex>
    </Flex>
  );
}

/** 버튼 위 작은 안내(`2488:6979`) */
function Notice({ children }: { children: string }) {
  return (
    <Txt
      as="p"
      typography="labelSm"
      color={colors.textTertiaryLabel}
      align="center"
      className={s.lines}
    >
      {children}
    </Txt>
  );
}

function ToneIcon({ tone }: { tone: CheckInTone }) {
  const t = CHECKIN_TONE[tone];
  return (
    <Icon name={t.heroIcon} variant="filled" className={s.toneIcon} style={{ color: t.color }} />
  );
}

function TicketTabLink({ variant }: { variant: 'primary' | 'secondary' }) {
  return (
    <Link href={ticketsTabHref()} className={button({ variant, size: 'lg', fullWidth: true })}>
      티켓탭으로
    </Link>
  );
}

const ENTER_NOTICE = '[입장하기]를 누르면 바로 입장 처리돼요.\n입장 처리는 되돌릴 수 없어요.';

/** 확인 단계(이슈 #106 §6, GUI `2488:6920`) — QR을 스캔하고 들어오면 바로 입장 처리하지 않고 [입장하기]를 누르게 한다 */
function Ready({
  event,
  ticket,
  onStart,
}: {
  event: SelfCheckInEvent | null;
  ticket: CheckInTicket | null;
  onStart: () => void;
}) {
  return (
    <section aria-label="입장 확인" className={s.screen}>
      <div className={s.body} data-top={event ? 'sm' : undefined}>
        {/* 미리보기를 못 받았으면 포스터 자리에 QR 아이콘 */}
        <Heading
          icon={
            event ? (
              <EventPoster event={event} size="md" />
            ) : (
              <Icon name="qr" className={s.toneIcon} />
            )
          }
          title="공연장에 입장할까요?"
          description={event && eventLines(event)}
        />
        {ticket && <CheckInTicketInfo ticket={ticket} data-testid="check-in-ticket" />}
        <Notice>{ENTER_NOTICE}</Notice>
      </div>
      <div className={s.actions}>
        <Button variant="primary" size="lg" fullWidth onClick={onStart}>
          입장하기
        </Button>
        <TicketTabLink variant="secondary" />
      </div>
    </section>
  );
}

/** 고르기(GUI `2488:6985`) — 여러 장을 골라 확인 창 없이 바로 입장한다(디자이너 답 2026-12-25, #608) */
function SelectTicket({
  event,
  candidates,
  submitting,
  onEnter,
}: {
  event: SelfCheckInEvent | null;
  candidates: CheckInTicket[];
  submitting: boolean;
  onEnter: (ticketUuids: string[]) => void;
}) {
  const [picked, setPicked] = useState<string[]>([]);
  return (
    <section aria-label="티켓 고르기" className={s.screen}>
      <div className={s.body} data-top="sm">
        <Heading
          icon={event && <EventPoster event={event} size="sm" />}
          title="입장할 티켓을 골라 주세요"
          description={
            event
              ? eventLines(event)
              : `이 공연에 입장할 수 있는 내 티켓이 ${candidates.length}장 있어요.\n회차·좌석이 다르면 티켓 이름을 확인해 주세요.`
          }
        />
        <div role="group" aria-label="입장할 티켓" className={s.ticketRows}>
          {candidates.map(({ ticketUuid, issuedTicketNo, ticketName }) => {
            const checked = ticketUuid !== null && picked.includes(ticketUuid);
            return (
              // FIGMA-CUSTOM: 티켓 줄(gui 2488:7029 "티켓 행") 커스텀 → 커스텀 SelfCheckIn.css.ts. DS 후보(design-system §3)
              <label
                key={ticketUuid ?? issuedTicketNo}
                className={s.ticketRow}
                data-selected={checked}
                data-disabled={!ticketUuid}
              >
                <Checkbox
                  shape="square"
                  checked={checked}
                  disabled={!ticketUuid || submitting}
                  onCheckedChange={(next) => {
                    if (!ticketUuid) return;
                    setPicked((prev) =>
                      next ? [...prev, ticketUuid] : prev.filter((id) => id !== ticketUuid),
                    );
                  }}
                />
                <Flex direction="column" gap={1}>
                  <Txt typography="labelLgEmphasized">{ticketName ?? '티켓'}</Txt>
                  {issuedTicketNo && (
                    <Txt typography="bodyMd" color={colors.textSecondary}>
                      {issuedTicketNo}
                    </Txt>
                  )}
                </Flex>
              </label>
            );
          })}
        </div>
        <Notice>{ENTER_NOTICE}</Notice>
      </div>
      <div className={s.actions}>
        <Button
          variant="primary"
          size="lg"
          fullWidth
          disabled={picked.length === 0}
          loading={submitting}
          onClick={() => onEnter(picked)}
        >
          {picked.length === 0 ? '입장하기' : `${picked.length}장 입장하기`}
        </Button>
        <TicketTabLink variant="secondary" />
      </div>
    </section>
  );
}

/** 여러 장 입장 결과 — 모두(GUI `2497:7246`) · 일부만(`2497:7344`) */
function BatchResult({
  event,
  rows,
  submitting,
  onRetry,
}: {
  event: SelfCheckInEvent | null;
  rows: BatchRow[];
  submitting: boolean;
  onRetry: () => void;
}) {
  const entered = rows.filter((r) => r.entered).length;
  const all = entered === rows.length;
  return (
    <section
      aria-label="체크인 결과"
      data-result={all ? 'ALL_ENTERED' : 'PARTLY_ENTERED'}
      aria-live="polite"
      className={s.screen}
    >
      <div className={s.body}>
        <Heading
          icon={<ToneIcon tone={all ? 'success' : 'warning'} />}
          title={
            all
              ? `${rows.length}장 모두 입장했어요`
              : `${rows.length}장 중 ${entered}장만 입장했어요`
          }
          description={all ? event && eventLine(event) : '입장하지 못한 티켓은 다시 시도해 주세요.'}
        />
        {/* FIGMA-CUSTOM: 입장 결과 목록(gui 2497:7323 "입장 결과 목록") 커스텀 → 커스텀 SelfCheckIn.css.ts */}
        <ul className={s.batchList}>
          {rows.map(({ ticket, entered: ok }) => {
            const tone = CHECKIN_TONE[ok ? 'success' : 'error'];
            return (
              <li key={ticket.ticketUuid} className={s.batchRow}>
                <Flex direction="column" gap={1} className={s.batchTicket}>
                  <Txt typography="labelLgEmphasized">{ticket.ticketName ?? '티켓'}</Txt>
                  {ticket.issuedTicketNo && (
                    <Txt typography="bodyMd" color={colors.textSecondary}>
                      {ticket.issuedTicketNo}
                    </Txt>
                  )}
                </Flex>
                <span className={s.batchStatus} style={{ color: tone.color }}>
                  <Icon name={tone.icon} variant="filled" className={s.batchIcon} />
                  <Txt typography="labelMd" color={tone.color}>
                    {ok ? '입장 완료' : '입장 실패'}
                  </Txt>
                </span>
              </li>
            );
          })}
        </ul>
      </div>
      <div className={s.actions}>
        {!all && (
          <Button variant="primary" size="lg" fullWidth loading={submitting} onClick={onRetry}>
            다시 시도
          </Button>
        )}
        <TicketTabLink variant={all ? 'primary' : 'secondary'} />
      </div>
    </section>
  );
}

function Result({
  event,
  view,
  qrTicketNo,
}: {
  event: SelfCheckInEvent | null;
  view: Extract<CheckInResultView, { kind: 'result' }>;
  qrTicketNo: string | null;
}) {
  return (
    <section
      aria-label="체크인 결과"
      data-result={view.result}
      aria-live="polite"
      className={s.screen}
    >
      <div className={s.body}>
        <Heading
          icon={<ToneIcon tone={view.tone} />}
          title={view.title}
          description={view.result === 'ENTERED' ? event && eventLine(event) : view.description}
        />
        {view.ticket && <CheckInTicketInfo ticket={view.ticket} data-testid="check-in-ticket" />}
      </div>
      <div className={s.actions}>
        {view.result === 'UNKNOWN' ? (
          <Link
            href={ticketQrHref(qrTicketNo)}
            className={button({ variant: 'primary', size: 'lg', fullWidth: true })}
          >
            내 티켓 QR 보기
          </Link>
        ) : (
          <TicketTabLink variant="primary" />
        )}
      </div>
    </section>
  );
}

function Failure({
  error,
  onRetry,
  onReselect,
}: {
  error: SelfCheckInErrorView;
  onRetry: () => void;
  onReselect: () => void;
}) {
  return (
    <section
      aria-label="체크인 실패"
      data-error={error.kind}
      aria-live="assertive"
      className={s.screen}
    >
      <div className={s.body}>
        <Heading
          icon={<ToneIcon tone="error" />}
          title={error.title}
          description={error.description}
        />
      </div>
      <div className={s.actions}>
        {error.canRetry && (
          <Button variant="primary" size="lg" fullWidth onClick={onRetry}>
            다시 시도
          </Button>
        )}
        {error.kind === 'NOT_MY_TICKET' ? (
          <Button variant="primary" size="lg" fullWidth onClick={onReselect}>
            티켓 다시 고르기
          </Button>
        ) : (
          <TicketTabLink variant={error.canRetry ? 'secondary' : 'primary'} />
        )}
      </div>
    </section>
  );
}
