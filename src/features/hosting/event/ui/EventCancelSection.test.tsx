import { useQuery } from '@tanstack/react-query';
import { act, screen, waitFor, within } from '@testing-library/react';
import { delay, http } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { dashboardOf } from '@/api/__mocks__/guest-store';
import { resetHostMockState } from '@/api/__mocks__/host.handlers';
import { resetHostingStore } from '@/api/__mocks__/hosting.handlers';
import { hostingEventSets } from '@/api/__mocks__/hosting-event.handlers';
import { fail, ok } from '@/api/__mocks__/respond';
import { server } from '@/api/__mocks__/server';
import { eventDashboardQuery } from '@/api/dashboard/queries';
import { installLoggedInFetch } from '@/test/login-fetch';
import { holdResponse } from '@/test/lost-response';
import { renderWithProviders } from '@/test/render';
import { recordRequests } from '@/test/requests';

import { CANCEL_EVENT_ERROR_MESSAGE } from '../model/event-cancel';
import { useEventCancel } from '../model/useEventCancel';
import { EventCancelSection } from './EventCancelSection';

let restore: () => void;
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

function Section() {
  return <EventCancelSection eventId="101" cancel={useEventCancel('101')} dashboard={null} />;
}

/** 사유를 넣고 [취소하기]를 누른다 — 응답은 `gate.release()`까지 오지 않는다 */
async function submitHeld() {
  server.use(...hostingEventSets.cancelFails(101, 'Event_400_29'));
  const gate = holdResponse('post', '*/api/v2/events/:eventId/cancel');
  const { user } = renderWithProviders(<Section />);
  await user.click(await screen.findByRole('button', { name: '공연 취소하기' }));
  const dialog = await screen.findByRole('dialog', { name: '공연을 취소할까요?' });
  await user.type(within(dialog).getByRole('textbox'), '공연장 사정');
  await user.click(within(dialog).getByRole('checkbox'));
  await user.click(within(dialog).getByRole('button', { name: '취소하기' }));
  await gate.arrived;
  return { user, dialog, gate };
}

describe('확인 창의 주문 수(Q247)', () => {
  /** 공연 101 — 승인 완료 2건(유료 1 · 무료 초대권 1)이라 통계만으로는 모른다 */
  function WithStats() {
    const { data } = useQuery(eventDashboardQuery('101'));
    return (
      <EventCancelSection eventId="101" cancel={useEventCancel('101')} dashboard={data ?? null} />
    );
  }
  const openDialog = async () => {
    const { user, queryClient } = renderWithProviders(<WithStats />);
    await waitFor(() =>
      expect(queryClient.getQueryData(eventDashboardQuery('101').queryKey)).toBeDefined(),
    );
    const sent = recordRequests();
    await user.click(await screen.findByRole('button', { name: '공연 취소하기' }));
    return {
      dialog: await screen.findByRole('dialog', { name: '공연을 취소할까요?' }),
      sent,
      user,
    };
  };
  const unknown = /남은 주문 \d+건이 모두 거절·취소되고, 결제한 주문은 환불 요청이 생겨요\./;

  it('무료 · 유료가 섞이면 창을 열 때 승인 완료 주문을 읽어 유료만 센다 — 읽는 동안은 수 없이', async () => {
    const gate = holdResponse('get', '*/api/v2/events/:eventId/orders');
    const { dialog, sent } = await openDialog();
    expect(dialog).toHaveTextContent(unknown);
    await gate.arrived;
    gate.release();
    await waitFor(() => expect(dialog).toHaveTextContent('결제한 주문 1건은 환불 요청이 생겨요.'));
    expect((await sent.list()).filter((r) => r.path.endsWith('/orders'))).toHaveLength(1);
  });

  it.each([
    ['읽는 동안', false],
    ['읽지 못하면', true],
  ])('창을 다시 열면 %s 지난번 수를 보이지 않는다', async (_, failed) => {
    const { dialog, user } = await openDialog();
    await waitFor(() => expect(dialog).toHaveTextContent('결제한 주문 1건은'));
    await user.click(within(dialog).getByRole('button', { name: '돌아가기' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    let asked = 0;
    server.use(
      http.get('*/api/v2/events/:eventId/orders', async ({ request }) => {
        asked += 1;
        if (!failed) await delay('infinite');
        return fail(request, 400, 'X_1', '');
      }),
    );
    await user.click(screen.getByRole('button', { name: '공연 취소하기' }));
    const again = await screen.findByRole('dialog', { name: '공연을 취소할까요?' });
    await waitFor(() => expect(asked).toBe(1));
    await act(() => new Promise((resolve) => setTimeout(resolve, 100)));
    expect(again).toHaveTextContent(unknown);
  });

  it('승인 완료가 한 쪽을 넘으면 세지 않는다 — 수 없이', async () => {
    server.use(
      http.get('*/api/v2/events/:eventId/dashboard', () => {
        const d = dashboardOf(101)!;
        return ok({ ...d, orders: { ...d.orders, approved: 101 } });
      }),
    );
    const { dialog, sent } = await openDialog();
    expect(dialog).toHaveTextContent(unknown);
    expect((await sent.list()).filter((r) => r.path.endsWith('/orders'))).toHaveLength(0);
  });

  it('주문을 읽지 못하면 수 없이 그대로 — 취소는 할 수 있다', async () => {
    server.use(
      http.get('*/api/v2/events/:eventId/orders', ({ request }) => fail(request, 400, 'X_1', '')),
    );
    const { dialog } = await openDialog();
    await act(() => new Promise((resolve) => setTimeout(resolve, 100)));
    expect(dialog).toHaveTextContent(unknown);
    expect(within(dialog).getByRole('checkbox')).toBeEnabled();
  });
});

describe('공연 취소 창(전수 리뷰 5-9)', () => {
  it('요청 중에는 [돌아가기] · Esc · 뒤로가기로 닫히지 않고, 실패 안내가 창에 보인다', async () => {
    const { user, dialog, gate } = await submitHeld();
    expect(within(dialog).getByRole('button', { name: '돌아가기' })).toBeDisabled();
    await user.keyboard('{Escape}');
    act(() => window.history.back());
    await act(() => new Promise((resolve) => setTimeout(resolve, 100)));
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveAttribute('data-state', 'open');
    gate.release();
    expect(
      await within(dialog).findByText(CANCEL_EVENT_ERROR_MESSAGE.Event_400_29),
    ).toBeInTheDocument();
  });

  it('실패한 창을 닫았다가 다시 열면 지난 오류 · 사유가 없다', async () => {
    const { user, dialog, gate } = await submitHeld();
    gate.release();
    await within(dialog).findByText(CANCEL_EVENT_ERROR_MESSAGE.Event_400_29);
    await user.click(within(dialog).getByRole('button', { name: '돌아가기' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await user.click(screen.getByRole('button', { name: '공연 취소하기' }));
    const again = await screen.findByRole('dialog', { name: '공연을 취소할까요?' });
    expect(within(again).queryByText(CANCEL_EVENT_ERROR_MESSAGE.Event_400_29)).toBeNull();
    expect(within(again).getByRole('textbox')).toHaveValue('');
  });
});
