'use client';

import { useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { myOrdersQuery } from '@/api/order/queries';
import { flattenPages, infiniteListControls } from '@/api/shared/page';
import { orderHref } from '@/features/shared/routes';

import { orderCardChip } from './order-status';

/** 주문내역 정렬 메뉴(GUI `1047:32381` · Design Sync #532) — 서버에 있는 것은 최신순 하나(B75-3) */
export const ORDER_SORT_OPTIONS = [
  { value: 'LATEST', label: '최신순' },
  { value: 'OLDEST', label: '오래된순', disabled: true },
] as const;
export type OrderSort = (typeof ORDER_SORT_OPTIONS)[number]['value'];

/**
 * 주문내역(`/orders`, G11/O-2). 보호 화면이라 `<AsyncBoundary>` 안에서 첫 페이지를 `useSuspenseInfiniteQuery`로 읽는다 — 첫 로딩
 * 실패는 경계가 맡고, 다음 페이지 실패는 기존 행을 두고 하단 재시도(`nextPageError`·`retry`, patterns §12).
 * 정렬은 서버 최신순 하나, 상태 필터는 없다(Q36). 정렬 메뉴(#532 — 최신순 / 오래된순)는 `sortOptions`로 그리되 O-2에 정렬 파라미터가
 * 없어(B75-3) "오래된순"은 비활성(🤖 — 서버 답이 오면 `disabled`를 빼고 `sort`를 쿼리 키에 넣는다).
 * 상태 칩은 승인대기 · 승인완료 · 승인거절만(`orderCardChip` — 취소 · 환불 주문은 칩 없음, 보조 칩 없음, #381). 삭제된 공연(`event: null`)도 행은 그린다(`eventRemoved`).
 */
export function useMyOrders() {
  const list = useSuspenseInfiniteQuery(myOrdersQuery());
  const orders = useMemo(
    () =>
      flattenPages(list.data, (o) => o.orderUuid).map((o) => ({
        ...o,
        chip: orderCardChip(o.status),
        eventRemoved: o.event === null,
        href: orderHref(o.orderUuid),
      })),
    [list.data],
  );
  return {
    orders,
    empty: orders.length === 0,
    sort: 'LATEST' as OrderSort,
    sortOptions: ORDER_SORT_OPTIONS,
    sortLabel: '최신순',
    ...infiniteListControls(list),
  };
}
