import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { sentEvents } from '@/test/analytics';
import { renderWithProviders } from '@/test/render';

import { reserveTossAutoOpen } from '../model/toss-transfer';
import { DepositAccountRows } from './PaymentBlocks';
import { TossTransfer } from './TossTransfer';

const link = 'supertoss://send?bank=%EC%8B%A0%ED%95%9C&accountNo=110123456789&amount=36000';

const pointer = (coarse: boolean) =>
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query) =>
      ({
        matches: coarse && query === '(pointer: coarse)',
        media: query,
        addEventListener() {},
        removeEventListener() {},
      }) as unknown as MediaQueryList,
  );
afterEach(() => void vi.restoreAllMocks());

describe('토스 송금 통계', () => {
  it('주문 직후 저절로 연 것은 auto 한 번 — 사람이 누른 것(button)과 겹쳐 세지 않는다', () => {
    pointer(true);
    reserveTossAutoOpen('o-1');
    renderWithProviders(<TossTransfer link={link} autoOpenOrderUuid="o-1" />);
    expect(sentEvents()).toEqual([['open_toss', { method: 'auto' }, 'auto']]);
    fireEvent.click(screen.getByRole('link', { name: '토스 앱에서 송금하기' }));
    expect(sentEvents()).toEqual([
      ['open_toss', { method: 'auto' }, 'auto'],
      ['open_toss', { method: 'button' }, 'button'],
    ]);
  });

  it('예약이 없으면 누를 때만 센다', () => {
    pointer(true);
    renderWithProviders(<TossTransfer link={link} autoOpenOrderUuid="o-2" />);
    expect(sentEvents()).toEqual([]);
  });

  it('PC는 QR이 보인 것만', () => {
    pointer(false);
    renderWithProviders(<TossTransfer link={link} />);
    expect(sentEvents()).toEqual([['view_toss_qr', {}]]);
  });
});

it('계좌번호 복사 — 어디서 복사했는지만 보낸다', async () => {
  const { user } = renderWithProviders(
    <DepositAccountRows
      account={{ bankName: '신한', accountNumber: '110-123-456789', accountHolder: '김두둥' }}
      placement="order"
    />,
  );
  await user.click(screen.getByRole('button', { name: '계좌번호 복사' }));
  expect(sentEvents()).toEqual([['copy_account', { placement: 'order' }]]);
});
