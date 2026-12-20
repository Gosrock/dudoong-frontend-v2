import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderWithProviders } from '@/test/render';

import { SaleInfoContent } from './SaleInfo';

/** legal-copy A-2 — B60 확정 문구(백엔드 #942, 운영 승인 2026-11-07). 문구를 바꾸면 legal-copy와 같이 고친다. */
describe('SaleInfoContent — 판매정보 문구(A-2 · B60)', () => {
  it('누르지 않아도 B60 확정 문구 세 곳이 보이고, v1 원문은 없다(2026-12-20 접이식 → 늘 펼친 섹션)', () => {
    renderWithProviders(<SaleInfoContent />);
    const body = screen.getByTestId('sale-info');

    expect(body).toBeVisible();
    expect(body).toHaveTextContent('무료티켓과 두둥티켓은 아래 기준대로 취소·환불됩니다.');
    expect(body).toHaveTextContent(
      '취소할 때 입력한 환불 계좌로 호스트가 환불합니다. 환불이 늦어지면 호스트에게 연락해 주세요.',
    );
    expect(body).toHaveTextContent('티켓 QR코드는 티켓탭에서 조회할 수 있습니다.');
    expect(screen.getByRole('link', { name: '티켓탭' })).toHaveAttribute('href', '/tickets');
    expect(screen.queryByRole('button', { name: '판매정보' })).not.toBeInTheDocument();

    expect(body).not.toHaveTextContent('유료티켓');
    expect(body).not.toHaveTextContent('환불받을 계좌를 알려주세요');
    expect(body).not.toHaveTextContent('내 예매내역');
  });
});
