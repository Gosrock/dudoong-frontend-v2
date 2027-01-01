import { readFileSync } from 'node:fs';

import type { Page } from '@playwright/test';

import { CHECK_IN_TOKEN, GIFT_TOKEN } from '@/api/__mocks__/fixtures/my-ticket';
import { CHECKOUT_TICKET } from '@/api/__mocks__/fixtures/order';
import { MOCK_INVITE_TOKEN } from '@/api/__mocks__/host-store';
import { orderHandlers } from '@/api/__mocks__/order.handlers';
import { isAnalyticsTitle } from '@/utils/analytics/routes';

import { setMockSession } from './support/auth';
import { MOCK_ORIGIN, MOCK_PORT } from './support/env';
import { expect, test } from './support/fixtures';

/**
 * Google Analytics(이슈 #840) — 운영 빌드에서 GA로 나가는 요청을 가로채 본다. **실제 구글로는 아무것도 보내지 않는다.**
 * GA는 운영 도메인에서만 켜지므로 브라우저에게 dudoong.com이 가짜 백엔드라고 알려 준다.
 *
 * 스크립트는 `support/fake-gtag.js`. 진짜 gtag.js로 보려면 받아 둔 파일을 준다(측정 ID를 `G-E2E0000000`으로 바꿔 둘 것):
 * `GTAG_JS=/경로/gtag.js pnpm test:e2e e2e/analytics.spec.ts`
 */
const ORIGIN = `http://dudoong.com:${MOCK_PORT}`;
const GTAG_JS = readFileSync(process.env.GTAG_JS ?? 'e2e/support/fake-gtag.js', 'utf8');
/** 진짜 스크립트는 이벤트를 모았다가 5초쯤 뒤에 보낸다 */
const FLUSH = process.env.GTAG_JS ? 12_000 : 5_000;

const GOOGLE = /^https:\/\/([\w-]+\.)*(google-analytics|googletagmanager|google|doubleclick)\./;

// 브라우저 실행 옵션은 파일 맨 위에서만 줄 수 있다(새 워커)
test.use({
  launchOptions: {
    args: ['--host-resolver-rules=MAP dudoong.com 127.0.0.1'],
  },
});

type Hit = Record<string, string>;

async function catchAnalytics(page: Page) {
  const hits: Hit[] = [];
  const raw: string[] = [];
  const scripts: string[] = [];
  const types: string[] = [];
  await page.context().route(GOOGLE, async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.pathname === '/gtag/js') {
      scripts.push(url.href);
      await route.fulfill({ contentType: 'application/javascript', body: GTAG_JS });
      return;
    }
    types.push(request.resourceType());
    const body = request.postData();
    raw.push(decodeURIComponent(`${url.href}\n${body ?? ''}`));
    for (const line of body ? body.split(/\r?\n/) : ['']) {
      hits.push({
        ...Object.fromEntries(url.searchParams),
        ...Object.fromEntries(new URLSearchParams(line)),
      });
    }
    await route.fulfill({ status: 204, body: '' });
  });
  /** 직접 보낸 `page_view`. 기록 변경 자동 이벤트는 GA 설정에서 끄는 것이라 뺀다 */
  const pageViews = () =>
    hits
      .filter((h) => h.en === 'page_view' && h['ep.auto'] === undefined)
      .map((h) => [h.dl, h.dr].map((u) => (u ?? '').replace(ORIGIN, '')));
  return { hits, raw, scripts, types, pageViews };
}

const expectViews = (ga: { pageViews: () => string[][] }, views: string[][]) =>
  expect.poll(ga.pageViews, { timeout: FLUSH }).toEqual(views);

test.describe('운영 도메인', () => {
  test.use({ baseURL: ORIGIN });

  async function session(page: Page, state: 'loggedIn' | 'anonymous') {
    await setMockSession(page, state);
    const cookies = await page.context().cookies(MOCK_ORIGIN);
    await page
      .context()
      .addCookies(cookies.map(({ name, value }) => ({ name, value, url: ORIGIN })));
  }

  test('첫 화면과 화면 이동마다 page_view가 한 번, 쿼리만 바뀌면 보내지 않는다', async ({
    page,
  }) => {
    await session(page, 'anonymous');
    const ga = await catchAnalytics(page);
    await page.goto('/events?utm_source=insta&keyword=%EB%B0%B4%EB%93%9C');
    await expectViews(ga, [['/events?utm_source=insta', '']]);
    await page.evaluate(() => window.history.replaceState(null, '', '/events?includePast=true'));
    await page.locator('a[href="/events/101"]').first().click();
    await expect(page).toHaveURL(/\/events\/101$/);
    await expectViews(ga, [
      ['/events?utm_source=insta', ''],
      ['/events/101', '/events'],
    ]);
    await page.goBack();
    await expectViews(ga, [
      ['/events?utm_source=insta', ''],
      ['/events/101', '/events'],
      ['/events', '/events/101'],
    ]);
    expect(ga.scripts).toHaveLength(1);
    // 검색어 — GA의 사이트 검색은 주소의 `keyword`를 스스로 읽는다
    expect(ga.hits.some((h) => h.en === 'view_search_results')).toBe(true);
    expect(ga.raw.join('\n')).not.toMatch(/밴드|keyword=|search_term/);
  });

  const secret: [name: string, path: string, sent: string, secrets: string[]][] = [
    ['선물', `/gifts/${GIFT_TOKEN.mine}?x=1`, '/gifts', [GIFT_TOKEN.mine]],
    [
      '호스트 초대',
      `/host-invitations/${MOCK_INVITE_TOKEN.valid}`,
      '/host-invitations',
      [MOCK_INVITE_TOKEN.valid],
    ],
    [
      '셀프 체크인',
      `/check-in?token=${CHECK_IN_TOKEN.single}`,
      '/check-in',
      [CHECK_IN_TOKEN.single],
    ],
    ['주문 상세', '/orders/mock-order-tickets-a', '/orders/detail', ['mock-order-tickets-a']],
    [
      '카카오 콜백',
      '/kakao/callback?code=SECRET-CODE&state=SECRET-STATE',
      '/kakao/callback',
      ['SECRET-CODE', 'SECRET-STATE'],
    ],
    [
      '예매자 관리(주문 · 검색어)',
      '/hosting/events/101/guests?order=mock-order-secret&keyword=SECRET-NAME',
      '/hosting/events/101/guests',
      ['mock-order-secret', 'SECRET-NAME'],
    ],
  ];
  for (const [name, path, sent, secrets] of secret) {
    test(`${name} — 그 화면과 옮겨 간 화면 어디에도 비밀 값이 없다`, async ({ page }) => {
      await session(page, 'loggedIn');
      const ga = await catchAnalytics(page);
      await page.goto(path);
      await expect.poll(() => ga.pageViews()[0], { timeout: FLUSH }).toEqual([sent, '']);
      // 진짜 화면 이동(문서를 새로 열지 않는다)
      const before = ga.pageViews().length;
      await page.evaluate(() => {
        const next = (window as unknown as { next: { router: { push: (to: string) => void } } })
          .next;
        next.router.push('/events');
      });
      await expect(page).toHaveURL(/\/events$/);
      await expect.poll(() => ga.pageViews().length, { timeout: FLUSH }).toBe(before + 1);
      const last = ga.pageViews().at(-1)!;
      expect(last[0]).toBe('/events');
      expect(last[1]).not.toBe('');
      // 우리가 보내는 에러 코드 칸(`error_code`)의 이름만 뺀다 — 주소의 `code=`는 그대로 잡는다
      const all = ga.raw.join('\n').replaceAll('&ep.error_code=', '&');
      for (const value of [...secrets, 'token=', 'code=', 'state=']) {
        expect(all).not.toContain(value);
      }
      expect(ga.hits.filter((h) => !isAnalyticsTitle(h.dt ?? '')).map((h) => h.dt)).toEqual([]);
    });
  }

  /** 자동 이벤트를 뺀 우리 이벤트 이름(보낸 순서) */
  const ours = (ga: { hits: Hit[] }, ...names: string[]) =>
    ga.hits.filter((h) => names.includes(h.en ?? ''));

  test('공연 상세 → 공유 → 티켓 → 주문: 단계마다 한 번, 새로고침해도 purchase는 한 번', async ({
    page,
  }) => {
    await session(page, 'loggedIn');
    const ga = await catchAnalytics(page);
    // 시험 주소는 http라 브라우저가 주지 않는다(운영은 https)
    await page.addInitScript(() => {
      crypto.randomUUID ??= () => '00000000-0000-4000-8000-000000000000';
    });
    await page.goto('/events/101');
    await page.getByRole('button', { name: '공유하기' }).locator('visible=true').click();
    await page.getByRole('button', { name: '링크 복사' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);

    const buy = page.getByRole('button', { name: '티켓 구매하기' }).locator('visible=true').last();
    if ((page.viewportSize()?.width ?? 0) < 1024) await buy.click();
    await page
      .getByRole('button', { name: /일반 예매/ })
      .locator('visible=true')
      .last()
      .click();
    await buy.click();
    await expect(page).toHaveURL(/\/checkout/);

    await page
      .getByRole('radiogroup', { name: /뒤풀이 참석/ })
      .getByRole('radio', { name: '예' })
      .click();
    await page.getByRole('textbox', { name: '응원하는 멤버' }).fill('SECRET-ANSWER');
    await page.getByRole('radio', { name: '계좌이체' }).click();
    await page.getByRole('checkbox', { name: /환불\/취소 규정/ }).click();
    await page.getByRole('checkbox', { name: '(필수) 호스트에게 개인정보 제공 동의' }).click();
    await page.getByRole('button', { name: '결제하기' }).click();
    await page
      .getByRole('alertdialog', { name: '주문 완료하기' })
      .getByRole('button', { name: '입금완료' })
      .click();
    await expect(page).toHaveURL(/\/orders\/mock-order-[^/?]+\?created=1$/);
    const orderUuid = new URL(page.url()).pathname.split('/').at(-1)!;

    const steps = [
      'view_item',
      'view_tickets',
      'share',
      ...((page.viewportSize()?.width ?? 0) < 1024 ? ['open_ticket_list'] : []),
      'select_item',
      'begin_checkout',
      'add_payment_info',
      'purchase',
    ];
    const sent = () => ours(ga, ...steps).map((h) => h.en);
    await expect.poll(sent, { timeout: FLUSH }).toEqual(steps);
    const purchase = ours(ga, 'purchase')[0]!;
    expect(purchase['epn.value']).toBe('25000');
    expect(purchase['ep.order_kind']).toBe('transfer');
    expect(purchase['ep.payment_type']).toBe('bank_transfer');
    expect(purchase['ep.transaction_id']).toBeUndefined();
    expect(ours(ga, 'view_tickets')[0]!['ep.sale_status']).toBe('on_sale');

    const views = ga.pageViews().length;
    await page.reload();
    await expect.poll(() => ga.pageViews().length, { timeout: FLUSH }).toBe(views + 1);
    expect(sent()).toEqual(steps);
    // 주문 식별자 · 답 · 공연과 티켓 이름
    const all = ga.raw.join('\n');
    for (const value of [orderUuid, 'SECRET-ANSWER', '고스락', '일반 예매']) {
      expect(all).not.toContain(value);
    }
  });

  test('주문 실패 → 토스 송금: 에러는 코드만, 저절로 연 것과 누른 것을 가르고 계좌 · 금액은 나가지 않는다', async ({
    page,
    mockApi,
  }, testInfo) => {
    const phone = testInfo.project.name === 'mobile';
    await session(page, 'loggedIn');
    const ga = await catchAnalytics(page);
    await page.addInitScript(() => {
      crypto.randomUUID ??= () => '00000000-0000-4000-8000-000000000000';
      // 가짜 브라우저에는 토스가 없다 — 이동만 막고 GA는 누름을 그대로 본다
      window.addEventListener('click', (e) => {
        if ((e.target as Element).closest?.('a[href^="supertoss:"]')) e.preventDefault();
      });
    });
    mockApi.use(...orderHandlers.createFailsOnce('Ticket_Item_400_1'));
    await page.goto(
      `/events/101/checkout?ticketItemId=${CHECKOUT_TICKET.paidNoOptions}&quantity=1`,
    );
    await page.getByRole('radio', { name: '토스간편송금' }).click();
    await page.getByRole('checkbox', { name: /환불\/취소 규정/ }).click();
    await page.getByRole('checkbox', { name: '(필수) 호스트에게 개인정보 제공 동의' }).click();
    const submit = async () => {
      await page.getByRole('button', { name: '결제하기' }).click();
      await page.getByRole('button', { name: '주문하고 토스로 송금하기' }).click();
    };
    await submit();
    await expect(page.locator('[data-sonner-toast]')).toBeVisible();
    await submit();
    await expect(page).toHaveURL(/\?created=1$/);
    const orderUuid = new URL(page.url()).pathname.split('/').at(-1)!;
    if (phone) await page.getByTestId('toss-link').click();
    await page.getByRole('button', { name: '계좌번호 복사' }).click();

    const names = ['error_shown', 'purchase', 'open_toss', 'view_toss_qr', 'copy_account'];
    const sent = () =>
      ours(ga, ...names).map((h) => [
        h.en,
        h['ep.error_code'] ?? h['ep.payment_type'] ?? h['ep.method'] ?? h['ep.placement'] ?? '',
      ]);
    await expect.poll(() => sent().length, { timeout: FLUSH }).toBe(phone ? 5 : 4);
    expect(sent()).toEqual([
      ['error_shown', 'Ticket_Item_400_1'],
      ['purchase', 'toss_transfer'],
      ...(phone
        ? [
            ['open_toss', 'auto'],
            ['open_toss', 'button'],
          ]
        : [['view_toss_qr', '']]),
      ['copy_account', 'order'],
    ]);
    const all = ga.raw.join('\n');
    for (const value of ['supertoss', '110123456789', '110-123-456789', orderUuid, '구매할 수']) {
      expect(all).not.toContain(value);
    }
  });

  test('카카오 로그인 — 하드 이동한 다음 화면에서 login이 한 번', async ({ page }) => {
    await session(page, 'anonymous');
    const ga = await catchAnalytics(page);
    await page.context().addCookies([{ name: 'oauth_state', value: 'e2e-state', url: ORIGIN }]);
    await page.goto('/kakao/callback?code=mock-existing&state=e2e-state');
    await expect(page).toHaveURL(`${ORIGIN}/`);
    await expect
      .poll(() => ours(ga, 'login').map((h) => h['ep.method']), { timeout: FLUSH })
      .toEqual(['kakao']);
    await page.reload();
    await expect
      .poll(() => ga.pageViews().filter(([dl]) => dl === '/').length, { timeout: FLUSH })
      .toBe(2);
    expect(ours(ga, 'login')).toHaveLength(1);
  });

  test('fetch · sendBeacon이 없어 이미지로 보내도 가린다', async ({ page }) => {
    await session(page, 'anonymous');
    const ga = await catchAnalytics(page);
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'sendBeacon', { value: undefined });
      // 앱은 fetch가 있어야 돈다 — gtag.js가 읽는 때에만 없는 것처럼
      let value = window.fetch;
      Object.defineProperty(window, 'fetch', {
        get: () => (new Error().stack?.includes('/gtag/js') ? undefined : value),
        set: (next) => (value = next),
      });
    });
    await page.goto(`/gifts/${GIFT_TOKEN.forMe}?keyword=SECRET-NAME`);
    await expect.poll(() => ga.pageViews()[0], { timeout: FLUSH }).toEqual(['/gifts', '']);
    expect(ga.types).toContain('image');
    expect(ga.raw.join('\n')).not.toMatch(/SECRET-NAME|mock-gift/);
  });
});

test('운영 도메인이 아니면 측정 ID가 있어도 GA 요청이 0건', async ({ page }) => {
  await setMockSession(page, 'anonymous');
  const ga = await catchAnalytics(page);
  await page.goto('/events');
  await page.locator('a[href="/events/101"]').first().click();
  await expect(page).toHaveURL(/\/events\/101$/);
  await page.waitForLoadState('networkidle');
  expect(ga.scripts).toEqual([]);
  expect(ga.raw).toEqual([]);
});
