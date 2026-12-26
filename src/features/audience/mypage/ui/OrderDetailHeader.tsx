'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';

import { DELETED_EVENT, UNNAMED_EVENT } from '@/features/shared/event-labels';
import { eventHref } from '@/features/shared/routes';
import { InfoRow } from '@/ui/components/InfoRow/InfoRow';
import { Flex } from '@/ui/primitives/Flex';
import { Txt } from '@/ui/primitives/Txt';
import { colors } from '@/ui/theme/colors';

import { type OrderFact, orderFacts } from '../model/order-facts';
import type { OrderDetailState } from '../model/useOrderDetail';
import * as s from './mypage.css';
import * as p from './OrderDetail.css';
import { OrderPoster, OrderStatusChips } from './OrderParts';

/** 주문상세 머리 줄 — DS `list` First · text "주문일시" + 주문 일시(gui 모바일 `2360:8544` · PC `2390:33207`) */
export function OrderTopLine({ detail }: { detail: OrderDetailState }) {
  // 값 글자는 이 줄만 `text/secondary-label`(gui override — DS 기본은 브랜드 색)
  return (
    <InfoRow
      hierarchy="first"
      label="주문일시"
      value={
        <Txt typography="labelMd" color={colors.textSecondaryLabel}>
          {detail.order.orderedAt ?? ''}
        </Txt>
      }
    />
  );
}

/** 값 옆 회색 밑줄 링크 — 지도는 카카오맵 새 탭 */
function FactLink({ link }: { link: NonNullable<OrderFact['link']> }): ReactNode {
  return link.external ? (
    <a
      href={link.href}
      target="_blank"
      rel="noopener noreferrer"
      className={p.subLink}
      aria-label={link.ariaLabel}
    >
      {link.label}
    </a>
  ) : (
    <Link href={link.href} className={p.subLink}>
      {link.label}
    </Link>
  );
}

/**
 * 주문 요약 — 포스터 + 공연 이름(Kartrider, 공연 상세 링크) + 이름 · 값 표(호스트 · 일자 · 시간 · 장소).
 * - 모바일(GUI `2360:8336` · 제목 두 줄 `2615:3193` — Design Sync #713~#717): 포스터 107×151 · 사이 24 · 상태 칩 → 8 → 이름 18 → 표 12. [호스트홈으로] · [지도보기]는 그림에 없다(체크아웃 요약과 같이 PC에만)
 * - PC(GUI `2390:33008` · 1024 `2404:2434` — #553 · #554 · #722 · #727): 포스터 193×273 · 상태 칩(large) → 8 → 이름 28 →
 *   16 → 표 16(이름 700 · 값 500), 호스트 옆 [호스트홈으로] ·
 *   장소 옆 [지도보기](`2390:33024` · `2390:33029`)
 *
 * 공연 이름은 길어도 자르지 않는다(#714). 상태 칩은 모바일 · PC 모두(PC `2626:2983` — #722) —
 * 환불요청 · 환불완료를 구분할 곳이 여기뿐이다(발급된 티켓은 둘 다 "취소됨"). 삭제된 공연은 표에 넣을 값이 없어 PC는 표를 그리지 않는다(모바일은 자리가 바뀌지 않게 그대로).
 */
export function OrderSummary({ detail, desktop }: { detail: OrderDetailState; desktop: boolean }) {
  const { order } = detail;
  const event = order.event;
  const facts = orderFacts(order);
  const titleStyle = desktop
    ? ({ typography: 'title' } as const)
    : ({ typography: 'titleSm', className: p.summaryTitle } as const);
  const title = event ? (
    <Txt {...titleStyle}>{event.name ?? UNNAMED_EVENT}</Txt>
  ) : (
    <span data-testid="event-removed">
      <Txt {...titleStyle} color={colors.textTertiaryLabel}>
        {DELETED_EVENT}
      </Txt>
    </span>
  );
  return (
    <section aria-label="공연" className={desktop ? p.summaryWide : p.summary}>
      <OrderPoster
        src={event?.posterImageUrl ?? null}
        className={desktop ? p.summaryWidePoster : p.summaryPoster}
        sizes={desktop ? '193px' : '107px'}
      />
      <Flex direction="column" gap={2} className={p.summaryText}>
        <span>
          <OrderStatusChips view={detail.statusView} />
        </span>
        {event ? (
          <Link href={eventHref(event.eventId)} className={s.plainLink}>
            {title}
          </Link>
        ) : (
          title
        )}
        {(!desktop || facts.length > 0) && (
          <dl className={desktop ? p.summaryTableWide : p.summaryTable}>
            {facts.map(({ label, value, link }) => {
              // 링크는 PC에만(모바일 GUI에 없음)
              const shownLink = desktop ? link : undefined;
              return (
                <div key={label} className={p.summaryRow}>
                  <Txt as="dt" typography={desktop ? 'headingSmEmphasized' : 'labelSm'}>
                    {label}
                  </Txt>
                  <Txt
                    as="dd"
                    typography={desktop ? 'headingSm' : 'labelSm'}
                    className={shownLink && p.valueWithLink}
                  >
                    <span className={p.summaryValue}>{value}</span>
                    {shownLink && <FactLink link={shownLink} />}
                  </Txt>
                </div>
              );
            })}
          </dl>
        )}
      </Flex>
    </section>
  );
}
