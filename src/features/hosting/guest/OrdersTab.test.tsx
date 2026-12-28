import { screen, waitFor } from '@testing-library/react';
import { http } from 'msw';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { resetHostMockState } from '@/api/__mocks__/host.handlers';
import { resetHostingStore } from '@/api/__mocks__/hosting.handlers';
import { ok } from '@/api/__mocks__/respond';
import { server } from '@/api/__mocks__/server';
import { UNCERTAIN_ERROR_MESSAGE } from '@/api/error-toast';
import { installLoggedInFetch } from '@/test/login-fetch';
import { fastForward, loseResponse } from '@/test/lost-response';
import { renderWithProviders } from '@/test/render';
import { toast } from '@/ui/components/Toast/Toast';

import { OrdersTab } from './OrdersTab';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), bfcacheId: '0' }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => '/',
}));
vi.mock('@/ui/components/Toast/Toast', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/ui/components/Toast/Toast')>()),
  toast: vi.fn(),
}));

const APPROVE = '*/api/v2/events/101/orders/approve';

let restore: () => void;
beforeEach(() => {
  vi.mocked(toast).mockClear();
  resetHostMockState();
  resetHostingStore();
  restore = installLoggedInFetch();
});
afterEach(() => {
  restore();
  resetHostMockState();
  resetHostingStore();
});

const setup = async () => {
  const view = renderWithProviders(
    <OrdersTab eventId="101" onOpen={() => {}} mask={{ masked: false, onMasked: () => {} }} />,
  );
  await screen.findAllByTestId('order-row');
  return view;
};
const rowApprove = () => screen.getAllByRole('button', { name: '승인' })[0]!;

it('응답이 끊겨 결과를 모르면 표 위 안내만 — 결과 토스트는 없다(디자이너 답 2026-12-25)', async () => {
  const { user } = await setup();
  loseResponse('post', APPROVE, { applied: false });
  await fastForward(async () => {
    await user.click(rowApprove());
    await screen.findByTestId('bulk-failure-notice', undefined, { timeout: 30_000 });
  });
  expect(screen.getByTestId('bulk-failure-notice')).toHaveTextContent(UNCERTAIN_ERROR_MESSAGE);
  expect(toast).not.toHaveBeenCalled();
});

it('그 밖의 실패는 안내와 토스트가 같이 뜬다', async () => {
  const { user } = await setup();
  server.use(
    http.post(APPROVE, async ({ request }) => {
      const { orderUuids } = (await request.json()) as { orderUuids: string[] };
      const results = orderUuids.map((orderUuid) => ({
        orderUuid,
        success: false,
        errorCode: 'Ticket_Item_400_1',
        reason: '지금 예매할 수 있는 티켓이 부족해요.',
      }));
      return ok({ succeeded: 0, failed: results.length, results });
    }),
  );
  await user.click(rowApprove());
  expect(await screen.findByTestId('bulk-failure-notice')).toHaveTextContent('재고 부족 1건');
  expect(toast).toHaveBeenCalledExactlyOnceWith('1건 모두 승인하지 못했어요.');
});

it('성공하면 토스트만 뜬다', async () => {
  const { user } = await setup();
  await user.click(rowApprove());
  await waitFor(() => expect(toast).toHaveBeenCalledExactlyOnceWith('1건을 승인했어요.'));
  expect(screen.queryByTestId('bulk-failure-notice')).toBeNull();
});
