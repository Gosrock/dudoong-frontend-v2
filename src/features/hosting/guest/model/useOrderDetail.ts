'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { FALLBACK_ERROR_MESSAGE, notifyError } from '@/api/error-toast';
import { getErrorCode } from '@/api/errors';
import { isEventCanceled } from '@/api/event/schema';
import { type ErrorCodeHandlers, handleError } from '@/api/handle-error';
import {
  approveOrderMutation,
  cancelHostOrderMutation,
  completeRefundMutation,
  refuseOrderMutation,
} from '@/api/order/mutations';
import { hostOrderQuery } from '@/api/order/queries';
import type { HostOrderDetail } from '@/api/order/schema';
import { queryStatus } from '@/api/shared/query-status';
import { confirmLost } from '@/api/uncertain';
import { invalidateEventStatus } from '@/features/hosting/shared/model/event-cache';
import { useEventScope } from '@/features/hosting/shared/model/useEventScope';
import { can } from '@/features/shared/permission/model/can';
import { type Result, tryCatch } from '@/utils/try-catch';

import { applyChangedOrder, invalidateGuestLists, refetchOrder } from './guest-cache';
import {
  APPROVE_ERROR_MESSAGE,
  CANCEL_CONFIRM,
  CANCEL_REASON_ERROR,
  CANCEL_REASON_MAX,
  type CancelReasonKey,
  cancelReasonTextOf,
  DETAIL_MISSING_MESSAGE,
  expiredAnswersNoticeOf,
  hasCancelBlockingTicket,
  hasExpiredAnswer,
  isDudoongOrder,
  ORDER_ACTION_BLOCK_MESSAGE,
  type OrderActionKey,
  orderActionsOf,
  REFUND_ERROR_MESSAGE,
  REFUSE_CONFIRM,
  type RefuseForm,
  type RefuseReasonKey,
  toCancelBody,
  toRefuseBody,
  validateRefuse,
  WITHDRAW_ERROR_MESSAGE,
} from './guest-rules';
import { readProcessedOrder } from './lost-order';
import { useMissingDetail } from './useMissingDetail';

/** 공연 상태 · 시작 여부가 바뀌었다는 뜻이라 GE-3도 다시 읽을 코드 */
const EVENT_CHANGED_CODES: ReadonlySet<string> = new Set([
  'Event_400_5',
  'Event_400_6',
  'Order_400_9',
]);

const ACTION_ERROR_MESSAGE: Record<OrderActionKey, Record<string, string>> = {
  approve: APPROVE_ERROR_MESSAGE,
  refuse: WITHDRAW_ERROR_MESSAGE,
  cancel: WITHDRAW_ERROR_MESSAGE,
  completeRefund: REFUND_ERROR_MESSAGE,
};

/** 열려 있지 않은 주문의 처리 실패 문구 — 상세 안에 보이는 것과 같은 표 */
function elsewhereMessage(key: OrderActionKey, code: string): string {
  if (code === 'Order_404_1') return DETAIL_MISSING_MESSAGE;
  return ACTION_ERROR_MESSAGE[key][code] ?? FALLBACK_ERROR_MESSAGE;
}

const INITIAL_REFUSE: RefuseForm = { reasonType: null, reasonText: '' };

/**
 * 예매자 관리 주문 상세(GR-2) + 처리(PR-3 승인 · PR-4 거절 · PR-5 승인 후 취소 · PF-2 환불 완료), plan P13a.
 * 열기·닫기는 주소(`?order=` — `useGuestsUrlState`)가 정한다. 값·상태·동작만 돌려준다 — 시트·확인 팝업은 V.
 *
 * - 버튼: `actions`(매니저 이상, 상태별, 공연 시작 후 비활성 — `orderActionsOf`). 일반 멤버는 빈 목록
 * - 처리 성공: 응답을 GR-2에 넣고 GR-1(`counts`)·GF-1·GI-1·GD-1을 다시 읽는다(승인·취소는 T-1·GP-5도 — 재고)
 * - 승인 실패(재고·1인 제한·탈퇴): 안내 + 주문은 승인 대기로 남는다(거절로 정리). 이미 처리됨·공연 OPEN 아님·시작 후:
 *   안내 + GR-2·GE-3 다시 읽기(운영자 대리 처리 #828도 이 길로 흡수)
 * - 거절: 사유 4종, 기타는 문구 1~100자(`Order_400_18`은 칸 오류, #921). 입금 미확인은 환불 요청이 생기지 않는다는 안내(#929 B35).
 *   승인 후 취소: 사유 선택 100자. 입장·선물한 티켓이 있으면 막고, 서버가 `Order_400_30`이면 안내 + 다시 읽기
 * - 처리하는 사이 상세를 닫거나 다른 주문을 열었으면 안내를 그 상세에 붙이지 않고 토스트로 알린다(전수 리뷰 6-6)
 * - 404 `Order_404_1`(다른 공연·없는 주문 — 조회·처리 모두): 공용 404가 아니라 `onMissing()`(닫기) + 목록 다시 읽기 + `missingNotice`
 * - 약관 안내(legal-copy C-2~C-4): 두둥 주문이면 거절·취소 확인에 직접 환불 안내 줄(`refuseConfirm`·`cancelConfirm`)
 */
export function useOrderDetail(
  eventId: string,
  orderUuid: string | null,
  { onMissing }: { onMissing: () => void },
) {
  const queryClient = useQueryClient();
  const scope = useEventScope(eventId);
  const query = useQuery({
    ...hostOrderQuery(eventId, orderUuid ?? ''),
    enabled: orderUuid !== null,
  });
  const detail: HostOrderDetail | null = orderUuid !== null ? (query.data ?? null) : null;

  const [actionError, setActionError] = useState<string | null>(null);
  const [missingNotice, setMissingNotice] = useState<string | null>(null);
  const [pending, setPending] = useState<OrderActionKey | null>(null);
  // `pending`(state)은 다시 그린 뒤에야 바뀐다 — [승인]을 두 번 빨리 누르면 둘째 요청이 갔다(직접 써 보기 2026-12-19). ref로 막는다
  const running = useRef(false);
  const [refuse, setRefuse] = useState<RefuseForm>(INITIAL_REFUSE);
  const [refuseAttempted, setRefuseAttempted] = useState(false);
  const [refuseServerError, setRefuseServerError] = useState<string | null>(null);
  const [cancelReason, setCancelReasonState] = useState('');
  const [cancelReasonType, setCancelReasonType] = useState<CancelReasonKey | null>(null);

  // 다른 주문을 열면 폼·안내를 비운다(렌더 중 이전 값 비교 — 이펙트를 쓰지 않는다)
  const [seenUuid, setSeenUuid] = useState(orderUuid);
  if (seenUuid !== orderUuid) {
    setSeenUuid(orderUuid);
    setActionError(null);
    setRefuse(INITIAL_REFUSE);
    setRefuseAttempted(false);
    setRefuseServerError(null);
    setCancelReasonState('');
    setCancelReasonType(null);
  }

  // 지금 열린 주문 — 처리 응답이 왔을 때 시작한 주문과 같은지 본다. 화면을 떠나면(숨긴 `<Activity>` 포함) 없음
  const openUuid = useRef(orderUuid);
  useEffect(() => {
    openUuid.current = orderUuid;
    return () => {
      openUuid.current = null;
    };
  }, [orderUuid]);

  const missing = useCallback(() => {
    setMissingNotice(DETAIL_MISSING_MESSAGE);
    void invalidateGuestLists(queryClient, eventId);
    onMissing();
  }, [eventId, onMissing, queryClient]);

  // 조회 404 → 닫고 목록 다시 읽기. 안내는 렌더 중에, 닫기·무효화는 이펙트에서(`useMissingDetail`)
  const notFound = useMissingDetail({
    id: orderUuid,
    error: query.error,
    code: 'Order_404_1',
    onNotFound: () => setMissingNotice(DETAIL_MISSING_MESSAGE),
    afterNotFound: () => {
      void invalidateGuestLists(queryClient, eventId);
      onMissing();
    },
  });

  /** 안내 + 상세·목록 다시 읽기. `EVENT_CHANGED_CODES`면 GE-3도 */
  const reread = useCallback(
    (message: string, code: string) => {
      setActionError(message);
      if (orderUuid) void refetchOrder(queryClient, eventId, orderUuid);
      if (EVENT_CHANGED_CODES.has(code)) {
        void invalidateEventStatus(queryClient, eventId);
      }
    },
    [eventId, orderUuid, queryClient],
  );

  const approveCodes = useMemo<ErrorCodeHandlers>(
    () => ({
      Ticket_Item_400_1: () => setActionError(APPROVE_ERROR_MESSAGE.Ticket_Item_400_1),
      Ticket_Item_400_6: () => setActionError(APPROVE_ERROR_MESSAGE.Ticket_Item_400_6),
      Order_400_14: () => setActionError(APPROVE_ERROR_MESSAGE.Order_400_14),
      Order_400_3: () => reread(APPROVE_ERROR_MESSAGE.Order_400_3, 'Order_400_3'),
      Event_400_5: () => reread(APPROVE_ERROR_MESSAGE.Event_400_5, 'Event_400_5'),
      Event_400_6: () => reread(APPROVE_ERROR_MESSAGE.Event_400_6, 'Event_400_6'),
      Order_404_1: missing,
    }),
    [missing, reread],
  );
  const withdrawCodes = useMemo<ErrorCodeHandlers>(
    () => ({
      Order_400_5: () => reread(WITHDRAW_ERROR_MESSAGE.Order_400_5, 'Order_400_5'),
      Order_400_30: () => reread(WITHDRAW_ERROR_MESSAGE.Order_400_30, 'Order_400_30'),
      Order_400_9: () => reread(WITHDRAW_ERROR_MESSAGE.Order_400_9, 'Order_400_9'),
      Event_400_5: () => reread(WITHDRAW_ERROR_MESSAGE.Event_400_5, 'Event_400_5'),
      Order_400_18: () => setRefuseServerError(WITHDRAW_ERROR_MESSAGE.Order_400_18),
      Order_404_1: missing,
    }),
    [missing, reread],
  );

  // 다시 읽기를 기다리지 않는다(patterns §6 · #106 §5). 응답이 끊기면 다시 보내지 않고 GR-2로 확인한다(patterns §4-5)
  const onChanged = (ticketAvailabilityChanged: boolean) => (d: HostOrderDetail) =>
    applyChangedOrder(queryClient, eventId, d, { ticketAvailabilityChanged });
  const processed = (uuid: string, key: OrderActionKey) =>
    readProcessedOrder(queryClient, eventId, uuid, key);
  const approveM = useMutation({
    mutationFn: confirmLost(approveOrderMutation(eventId).mutationFn, (uuid) =>
      processed(uuid, 'approve'),
    ),
    onSuccess: onChanged(true),
  });
  const refuseM = useMutation({
    mutationFn: confirmLost(refuseOrderMutation(eventId).mutationFn, (v) =>
      processed(v.orderUuid, 'refuse'),
    ),
    // 거절도 승인 대기 수량이 빠져 잔여·구매 가능·T-1 잠금이 바뀐다(계약 대조 2026-10-31)
    onSuccess: onChanged(true),
  });
  const cancelM = useMutation({
    mutationFn: confirmLost(cancelHostOrderMutation(eventId).mutationFn, (v) =>
      processed(v.orderUuid, 'cancel'),
    ),
    onSuccess: onChanged(true),
  });
  const refundM = useMutation({
    mutationFn: confirmLost(completeRefundMutation(eventId).mutationFn, (uuid) =>
      processed(uuid, 'completeRefund'),
    ),
    onSuccess: onChanged(false),
  });

  const canSeeRefundAccount = can(scope.role, 'viewRefundAccount');
  /**
   * 처리 버튼. GUI(2026-11-01)가 더한 화면 규칙 둘: 입장했거나 선물한 티켓이 있으면 승인 후 취소 비활성(`ticketUsed` — 서버도
   * `Order_400_30`으로 막는다, 백엔드 #929 B35. 공연이 시작된 뒤에도 이 이유를 먼저 보인다 — `2503:11005`), 매니저가 보는 환불 계좌가 없으면 [환불 완료] 비활성(`noAccount` — Q96 답)
   */
  const actions = useMemo(() => {
    if (!detail) return [];
    return orderActionsOf(detail.order, { ...scope.event, myRole: scope.role }).map((a) => {
      if (a.key === 'cancel' && hasCancelBlockingTicket(detail.issuedTickets)) {
        return { ...a, enabled: false, blockedBy: 'ticketUsed' as const };
      }
      if (a.key === 'completeRefund' && canSeeRefundAccount && detail.refundAccount === null) {
        return { ...a, enabled: false, blockedBy: 'noAccount' as const };
      }
      return a;
    });
  }, [detail, scope.event, scope.role, canSeeRefundAccount]);

  const run = useCallback(
    async (
      key: OrderActionKey,
      call: (uuid: string) => Promise<Result<unknown>>,
      codes: ErrorCodeHandlers,
    ) => {
      const allowed = actions.some((a) => a.key === key && a.enabled);
      if (!orderUuid || running.current || !allowed) return false;
      running.current = true;
      setPending(key);
      setActionError(null);
      let result: Result<unknown>;
      try {
        result = await call(orderUuid);
      } finally {
        running.current = false;
        setPending(null);
      }
      const [, error] = result;
      if (!error) return true;
      // 닫았거나 다른 주문을 열었다 — 그 상세에 남의 안내를 붙이지 않고 토스트로 알린 뒤, 시작한 주문을 다시 읽는다
      const code = getErrorCode(error);
      if (openUuid.current !== orderUuid && code !== null && Object.hasOwn(codes, code)) {
        notifyError(elsewhereMessage(key, code), `mutation:${code}`);
        void refetchOrder(queryClient, eventId, orderUuid);
        void invalidateGuestLists(queryClient, eventId);
        if (EVENT_CHANGED_CODES.has(code)) void invalidateEventStatus(queryClient, eventId);
        return false;
      }
      // 표의 코드는 화면이, 그 밖은 공용 토스트
      handleError(error, codes);
      return false;
    },
    [orderUuid, actions, eventId, queryClient],
  );

  const refuseErrors = refuseAttempted ? validateRefuse(refuse) : {};
  const cancelText = cancelReasonTextOf(cancelReasonType, cancelReason);
  const cancelError = cancelText.trim().length > CANCEL_REASON_MAX ? CANCEL_REASON_ERROR : null;
  const dudoong = detail ? isDudoongOrder(detail.order) : false;
  const blocked = actions.find((a) => a.blockedBy !== null)?.blockedBy ?? null;

  return {
    /** 주소에 `?order=`가 있는지 */
    open: orderUuid !== null,
    /** GR-2 상태 */
    status:
      orderUuid === null ? ('idle' as const) : notFound ? ('missing' as const) : queryStatus(query),
    retry: () => void query.refetch(),
    detail,
    /** 처리 버튼(매니저 이상만) */
    actions,
    /** 버튼이 막힌 이유 문구(공연 시작 후 등) */
    blockedMessage: blocked ? ORDER_ACTION_BLOCK_MESSAGE[blocked] : null,
    /** 환불 계좌 전체 보기(매니저 이상 — 일반 멤버에게는 서버가 null을 준다) */
    canSeeRefundAccount,
    /** 가린 추가 질문 응답이 있으면 "발급 티켓" 제목 아래 안내(#611) */
    expiredAnswersNotice:
      detail && hasExpiredAnswer(detail.issuedTickets)
        ? expiredAnswersNoticeOf(isEventCanceled(scope.event))
        : null,
    pending,
    actionError,
    dismissActionError: () => setActionError(null),
    /** 상세 404로 닫았다는 안내(목록 화면에 보인다) */
    missingNotice,
    dismissMissingNotice: () => setMissingNotice(null),

    approve: () => run('approve', (uuid) => tryCatch(approveM.mutateAsync(uuid)), approveCodes),

    refuseForm: {
      reasonType: refuse.reasonType,
      reasonText: refuse.reasonText,
      setReasonType: (reasonType: RefuseReasonKey) => {
        setRefuse((f) => ({ ...f, reasonType }));
        setRefuseServerError(null);
      },
      setReasonText: (reasonText: string) => {
        setRefuse((f) => ({ ...f, reasonText }));
        setRefuseServerError(null);
      },
      errors: {
        ...refuseErrors,
        ...(refuseServerError && { reasonText: refuseServerError }),
      },
    },
    /** 거절 확인 문구(C-2, 두둥이면 C-3 줄) */
    refuseConfirm: {
      ...REFUSE_CONFIRM,
      dudoongNotice: dudoong ? REFUSE_CONFIRM.dudoongNotice : null,
    },
    /** 칸을 검사하고 보낸다. 거절했으면 `true` */
    refuse: async () => {
      setRefuseAttempted(true);
      if (refuse.reasonType === null || Object.keys(validateRefuse(refuse)).length > 0) {
        return false;
      }
      const body = toRefuseBody({ ...refuse, reasonType: refuse.reasonType });
      return run(
        'refuse',
        (uuid) => tryCatch(refuseM.mutateAsync({ orderUuid: uuid, body })),
        withdrawCodes,
      );
    },

    /** 승인 후 취소 사유 칸(`refuseForm`과 같은 모양). 고른 사유가 기타면 `reasonText` 문구를 보낸다 */
    cancelForm: {
      /** 고른 취소 사유(GUI 라디오) */
      reasonType: cancelReasonType,
      setReasonType: setCancelReasonType,
      reasonText: cancelReason,
      setReasonText: (v: string) => setCancelReasonState(v),
      max: CANCEL_REASON_MAX,
      error: cancelError,
    },
    /** 취소 확인 문구(두둥이면 C-4 줄) */
    cancelConfirm: {
      ...CANCEL_CONFIRM,
      dudoongNotice: dudoong ? CANCEL_CONFIRM.dudoongNotice : null,
    },
    cancel: async () => {
      if (cancelError) return false;
      const body = toCancelBody(cancelText);
      return run(
        'cancel',
        (uuid) => tryCatch(cancelM.mutateAsync({ orderUuid: uuid, body })),
        withdrawCodes,
      );
    },

    /**
     * 확인 창(`openConfirm`)에서 부른다. 성공 `true` · 실패 `false`(창이 열린 채) · 표의 코드(이미 처리됨 · 없는 주문)는 `'reread'` —
     * 안내와 다시 읽은 상세(또는 닫힌 상세)가 답이라 창을 닫는다(patterns §6, tap-review 2026-12-13)
     */
    completeRefund: async (): Promise<boolean | 'reread'> => {
      let result: boolean | 'reread' = false;
      const ok = await run('completeRefund', (uuid) => tryCatch(refundM.mutateAsync(uuid)), {
        Order_400_17: () => {
          reread(REFUND_ERROR_MESSAGE.Order_400_17, 'Order_400_17');
          result = 'reread';
        },
        Order_404_1: () => {
          missing();
          result = 'reread';
        },
      });
      return ok || result;
    },
  };
}

export type OrderDetailState = ReturnType<typeof useOrderDetail>;
