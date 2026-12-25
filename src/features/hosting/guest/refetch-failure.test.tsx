import type { QueryClient } from '@tanstack/react-query';
import { act, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { setStoredStatus } from '@/api/__mocks__/event-store';
import { addPendingOrders, GUEST_ORDER } from '@/api/__mocks__/guest-store';
import { resetHostMockState } from '@/api/__mocks__/host.handlers';
import { resetHostingStore } from '@/api/__mocks__/hosting.handlers';
import { server } from '@/api/__mocks__/server';
import { eventManageQuery } from '@/api/event/queries';
import { installLoggedInFetch } from '@/test/login-fetch';
import { holdResponse } from '@/test/lost-response';
import { failGets, refetchFails, renderQueryHook } from '@/test/refetch-failure';
import { renderWithProviders } from '@/test/render';
import { recordRequests } from '@/test/requests';

import { IssuedTicketsTab } from './IssuedTicketsTab';
import { useBulkOrderActions } from './model/useBulkOrderActions';
import { useIssuedTicketList } from './model/useIssuedTicketList';
import { useOrderDetail } from './model/useOrderDetail';
import { OrdersTab } from './OrdersTab';
import { RefundsTab } from './RefundsTab';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), bfcacheId: '0' }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => '/',
}));

let restore: () => void;
const reset = () => {
  resetHostMockState();
  resetHostingStore();
};
beforeEach(() => {
  reset();
  restore = installLoggedInFetch();
});
afterEach(() => {
  restore();
  reset();
});

const idle = (queryClient: QueryClient) =>
  waitFor(() => expect(queryClient.isFetching()).toBe(0), { timeout: 5000 });

describe('6-4 예매자 관리 표 — 보이는 채로 다시 읽기가 실패해도 행이 남는다', () => {
  const noop = () => {};
  it.each([
    [
      '주문',
      <OrdersTab
        key="o"
        eventId="101"
        onOpen={noop}
        mask={{ masked: false, onMasked: () => {} }}
      />,
      'order-row',
      'orders',
    ],
    [
      '발급 티켓',
      <IssuedTicketsTab key="t" eventId="101" mask={{ masked: false, onMasked: () => {} }} />,
      'ticket-row',
      'issued-tickets',
    ],
    [
      '환불',
      <RefundsTab
        key="r"
        eventId="101"
        onOpen={noop}
        mask={{ masked: false, onMasked: () => {} }}
      />,
      'refund-row',
      'refunds',
    ],
  ])('%s', async (_, view, row, path) => {
    const { queryClient } = renderWithProviders(view);
    const before = (await screen.findAllByTestId(row)).length;
    await idle(queryClient);
    await refetchFails(queryClient, `*/api/v2/events/101/${path}`);
    expect(screen.getAllByTestId(row)).toHaveLength(before);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('조건을 바꾼 첫 조회가 실패하면 앞 조건의 행 대신 오류 + [다시 시도]', async () => {
    const { user } = renderWithProviders(
      <OrdersTab eventId="101" onOpen={noop} mask={{ masked: false, onMasked: () => {} }} />,
    );
    await screen.findAllByTestId('order-row');
    failGets('*/api/v2/events/101/orders');
    await user.click(screen.getByTestId('status-REFUSED'));
    expect(await screen.findByRole('alert')).toHaveTextContent('주문을 불러오지 못했어요.');
    expect(screen.queryAllByTestId('order-row')).toHaveLength(0);
  });
});

it('6-5 발급 티켓 상세가 실패하면 안내와 [다시 시도]가 나오고, 누르면 열린다', async () => {
  const { user } = renderWithProviders(
    <IssuedTicketsTab eventId="101" mask={{ masked: false, onMasked: () => {} }} />,
  );
  const [row] = await screen.findAllByTestId('ticket-row');
  failGets('*/api/v2/events/101/issued-tickets/:uuid');
  await user.click(row!);
  const dialog = await screen.findByRole('dialog');
  const alert = await within(dialog).findByRole('alert');
  server.resetHandlers();
  await user.click(within(alert).getByRole('button', { name: '다시 시도' }));
  expect(await within(dialog).findByText('티켓 정보')).toBeInTheDocument();
  expect(within(dialog).queryByRole('alert')).toBeNull();
});

it('6-7 수동 입장이 "이미 입장"으로 끝나도 표가 최신 상태로 바뀐다', async () => {
  const { result } = renderQueryHook(() => useIssuedTicketList('101'));
  await waitFor(() => expect(result.current?.status).toBe('success'));
  const uuid = result.current.rows.find((t) => t.entrance === 'BEFORE')!.ticketUuid!;
  // 다른 기기가 먼저 입장시킨다
  await fetch('http://localhost:3000/api/v2/events/101/check-ins', {
    method: 'POST',
    credentials: 'include',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ticketUuid: uuid }),
  });
  expect(result.current.rows.find((t) => t.ticketUuid === uuid)!.entrance).toBe('BEFORE');
  await act(async () => {
    expect(await result.current.checkIn.run(uuid)).toMatchObject({ result: 'ALREADY_ENTERED' });
  });
  await waitFor(() =>
    expect(result.current.rows.find((t) => t.ticketUuid === uuid)!.entrance).toBe('DONE'),
  );
});

it('입장 처리 중 상세를 닫고 다른 티켓을 열어도 그 상세는 자기 상태 그대로다(#600 남은 것)', async () => {
  const { user } = renderWithProviders(
    <IssuedTicketsTab eventId="101" mask={{ masked: false, onMasked: () => {} }} />,
  );
  const rows = await screen.findAllByTestId('ticket-row');
  const waiting = rows.filter((r) => within(r).queryByRole('button', { name: '입장 처리' }));
  expect(waiting.length).toBeGreaterThan(1);
  const [first, second] = waiting;
  const held = holdResponse('post', '*/api/v2/events/101/check-ins');
  await user.click(first!);
  const openedFirst = await screen.findByRole('dialog');
  await user.click(await within(openedFirst).findByRole('button', { name: '입장 처리' }));
  await held.arrived;
  await user.keyboard('{Escape}');
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  await user.click(second!);
  const dialog = await screen.findByRole('dialog');
  await within(dialog).findByText('티켓 정보');
  held.release();
  await waitFor(() => expect(within(first!).getByTestId('ticket-entrance')).toBeInTheDocument());
  expect(within(dialog).getByTestId('ticket-detail-entrance')).toHaveTextContent('입장 전');
  await waitFor(() =>
    expect(within(dialog).getByRole('button', { name: '입장 처리' })).toBeEnabled(),
  );
});

it('6-9 행 하나를 승인해도 골라 둔 다른 주문은 그대로다', async () => {
  addPendingOrders(101, 4);
  const { user } = renderWithProviders(
    <OrdersTab eventId="101" onOpen={() => {}} mask={{ masked: false, onMasked: () => {} }} />,
  );
  await screen.findAllByTestId('order-row');
  const boxes = () => screen.getAllByRole<HTMLInputElement>('checkbox', { name: /주문 선택$/ });
  const total = boxes().length;
  await user.click(boxes()[0]!);
  await user.click(boxes()[1]!);
  await user.click(screen.getAllByRole('button', { name: '승인' })[2]!);
  await waitFor(() => expect(boxes()).toHaveLength(total - 1));
  expect(boxes().filter((b) => b.getAttribute('aria-checked') === 'true')).toHaveLength(2);
});

it('6-10 공연 상태 때문에 승인이 실패하면 공연을 다시 읽는다', async () => {
  const { result, queryClient } = renderQueryHook(() => useBulkOrderActions('101'));
  await waitFor(() => expect(result.current).not.toBeNull());
  await idle(queryClient);
  setStoredStatus(101, 'CALCULATING');
  const sent = recordRequests();
  const out = await act(() => result.current.approveMany([GUEST_ORDER.pendingTransfer]));
  expect(out?.failed[0]?.code).toBe('Event_400_5');
  await waitFor(async () => expect(await sent.lines()).toContain('GET /api/v2/events/101/manage'));
  await waitFor(() =>
    expect(queryClient.getQueryData(eventManageQuery('101').queryKey)?.status).toBe('CALCULATING'),
  );
});

it('같은 꼴 — 주문 상세: 다시 읽기가 실패해도 상세만 남고 오류 줄은 없다', async () => {
  const { result, queryClient } = renderQueryHook(() =>
    useOrderDetail('101', GUEST_ORDER.pendingTransfer, { onMissing: () => {} }),
  );
  await waitFor(() => expect(result.current?.status).toBe('success'));
  await refetchFails(queryClient, `*/api/v2/events/101/orders/${GUEST_ORDER.pendingTransfer}`);
  expect(result.current.status).toBe('success');
  expect(result.current.detail).not.toBeNull();
});
