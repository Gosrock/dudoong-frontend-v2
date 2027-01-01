import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { type ReactNode, Suspense } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { saveStoredEvent, storedEvent } from '@/api/__mocks__/event-store';
import {
  GUEST_ORDER,
  markBuyerWithdrawn,
  patchGuestOrder,
  storedGuestOrder,
} from '@/api/__mocks__/guest-store';
import { resetHostMockState } from '@/api/__mocks__/host.handlers';
import { actAsRole } from '@/api/__mocks__/host-store';
import { resetHostingStore } from '@/api/__mocks__/hosting.handlers';
import { GUEST_ERROR_REASONS, hostingGuestHandlers } from '@/api/__mocks__/hosting-guest.handlers';
import { server } from '@/api/__mocks__/server';
import { setTicketSold } from '@/api/__mocks__/ticket-store';
import { UNCERTAIN_ERROR_MESSAGE } from '@/api/error-toast';
import { eventTicketItemsQuery, ticketItemsManageQuery } from '@/api/ticket-item/queries';
import { sentEvents } from '@/test/analytics';
import { errorToast, expectErrorToast } from '@/test/error-toast';
import { installLoggedInFetch } from '@/test/login-fetch';
import { fastForward, holdResponse, loseResponse } from '@/test/lost-response';
import { createTestQueryClient } from '@/test/render';
import { recordRequests } from '@/test/requests';

import {
  DETAIL_MISSING_MESSAGE,
  ORDER_ACTION_BLOCK_MESSAGE,
  REFUSE_CONFIRM,
  REFUSE_ERRORS,
} from './guest-rules';
import { useOrderDetail } from './useOrderDetail';
import { useOrderList } from './useOrderList';
import { useRefundList } from './useRefundList';

vi.mock('@/utils/analytics/gtag', { spy: true });

let restore: () => void;
/** 입장한 티켓이 있으면 승인 후 취소가 막힌다(GUI `1029:7706`, L 변경 p13a-gui-guests) — 취소 흐름 테스트는 입장 전으로 바꿔 둔다 */
/** 입장 · 선물한 티켓을 없앤다(승인 후 취소가 되도록 — 화면과 서버 모두 막는다, #929 B35) */
function notEntered(orderUuid: string) {
  const o = storedGuestOrder(orderUuid)!;
  patchGuestOrder(orderUuid, {
    issuedTickets: o.issuedTickets.map((t) => ({
      ...t,
      entrance: 'BEFORE',
      enteredAt: null,
      giftState: 'NONE',
      owner: o.buyer,
    })),
  });
}

beforeEach(() => {
  resetHostMockState();
  resetHostingStore();
  restore = installLoggedInFetch();
});
afterEach(() => {
  vi.restoreAllMocks();
  restore();
  resetHostMockState();
  resetHostingStore();
});

const EVENT = '101';

/** 주문 탭 + 상세 + 환불 탭을 한 화면처럼 같이 띄운다(같은 QueryClient) */
function setup(orderUuid: string | null) {
  const queryClient = createTestQueryClient();
  const onMissing = vi.fn();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <Suspense fallback="불러오는 중">{children}</Suspense>
    </QueryClientProvider>
  );
  const hook = renderHook(
    ({ uuid }) => ({
      list: useOrderList(EVENT),
      detail: useOrderDetail(EVENT, uuid, { onMissing }),
      refunds: useRefundList(EVENT),
    }),
    { wrapper, initialProps: { uuid: orderUuid } },
  );
  return { ...hook, queryClient, onMissing };
}
type Result = ReturnType<typeof setup>['result'];
const loaded = (result: Result) =>
  waitFor(() => {
    expect(result.current?.detail.detail).not.toBeNull();
    expect(result.current.list.status).toBe('success');
  });
const actionKeys = (result: Result) =>
  result.current.detail.actions.map((a) => `${a.key}:${a.enabled ? 'on' : 'off'}`);
const startEvent = () =>
  saveStoredEvent({ ...storedEvent(Number(EVENT))!, displayStatus: 'ONGOING' });

/** 서버 문구 그대로 토스트 */
const expectReasonToast = (code: keyof typeof GUEST_ERROR_REASONS) =>
  expectErrorToast(code, GUEST_ERROR_REASONS[code][1]);

describe('주문 상세(GR-2) · 승인(PR-3)', () => {
  it('승인 → 상세가 APPROVED + 발급 티켓, 상태 탭 counts가 갱신된다(승인 대기 2 → 1)', async () => {
    const { result } = setup(GUEST_ORDER.pendingTransfer);
    await loaded(result);
    expect(actionKeys(result)).toEqual(['approve:on', 'refuse:on']);
    expect(result.current.list.statusTabs.map((t) => [t.key, t.count])).toEqual([
      ['ALL', 10],
      ['PENDING_APPROVE', 2],
      ['APPROVED', 2],
      ['REFUSED', 3],
      ['CANCELED', 2],
    ]);
    const sent = recordRequests();
    let ok = false;
    await act(async () => {
      ok = await result.current.detail.approve();
    });
    expect(ok).toBe(true);
    expect((await sent.lines())[0]).toBe(
      `POST /api/v2/events/101/orders/${GUEST_ORDER.pendingTransfer}/approve`,
    );
    expect(result.current.detail.detail?.order.status).toBe('APPROVED');
    expect(result.current.detail.detail?.issuedTickets).toHaveLength(2);
    await waitFor(() =>
      expect(result.current.list.statusTabs.find((t) => t.key === 'PENDING_APPROVE')?.count).toBe(
        1,
      ),
    );
    expect(result.current.list.statusTabs.find((t) => t.key === 'APPROVED')?.count).toBe(3);
    expect(actionKeys(result)).toEqual(['cancel:on']);
  });

  it('[승인]을 두 번 빨리 눌러도(다시 그리기 전) PR-3은 한 번만(직접 써 보기 2026-12-19)', async () => {
    const { result } = setup(GUEST_ORDER.pendingTransfer);
    await loaded(result);
    const sent = recordRequests();
    const approve = result.current.detail.approve;
    let oks: boolean[] = [];
    await act(async () => {
      oks = await Promise.all([approve(), approve()]);
    });
    expect((await sent.lines()).filter((l) => l.startsWith('POST'))).toHaveLength(1);
    expect(oks).toEqual([true, false]);
    expect(sentEvents()).toEqual([
      ['approve_order', { event_id: EVENT, count: 1, method: 'detail' }],
    ]);
  });

  it.each([
    ['재고 부족', () => setTicketSold(501, 99), GUEST_ORDER.pendingTransfer, 'Ticket_Item_400_1'],
    [
      '탈퇴한 주문자',
      () => markBuyerWithdrawn(GUEST_ORDER.pendingToss),
      GUEST_ORDER.pendingToss,
      'Order_400_14',
    ],
  ] as const)(
    '승인 실패(%s) → 토스트, 주문은 승인 대기로 남고 거절할 수 있다',
    async (_, arrange, uuid, code) => {
      arrange();
      const { result } = setup(uuid);
      await loaded(result);
      let ok = true;
      await act(async () => {
        ok = await result.current.detail.approve();
      });
      expect(ok).toBe(false);
      expectReasonToast(code);
      expect(result.current.detail.detail?.order.status).toBe('PENDING_APPROVE');
      expect(storedGuestOrder(uuid)!.status).toBe('PENDING_APPROVE');
      expect(actionKeys(result)).toEqual(['approve:on', 'refuse:on']);
    },
  );

  it('취소된 공연은 승인만 막는다 — 누르면 요청하지 않고, 거절은 된다(#804)', async () => {
    saveStoredEvent({ ...storedEvent(Number(EVENT))!, canceledAt: '2026.10.20 10:00' });
    const { result } = setup(GUEST_ORDER.pendingTransfer);
    await loaded(result);
    expect(actionKeys(result)).toEqual(['approve:off', 'refuse:on']);
    expect(result.current.detail.blockedMessage).toBe(ORDER_ACTION_BLOCK_MESSAGE.canceled);
    const sent = recordRequests();
    await act(async () => {
      await result.current.detail.approve();
    });
    expect((await sent.lines()).filter((l) => l.startsWith('POST'))).toEqual([]);
  });

  it('화면을 연 뒤 공연이 취소됨 — 승인 Event_400_30 → GE-3 다시 읽기 → [승인]만 비활성(#804)', async () => {
    const { result } = setup(GUEST_ORDER.pendingTransfer);
    await loaded(result);
    saveStoredEvent({ ...storedEvent(Number(EVENT))!, canceledAt: '2026.10.20 10:00' });
    await act(async () => {
      await result.current.detail.approve();
    });
    expectReasonToast('Event_400_30');
    await waitFor(() => expect(actionKeys(result)).toEqual(['approve:off', 'refuse:on']));
  });

  it.each([
    ['v2 주문은 막는다', 'BANK_TRANSFER', 'completeRefund:off'],
    ['v1 주문(paymentChannel null)은 누를 수 있다', null, 'completeRefund:on'],
  ] as const)('환불 계좌가 없을 때 [환불 완료] — %s(#802)', async (_, paymentChannel, expected) => {
    patchGuestOrder(GUEST_ORDER.refusedNoAccount, { paymentChannel });
    const { result } = setup(GUEST_ORDER.refusedNoAccount);
    await loaded(result);
    expect(actionKeys(result)).toEqual([expected]);
    let ok: unknown;
    await act(async () => {
      ok = await result.current.detail.completeRefund();
    });
    expect(ok).toBe(paymentChannel === null);
    expect(storedGuestOrder(GUEST_ORDER.refusedNoAccount)!.refundStatus).toBe(
      paymentChannel === null ? 'COMPLETED' : 'REQUESTED',
    );
  });

  it('공연 시작 후에는 승인·거절 비활성 + 안내 — 누르면 요청하지 않는다', async () => {
    startEvent();
    const { result } = setup(GUEST_ORDER.pendingTransfer);
    await loaded(result);
    expect(actionKeys(result)).toEqual(['approve:off', 'refuse:off']);
    expect(result.current.detail.blockedMessage).toBe(ORDER_ACTION_BLOCK_MESSAGE.started);
    const sent = recordRequests();
    await act(async () => {
      await result.current.detail.approve();
    });
    expect(await sent.lines()).toEqual([]);
  });

  it('화면을 연 뒤 공연이 시작됨 — 승인 Event_400_6 → GR-2·GE-3 다시 읽기 → 버튼 비활성', async () => {
    const { result } = setup(GUEST_ORDER.pendingTransfer);
    await loaded(result);
    startEvent();
    const sent = recordRequests();
    await act(async () => {
      await result.current.detail.approve();
    });
    expectReasonToast('Event_400_6');
    await waitFor(() => expect(actionKeys(result)).toEqual(['approve:off', 'refuse:off']));
    const lines = await sent.lines();
    expect(lines).toContain(`GET /api/v2/events/101/orders/${GUEST_ORDER.pendingTransfer}`);
    expect(lines).toContain('GET /api/v2/events/101/manage');
  });

  it('운영자가 먼저 승인함(#828) — Order_400_3 → 다시 읽어 승인 완료로', async () => {
    const { result } = setup(GUEST_ORDER.pendingToss);
    await loaded(result);
    patchGuestOrder(GUEST_ORDER.pendingToss, {
      status: 'APPROVED',
      approvedAt: '2026.10.20 10:00',
    });
    await act(async () => {
      await result.current.detail.approve();
    });
    expectReasonToast('Order_400_3');
    await waitFor(() => expect(result.current.detail.detail?.order.status).toBe('APPROVED'));
  });
});

describe('거절(PR-4) · 승인 후 취소(PR-5) · 환불 완료(PF-2)', () => {
  it('거절: 사유를 고르지 않으면 요청하지 않고 칸 오류, 기타는 문구 필수 → 보낸 본문', async () => {
    const { result, queryClient } = setup(GUEST_ORDER.pendingTransfer);
    await loaded(result);
    const sent = recordRequests();
    const spy = vi.spyOn(queryClient, 'invalidateQueries');
    await act(async () => {
      await result.current.detail.refuse();
    });
    expect(result.current.detail.refuseForm.errors.reasonType).toBe(REFUSE_ERRORS.reasonType);
    act(() => result.current.detail.refuseForm.setReasonType('ETC'));
    await act(async () => {
      await result.current.detail.refuse();
    });
    expect(result.current.detail.refuseForm.errors.reasonText).toBe(REFUSE_ERRORS.reasonText);
    expect(await sent.list()).toEqual([]);
    act(() => result.current.detail.refuseForm.setReasonText(' 중복 주문 '));
    let ok = false;
    await act(async () => {
      ok = await result.current.detail.refuse();
    });
    expect(ok).toBe(true);
    expect((await sent.list()).find((r) => r.method === 'POST')?.body).toEqual({
      reasonType: 'ETC',
      reasonText: '중복 주문',
    });
    expect(result.current.detail.detail?.order).toMatchObject({
      status: 'REFUSED',
      refundStatus: 'REQUESTED',
    });
    // 거절도 승인 대기 수량이 빠져 잔여가 바뀐다 — T-1·GP-5 무효화(계약 대조 2026-10-31)
    expect(spy).toHaveBeenCalledWith({
      queryKey: ticketItemsManageQuery(EVENT).queryKey,
      exact: true,
    });
    expect(spy).toHaveBeenCalledWith({
      queryKey: eventTicketItemsQuery(EVENT).queryKey,
      exact: true,
    });
  });

  it('두둥 주문이면 거절 확인에 직접 환불 안내(legal-copy C-3), 무료 주문은 없다', async () => {
    const { result, rerender } = setup(GUEST_ORDER.pendingTransfer);
    await loaded(result);
    expect(result.current.detail.refuseConfirm.dudoongNotice).toBe(REFUSE_CONFIRM.dudoongNotice);
    rerender({ uuid: GUEST_ORDER.approvedFree });
    await waitFor(() => expect(result.current.detail.detail?.order.paymentChannel).toBe('FREE'));
    expect(result.current.detail.cancelConfirm.dudoongNotice).toBeNull();
  });

  it('시작 후 거절·취소에 Order_400_9가 오면 GR-2 다시 읽기(경합)', async () => {
    notEntered(GUEST_ORDER.approved);
    const { result } = setup(GUEST_ORDER.approved);
    await loaded(result);
    startEvent();
    const sent = recordRequests();
    await act(async () => {
      await result.current.detail.cancel();
    });
    expectReasonToast('Order_400_9');
    await waitFor(() => expect(actionKeys(result)).toEqual(['cancel:off']));
    expect(await sent.lines()).toContain(`GET /api/v2/events/101/orders/${GUEST_ORDER.approved}`);
  });

  it('승인 후 취소(사유 선택) → 발급 티켓 취소, 유료면 환불 탭에 REQUESTED로 나타난다', async () => {
    notEntered(GUEST_ORDER.approved);
    const { result } = setup(GUEST_ORDER.approved);
    await loaded(result);
    await waitFor(() => expect(result.current.refunds.status).toBe('success'));
    expect(result.current.refunds.rows.map((r) => r.refund.orderUuid)).not.toContain(
      GUEST_ORDER.approved,
    );
    act(() => result.current.detail.cancelForm.setReasonText(' 공연 일정 변경 '));
    const sent = recordRequests();
    await act(async () => {
      await result.current.detail.cancel();
    });
    expect((await sent.list()).find((r) => r.method === 'POST')?.body).toEqual({
      reason: '공연 일정 변경',
    });
    expect(result.current.detail.detail?.issuedTickets.map((t) => t.entrance)).toEqual([
      'CANCELED',
      'CANCELED',
    ]);
    await waitFor(() =>
      expect(
        result.current.refunds.rows.find((r) => r.refund.orderUuid === GUEST_ORDER.approved)?.refund
          .refundStatus,
      ).toBe('REQUESTED'),
    );
  });

  it('취소 사유를 비우면 본문 없이, 100자를 넘으면 요청하지 않는다', async () => {
    const { result } = setup(GUEST_ORDER.approvedFree);
    await loaded(result);
    act(() => result.current.detail.cancelForm.setReasonText('a'.repeat(101)));
    expect(result.current.detail.cancelForm.error).not.toBeNull();
    const sent = recordRequests();
    await act(async () => {
      await result.current.detail.cancel();
    });
    expect(await sent.list()).toEqual([]);
    act(() => result.current.detail.cancelForm.setReasonText('  '));
    await act(async () => {
      await result.current.detail.cancel();
    });
    expect((await sent.list())[0]).toMatchObject({ method: 'POST', body: undefined });
  });

  it('환불 완료 — REQUESTED일 때만 버튼, 누르면 COMPLETED', async () => {
    const { result } = setup(GUEST_ORDER.hostCanceled);
    await loaded(result);
    expect(actionKeys(result)).toEqual(['completeRefund:on']);
    let r: boolean | 'reread' = false;
    await act(async () => {
      r = await result.current.detail.completeRefund();
    });
    expect(r).toBe(true);
    expect(result.current.detail.detail?.order.refundStatus).toBe('COMPLETED');
    expect(actionKeys(result)).toEqual([]);
  });

  it("환불 완료가 Order_400_17(그새 환불 요청이 아님)이면 'reread' — 확인 창을 닫고 안내 + 상세 다시 읽기(patterns §6)", async () => {
    const { result } = setup(GUEST_ORDER.hostCanceled);
    await loaded(result);
    expect(actionKeys(result)).toEqual(['completeRefund:on']);
    patchGuestOrder(GUEST_ORDER.hostCanceled, { refundStatus: 'NONE' });
    let r: boolean | 'reread' = false;
    await act(async () => {
      r = await result.current.detail.completeRefund();
    });
    expect(r).toBe('reread');
    expectReasonToast('Order_400_17');
    await waitFor(() => expect(result.current.detail.detail?.order.refundStatus).toBe('NONE'));
  });
});

describe('404 · 권한', () => {
  it('없는·다른 공연 주문(?order=)은 공용 404가 아니라 닫고 목록을 다시 읽는다', async () => {
    const { result, onMissing } = setup('no-such-order');
    await waitFor(() => expect(onMissing).toHaveBeenCalledTimes(1));
    expect(result.current.detail.missingNotice).toBe(DETAIL_MISSING_MESSAGE);
    expect(result.current.detail.status).toBe('missing');
  });

  it('일반 멤버: 처리 버튼 없음, 가린 연락처 그대로, 환불 계좌 없음', async () => {
    actAsRole(11, 'GUEST');
    const { result } = setup(GUEST_ORDER.userRefunded);
    await loaded(result);
    expect(result.current.detail.actions).toEqual([]);
    expect(result.current.detail.canSeeRefundAccount).toBe(false);
    expect(result.current.detail.detail?.refundAccount).toBeNull();
    expect(result.current.detail.detail?.order.buyerPhone).toBe('010-****-3456');
  });

  it('매니저는 환불 계좌(updatedAt 포함)를 본다', async () => {
    const { result } = setup(GUEST_ORDER.userRefunded);
    await loaded(result);
    expect(result.current.detail.canSeeRefundAccount).toBe(true);
    expect(result.current.detail.detail?.refundAccount).toMatchObject({
      accountNumber: '110-987-654321',
      updatedAt: '2026.10.21 09:30',
    });
  });

  it('처리(승인)가 404 Order_404_1이면 조회 404와 같이 닫고 목록 다시 읽기', async () => {
    const { result, onMissing } = setup(GUEST_ORDER.pendingTransfer);
    await loaded(result);
    server.use(...hostingGuestHandlers.approveFails('Order_404_1'));
    await act(async () => {
      await result.current.detail.approve();
    });
    expect(onMissing).toHaveBeenCalledTimes(1);
    expectReasonToast('Order_404_1');
    expect(result.current.detail.missingNotice).toBeNull();
  });
});

describe('끊긴 변경 — 다시 보내지 않고 GR-2로 확인한다(patterns §4-5)', () => {
  const PATH = '*/api/v2/events/:eventId/orders/:orderUuid';
  const posts = async (sent: ReturnType<typeof recordRequests>) =>
    (await sent.list()).filter((r) => r.method === 'POST');

  it('승인됨 → 성공(true) + 상세 APPROVED, PR-3은 한 번', async () => {
    const { result } = setup(GUEST_ORDER.pendingTransfer);
    await loaded(result);
    loseResponse('post', `${PATH}/approve`, { applied: true });
    const sent = recordRequests();
    expect(await act(() => result.current.detail.approve())).toBe(true);
    expect(result.current.detail.detail?.order.status).toBe('APPROVED');
    expect(await posts(sent)).toHaveLength(1);
  });

  it('승인되지 않음 → 실패(false) + 확인하지 못했다는 안내, 버튼은 풀린다', async () => {
    const { result } = setup(GUEST_ORDER.pendingTransfer);
    await loaded(result);
    loseResponse('post', `${PATH}/approve`, { applied: false });
    const sent = recordRequests();
    expect(await act(() => fastForward(() => result.current.detail.approve()))).toBe(false);
    expect(errorToast).toHaveBeenLastCalledWith(UNCERTAIN_ERROR_MESSAGE, 'mutation:NETWORK');
    expect(result.current.detail.pending).toBeNull();
    expect(await posts(sent)).toHaveLength(1);
    expect(sentEvents()).toEqual([]);
  });

  it('거절됨 → 성공', async () => {
    const { result } = setup(GUEST_ORDER.pendingTransfer);
    await loaded(result);
    act(() => result.current.detail.refuseForm.setReasonType('SOLD_OUT'));
    loseResponse('post', `${PATH}/refuse`, { applied: true });
    expect(await act(() => result.current.detail.refuse())).toBe(true);
    expect(result.current.detail.detail?.order.status).toBe('REFUSED');
    expect(sentEvents()).toEqual([
      ['refuse_order', { event_id: EVENT, count: 1, method: 'detail' }],
    ]);
  });

  it('승인을 보냈는데 그 사이 거절된 주문은 승인으로 보지 않는다', async () => {
    const { result } = setup(GUEST_ORDER.pendingTransfer);
    await loaded(result);
    loseResponse('post', `${PATH}/approve`, { applied: false });
    patchGuestOrder(GUEST_ORDER.pendingTransfer, { status: 'REFUSED' });
    expect(await act(() => fastForward(() => result.current.detail.approve()))).toBe(false);
  });

  it('승인 후 취소됨 → 성공', async () => {
    const uuid = GUEST_ORDER.approved;
    notEntered(uuid);
    const { result } = setup(uuid);
    await loaded(result);
    loseResponse('post', `${PATH}/cancel`, { applied: true });
    expect(await act(() => result.current.detail.cancel())).toBe(true);
    expect(result.current.detail.detail?.order.status).toBe('CANCELED');
    expect(sentEvents()).toEqual([
      ['host_cancel_order', { event_id: EVENT, currency: 'KRW', value: 30000 }],
    ]);
  });

  it('환불 완료됨 → 상세 · 환불 탭 모두 성공', async () => {
    const { result } = setup(GUEST_ORDER.userRefunded);
    await loaded(result);
    loseResponse('post', '*/api/v2/events/:eventId/refunds/:orderUuid/complete', { applied: true });
    expect(await act(() => result.current.detail.completeRefund())).toBe(true);
    expect(result.current.detail.detail?.order.refundStatus).toBe('COMPLETED');
    expect(sentEvents()).toEqual([['refund', { event_id: EVENT, currency: 'KRW', value: 15000 }]]);
  });
});

describe('닫은 주문의 늦은 실패(전수 리뷰 6-6)', () => {
  const A = GUEST_ORDER.pendingTransfer;
  const B = GUEST_ORDER.pendingToss;

  async function approveThenMove(code: 'Ticket_Item_400_1' | 'Order_404_1', next: string | null) {
    const hook = setup(A);
    await loaded(hook.result);
    server.use(...hostingGuestHandlers.approveFails(code));
    const gate = holdResponse('post', '*/orders/:orderUuid/approve');
    let approving: Promise<unknown> = Promise.resolve();
    act(() => void (approving = hook.result.current.detail.approve()));
    await gate.arrived;
    hook.rerender({ uuid: next });
    if (next) {
      await waitFor(() => expect(hook.result.current.detail.detail?.order.orderUuid).toBe(next));
    }
    hook.onMissing.mockClear();
    gate.release();
    await act(() => approving);
    return hook;
  }

  it('A 승인 → 응답 전에 B를 엶 → A 실패: B는 그대로고 토스트로 알린다', async () => {
    const { result, onMissing } = await approveThenMove('Ticket_Item_400_1', B);
    expect(onMissing).not.toHaveBeenCalled();
    expect(result.current.detail.detail?.order.orderUuid).toBe(B);
    expectReasonToast('Ticket_Item_400_1');
  });

  it('A를 닫기만 했어도 토스트로 알린다', async () => {
    await approveThenMove('Ticket_Item_400_1', null);
    expectReasonToast('Ticket_Item_400_1');
  });

  it('A가 없는 주문이어도 열려 있는 B를 닫지 않는다', async () => {
    const { onMissing } = await approveThenMove('Order_404_1', B);
    expect(onMissing).not.toHaveBeenCalled();
    expectReasonToast('Order_404_1');
  });
});

it('닫은 주문의 거절이 "공연 시작"(Order_400_9)으로 실패해도 공연 정보를 다시 읽는다(#600 리뷰)', async () => {
  const hook = setup(GUEST_ORDER.pendingTransfer);
  await loaded(hook.result);
  server.use(...hostingGuestHandlers.refuseFails('Order_400_9'));
  const gate = holdResponse('post', '*/orders/:orderUuid/refuse');
  act(() => {
    hook.result.current.detail.refuseForm.setReasonType('ETC');
    hook.result.current.detail.refuseForm.setReasonText('사유');
  });
  let refusing: Promise<unknown> = Promise.resolve();
  act(() => void (refusing = hook.result.current.detail.refuse()));
  await gate.arrived;
  hook.rerender({ uuid: null });
  const sent = recordRequests();
  gate.release();
  await act(() => refusing);
  await waitFor(async () =>
    expect((await sent.list()).map((r) => r.path)).toContain('/api/v2/events/101/manage'),
  );
});
