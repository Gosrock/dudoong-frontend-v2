'use client';

import { useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { useDeferredValue, useMemo, useState } from 'react';

import { myOrdersQuery } from '@/api/order/queries';
import type { MyOrderSort } from '@/api/order/schema';
import { flattenPages, infiniteListControls } from '@/api/shared/page';
import { orderHref } from '@/features/shared/routes';

import { orderCardChip } from './order-status';

/** 주문내역 정렬 메뉴(GUI `1047:32381` · Design Sync #532) — O-2 `sort`(Api 2.5.28) */
export const ORDER_SORT_OPTIONS = [
  { value: 'LATEST', label: '최신순' },
  { value: 'OLDEST', label: '오래된순' },
] as const satisfies readonly { value: MyOrderSort; label: string }[];

/**
 * 주문내역(`/orders`, G11/O-2). 보호 화면이라 `<AsyncBoundary>` 안에서 첫 페이지를 `useSuspenseInfiniteQuery`로 읽는다 — 첫 로딩
 * 실패는 경계가 맡고, 다음 페이지 실패는 기존 행을 두고 하단 재시도(`nextPageError`·`retry`, patterns §12).
 * 정렬(#532 — 최신순 / 오래된순)은 O-2 `sort`(이슈 #578). 바꾸면 버튼 글자는 바로 바뀌고 앞 목록은 새 정렬이 읽힐 때까지 남는다
 * (`useDeferredValue` — 화면이 스켈레톤으로 빠지지 않게, 그동안 `sorting`). 상태 필터는 없다(Q36).
 * 상태 칩은 승인대기 · 승인완료 · 승인거절만(`orderCardChip` — 취소 · 환불 주문은 칩 없음, 보조 칩 없음, #381). 삭제된 공연(`event: null`)도 행은 그린다(`eventRemoved`).
 */
export function useMyOrders() {
  const [sort, setSort] = useState<MyOrderSort>('LATEST');
  const listSort = useDeferredValue(sort);
  const list = useSuspenseInfiniteQuery(myOrdersQuery({ sort: listSort }));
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
    sort,
    setSort,
    sortOptions: ORDER_SORT_OPTIONS,
    /** 정렬을 바꾸고 다시 읽는 중 — `orders`는 앞 정렬 그대로 */
    sorting: listSort !== sort,
    ...infiniteListControls(list),
  };
}
