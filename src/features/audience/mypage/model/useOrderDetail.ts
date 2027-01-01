'use client';

import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useCallback, useMemo, useRef, useState } from 'react';

import { banksQuery } from '@/api/bank/queries';
import { toastError } from '@/api/error-toast';
import { type ErrorCodeHandlers, handleError, handlersFrom } from '@/api/handle-error';
import { meQuery } from '@/api/me/queries';
import { MY_TICKETS_KEY } from '@/api/my-ticket/queries';
import { cancelMyOrderMutation, putRefundAccountMutation } from '@/api/order/mutations';
import { MY_ORDERS_INFINITE_KEY, myOrderQuery } from '@/api/order/queries';
import type { CancelMyOrderRequest, MyOrderDetail } from '@/api/order/schema';
import { confirmLost, readNow } from '@/api/uncertain';
import { won } from '@/utils/analytics/events';
import { trackEvent } from '@/utils/analytics/gtag';

import {
  cancelEntry,
  cancelNotice,
  cancelResult,
  isPaidOrder,
  isRefundRestored,
  optionMode,
  orderAmounts,
  refundAccountEntry,
  refuseReasonText,
  showsCancelNotice,
} from './order-detail';
import { CANCEL_STALE_CODES, REFUND_ACCOUNT_STALE_CODES } from './order-errors';
import { orderStatusView } from './order-status';
import {
  refundAccountDefaults,
  type RefundAccountFieldErrors,
  type RefundAccountFormValues,
  toRefundAccountBody,
} from './refund-account-form';

/**
 * 주문상세(`/orders/[orderUuid]`, G11/O-3). 보호 화면이라 `<AsyncBoundary>` 안에서 `useSuspenseQuery`로 읽는다.
 * 남의 주문·없는 주문은 404 → 경계의 공용 404 안내(patterns §11). 삭제된 공연은 200 + `event: null`(#789) — `eventRemoved`로
 * 공연 정보 없이 그리고, 취소 입구·호스트 문의가 없다.
 * 예매자명은 입금자명이고, 무료 주문은 서버가 입금자명을 null로 줘 내 닉네임을 쓴다(결제 화면 예매정보와 같은 값).
 */
export function useOrderDetail(orderUuid: string) {
  const { data: order } = useSuspenseQuery(myOrderQuery(orderUuid));
  const { data: me } = useQuery(meQuery());
  const buyerName = order.depositorName ?? me?.name ?? null;
  return useMemo(
    () => ({
      order,
      buyerName,
      statusView: orderStatusView(order.status, order.refundStatus),
      eventRemoved: order.event === null,
      /** 호스트 문의(GP-3 viewer)를 읽을 공연 id. 삭제된 공연은 null — 문의 입구 없음 */
      contactsEventId: order.event?.eventId ?? null,
      cancel: cancelEntry(order),
      cancelNotice: showsCancelNotice(order) ? cancelNotice(order) : null,
      refundAccount: refundAccountEntry(order),
      refuseReason: refuseReasonText(order),
      /** 입금 미확인 거절 — 환불 계좌는 입금한 경우에만(이슈 #106 §5) */
      depositUnconfirmed:
        order.status === 'REFUSED' && order.refuseReasonType === 'DEPOSIT_UNCONFIRMED',
      /** 입금이 확인돼 환불 대상으로 되돌린 주문(#789) — "입금 내역을 찾을 수 없습니다"를 보이지 않는다 */
      refundRestored: isRefundRestored(order),
      amounts: orderAmounts(order),
      optionMode: optionMode(order),
    }),
    [order, buyerName],
  );
}

export type OrderDetailState = ReturnType<typeof useOrderDetail>;

/** 주문이 바뀌었다는 코드(`order-errors.ts`) → 서버 문구를 알리고 O-3을 다시 읽는다. `onStale` — 창을 닫는다 */
function useStaleOrderCodes(
  orderUuid: string,
  table: Readonly<Record<string, true>>,
  onStale: () => void,
): ErrorCodeHandlers {
  const queryClient = useQueryClient();
  return useMemo(
    () =>
      handlersFrom(table, (_stale, _code, error) => {
        toastError(error);
        void queryClient.invalidateQueries({ queryKey: myOrderQuery(orderUuid).queryKey });
        onStale();
      }),
    [queryClient, orderUuid, table, onStale],
  );
}

/** 취소·계좌 변경 뒤 목록·티켓탭이 바뀐다(주문 상태·티켓 취소) */
function invalidateAfterOrderChange(queryClient: ReturnType<typeof useQueryClient>) {
  void queryClient.invalidateQueries({ queryKey: [...MY_ORDERS_INFINITE_KEY] });
  void queryClient.invalidateQueries({ queryKey: [...MY_TICKETS_KEY] });
}

const bankCodesOf = (queryClient: ReturnType<typeof useQueryClient>) =>
  queryClient.getQueryData(banksQuery().queryKey)?.map((b) => b.code);

/**
 * [주문취소] → P11/O-4. 노출은 `useOrderDetail().cancel`(`canCancel`)이 정한다. 확인 팝업·계좌 시트는 V가 연다.
 * - 유료(`requiresRefundAccount`)는 환불 계좌 값을 받아야 요청한다 — 값 없이 부르면 요청하지 않고 `refundAccountMissing`.
 *   칸 오류는 요청 없이 `fieldErrors`. 성공하면 환불 요청 상태(`result: 'refundRequested'`)
 * - 무료는 본문 없이 보내 바로 취소(`result: 'canceled'`)
 * - 성공 응답으로 O-3 캐시를 채우고(`setQueryData`) 주문내역·티켓탭을 무효화한다
 * - 에러(patterns §24 P9): 서버 문구 토스트. `Order_400_5`·`Order_400_24`·`Event_400_5`·`Order_400_9` → O-3 다시 읽기 + `stale`(창 닫기),
 *   `Order_400_25` → `refundAccountMissing`(계좌 시트)
 */
export function useCancelOrder(orderUuid: string) {
  const queryClient = useQueryClient();
  const { data: order } = useSuspenseQuery(myOrderQuery(orderUuid));
  const [stale, setStale] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<RefundAccountFieldErrors>({});
  const [refundAccountMissing, setRefundAccountMissing] = useState(false);
  const [result, setResult] = useState<ReturnType<typeof cancelResult> | null>(null);

  const onStale = useCallback(() => setStale(true), []);
  const staleCodes = useStaleOrderCodes(orderUuid, CANCEL_STALE_CODES, onStale);
  const codes = useMemo<ErrorCodeHandlers>(
    () => ({
      ...staleCodes,
      Order_400_25: (error) => {
        toastError(error);
        setRefundAccountMissing(true);
      },
    }),
    [staleCodes],
  );

  // 캐시 반영은 화면이 사라져도 해야 하므로 옵션의 onSuccess에 둔다
  const mutation = useMutation({
    // 응답이 끊기면 다시 보내지 않고 O-3으로 확인한다(patterns §4-5). 계좌가 안 들어갔으면 내 취소가 아니라 호스트가 취소한 것
    mutationFn: confirmLost<MyOrderDetail, CancelMyOrderRequest | undefined>(
      cancelMyOrderMutation(orderUuid).mutationFn,
      async () => {
        const now = await readNow<MyOrderDetail>(queryClient, myOrderQuery(orderUuid));
        return cancelResult(now) === 'unknown' || now.refundAccountRequired ? null : now;
      },
    ),
    onSuccess: (updated) => {
      trackEvent('cancel_order', {
        ...won(updated.payment?.totalAmount ?? 0),
        order_status: updated.approvedAt ? 'approved' : 'pending',
      });
      queryClient.setQueryData(myOrderQuery(orderUuid).queryKey, updated);
      invalidateAfterOrderChange(queryClient);
    },
  });

  const requiresRefundAccount = isPaidOrder(order);
  // `isPending`은 다시 그린 뒤에야 바뀌어 같은 틱의 둘째 호출이 요청을 또 보냈다 — ref로 막는다(직접 써 보기 2026-12-19)
  const busy = useRef(false);
  const cancel = useCallback(
    async (refundAccount?: RefundAccountFormValues) => {
      if (busy.current) return;
      setFieldErrors({});
      const send = async (body?: CancelMyOrderRequest) => {
        busy.current = true;
        try {
          setResult(cancelResult(await mutation.mutateAsync(body)));
        } catch (e) {
          handleError(e, codes);
        } finally {
          busy.current = false;
        }
      };
      if (!requiresRefundAccount) {
        await send(undefined);
        return;
      }
      if (!refundAccount) {
        setRefundAccountMissing(true);
        return;
      }
      const checked = toRefundAccountBody(refundAccount, bankCodesOf(queryClient));
      if (!checked.ok) {
        setFieldErrors(checked.errors);
        return;
      }
      setRefundAccountMissing(false);
      await send({ refundAccount: checked.body });
    },
    [mutation, requiresRefundAccount, queryClient, codes],
  );

  return {
    requiresRefundAccount,
    cancel,
    pending: mutation.isPending,
    /** 그사이 취소할 수 없는 주문이 됐다 — 창을 닫는다. 이유는 토스트 */
    stale,
    fieldErrors,
    refundAccountMissing,
    result,
  };
}

/**
 * 환불 계좌 입력·수정(P11/O-5). 입구는 `useOrderDetail().refundAccount`(`canEditRefundAccount`). 은행 목록은 V가
 * `useQuery(banksQuery())`로 읽는다(이 훅은 캐시에 있으면 코드를 목록과 대조한다).
 * - `defaults` — 폼 처음 값(계좌번호는 비움, `bankCode`가 null이면 은행도 비움)
 * - 성공하면 응답으로 O-3 캐시를 채운다 → `refundAccount.maskedAccountNumber`가 새 값, `refundAccountRequired`가 false
 * - 실패는 서버 문구 토스트. `Order_400_27`·`Order_400_28` → O-3 다시 읽기 + `stale`(창 닫기 — 다시 읽으면 입구도 닫힌다)
 */
export function useRefundAccount(orderUuid: string) {
  const queryClient = useQueryClient();
  const { data: order } = useSuspenseQuery(myOrderQuery(orderUuid));
  const [stale, setStale] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<RefundAccountFieldErrors>({});

  const onStale = useCallback(() => setStale(true), []);
  const codes = useStaleOrderCodes(orderUuid, REFUND_ACCOUNT_STALE_CODES, onStale);

  const mutation = useMutation({
    ...putRefundAccountMutation(orderUuid),
    onSuccess: (updated) => {
      queryClient.setQueryData(myOrderQuery(orderUuid).queryKey, updated);
      void queryClient.invalidateQueries({ queryKey: [...MY_ORDERS_INFINITE_KEY] });
    },
  });

  // `isPending`은 다시 그린 뒤에야 바뀌어 같은 틱의 둘째 호출이 요청을 또 보냈다 — ref로 막는다(직접 써 보기 2026-12-19)
  const busy = useRef(false);
  const submit = useCallback(
    async (values: RefundAccountFormValues) => {
      if (busy.current) return;
      const checked = toRefundAccountBody(values, bankCodesOf(queryClient));
      if (!checked.ok) {
        setFieldErrors(checked.errors);
        return;
      }
      setFieldErrors({});
      busy.current = true;
      try {
        await mutation.mutateAsync(checked.body);
      } catch (e) {
        handleError(e, codes);
      } finally {
        busy.current = false;
      }
    },
    [mutation, queryClient, codes],
  );

  const defaults = useMemo(() => refundAccountDefaults(order.refundAccount), [order.refundAccount]);
  return {
    entry: refundAccountEntry(order),
    current: order.refundAccount,
    defaults,
    submit,
    pending: mutation.isPending,
    /** 그사이 계좌를 넣을 수 없는 주문이 됐다 — 창을 닫는다. 이유는 토스트 */
    stale,
    fieldErrors,
    /** 저장 성공 — mutation `isSuccess`(코드 패턴 점검 A34). 다시 보내면 요청 중에 false로 돌아간다 */
    saved: mutation.isSuccess,
  };
}
