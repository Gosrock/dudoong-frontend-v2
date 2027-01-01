'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef, useState } from 'react';

import { UNCERTAIN_ERROR_MESSAGE } from '@/api/error-toast';
import { getErrorCode, getErrorStatus, isSessionLost } from '@/api/errors';
import {
  approveOrderMutation,
  bulkApproveOrdersMutation,
  bulkRefuseOrdersMutation,
  refuseOrderMutation,
} from '@/api/order/mutations';
import { hostOrderQuery } from '@/api/order/queries';
import {
  BULK_NOT_PROCESSED,
  BULK_ORDER_MAX,
  type BulkOrderResultResponse,
  type HostOrderElement,
  type RefuseOrderRequest,
} from '@/api/order/schema';
import { confirmLost } from '@/api/uncertain';
import {
  invalidateEventStatus,
  invalidateExact,
} from '@/features/hosting/shared/model/event-cache';
import { useEventScope } from '@/features/hosting/shared/model/useEventScope';
import { trackEvent } from '@/utils/analytics/gtag';
import { type Result, tryCatch } from '@/utils/try-catch';

import { invalidateGuestLists, patchOrderRows } from './guest-cache';
import { orderActionsOf } from './guest-rules';
import { readProcessedOrder, readProcessedOrders } from './lost-order';

export type BulkKind = 'approve' | 'refuse';
export type BulkResult = {
  kind: BulkKind;
  succeeded: number;
  /** 실패한 주문과 서버 에러 코드(코드가 없는 실패는 null — 안내에서는 "알 수 없는 오류") */
  failed: { orderUuid: string; code: string | null }[];
};

/**
 * 결과 토스트 문구(GUI `1029:5720` "2건을 승인했어요." · 일부 실패 `1268:11543` "1건을 승인했어요. 2건은 승인하지 못했어요." ·
 * 전부 실패 `1268:11544` "2건 모두 승인하지 못했어요." — #175). 결과를 모르면(`isBulkResultUnknown`) 띄우지 않는다
 */
export function bulkResultMessage({ kind, succeeded, failed }: BulkResult): string {
  const verb = kind === 'approve' ? '승인' : '거절';
  if (failed.length === 0) return `${succeeded}건을 ${verb}했어요.`;
  if (succeeded === 0) return `${failed.length}건 모두 ${verb}하지 못했어요.`;
  return `${succeeded}건을 ${verb}했어요. ${failed.length}건은 ${verb}하지 못했어요.`;
}

/**
 * 실패 이유 이름(가이드 `2510:11573` "화면에 보이는 이름", #615) — 코드로 나눈다. 표에 없는 코드는 모두 "알 수 없는 오류"
 */
const FAILURE_LABEL: Record<string, string> = {
  Ticket_Item_400_1: '재고 부족',
  Ticket_Item_400_6: '1인 구매 제한 초과',
  Order_400_14: '탈퇴한 주문자',
  Order_400_3: '이미 처리된 주문',
  Order_400_5: '이미 처리된 주문',
  // 그 사이 승인되고 입장 · 선물까지 된 주문
  Order_400_30: '이미 처리된 주문',
  Order_400_9: '시작된 공연',
  Event_400_5: '판매 중이 아닌 공연',
  Event_400_6: '시작된 공연',
  Event_400_30: '취소된 공연',
  [BULK_NOT_PROCESSED]: '응답 지연',
};
const UNKNOWN_FAILURE_LABEL = '알 수 없는 오류';
/** 승인 실패 뒤 거절로 정리하라고 안내하는 이유(가이드 `2510:11573` "뒤 문장 (승인 실패)") */
const CLEAN_UP_BY_REFUSE = new Set(['Ticket_Item_400_1', 'Ticket_Item_400_6', 'Order_400_14']);
/** 공연 상태가 화면과 다르다는 실패 — 공연(GE-3)을 다시 읽어 버튼을 맞춘다. 주문 상세(`useOrderDetail`)와 같은 코드.
 * 승인도 거절도 할 수 없어 뒤 문장이 없다(#619) */
const EVENT_CHANGED = new Set(['Event_400_5', 'Event_400_6', 'Event_400_30', 'Order_400_9']);
/** 그 사이 처리돼 목록을 다시 읽은 실패 — 뒤 문장이 없다 */
const ALREADY_DONE = new Set(['Order_400_3', 'Order_400_5', 'Order_400_30']);

/** 응답을 받지 못한 실패(`isUncertainChange`와 같은 코드) — 이미 반영됐을 수 있다 */
const UNCERTAIN = new Set(['TIMEOUT', 'NETWORK']);

/** 응답을 받지 못한 주문이 있어 결과를 모르는지 — 표 위 안내가 확인 문구가 되고 결과 토스트는 띄우지 않는다(디자이너 답 2026-12-25, 코멘트 `1999000148`) */
export const isBulkResultUnknown = ({ failed }: BulkResult) =>
  failed.some(({ code }) => code !== null && UNCERTAIN.has(code));

/** 뒤 문장은 하나만 — 승인은 "거절로 정리" > "다시 시도", 거절은 "다시 시도". 뒤 문장이 없는 이유(이미 처리된 주문 · 시작된 공연 ·
 * 판매 중이 아닌 공연)뿐이면 없다(가이드 `2510:11643`) */
function failureTailOf(kind: BulkKind, codes: readonly (string | null)[]): string | null {
  const open = codes.filter((c) => !(c && (ALREADY_DONE.has(c) || EVENT_CHANGED.has(c))));
  if (open.length === 0) return null;
  if (kind === 'approve' && open.some((c) => c && CLEAN_UP_BY_REFUSE.has(c))) {
    return '주문은 승인 대기로 남아 있어요. 거절로 정리해 주세요.';
  }
  return '잠시 후 다시 시도해 주세요.';
}

/**
 * 표 위 실패 안내(가이드 `2510:11553`, #615): "{n}건을 승인하지 못했어요. {이유} n건 · {이유} n건. {뒤 문장}".
 * 전부 실패면 "{n}건 모두 …"(GUI `1268:11544`, #175). 실패가 없으면 null.
 * 응답을 받지 못한 주문이 있으면 결과를 알 수 없어 이유를 세지 않고 안내 전체를 확인 문구로 바꾼다(가이드 `2512:11574`, #619)
 */
export function bulkFailureNotice(result: BulkResult): string | null {
  const { kind, succeeded, failed } = result;
  if (failed.length === 0) return null;
  if (isBulkResultUnknown(result)) return UNCERTAIN_ERROR_MESSAGE;
  const verb = kind === 'approve' ? '승인' : '거절';
  const head =
    succeeded === 0
      ? `${failed.length}건 모두 ${verb}하지 못했어요.`
      : `${failed.length}건을 ${verb}하지 못했어요.`;
  const counts = new Map<string, number>();
  for (const { code } of failed) {
    const label = (code && FAILURE_LABEL[code]) || UNKNOWN_FAILURE_LABEL;
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  const breakdown = `${[...counts].map(([label, n]) => `${label} ${n}건`).join(' · ')}.`;
  const tail = failureTailOf(
    kind,
    failed.map((f) => f.code),
  );
  return [head, breakdown, tail].filter(Boolean).join(' ');
}

/** 일괄 API가 없는 서버(운영 2.5.3 — 컷오버 전)의 응답. 이때는 단건 API를 차례로 부른다 */
const isBulkUnsupported = (e: unknown) => {
  const status = getErrorStatus(e);
  return status === 404 || status === 405;
};

/** 보내기 — `tryCatch(m.mutateAsync(…))` 결과(에러를 던지지 않는다) */
type Send = (orderUuids: string[]) => Promise<Result<BulkOrderResultResponse>>;
type SendOne = (orderUuid: string) => Promise<Result<unknown>>;

/**
 * 고른 주문을 일괄 API(R-7 · R-8)로 처리한다 — 순수 실행부(테스트용으로 뺐다).
 * - 50건씩 나눠 보낸다(`BULK_ORDER_MAX`). 서버가 한 주문씩 차례로 처리하고 주문마다 결과를 준다
 * - `ORDER_BULK_NOT_PROCESSED`(서버 20초 상한)인 주문만 다시 보낸다. 한 번 보낸 묶음에서 하나도 처리되지 않으면 멈추고 그 주문들은 실패로 둔다
 * - 요청 전체가 404·405(일괄 API가 없는 서버)면 남은 주문을 단건 API로 차례로 부른다(예전 방식 — 동시에 부르지 않는다)
 * - 요청 전체가 그 밖의 이유로 실패하면 남은 주문 모두 그 이유로 실패
 */
export async function runBulkOrders(
  kind: BulkKind,
  orderUuids: readonly string[],
  send: Send,
  sendOne: SendOne,
): Promise<{ result: BulkResult; succeededUuids: string[] } | null> {
  const result: BulkResult = { kind, succeeded: 0, failed: [] };
  const succeededUuids: string[] = [];
  let queue = [...new Set(orderUuids)];
  let bulkSupported = true;
  while (queue.length > 0) {
    if (!bulkSupported) {
      // 차례로 — 같은 티켓 재고를 두고 동시에 승인하면 서버가 재고 검사를 겹쳐 한다(1인 제한 · 재고)
      const uuid = queue.shift()!;
      const [, error] = await sendOne(uuid);
      if (isSessionLost(error)) return null;
      if (error) {
        result.failed.push({ orderUuid: uuid, code: getErrorCode(error) });
      } else {
        result.succeeded += 1;
        succeededUuids.push(uuid);
      }
      continue;
    }
    const chunk = queue.slice(0, BULK_ORDER_MAX);
    const [res, error] = await send(chunk);
    if (error) {
      if (isSessionLost(error)) return null;
      if (isBulkUnsupported(error)) {
        bulkSupported = false;
        continue;
      }
      const code = getErrorCode(error);
      result.failed.push(...queue.map((orderUuid) => ({ orderUuid, code })));
      break;
    }
    const notProcessed: string[] = [];
    for (const r of res.results) {
      if (r.errorCode === BULK_NOT_PROCESSED) {
        notProcessed.push(r.orderUuid);
      } else if (r.success) {
        result.succeeded += 1;
        succeededUuids.push(r.orderUuid);
      } else {
        result.failed.push({ orderUuid: r.orderUuid, code: r.errorCode });
      }
    }
    const rest = queue.slice(chunk.length);
    if (notProcessed.length === chunk.length) {
      // 하나도 처리되지 않았다 — 다시 보내도 같을 것이라 멈춘다
      result.failed.push(
        ...[...notProcessed, ...rest].map((orderUuid) => ({
          orderUuid,
          code: BULK_NOT_PROCESSED,
        })),
      );
      break;
    }
    queue = [...notProcessed, ...rest];
  }
  return { result, succeededUuids };
}

/**
 * 예매자 관리 주문 여러 개 선택 → 한 번에 승인·거절(GUI `1029:5422` · `989:693`, #113 · #120 — 2026-11-01).
 *
 * - 일괄 API R-7 · R-8(백엔드 #929 — B34, 2.5.7)로 보낸다(`runBulkOrders` — 50건씩, 처리되지 않은 주문만 다시). 운영 2.5.3처럼 API가
 *   없으면 단건 PR-3 · PR-4를 차례로 부른다
 * - 결과: 성공·실패 건수 + 실패 이유(코드로 나눈 이름)
 * - 고를 수 있는 행: 매니저 이상 + 승인 대기 + 승인·거절이 열린 공연(OPEN · 시작 전 — `orderActionsOf`)
 * - 끝나면 처리한 주문 상세(GR-2)·목록·대시보드·티켓 판매 수치를 다시 읽는다(일괄 응답에는 주문 상세가 없다)
 */
export function useBulkOrderActions(eventId: string) {
  const queryClient = useQueryClient();
  const scope = useEventScope(eventId);
  // 응답이 끊기면 다시 보내지 않고 GR-2로 확인한다(patterns §4-5)
  const bulkApproveM = useMutation({
    mutationFn: confirmLost(bulkApproveOrdersMutation(eventId).mutationFn, (v) =>
      readProcessedOrders(queryClient, eventId, v.orderUuids, 'approve'),
    ),
  });
  const bulkRefuseM = useMutation({
    mutationFn: confirmLost(bulkRefuseOrdersMutation(eventId).mutationFn, (v) =>
      readProcessedOrders(queryClient, eventId, v.orderUuids, 'refuse'),
    ),
  });
  const approveM = useMutation({
    mutationFn: confirmLost(approveOrderMutation(eventId).mutationFn, (uuid) =>
      readProcessedOrder(queryClient, eventId, uuid, 'approve'),
    ),
  });
  const refuseM = useMutation({
    mutationFn: confirmLost(refuseOrderMutation(eventId).mutationFn, (v) =>
      readProcessedOrder(queryClient, eventId, v.orderUuid, 'refuse'),
    ),
  });
  const [pending, setPending] = useState<BulkKind | null>(null);
  // `pending`(state)은 다시 그린 뒤에야 바뀐다 — 두 번 빨리 누르면 둘째 요청이 갔다(직접 써 보기 2026-12-19). ref로 막는다
  const running = useRef(false);

  const isSelectable = useCallback(
    (o: Pick<HostOrderElement, 'status' | 'refundStatus'>) =>
      orderActionsOf(o, { ...scope.event, myRole: scope.role }).some(
        (a) => a.key === 'approve' && a.enabled,
      ),
    [scope.event, scope.role],
  );

  const run = useCallback(
    async (
      kind: BulkKind,
      orderUuids: readonly string[],
      send: Send,
      sendOne: SendOne,
    ): Promise<BulkResult | null> => {
      if (running.current || orderUuids.length === 0) return null;
      running.current = true;
      setPending(kind);
      try {
        const out = await runBulkOrders(kind, orderUuids, send, sendOne);
        // 다시 읽기를 기다리지 않는다(patterns §6) — 처리한 행은 바로 바꿔 또 누르지 않게 한다
        const done = out?.succeededUuids ?? [];
        if (done.length > 0) {
          trackEvent(kind === 'approve' ? 'approve_order' : 'refuse_order', {
            event_id: eventId,
            count: done.length,
            method: 'list',
          });
        }
        patchOrderRows(queryClient, eventId, done, {
          status: kind === 'approve' ? 'APPROVED' : 'REFUSED',
        });
        for (const uuid of done) {
          void invalidateExact(queryClient, hostOrderQuery(eventId, uuid).queryKey);
        }
        void invalidateGuestLists(queryClient, eventId, { ticketAvailabilityChanged: true });
        if (out?.result.failed.some((f) => f.code && EVENT_CHANGED.has(f.code))) {
          void invalidateEventStatus(queryClient, eventId);
        }
        return out?.result ?? null;
      } finally {
        running.current = false;
        setPending(null);
      }
    },
    [eventId, queryClient],
  );

  return {
    /** 고를 수 있는 행인지(체크박스·행 [거절][승인]을 그릴지) */
    isSelectable,
    pending,
    approveMany: (orderUuids: readonly string[]) =>
      run(
        'approve',
        orderUuids,
        (chunk) => tryCatch(bulkApproveM.mutateAsync({ orderUuids: chunk })),
        (uuid) => tryCatch(approveM.mutateAsync(uuid)),
      ),
    refuseMany: (orderUuids: readonly string[], body: RefuseOrderRequest) =>
      run(
        'refuse',
        orderUuids,
        (chunk) => tryCatch(bulkRefuseM.mutateAsync({ orderUuids: chunk, ...body })),
        (uuid) => tryCatch(refuseM.mutateAsync({ orderUuid: uuid, body })),
      ),
  };
}
