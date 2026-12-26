import { z } from 'zod';

import type { OrderAmountInput } from '@/api/order/price';
import { optionAdditionalPrice } from '@/api/order/price';
import {
  type CreateOrderRequest,
  type PaymentChannel,
  SUBJECTIVE_ANSWER_MAX,
} from '@/api/order/schema';
import { agreementFields } from '@/api/shared/agreement';
import type { PublicTicketItem, PublicTicketOption } from '@/api/ticket-item/schema';

/**
 * 체크아웃 폼 모델(tech-decisions §18). RHF + zod. 화면의 옵션 두 모드(모든 티켓 동일 / 티켓별)를 두고 제출 때 서버 본문으로 바꾼다.
 *
 * 폼 값은 두 모드의 칸을 **둘 다** 둔다(`same`, `tickets`) — 모드를 오가도 RHF 필드가 사라지지 않고, 검증은 `mode`가 고른 쪽만 한다.
 * (§18 초안의 판별 union과 같은 뜻이다. RHF 필드 배열이 union 경로를 바꾸며 다시 등록되는 것을 피했다.)
 *
 * 규칙(백엔드 `V2UserOrderDomainService.cartAnswers`):
 * - 티켓에 붙은 옵션은 **전부 필수**, 각 한 번씩. 네/아니오는 `YES`/`NO`, 주관식은 trim 후 1~255자
 * - 미응답 네/아니오는 `undefined`로 둔다(`NO`와 구분)
 * - 수량 1이면 모드 선택 없이 same
 * - v2에서 답할 수 없는 형식(v1 `MULTIPLE_CHOICE`·`UNKNOWN`)이 붙은 티켓은 주문할 수 없다(`unanswerableOption`)
 */

export type AnswerValue = { optionId: number; answer: string | undefined };
export type OptionMode = 'same' | 'individual';

export type CheckoutFormValues = {
  options: { mode: OptionMode; same: AnswerValue[]; tickets: AnswerValue[][] };
  /** 두둥은 처음에 아무것도 고르지 않는다(`null` — GUI `564:4156`, Ready 전수조사 2026-12-06). 제출 전 검증이 고르게 한다 */
  paymentChannel: PaymentChannel | null;
  agreeRefundPolicy: boolean;
  /** [필수] 호스트에게 개인정보 제공 동의(모든 주문 — 약관 제36조②, v1-additions B-2). 칸은 `HOST_PROVISION_FIELD` */
  hostProvisionAgreed: boolean;
  /** 두둥티켓 입금 전 확인(두둥만 — 약관 제29조②, B-4). 칸은 `DUDOONG_NOTICE_FIELD` */
  dudoongTicketNoticeConfirmed: boolean;
};

export const OPTION_ERROR = {
  choose: '답변을 선택해 주세요',
  required: '답변을 입력해 주세요',
  tooLong: `${SUBJECTIVE_ANSWER_MAX}자 이하로 입력해 주세요`,
  agree: '환불 규정에 동의해 주세요',
  // 잠정 문구(디자인 없음 — 결제방식 처음 미선택, 2026-12-06)
  paymentChannel: '결제방식을 선택해 주세요',
  // 잠정 문구(디자인 전)
  hostProvision: '개인정보 제공에 동의해 주세요',
  dudoongNotice: '입금 전 안내를 확인해 주세요',
} as const;

/**
 * 주문 동의 칸이 화면에 있는지(design-requests Q42 ②·③). 2026-11-01 DS Checkbox로 붙여 켰다(백엔드 #905 1-1 — 출시 전 필수,
 * 위치는 Q42 답 전 잠정): ② 체크아웃 하단 바 환불 규정 동의 위, ③ 두둥 "입금하셨나요?" 확인 다이얼로그 안. 체크 전 주문을 막는다.
 * 체크값은 사용자가 체크했을 때만 본문에 싣는다.
 * 백엔드 동의 강제(`AGREEMENT_ENFORCE=true`, v1 Front #384 — v1 어드민 가입 수정 배포 직후 켠다)가 켜지면 `V2CreateOrderUseCase`가
 * 주문을 만들기 전에 `hostProvisionAgreed`(항상)·`dudoongTicketNoticeConfirmed`(두둥만)를 보고 400 `Agreement_400_1`(@cb53bfaa).
 */
export const HOST_PROVISION_FIELD = true;
export const DUDOONG_NOTICE_FIELD = true;

/** 주문 동의 칸 플래그(테스트에서 바꿔 본다) */
export type CheckoutAgreementFields = { hostProvision: boolean; dudoongNotice: boolean };
const AGREEMENT_FIELDS: CheckoutAgreementFields = {
  hostProvision: HOST_PROVISION_FIELD,
  dudoongNotice: DUDOONG_NOTICE_FIELD,
};

/** 이 티켓 주문에서 그릴 동의 칸 — 두둥 입금 전 확인은 두둥티켓에만 */
export const checkoutAgreementFields = (
  ticket: Pick<PublicTicketItem, 'payType'>,
  fields: CheckoutAgreementFields = AGREEMENT_FIELDS,
): CheckoutAgreementFields => ({
  hostProvision: fields.hostProvision,
  dudoongNotice: fields.dudoongNotice && ticket.payType === 'DUDOONG',
});

/** v2 주문에서 답할 수 있는 옵션인지 */
const answerable = (o: PublicTicketOption) => o.type === 'YES_NO' || o.type === 'SUBJECTIVE';

/** 답할 수 없는 옵션이 붙어 있으면 그 옵션(주문 불가 — 서버도 `Order_400_23`) */
export const unanswerableOption = (ticket: PublicTicketItem) =>
  ticket.options.find((o) => !answerable(o)) ?? null;

export const hasOptions = (ticket: PublicTicketItem) => ticket.options.length > 0;

/** 빈 답 묶음(티켓 옵션 순서) */
export const blankAnswers = (ticket: PublicTicketItem): AnswerValue[] =>
  ticket.options.map((o) => ({ optionId: o.optionId, answer: undefined }));

/**
 * 결제 방식 기본값. 두둥은 아무것도 고르지 않은 상태(`null` — GUI `564:4156` 결제방식 두 버튼 모두 꺼짐, Ready 전수조사 2026-12-06.
 * 예전에는 직접 계좌이체를 미리 골라 두었다), 무료는 FREE(고를 수 없다)
 */
export const defaultPaymentChannel = (ticket: PublicTicketItem): PaymentChannel | null =>
  ticket.payType === 'FREE' ? 'FREE' : null;

export function initialCheckoutValues(ticket: PublicTicketItem): CheckoutFormValues {
  return {
    options: { mode: 'same', same: blankAnswers(ticket), tickets: [] },
    paymentChannel: defaultPaymentChannel(ticket),
    agreeRefundPolicy: false,
    hostProvisionAgreed: false,
    dudoongTicketNoticeConfirmed: false,
  };
}

// ─── 모드 전환 ───────────────────────────────────────────────

const copy = (answers: readonly AnswerValue[]) => answers.map((a) => ({ ...a }));

/** same → individual: 지금 공통 응답을 수량만큼 복사 */
export const sameToTickets = (same: readonly AnswerValue[], quantity: number) =>
  Array.from({ length: quantity }, () => copy(same));

const sameAnswers = (a: readonly AnswerValue[], b: readonly AnswerValue[]) =>
  a.length === b.length &&
  a.every((x, i) => x.optionId === b[i]?.optionId && (x.answer ?? '') === (b[i]?.answer ?? ''));

/** individual → same: 티켓별 응답이 모두 같으면 바로 합칠 수 있다. 다르면 어느 세트를 쓸지 사용자가 골라야 한다 */
export const ticketsAgree = (tickets: readonly AnswerValue[][]) =>
  tickets.every((t) => sameAnswers(t, tickets[0] ?? []));

/** 수량이 바뀌면 티켓별 묶음 수를 맞춘다. 앞 묶음은 유지하고 모자라면 빈 묶음을 더한다 */
export function resizeTickets(
  tickets: readonly AnswerValue[][],
  quantity: number,
  ticket: PublicTicketItem,
): AnswerValue[][] {
  const kept = tickets.slice(0, quantity).map(copy);
  while (kept.length < quantity) kept.push(blankAnswers(ticket));
  return kept;
}

/** 수량 1이면 모드와 상관없이 same으로 다룬다 */
export const effectiveMode = (mode: OptionMode, quantity: number): OptionMode =>
  quantity <= 1 ? 'same' : mode;

// ─── 검증 ────────────────────────────────────────────────────

function answerSetSchema(ticket: PublicTicketItem) {
  return z
    .array(z.object({ optionId: z.number(), answer: z.string().optional() }))
    .superRefine((answers, ctx) => {
      ticket.options.forEach((option, i) => {
        const value = answers[i]?.answer;
        const path = [i, 'answer'];
        if (option.type === 'YES_NO') {
          if (value !== 'YES' && value !== 'NO') {
            ctx.addIssue({ code: 'custom', path, message: OPTION_ERROR.choose });
          }
          return;
        }
        const trimmed = value?.trim() ?? '';
        if (trimmed.length === 0)
          ctx.addIssue({ code: 'custom', path, message: OPTION_ERROR.required });
        else if (trimmed.length > SUBJECTIVE_ANSWER_MAX) {
          ctx.addIssue({ code: 'custom', path, message: OPTION_ERROR.tooLong });
        }
      });
    });
}

/**
 * 폼 스키마. 티켓 옵션과 수량에 따라 만든다(수량이 바뀌면 resolver도 바뀐다).
 * 옵션이 없는 티켓은 옵션 칸을 보지 않는다.
 */
export function checkoutFormSchema(
  ticket: PublicTicketItem,
  quantity: number,
  fields: CheckoutAgreementFields = AGREEMENT_FIELDS,
) {
  const set = answerSetSchema(ticket);
  const transfer = ticket.payType !== 'FREE';
  const shown = checkoutAgreementFields(ticket, fields);
  /** 칸이 있으면 체크해야 한다. 칸이 없으면 값만 받는다(보내는지는 `toOrderBody`) */
  const agreement = (on: boolean, message: string) =>
    on ? z.literal(true, { error: message }) : z.boolean();
  return z.object({
    options: z
      .object({
        mode: z.enum(['same', 'individual']),
        same: z.array(z.object({ optionId: z.number(), answer: z.string().optional() })),
        tickets: z.array(
          z.array(z.object({ optionId: z.number(), answer: z.string().optional() })),
        ),
      })
      .superRefine((options, ctx) => {
        if (!hasOptions(ticket)) return;
        const mode = effectiveMode(options.mode, quantity);
        if (mode === 'same') {
          const r = set.safeParse(options.same);
          r.error?.issues.forEach((issue) =>
            ctx.addIssue({ code: 'custom', path: ['same', ...issue.path], message: issue.message }),
          );
          return;
        }
        if (options.tickets.length < quantity) {
          ctx.addIssue({ code: 'custom', path: ['tickets'], message: OPTION_ERROR.required });
        }
        options.tickets.slice(0, quantity).forEach((answers, t) => {
          set.safeParse(answers).error?.issues.forEach((issue) =>
            ctx.addIssue({
              code: 'custom',
              path: ['tickets', t, ...issue.path],
              message: issue.message,
            }),
          );
        });
      }),
    paymentChannel: transfer
      ? z.enum(['BANK_TRANSFER', 'TOSS_TRANSFER'], { error: OPTION_ERROR.paymentChannel })
      : z.literal('FREE'),
    agreeRefundPolicy: z.literal(true, { error: OPTION_ERROR.agree }),
    hostProvisionAgreed: agreement(shown.hostProvision, OPTION_ERROR.hostProvision),
    dudoongTicketNoticeConfirmed: agreement(shown.dudoongNotice, OPTION_ERROR.dudoongNotice),
  });
}

/**
 * 검증 실패 중 첫 오류 티켓(티켓별 모드의 아코디언을 열 위치 — tech-decisions §18 "첫 오류 티켓의 아코디언을 열고 focus").
 * 공통 모드 오류면 `null`.
 */
export function firstInvalidTicket(errors: { options?: { tickets?: unknown } } | undefined) {
  const tickets = errors?.options?.tickets;
  if (!Array.isArray(tickets)) return null;
  const i = tickets.findIndex((t) => t !== undefined && t !== null);
  return i === -1 ? null : i;
}

// ─── 서버 본문 · 금액 ─────────────────────────────────────────

const toAnswers = (answers: readonly AnswerValue[]) =>
  answers.map((a) => ({ optionId: a.optionId, answer: (a.answer ?? '').trim() }));

/**
 * 폼 값 → P11/O-1 본문(검증을 통과한 값을 넣는다).
 * - 옵션 없음 · same: `options{applyToAll: true, answers}`
 * - individual: `options{applyToAll: false, answers: []}` + `perTicketOptions`(길이 = 수량).
 *   `options`를 빼면 서버가 일괄로 본다(`V2CreateOrderRequest.applyToAll()`) — 반드시 함께 보낸다
 * - 입금자명은 계좌이체일 때만(무료는 서버가 무시하므로 보내지 않는다)
 * - 동의 기록(#840): 사용자가 체크한 것만 — `hostProvisionAgreed`, 두둥티켓이면 `dudoongTicketNoticeConfirmed`, 하나라도 있으면
 *   `agreementVersion`(`agreementFields`). 무료 주문에는 두둥 확인을 싣지 않는다(서버도 두둥만 검사·기록).
 *   백엔드가 동의 강제를 켜면 빠진 본문은 400 `Agreement_400_1`(mock `orderHandlers.agreementEnforced`)
 */
export function toOrderBody(
  values: CheckoutFormValues,
  ctx: {
    eventId: number;
    ticket: PublicTicketItem;
    quantity: number;
    depositorName: string | null;
    /** 화면에 보이는 총액 — 여기서 다시 계산하지 않는다(보이는 값과 보내는 값이 갈리지 않게) */
    amount: number;
  },
): CreateOrderRequest {
  const { ticket, quantity } = ctx;
  const mode = hasOptions(ticket) ? effectiveMode(values.options.mode, quantity) : 'same';
  const optionsPart: Pick<CreateOrderRequest, 'options' | 'perTicketOptions'> =
    mode === 'same'
      ? {
          options: {
            applyToAll: true,
            answers: hasOptions(ticket) ? toAnswers(values.options.same) : [],
          },
        }
      : {
          options: { applyToAll: false, answers: [] },
          perTicketOptions: values.options.tickets.slice(0, quantity).map(toAnswers),
        };
  // 검증을 통과한 값만 들어온다 — 두둥이면 고른 방식, 무료면 FREE
  const paymentChannel = values.paymentChannel ?? 'BANK_TRANSFER';
  const transfer = paymentChannel !== 'FREE';
  return {
    eventId: ctx.eventId,
    ticketItemId: ticket.ticketItemId,
    quantity,
    ...optionsPart,
    paymentChannel,
    ...(transfer ? { depositorName: ctx.depositorName ?? '' } : {}),
    agreeRefundPolicy: true,
    ...agreementFields({
      hostProvisionAgreed: values.hostProvisionAgreed,
      dudoongTicketNoticeConfirmed:
        ticket.payType === 'DUDOONG' && values.dudoongTicketNoticeConfirmed,
    }),
    expectedTotalAmount: ctx.amount,
  };
}

/** 폼 값 → `orderTotalAmount` 입력. 답하지 않은 옵션은 0원으로 본다(입력 중에도 금액이 보인다) */
export function toAmountInput(
  values: Pick<CheckoutFormValues, 'options'>,
  ticket: PublicTicketItem,
  quantity: number,
): OrderAmountInput {
  const yesPrice = new Map(ticket.options.map((o) => [o.optionId, o.yesAdditionalPrice]));
  const priced = (answers: readonly AnswerValue[]) =>
    answers.map((a) => ({
      additionalPrice: optionAdditionalPrice(yesPrice.get(a.optionId) ?? null, a.answer),
    }));
  const mode = hasOptions(ticket) ? effectiveMode(values.options.mode, quantity) : 'same';
  if (mode === 'same') {
    return {
      price: ticket.price,
      quantity,
      options: { applyToAll: true, answers: hasOptions(ticket) ? priced(values.options.same) : [] },
    };
  }
  return {
    price: ticket.price,
    quantity,
    options: { applyToAll: false, perTicket: values.options.tickets.map(priced) },
  };
}
