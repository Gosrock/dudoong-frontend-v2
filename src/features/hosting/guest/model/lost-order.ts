import type { QueryClient } from '@tanstack/react-query';

import { hostOrderQuery } from '@/api/order/queries';
import type { BulkOrderResultResponse, HostOrderDetail } from '@/api/order/schema';
import { readNow } from '@/api/uncertain';

import type { OrderActionKey } from './guest-rules';

/** 그 처리가 끝난 주문인지 */
const isDone: Record<OrderActionKey, (order: HostOrderDetail['order']) => boolean> = {
  approve: (o) => o.status === 'APPROVED',
  refuse: (o) => o.status === 'REFUSED',
  cancel: (o) => o.status === 'CANCELED',
  completeRefund: (o) => o.refundStatus === 'COMPLETED',
};

/** 끊긴 주문 처리가 반영됐는지 GR-2로 본다(`confirmLost` 확인 — patterns §4-5). 아니면 null */
export async function readProcessedOrder(
  queryClient: QueryClient,
  eventId: string,
  orderUuid: string,
  key: OrderActionKey,
): Promise<HostOrderDetail | null> {
  const detail = await readNow<HostOrderDetail>(queryClient, hostOrderQuery(eventId, orderUuid));
  return isDone[key](detail.order) ? detail : null;
}

/**
 * 끊긴 일괄 처리(R-7 · R-8)가 모두 반영됐는지. 서버가 보낸 순서로 처리하므로 마지막 주문부터 본다 — 아직이면 나머지는 읽지 않는다.
 * 하나라도 처리되지 않았으면 이유를 몰라 null(결과를 모른다고 안내하고 목록을 다시 읽는다)
 */
export async function readProcessedOrders(
  queryClient: QueryClient,
  eventId: string,
  orderUuids: readonly string[],
  key: 'approve' | 'refuse',
): Promise<BulkOrderResultResponse | null> {
  const read = (uuid: string) => readProcessedOrder(queryClient, eventId, uuid, key);
  const last = orderUuids.at(-1);
  if (last === undefined || !(await read(last))) return null;
  const rest = await Promise.all(orderUuids.slice(0, -1).map(read));
  if (rest.includes(null)) return null;
  return {
    succeeded: orderUuids.length,
    failed: 0,
    notProcessed: 0,
    results: orderUuids.map((orderUuid) => ({
      orderUuid,
      success: true,
      errorCode: null,
      reason: null,
    })),
  };
}
