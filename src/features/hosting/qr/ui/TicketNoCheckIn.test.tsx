import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Suspense } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { hostCheckInSets } from '@/api/__mocks__/check-in.handlers';
import { resetTicketStore as resetMyTicketStore } from '@/api/__mocks__/fixtures/my-ticket';
import { resetHostMockState } from '@/api/__mocks__/host.handlers';
import { resetHostingStore } from '@/api/__mocks__/hosting.handlers';
import { server } from '@/api/__mocks__/server';
import { installLoggedInFetch } from '@/test/login-fetch';
import { renderWithProviders } from '@/test/render';
import { recordRequests } from '@/test/requests';

import { TicketNoCheckIn } from './TicketNoCheckIn';

const reset = () => {
  resetHostMockState();
  resetHostingStore();
  resetMyTicketStore();
};
let restore: () => void;
beforeEach(() => {
  reset();
  restore = installLoggedInFetch();
});
afterEach(() => {
  vi.restoreAllMocks();
  restore();
  reset();
});

vi.setConfig({ testTimeout: 30_000 });
const SLOW = { timeout: 10_000 };

async function setup() {
  const user = userEvent.setup();
  renderWithProviders(
    <Suspense fallback="불러오는 중">
      <TicketNoCheckIn eventId="101" />
    </Suspense>,
  );
  const field = await screen.findByRole('textbox', { name: '티켓 번호로 입장' }, SLOW);
  const submit = screen.getByRole('button', { name: '입장 처리' });
  return { user, field, submit };
}

const byNoPosts = async (sent: ReturnType<typeof recordRequests>) =>
  (await sent.list()).filter((r) => r.method === 'POST' && r.path.endsWith('/by-ticket-no'));

describe('티켓 번호로 입장 — 입력 칸', () => {
  it('서버 결과(입장 완료)를 받으면 칸을 비운다', async () => {
    const { user, field, submit } = await setup();
    await user.type(field, 'T1000001');
    await user.click(submit);
    expect(await screen.findByTestId('ticket-no-result', undefined, SLOW)).toHaveAttribute(
      'data-result',
      'ENTERED',
    );
    expect(field).toHaveValue('');
  });

  it('네트워크 실패면 번호가 남고, [입장 처리]를 다시 누르면 같은 번호로 다시 보낸다', async () => {
    server.use(...hostCheckInSets.byTicketNoNetworkError);
    const sent = recordRequests();
    const { user, field, submit } = await setup();
    await user.type(field, 'T1000001');
    await user.click(submit);
    expect(await screen.findByTestId('ticket-no-result', undefined, SLOW)).toHaveAttribute(
      'data-card',
      'failed',
    );
    expect(field).toHaveValue('T1000001');

    server.resetHandlers();
    await user.click(submit);
    await waitFor(
      () =>
        expect(screen.getByTestId('ticket-no-result')).toHaveAttribute('data-result', 'ENTERED'),
      SLOW,
    );
    expect(field).toHaveValue('');
    const bodies = (await byNoPosts(sent)).map((r) => r.body);
    expect(bodies.at(-1)).toEqual({ ticketNo: 'T1000001' });
  });
});
