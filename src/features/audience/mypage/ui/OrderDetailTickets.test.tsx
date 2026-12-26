import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { P9_ORDER } from '@/api/__mocks__/fixtures/order';
import { orderHandlers, resetOrderStore } from '@/api/__mocks__/order.handlers';
import { server } from '@/api/__mocks__/server';
import { installLoggedInFetch } from '@/test/login-fetch';
import { renderWithProviders } from '@/test/render';

import { OrderDetailView } from '../OrderDetailView';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => '/orders/x',
  useSearchParams: () => new URLSearchParams(),
}));

let restore: () => void;
beforeEach(() => {
  resetOrderStore();
  restore = installLoggedInFetch();
});
afterEach(() => restore());

async function openInfo(orderUuid: string) {
  renderWithProviders(<OrderDetailView orderUuid={orderUuid} />);
  return within(await screen.findByRole('region', { name: '예매정보' }));
}
const terms = (info: Awaited<ReturnType<typeof openInfo>>) =>
  info.getAllByRole('term').map((t) => t.textContent);

describe('주문상세 예매정보(Design Sync #705)', () => {
  it('예매번호 · 예매자명 · 승인방식은 티켓 줄 위에 한 번만 — 티켓을 모두 펼쳐도 되풀이되지 않는다', async () => {
    const info = await openInfo(P9_ORDER.approvedWithOptions);
    const rows = info.getAllByRole('button', { name: /\(\d\/3\)/ });
    expect(rows.map((r) => r.getAttribute('aria-expanded'))).toEqual(['true', 'false', 'false']);
    fireEvent.click(rows[1]!);
    fireEvent.click(rows[2]!);
    expect(terms(info)).toEqual([
      '예매번호',
      '예매자명',
      '승인방식',
      ...['티켓번호', '티켓상태', '선물메모'],
      ...['티켓번호', '티켓상태', '선물메모'],
      ...['티켓번호', '티켓상태'],
    ]);
    // 추가금은 부호와 숫자를 붙여 쓴다(디자이너 답 2026-12-26)
    expect(info.getAllByText('+10,000원').length).toBeGreaterThan(0);
    expect(info.queryByText(/\+ [\d,]+원/)).not.toBeInTheDocument();
    expect(info.getByText('승인완료(선물중)')).toBeInTheDocument();
    expect(info.getAllByRole('textbox', { name: /답$/ }).length).toBeGreaterThanOrEqual(3);
  });

  it('선물한 티켓에 메모가 없으면 선물메모 "-"', async () => {
    server.use(...orderHandlers.giftMemoMissing);
    const info = await openInfo(P9_ORDER.giftPending);
    expect(info.getByText('선물메모').nextElementSibling).toHaveTextContent(/^-$/);
  });

  it('옵션이 없는 발급 티켓은 티켓 정보만', async () => {
    const info = await openInfo(P9_ORDER.approvedPaid);
    expect(terms(info)).toEqual(['예매번호', '예매자명', '승인방식', '티켓번호', '티켓상태']);
    expect(info.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('발급 티켓이 없는 주문은 티켓번호 · 티켓상태 없이 옵션만 펼친다', async () => {
    const info = await openInfo(P9_ORDER.refusedWithOptions);
    expect(info.getByRole('button', { name: /매\)/ })).toHaveAttribute('aria-expanded', 'true');
    expect(terms(info)).toEqual(['예매번호', '예매자명', '승인방식']);
    expect(info.getAllByRole('textbox', { name: /답$/ }).length).toBeGreaterThan(0);
  });

  it('발급 티켓도 옵션도 없으면 접는 줄이 아니라 이름과 수량만', async () => {
    const info = await openInfo(P9_ORDER.refusedDeposit);
    expect(info.queryByRole('button')).not.toBeInTheDocument();
    expect(info.getByText('(1매)')).toBeInTheDocument();
  });
});

describe('주문상세 [주문취소 요청하기] — 취소할 수 없으면 비활성(GUI 2420:5508 · 디자이너 답 2026-12-26)', () => {
  it.each<[string, string, boolean]>([
    ['호스트가 취소한 주문', P9_ORDER.hostCanceled, false],
    ['거절된 주문', P9_ORDER.refusedAmount, false],
    ['환불된 주문', P9_ORDER.refundCompleted, false],
    ['지난 공연의 승인 주문', P9_ORDER.pastWithGift, true],
  ])('%s', async (_, uuid, notice) => {
    await openInfo(uuid);
    expect(screen.getByRole('button', { name: '주문취소 요청하기' })).toBeDisabled();
    expect(screen.getByRole('button', { name: '호스트 문의' })).toBeEnabled();
    expect(screen.queryAllByRole('region', { name: '예매취소 안내' })).toHaveLength(notice ? 1 : 0);
  });

  it('삭제된 공연은 두 버튼 모두 없음', async () => {
    await openInfo(P9_ORDER.deletedEvent);
    expect(screen.queryByRole('button', { name: '주문취소 요청하기' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '호스트 문의' })).not.toBeInTheDocument();
  });
});
