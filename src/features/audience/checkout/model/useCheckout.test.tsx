import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { authHandlers } from '@/api/__mocks__/auth.handlers';
import { me } from '@/api/__mocks__/fixtures/me';
import { CHECKOUT_TICKET } from '@/api/__mocks__/fixtures/order';
import {
  mockOrderCount,
  ORDER_ERROR_REASONS,
  type OrderErrorCode,
  orderHandlers,
  readMockOrder,
  resetOrderStore,
} from '@/api/__mocks__/order.handlers';
import { errors, fail, ok } from '@/api/__mocks__/respond';
import { server } from '@/api/__mocks__/server';
import { ApiError } from '@/api/errors';
import { meQuery } from '@/api/me/queries';
import { IDEMPOTENCY_KEY_PATTERN } from '@/api/order/mutations';
import { checkoutQuery, myOrderQuery } from '@/api/order/queries';
import { CreateOrderRequestSchema, type MyOrderDetail } from '@/api/order/schema';
import { startSession } from '@/api/session-flag';
import { browserLocation } from '@/features/shared/auth/model/browser-location';
import { heldSessionLostContext } from '@/features/shared/auth/model/expired-notice';
import { useProtectedArea } from '@/features/shared/auth/model/protected-area';
import { registerAuth } from '@/features/shared/auth/model/register-auth';
import { sentEvents } from '@/test/analytics';
import { errorToast } from '@/test/error-toast';
import { createTestQueryClient } from '@/test/render';
import { recordRequests } from '@/test/requests';
import { toast } from '@/ui/components/Toast/Toast';

import {
  AMOUNT_REREAD_FAILED,
  DEPOSITOR_NAME_MISSING,
  ORDER_UNCERTAIN,
  orderMayExist,
} from './checkout-errors';
import type { AnswerValue } from './option-form';
import { orderTossLink, takeTossAutoOpen } from './toss-transfer';
import {
  SESSION_CHECK_WAIT_MS,
  useCheckout,
  useCheckoutData,
  type UseCheckoutInput,
} from './useCheckout';

const router = { replace: vi.fn(), push: vi.fn() };
vi.mock('next/navigation', () => ({ useRouter: () => router }));
vi.mock('@/ui/components/Toast/Toast', () => ({ toast: vi.fn() }));

const EVENT_ID = 101;

let realFetch: typeof fetch;
beforeEach(() => {
  // MSW가 fetch를 바꾼 뒤(setup의 beforeAll)에 잡는다
  realFetch = globalThis.fetch;
  // Given: 로그인. 브라우저처럼 `credentials: 'include'` 요청에만 액세스 토큰 쿠키를 싣는다(Node fetch는 document.cookie를 싣지 않는다).
  // 보호 API mock은 이 쿠키로 세션을 본다. recordRequests()는 이 위에 감싼다
  globalThis.fetch = (input, init) => {
    const request = new Request(input, init);
    if (request.credentials !== 'include') return realFetch(request);
    const headers = new Headers(request.headers);
    headers.set('cookie', 'accessToken=mock');
    return realFetch(new Request(request, { headers }));
  };
});
afterEach(() => {
  vi.restoreAllMocks();
  globalThis.fetch = realFetch;
  router.replace.mockReset();
  vi.mocked(toast).mockReset();
});

function wrapperFor(queryClient = createTestQueryClient()) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return { queryClient, wrapper };
}

/** 체크아웃 화면을 연 상태(O-0·GM-1을 실제로 받아 둔다) */
async function openCheckout(
  ticketItemId: number,
  quantity: number,
  depositorName: string | null = me.name,
) {
  const { queryClient, wrapper } = wrapperFor();
  const checkout = await queryClient.fetchQuery(checkoutQuery(EVENT_ID, ticketItemId));
  const input: UseCheckoutInput = { eventId: EVENT_ID, checkout, depositorName, quantity };
  const view = renderHook(() => useCheckout(input), { wrapper });
  return { ...view, queryClient };
}

type Hook = Awaited<ReturnType<typeof openCheckout>>['result'];

const answers = (yesNo: 'YES' | 'NO', text: string): AnswerValue[] => [
  { optionId: 701, answer: yesNo },
  { optionId: 702, answer: text },
];

function fill(
  result: Hook,
  patch: {
    same?: AnswerValue[];
    agree?: boolean;
    hostProvision?: boolean;
  } = {},
) {
  act(() => {
    const { form } = result.current;
    if (patch.same) form.setValue('options.same', patch.same);
    // 두둥은 결제 방식을 처음에 고르지 않는다(2026-12-06) — 고른 사용자로
    if (form.getValues('paymentChannel') === null) form.setValue('paymentChannel', 'BANK_TRANSFER');
    form.setValue('agreeRefundPolicy', patch.agree ?? true);
    // 동의 칸이 붙어(2026-11-01) 기본은 필수 동의를 모두 체크한 사용자 — 빼 보는 테스트만 false로
    form.setValue('hostProvisionAgreed', patch.hostProvision ?? true);
  });
}

/** 서버 문구 그대로의 공용 토스트가 마지막으로 떴다 */
const expectReasonToast = (code: OrderErrorCode) =>
  expect(errorToast).toHaveBeenLastCalledWith(ORDER_ERROR_REASONS[code][1], `mutation:${code}`);
const expectUncertainToast = () =>
  expect(errorToast).toHaveBeenLastCalledWith(ORDER_UNCERTAIN, expect.stringMatching(/^mutation:/));

async function submitAndWait(result: Hook) {
  await act(() => result.current.submission.submit());
}

const posted = async (sent: ReturnType<typeof recordRequests>) =>
  (await sent.list()).filter((r) => r.method === 'POST' && r.path === '/api/v2/me/orders');

const created = () => {
  const call = router.replace.mock.calls.at(-1)?.[0] as string | undefined;
  const uuid = call?.match(/^\/orders\/([^?]+)\?created=1$/)?.[1];
  return uuid ? decodeURIComponent(uuid) : null;
};

// ─────────────────────────────────────────────────────────────

describe('체크아웃 열기 — useCheckoutData', () => {
  const data = (ticketItemId: number | null, quantity = 1) => {
    const { wrapper } = wrapperFor();
    return renderHook(
      () => useCheckoutData(EVENT_ID, ticketItemId === null ? null : { ticketItemId, quantity }),
      { wrapper },
    );
  };

  it('O-0(계좌 포함)과 GM-1 닉네임을 받으면 ready', async () => {
    const sent = recordRequests();
    const { result } = data(CHECKOUT_TICKET.paidWithOptions, 2);
    await waitFor(() => expect(result.current.status).toBe('ready'));
    if (result.current.status !== 'ready') throw new Error();
    expect(result.current.checkout.account?.bankName).toBe('신한은행');
    expect(result.current.depositorName).toBe('두둥이');
    expect(await sent.lines()).toEqual(
      expect.arrayContaining([
        'GET /api/v2/events/101/ticket-items/501/checkout',
        'GET /api/v2/me',
      ]),
    );
    const checkoutCall = (await sent.list()).find((r) => r.path.endsWith('/checkout'));
    expect(checkoutCall?.credentials).toBe('include');
  });

  it('주소가 틀리면 요청 없이 공연 상세로', async () => {
    const sent = recordRequests();
    const { result } = data(null);
    expect(result.current).toEqual({
      status: 'unavailable',
      reason: 'INVALID_PARAMS',
      backHref: '/events/101',
    });
    expect((await sent.lines()).filter((l) => l.includes('checkout'))).toEqual([]);
  });

  it.each([
    ['O-0 404(판매 중 아님·다른 공연 티켓)', 'NOT_FOUND', 999, []],
    ['매진', 'NOT_PURCHASABLE', CHECKOUT_TICKET.soldOut, []],
    [
      'PG 티켓',
      'UNSUPPORTED',
      CHECKOUT_TICKET.paidNoOptions,
      orderHandlers.checkoutWith({ payType: 'PRICE' }),
    ],
    [
      'v1 객관식 옵션',
      'UNSUPPORTED',
      CHECKOUT_TICKET.paidNoOptions,
      orderHandlers.checkoutWith({
        options: [
          {
            optionId: 1,
            name: '색',
            description: null,
            type: 'MULTIPLE_CHOICE',
            yesAdditionalPrice: null,
          },
        ],
      }),
    ],
  ] as const)('%s → %s(공연 상세로)', async (_, reason, ticketItemId, set) => {
    server.use(...set);
    const { result } = data(ticketItemId);
    await waitFor(() =>
      expect(result.current).toMatchObject({
        status: 'unavailable',
        reason,
        backHref: '/events/101',
      }),
    );
  });
});

describe('3분기 — 주문 생성 응답의 상태, 실제 보낸 본문, 완료 이동', () => {
  it('입금형(두둥): 결제하기 + 주문 확인(B23 — 입금 전에 주문), 일괄 옵션 본문 → 승인 대기, 응답을 O-3 키에 넣고 완료 주소로 replace', async () => {
    const r = await openCheckout(CHECKOUT_TICKET.paidWithOptions, 2);
    expect(r.result.current).toMatchObject({
      kind: 'TRANSFER',
      ctaLabel: '결제하기',
      needsOrderConfirm: true,
    });
    fill(r.result, { same: answers('YES', '  보컬 ') });
    const sent = recordRequests();
    await submitAndWait(r.result);

    const [post] = await posted(sent);
    expect(post?.body).toEqual({
      eventId: 101,
      ticketItemId: 501,
      expectedTotalAmount: 50_000,
      quantity: 2,
      options: {
        applyToAll: true,
        answers: [
          { optionId: 701, answer: 'YES' },
          { optionId: 702, answer: '보컬' },
        ],
      },
      paymentChannel: 'BANK_TRANSFER',
      depositorName: '두둥이',
      agreeRefundPolicy: true,
      hostProvisionAgreed: true,
      dudoongTicketNoticeConfirmed: true,
      agreementVersion: '2026-12',
    });
    expect(CreateOrderRequestSchema.safeParse(post?.body).success).toBe(true);

    const uuid = created();
    expect(uuid).not.toBeNull();
    const order = r.queryClient.getQueryData<MyOrderDetail>(myOrderQuery(uuid!).queryKey)!;
    expect(order).toMatchObject({
      status: 'PENDING_APPROVE',
      paymentChannel: 'BANK_TRANSFER',
      depositorName: '두둥이',
    });
    // 계약: 화면 총액 == 응답 totalAmount
    expect(r.result.current.amount).toBe(50_000);
    expect(order.payment?.totalAmount).toBe(r.result.current.amount);
    expect(r.result.current.submission.pending).toBe(true);
    expect(sentEvents()).toEqual([
      [
        'begin_checkout',
        {
          currency: 'KRW',
          value: 30000,
          items: [{ item_id: '101', price: 15000, quantity: 2 }],
          order_kind: 'transfer',
        },
      ],
      [
        'add_payment_info',
        {
          currency: 'KRW',
          value: 50000,
          items: [{ item_id: '101', price: 25000, quantity: 2 }],
          order_kind: 'transfer',
          payment_type: 'bank_transfer',
        },
        'bank_transfer',
      ],
      [
        'purchase',
        {
          currency: 'KRW',
          value: 50000,
          items: [{ item_id: '101', price: 25000, quantity: 2 }],
          order_kind: 'transfer',
          payment_type: 'bank_transfer',
        },
      ],
    ]);
  });

  it('무료 승인형: 신청하기, FREE + 입금자명 없음 → 승인 대기, 결제 정보 없음', async () => {
    const r = await openCheckout(CHECKOUT_TICKET.freeApproval, 1);
    expect(r.result.current).toMatchObject({
      kind: 'FREE_APPROVAL',
      ctaLabel: '신청하기',
      needsOrderConfirm: false,
      account: null,
      amount: 0,
    });
    fill(r.result, { same: [{ optionId: 702, answer: '드럼' }] });
    const sent = recordRequests();
    await submitAndWait(r.result);
    const [post] = await posted(sent);
    expect(post?.body).toEqual({
      eventId: 101,
      ticketItemId: 505,
      expectedTotalAmount: 0,
      quantity: 1,
      options: { applyToAll: true, answers: [{ optionId: 702, answer: '드럼' }] },
      paymentChannel: 'FREE',
      agreeRefundPolicy: true,
      hostProvisionAgreed: true,
      agreementVersion: '2026-12',
    });
    const order = r.queryClient.getQueryData<MyOrderDetail>(myOrderQuery(created()!).queryKey)!;
    expect(order).toMatchObject({ status: 'PENDING_APPROVE', payment: null, issuedTickets: [] });
    expect(sentEvents()).toEqual([
      [
        'begin_checkout',
        {
          currency: 'KRW',
          value: 0,
          items: [{ item_id: '101', price: 0, quantity: 1 }],
          order_kind: 'free_approval',
        },
      ],
      [
        'purchase',
        {
          currency: 'KRW',
          value: 0,
          items: [{ item_id: '101', price: 0, quantity: 1 }],
          order_kind: 'free_approval',
        },
      ],
    ]);
  });

  it('무료 선착순: 신청하기 → 즉시 발급(APPROVED, 발급 티켓 = 수량)', async () => {
    const r = await openCheckout(CHECKOUT_TICKET.freeFcfs, 2);
    expect(r.result.current.kind).toBe('FREE_FCFS');
    expect(r.result.current.options.has).toBe(false);
    fill(r.result);
    await submitAndWait(r.result);
    const order = r.queryClient.getQueryData<MyOrderDetail>(myOrderQuery(created()!).queryKey)!;
    expect(order.status).toBe('APPROVED');
    expect(order.issuedTickets).toHaveLength(2);
    expect(sentEvents()).toEqual([
      [
        'begin_checkout',
        {
          currency: 'KRW',
          value: 0,
          items: [{ item_id: '101', price: 0, quantity: 2 }],
          order_kind: 'free_instant',
        },
      ],
      [
        'purchase',
        {
          currency: 'KRW',
          value: 0,
          items: [{ item_id: '101', price: 0, quantity: 2 }],
          order_kind: 'free_instant',
        },
      ],
    ]);
  });

  it('완료 주소에서 새로고침(새 캐시)해도 G11/O-3이 같은 내용을 준다', async () => {
    const r = await openCheckout(CHECKOUT_TICKET.paidWithOptions, 1);
    fill(r.result, { same: answers('NO', '기타') });
    await submitAndWait(r.result);
    const uuid = created()!;
    const fromCreate = r.queryClient.getQueryData(myOrderQuery(uuid).queryKey);
    const reloaded = await createTestQueryClient().fetchQuery(myOrderQuery(uuid));
    expect(reloaded).toEqual(fromCreate);
  });
});

describe('계약 — 클라이언트 총액 == 주문 응답 totalAmount(mock은 백엔드 식)', () => {
  it.each<[string, number, number, 'same' | 'individual', AnswerValue[][]]>([
    ['옵션 YES × 1', CHECKOUT_TICKET.paidWithOptions, 1, 'same', [answers('YES', 'a')]],
    ['옵션 NO × 4(1인 상한)', CHECKOUT_TICKET.paidWithOptions, 4, 'same', [answers('NO', 'a')]],
    [
      '옵션 YES × 3 일괄 — 추가금도 수량만큼',
      CHECKOUT_TICKET.paidWithOptions,
      3,
      'same',
      [answers('YES', 'a')],
    ],
    [
      '티켓별 YES·NO·YES',
      CHECKOUT_TICKET.paidWithOptions,
      3,
      'individual',
      [answers('YES', 'a'), answers('NO', 'b'), answers('YES', 'c')],
    ],
    ['옵션 없음 × 3(잔여 상한)', CHECKOUT_TICKET.paidNoOptions, 3, 'same', [[]]],
  ])('%s', async (_, ticketItemId, quantity, mode, sets) => {
    const r = await openCheckout(ticketItemId, quantity);
    act(() => {
      const { form } = r.result.current;
      if (mode === 'same') form.setValue('options.same', sets[0]!);
      else {
        form.setValue('options.mode', 'individual');
        form.setValue('options.tickets', sets);
      }
      if (form.getValues('paymentChannel') === null)
        form.setValue('paymentChannel', 'BANK_TRANSFER');
      form.setValue('agreeRefundPolicy', true);
      form.setValue('hostProvisionAgreed', true);
    });
    const shown = r.result.current.amount;
    await submitAndWait(r.result);
    const order = readMockOrder(created()!)!;
    expect(order.payment?.totalAmount).toBe(shown);
    if (mode === 'individual')
      expect(order.lines.map((l) => l.quantity)).toEqual(sets.map(() => 1));
  });

  it('토스 송금: 주문 뒤 링크(B23) 금액 = 화면 총액 = 응답 totalAmount, 본문은 TOSS_TRANSFER', async () => {
    const r = await openCheckout(CHECKOUT_TICKET.paidWithOptions, 2);
    fill(r.result, { same: answers('YES', 'a') });
    act(() => r.result.current.form.setValue('paymentChannel', 'TOSS_TRANSFER'));
    const shown = r.result.current.amount;
    const sent = recordRequests();
    await submitAndWait(r.result);
    const [post] = await posted(sent);
    expect((post?.body as { paymentChannel: string }).paymentChannel).toBe('TOSS_TRANSFER');
    const order = r.queryClient.getQueryData<MyOrderDetail>(myOrderQuery(created()!).queryKey)!;
    const link = orderTossLink(order)!;
    const amount = new URL(link.replace('supertoss://', 'https://x.test/')).searchParams.get(
      'amount',
    );
    expect(Number(amount)).toBe(shown);
    expect(Number(amount)).toBe(order.payment?.totalAmount);
    expect(order.paymentChannel).toBe('TOSS_TRANSFER');
    expect(takeTossAutoOpen(created()!)).toBe(true);
  });
});

describe('제출 — 중복 방지 · 검증', () => {
  it('연타해도 주문 요청은 한 번, 성공 뒤에는 다시 보내지 않는다', async () => {
    const r = await openCheckout(CHECKOUT_TICKET.paidNoOptions, 1);
    fill(r.result);
    const sent = recordRequests();
    await act(async () => {
      await Promise.all([
        r.result.current.submission.submit(),
        r.result.current.submission.submit(),
        r.result.current.submission.submit(),
      ]);
    });
    await act(() => r.result.current.submission.submit());
    expect(await posted(sent)).toHaveLength(1);
    expect(router.replace).toHaveBeenCalledTimes(1);
    expect(sentEvents('purchase')).toEqual([['purchase', expect.anything()]]);
  });

  it('검증 실패(옵션 미응답·미동의)면 요청을 보내지 않고 칸 오류', async () => {
    const r = await openCheckout(CHECKOUT_TICKET.paidWithOptions, 1);
    const sent = recordRequests();
    expect(await act(() => r.result.current.submission.validate())).toBe(false);
    await submitAndWait(r.result);
    expect(await posted(sent)).toEqual([]);
    const { getFieldState } = r.result.current.form;
    expect(getFieldState('options.same.0.answer').error?.message).toBe('답변을 선택해 주세요');
    expect(getFieldState('options.same.1.answer').error?.message).toBe('답변을 입력해 주세요');
    expect(getFieldState('agreeRefundPolicy').error?.message).toBe('환불 규정에 동의해 주세요');
  });

  it('닉네임이 없으면(입금자명 불가) 보내지 않고 프로필 확인을 토스트로 알린다', async () => {
    const r = await openCheckout(CHECKOUT_TICKET.paidNoOptions, 1, null);
    fill(r.result);
    const sent = recordRequests();
    await submitAndWait(r.result);
    expect(await posted(sent)).toEqual([]);
    expect(toast).toHaveBeenCalledWith(DEPOSITOR_NAME_MISSING, { id: 'checkout:depositor' });
  });

  it('주소 수량이 상한보다 크면 상한으로(잔여 3) — 토스트는 한 번만', async () => {
    const r = await openCheckout(CHECKOUT_TICKET.paidNoOptions, 10);
    expect(r.result.current).toMatchObject({ quantity: 3, maxQuantity: 3 });
    r.rerender();
    expect(vi.mocked(toast).mock.calls).toEqual([
      ['구매할 수 있는 수량에 맞춰 3매로 줄였어요.', { id: 'checkout:quantity' }],
    ]);
  });

  it('티켓별 모드: 같은 답이면 공통으로 합치고, 다르면 고르게 한다', async () => {
    const r = await openCheckout(CHECKOUT_TICKET.paidWithOptions, 2);
    fill(r.result, { same: answers('YES', 'x') });
    act(() => void r.result.current.options.setMode('individual'));
    expect(r.result.current.form.getValues('options.tickets')).toEqual([
      answers('YES', 'x'),
      answers('YES', 'x'),
    ]);
    act(() => r.result.current.form.setValue('options.tickets.1.0.answer', 'NO'));
    let outcome = '';
    act(() => {
      outcome = r.result.current.options.setMode('same');
    });
    expect(outcome).toBe('needsChoice');
    expect(r.result.current.options.mode).toBe('individual');
    act(() => void r.result.current.options.setMode('same', 1));
    expect(r.result.current.options.mode).toBe('same');
    expect(r.result.current.form.getValues('options.same')).toEqual(answers('NO', 'x'));
  });
});

describe('에러 분기 — patterns §24 P7 행(handleError)', () => {
  it.each(['Order_400_22', 'Order_400_23'] as const)(
    '%s → 서버 문구 토스트, 화면은 그대로',
    async (code) => {
      server.use(...orderHandlers.createFails(code));
      const r = await openCheckout(CHECKOUT_TICKET.paidNoOptions, 1);
      fill(r.result);
      await submitAndWait(r.result);
      expectReasonToast(code);
      expect(r.result.current.submission.pending).toBe(false);
      expect(router.replace).not.toHaveBeenCalled();
    },
  );

  it.each(['Ticket_Item_400_1', 'Ticket_Item_400_6', 'Order_400_15'] as const)(
    '%s → 토스트 + GP-5·O-0을 다시 읽어 상한 갱신',
    async (code) => {
      server.use(...orderHandlers.createFails(code));
      const r = await openCheckout(CHECKOUT_TICKET.paidWithOptions, 4);
      fill(r.result, { same: answers('NO', 'x') });
      expect(r.result.current.maxQuantity).toBe(4);
      // 다시 읽으면 잔여가 1로 줄어 있다
      server.use(...orderHandlers.checkoutWith({ remaining: 1 }));
      const sent = recordRequests();
      await submitAndWait(r.result);

      expectReasonToast(code);
      await waitFor(() => expect(r.result.current.maxQuantity).toBe(1));
      expect(r.result.current.quantity).toBe(1);
      expect(await sent.lines()).toEqual(
        expect.arrayContaining([
          'POST /api/v2/me/orders',
          'GET /api/v2/events/101/ticket-items',
          'GET /api/v2/events/101/ticket-items/501/checkout',
        ]),
      );
      expect(vi.mocked(toast).mock.calls).toEqual([
        ['구매할 수 있는 수량에 맞춰 1매로 줄였어요.', { id: 'checkout:quantity' }],
      ]);
    },
  );

  it.each([
    ['Event_400_5', '/events/101'],
    ['Event_400_6', '/events/101'],
    ['Ticket_Item_400_10', '/events/101'],
    ['Ticket_Item_404_1', '/events/101'],
    ['Event_404_1', '/events/101'],
  ] as const)('%s → 서버 문구 토스트 + %s로 replace', async (code, to) => {
    server.use(...orderHandlers.createFails(code));
    const r = await openCheckout(CHECKOUT_TICKET.paidNoOptions, 1);
    fill(r.result);
    await submitAndWait(r.result);
    expect(router.replace).toHaveBeenCalledWith(to);
    expectReasonToast(code);
  });

  it('판매가 끝나 떠날 때는 O-0을 다시 읽지 않는다 — 404 토스트가 겹치지 않게(#818)', async () => {
    server.use(...orderHandlers.createFails('Ticket_Item_400_10'));
    const r = await openCheckout(CHECKOUT_TICKET.paidNoOptions, 1);
    const urls: string[] = [];
    const record = ({ request }: { request: Request }) => void urls.push(request.url);
    server.events.on('request:start', record);
    fill(r.result);
    await submitAndWait(r.result);
    await waitFor(() => expect(urls.some((u) => u.endsWith('/ticket-items'))).toBe(true));
    server.events.removeListener('request:start', record);
    expect(urls.filter((u) => u.endsWith('/checkout'))).toEqual([]);
    expectReasonToast('Ticket_Item_400_10');
  });

  it('동작이 없는 코드(Order_400_21)도 서버 문구 토스트 — 다시 낼 수 있다', async () => {
    server.use(...orderHandlers.createFails('Order_400_21'));
    const r = await openCheckout(CHECKOUT_TICKET.paidNoOptions, 1);
    fill(r.result);
    await submitAndWait(r.result);
    expectReasonToast('Order_400_21');
    // 실패 뒤에는 다시 낼 수 있다
    server.resetHandlers();
    await submitAndWait(r.result);
    expect(created()).not.toBeNull();
  });
});

describe('동의 칸(#840 — 2026-11-01 붙임) — 체크 전 제출 불가, 체크한 것만 보낸다', () => {
  it.each([
    ['호스트 제공 동의 미체크', { hostProvision: false }, 'hostProvisionAgreed'],
    ['환불/취소 규정(+ 두둥티켓 고지) 동의 미체크', { agree: false }, 'agreeRefundPolicy'],
  ] as const)('두둥: %s → 확인 창 전 검증에서 막히고 요청하지 않는다', async (_, patch, field) => {
    const r = await openCheckout(CHECKOUT_TICKET.paidNoOptions, 1);
    fill(r.result, patch);
    const sent = recordRequests();
    let valid = true;
    await act(async () => {
      valid = await r.result.current.submission.validate();
    });
    expect(valid).toBe(false);
    expect(r.result.current.form.getFieldState(field).error).toBeDefined();
    await submitAndWait(r.result);
    expect(await posted(sent)).toEqual([]);
  });

  it('두둥: 두 동의를 체크하면 고지 확인까지 실려 동의 강제 백엔드도 통과한다(#384)', async () => {
    server.use(...orderHandlers.agreementEnforced);
    const r = await openCheckout(CHECKOUT_TICKET.paidNoOptions, 1);
    fill(r.result);
    const sent = recordRequests();
    await submitAndWait(r.result);
    const [post] = await posted(sent);
    expect(post?.body).toMatchObject({
      hostProvisionAgreed: true,
      dudoongTicketNoticeConfirmed: true,
      agreementVersion: '2026-12',
    });
    expect(created()).not.toBeNull();
  });

  it('무료: 호스트 제공 동의만 싣는다(환불/취소 규정에 동의해도 두둥 고지 확인은 없다) — 동의 강제 백엔드 통과', async () => {
    server.use(...orderHandlers.agreementEnforced);
    const r = await openCheckout(CHECKOUT_TICKET.freeApproval, 1);
    fill(r.result, { same: [{ optionId: 702, answer: '드럼' }] });
    const sent = recordRequests();
    await submitAndWait(r.result);
    const [post] = await posted(sent);
    expect(post?.body).toMatchObject({ hostProvisionAgreed: true, agreementVersion: '2026-12' });
    expect(post?.body).not.toHaveProperty('dudoongTicketNoticeConfirmed');
    expect(created()).not.toBeNull();
  });

  it('서버가 동의를 거절(Agreement_400_1)하면 동의 칸을 풀고 서버 문구 토스트, 다시 체크하면 낼 수 있다', async () => {
    server.use(http.post('*/api/v2/me/orders', ({ request }) => errors.agreementRequired(request)));
    const r = await openCheckout(CHECKOUT_TICKET.paidNoOptions, 1);
    fill(r.result);
    await submitAndWait(r.result);
    expect(created()).toBeNull();
    expectReasonToast('Agreement_400_1');
    expect(r.result.current.submission.agreementRejections).toBe(1);
    expect(r.result.current.form.getValues()).toMatchObject({
      hostProvisionAgreed: false,
      agreeRefundPolicy: false,
    });
    server.resetHandlers();
    fill(r.result);
    await submitAndWait(r.result);
    expect(created()).not.toBeNull();
  });
});

describe('무료 선착순 확정 실패 — 주문이 아니라 에러', () => {
  it('확정 실패(재고)면 재고 분기, 완료로 가지 않는다', async () => {
    server.use(...orderHandlers.freeFcfsConfirmFails);
    const r = await openCheckout(CHECKOUT_TICKET.freeFcfs, 1);
    fill(r.result);
    await submitAndWait(r.result);
    expectReasonToast('Ticket_Item_400_1');
    expect(router.replace).not.toHaveBeenCalled();
    expect(sentEvents('purchase', 'error_shown')).toEqual([
      ['error_shown', { error_code: 'Ticket_Item_400_1' }],
    ]);
  });

  it('5xx는 토스트로 알리고, 다시 내면 주문된다', async () => {
    server.use(http.post('*/api/v2/me/orders', ({ request }) => errors.serverError(request)));
    const r = await openCheckout(CHECKOUT_TICKET.freeFcfs, 1);
    fill(r.result);
    await submitAndWait(r.result);
    expect(errorToast).toHaveBeenCalledTimes(1);
    expect(r.result.current.locked).toBe(true);

    server.resetHandlers();
    await submitAndWait(r.result);
    expect(
      r.queryClient.getQueryData<MyOrderDetail>(myOrderQuery(created()!).queryKey)?.status,
    ).toBe('APPROVED');
  });

  it('입금형의 5xx는 주문이 생겼는지 모르므로 칸을 잠그고 토스트 — 버튼은 다시 누를 수 있다(보안 L2)', async () => {
    server.use(http.post('*/api/v2/me/orders', ({ request }) => errors.serverError(request)));
    const r = await openCheckout(CHECKOUT_TICKET.paidNoOptions, 1);
    fill(r.result);
    await submitAndWait(r.result);
    expect(errorToast).toHaveBeenCalledTimes(1);
    expect(r.result.current.locked).toBe(true);
    expect(r.result.current.submission.pending).toBe(false);
  });
});

describe('응답을 받지 못한 주문(이슈 #92-4)', () => {
  it.each([
    ['입금형', CHECKOUT_TICKET.paidNoOptions],
    ['무료 선착순', CHECKOUT_TICKET.freeFcfs],
  ])('%s — 네트워크 실패면 다시 눌러도 된다고 토스트, 주문 목록을 무효화', async (_, ticket) => {
    server.use(http.post('*/api/v2/me/orders', () => HttpResponse.error()));
    const r = await openCheckout(ticket, 1);
    const invalidate = vi.spyOn(r.queryClient, 'invalidateQueries');
    fill(r.result);
    await submitAndWait(r.result);
    expectUncertainToast();
    expect(r.result.current.locked).toBe(true);
    expect(router.replace).not.toHaveBeenCalled();
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['me', 'orders', 'infinite'] });
  });
});

describe('Idempotency-Key(#923) — 시도마다 새 키, 재시도에만 같은 키', () => {
  /** O-1에 실린 키(기본 처리로 넘긴다) */
  function recordKeys() {
    const keys: (string | null)[] = [];
    server.use(
      http.post('*/api/v2/me/orders', ({ request }) => {
        keys.push(request.headers.get('Idempotency-Key'));
        return undefined;
      }),
    );
    return keys;
  }

  it('키는 서버 형식(영문·숫자·_·- 8~64자)이고 값은 요청마다 실린다', async () => {
    const keys = recordKeys();
    const r = await openCheckout(CHECKOUT_TICKET.paidNoOptions, 1);
    fill(r.result);
    await submitAndWait(r.result);
    expect(keys).toHaveLength(1);
    expect(keys[0]).toMatch(IDEMPOTENCY_KEY_PATTERN);
    expect(created()).not.toBeNull();
  });

  it('응답이 끊긴 뒤 다시 보내면 같은 키 — 서버가 앞 주문을 돌려줘 주문이 하나만 생긴다', async () => {
    // 앞 테스트의 같은 본문 주문이 10초 중복 판정에 걸리지 않게
    resetOrderStore();
    server.use(...orderHandlers.createLosesResponseOnce());
    const keys = recordKeys();
    const r = await openCheckout(CHECKOUT_TICKET.paidNoOptions, 1);
    fill(r.result);
    const before = mockOrderCount();
    await submitAndWait(r.result);
    expectUncertainToast();
    expect(mockOrderCount()).toBe(before + 1);
    expect(sentEvents('error_shown')).toHaveLength(1);

    await submitAndWait(r.result);
    expect(keys).toHaveLength(2);
    expect(keys[1]).toBe(keys[0]);
    expect(mockOrderCount()).toBe(before + 1);
    expect(readMockOrder(created()!)).toBeDefined();
    expect(sentEvents('purchase')).toEqual([['purchase', expect.anything()]]);
  });

  it.each(['Order_400_26', 'Redisson_500_1'] as const)(
    '%s(처리 중)는 이동하지 않고 토스트 — 다시 보내면 같은 키',
    async (code) => {
      server.use(...orderHandlers.createFails(code));
      const keys = recordKeys();
      const r = await openCheckout(CHECKOUT_TICKET.freeFcfs, 1);
      fill(r.result);
      await submitAndWait(r.result);
      expectReasonToast(code);
      expect(r.result.current.locked).toBe(true);
      expect(router.replace).not.toHaveBeenCalled();

      server.resetHandlers();
      const again = recordKeys();
      await submitAndWait(r.result);
      expect(again[0]).toBe(keys[0]);
      expect(created()).not.toBeNull();
    },
  );

  it('주문이 생기지 않은 게 확실한 실패(4xx) 뒤의 제출은 새 시도 — 새 키', async () => {
    server.use(...orderHandlers.createFails('Ticket_Item_400_6'));
    const keys = recordKeys();
    const r = await openCheckout(CHECKOUT_TICKET.paidNoOptions, 1);
    fill(r.result);
    await submitAndWait(r.result);
    server.resetHandlers();
    const again = recordKeys();
    await submitAndWait(r.result);
    expect(again[0]).toMatch(IDEMPOTENCY_KEY_PATTERN);
    expect(again[0]).not.toBe(keys[0]);
  });

  it('키를 남길지: 주문이 없다고 확실한 4xx만 버린다(보안 L1)', () => {
    expect(orderMayExist(new ApiError(0, 'TIMEOUT', ''))).toBe(true);
    expect(orderMayExist(new ApiError(502, 'BAD_GATEWAY', ''))).toBe(true);
    expect(orderMayExist(new ApiError(400, 'Order_400_26', ''))).toBe(true);
    expect(orderMayExist(new ApiError(400, 'Ticket_Item_400_1', ''))).toBe(false);
    expect(orderMayExist(new ApiError(400, 'BAD_REQUEST', ''))).toBe(false);
    // 무엇인지 모르는 예외 — 주문이 없다고 할 수 없다
    expect(orderMayExist(new Error('x'))).toBe(true);
    expect(orderMayExist(new ApiError(200, 'PARSE_ERROR', ''))).toBe(true);
    expect(orderMayExist(new ApiError(429, 'X', ''))).toBe(true);
    expect(orderMayExist(new ApiError(401, 'X', ''))).toBe(false);
    expect(orderMayExist(new ApiError(401, 'X', ''), true)).toBe(true);
  });
});

describe('주문하는 순간 로그인이 풀림(#783)', () => {
  const HERE = '/events/101/checkout?ticketItemId=504&quantity=1';
  let assign: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    vi.spyOn(browserLocation, 'currentPath').mockReturnValue(HERE);
    assign = vi.spyOn(browserLocation, 'assign').mockImplementation(() => {});
    renderHook(() => useProtectedArea());
  });
  const loseSession = () =>
    server.use(http.post('*/api/v2/me/orders', ({ request }) => errors.noToken(request)));

  it.each([
    ['입금형', CHECKOUT_TICKET.paidNoOptions],
    ['무료 선착순', CHECKOUT_TICKET.freeFcfs],
  ])(
    '%s — 첫 시도가 401이면 접수되지 않았다고 알리고 같은 주문서로 돌아온다',
    async (_, ticket) => {
      loseSession();
      const r = await openCheckout(ticket, 1);
      fill(r.result);
      await submitAndWait(r.result);
      expect(assign).toHaveBeenLastCalledWith(
        `/login/expired?redirect=${encodeURIComponent(HERE)}&notice=order-not-placed`,
      );
      expect(errorToast).not.toHaveBeenCalled();
      // 이동하는 동안 다시 눌러도 보내지 않는다
      assign.mockClear();
      await submitAndWait(r.result);
      expect(assign).not.toHaveBeenCalled();
    },
  );

  it('결과를 모르던 주문을 다시 보내다 401이면 접수됐을 수 있다고 알리고 주문내역으로 보낸다', async () => {
    resetOrderStore();
    server.use(...orderHandlers.createLosesResponseOnce());
    const r = await openCheckout(CHECKOUT_TICKET.paidNoOptions, 1);
    fill(r.result);
    await submitAndWait(r.result);
    expect(assign).not.toHaveBeenCalled();
    loseSession();
    await submitAndWait(r.result);
    expect(assign).toHaveBeenLastCalledWith(
      '/login/expired?redirect=%2Forders&notice=order-unknown',
    );
  });

  it('결과를 모르는 동안에만 안내를 걸어 둔다 — 화면을 떠나거나 주문이 확실해지면 뗀다', async () => {
    server.use(http.post('*/api/v2/me/orders', () => HttpResponse.error()));
    const r = await openCheckout(CHECKOUT_TICKET.paidNoOptions, 1);
    fill(r.result);
    expect(heldSessionLostContext()).toBeNull();
    await submitAndWait(r.result);
    expect(heldSessionLostContext()?.notice).toBe('order-unknown');
    r.unmount();
    expect(heldSessionLostContext()).toBeNull();

    server.resetHandlers();
    const next = await openCheckout(CHECKOUT_TICKET.paidNoOptions, 1);
    fill(next.result);
    await submitAndWait(next.result);
    expect(created()).not.toBeNull();
    expect(heldSessionLostContext()).toBeNull();
  });
});

describe('계좌를 보이기 전 로그인 확인(#783)', () => {
  const check = async (r: Awaited<ReturnType<typeof openCheckout>>) => {
    let alive: boolean | undefined;
    await act(async () => {
      alive = await r.result.current.submission.checkSession();
    });
    return alive;
  };

  it('로그인이 살아 있으면 통과', async () => {
    const r = await openCheckout(CHECKOUT_TICKET.paidNoOptions, 1);
    expect(await check(r)).toBe(true);
    expect(r.result.current.submission.checkingSession).toBe(false);
  });

  it('풀렸으면 막고, 이동하는 동안 로딩을 유지한다', async () => {
    server.use(http.get('*/api/v2/me', ({ request }) => errors.noToken(request)));
    const r = await openCheckout(CHECKOUT_TICKET.paidNoOptions, 1);
    expect(await check(r)).toBe(false);
    expect(r.result.current.submission.checkingSession).toBe(true);
  });

  it('재발급까지 거절돼 세션 상실이 캐시를 비워도(조회가 취소로 끝난다) 막는다', async () => {
    const assign = vi.spyOn(browserLocation, 'assign').mockImplementation(() => {});
    renderHook(() => useProtectedArea());
    const r = await openCheckout(CHECKOUT_TICKET.paidNoOptions, 1);
    startSession();
    const cleanup = registerAuth(r.queryClient);
    server.use(
      http.get('*/api/v2/me', ({ request }) => errors.noToken(request)),
      ...authHandlers.refreshRejected,
    );
    expect(await check(r)).toBe(false);
    expect(assign).toHaveBeenCalledTimes(1);
    expect(assign.mock.calls[0]![0]).not.toContain('notice=');
    cleanup();
  });

  it.each([
    ['네트워크 오류', () => HttpResponse.error()],
    ['5xx', () => new HttpResponse('<html>', { status: 502 })],
  ])('%s는 로그인이 풀린 것이 아니다 — 통과', async (_, respond) => {
    server.use(http.get('*/api/v2/me', respond));
    const r = await openCheckout(CHECKOUT_TICKET.paidNoOptions, 1);
    expect(await check(r)).toBe(true);
  });

  it('서버가 답하지 않으면 정해진 시간만 기다리고 통과', async () => {
    server.use(http.get('*/api/v2/me', () => new Promise<never>(() => {})));
    const r = await openCheckout(CHECKOUT_TICKET.paidNoOptions, 1);
    const started = performance.now();
    expect(await check(r)).toBe(true);
    expect(performance.now() - started).toBeGreaterThanOrEqual(SESSION_CHECK_WAIT_MS - 50);
  });
});

describe('결과를 모르는 주문 — 전수 리뷰 3-2 · 보안 L1 · L2(2026-12-24)', () => {
  /** O-1에 실린 키 · 본문(기본 처리로 넘긴다) */
  function recordPosts() {
    const posts: { key: string | null; body: unknown }[] = [];
    server.use(
      http.post('*/api/v2/me/orders', async ({ request }) => {
        posts.push({
          key: request.headers.get('Idempotency-Key'),
          body: await request.clone().json(),
        });
        return undefined;
      }),
    );
    return posts;
  }

  it('3-2 · L2: 응답이 끊긴 뒤 답을 바꿔도 다시 보내면 처음 보낸 내용 그대로 — 잠금 표시', async () => {
    resetOrderStore();
    server.use(...orderHandlers.createLosesResponseOnce());
    const posts = recordPosts();
    const r = await openCheckout(CHECKOUT_TICKET.paidWithOptions, 1);
    fill(r.result, { same: answers('YES', '드럼') });
    expect(r.result.current.locked).toBe(false);
    await submitAndWait(r.result);
    expect(r.result.current.locked).toBe(true);

    fill(r.result, { same: answers('NO', '베이스') });
    await submitAndWait(r.result);
    expect(posts).toHaveLength(2);
    expect(posts[1]).toEqual(posts[0]);
  });

  it('3-3: 결과를 모르는 동안 O-0이 매진으로 와도 수량 · 금액이 보낸 그대로고 다시 보낼 수 있다', async () => {
    resetOrderStore();
    server.use(...orderHandlers.createLosesResponseOnce());
    const r = await openCheckout(CHECKOUT_TICKET.paidNoOptions, 2);
    fill(r.result);
    const { amount } = r.result.current;
    await submitAndWait(r.result);

    server.use(...orderHandlers.checkoutWith({ remaining: 0, isSoldOut: true }));
    await act(async () => {
      await r.queryClient.fetchQuery({
        ...checkoutQuery(EVENT_ID, CHECKOUT_TICKET.paidNoOptions),
        staleTime: 0,
      });
      // 구독자에게 알림이 가는 틱까지
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(r.result.current).toMatchObject({ quantity: 2, amount });
    expect(toast).not.toHaveBeenCalled();
    await submitAndWait(r.result);
    expect(created()).not.toBeNull();
  });

  it.each([
    [
      '200인데 응답을 해석하지 못함',
      () => HttpResponse.json({ success: true, status: 200, data: {} }),
    ],
    ['200인데 래퍼가 아님', () => HttpResponse.json({ hello: 1 })],
    ['502 HTML', () => new HttpResponse('<html></html>', { status: 502 })],
    ['429 HTML', () => new HttpResponse('<html></html>', { status: 429 })],
  ] as const)('L1: %s → 결과를 모른다고 알림, 다시 보내면 같은 키', async (_, respond) => {
    const r = await openCheckout(CHECKOUT_TICKET.paidNoOptions, 1);
    fill(r.result);
    let first: string | null = null;
    server.use(
      http.post('*/api/v2/me/orders', ({ request }) => {
        first = request.headers.get('Idempotency-Key');
        return respond();
      }),
    );
    await submitAndWait(r.result);
    expectUncertainToast();
    server.resetHandlers();
    const posts = recordPosts();
    await submitAndWait(r.result);
    expect(posts[0]?.key).toBe(first);
  });

  it.each([408, 429, 403])(
    'L1: 끊긴 뒤 재시도가 %s이어도 키를 버리지 않고 잠긴 채다 — 주문은 하나',
    async (status) => {
      resetOrderStore();
      const before = mockOrderCount();
      server.use(...orderHandlers.createLosesResponseOnce());
      const posts = recordPosts();
      const r = await openCheckout(CHECKOUT_TICKET.paidNoOptions, 1);
      fill(r.result);
      await submitAndWait(r.result);
      server.use(
        http.post('*/api/v2/me/orders', ({ request }) => fail(request, status, 'X_1', ''), {
          once: true,
        }),
      );
      await submitAndWait(r.result);
      expectUncertainToast();
      expect(r.result.current.locked).toBe(true);
      await submitAndWait(r.result);
      expect(posts.at(-1)?.key).toBe(posts[0]?.key);
      expect(mockOrderCount()).toBe(before + 1);
    },
  );

  it('재시도가 주문이 없다고 확실히 답하면(재고 부족) 잠금이 풀리고 다음 제출은 새 키', async () => {
    const r = await openCheckout(CHECKOUT_TICKET.paidNoOptions, 1);
    fill(r.result);
    server.use(...orderHandlers.createFailsOnce('Ticket_Item_400_1'));
    server.use(http.post('*/api/v2/me/orders', () => HttpResponse.error(), { once: true }));
    const posts = recordPosts();
    await submitAndWait(r.result);
    expect(r.result.current.locked).toBe(true);
    await submitAndWait(r.result);
    expectReasonToast('Ticket_Item_400_1');
    expect(r.result.current.locked).toBe(false);
    await submitAndWait(r.result);
    expect(posts).toHaveLength(3);
    expect(posts[1]?.key).toBe(posts[0]?.key);
    expect(posts[2]?.key).not.toBe(posts[0]?.key);
    expect(created()).not.toBeNull();
  });

  it('L3: 서버 총액이 화면 금액과 다르면 알리고 완료로 간다 — 같으면 알리지 않는다', async () => {
    resetOrderStore();
    const r = await openCheckout(CHECKOUT_TICKET.paidNoOptions, 1);
    fill(r.result);
    await submitAndWait(r.result);
    expect(toast).not.toHaveBeenCalled();
    const order = readMockOrder(created()!)!;

    // 토스 송금이어도 금액이 다르면 토스를 저절로 열지 않는다
    const changed = await openCheckout(CHECKOUT_TICKET.paidNoOptions, 1);
    fill(changed.result);
    const totalAmount = order.payment!.totalAmount + 3_000;
    server.use(
      http.post('*/api/v2/me/orders', () =>
        ok({
          ...order,
          paymentChannel: 'TOSS_TRANSFER',
          payment: { ...order.payment!, totalAmount },
        }),
      ),
    );
    await submitAndWait(changed.result);
    expect(takeTossAutoOpen(order.orderUuid)).toBe(false);
    expect(toast).toHaveBeenCalledWith(
      expect.stringContaining(`${totalAmount.toLocaleString('ko-KR')}원`),
      expect.anything(),
    );
    expect(created()).toBe(order.orderUuid);
  });
});

describe('금액이 바뀜(Order_400_31 — 백엔드 #1073)', () => {
  /** 화면이 옛 가격(실제보다 3,000원 싼 값)을 보고 있다 */
  async function openStale() {
    resetOrderStore();
    const { price } = (
      await createTestQueryClient().fetchQuery(
        checkoutQuery(EVENT_ID, CHECKOUT_TICKET.paidWithOptions),
      )
    ).ticket;
    server.use(...orderHandlers.checkoutWith({ price: price - 3_000 }));
    const r = await openCheckout(CHECKOUT_TICKET.paidWithOptions, 2);
    fill(r.result, { same: answers('YES', '드럼') });
    server.resetHandlers();
    return { ...r, real: (price + 10_000) * 2 };
  }

  it.each([
    ['유료(옵션 · 수량 포함)', CHECKOUT_TICKET.paidWithOptions, 2],
    ['무료는 0', CHECKOUT_TICKET.freeFcfs, 1],
  ])('화면 총액을 그대로 보낸다 — %s', async (_, id, quantity) => {
    const r = await openCheckout(id, quantity);
    fill(r.result, id === CHECKOUT_TICKET.paidWithOptions ? { same: answers('YES', 'a') } : {});
    const sent = recordRequests();
    await submitAndWait(r.result);
    const body = (await posted(sent))[0]!.body as { expectedTotalAmount: number };
    expect(body.expectedTotalAmount).toBe(r.result.current.amount);
    if (id === CHECKOUT_TICKET.freeFcfs) expect(body.expectedTotalAmount).toBe(0);
    expect(created()).not.toBeNull();
  });

  it('주문 없이 새 금액을 그리고 안내한다 — 입력은 그대로, 다시 보내지 않고, 다음 제출은 새 금액 · 새 키', async () => {
    const { result, real } = await openStale();
    const before = mockOrderCount();
    const values = structuredClone(result.current.form.getValues());
    const keys: (string | null)[] = [];
    server.use(
      http.post('*/api/v2/me/orders', ({ request }) => {
        keys.push(request.headers.get('Idempotency-Key'));
        return undefined;
      }),
    );
    expect(result.current.amount).toBe(real - 6_000);
    await submitAndWait(result);

    expectReasonToast('Order_400_31');
    // 안내가 나온 때 이미 새 금액이다
    expect(result.current.amount).toBe(real);
    expect(result.current.locked).toBe(false);
    expect(result.current.submission.pending).toBe(false);
    expect(result.current.form.getValues()).toEqual(values);
    expect(mockOrderCount()).toBe(before);
    expect(keys).toHaveLength(1);
    expect(router.replace).not.toHaveBeenCalled();
    expect(errorToast).toHaveBeenCalledTimes(1);

    await submitAndWait(result);
    expect(keys).toHaveLength(2);
    expect(keys[1]).not.toBe(keys[0]);
    expect(readMockOrder(created()!)!.payment?.totalAmount).toBe(real);
  });

  it('새 금액을 못 읽으면 바뀐 금액을 보라고 하지 않는다 — 다시 내면 또 읽는다', async () => {
    const { result, real } = await openStale();
    server.use(
      http.get(
        '*/api/v2/events/:eventId/ticket-items/:ticketItemId/checkout',
        ({ request }) => fail(request, 400, 'X_1', ''),
        { once: true },
      ),
    );
    await submitAndWait(result);
    expect(errorToast).toHaveBeenLastCalledWith(AMOUNT_REREAD_FAILED, 'mutation:Order_400_31');
    expect(result.current.amount).toBe(real - 6_000);

    await submitAndWait(result);
    expectReasonToast('Order_400_31');
    expect(result.current.amount).toBe(real);
  });
});

describe('개별 옵션 뒤 잔여가 바뀜 — 전수 리뷰 3-6 · 3-7(2026-12-24)', () => {
  const reread = (r: Awaited<ReturnType<typeof openCheckout>>, remaining: number) => {
    server.use(...orderHandlers.checkoutWith({ remaining }));
    return act(async () => {
      await r.queryClient.fetchQuery({
        ...checkoutQuery(EVENT_ID, CHECKOUT_TICKET.paidWithOptions),
        staleTime: 0,
      });
    });
  };

  it('3-6: 2매 개별에서 1번만 "예" → 잔여 1이 되면 1번 티켓의 답 · 추가금으로 보낸다', async () => {
    const r = await openCheckout(CHECKOUT_TICKET.paidWithOptions, 2);
    fill(r.result, { same: answers('NO', 'x') });
    act(() => void r.result.current.options.setMode('individual'));
    act(() => r.result.current.form.setValue('options.tickets.0.0.answer', 'YES'));
    await reread(r, 1);
    await waitFor(() => expect(r.result.current.quantity).toBe(1));
    expect(r.result.current.amount).toBe(25_000);
    const sent = recordRequests();
    await submitAndWait(r.result);
    const [post] = await posted(sent);
    expect(post?.body).toMatchObject({
      quantity: 1,
      options: { applyToAll: true, answers: answers('YES', 'x') },
    });
  });

  it('3-7: 주소 3매 · 잔여 2에서 개별 전환 → 잔여 3이 되면 셋째 티켓 칸이 생기고 채우면 제출된다', async () => {
    server.use(...orderHandlers.checkoutWith({ remaining: 2 }));
    const r = await openCheckout(CHECKOUT_TICKET.paidWithOptions, 3);
    fill(r.result, { same: answers('NO', 'x') });
    act(() => void r.result.current.options.setMode('individual'));
    await reread(r, 3);
    await waitFor(() => expect(r.result.current.quantity).toBe(3));
    expect(r.result.current.form.getValues('options.tickets')).toHaveLength(3);
    act(() => r.result.current.form.setValue('options.tickets.2', answers('YES', 'c')));
    const sent = recordRequests();
    await submitAndWait(r.result);
    const [post] = await posted(sent);
    expect((post?.body as { perTicketOptions: unknown[] }).perTicketOptions).toHaveLength(3);
  });
});

describe('mock 세션', () => {
  it('세션 쿼리는 로그인 mock 사용자', async () => {
    server.use(http.get('*/api/v2/me', () => ok(me)));
    expect((await createTestQueryClient().fetchQuery(meQuery()))?.name).toBe('두둥이');
  });
});
