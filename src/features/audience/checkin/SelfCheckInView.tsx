'use client';

import Link from 'next/link';
import { type ReactNode, useState } from 'react';

import type { CheckInTicket } from '@/api/check-in/schema';
import type {
  CheckInResultView,
  CheckInTone,
} from '@/features/shared/checkin-result/model/checkin-result';
import { CHECKIN_TONE } from '@/features/shared/checkin-result/ui/checkin-tone';
import { CheckInTicketInfo } from '@/features/shared/checkin-result/ui/CheckInTicketInfo';
import { Button } from '@/ui/components/Button/Button';
import { button } from '@/ui/components/Button/Button.css';
import { openConfirm } from '@/ui/components/EasyOverlay/EasyOverlay';
import { ScreenLoader } from '@/ui/components/Loader/Loader';
import { Radio, RadioGroup } from '@/ui/components/Radio/Radio';
import { Icon } from '@/ui/icons/Icon';
import { Flex } from '@/ui/primitives/Flex';
import { Txt } from '@/ui/primitives/Txt';
import { colors } from '@/ui/theme/colors';

import type { SelfCheckInErrorView } from './model/self-check-in-errors';
import { useSelfCheckIn } from './model/useSelfCheckIn';
import * as s from './ui/SelfCheckIn.css';

/**
 * 셀프 체크인(`/check-in?token=…`) — GUI `2488:6920`~`2488:7439`(모바일, Design Sync #604). PC는 GUI가 없어 같은 열.
 *
 * GUI에 있지만 서버가 아직 주지 않아 그리지 않는 것: 공연 포스터 · 이름 · 일시(PQ-5 응답에 공연 정보가 없다), 입장 전 티켓 정보
 * (토큰만으로 미리 볼 방법이 없다 — 첫 요청이 곧 입장 처리), 고르는 목록의 "입장 완료" 줄(후보는 입장 전 티켓만 온다).
 * 여러 장 한 번에 입장(체크박스)과 "로그인하고 입장해 주세요" 화면은 동작이 바뀌는 것이라 design-requests Q324 · Q325.
 */
export function SelfCheckInView({ token }: { token: string | null }) {
  const { state, start, select, retry, submitting } = useSelfCheckIn(token);

  if (state.status === 'checking' && state.candidates === null) {
    return <ScreenLoader label="체크인하는 중" fullScreen />;
  }

  return (
    <main className={s.page}>
      {state.status === 'ready' && <Ready onStart={start} />}
      {(state.status === 'select' || state.status === 'checking') && (
        <SelectTicket
          candidates={state.candidates ?? []}
          error={state.status === 'select' ? state.error : null}
          submitting={submitting || state.status === 'checking'}
          onSelect={select}
        />
      )}
      {state.status === 'result' && <Result view={state.view} />}
      {state.status === 'error' && <Failure error={state.error} onRetry={retry} />}
    </main>
  );
}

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
  return <Icon name={t.icon} variant="filled" className={s.toneIcon} style={{ color: t.color }} />;
}

function TicketTabLink({ variant }: { variant: 'primary' | 'secondary' }) {
  return (
    <Link href="/tickets" className={button({ variant, size: 'lg', fullWidth: true })}>
      티켓탭으로
    </Link>
  );
}

/** 확인 단계(이슈 #106 §6, GUI `2488:6920`) — QR을 스캔하고 들어오면 바로 입장 처리하지 않고 [입장하기]를 누르게 한다 */
function Ready({ onStart }: { onStart: () => void }) {
  return (
    <section aria-label="입장 확인" className={s.screen}>
      <div className={s.body}>
        {/* GUI의 포스터 자리 — 이 단계에는 공연 정보가 없어 QR 아이콘을 둔다(design-requests Q326) */}
        <Heading
          icon={<Icon name="qr" className={s.toneIcon} />}
          title="공연장에 입장할까요?"
          description={null}
        />
        <Notice>{'[입장하기]를 누르면 바로 입장 처리돼요.\n입장 처리는 되돌릴 수 없어요.'}</Notice>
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

function SelectTicket({
  candidates,
  error,
  submitting,
  onSelect,
}: {
  candidates: CheckInTicket[];
  error: SelfCheckInErrorView | null;
  submitting: boolean;
  onSelect: (ticketUuid: string) => Promise<void>;
}) {
  const [picked, setPicked] = useState<string | null>(null);
  // 고른 티켓을 한 번 더 확인한다 — 입장 처리는 되돌릴 수 없다(이슈 #106 §6, 디자인 없음 → DS EasyOverlay confirm)
  const confirmPick = async () => {
    const ticket = candidates.find((c) => c.ticketUuid === picked);
    if (!picked || !ticket) return;
    const name = [ticket.ticketName ?? '티켓', ticket.issuedTicketNo].filter(Boolean).join(' · ');
    await openConfirm({
      title: '이 티켓으로 입장할까요?',
      description: (
        <>
          {name}
          <br />
          입장 처리는 되돌릴 수 없어요.
        </>
      ),
      confirmLabel: '입장하기',
      // 확인 창 계약(patterns §6) — 요청은 창이 열린 채 보내고, 결과·실패는 본문이 그리므로 끝나면 닫힌다
      onConfirm: () => onSelect(picked),
    });
  };
  return (
    <section aria-label="티켓 고르기" className={s.screen}>
      <div className={s.body} data-top="sm">
        <Heading
          title="입장할 티켓을 골라 주세요"
          description={`이 공연에 입장할 수 있는 내 티켓이 ${candidates.length}장 있어요.\n회차·좌석이 다르면 티켓 이름을 확인해 주세요.`}
        />
        {error && (
          <div role="alert">
            <Txt as="p" typography="bodyMd" color={colors.statusError} align="center">
              {error.title} — {error.description}
            </Txt>
          </div>
        )}
        <RadioGroup
          orientation="vertical"
          aria-label="입장할 티켓"
          value={picked ?? ''}
          onValueChange={setPicked}
          disabled={submitting}
        >
          <div className={s.ticketRows}>
            {candidates.map((c) => (
              // FIGMA-CUSTOM: 티켓 줄(gui 2488:7029 "티켓 행") 커스텀 → 커스텀 SelfCheckIn.css.ts. DS 후보(design-system §3)
              <label
                key={c.ticketUuid ?? c.issuedTicketNo}
                className={s.ticketRow}
                data-selected={picked !== null && picked === c.ticketUuid}
                data-disabled={!c.ticketUuid}
              >
                {/* GUI는 체크박스(여러 장)지만 한 장씩만 입장할 수 있어 라디오(Q324) */}
                <Radio value={c.ticketUuid ?? ''} disabled={!c.ticketUuid} />
                <Flex direction="column" gap={1}>
                  <Txt typography="labelLgEmphasized">{c.ticketName ?? '티켓'}</Txt>
                  {c.issuedTicketNo && (
                    <Txt typography="bodyMd" color={colors.textSecondary}>
                      {c.issuedTicketNo}
                    </Txt>
                  )}
                </Flex>
              </label>
            ))}
          </div>
        </RadioGroup>
        {/* 누르면 확인 창이 먼저 떠서 GUI의 "누르면 바로 입장 처리돼요" 줄은 뺀다 */}
        <Notice>입장 처리는 되돌릴 수 없어요.</Notice>
      </div>
      <div className={s.actions}>
        <Button
          variant="primary"
          size="lg"
          fullWidth
          disabled={!picked}
          loading={submitting}
          onClick={() => void confirmPick()}
        >
          입장하기
        </Button>
        <TicketTabLink variant="secondary" />
      </div>
    </section>
  );
}

function Result({ view }: { view: Extract<CheckInResultView, { kind: 'result' }> }) {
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
          description={view.description}
        />
        {view.ticket && <CheckInTicketInfo ticket={view.ticket} data-testid="check-in-ticket" />}
      </div>
      <div className={s.actions}>
        <TicketTabLink variant="primary" />
      </div>
    </section>
  );
}

function Failure({ error, onRetry }: { error: SelfCheckInErrorView; onRetry: () => void }) {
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
        <TicketTabLink variant={error.canRetry ? 'secondary' : 'primary'} />
      </div>
    </section>
  );
}
