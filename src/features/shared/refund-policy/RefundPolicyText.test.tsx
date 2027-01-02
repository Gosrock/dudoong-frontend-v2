import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { refundPolicyOf } from '@/api/__mocks__/fixtures/refund-policy';
import { renderWithProviders } from '@/test/render';

import { RefundPolicyText } from './RefundPolicyText';

describe('RefundPolicyText — 취소·환불 기준(#848)', () => {
  it('호스트 기준이 없으면 기본 문구 네 줄만, 묶음 이름 없이', () => {
    renderWithProviders(<RefundPolicyText policy={refundPolicyOf(null)} />);
    expect(screen.getAllByRole('listitem')).toHaveLength(4);
    expect(screen.queryByText('호스트 환불 기준')).not.toBeInTheDocument();
    expect(screen.queryByText('두둥 기본 기준')).not.toBeInTheDocument();
  });

  it('호스트 기준은 기본 문구 위에, 줄바꿈 그대로, 태그는 글자로', () => {
    const host = '7일 전: 전액\n\n<b>당일</b>: 불가';
    renderWithProviders(<RefundPolicyText policy={refundPolicyOf(host)} />);
    const text = screen.getByTestId('host-refund-policy');
    expect(text.textContent).toBe(host);
    expect(within(text).queryByText('당일')).not.toBeInTheDocument();
    expect(
      text.compareDocumentPosition(screen.getByRole('list')) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});
