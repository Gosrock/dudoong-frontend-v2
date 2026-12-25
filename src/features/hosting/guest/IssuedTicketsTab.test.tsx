import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { GUEST_ORDER, patchGuestOrder, storedGuestOrder } from '@/api/__mocks__/guest-store';
import { resetHostMockState } from '@/api/__mocks__/host.handlers';
import { resetHostingStore } from '@/api/__mocks__/hosting.handlers';
import { installLoggedInFetch } from '@/test/login-fetch';
import { renderWithProviders } from '@/test/render';

import { IssuedTicketsTab } from './IssuedTicketsTab';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), bfcacheId: '0' }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => '/',
}));

let restore: () => void;
beforeEach(() => {
  resetHostMockState();
  resetHostingStore();
  restore = installLoggedInFetch();
});
afterEach(() => {
  restore();
  resetHostMockState();
  resetHostingStore();
});

it('선물 대기 티켓은 확인 창을 거쳐 입장 처리한다 — [취소]면 그대로(GUI 2521:20784, #626)', async () => {
  const free = storedGuestOrder(GUEST_ORDER.approvedFree)!;
  patchGuestOrder(GUEST_ORDER.approvedFree, {
    issuedTickets: free.issuedTickets.map((x) => ({ ...x, giftState: 'PENDING' as const })),
  });
  const { user } = renderWithProviders(
    <IssuedTicketsTab eventId="101" mask={{ masked: false, onMasked: () => {} }} />,
  );
  const row = async () => (await screen.findByText('T2000003')).closest('tr')!;
  const open = async () => {
    await user.click(within(await row()).getByRole('button', { name: '입장 처리' }));
    return screen.findByRole('alertdialog', { name: '선물 대기 중인 티켓이에요' });
  };

  const first = await open();
  expect(first).toHaveTextContent(
    '입장 처리하면 보낸 선물이 취소돼요. 입장을 취소해도 선물은 되돌릴 수 없어요.',
  );
  await user.click(within(first).getByRole('button', { name: '취소' }));
  await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
  expect(within(await row()).getByRole('button', { name: '입장 처리' })).toBeInTheDocument();

  await user.click(within(await open()).getByRole('button', { name: '입장 처리' }));
  await waitFor(async () => expect(await row()).toHaveTextContent('입장 완료'));
});
