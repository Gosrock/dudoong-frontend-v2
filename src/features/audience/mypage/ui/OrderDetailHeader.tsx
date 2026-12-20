'use client';

import Link from 'next/link';

import { formatKstDotDateWeekday, formatKstTime, isKstDateTime } from '@/api/shared/date';
import { DELETED_EVENT, UNNAMED_EVENT } from '@/features/shared/event-labels';
import { eventHref } from '@/features/shared/routes';
import { InfoRow } from '@/ui/components/InfoRow/InfoRow';
import { Flex } from '@/ui/primitives/Flex';
import { Txt } from '@/ui/primitives/Txt';
import { colors } from '@/ui/theme/colors';

import type { OrderDetailState } from '../model/useOrderDetail';
import * as s from './mypage.css';
import * as p from './OrderDetail.css';
import { OrderPoster, OrderStatusChips, OrderSummaryCard } from './OrderParts';

/**
 * 주문상세 머리 줄 — DS `list` First · text(gui `1175:19363` "주문상세" + 주문 일시). PC는 이름이 "주문일시"(`2390:33207` — #553)
 */
export function OrderTopLine({ detail, desktop }: { detail: OrderDetailState; desktop: boolean }) {
  // 값 글자는 이 줄만 `text/secondary-label`(gui override — DS 기본은 브랜드 색)
  return (
    <InfoRow
      hierarchy="first"
      label={desktop ? '주문일시' : '주문상세'}
      value={
        <Txt typography="labelMd" color={colors.textSecondaryLabel}>
          {detail.order.orderedAt ?? ''}
        </Txt>
      }
    />
  );
}

/**
 * 주문 요약(gui `1175:19364` — 주문내역 카드와 같은 `Card list`): 포스터 · 공연 이름(→ 공연 상세) · 티켓 · 수량 · 총액 + 상태 칩.
 * 와이어 때 있던 "공연 일시" 줄은 GUI에 없어 뺐다.
 */
export function OrderSummary({ detail }: { detail: OrderDetailState }) {
  const { order } = detail;
  return (
    <section aria-label="공연" className={p.summary}>
      <OrderSummaryCard
        event={order.event}
        ticketName={order.ticket.name}
        quantity={order.quantity}
        amount={order.payment?.totalAmount ?? 0}
        statusView={detail.statusView}
        linkEvent
      />
    </section>
  );
}

/** `'2026.01.15 18:00'` → `'2026.01.15 (목)'`(GUI `2390:33025`) */
function dotDateShortWeekday(value: string): string {
  return formatKstDotDateWeekday(value).replace(/ (.)요일$/, ' ($1)');
}

/**
 * PC 주문 요약(GUI `[WEB] 주문내역 - 상세내역` `2390:33008` · 1024 `2404:2434` — Design Sync #553 · #554): 포스터 193×273(모서리 8) ·
 * 사이 24 · 글자 세로 가운데 — 공연 이름(Kartrider 28 `Title`, 공연 상세 링크) → 16 → 이름 · 값 표(`Heading/sm` 16, 이름 700 · 값 500, 열 12 · 줄 4).
 * 표는 GUI "호스트 · 일자 · 시간 · 장소 · 티켓" 중 O-3이 주는 일자 · 시간(시작 시각만) · 티켓만 — 호스트 · 장소 · 끝 시각(러닝타임)은
 * O-3에 없다(B104 🤖 — 답이 오면 줄을 더한다. "호스트홈으로" · "지도보기" 링크도 그때). 상태 칩은 GUI에 없지만 승인 대기 주문은
 * 티켓상태 줄이 없어 상태를 볼 곳이 없으므로 이름 위에 남긴다(🤖 — 되돌리려면 칩 한 줄만 지운다).
 */
export function OrderSummaryWide({ detail }: { detail: OrderDetailState }) {
  const { order } = detail;
  const event = order.event;
  const rows: [string, string][] = [];
  if (event?.startAt && isKstDateTime(event.startAt)) {
    rows.push(['일자', dotDateShortWeekday(event.startAt)]);
    rows.push(['시간', formatKstTime(event.startAt)]);
  }
  rows.push(['티켓', `${order.ticket.name ?? '—'} / ${order.quantity}매`]);
  const title = event ? (
    <Txt typography="title" lines={2}>
      {event.name ?? UNNAMED_EVENT}
    </Txt>
  ) : (
    <span data-testid="event-removed">
      <Txt typography="title" color={colors.textTertiaryLabel} lines={2}>
        {DELETED_EVENT}
      </Txt>
    </span>
  );
  return (
    <section aria-label="공연" className={p.summaryWide}>
      <OrderPoster
        src={event?.posterImageUrl ?? null}
        className={p.summaryWidePoster}
        sizes="193px"
      />
      <Flex direction="column" gap={4} className={p.summaryWideText}>
        {detail.statusView && (
          <span>
            <OrderStatusChips view={detail.statusView} />
          </span>
        )}
        {event ? (
          <Link href={eventHref(event.eventId)} className={s.plainLink}>
            {title}
          </Link>
        ) : (
          title
        )}
        <dl className={p.summaryWideTable}>
          {rows.map(([label, value]) => (
            <div key={label} className={p.summaryWideRow}>
              <Txt as="dt" typography="headingSmEmphasized">
                {label}
              </Txt>
              <Txt as="dd" typography="headingSm" lines={1}>
                {value}
              </Txt>
            </div>
          ))}
        </dl>
      </Flex>
    </section>
  );
}
