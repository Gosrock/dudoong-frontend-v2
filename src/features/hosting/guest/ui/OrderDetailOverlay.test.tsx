import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { GUEST_ORDER, patchGuestOrder } from '@/api/__mocks__/guest-store';
import { resetHostMockState } from '@/api/__mocks__/host.handlers';
import { resetHostingStore } from '@/api/__mocks__/hosting.handlers';
import { GUEST_ERROR_REASONS } from '@/api/__mocks__/hosting-guest.handlers';
import { expectErrorToast } from '@/test/error-toast';
import { installLoggedInFetch } from '@/test/login-fetch';
import { renderWithProviders } from '@/test/render';

import { useOrderDetail } from '../model/useOrderDetail';
import { OrderDetailOverlay } from './OrderDetailOverlay';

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

function Detail({ orderUuid = GUEST_ORDER.pendingTransfer }: { orderUuid?: string }) {
  const state = useOrderDetail('101', orderUuid, { onMissing: () => {} });
  return <OrderDetailOverlay state={state} onClose={() => {}} />;
}

it('사유를 고르는 사이 다른 매니저가 거절했으면 사유 단계를 닫고 토스트로 알린다(전수 리뷰 6-12)', async () => {
  const { user } = renderWithProviders(<Detail />);
  await user.click(await screen.findByRole('button', { name: '거절' }));
  const dialog = screen.getByRole('dialog', { name: /거절 사유를 선택해 주세요/ });
  await user.click(within(dialog).getAllByRole('radio')[0]!);
  patchGuestOrder(GUEST_ORDER.pendingTransfer, { status: 'REFUSED' });
  await user.click(within(dialog).getByRole('button', { name: '거절' }));
  await waitFor(() => expect(screen.getByTestId('detail-status')).toBeInTheDocument());
  expect(screen.queryByRole('radio')).toBeNull();
  expect(screen.queryByRole('button', { name: '거절' })).toBeNull();
  expectErrorToast('Order_400_5', GUEST_ERROR_REASONS.Order_400_5[1]);
});

// 서버는 거절에도 `canceledBy: HOST`를 준다 — 줄은 취소 상세에만(디자이너 답 2026-12-25, Q284)
it('거절 상세에는 "취소한 사람" 줄이 없다', async () => {
  renderWithProviders(<Detail orderUuid={GUEST_ORDER.refusedEtc} />);
  expect(await screen.findByText('거절 사유')).toBeInTheDocument();
  expect(screen.queryByText('취소한 사람')).toBeNull();
});

it.each([
  ['호스트', GUEST_ORDER.hostCanceled],
  ['예매자', GUEST_ORDER.userRefunded],
])('취소 상세에는 "취소한 사람: %s" 줄이 있다', async (label, orderUuid) => {
  renderWithProviders(<Detail orderUuid={orderUuid} />);
  expect(await screen.findByTestId('detail-canceled-by')).toHaveTextContent(label);
});
