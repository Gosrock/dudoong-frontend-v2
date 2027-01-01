import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { MyOrderDetail } from '@/api/order/schema';
import { renderWithProviders } from '@/test/render';

import type { OrderDetailState } from '../model/useOrderDetail';
import { RefundAccount } from './OrderDetailNotices';

const ACCOUNT = { bankName: '신한은행', maskedAccountNumber: '***-7890', accountHolder: '두둥이' };

function renderAccount({
  refundStatus = 'REQUESTED',
  refundAccount = ACCOUNT as MyOrderDetail['refundAccount'],
  depositUnconfirmed = false,
  refundRestored = false,
}: {
  refundStatus?: MyOrderDetail['refundStatus'];
  refundAccount?: MyOrderDetail['refundAccount'];
  depositUnconfirmed?: boolean;
  refundRestored?: boolean;
} = {}) {
  const detail = {
    order: { refundStatus, refundAccount },
    refundAccount: { kind: 'open', mode: refundAccount ? 'edit' : 'input', prompt: !refundAccount },
    depositUnconfirmed,
    refundRestored,
  } as OrderDetailState;
  renderWithProviders(<RefundAccount detail={detail} orderUuid="o-1" />);
}

describe('환불 계좌 — "아직 환불 전이에요"', () => {
  it('환불 요청 + 계좌가 있으면 환불될 때까지 남는다', () => {
    renderAccount();
    expect(screen.getByTestId('refund-waiting')).toHaveTextContent('아직 환불 전이에요');
  });

  it('입금 미확인으로 거절했다가 환불 대상으로 되돌린 주문(#789)에도 보인다', () => {
    renderAccount({ depositUnconfirmed: true, refundRestored: true });
    expect(screen.getByTestId('refund-waiting')).toBeVisible();
  });

  it.each([
    ['환불 완료', { refundStatus: 'COMPLETED' as const }],
    ['계좌 입력 전(입력 유도가 대신 보인다)', { refundAccount: null }],
    ['입금을 확인하지 못해 거절한 주문', { depositUnconfirmed: true }],
  ])('%s이면 보이지 않는다', (_, state) => {
    renderAccount(state);
    expect(screen.queryByTestId('refund-waiting')).toBeNull();
  });
});
