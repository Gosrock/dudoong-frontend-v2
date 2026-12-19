import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CHECKOUT_TICKET } from '@/api/__mocks__/fixtures/order';
import { renderWithProviders } from '@/test/render';

import { CheckoutView } from '../CheckoutView';

const router = { replace: vi.fn(), push: vi.fn(), back: vi.fn(), prefetch: vi.fn() };
vi.mock('next/navigation', () => ({
  useRouter: () => router,
  usePathname: () => '/events/101/checkout',
  useSearchParams: () => new URLSearchParams(),
}));

let realFetch: typeof fetch;
beforeEach(() => {
  // 로그인 — `credentials: 'include'` 요청에 액세스 토큰 쿠키를 싣는다(useCheckout.test와 같은 방식)
  realFetch = globalThis.fetch;
  globalThis.fetch = (input, init) => {
    const request = new Request(input, init);
    if (request.credentials !== 'include') return realFetch(request);
    const headers = new Headers(request.headers);
    headers.set('cookie', 'accessToken=mock');
    return realFetch(new Request(request, { headers }));
  };
});
afterEach(() => {
  globalThis.fetch = realFetch;
});

describe('체크아웃 폼 — 빈 제출 포커스', () => {
  it('빈 채로 [결제하기]를 누르면 첫 오류 칸(예/아니오 옵션)으로 포커스가 간다 — 둘째 칸(주관식)이 아니라', async () => {
    // Given: 옵션 두 개(예/아니오 "뒤풀이 참석" → 주관식 "응원하는 멤버")가 붙은 유료 티켓 체크아웃
    const { user } = renderWithProviders(
      <CheckoutView
        eventId={101}
        params={{ ticketItemId: CHECKOUT_TICKET.paidWithOptions, quantity: 1 }}
      />,
    );
    const submit = await screen.findByRole('button', { name: '결제하기' });

    // When: 아무것도 고르지 않고 제출
    await user.click(submit);

    // Then: 첫 오류인 예/아니오 묶음의 버튼에 포커스
    const group = await screen.findByRole('radiogroup', { name: '뒤풀이 참석' });
    await waitFor(() => expect(group.contains(document.activeElement)).toBe(true));
    expect(within(group).getAllByRole('radio')).toContain(document.activeElement);
  });

  it('개별 옵션(동일 적용 끔)에서도 첫 티켓의 첫 오류 칸으로 — 결제방식이 아니라', async () => {
    // Given: 2매, "모든 티켓에 동일 옵션 적용"을 꺼 티켓마다 옵션 칸이 펼쳐진 상태
    const { user } = renderWithProviders(
      <CheckoutView
        eventId={101}
        params={{ ticketItemId: CHECKOUT_TICKET.paidWithOptions, quantity: 2 }}
      />,
    );
    const same = await screen.findByRole('checkbox', { name: '모든 티켓에 동일 옵션 적용' });
    await user.click(same);
    await waitFor(() =>
      expect(screen.getAllByRole('radiogroup', { name: '뒤풀이 참석' })).toHaveLength(2),
    );

    // When: 아무것도 고르지 않고 제출
    await user.click(screen.getByRole('button', { name: '결제하기' }));

    // Then: 1번 티켓의 예/아니오 묶음으로
    const [first] = screen.getAllByRole('radiogroup', { name: '뒤풀이 참석' });
    await waitFor(() => expect(first!.contains(document.activeElement)).toBe(true));
  });
});
