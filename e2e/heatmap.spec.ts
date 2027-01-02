import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

import type { Page } from '@playwright/test';

import { GIFT_TOKEN } from '@/api/__mocks__/fixtures/my-ticket';
import { MOCK_INVITE_TOKEN } from '@/api/__mocks__/host-store';
import { HEATMAP_SCRIPT } from '@/utils/analytics/heatmap';

import { setMockSession } from './support/auth';
import { MOCK_ORIGIN, MOCK_PORT, PRODUCTION_HOST_ARGS } from './support/env';
import { expect, test } from './support/fixtures';

/**
 * 히트맵(PostHog, `.claude/docs/heatmap.md`) — **진짜 posthog-js**를 운영 빌드에 붙이고 나가는 본문을 모두 풀어 본다.
 * **실제 PostHog로는 아무것도 보내지 않는다.** 스크립트는 넣어 둔 파일로 답하고, 코드의 해시와 다르면 브라우저가 막아 실패한다.
 */
const ORIGIN = `http://dudoong.com:${MOCK_PORT}`;
const VERSION = new URL(HEATMAP_SCRIPT.src).pathname.split('/')[2];
const SCRIPT = gunzipSync(readFileSync(`e2e/support/posthog-${VERSION}.js.gz`));
/** 점은 5초마다 모아 3초 뒤에 보낸다 */
const FLUSH = { timeout: 12_000 };
const ORDER_UUID = 'mock-order-tickets-a';

test.use({
  launchOptions: { args: PRODUCTION_HOST_ARGS },
  // posthog-js는 봇(헤드리스 크롬)에서 아무것도 보내지 않는다
  userAgent:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36',
});

type Sent = { event: string; properties: Record<string, unknown> };

async function catchHeatmap(page: Page) {
  const urls: string[] = [];
  const raw: string[] = [];
  const events: Sent[] = [];
  /** 본문을 읽지 못한 요청 — 하나라도 있으면 확인하지 못한 것이다 */
  const unread: string[] = [];
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'webdriver', { get: () => false });
    Object.defineProperty(navigator, 'userAgentData', { get: () => undefined });
  });
  await page.context().route(/posthog\.com/, async (route) => {
    const request = route.request();
    urls.push(request.url());
    const headers = { 'access-control-allow-origin': '*' };
    if (request.url() === HEATMAP_SCRIPT.src) {
      await route.fulfill({ contentType: 'text/javascript', headers, body: SCRIPT });
      return;
    }
    const buffer = request.postDataBuffer();
    if (!buffer) {
      unread.push(request.url());
      await route.abort();
      return;
    }
    // gzip이거나 그냥 JSON. 그 밖의 모양이면 읽지 못한 것이라 여기서 던져 실패한다
    const text = (buffer[0] === 0x1f ? gunzipSync(buffer) : buffer).toString();
    const body = JSON.parse(text) as { batch?: Sent[] } & Partial<Sent>;
    events.push(...(body.batch ?? [body as Sent]));
    raw.push(decodeURIComponent(request.url()), text, JSON.stringify(await request.allHeaders()));
    await route.fulfill({ contentType: 'application/json', headers, body: '{"status":1}' });
  });
  const pages = () =>
    events
      .filter((e) => e.event === '$pageview')
      .map((e) => String(e.properties.$current_url).replace(ORIGIN, ''));
  /** 점이 찍힌 화면 */
  const heated = () => [
    ...new Set(
      events
        .filter((e) => e.event === '$$heatmap')
        .flatMap((e) => Object.keys(e.properties.$heatmap_data as object))
        .map((url) => url.replace(ORIGIN, '')),
    ),
  ];
  const left = () =>
    events
      .filter((e) => e.event === '$pageleave')
      .map((e) => String(e.properties.$current_url).replace(ORIGIN, ''));
  return { urls, raw, events, unread, pages, heated, left };
}

/** 문서를 새로 열지 않는 진짜 화면 이동 */
const push = (page: Page, to: string) =>
  page.evaluate(
    (path) =>
      (window as unknown as { next: { router: { push: (to: string) => void } } }).next.router.push(
        path,
      ),
    to,
  );
/**
 * 떠날 때 보내는 것(`$pageleave` · 남은 점)을 페이지가 살아 있는 채 내보낸다. 진짜로 떠날 때의 `sendBeacon`은 `route()`에
 * 잡히지 않아 본문을 볼 수 없다.
 */
const leave = (page: Page) =>
  page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide')));
/** 아무것도 없는 자리를 누르고 내린다 */
async function touch(page: Page) {
  await page.mouse.click(3, 300);
  await page.mouse.wheel(0, 400);
}

const ALLOWED_KEYS = new Set([
  '$geoip_disable',
  'token',
  'distinct_id',
  '$session_id',
  '$insert_id',
  '$time',
  '$lib',
  '$lib_version',
  '$process_person_profile',
  '$viewport_width',
  '$viewport_height',
  '$prev_pageview_max_scroll',
  '$prev_pageview_max_scroll_percentage',
  '$prev_pageview_max_content',
  '$prev_pageview_max_content_percentage',
  '$prev_pageview_pathname',
  '$current_url',
  '$heatmap_data',
]);

// 점을 모아 보내는 것을 기다리느라 한 건에 9초쯤 걸린다. 화면 폭과 상관없어 PC에서 한 번만 돈다(main e2e 시간 제한)
test.skip(({ isMobile }) => isMobile, '폭과 상관없어 desktop에서만');

test.describe('운영 도메인', () => {
  test.use({ baseURL: ORIGIN });

  async function login(page: Page) {
    await setMockSession(page, 'loggedIn');
    const cookies = await page.context().cookies(MOCK_ORIGIN);
    await page
      .context()
      .addCookies(cookies.map(({ name, value }) => ({ name, value, url: ORIGIN })));
  }

  test('공개 화면 — 누른 자리와 주소만 나가고 글자 · 검색어 · 저장소는 없다', async ({ page }) => {
    await login(page);
    const heat = await catchHeatmap(page);
    await page.goto('/events?keyword=SECRET-NAME&utm_source=insta');
    await expect.poll(heat.pages, FLUSH).toEqual(['/events']);
    await touch(page);
    await push(page, '/events/101');
    await expect.poll(heat.pages, FLUSH).toEqual(['/events', '/events/101']);
    await touch(page);
    await expect.poll(() => heat.heated().toSorted(), FLUSH).toEqual(['/events', '/events/101']);

    await leave(page);
    await expect.poll(heat.left, FLUSH).toEqual(['/events/101']);
    expect(heat.unread).toEqual([]);

    expect(heat.urls.filter((url) => url === HEATMAP_SCRIPT.src)).toHaveLength(1);
    expect(new Set(heat.urls.map((url) => new URL(url).host))).toEqual(
      new Set(['eu-assets.i.posthog.com', 'eu.i.posthog.com']),
    );
    const keys = heat.events.flatMap((e) => Object.keys(e.properties));
    expect(keys.filter((key) => !ALLOWED_KEYS.has(key))).toEqual([]);
    const points = heat.events.flatMap((e) =>
      Object.values((e.properties.$heatmap_data ?? {}) as Record<string, object[]>).flat(),
    );
    expect(new Set(points.flatMap((p) => Object.keys(p)))).toEqual(
      new Set(['x', 'y', 'target_fixed', 'type']),
    );
    // 본문에 한글이 없다 = 화면의 글자가 없다
    expect(heat.raw.join('\n')).not.toMatch(/SECRET-NAME|insta|[가-힣]/);
    const stored = await page.evaluate(() =>
      [document.cookie, ...Object.keys(localStorage), ...Object.keys(sessionStorage)].join(),
    );
    expect(stored).not.toMatch(/posthog|ph_/);
  });

  const blocked: [name: string, path: string, secret: string][] = [
    ['선물', `/gifts/${GIFT_TOKEN.forMe}`, GIFT_TOKEN.forMe],
    ['호스트 초대', `/host-invitations/${MOCK_INVITE_TOKEN.valid}`, MOCK_INVITE_TOKEN.valid],
    ['주문 상세(계좌 · 입금자명)', `/orders/${ORDER_UUID}`, ORDER_UUID],
    ['예매자 관리(이름 · 연락처)', `/hosting/events/101/guests?order=${ORDER_UUID}`, ORDER_UUID],
  ];
  for (const [name, path, secret] of blocked) {
    test(`${name} — 먼저 열면 요청 0건, 공개 화면을 거쳐 오가도 그 화면의 것은 없다`, async ({
      page,
    }) => {
      await login(page);
      const heat = await catchHeatmap(page);
      await page.goto(path);
      await expect(page.locator('main').first()).toBeVisible();
      await touch(page);
      expect(heat.urls).toEqual([]);

      await push(page, '/events/101');
      await expect.poll(heat.pages, FLUSH).toEqual(['/events/101']);
      await touch(page);
      await push(page, path);
      await expect(page).not.toHaveURL(/\/events\/101$/);
      await touch(page);
      await push(page, '/events');
      await expect.poll(heat.pages, FLUSH).toEqual(['/events/101', '/events']);
      await touch(page);
      await expect.poll(() => heat.heated().toSorted(), FLUSH).toEqual(['/events', '/events/101']);

      // 새 문서로 공개 화면에 오면 앞 화면(referrer)이 그 주소다
      await push(page, path);
      await expect(page).not.toHaveURL(/\/events$/);
      await touch(page);
      await leave(page);
      await page.evaluate((url) => window.location.assign(url), `${ORIGIN}/hosts/12`);
      await expect.poll(heat.pages, FLUSH).toContain('/hosts/12');
      expect(heat.left()).toEqual([]);
      expect(heat.unread).toEqual([]);

      // 막은 화면의 스크롤 깊이도 공개 화면 이벤트에 붙지 않는다
      const scrolled = heat.events.filter((e) => '$prev_pageview_max_scroll' in e.properties);
      expect(scrolled.filter((e) => !e.properties.$prev_pageview_pathname)).toEqual([]);

      const all = heat.raw.join('\n');
      expect(all).not.toContain(secret);
      expect(all).not.toMatch(/gifts|host-invitations|orders|hosting|[가-힣]/);
    });
  }

  test('추적 거부(GPC)를 켠 브라우저에서는 보내지 않는다', async ({ page }) => {
    const heat = await catchHeatmap(page);
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'globalPrivacyControl', { get: () => true });
    });
    await page.goto('/events');
    await expect.poll(() => heat.urls.length, FLUSH).toBe(1);
    await touch(page);
    await page.waitForTimeout(9_000);
    expect(heat.urls).toEqual([HEATMAP_SCRIPT.src]);
  });
});

test('운영 도메인이 아니면 키가 있어도 요청이 0건', async ({ page }) => {
  const heat = await catchHeatmap(page);
  await page.goto('/events');
  await page.locator('a[href="/events/101"]').first().click();
  await expect(page).toHaveURL(/\/events\/101$/);
  await page.waitForLoadState('networkidle');
  expect(heat.urls).toEqual([]);
});
