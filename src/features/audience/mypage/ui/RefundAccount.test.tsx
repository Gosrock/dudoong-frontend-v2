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
  contactsEventId = 1,
}: {
  refundStatus?: MyOrderDetail['refundStatus'];
  refundAccount?: MyOrderDetail['refundAccount'];
  contactsEventId?: number | null;
} = {}) {
  const detail = {
    order: { refundStatus, refundAccount },
    refundAccount: { kind: 'open', mode: refundAccount ? 'edit' : 'input', prompt: !refundAccount },
    depositUnconfirmed: false,
    contactsEventId,
  } as OrderDetailState;
  renderWithProviders(<RefundAccount detail={detail} orderUuid="o-1" />);
}

describe('환불 계좌 — "아직 환불 전이에요"', () => {
  it('환불 요청 + 계좌가 있으면 환불될 때까지 남는다', () => {
    renderAccount();
    expect(screen.getByTestId('refund-waiting')).toHaveTextContent(
      '아직 환불 전이에요호스트가 아래 계좌로 직접 보내요. 늦어지면 호스트에게 문의해 주세요.',
    );
  });

  it('삭제된 공연이면 호스트 문의 문장을 뺀다(문의 입구가 없다)', () => {
    renderAccount({ contactsEventId: null });
    expect(screen.getByTestId('refund-waiting')).toHaveTextContent(
      '호스트가 아래 계좌로 직접 보내요.',
    );
    expect(screen.getByTestId('refund-waiting')).not.toHaveTextContent('문의해 주세요');
  });

  it.each([
    ['환불 완료', { refundStatus: 'COMPLETED' as const }],
    ['계좌 입력 전(입력 유도가 대신 보인다)', { refundAccount: null }],
  ])('%s이면 보이지 않는다', (_, state) => {
    renderAccount(state);
    expect(screen.queryByTestId('refund-waiting')).toBeNull();
  });
});
