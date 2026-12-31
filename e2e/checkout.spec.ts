import type { Page, Request } from '@playwright/test';
import { http } from 'msw';

import { saveStoredEvent, storedEvent } from '@/api/__mocks__/event-store';
import { CHECKOUT_TICKET } from '@/api/__mocks__/fixtures/order';
import { resetHostingStore } from '@/api/__mocks__/hosting.handlers';
import { orderHandlers, resetOrderStore } from '@/api/__mocks__/order.handlers';
import { errors } from '@/api/__mocks__/respond';
import { AGREEMENT_VERSION } from '@/api/shared/agreement';
import { checkoutHref } from '@/features/audience/checkout/model/checkout-params';
import { DUDOONG_NOTICE_ITEMS } from '@/features/audience/checkout/model/refund-policy';

import { setMockSession } from './support/auth';
import { expect, test } from './support/fixtures';

/**
 * P7 라우트 로직 — 체크아웃(보호)과 주문 완료 주소. 화면 모양·흐름은 QA `checkout`(P7-V)이 본다.
 * 상세 화면의 [티켓 구매하기] 연결은 P6-V라, 여기서는 상세가 만드는 것과 같은 주소(`checkoutHref`)로 들어간다.
 */
const href = checkoutHref(101, { ticketItemId: CHECKOUT_TICKET.paidWithOptions, quantity: 2 });

test('상세 → 결제: 본문이 비지 않고, PC에서는 공연 요약이 같은 자리에 있다', async ({ page }) => {
  await setMockSession(page, 'loggedIn');
  await page.goto('/events/101');
  const buy = page.getByRole('button', { name: '티켓 구매하기' }).locator('visible=true').last();
  const mobile = (page.viewportSize()?.width ?? 0) < 1024;
  if (mobile) await buy.click();
  // 고르면 결제 화면의 뼈대를 미리 받는다(EventDetailView) — 응답을 읽은 뒤 이어 받는 JS까지 끝나야 바로 그려진다
  // 세기 전에 이미 받던 스크립트가 끝나는 것은 세지 않는다 — 숫자로 빼면 -1이 되어 0에 닿지 않는다(main 53014720791)
  let started = 0;
  const loading = new Set<Request>();
  page.on('request', (r) => {
    if (r.resourceType() !== 'script') return;
    started += 1;
    loading.add(r);
  });
  const done = (r: Request) => void loading.delete(r);
  page.on('requestfinished', done);
  page.on('requestfailed', done);
  const shell = page.waitForResponse(
    (r) =>
      r.url().includes('/checkout') &&
      (r.request().headers()['next-router-segment-prefetch'] ?? '').endsWith('__PAGE__'),
  );
  await page
    .getByRole('button', { name: /일반 예매/ })
    .locator('visible=true')
    .last()
    .click();
  await (await shell).finished();
  await expect.poll(() => started > 0 && loading.size === 0).toBe(true);
  await expect(page.getByRole('dialog')).toHaveCount(0);

  // 화면에 그려진 프레임마다 공연 제목 자리를 적는다
  await page.evaluate(() => {
    const frames: { checkout: boolean; at: string | null }[] = [];
    Object.assign(window, { __frames: frames });
    const tick = () => {
      const title = [...document.querySelectorAll('main *')].find(
        (el) =>
          el.children.length === 0 &&
          el.textContent === '고스락 제37회 정기공연' &&
          el.getBoundingClientRect().height > 0,
      );
      const rect = title?.getBoundingClientRect();
      frames.push({
        checkout: location.pathname.endsWith('/checkout'),
        at: rect ? `${Math.round(rect.x)},${Math.round(rect.y)}` : null,
      });
      requestAnimationFrame(tick);
    };
    tick();
  });
  await buy.click();
  await expect(page.getByText('예매정보', { exact: true })).toBeVisible();
  const frames = await page.evaluate(
    () => (window as unknown as { __frames: { checkout: boolean; at: string | null }[] }).__frames,
  );
  const before = frames.filter((f) => !f.checkout).map((f) => f.at);
  const after = new Set(frames.filter((f) => f.checkout).map((f) => f.at));
  expect([...after]).toHaveLength(1);
  expect([...after][0]).not.toBeNull();
  if (!mobile) expect([...after][0]).toBe(before[0]);
});

test.describe('체크아웃 → 주문 완료', () => {
  test('로그인 상태에서 선택 쿼리로 들어와 제출하면 완료 주소로 replace되고, 새로고침해도 같은 주문(G11/O-3 재조회)', async ({
    page,
    mockApi,
  }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto(href);

    await expect(page.getByRole('button', { name: /일반 예매.*\(1\/2\)/ })).toBeVisible();
    // 동일 옵션이면 2번째 티켓부터는 펼칠 것이 없어 버튼이 아니다(Design Sync #695)
    await expect(page.getByText('(2/2)', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: /\(2\/2\)/ })).toHaveCount(0);
    await page
      .getByRole('radiogroup', { name: /뒤풀이 참석/ })
      .getByRole('radio', { name: '예' })
      .click();
    await page.getByRole('textbox', { name: '응원하는 멤버' }).fill('보컬');
    // 결제방식은 처음에 아무것도 고르지 않는다(GUI 564:4156 — 2026-12-06)
    await page.getByRole('radio', { name: '계좌이체' }).click();
    await page.getByRole('checkbox', { name: /환불\/취소 규정/ }).click();
    await page.getByRole('checkbox', { name: '(필수) 호스트에게 개인정보 제공 동의' }).click();
    // (15,000 + 10,000) × 2
    await expect(page.getByTestId('checkout-amount')).toHaveText('50,000 원');

    await page.getByRole('button', { name: '결제하기' }).click();
    const post = page.waitForRequest(
      (r) => r.method() === 'POST' && r.url().endsWith('/api/v2/me/orders'),
    );
    await page
      .getByRole('alertdialog', { name: '주문 완료하기' })
      .getByRole('button', { name: '입금완료' })
      .click();
    // 주문 시도마다 Idempotency-Key(#923 — 영문·숫자·_·- 8~64자)
    expect((await post).headers()['idempotency-key']).toMatch(/^[A-Za-z0-9_-]{8,64}$/);

    await expect(page).toHaveURL(/\/orders\/mock-order-[^/?]+\?created=1$/);
    await expect(page.getByRole('heading', { name: '주문 접수 완료!' })).toBeVisible();
    // Q252(사용자 결정 2026-11-22 "디자인대로") — 완료 화면에는 입금 안내(계좌 · 금액 · 토스)가 없다. 계좌 · 금액은 주문상세
    await expect(page.getByTestId('deposit-guide')).toHaveCount(0);
    await expect(page.getByTestId('toss-link')).toHaveCount(0);
    await expect(page.getByTestId('order-result')).toHaveAttribute(
      'data-kind',
      'AWAITING_DEPOSIT_APPROVAL',
    );

    const orderPath = new URL(page.url()).pathname;
    // 생성 응답을 캐시에 넣었으므로 완료 화면은 O-3을 부르지 않는다
    expect(mockApi.calls().filter((c) => c.path.startsWith(`/api/v2/me${orderPath}`))).toEqual([]);
    // 주문 요청은 한 번
    expect(
      mockApi.calls().filter((c) => c.method === 'POST' && c.path === '/api/v2/me/orders'),
    ).toHaveLength(1);

    await page.reload();
    await expect(page.getByRole('heading', { name: '주문 접수 완료!' })).toBeVisible();
    await expect(page.getByTestId('order-result')).toHaveAttribute(
      'data-kind',
      'AWAITING_DEPOSIT_APPROVAL',
    );
    // 새로고침해도 완료 화면에 입금 안내는 없다(Q252)
    await expect(page.getByTestId('deposit-guide')).toHaveCount(0);
    const reads = mockApi.calls().filter((c) => c.path === `/api/v2/me${orderPath}`);
    expect(reads.map((c) => [c.from, c.status])).toEqual([['browser', 200]]);

    // 뒤로가기로 체크아웃에 돌아오지 않는다(replace)
    await page.goBack();
    await expect(page).not.toHaveURL(/\/checkout/);

    // 입금할 길은 주문상세에 남는다 — 결제정보에 계좌 · 금액(Q252)
    await page.goto(orderPath);
    const paymentInfo = page.getByRole('region', { name: '결제정보' });
    await expect(paymentInfo.getByText('110-123-456789')).toBeVisible();
    await expect(page.getByTestId('order-amount')).toHaveText('50,000원');
  });

  test('비로그인이면 로그인으로 가고, 돌아올 곳에 티켓·수량 쿼리가 남는다', async ({ page }) => {
    await setMockSession(page, 'anonymous');
    await page.goto(href);
    await expect(page).toHaveURL(/\/login\?redirect=/);
    const redirect = new URL(page.url()).searchParams.get('redirect');
    expect(redirect).toBe(href);
  });

  test('주소의 선택이 틀리면 공연 상세로 돌려보낸다(체크아웃 조회 없음)', async ({
    page,
    mockApi,
  }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto('/events/101/checkout?ticketItemId=501&quantity=0');
    await expect(page).toHaveURL(/\/events\/101$/);
    expect(mockApi.calls().filter((c) => c.path.includes('/checkout'))).toEqual([]);
  });

  test('판매 중이 아닌 티켓(O-0 404)이면 공연 상세로 돌려보낸다', async ({ page, mockApi }) => {
    mockApi.use(...orderHandlers.checkoutNotFound);
    await setMockSession(page, 'loggedIn');
    await page.goto(href);
    await expect(page).toHaveURL(/\/events\/101$/);
  });

  test('없는(남의) 주문 주소는 찾을 수 없음', async ({ page }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto('/orders/mock-order-missing?created=1');
    await expect(page.getByText('주문을 찾을 수 없어요')).toBeVisible();
  });

  test('공연 상세 시트에서 체크아웃으로 가면 시트(role=dialog)가 DOM에 남지 않는다(이슈 #92-9)', async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', '바텀시트는 모바일');
    await setMockSession(page, 'loggedIn');
    await page.goto('/events/101');
    await page.getByRole('button', { name: '티켓 구매하기' }).locator('visible=true').click();
    const sheet = page.getByRole('dialog', { name: '티켓 종류' });
    await expect(sheet).toBeVisible();
    await sheet
      .getByRole('listitem')
      .getByRole('button', { name: /일반 예매/ })
      .click();
    // 고르면 시트가 바로 닫힌다(#386 — 시트에 버튼 줄 없음) — 그다음 하단 버튼이 체크아웃으로(#347)
    await expect(sheet).toBeHidden();
    await page.getByRole('button', { name: '티켓 구매하기' }).locator('visible=true').click();
    await expect(page).toHaveURL(/\/events\/101\/checkout\?ticketItemId=501&quantity=1/);
    await expect(page.getByRole('button', { name: '결제하기' })).toBeVisible();
    // 숨은 화면(Activity) 안의 것까지 — getByRole은 숨은 요소를 세지 않아 속성으로 센다
    await expect(page.locator('[role="dialog"]')).toHaveCount(0);

    // 뒤로가면 상세가 시트 없이 돌아온다
    await page.goBack();
    await expect(page).toHaveURL(/\/events\/101$/);
    await expect(page.locator('[role="dialog"]')).toHaveCount(0);
  });

  test('동의 강제 백엔드(Agreement_400_1): 거절되면 동의가 풀리고 다시 체크해 주문한다 — 본문에 호스트 제공 동의·두둥티켓 고지 확인', async ({
    page,
    mockApi,
  }) => {
    let rejected = false;
    mockApi.use(
      http.post('*/api/v2/me/orders', ({ request }) => {
        if (rejected) return undefined;
        rejected = true;
        return errors.agreementRequired(request);
      }),
      ...orderHandlers.agreementEnforced,
    );
    await setMockSession(page, 'loggedIn');
    await page.goto(
      checkoutHref(101, { ticketItemId: CHECKOUT_TICKET.paidNoOptions, quantity: 1 }),
    );
    const host = page.getByRole('checkbox', { name: '(필수) 호스트에게 개인정보 제공 동의' });
    const dialog = page.getByRole('alertdialog', { name: '주문 완료하기' });
    const refund = page.getByRole('checkbox', { name: /환불\/취소 규정/ });
    // 결제방식은 처음에 아무것도 고르지 않는다(GUI 564:4156 — 2026-12-06)
    await page.getByRole('radio', { name: '계좌이체' }).click();
    // 두둥티켓 고지 세 가지는 접힌 채로도 보인다(#584 3번) — 동의 전에는 확인 창이 열리지 않는다
    for (const item of DUDOONG_NOTICE_ITEMS) await expect(page.getByText(item)).toBeVisible();
    await host.click();
    await page.getByRole('button', { name: '결제하기' }).click();
    await expect(page.getByText('환불 규정에 동의해 주세요')).toBeVisible();
    await expect(dialog).toHaveCount(0);
    await refund.click();
    await page.getByRole('button', { name: '결제하기' }).click();
    await expect(dialog.getByRole('checkbox')).toHaveCount(0);
    await dialog.getByRole('button', { name: '입금완료' }).click();

    await expect(page.getByText('필수 항목을 확인하고 동의해 주세요.')).toBeVisible();
    await expect(dialog).toHaveCount(0);
    await expect(host).not.toBeChecked();
    await expect(refund).not.toBeChecked();
    await expect(host).toBeFocused();
    await expect(host).toBeInViewport();
    await expect(page).toHaveURL(/\/checkout\?/);

    await host.click();
    await refund.click();
    await page.getByRole('button', { name: '결제하기' }).click();
    const post = page.waitForRequest(
      (r) => r.method() === 'POST' && r.url().endsWith('/api/v2/me/orders'),
    );
    await dialog.getByRole('button', { name: '입금완료' }).click();
    expect((await post).postDataJSON()).toMatchObject({
      hostProvisionAgreed: true,
      dudoongTicketNoticeConfirmed: true,
      agreementVersion: AGREEMENT_VERSION,
    });
    await expect(page).toHaveURL(/\/orders\/mock-order-[^/?]+\?created=1$/);
  });
});

/** 옵션 · 결제방식 · 동의를 모두 채운다(501 — 1매) */
async function fillAll(page: Page) {
  await page
    .getByRole('radiogroup', { name: /뒤풀이 참석/ })
    .getByRole('radio', { name: '예' })
    .click();
  await page.getByRole('textbox', { name: '응원하는 멤버' }).fill('드럼');
  await page.getByRole('radio', { name: '계좌이체' }).click();
  await page.getByRole('checkbox', { name: /환불\/취소 규정/ }).click();
  await page.getByRole('checkbox', { name: '(필수) 호스트에게 개인정보 제공 동의' }).click();
}
async function order(page: Page) {
  await page.getByRole('button', { name: '결제하기' }).click();
  const dialog = page.getByRole('alertdialog', { name: '주문 완료하기' });
  await dialog.getByRole('button', { name: '입금완료' }).click();
}
/** 다른 앱에 갔다 옴 — 창에 돌아오면 조회를 다시 읽는다 */
const comeBack = (page: Page) =>
  page.evaluate(() => window.dispatchEvent(new Event('visibilitychange')));

test.describe('결과를 모르는 주문 · 폼 오류(전수 리뷰 3-2 ~ 3-5, 2026-12-24)', () => {
  const one = checkoutHref(101, { ticketItemId: CHECKOUT_TICKET.paidWithOptions, quantity: 1 });
  const soldOut = orderHandlers.checkoutWith({ remaining: 0, isSoldOut: true });

  test('응답이 끊기면 칸이 잠기고, 매진으로 바뀐 채 돌아와도 [결제하기]를 다시 누르면 확인 창 없이 같은 키 · 같은 내용으로 완료한다', async ({
    page,
    mockApi,
  }) => {
    const sent: { key?: string; body: string | null }[] = [];
    await page.route('**/api/v2/me/orders', async (route) => {
      const request = route.request();
      if (request.method() !== 'POST') return route.fallback();
      sent.push({ key: request.headers()['idempotency-key'], body: request.postData() });
      if (sent.length > 1) return route.fallback();
      await route.fetch();
      await route.abort('connectionreset');
    });
    await setMockSession(page, 'loggedIn');
    await page.goto(one);
    await fillAll(page);
    await order(page);

    await expect(
      page.getByText('주문 결과를 확인하지 못했어요. 다시 눌러도 주문이 중복되지 않아요.'),
    ).toBeVisible();
    await expect(page.getByRole('alertdialog')).toHaveCount(0);
    const cta = page.getByRole('button', { name: '결제하기' });
    await expect(page.getByRole('textbox', { name: '응원하는 멤버' })).toBeDisabled();
    await expect(page.getByRole('radio', { name: '계좌이체' })).toBeChecked();
    await expect(page.getByRole('radio', { name: '토스간편송금' })).toBeDisabled();
    await expect(cta).toBeEnabled();

    // 마지막 재고였다 — 돌아와 다시 읽으면 매진이다
    mockApi.use(...soldOut);
    const reread = page.waitForResponse((r) => r.url().includes('/ticket-items/501/checkout'));
    await comeBack(page);
    await reread;
    await expect(cta).toBeEnabled();
    await expect(page).toHaveURL(/\/checkout\?/);

    await cta.click();
    await expect(page).toHaveURL(/\/orders\/mock-order-[^/?]+\?created=1$/);
    expect(sent).toHaveLength(2);
    expect(sent[1]).toEqual(sent[0]);
  });

  test('금액이 바뀌었으면(Order_400_31) 새 금액과 안내가 보이고 입력은 남는다 — 다시 내면 새 금액으로 주문', async ({
    page,
    mockApi,
  }) => {
    // 앞 테스트의 같은 주문이 10초 안에 있으면 중복으로 보아 금액을 대조하지 않는다
    resetOrderStore();
    // 화면을 연 때는 1,000원 — 그 뒤 실제 가격으로 바뀐다(옵션 +10,000원)
    mockApi.use(...orderHandlers.checkoutWith({ price: 1000 }));
    const bodies: { expectedTotalAmount: number }[] = [];
    page.on('request', (r) => {
      if (r.method() === 'POST' && r.url().endsWith('/api/v2/me/orders'))
        bodies.push(r.postDataJSON() as { expectedTotalAmount: number });
    });
    await setMockSession(page, 'loggedIn');
    await page.goto(one);
    await fillAll(page);
    mockApi.use(...orderHandlers.checkoutWith({}));
    await order(page);

    await expect(
      page.getByText('티켓 금액이 바뀌었어요. 바뀐 금액을 확인하고 다시 주문해 주세요.'),
    ).toBeInViewport();
    await expect(page.getByRole('alertdialog')).toHaveCount(0);
    await expect(page.getByRole('textbox', { name: '응원하는 멤버' })).toHaveValue('드럼');
    await expect(page.getByRole('checkbox', { name: /환불\/취소 규정/ })).toBeChecked();
    expect(bodies).toHaveLength(1);

    await page.getByRole('button', { name: '결제하기' }).click();
    await page.getByRole('button', { name: '입금완료' }).click();
    await expect(page).toHaveURL(/\/orders\/mock-order-[^/?]+\?created=1$/);
    expect(bodies[0]!.expectedTotalAmount).toBe(11_000);
    expect(bodies[1]!.expectedTotalAmount).toBeGreaterThan(11_000);
  });

  test('주문하는 순간 매진이면 공연 상세로 가고 안내가 토스트로 남는다', async ({
    page,
    mockApi,
  }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto(one);
    await fillAll(page);
    mockApi.use(...orderHandlers.createFails('Ticket_Item_400_1'), ...soldOut);
    await order(page);
    await expect(page).toHaveURL(/\/events\/101$/);
    // 숨은 체크아웃(Activity)에도 같은 글자가 남아 있어 토스트만 본다
    await expect(
      page.locator('[data-sonner-toast]', { hasText: '지금은 이 티켓을 구매할 수 없어요.' }),
    ).toBeVisible();
  });

  test('빈 제출 뒤 칸을 채우면 오류가 하나씩 사라진다', async ({ page }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto(one);
    await page.getByRole('button', { name: '결제하기' }).click();
    const invalid = page.locator('[aria-invalid="true"]');
    await expect(invalid).toHaveCount(5);
    await page.getByRole('textbox', { name: '응원하는 멤버' }).fill('드럼');
    await expect(invalid).toHaveCount(4);
    await fillAll(page);
    await expect(invalid).toHaveCount(0);
  });
});

test.describe('빈 제출 — 접힌 자리의 첫 오류로 첫 클릭에 이동', () => {
  const ticketRow = (page: Page, n: number) =>
    page.getByRole('button', { name: new RegExp(`\\(${n}/2\\)`) });
  const party = (page: Page) => page.getByRole('radiogroup', { name: /뒤풀이 참석/ });

  test('개별 옵션에서 티켓을 모두 접고 내면 1번 티켓이 펼쳐지고 첫 빈 옵션으로 간다', async ({
    page,
  }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto(href);
    await page.getByRole('checkbox', { name: '모든 티켓에 동일 옵션 적용' }).click();
    await ticketRow(page, 1).click();
    await ticketRow(page, 2).click();
    await expect(party(page)).toHaveCount(0);

    await page.getByRole('button', { name: '결제하기' }).click();

    await expect(ticketRow(page, 1)).toHaveAttribute('aria-expanded', 'true');
    await expect(ticketRow(page, 2)).toHaveAttribute('aria-expanded', 'false');
    await expect(party(page).getByRole('radio').first()).toBeFocused();
  });

  test('PC에서 판매정보를 접고 내면 패널이 펼쳐지고 첫 동의 칸으로 간다', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await setMockSession(page, 'loggedIn');
    await page.goto(
      checkoutHref(101, { ticketItemId: CHECKOUT_TICKET.paidNoOptions, quantity: 1 }),
    );
    await page.getByRole('radio', { name: '계좌이체' }).click();
    const head = page.getByRole('button', { name: '판매정보' });
    await head.click();
    await expect(head).toHaveAttribute('aria-expanded', 'false');
    // 접으면 내용이 실제로 안 보인다(칸은 그려 둔 채라 `includeHidden`으로 찾는다)
    const hostAgree = page.getByRole('checkbox', {
      name: /개인정보 제공 동의/,
      includeHidden: true,
    });
    await expect(hostAgree).toHaveCount(1);
    await expect(hostAgree).toBeHidden();

    await page.getByRole('button', { name: '결제하기' }).click();

    await expect(head).toHaveAttribute('aria-expanded', 'true');
    await expect(hostAgree).toBeVisible();
    await expect(hostAgree).toBeFocused();
  });
});

test.describe('빈 제출 — 화면 밖 첫 오류 칸으로 스크롤하고 포커스', () => {
  /** 포커스된 칸이 고정 헤더와 하단 바(모바일) 사이에 다 보이는지 */
  const focusedInView = (page: Page) =>
    page.evaluate(() => {
      const { top, bottom } = document.activeElement!.getBoundingClientRect();
      const header = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
      const submit = [...document.querySelectorAll('button[type="submit"]')].at(-1)!;
      const fixed = getComputedStyle(submit.parentElement!).position === 'fixed';
      const end = fixed ? submit.parentElement!.getBoundingClientRect().top : window.innerHeight;
      return top >= header && bottom <= end;
    });
  const submit = (page: Page) => page.getByRole('button', { name: '결제하기' });
  // 작은 휴대폰 — 한 화면에 다 들어오지 않게
  test.beforeEach(async ({ page, isMobile }) => {
    test.skip(!isMobile, '하단 바가 있는 모바일');
    await page.setViewportSize({ width: 375, height: 600 });
    // 포커스를 옮겨도 화면이 따라가지 않는 브라우저 흉내(아이폰 실기기 2026-12-31) — Chromium은 포커스만으로도 스크롤해 줘서 차이가 안 난다
    await page.addInitScript(() => {
      const real = HTMLElement.prototype.focus;
      HTMLElement.prototype.focus = function () {
        real.call(this, { preventScroll: true });
      };
    });
    await setMockSession(page, 'loggedIn');
    await page.goto(
      checkoutHref(101, { ticketItemId: CHECKOUT_TICKET.paidWithOptions, quantity: 1 }),
    );
    await expect(submit(page)).toBeVisible();
  });

  test('맨 아래에서 내면 위쪽 옵션으로, 채울 때마다 다음 빈 칸으로 — 옵션 · 결제방식 · 동의', async ({
    page,
  }) => {
    const toBottom = () => page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const toTop = () => page.evaluate(() => window.scrollTo(0, 0));
    const party = page.getByRole('radiogroup', { name: /뒤풀이 참석/ });
    const member = page.getByRole('textbox', { name: '응원하는 멤버' });

    await toBottom();
    await submit(page).click();
    await expect(party.getByRole('radio').first()).toBeFocused();
    await expect.poll(() => focusedInView(page)).toBe(true);

    await party.getByRole('radio', { name: '예' }).click();
    await toBottom();
    await submit(page).click();
    await expect(member).toBeFocused();
    await expect.poll(() => focusedInView(page)).toBe(true);

    await member.fill('보컬');
    await toTop();
    await submit(page).click();
    await expect(page.getByRole('radio', { name: '토스간편송금' })).toBeFocused();
    await expect.poll(() => focusedInView(page)).toBe(true);

    await page.getByRole('radio', { name: '계좌이체' }).click();
    await toTop();
    await submit(page).click();
    await expect(page.getByRole('checkbox', { name: /개인정보 제공 동의/ })).toBeFocused();
    await expect.poll(() => focusedInView(page)).toBe(true);

    await page.getByRole('checkbox', { name: /개인정보 제공 동의/ }).click();
    await toTop();
    await submit(page).click();
    await expect(page.getByRole('checkbox', { name: /환불\/취소 규정/ })).toBeFocused();
    await expect.poll(() => focusedInView(page)).toBe(true);
  });

  test('움직임 줄이기면 부드럽게 옮기지 않고 바로 간다', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.evaluate(() => {
      const calls: unknown[] = [];
      Object.assign(window, { __scrolls: calls });
      const real = Element.prototype.scrollIntoView;
      Element.prototype.scrollIntoView = function (arg) {
        calls.push(arg);
        real.call(this, arg);
      };
      window.scrollTo(0, document.body.scrollHeight);
    });
    await submit(page).click();
    await expect.poll(() => focusedInView(page)).toBe(true);
    expect(
      await page.evaluate(() => (window as unknown as { __scrolls: unknown[] }).__scrolls),
    ).toEqual([{ behavior: 'auto', block: 'center' }]);
  });
});

test.describe('토스간편송금(Q341)', () => {
  /** 토스 링크를 누른(또는 화면이 저절로 연) 횟수. 가짜 브라우저에는 토스가 없어 이동은 막는다 */
  const tossOpens = (page: Page) =>
    page.evaluate(() => Number(sessionStorage.getItem('test:toss-opens') ?? 0));

  test('주문을 만든 뒤 휴대폰은 토스를 한 번 열고 버튼을 남긴다 · PC는 QR — 새로고침 · 주문상세도 같다', async ({
    page,
    mockApi,
  }, testInfo) => {
    const phone = testInfo.project.name === 'mobile';
    await page.addInitScript(() => {
      document.addEventListener(
        'click',
        (e) => {
          if (!(e.target as Element).closest?.('a[href^="supertoss:"]')) return;
          e.preventDefault();
          const n = Number(sessionStorage.getItem('test:toss-opens') ?? 0);
          sessionStorage.setItem('test:toss-opens', String(n + 1));
        },
        true,
      );
    });
    await setMockSession(page, 'loggedIn');
    await page.goto(
      checkoutHref(101, { ticketItemId: CHECKOUT_TICKET.paidNoOptions, quantity: 2 }),
    );
    await page.getByRole('radio', { name: '토스간편송금' }).click();
    await page.getByRole('checkbox', { name: /환불\/취소 규정/ }).click();
    await page.getByRole('checkbox', { name: '(필수) 호스트에게 개인정보 제공 동의' }).click();
    const amount = (await page.getByTestId('checkout-amount').textContent())!.replace(/\D/g, '');
    await page.getByRole('button', { name: '결제하기' }).click();
    const dialog = page.getByRole('alertdialog', { name: '주문 완료하기' });
    await expect(dialog.getByRole('button', { name: '입금완료' })).toHaveCount(0);
    // 주문 전에는 토스를 열지도, 링크를 보이지도 않는다(B23)
    await expect(page.locator('a[href^="supertoss:"]')).toHaveCount(0);
    expect(await tossOpens(page)).toBe(0);
    await dialog.getByRole('button', { name: '주문하고 토스로 송금하기' }).click();

    await expect(page).toHaveURL(/\/orders\/mock-order-[^/?]+\?created=1$/);
    const expectTransfer = async () => {
      const app = page.getByTestId('toss-link');
      const qr = page.getByTestId('toss-qr');
      await expect(phone ? app : qr).toBeVisible();
      await expect(phone ? qr : app).toHaveCount(0);
      const link = await (phone ? app.getAttribute('href') : qr.getAttribute('data-value'));
      expect(Object.fromEntries(new URL(link!).searchParams)).toEqual({
        bank: '신한',
        accountNo: '110123456789',
        amount,
      });
    };
    await expectTransfer();
    await expect(page.getByTestId('deposit-amount')).toHaveText(
      `${Number(amount).toLocaleString('ko-KR')}원`,
    );
    await expect(page.getByRole('button', { name: '계좌번호 복사' })).toBeVisible();
    expect(await tossOpens(page)).toBe(phone ? 1 : 0);
    expect(
      mockApi.calls().filter((c) => c.method === 'POST' && c.path === '/api/v2/me/orders'),
    ).toHaveLength(1);

    // 토스에 다녀와 탭이 새로 열려도 같은 화면 — 저절로 다시 열지는 않는다
    await page.reload();
    await expectTransfer();
    expect(await tossOpens(page)).toBe(phone ? 1 : 0);

    await page.goto(new URL(page.url()).pathname);
    await expect(page.getByRole('region', { name: '결제정보', exact: true })).toBeVisible();
    await expectTransfer();
    expect(await tossOpens(page)).toBe(phone ? 1 : 0);
  });

  test('창을 좁힌 PC는 폭이 휴대폰이어도 QR이다', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', '마우스가 주 입력인 기기만');
    await page.setViewportSize({ width: 390, height: 844 });
    await setMockSession(page, 'loggedIn');
    await page.goto(
      checkoutHref(101, { ticketItemId: CHECKOUT_TICKET.paidNoOptions, quantity: 1 }),
    );
    await page.getByRole('radio', { name: '토스간편송금' }).click();
    await page.getByRole('checkbox', { name: /환불\/취소 규정/ }).click();
    await page.getByRole('checkbox', { name: '(필수) 호스트에게 개인정보 제공 동의' }).click();
    await page.getByRole('button', { name: '결제하기' }).click();
    await page.getByRole('button', { name: '주문하고 토스로 송금하기' }).click();
    await expect(page.getByTestId('toss-qr')).toBeVisible();
    await expect(page.getByTestId('toss-link')).toHaveCount(0);
  });
});

test.describe('주문하는 사이 로그인이 풀림(#783)', () => {
  const NOT_PLACED = '주문이 아직 접수되지 않았어요. 다시 로그인한 뒤 주문을 마쳐 주세요.';
  const UNKNOWN =
    '주문이 이미 접수됐을 수 있어요. 다시 로그인한 뒤 주문내역에서 먼저 확인해 주세요.';
  const EXPIRED = '로그인이 만료됐어요. 다시 로그인해 주세요.';
  const paid = checkoutHref(101, { ticketItemId: CHECKOUT_TICKET.paidNoOptions, quantity: 2 });
  const isOrder = (c: { method: string; path: string }) =>
    c.method === 'POST' && c.path === '/api/v2/me/orders';

  async function agreeAll(page: Page) {
    await page.getByRole('checkbox', { name: /환불\/취소 규정/ }).click();
    await page.getByRole('checkbox', { name: '(필수) 호스트에게 개인정보 제공 동의' }).click();
  }
  async function openPaid(page: Page, channel: '계좌이체' | '토스간편송금' = '계좌이체') {
    await setMockSession(page, 'loggedIn');
    await page.goto(paid);
    await page.getByRole('radio', { name: channel }).click();
    await agreeAll(page);
  }
  async function login(page: Page) {
    await page.getByRole('button', { name: '카카오 로그인' }).click();
    await page.getByRole('link', { name: '기존 사용자로 로그인', exact: true }).click();
  }

  test('[결제하기] 전에 풀렸으면 계좌를 보이지 않고 로그인으로 — 주문 안내 없음', async ({
    page,
    mockApi,
  }) => {
    await openPaid(page);
    await page.context().clearCookies();
    // 이동하기 직전에 잠깐 열렸다 사라지는 것도 잡는다
    await page.evaluate(() => {
      new MutationObserver(() => {
        if (document.querySelector('[role="alertdialog"]'))
          sessionStorage.setItem('test:dialog', '1');
      }).observe(document.body, { childList: true, subtree: true });
    });
    await page.getByRole('button', { name: '결제하기' }).click();
    await expect(page).toHaveURL(/\/login\/expired\?redirect=[^&]+$/);
    await expect(page.getByText(EXPIRED)).toBeVisible();
    await expect(page.getByText(/^주문이/)).toHaveCount(0);
    expect(await page.evaluate(() => sessionStorage.getItem('test:dialog'))).toBeNull();
    expect(mockApi.calls().filter(isOrder)).toEqual([]);
  });

  for (const [channel, confirm] of [
    ['계좌이체', '입금완료'],
    ['토스간편송금', '주문하고 토스로 송금하기'],
  ] as const) {
    test(`확인 창에서 풀림(${channel}) → 접수되지 않았다는 안내 → 로그인하면 같은 티켓 · 수량의 주문서, 다음 만료에는 안내가 없다`, async ({
      page,
    }) => {
      await openPaid(page, channel);
      await page.getByRole('button', { name: '결제하기' }).click();
      const button = page.getByRole('alertdialog').getByRole('button', { name: confirm });
      await expect(button).toBeVisible();
      await page.context().clearCookies();
      await button.click();
      await expect(page.getByText(NOT_PLACED)).toBeVisible();
      await expect(page.getByText(EXPIRED)).toBeVisible();

      await login(page);
      await expect(page.getByText('(2/2)', { exact: true })).toBeVisible();
      expect(new URL(page.url()).pathname + new URL(page.url()).search).toBe(paid);

      await page.context().clearCookies();
      await page.goto('/mypage');
      await expect(page).toHaveURL(/\/login\/expired\?redirect=%2Fmypage$/);
      await expect(page.getByText(EXPIRED)).toBeVisible();
      await expect(page.getByText(/^주문이/)).toHaveCount(0);
    });
  }

  test('무료 신청도 같은 안내', async ({ page }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto(checkoutHref(101, { ticketItemId: CHECKOUT_TICKET.freeFcfs, quantity: 1 }));
    await agreeAll(page);
    await page.context().clearCookies();
    await page.getByRole('button', { name: '신청하기' }).click();
    await expect(page.getByText(NOT_PLACED)).toBeVisible();
  });

  test('응답이 끊긴 주문을 다시 보내다 풀리면 접수됐을 수 있다고 알리고, 로그인하면 주문내역으로 간다', async ({
    page,
  }) => {
    let posts = 0;
    await page.route('**/api/v2/me/orders', async (route) => {
      if (route.request().method() !== 'POST' || ++posts > 1) return route.fallback();
      await route.fetch();
      await route.abort('connectionreset');
    });
    await openPaid(page);
    await order(page);
    await expect(page.getByText(/^주문 결과를 확인하지 못했어요/)).toBeVisible();
    await expect(page.getByRole('alertdialog')).toHaveCount(0);
    await page.context().clearCookies();
    await page.getByRole('button', { name: '결제하기' }).click();
    await expect(page.getByText(UNKNOWN)).toBeVisible();
    await expect(page.getByText(NOT_PLACED)).toHaveCount(0);
    await login(page);
    await expect(page).toHaveURL(/\/orders$/);
  });

  test('주소의 안내 값은 정해진 코드만 — 다른 글은 뜨지 않는다', async ({ page }) => {
    await page.goto('/login/expired?notice=' + encodeURIComponent('여기로 입금하세요'));
    await expect(page.getByRole('button', { name: '카카오 로그인' })).toBeVisible();
    await expect(page.getByText('여기로 입금하세요')).toHaveCount(0);
  });
});

test.describe('취소된 공연(E-11) — 주문 Event_400_30', () => {
  test.beforeEach(resetHostingStore);
  test.afterEach(resetHostingStore);

  test('그사이 호스트가 공연을 취소했으면 공연 상세로 돌려보내고 안내 — 상세에는 취소 안내, 구매 버튼 없음', async ({
    page,
    mockApi,
  }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto(href);
    await page
      .getByRole('radiogroup', { name: /뒤풀이 참석/ })
      .getByRole('radio', { name: '예' })
      .click();
    await page.getByRole('textbox', { name: '응원하는 멤버' }).fill('보컬');
    // 결제방식은 처음에 아무것도 고르지 않는다(GUI 564:4156 — 2026-12-06)
    await page.getByRole('radio', { name: '계좌이체' }).click();
    await page.getByRole('checkbox', { name: /환불\/취소 규정/ }).click();
    await page.getByRole('checkbox', { name: '(필수) 호스트에게 개인정보 제공 동의' }).click();
    await page.getByRole('button', { name: '결제하기' }).click();
    const dialog = page.getByRole('alertdialog', { name: '주문 완료하기' });
    // 호스트가 공연을 취소한다(E-11 — 상태는 OPEN 그대로, canceledAt만)
    const e = storedEvent(101)!;
    saveStoredEvent({ ...e, canceledAt: '2026.11.07 14:30', cancelReason: '공연장 사정' });
    await dialog.getByRole('button', { name: '입금완료' }).click();

    await expect(page).toHaveURL(/\/events\/101$/);
    await expect(page.getByText('취소된 공연이에요.')).toBeVisible();
    await expect(page.getByTestId('event-canceled')).toBeVisible();
    await expect(page.getByRole('button', { name: '티켓 구매하기' })).toHaveCount(0);
    expect(
      mockApi
        .calls()
        .filter((c) => c.method === 'POST' && c.path === '/api/v2/me/orders')
        .map((c) => c.status),
    ).toEqual([400]);
  });
});
