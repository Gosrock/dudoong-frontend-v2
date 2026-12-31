import { act, screen, waitFor, within } from '@testing-library/react';
import { delay, http } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CHECKOUT_TICKET } from '@/api/__mocks__/fixtures/order';
import { mockOrderCount, orderHandlers } from '@/api/__mocks__/order.handlers';
import { server } from '@/api/__mocks__/server';
import { checkoutQuery } from '@/api/order/queries';
import { errorToast } from '@/test/error-toast';
import { renderWithProviders } from '@/test/render';
import { toast } from '@/ui/components/Toast/Toast';
import { OVERLAY_EXIT_MS } from '@/ui/hooks/useOnExited';

import { CheckoutView } from '../CheckoutView';
import { ORDER_UNCERTAIN } from '../model/checkout-errors';
import { DUDOONG_NOTICE_ITEMS } from '../model/refund-policy';

const router = { replace: vi.fn(), push: vi.fn(), back: vi.fn(), prefetch: vi.fn() };
vi.mock('next/navigation', () => ({
  useRouter: () => router,
  usePathname: () => '/events/101/checkout',
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('@/ui/components/Toast/Toast', () => ({ toast: vi.fn(), ToastBottomArea: () => null }));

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
  router.replace.mockReset();
  vi.mocked(toast).mockReset();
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

describe('체크아웃 폼 — 접힌 자리의 첫 오류로 첫 클릭에 이동', () => {
  const ticketRow = (n: number) => screen.getByRole('button', { name: new RegExp(`\\(${n}/2\\)`) });

  /** 2매 · 개별 옵션으로 바꿔 두 티켓이 모두 펼쳐진 상태 */
  async function openIndividual() {
    const view = renderWithProviders(
      <CheckoutView
        eventId={101}
        params={{ ticketItemId: CHECKOUT_TICKET.paidWithOptions, quantity: 2 }}
      />,
    );
    await view.user.click(
      await screen.findByRole('checkbox', { name: '모든 티켓에 동일 옵션 적용' }),
    );
    await waitFor(() =>
      expect(screen.getAllByRole('radiogroup', { name: '뒤풀이 참석' })).toHaveLength(2),
    );
    return view;
  }

  it('티켓을 모두 접고 내면 1번 티켓이 펼쳐지고 그 첫 빈 옵션으로 간다', async () => {
    const { user } = await openIndividual();
    await user.click(ticketRow(1));
    await user.click(ticketRow(2));
    expect(screen.queryByRole('radiogroup', { name: '뒤풀이 참석' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '결제하기' }));

    const group = await screen.findByRole('radiogroup', { name: '뒤풀이 참석' });
    await waitFor(() => expect(group.contains(document.activeElement)).toBe(true));
    expect(ticketRow(1)).toHaveAttribute('aria-expanded', 'true');
    expect(ticketRow(2)).toHaveAttribute('aria-expanded', 'false');
  });

  it('2번 티켓만 비었으면 접힌 2번 티켓이 펼쳐지고 그 빈 옵션으로 간다', async () => {
    const { user } = await openIndividual();
    const [first] = screen.getAllByRole('radiogroup', { name: '뒤풀이 참석' });
    await user.click(within(first!).getByRole('radio', { name: '아니오' }));
    await user.type(screen.getAllByRole('textbox', { name: '응원하는 멤버' })[0]!, '드럼');
    await user.click(ticketRow(1));
    await user.click(ticketRow(2));

    await user.click(screen.getByRole('button', { name: '결제하기' }));

    const group = await screen.findByRole('radiogroup', { name: '뒤풀이 참석' });
    await waitFor(() => expect(group.contains(document.activeElement)).toBe(true));
    expect(ticketRow(1)).toHaveAttribute('aria-expanded', 'false');
    expect(ticketRow(2)).toHaveAttribute('aria-expanded', 'true');
  });

  it('동일 옵션에서 1번 티켓을 접고 내도 펼쳐지고 첫 빈 옵션으로 간다', async () => {
    const { user } = renderWithProviders(
      <CheckoutView
        eventId={101}
        params={{ ticketItemId: CHECKOUT_TICKET.paidWithOptions, quantity: 2 }}
      />,
    );
    await user.click(await screen.findByRole('button', { name: /\(1\/2\)/ }));
    expect(screen.queryByRole('radiogroup', { name: '뒤풀이 참석' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '결제하기' }));

    const group = await screen.findByRole('radiogroup', { name: '뒤풀이 참석' });
    await waitFor(() => expect(group.contains(document.activeElement)).toBe(true));
  });

  it('무옵션이면 결제방식으로 간다', async () => {
    const { user } = renderWithProviders(
      <CheckoutView
        eventId={101}
        params={{ ticketItemId: CHECKOUT_TICKET.paidNoOptions, quantity: 2 }}
      />,
    );
    await user.click(await screen.findByRole('button', { name: '결제하기' }));
    await waitFor(() => expect(screen.getByRole('radio', { name: '토스간편송금' })).toHaveFocus());
  });

  it('PC에서 판매정보 패널을 접고 내면 패널이 펼쳐지고 첫 동의 칸으로 간다', async () => {
    const realMatchMedia = window.matchMedia;
    window.matchMedia = ((query: string) => ({
      matches: /min-width/.test(query),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
    })) as unknown as typeof window.matchMedia;
    try {
      const { user } = renderWithProviders(
        <CheckoutView
          eventId={101}
          params={{ ticketItemId: CHECKOUT_TICKET.paidNoOptions, quantity: 1 }}
        />,
      );
      await user.click(await screen.findByRole('radio', { name: '계좌이체' }));
      const head = screen.getByRole('button', { name: '판매정보' });
      await user.click(head);
      expect(head).toHaveAttribute('aria-expanded', 'false');

      await user.click(screen.getByRole('button', { name: '결제하기' }));

      await waitFor(() => expect(head).toHaveAttribute('aria-expanded', 'true'));
      await waitFor(() =>
        expect(
          screen.getByRole('checkbox', { name: /호스트에게 개인정보 제공 동의/ }),
        ).toHaveFocus(),
      );
    } finally {
      window.matchMedia = realMatchMedia;
    }
  });
});

describe('체크아웃 폼 — 예매정보(Design Sync #694 · #695 · #696)', () => {
  const ticketButtons = () => screen.queryAllByRole('button', { name: /\(\d\/2\)/ });

  it('무옵션이면 예매자명 · 승인방식은 한 번만, 티켓 줄은 펼침 없이 이름과 번호만', async () => {
    renderWithProviders(
      <CheckoutView
        eventId={101}
        params={{ ticketItemId: CHECKOUT_TICKET.paidNoOptions, quantity: 2 }}
      />,
    );
    await screen.findByRole('button', { name: '결제하기' });
    expect(screen.getAllByText('예매자명')).toHaveLength(1);
    expect(screen.getAllByText('승인방식')).toHaveLength(1);
    expect(screen.getByText('(1/2)')).toBeInTheDocument();
    expect(screen.getByText('(2/2)')).toBeInTheDocument();
    expect(ticketButtons()).toHaveLength(0);
  });

  it('동일 옵션이면 1번 티켓만, 끄면 모든 티켓이 펼침 줄이다', async () => {
    const { user } = renderWithProviders(
      <CheckoutView
        eventId={101}
        params={{ ticketItemId: CHECKOUT_TICKET.paidWithOptions, quantity: 2 }}
      />,
    );
    const same = await screen.findByRole('checkbox', { name: '모든 티켓에 동일 옵션 적용' });
    expect(ticketButtons()).toHaveLength(1);
    await user.click(same);
    await waitFor(() => expect(ticketButtons()).toHaveLength(2));
    expect(screen.getAllByText('예매자명')).toHaveLength(1);
  });
});

/** 유료 · 옵션 두 개짜리 체크아웃을 열고 모두 채운다 */
async function openFilled() {
  const view = renderWithProviders(
    <CheckoutView
      eventId={101}
      params={{ ticketItemId: CHECKOUT_TICKET.paidWithOptions, quantity: 1 }}
    />,
  );
  await screen.findByRole('button', { name: '결제하기' });
  return view;
}
async function fillAll(user: Awaited<ReturnType<typeof openFilled>>['user']) {
  const group = screen.getByRole('radiogroup', { name: '뒤풀이 참석' });
  await user.click(within(group).getByRole('radio', { name: '예' }));
  await user.type(screen.getByRole('textbox', { name: '응원하는 멤버' }), '드럼');
  await user.click(screen.getByRole('radio', { name: '계좌이체' }));
  await user.click(screen.getByRole('checkbox', { name: /환불\/취소 규정/ }));
  await user.click(screen.getByRole('checkbox', { name: /호스트에게 개인정보 제공 동의/ }));
}
async function order(user: Awaited<ReturnType<typeof openFilled>>['user']) {
  await user.click(screen.getByRole('button', { name: '결제하기' }));
  await user.click(await screen.findByRole('button', { name: '입금완료' }));
}
const soldOut = () => orderHandlers.checkoutWith({ remaining: 0, isSoldOut: true });

describe('체크아웃 폼 — 전수 리뷰 3-2 ~ 3-5(2026-12-24)', () => {
  it('3-4: 빈 제출 뒤 칸을 채우면 그 칸의 오류가 바로 사라진다', async () => {
    const { user, container } = await openFilled();
    await user.click(screen.getByRole('button', { name: '결제하기' }));
    await waitFor(() =>
      expect(container.querySelectorAll('[aria-invalid="true"]')).toHaveLength(5),
    );
    await user.type(screen.getByRole('textbox', { name: '응원하는 멤버' }), '드럼');
    await waitFor(() =>
      expect(container.querySelectorAll('[aria-invalid="true"]')).toHaveLength(4),
    );
    await user.clear(screen.getByRole('textbox', { name: '응원하는 멤버' }));
    await fillAll(user);
    await waitFor(() =>
      expect(container.querySelectorAll('[aria-invalid="true"]')).toHaveLength(0),
    );
  });

  it('3-2 · 3-3: 응답이 끊기면 칸만 잠기고, 매진으로 다시 읽어도 [결제하기]를 다시 누르면 확인 창 없이 앞 주문을 받는다', async () => {
    server.use(...orderHandlers.createLosesResponseOnce());
    const { user, queryClient } = await openFilled();
    await fillAll(user);
    const before = mockOrderCount();
    await order(user);
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
    expect(errorToast).toHaveBeenCalledWith(ORDER_UNCERTAIN, 'mutation:NETWORK');

    expect(screen.getByRole('textbox', { name: '응원하는 멤버' })).toBeDisabled();
    // 고른 답은 보이되 바뀌지 않는다
    const answer = within(screen.getByRole('radiogroup', { name: '뒤풀이 참석' }));
    expect(answer.getByRole('radio', { name: '아니오' })).toBeDisabled();
    await user.click(answer.getByRole('radio', { name: '예' }));
    expect(answer.getByRole('radio', { name: '예' })).toBeChecked();
    for (const group of screen.getAllByRole('radiogroup')) {
      expect(group).toHaveAttribute('aria-readonly', 'true');
    }
    for (const box of screen.getAllByRole('checkbox')) expect(box).toBeDisabled();
    expect(screen.getByRole('button', { name: '결제하기' })).toBeEnabled();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    server.use(...soldOut());
    await act(async () => {
      await queryClient.fetchQuery({
        ...checkoutQuery(101, CHECKOUT_TICKET.paidWithOptions),
        staleTime: 0,
      });
    });
    expect(router.replace).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: '결제하기' }));
    await waitFor(() =>
      expect(router.replace).toHaveBeenCalledWith(expect.stringMatching(/created=1$/)),
    );
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(mockOrderCount()).toBe(before + 1);
  });

  it('결과를 모르는 채 오래 떠나 결제 화면 캐시가 지워져도 보낸 주문이 남아 다시 보낼 수 있다', async () => {
    server.use(...orderHandlers.createLosesResponseOnce());
    const { user, queryClient, rerender } = await openFilled();
    await fillAll(user);
    await order(user);
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());

    // gcTime이 지나 지워진 뒤 다시 그려진다 — 다시 읽기도 실패한다
    server.use(...orderHandlers.checkoutNotFound);
    await act(async () => {
      queryClient.removeQueries({
        queryKey: checkoutQuery(101, CHECKOUT_TICKET.paidWithOptions).queryKey,
      });
      rerender(
        <CheckoutView
          eventId={101}
          params={{ ticketItemId: CHECKOUT_TICKET.paidWithOptions, quantity: 1 }}
        />,
      );
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
    expect(router.replace).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: '결제하기' }));
    await waitFor(() =>
      expect(router.replace).toHaveBeenCalledWith(expect.stringMatching(/created=1$/)),
    );
  });

  it('3-5: 주문하는 순간 매진이면 토스트를 남기고 공연 상세로 간다', async () => {
    server.use(...orderHandlers.createFails('Ticket_Item_400_1'));
    const { user } = await openFilled();
    await fillAll(user);
    server.use(...soldOut());
    await order(user);
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/events/101'));
    expect(toast).toHaveBeenCalledWith('지금은 이 티켓을 구매할 수 없어요.', {
      id: 'checkout:unavailable',
    });
  });
});

describe('체크아웃 폼 — 두둥티켓 고지는 판매정보 동의에서(#682 · #584 3번)', () => {
  const open = (ticketItemId: number) =>
    renderWithProviders(<CheckoutView eventId={101} params={{ ticketItemId, quantity: 1 }} />);
  const refund = () => screen.getByRole('checkbox', { name: /환불\/취소 규정/ });
  const host = () => screen.getByRole('checkbox', { name: /호스트에게 개인정보 제공 동의/ });

  it('두둥티켓은 모두 접힌 채로도 세 가지가 보인다', async () => {
    open(CHECKOUT_TICKET.paidNoOptions);
    await screen.findByRole('button', { name: '결제하기' });
    expect(
      screen.getByRole('button', { name: 'DUDOONG 구매 및 환불/취소 규정 내용' }),
    ).toHaveAttribute('aria-expanded', 'false');
    for (const item of DUDOONG_NOTICE_ITEMS) expect(screen.getByText(item)).toBeVisible();
  });

  it('무료 티켓에는 없다', async () => {
    open(CHECKOUT_TICKET.freeFcfs);
    await screen.findByRole('button', { name: '신청하기' });
    for (const item of DUDOONG_NOTICE_ITEMS)
      expect(screen.queryByText(item)).not.toBeInTheDocument();
  });

  it('동의하지 않으면 확인 창이 열리지 않고, 동의하면 창에 체크 없이 바로 주문한다', async () => {
    const { user } = open(CHECKOUT_TICKET.paidNoOptions);
    await user.click(await screen.findByRole('radio', { name: '계좌이체' }));
    await user.click(host());
    await user.click(screen.getByRole('button', { name: '결제하기' }));
    expect(await screen.findByText('환불 규정에 동의해 주세요')).toBeInTheDocument();
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();

    await user.click(refund());
    await user.click(screen.getByRole('button', { name: '결제하기' }));
    const dialog = await screen.findByRole('alertdialog', { name: '주문 완료하기' });
    expect(within(dialog).queryByRole('checkbox')).not.toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: '입금완료' }));
    await waitFor(() =>
      expect(router.replace).toHaveBeenCalledWith(expect.stringMatching(/created=1$/)),
    );
  });

  it('로그인을 확인하는 동안 버튼은 로딩이고, 두 번 눌러도 확인 창은 하나다(#783)', async () => {
    let checks = 0;
    const { user } = open(CHECKOUT_TICKET.paidNoOptions);
    await user.click(await screen.findByRole('radio', { name: '계좌이체' }));
    await user.click(host());
    await user.click(refund());
    server.use(
      http.get('*/api/v2/me', async () => {
        checks += 1;
        await delay(150);
        return undefined;
      }),
    );
    const cta = screen.getByRole('button', { name: '결제하기' });
    act(() => {
      cta.click();
      cta.click();
    });
    await waitFor(() => expect(cta).toHaveAttribute('aria-busy', 'true'));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(await screen.findAllByRole('alertdialog', { name: '주문 완료하기' })).toHaveLength(1);
    expect(checks).toBe(1);
  });

  it('서버가 동의를 거절하면 창이 닫히고 풀린 판매정보 체크로 돌아간다', async () => {
    server.use(...orderHandlers.createFails('Agreement_400_1'));
    const { user } = open(CHECKOUT_TICKET.paidNoOptions);
    await user.click(await screen.findByRole('radio', { name: '계좌이체' }));
    await user.click(host());
    await user.click(refund());
    await order(user);
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
    await waitFor(() => expect(host()).toHaveFocus());
    expect(host()).not.toBeChecked();
    expect(refund()).not.toBeChecked();
    // 다시 체크하면 칸 오류가 사라진다
    await user.click(host());
    await user.click(refund());
    await waitFor(() => expect(refund()).not.toHaveAttribute('aria-invalid'));
    expect(host()).not.toHaveAttribute('aria-invalid');
  });

  it('거절 뒤 다시 체크하고 확인 창을 그냥 닫으면 동의 칸으로 다시 끌고 가지 않는다', async () => {
    server.use(...orderHandlers.createFails('Agreement_400_1'));
    const { user } = open(CHECKOUT_TICKET.paidNoOptions);
    await user.click(await screen.findByRole('radio', { name: '계좌이체' }));
    await user.click(host());
    await user.click(refund());
    await order(user);
    await waitFor(() => expect(host()).toHaveFocus());

    await user.click(host());
    await user.click(refund());
    await user.click(screen.getByRole('button', { name: '결제하기' }));
    await screen.findByRole('alertdialog', { name: '주문 완료하기' });
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
    // 포커스를 옮기는 타이머(`OVERLAY_EXIT_MS`)가 돌고도 남을 만큼 기다린다
    await new Promise((resolve) => setTimeout(resolve, OVERLAY_EXIT_MS + 150));
    expect(host()).not.toHaveFocus();
  });
});
