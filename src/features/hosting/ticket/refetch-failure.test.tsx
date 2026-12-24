import { waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { resetHostMockState } from '@/api/__mocks__/host.handlers';
import { resetHostingStore } from '@/api/__mocks__/hosting.handlers';
import { installLoggedInFetch } from '@/test/login-fetch';
import { refetchFails, renderQueryHook } from '@/test/refetch-failure';

import { useBankSelect } from './model/useBankSelect';
import { useTicketList } from './model/useTicketList';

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

it('7-8 티켓 목록: 다시 읽기가 실패해도 [새 티켓 만들기] 조건(success)이 남는다', async () => {
  const { result, queryClient } = renderQueryHook(() => useTicketList('101'));
  await waitFor(() => expect(result.current?.status).toBe('success'));
  await refetchFails(queryClient, '*/api/v2/events/101/ticket-items/manage');
  expect(result.current.status).toBe('success');
  expect(result.current.cards.length).toBeGreaterThan(0);
});

it('같은 꼴 — 은행 고르기: 받은 목록이 남는다', async () => {
  const { result, queryClient } = renderQueryHook(() => useBankSelect('', () => {}));
  await waitFor(() => expect(result.current.status).toBe('success'));
  await refetchFails(queryClient, '*/api/v2/banks');
  expect(result.current.status).toBe('success');
});
