import { act, screen, waitFor, within } from '@testing-library/react';
import { omit } from 'es-toolkit';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { dashboardOf } from '@/api/__mocks__/guest-store';
import { resetHostMockState } from '@/api/__mocks__/host.handlers';
import { resetHostingStore } from '@/api/__mocks__/hosting.handlers';
import { hostingEventSets } from '@/api/__mocks__/hosting-event.handlers';
import { server } from '@/api/__mocks__/server';
import type { Dashboard } from '@/api/dashboard/schema';
import { installLoggedInFetch } from '@/test/login-fetch';
import { holdResponse } from '@/test/lost-response';
import { renderWithProviders } from '@/test/render';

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
  return <EventCancelSection cancel={useEventCancel('101')} dashboard={null} />;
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

describe('확인 창의 주문 수(Q247 · #739)', () => {
  /** 공연 101 — 승인 완료 2건(유료 1 · 무료 초대권 1) */
  const noticeWith = async (dashboard: Dashboard) => {
    const Stats = () => <EventCancelSection cancel={useEventCancel('101')} dashboard={dashboard} />;
    const { user } = renderWithProviders(<Stats />);
    await user.click(await screen.findByRole('button', { name: '공연 취소하기' }));
    return screen.findByRole('dialog', { name: '공연을 취소할까요?' });
  };

  it('서버가 준 유료 수(승인 완료 1 + 승인 대기 2)를 쓴다 — 무료 · 유료가 섞여도 창을 열자마자', async () => {
    expect(await noticeWith(dashboardOf(101)!)).toHaveTextContent(
      '남은 주문 4건이 모두 거절·취소되고, 결제한 주문 3건은 환불 요청이 생겨요.',
    );
  });

  it('값이 없는 옛 서버(#669 배포 전)는 섞이면 수 없이 — 취소는 할 수 있다', async () => {
    const d = dashboardOf(101)!;
    const orders = omit(d.orders, ['approvedPaid', 'pendingApprovePaid']);
    const dialog = await noticeWith({ ...d, orders });
    expect(dialog).toHaveTextContent(
      '남은 주문 4건이 모두 거절·취소되고, 결제한 주문은 환불 요청이 생겨요.',
    );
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
