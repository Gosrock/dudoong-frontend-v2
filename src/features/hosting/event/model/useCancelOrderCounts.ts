'use client';

import { useQuery } from '@tanstack/react-query';

import type { Dashboard } from '@/api/dashboard/schema';
import { hostOrdersQuery } from '@/api/order/queries';

import {
  cancelCountsFromOrders,
  type CancelOrderCounts,
  PAID_COUNT_PAGE_SIZE,
  paidOrdersFromStats,
} from './event-cancel';

/**
 * 공연 취소 확인 창 안내의 주문 수(Q247). 대시보드 통계(GD-1)로 먼저 가르고, 무료 · 유료가 섞여 모를 때만 창이 열린 동안(`open`)
 * GR-1 승인 완료 주문 한 쪽을 읽어 센다. 읽는 동안 · 실패 · 한 쪽을 넘으면 `paid`가 null(그 수 없이 안내). 통계가 없으면 null
 */
export function useCancelOrderCounts(
  eventId: string,
  dashboard: Dashboard | null,
  open: boolean,
): CancelOrderCounts | null {
  const paid = dashboard && paidOrdersFromStats(dashboard);
  const unknown =
    dashboard !== null && paid === null && dashboard.orders.approved <= PAID_COUNT_PAGE_SIZE;
  const { data, isFetching, isError } = useQuery({
    ...hostOrdersQuery(eventId, { status: 'APPROVED', size: PAID_COUNT_PAGE_SIZE }),
    enabled: open && unknown,
  });
  if (!dashboard) return null;
  const { pendingApprove, approved } = dashboard.orders;
  // 다시 열면 지난번 응답이 캐시에 남아 있다 — 새로 다 읽은 값만 쓴다
  const fresh = unknown && !isFetching && !isError ? data : undefined;
  return (fresh && cancelCountsFromOrders(fresh)) || { pendingApprove, approved, paid };
}
