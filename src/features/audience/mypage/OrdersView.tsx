'use client';

import Link from 'next/link';

import { isSessionLost } from '@/api/errors';
import { AsyncBoundary } from '@/ui/components/AsyncBoundary/AsyncBoundary';
import { EmptyState, EmptyStateAction } from '@/ui/components/EmptyState/EmptyState';
import { LoadMoreSentinel } from '@/ui/components/LoadMoreSentinel/LoadMoreSentinel';
import { ScrollTopButton } from '@/ui/components/ScrollTopButton/ScrollTopButton';
import { Skeleton } from '@/ui/components/Skeleton/Skeleton';
import { SortButton } from '@/ui/components/SortButton/SortButton';
import { useMediaQueries } from '@/ui/hooks/useMediaQueries';
import { Icon } from '@/ui/icons/Icon';
import { Flex } from '@/ui/primitives/Flex';
import { Txt } from '@/ui/primitives/Txt';

import { orderDateLabel } from './model/order-card';
import { useMyOrders } from './model/useMyOrders';
import * as p from './OrdersView.css';
import * as s from './ui/mypage.css';
import { OrderListSummary, OrderStatusChips } from './ui/OrderParts';

/**
 * `/orders` 주문내역 — GUI `1047:32381` 주문내역(2026-11-07 Ready, 모바일 390). PC는 `[WEB] 주문내역` `2390:5365`(1440) ·
 * `2404:2256`(1024)(Design Sync #552 · #555, 2026-12-20 Ready): 제목 24 · 정렬 오른쪽 · 카드 2열(테두리 · 모서리 16) · 맨 위로.
 * 정렬 "최신순 ⌄"(SortButton + 메뉴 — #532, 오래된순은 서버 대기 B75-3) / 카드(#532): [상태 칩] 주문 날짜 … [상세내역 ›] /
 * 포스터 · 공연 이름 · 일자 · 티켓 / 수량 · 금액(호스트 · 장소는 서버 대기 B100). 카드 전체가 주문상세 링크.
 * 무한 목록 하단은 공용 `LoadMoreSentinel`.
 */
export function OrdersView() {
  return (
    <main className={s.widePage}>
      <Txt as="h1" typography="headingMdEmphasized" className={`${s.title} ${s.wideTitle}`}>
        주문내역
      </Txt>
      <AsyncBoundary holdOn={isSessionLost} pending={<OrdersSkeleton />}>
        <OrderList />
      </AsyncBoundary>
    </main>
  );
}

function OrderList() {
  const list = useMyOrders();
  const viewport = useMediaQueries();
  if (list.empty) {
    // FIGMA-CUSTOM 아님 — 빈 상태는 와이어에 없다(Tomato 10-24 "빈 상태 만들기" 미해결). DS EmptyState로(Figma 코멘트 — 디자인 없음)
    return (
      <div className={s.stateBox}>
        <EmptyState
          title="아직 주문한 공연이 없어요"
          description="마음에 드는 공연을 찾아 예매해 보세요."
          action={<EmptyStateAction href="/events">공연 둘러보기</EmptyStateAction>}
        />
      </div>
    );
  }
  return (
    <>
      <div className={p.toolbar}>
        {/* DS SortButton(gui `1047:32385`) — #532(2026-12-17) "최신순 / 오래된순". O-2에 정렬 파라미터가 없어(B75-3) 메뉴는 열리되
            "오래된순"은 비활성(🤖 — 서버 답 뒤 켠다). 옛(#381 결정 2): 고를 것이 없어 ⌄ 없이 글자만 */}
        <SortButton options={list.sortOptions} value={list.sort} onChange={() => {}} />
      </div>
      <ul className={`${s.list} ${s.cardGrid}`} aria-label="주문 목록">
        {list.orders.map((o) => (
          <li key={o.orderUuid} className={s.cardRow} data-testid="order-row">
            <Link href={o.href} className={p.cardLink}>
              {/* 머리 줄(gui `2367:21569`): [상태 칩] 주문 날짜 … 상세내역 › — 칩은 승인대기 · 승인완료 · 승인거절만(#381) */}
              <Flex justify="space-between" align="center" gap={2}>
                <Flex align="center" gap={2}>
                  {o.chip && <OrderStatusChips view={o.chip} />}
                  <Txt typography="labelMd">{orderDateLabel(o.orderedAt) ?? ''}</Txt>
                </Flex>
                <Flex align="center" gap={1} className={p.detailLabel}>
                  <Txt typography="labelMd">상세내역</Txt>
                  <Icon name="chevron-right" size={12} />
                </Flex>
              </Flex>
              <OrderListSummary
                event={o.event}
                ticketName={o.ticketName}
                quantity={o.quantity}
                amount={o.totalAmount}
              />
            </Link>
          </li>
        ))}
      </ul>
      <LoadMoreSentinel list={list} />
      {/* 맨 위로(gui `2390:5421` — PC 프레임에만). 모바일에서 CSS로만 숨기면 `data-fab`가 토스트를 올리므로 마운트 뒤 PC일 때만 */}
      {viewport === 'desktop' && <ScrollTopButton />}
    </>
  );
}

function OrdersSkeleton() {
  return (
    <div aria-busy="true">
      <Flex direction="column" gap={4} padding={5}>
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} height={140} />
        ))}
      </Flex>
    </div>
  );
}
