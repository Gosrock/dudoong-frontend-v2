import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { checkInHandlers } from '@/api/__mocks__/check-in.handlers';
import { CHECK_IN_TOKEN, resetTicketStore, TICKET_UUID } from '@/api/__mocks__/fixtures/my-ticket';
import { server } from '@/api/__mocks__/server';
import { installLoggedInFetch } from '@/test/login-fetch';
import { renderWithProviders } from '@/test/render';

import { SelfCheckInView } from './SelfCheckInView';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  usePathname: () => '/check-in',
  useSearchParams: () => new URLSearchParams(),
}));

let restore: () => void;
beforeEach(() => {
  resetTicketStore();
  restore = installLoggedInFetch();
});
afterEach(() => {
  vi.restoreAllMocks();
  restore();
});

/** PQ-5가 나갈 때마다 그 순간 확인 창이 열려 있었는지 기록한다 */
function recordDialogAtRequest() {
  const seen: { ticketUuid: string | undefined; dialogOpen: boolean }[] = [];
  const listener = ({ request }: { request: Request }) => {
    if (request.method !== 'POST' || !request.url.endsWith('/api/v2/check-ins/self')) return;
    const dialogOpen = document.querySelector('[role="alertdialog"]') !== null;
    void request
      .clone()
      .json()
      .then((body: { ticketUuid?: string }) =>
        seen.push({ ticketUuid: body.ticketUuid, dialogOpen }),
      );
  };
  server.events.on('request:start', listener);
  return { seen, stop: () => server.events.removeListener('request:start', listener) };
}

async function openSelect() {
  const r = renderWithProviders(<SelfCheckInView token={CHECK_IN_TOKEN.multi} />);
  await r.user.click(screen.getByRole('button', { name: '입장하기' }));
  await screen.findByRole('heading', { name: '입장할 티켓을 골라 주세요' });
  return r;
}

describe('셀프 체크인 — 후보 확인 창(patterns §6 확인 창 계약)', () => {
  it('확인 창이 열린 채 {token, ticketUuid}를 보내고, 입장이 끝나면 창이 닫혀 결과를 보여 준다', async () => {
    const rec = recordDialogAtRequest();
    const { user } = await openSelect();
    // 후보 순서: approved · received
    await user.click(screen.getAllByRole('radio')[1]!);
    await user.click(screen.getByRole('button', { name: '이 티켓으로 입장' }));
    const dialog = await screen.findByRole('alertdialog', { name: '이 티켓으로 입장할까요?' });
    // 확인 전에는 보내지 않는다
    expect(rec.seen.filter((s) => s.ticketUuid)).toEqual([]);
    await user.click(within(dialog).getByRole('button', { name: '입장하기' }));
    await screen.findByRole('region', { name: '체크인 결과' });
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    await waitFor(() =>
      expect(rec.seen.filter((s) => s.ticketUuid)).toEqual([
        { ticketUuid: TICKET_UUID.received, dialogOpen: true },
      ]),
    );
    rec.stop();
  });

  it('고른 티켓이 실패해도 창을 닫아 본문 안내("내 티켓이 아니에요")가 보인다', async () => {
    const { user } = await openSelect();
    server.use(...checkInHandlers.fails('IssuedTicket_400_1'));
    await user.click(screen.getAllByRole('radio')[0]!);
    await user.click(screen.getByRole('button', { name: '이 티켓으로 입장' }));
    const dialog = await screen.findByRole('alertdialog');
    await user.click(within(dialog).getByRole('button', { name: '입장하기' }));
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    expect(await screen.findByRole('alert')).toHaveTextContent('내 티켓이 아니에요');
  });
});
