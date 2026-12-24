import type { QueryClient } from '@tanstack/react-query';

import { eventDashboardQuery } from '@/api/dashboard/queries';
import { hostIssuedTicketsKey } from '@/api/issued-ticket/queries';
import { hostOrderQuery, hostOrdersKey, hostRefundsKey } from '@/api/order/queries';
import type {
  HostOrderDetail,
  HostOrderElement,
  HostOrderList,
  RefundElement,
} from '@/api/order/schema';
import type { Page } from '@/api/shared/page';
import { invalidateExact } from '@/features/hosting/shared/model/event-cache';
import {
  invalidatePublicTickets,
  invalidateTickets,
} from '@/features/hosting/shared/model/ticket-cache';

/**
 * 주문 처리(PR-3·PR-4·PR-5·PF-2) 뒤 반영(plan P13a "승인·거절 뒤 상태 탭 counts가 갱신됨").
 * - 응답(처리 뒤 주문 상세)은 GR-2 키에 넣고, 받아 둔 주문 · 환불 목록의 그 행도 바로 바꾼다
 * - 다시 읽기는 기다리지 않는다(patterns §6)
 * - 주문 목록(GR-1 — 상태 탭 `counts`)·환불 목록(GF-1)·발급 티켓(GI-1·GI-2)·대시보드(GD-1)를 무효화한다
 * - 승인·거절·승인 후 취소는 티켓 판매 수치가 바뀐다 — 티켓 관리 목록(T-1 `pendingApproveCount`·잠금·판매)과 관객 GP-5
 *   (`remaining`·`isSoldOut`·`isPurchasable`)도 정확히 무효화한다. 서버가 잔여에서 승인 대기 수량을 빼므로(`V2PublicTicketItemMapper`·
 *   `V2ReadTicketItemsUseCase`) 거절도 바꾼다. 환불 완료(PF-2)는 이미 취소된 주문이라 바꾸지 않는다
 */
export function applyChangedOrder(
  queryClient: QueryClient,
  eventId: string,
  detail: HostOrderDetail,
  { ticketAvailabilityChanged }: { ticketAvailabilityChanged: boolean },
) {
  queryClient.setQueryData(hostOrderQuery(eventId, detail.order.orderUuid).queryKey, detail);
  const { orderUuid, status, refundStatus, refuseReasonType, refuseReason, cancelReason } =
    detail.order;
  patchOrderRows(queryClient, eventId, [orderUuid], {
    status,
    refundStatus,
    refuseReasonType,
    refuseReason,
    cancelReason,
  });
  patchRefundRows(queryClient, eventId, detail);
  void invalidateGuestLists(queryClient, eventId, { ticketAvailabilityChanged });
}

/** 주문 목록(GR-1) 캐시의 행을 바로 바꾼다 — 다시 읽기 전에 이미 처리한 주문을 또 누르지 않게(건수 · 탭은 다시 읽은 값으로) */
export function patchOrderRows(
  queryClient: QueryClient,
  eventId: string,
  orderUuids: readonly string[],
  patch: Partial<HostOrderElement>,
) {
  const done = new Set(orderUuids);
  queryClient.setQueriesData<HostOrderList>(
    { queryKey: [...hostOrdersKey(eventId), 'list'] },
    (list) =>
      list && {
        ...list,
        orders: {
          ...list.orders,
          content: list.orders.content.map((o) => (done.has(o.orderUuid) ? { ...o, ...patch } : o)),
        },
      },
  );
}

/**
 * 환불 목록(GF-1) 캐시에서 그 주문 행을 응답 값으로 바로 바꾼다 — 다시 읽기가 끝나기 전에도 [환불 완료]가 사라지고
 * '환불 완료'로 보인다(스테이징 QA #106 §5 — 누른 뒤 목록이 그대로 '환불 요청'). 다시 읽기는 그대로 한다
 */
export function patchRefundRows(
  queryClient: QueryClient,
  eventId: string,
  detail: HostOrderDetail,
) {
  const o = detail.order;
  // 목록 키만(같은 접두 아래 건수 GF-1b `'counts'`는 모양이 다르다)
  queryClient.setQueriesData<Page<RefundElement>>(
    { queryKey: [...hostRefundsKey(eventId), 'list'] },
    (page) =>
      page
        ? {
            ...page,
            content: page.content.map((r) =>
              r.orderUuid === o.orderUuid
                ? {
                    ...r,
                    status: o.status,
                    refundStatus: o.refundStatus,
                    refundStatusChangedAt: detail.refundStatusChangedAt,
                  }
                : r,
            ),
          }
        : page,
  );
}

/** 목록·대시보드 다시 읽기(상세 키는 건드리지 않는다 — 열린 상세는 응답이나 `refetchOrder`로) */
export async function invalidateGuestLists(
  queryClient: QueryClient,
  eventId: string,
  { ticketAvailabilityChanged = false }: { ticketAvailabilityChanged?: boolean } = {},
) {
  const keys = [
    [...hostOrdersKey(eventId), 'list'],
    hostRefundsKey(eventId),
    hostIssuedTicketsKey(eventId),
  ];
  await Promise.all([
    ...keys.map((queryKey) => queryClient.invalidateQueries({ queryKey })),
    invalidateExact(queryClient, eventDashboardQuery(eventId).queryKey),
    ...(ticketAvailabilityChanged
      ? [invalidateTickets(queryClient, eventId), invalidatePublicTickets(queryClient, eventId)]
      : []),
  ]);
}

/** 상세 하나를 다시 읽는다(이미 처리됨·시작 후 등 — patterns §24 "GR-2 다시 읽기") + 목록 */
export async function refetchOrder(queryClient: QueryClient, eventId: string, orderUuid: string) {
  await Promise.all([
    queryClient.invalidateQueries({
      queryKey: hostOrderQuery(eventId, orderUuid).queryKey,
      exact: true,
    }),
    invalidateGuestLists(queryClient, eventId),
  ]);
}
