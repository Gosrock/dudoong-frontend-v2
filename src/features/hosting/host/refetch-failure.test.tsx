import { waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { resetHostMockState } from '@/api/__mocks__/host.handlers';
import { resetHostingStore } from '@/api/__mocks__/hosting.handlers';
import { installLoggedInFetch } from '@/test/login-fetch';
import { refetchFails, renderQueryHook } from '@/test/refetch-failure';

import { useHostInvitations } from './model/useHostInvitations';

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

it('7-8 초대 대기 목록: 다시 읽기가 실패해도 남는다', async () => {
  const { result, queryClient } = renderQueryHook(() => useHostInvitations('11', 'MASTER'));
  await waitFor(() => expect(result.current.status).toBe('success'));
  await refetchFails(queryClient, '*/api/v2/hosts/11/invitations');
  expect(result.current.status).toBe('success');
});
