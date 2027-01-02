import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { P9_ORDER } from '@/api/__mocks__/fixtures/order';
import {
  MOCK_DEFAULT_REFUND_POLICY,
  MOCK_ORDERED_HOST_POLICY,
  refundPolicyOf,
} from '@/api/__mocks__/fixtures/refund-policy';
import { orderHandlers, resetOrderStore } from '@/api/__mocks__/order.handlers';
import { server } from '@/api/__mocks__/server';
import type { MyOrderDetail } from '@/api/order/schema';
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
/** 펼친 티켓의 [티켓번호, 티켓상태] 값 */
const ticketInfo = (info: Awaited<ReturnType<typeof openInfo>>) =>
  ['티켓번호', '티켓상태'].map((t) => info.getByText(t).nextElementSibling?.textContent);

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

  it('무료 주문은 입금자명이 없어 예매자명에 내 닉네임을 쓴다', async () => {
    const info = await openInfo(P9_ORDER.refusedFree);
    await waitFor(() =>
      expect(info.getByText('예매자명').nextElementSibling).toHaveTextContent('두둥이'),
    );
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

  it('발급 티켓이 없는 주문은 티켓번호 "미발급" · 티켓상태 = 주문 상태(GUI 2360:20804, #713)', async () => {
    const info = await openInfo(P9_ORDER.refusedWithOptions);
    expect(info.getByRole('button', { name: /매\)/ })).toHaveAttribute('aria-expanded', 'true');
    expect(ticketInfo(info)).toEqual(['미발급', '승인거절']);
    expect(info.getAllByRole('textbox', { name: /답$/ }).length).toBeGreaterThan(0);
  });

  it('발급 티켓도 옵션도 없으면 티켓 정보만 펼친다', async () => {
    const info = await openInfo(P9_ORDER.refusedDeposit);
    expect(info.getByRole('button', { name: /\(1매\)/ })).toHaveAttribute('aria-expanded', 'true');
    expect(ticketInfo(info)).toEqual(['미발급', '승인거절']);
    expect(info.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it.each<[string, Partial<MyOrderDetail>, string]>([
    ['승인 대기', { status: 'PENDING_APPROVE', refundStatus: 'NONE' }, '승인대기'],
    ['승인 전 취소(유료)', { status: 'REFUNDED', refundStatus: 'REQUESTED' }, '환불요청'],
    ['승인 전 취소(유료, 환불 끝)', { status: 'REFUNDED', refundStatus: 'COMPLETED' }, '환불완료'],
    ['승인 전 취소(무료)', { status: 'CANCELED', refundStatus: 'NONE' }, '주문취소완료'],
  ])('발급 전 %s 주문도 같은 규칙', async (_, patch, label) => {
    server.use(...orderHandlers.detailWith(patch));
    const info = await openInfo(P9_ORDER.refusedDeposit);
    expect(ticketInfo(info)).toEqual(['미발급', label]);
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

describe('주문상세 예매취소 안내 · 취소·환불 기준(#848, 사용자 결정 2027-01-02 — 한 칸)', () => {
  const notice = () => screen.getByRole('region', { name: '예매취소 안내' });
  const defaults = MOCK_DEFAULT_REFUND_POLICY.split('\n');

  it('주문할 때의 호스트 기준이 있으면 네 줄 위에 — 기준 칸을 따로 그리지 않는다, 취소 창에도', async () => {
    await openInfo(P9_ORDER.approvedPaid);
    expect(within(notice()).getByTestId('host-refund-policy')).toHaveTextContent(
      '공연 7일 전까지: 전액 환불',
    );
    expect(
      within(notice())
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(defaults);
    expect(screen.queryByRole('region', { name: '취소·환불 기준' })).not.toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: '주문취소 요청하기' })[0]!);
    const dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).getByRole('region', { name: '주문할 때의 취소·환불 기준' }),
    ).toHaveTextContent('공연 7일 전까지: 전액 환불');
  });

  it('저장된 기준이 없으면(null) 두둥 기본 네 줄만 — 서버 문구와 같다', async () => {
    await openInfo(P9_ORDER.giftPending);
    expect(
      within(notice())
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(defaults);
    expect(screen.queryByTestId('host-refund-policy')).not.toBeInTheDocument();
    expect(notice()).not.toHaveTextContent('주문할 때의 기준이에요.');
    expect(notice()).not.toHaveTextContent('수수료 없이');
    expect(notice()).toHaveTextContent(
      '두둥은 통신판매중개자로서 공연의 당사자가 아니며, 공연에 관한 의무와 책임은 호스트에게 있습니다.',
    );
  });

  it('예매취소 안내가 없는 끝난 주문은 기준만 남는다', async () => {
    server.use(
      ...orderHandlers.detailWith({
        status: 'REFUNDED',
        refundStatus: 'REQUESTED',
        canCancel: false,
        refundPolicy: refundPolicyOf(MOCK_ORDERED_HOST_POLICY),
      }),
    );
    await openInfo(P9_ORDER.approvedPaid);
    expect(screen.queryByRole('region', { name: '예매취소 안내' })).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: '취소·환불 기준' })).toHaveTextContent(
      '공연 7일 전까지: 전액 환불',
    );
  });
});
