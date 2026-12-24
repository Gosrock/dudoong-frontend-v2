import { waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { resetHostMockState } from '@/api/__mocks__/host.handlers';
import { resetHostingStore } from '@/api/__mocks__/hosting.handlers';
import { installLoggedInFetch } from '@/test/login-fetch';
import { refetchFails, renderQueryHook } from '@/test/refetch-failure';

import { useCheckInStats } from './model/useCheckInStats';
import { useSelfCheckInQr } from './model/useSelfCheckInQr';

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

it('6-11 입장 통계: 숫자가 있으면 "새로 고치지 못했어요"만', async () => {
  const { result, queryClient } = renderQueryHook(() => useCheckInStats('101'));
  await waitFor(() => expect(result.current.status).toBe('success'));
  await refetchFails(queryClient, '*/api/v2/events/101/check-ins/stats');
  expect(result.current.refreshFailed).toBe(true);
  expect(result.current.status).toBe('success');
  expect(result.current.stats).not.toBeNull();
});

it('같은 꼴 — 셀프 체크인 QR이 남는다', async () => {
  const { result, queryClient } = renderQueryHook(() =>
    useSelfCheckInQr('101', { origin: () => 'https://dudoong.com' }),
  );
  await waitFor(() => expect(result.current?.status).toBe('ready'));
  await refetchFails(queryClient, '*/api/v2/events/101/check-in-qr');
  expect(result.current.status).toBe('ready');
  expect(result.current.qrUrl).not.toBeNull();
});
