'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { type FieldPath, type Resolver, useForm, useWatch } from 'react-hook-form';

import { getErrorCode, isNotFound, isSessionLost } from '@/api/errors';
import { handleError, handlersFrom } from '@/api/handle-error';
import { meQuery } from '@/api/me/queries';
import {
  type CreateOrderInput,
  createOrderMutation,
  newIdempotencyKey,
} from '@/api/order/mutations';
import { orderTotalAmount, ticketAdditionalAmounts } from '@/api/order/price';
import { checkoutQuery, MY_ORDERS_INFINITE_KEY, myOrderQuery } from '@/api/order/queries';
import type { Checkout, CreateOrderRequest } from '@/api/order/schema';
import { eventTicketItemsQuery } from '@/api/ticket-item/queries';
import { toTicketView } from '@/features/audience/event/model/ticket-state';
import { eventHref } from '@/features/shared/routes';
import { toast } from '@/ui/components/Toast/Toast';
import { formatWon } from '@/utils/money';

import {
  AMOUNT_REREAD_FAILED,
  CHECKOUT_ERROR_TABLE,
  type CheckoutErrorOutcome,
  classifyCheckoutError,
  FREE_FCFS_FAILED,
  orderMayExist,
  uncertainOutcome,
} from './checkout-errors';
import type { CheckoutParams } from './checkout-params';
import {
  checkoutAgreementFields,
  checkoutFormSchema,
  type CheckoutFormValues,
  effectiveMode,
  hasOptions,
  initialCheckoutValues,
  type OptionMode,
  resizeTickets,
  sameToTickets,
  ticketsAgree,
  toAmountInput,
  toOrderBody,
  unanswerableOption,
} from './option-form';
import { orderCreatedHref } from './order-result';
import { checkoutKind, ctaLabel, needsOrderConfirm } from './payment';

// ─── 1단계: 결제 화면 조회 ─────────────────────────────────────

/** 체크아웃을 열 수 없는 이유. 모두 공연 상세(티켓 선택)로 돌려보낸다(patterns §16) */
export type CheckoutUnavailableReason =
  /** 주소의 `ticketItemId`·`quantity`가 틀림 */
  | 'INVALID_PARAMS'
  /** O-0 404 — 판매 중이 아니거나 다른 공연 티켓 */
  | 'NOT_FOUND'
  /** 매진·판매 불가 */
  | 'NOT_PURCHASABLE'
  /** v2에서 주문할 수 없는 티켓(PG 결제, 답할 수 없는 v1 옵션) */
  | 'UNSUPPORTED';

export type CheckoutDataState =
  | { status: 'pending' }
  | { status: 'unavailable'; reason: CheckoutUnavailableReason; backHref: string }
  | { status: 'ready'; checkout: Checkout; depositorName: string | null };

/** 주문을 보낼 때의 결제 정보 */
export type CheckoutHold = { checkout: Checkout; depositorName: string | null };

/**
 * G11/O-0 + 세션(입금자명 = GM-1 닉네임)을 읽어 체크아웃을 열 수 있는지 정한다. 보호 화면이라 게이트가 세션을 확정한 뒤에 돈다.
 * 404가 아닌 첫 조회 실패(5xx·네트워크)는 경계(`AsyncBoundary`)로 던진다.
 * `hold`: 주문을 보냈고 결과를 아직 모름 — 방금 만든 주문이 마지막 재고였을 수 있어 매진 · 판매 종료로 폼을 치우지 않는다(전수 리뷰 3-3).
 * 오래 떠나 O-0 캐시가 지워져도(gcTime) 보낸 때의 값으로 폼을 지킨다 — 폼이 사라지면 `Attempt`와 키도 사라진다
 */
export function useCheckoutData(
  eventId: number,
  params: CheckoutParams | null,
  hold: CheckoutHold | null = null,
): CheckoutDataState {
  const backHref = eventHref(eventId);
  const checkout = useQuery({
    ...checkoutQuery(eventId, params?.ticketItemId ?? 0),
    enabled: params !== null,
    throwOnError: (e, q) =>
      hold === null && q.state.data === undefined && !isNotFound(e) && !isSessionLost(e),
  });
  const me = useQuery(meQuery());

  if (hold) return { status: 'ready', ...hold };
  if (params === null) return { status: 'unavailable', reason: 'INVALID_PARAMS', backHref };
  if (checkout.error && isNotFound(checkout.error) && !checkout.data) {
    return { status: 'unavailable', reason: 'NOT_FOUND', backHref };
  }
  if (!checkout.data || me.data === undefined) return { status: 'pending' };
  const { ticket } = checkout.data;
  if (checkoutKind(ticket) === null || unanswerableOption(ticket)) {
    return { status: 'unavailable', reason: 'UNSUPPORTED', backHref };
  }
  if (toTicketView(ticket, null).state !== 'PURCHASABLE') {
    return { status: 'unavailable', reason: 'NOT_PURCHASABLE', backHref };
  }
  return { status: 'ready', checkout: checkout.data, depositorName: me.data?.name ?? null };
}

// ─── 2단계: 폼 · 금액 · 제출 ───────────────────────────────────

/** 주문 확인 모달을 열기 전에 보는 칸 — 모달 안의 입금 전 확인(`dudoongTicketNoticeConfirmed`)은 빼고 */
const PRE_CONFIRM_FIELDS = [
  'options',
  'paymentChannel',
  'agreeRefundPolicy',
  'hostProvisionAgreed',
] as const satisfies readonly (keyof CheckoutFormValues)[];

export type UseCheckoutInput = {
  eventId: number;
  /** `useCheckoutData`의 ready 값. 이후 O-0이 다시 오면(재고 계열 에러 뒤) 캐시의 최신 값을 쓴다 */
  checkout: Checkout;
  /** GM-1 닉네임. 사용자가 고칠 수 없다 */
  depositorName: string | null;
  /** 주소의 수량. 상한을 넘으면 상한으로 맞춘다 */
  quantity: number;
  /** 주문을 보내면 그때의 값, 주문이 없다고 확실해지면 `null` — `useCheckoutData`의 `hold`로 잇는다 */
  onHoldChange?: (hold: CheckoutHold | null) => void;
};

/**
 * 보낸 주문 하나. 결과를 알 때까지 남기고, [다시 시도]는 폼을 다시 읽지 않고 **이것을 그대로** 보낸다 — 서버는 같은 키면 본문과
 * 상관없이 앞 주문을 돌려주므로 바뀐 답을 보내면 화면과 주문이 달라진다(전수 리뷰 3-2 · 보안 L2). 화면도 이 값으로 그린다
 */
type Attempt = CheckoutHold & {
  idempotencyKey: string;
  body: CreateOrderRequest;
  /** 보낼 때 화면 총액(서버 `totalAmount`와 대조 — 보안 L3) */
  amount: number;
};

/** 금액이 달라졌다는 안내는 완료 화면으로 넘어간 뒤 읽는다 — 기본(3초)보다 길게 */
const AMOUNT_TOAST_MS = 10_000;

/**
 * 체크아웃 한 화면의 상태(plan P7). 오버레이를 열지 않는다 — 주문 확인 모달은 V가 `needsOrderConfirm`이면 열고 확인에서 `submit`을 부른다.
 * 두둥티켓은 **입금 전에 주문을 먼저 만든다**(B23, 사용자 결정 2026-11-02): [주문 완료하기] → O-1(승인 대기 · 재고 잡힘) →
 * 주문 완료 화면의 계좌·금액 안내 → 은행 앱. 앱이 꺼져도 주문내역(O-3)에서 계좌를 다시 본다.
 *
 * - 폼: RHF + zod(`option-form.ts`). 옵션이 없으면 옵션 칸을 쓰지 않는다(`hasOptions`)
 * - 금액: `orderTotalAmount` 하나에서(화면에서 다시 계산하지 않는다). 토스 링크 금액도 같은 값
 * - 제출: 요청 중·이동 중에는 다시 보내지 않는다. 주문 시도마다 `Idempotency-Key`(#923)를 새로 만들고, 주문이 생겼는지 모르는
 *   실패(`orderMayExist`)면 보낸 것(`Attempt`)을 남겨 **다음 제출(= 재시도)이 같은 키 · 같은 내용**을 쓴다 — 서버가 앞 주문을 돌려준다.
 *   그동안 `locked`. 주문이 생기지 않은 게 확실한 실패(4xx 업무 규칙)면 버린다.
 *   성공하면 응답을 G11/O-3 키에 넣고 `/orders/[orderUuid]?created=1`로 `replace`(뒤로가기로 체크아웃에 돌아와 다시 내지 못하게)
 * - 에러: patterns §24 P7 행(`checkout-errors.ts`). `Agreement_400_1`(동의 강제)은 주문 동의 칸을 풀고 폼 상단 안내 — 다시 체크받는다. 재고 계열(`Ticket_Item_400_1`·`Ticket_Item_400_6`·`Order_400_15`)은 GP-5와 O-0을
 *   다시 읽어 상한을 갱신한다. 금액이 바뀜(`Order_400_31`)은 O-0을 **다 읽을 때까지 요청 중으로 두고**, 새 금액을 그리면서 안내한다(입력은
 *   그대로, 다시 보내는 것은 사용자). 무료 선착순 확정 실패는 표에 없는 에러로 와도 "다시 시도" 안내(`FREE_FCFS_FAILED`)
 */
export function useCheckout({
  eventId,
  checkout: initial,
  depositorName: currentName,
  quantity: requested,
  onHoldChange,
}: UseCheckoutInput) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const ticketItemId = initial.ticket.ticketItemId;
  const latest = useQuery({ ...checkoutQuery(eventId, ticketItemId), enabled: false });
  /** 결과를 모르는(보내는 중 포함) 주문. 전송은 ref(늘 최신), 화면은 state를 본다 */
  const sentAttempt = useRef<Attempt | null>(null);
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const changeAttempt = useCallback((next: Attempt | null) => {
    sentAttempt.current = next;
    setAttempt(next);
  }, []);
  const checkout = attempt?.checkout ?? latest.data ?? initial;
  const depositorName = attempt ? attempt.depositorName : currentName;
  const { ticket, account } = checkout;
  const kind = checkoutKind(ticket) ?? 'TRANSFER';

  // 수량: 요청값을 최신 상한으로 맞춘다(상한이 줄면 따라 준다 — 렌더 중 파생)
  const maxQuantity = toTicketView(ticket, null).maxQuantity;
  const [wanted, setWanted] = useState(requested);
  const quantity = Math.min(Math.max(1, wanted), maxQuantity);

  const schema = useMemo(
    () => checkoutFormSchema(ticket, Math.max(quantity, 1)),
    [ticket, quantity],
  );
  const form = useForm<CheckoutFormValues>({
    resolver: zodResolver(schema) as unknown as Resolver<CheckoutFormValues>,
    defaultValues: initialCheckoutValues(ticket),
  });
  const optionValues = useWatch({ control: form.control, name: 'options' });
  const paymentChannel = useWatch({ control: form.control, name: 'paymentChannel' });
  const mode = hasOptions(ticket) ? effectiveMode(optionValues.mode, quantity) : 'same';

  const amountInput =
    quantity >= 1 ? toAmountInput({ options: optionValues }, ticket, quantity) : null;
  const amount = amountInput ? orderTotalAmount(amountInput) : 0;
  /** 티켓 줄마다 옵션 추가금(GUI `567:9316` 칩 "+ 1,000원") */
  const ticketOptionAmounts = amountInput ? ticketAdditionalAmounts(amountInput) : [];

  // ─── 모드 · 수량 ───
  const setMode = useCallback(
    (next: OptionMode, fromTicket?: number): 'ok' | 'needsChoice' => {
      const current = form.getValues('options');
      if (next === 'individual') {
        form.setValue('options.tickets', sameToTickets(current.same, quantity));
        form.setValue('options.mode', 'individual');
        return 'ok';
      }
      const tickets = current.tickets.slice(0, quantity);
      if (fromTicket === undefined && !ticketsAgree(tickets)) return 'needsChoice';
      const source = tickets[fromTicket ?? 0];
      if (source)
        form.setValue(
          'options.same',
          source.map((a) => ({ ...a })),
        );
      form.setValue('options.mode', 'same');
      return 'ok';
    },
    [form, quantity],
  );

  const setQuantity = useCallback(
    (next: number) => {
      if (!Number.isFinite(next) || maxQuantity < 1) return;
      const clamped = Math.min(Math.max(1, Math.trunc(next)), maxQuantity);
      setWanted(clamped);
      const tickets = form.getValues('options.tickets');
      if (tickets.length > 0)
        form.setValue('options.tickets', resizeTickets(tickets, clamped, ticket));
    },
    [form, maxQuantity, ticket],
  );

  // 잔여가 다시 읽혀 수량이 바뀌면 티켓별 답을 맞춘다(전수 리뷰 3-6 · 3-7): 1매면 첫 티켓의 답을 공통 답으로, 늘면 빈 묶음을 더한다
  // (줄면 남겨 둔다 — 검증 · 본문은 앞에서부터 수량만큼만 본다)
  useEffect(() => {
    const { mode: current, tickets } = form.getValues('options');
    if (current !== 'individual') return;
    if (quantity === 1) setMode('same', 0);
    else if (tickets.length < quantity) {
      form.setValue('options.tickets', resizeTickets(tickets, quantity, ticket));
    }
  }, [form, quantity, setMode, ticket]);

  // ─── 검증 ───
  // `validate`는 `trigger`라 RHF의 "제출 뒤 다시 검사"가 켜지지 않는다 — 한 번 실패하면 고친 칸을 다시 검사한다(전수 리뷰 3-4)
  const validateFailed = useRef(false);
  useEffect(
    () =>
      form.subscribe({
        formState: { values: true },
        callback: ({ name, type }) => {
          if (type !== 'change' || !validateFailed.current) return;
          if (name && name !== 'dudoongTicketNoticeConfirmed') {
            void form.trigger(name as FieldPath<CheckoutFormValues>);
          }
        },
      }),
    [form],
  );
  const validate = async () => {
    const valid = await form.trigger(PRE_CONFIRM_FIELDS);
    if (!valid) validateFailed.current = true;
    return valid;
  };

  // ─── 제출 ───
  const [submitError, setSubmitError] = useState<CheckoutErrorOutcome | null>(null);
  const inflight = useRef(false);

  const refetchTickets = useCallback(() => {
    // 공연 상세의 GP-5(마운트돼 있지 않아도 다시 받아 둔다)와 이 화면의 O-0
    void queryClient
      .fetchQuery({ ...eventTicketItemsQuery(eventId), staleTime: 0 })
      .catch(() => undefined);
    // O-0을 읽었는지 돌려준다(금액이 바뀐 때만 기다린다)
    return queryClient.fetchQuery({ ...checkoutQuery(eventId, ticketItemId), staleTime: 0 }).then(
      () => true,
      () => false,
    );
  }, [queryClient, eventId, ticketItemId]);

  const onKnownError = useCallback(
    (outcome: CheckoutErrorOutcome, code: string) => {
      if (outcome.refetchTickets) void refetchTickets();
      if (outcome.kind === 'AGREEMENT') {
        // 서버가 동의를 거절 — 체크해 둔 주문 동의를 풀고 지금 보이는 문구로 다시 체크받는다
        form.setValue('hostProvisionAgreed', false);
        form.setValue('dudoongTicketNoticeConfirmed', false);
      }
      if (outcome.navigate) {
        // 이동하면 폼 상단 문구가 보이지 않으므로 토스트로 남긴다
        toast(outcome.message, { id: `checkout:${code}` });
        router.replace(outcome.navigate === 'orders' ? '/orders' : eventHref(eventId));
        return;
      }
      setSubmitError(outcome);
    },
    [refetchTickets, router, eventId, form],
  );

  /** `Order_400_31` 뒤 O-0을 다시 읽었는지 */
  const amountReread = useRef(true);
  // 주문 캐시 반영은 화면이 사라져도 해야 하므로 옵션의 onSuccess에 둔다
  const mutation = useMutation({
    // 금액이 바뀌었으면 O-0을 다 읽고 나서 실패한다 — 그동안 `isPending`이라 확인 창 · 폼이 잠긴 채고, 풀릴 때는 새 금액이 그려져 있다
    mutationFn: async (input: CreateOrderInput, context) => {
      try {
        return await createOrderMutation().mutationFn!(input, context);
      } catch (e) {
        if (getErrorCode(e) === 'Order_400_31') amountReread.current = await refetchTickets();
        throw e;
      }
    },
    // 응답을 못 받으면 이 화면이 맡는다(`ORDER_UNCERTAIN` — 같은 키로 사람이 다시). 공통 다시 읽기를 하면 방금 만든 주문이 마지막 재고였을 때
    // O-0이 404가 되어 안내와 함께 폼이 사라진다
    meta: { rereadOnLost: false },
    onSuccess: (order) => {
      queryClient.setQueryData(myOrderQuery(order.orderUuid).queryKey, order);
    },
  });

  /** 주문 성공(이동 중) — mutation `isSuccess`(코드 패턴 점검 A34) */
  const succeeded = mutation.isSuccess;

  const submit = useCallback(async () => {
    if (inflight.current || succeeded) return;
    const retrying = sentAttempt.current !== null;
    let next = sentAttempt.current;
    if (!next) {
      if (quantity < 1) return;
      setSubmitError(null);
      if (kind === 'TRANSFER' && !depositorName?.trim()) {
        setSubmitError(CHECKOUT_ERROR_TABLE.Order_400_22);
        return;
      }
      let valid: CheckoutFormValues | null = null;
      await form.handleSubmit((values) => void (valid = values))();
      if (!valid || inflight.current) return;
      next = {
        idempotencyKey: newIdempotencyKey(),
        body: toOrderBody(valid, { eventId, ticket, quantity, depositorName, amount }),
        checkout,
        depositorName,
        amount,
      };
    }
    inflight.current = true;
    changeAttempt(next);
    onHoldChange?.({ checkout: next.checkout, depositorName: next.depositorName });
    const { body, idempotencyKey } = next;
    try {
      const order = await mutation.mutateAsync({ body, idempotencyKey });
      const total = order.payment?.totalAmount ?? 0;
      if (total !== next.amount) {
        // 서버가 금액을 먼저 대조하지만(`Order_400_31`), 중복으로 본 앞 주문 · 2.5.30 전 서버는 대조하지 않는다. 옛 금액으로 입금하지 않게(보안 L3) — 🤖 문구(디자인 없음)
        toast(
          `주문 금액이 화면과 달라요. 입금할 금액은 ${formatWon(total)}이에요. 주문내역에서 확인해 주세요.`,
          { id: 'checkout:amount', duration: AMOUNT_TOAST_MS },
        );
      }
      router.replace(orderCreatedHref(order.orderUuid));
    } catch (e) {
      inflight.current = false;
      if (orderMayExist(e, retrying)) {
        // 주문내역이 바뀌었을 수 있다 — 다음에 열 때 새로 읽게 한다
        void queryClient.invalidateQueries({ queryKey: MY_ORDERS_INFINITE_KEY });
        setSubmitError(uncertainOutcome(e, kind === 'FREE_FCFS'));
        return;
      }
      changeAttempt(null);
      setSubmitError(null);
      // 안내를 남기고 떠나는 실패면 화면을 그대로 잡아 둔다 — 다시 읽은 재고로 한 번 더 이동 · 안내하지 않게
      if (!classifyCheckoutError(getErrorCode(e))?.navigate) onHoldChange?.(null);
      handleError(
        e,
        {
          ...handlersFrom(CHECKOUT_ERROR_TABLE, onKnownError),
          ...(!amountReread.current && {
            Order_400_31: () => setSubmitError(AMOUNT_REREAD_FAILED),
          }),
        },
        // 무료 선착순은 표에 없는 실패도 화면이 맡는다(공용 토스트 대신 재시도 안내)
        kind === 'FREE_FCFS' ? { otherwise: () => setSubmitError(FREE_FCFS_FAILED) } : {},
      );
    }
  }, [
    form,
    mutation,
    eventId,
    ticket,
    checkout,
    quantity,
    amount,
    depositorName,
    kind,
    succeeded,
    changeAttempt,
    onHoldChange,
    onKnownError,
    router,
    queryClient,
  ]);

  return {
    ticket,
    /** 입금 계좌(두둥 + 구매 가능일 때만). `null`이면 결제 정보 영역을 그리지 않는다 */
    account: kind === 'TRANSFER' ? account : null,
    kind,
    ctaLabel: ctaLabel(kind),
    /** CTA 뒤 주문 확인 모달(요약 + 두둥 입금 전 확인 → [주문 완료하기])을 거치는지 */
    needsOrderConfirm: needsOrderConfirm(kind),
    /** RHF 폼(옵션 답·결제 방식·환불 규정 동의·주문 동의). 칸 연결은 V */
    form,
    /**
     * 주문 동의 칸(#840 — 2026-11-01 붙임, 위치는 Q42 답 전 잠정). `hostProvision`: 호스트 제공 동의(`hostProvisionAgreed`) 칸,
     * `dudoongNotice`: 두둥 입금 전 확인(`dudoongTicketNoticeConfirmed`) 칸 — 두둥티켓만, 주문 확인 모달에 둔다(입금은 주문 뒤라 "입금 전" 확인이 맞다 — B23).
     * 칸이 있으면 체크 전 제출이 막힌다
     */
    agreementFields: checkoutAgreementFields(ticket),
    /** 옵션 응답 — `has`: 옵션 칸이 있는지, `mode`: 옵션 모드(수량 1이면 언제나 same — 모드 선택을 그리지 않는다) */
    options: {
      has: hasOptions(ticket),
      mode,
      canChooseMode: hasOptions(ticket) && quantity > 1,
      setMode,
    },
    quantity,
    maxQuantity,
    /** 원한 수량(주소·스테퍼)이 상한보다 커서 줄였는지(재고 갱신 뒤 포함) */
    quantityAdjusted: quantity !== wanted,
    setQuantity,
    /** 화면 총액 = 서버 `totalAmount`(주문 완료 화면의 입금 금액·토스 송금 금액도 그 값) */
    amount,
    ticketOptionAmounts,
    paymentChannel,
    /** 입금자명(닉네임 고정, 읽기 전용) */
    depositorName,
    /**
     * 주문을 보냈고 결과를 아직 모름(보내는 중 포함) — 칸 · CTA를 잠근다. 실패로 끝났으면 폼 위 [다시 시도] · [주문내역 확인]만 남는다
     */
    locked: attempt !== null,
    /** 검증 · 제출 */
    submission: {
      /**
       * 확인 모달을 열기 전 검증(칸 오류 표시). 통과하면 true. 두둥 입금 전 확인(③)은 그 모달 안에서 받으므로 여기서는 보지 않는다
       * (모달의 [주문 완료하기]가 체크 전 비활성이고, `submit`이 전체를 다시 검사한다)
       */
      validate,
      submit,
      /** 요청 중이거나 성공해 이동 중 */
      pending: mutation.isPending || succeeded,
      /** 폼 상단 오류(입금자명·옵션 답·재고·1인 제한·무료 선착순 실패) */
      error: submitError,
      dismissError: () => setSubmitError(null),
    },
  };
}

export type CheckoutState = ReturnType<typeof useCheckout>;
