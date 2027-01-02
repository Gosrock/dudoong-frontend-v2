import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

import type { Page } from '@playwright/test';

import { GIFT_TOKEN } from '@/api/__mocks__/fixtures/my-ticket';
import { MOCK_INVITE_TOKEN } from '@/api/__mocks__/host-store';
import { HEATMAP_SCRIPT, HEATMAP_UPLOAD } from '@/utils/analytics/heatmap';

import { setMockSession } from './support/auth';
import { MOCK_ORIGIN, MOCK_PORT, PRODUCTION_HOST_ARGS } from './support/env';
import { expect, test } from './support/fixtures';

/**
 * 히트맵(Microsoft Clarity, `.claude/docs/heatmap.md`) — **진짜 clarity-js**를 운영 빌드에 붙이고 나가는 본문을 모두 풀어 본다.
 * 스크립트는 넣어 둔 파일로 답하고, 코드의 해시와 다르면 브라우저가 막아 실패한다. 바깥 주소는 모두 막는다(`PRODUCTION_HOST_ARGS`).
 */
const ORIGIN = `http://dudoong.com:${MOCK_PORT}`;
const VERSION = new URL(HEATMAP_SCRIPT.src).pathname.split('/')[1];
const SCRIPT = gunzipSync(readFileSync(`e2e/support/clarity-${VERSION}.js.gz`));
/** 3초마다 모아 보낸다 */
const FLUSH = { timeout: 10_000 };
const ORDER_UUID = 'mock-order-tickets-a';
const CLICK = 9;
/** 제목 대신 보내는 화면 이름 — 본문에 있어도 되는 한글은 이것뿐이다 */
const SCREEN_NAMES = /홈|공연 둘러보기|공연 상세|호스트 홈/g;

test.use({ launchOptions: { args: PRODUCTION_HOST_ARGS } });

type Sent = { e: unknown[]; a: unknown[][]; p?: unknown[][] };

async function catchHeatmap(page: Page) {
  const urls: string[] = [];
  const raw: string[] = [];
  const sent: Sent[] = [];
  /** 본문을 읽지 못한 요청 — 하나라도 있으면 확인하지 못한 것이다 */
  const unread: string[] = [];
  await page.context().route(/clarity\.ms|bing\.com/, async (route) => {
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
    sent.push(JSON.parse(text) as Sent);
    raw.push(text, JSON.stringify(await request.allHeaders()));
    await route.fulfill({ status: 204, headers });
  });
  const pathOf = (one: Sent) => String(one.e[11]).replace(ORIGIN, '');
  const pages = () => [...new Set(sent.map(pathOf))].toSorted();
  /** 누른 점이 있는 화면 */
  const clicked = () =>
    [...new Set(sent.filter((one) => one.a.some((e) => e[1] === CLICK)).map(pathOf))].toSorted();
  /** 누른 것의 글자 · 링크 · 요소 id 자리 */
  const clickTexts = () =>
    sent.flatMap((one) =>
      one.a.filter((e) => e[1] === CLICK).flatMap((e) => [e[10], e[11], e[19]]),
    );
  return { urls, raw, sent, unread, pages, clicked, clickTexts };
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
/** 아무것도 없는 자리를 누르고 내린다 */
async function touch(page: Page) {
  await page.mouse.click(3, 300);
  await page.mouse.wheel(0, 400);
}

/** 포스터 · 프로필 사진 주소가 없다. 링크는 빌드한 스타일 파일만 남는다 */
function expectNoImage(body: string) {
  expect(body).not.toMatch(/src(set)?=[^"]/);
  expect(body.match(/"href=(?!"|\/_next\/static\/)[^"]*/g)).toBeNull();
}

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

  test('공개 화면 — 누른 자리 · 화면 모양만 나가고 글자 · 검색어 · 이미지 · 쿠키는 없다', async ({
    page,
  }) => {
    await login(page);
    const heat = await catchHeatmap(page);
    await page.goto('/events?keyword=SECRET-NAME&utm_source=insta');
    await expect.poll(heat.pages, FLUSH).toEqual(['/events']);
    // 가려야 할 것을 일부러 넣는다 — 한글은 우리가 따로 지우므로 영문 · 숫자로 본다
    await page.evaluate(() => {
      document.title = 'PLAIN-TITLE 2027';
      const box = document.createElement('div');
      box.innerHTML =
        '<p title="PLAIN-HINT">PLAIN-TEXT 010-1234-5678</p><input value="PLAIN-INPUT">';
      document.body.append(box);
    });
    await page.waitForTimeout(3_500);
    await page.locator('a[href="/events/101"]').first().click();
    await expect.poll(heat.pages, FLUSH).toEqual(['/events', '/events/101']);
    await touch(page);
    await expect.poll(heat.clicked, FLUSH).toEqual(['/events', '/events/101']);

    // 쿼리만 바뀌어도 이어서 모은다
    const before = heat.sent.length;
    await page.evaluate(() => window.history.replaceState(null, '', '/events/101?tab=SECRET-TAB'));
    await expect.poll(() => heat.sent.slice(before).some((one) => one.p), FLUSH).toBe(true);

    expect(heat.unread).toEqual([]);
    expect(heat.urls.filter((url) => url === HEATMAP_SCRIPT.src)).toHaveLength(1);
    expect(new Set(heat.urls)).toEqual(new Set([HEATMAP_SCRIPT.src, HEATMAP_UPLOAD]));
    const all = heat.raw.join('\n');
    expect(all.replace(SCREEN_NAMES, '')).not.toMatch(/SECRET-|PLAIN-|1234-5678|insta|[가-힣]/);
    expect(new Set(heat.clickTexts())).toEqual(new Set(['']));
    expectNoImage(all);
    const stored = await page.evaluate(() =>
      [document.cookie, ...Object.keys(localStorage), ...Object.keys(sessionStorage)].join(),
    );
    expect(stored).not.toMatch(/_cl|clarity/i);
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
      await page.waitForLoadState('networkidle');
      expect(heat.urls).toEqual([]);

      await push(page, '/events/101');
      await expect.poll(heat.pages, FLUSH).toEqual(['/events/101']);
      // 누르자마자 옮겨도 그 점은 앞 화면의 것으로 나간다
      await touch(page);
      await push(page, path);
      await expect(page).not.toHaveURL(/\/events\/101$/);
      await expect.poll(heat.clicked, FLUSH).toEqual(['/events/101']);
      await touch(page);
      // 머무는 동안에도 보내지 않는다 — 기다리는 시간이 길어 한 화면에서만(main e2e 시간 제한)
      if (path.startsWith('/hosting')) {
        const before = heat.sent.length;
        await page.waitForTimeout(4_000);
        expect(heat.sent.slice(before)).toEqual([]);
      }

      await push(page, '/events');
      await expect.poll(heat.pages, FLUSH).toEqual(['/events', '/events/101']);

      // 새 문서로 공개 화면에 오면 앞 화면(referrer)이 그 주소다
      await push(page, path);
      await expect(page).not.toHaveURL(/\/events$/);
      await page.evaluate((url) => window.location.assign(url), `${ORIGIN}/hosts/12`);
      await expect.poll(heat.pages, FLUSH).toContain('/hosts/12');

      expect(heat.unread).toEqual([]);
      const all = heat.raw.join('\n');
      expect(all).not.toContain(secret);
      expect(all.replace(SCREEN_NAMES, '')).not.toMatch(/[가-힣]/);
    });
  }

  test('느린 뒤로가기 — 주소만 먼저 바뀐 동안 남아 있는 주문 화면을 기록하지 않는다', async ({
    page,
  }) => {
    await login(page);
    const heat = await catchHeatmap(page);
    await page.goto('/events/101');
    await expect.poll(heat.pages, FLUSH).toEqual(['/events/101']);
    await push(page, `/orders/${ORDER_UUID}`);
    await expect(page).toHaveURL(/\/orders\//);
    // 새로고침으로 앞 화면의 캐시를 비운다
    await page.reload();
    await push(page, '/');
    await expect.poll(heat.pages, FLUSH).toContain('/');
    await page.goBack();
    await expect(page).toHaveURL(/\/orders\//);
    await page.waitForLoadState('networkidle');

    let release = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    await page.route(/\/events\/101(\?|$)/, async (route) => {
      await held;
      await route.continue();
    });
    const before = heat.sent.length;
    await page.evaluate(() => window.history.back());
    await expect(page).toHaveURL(/\/events\/101$/);
    await touch(page);
    await page.waitForTimeout(4_000);
    expect(heat.sent.slice(before)).toEqual([]);
    release();
    await expect.poll(() => heat.sent.length, FLUSH).toBeGreaterThan(before);
    const all = heat.raw.join('\n');
    expect(all).not.toContain(ORDER_UUID);
    expectNoImage(all);
  });

  test('Navigation API가 없는 브라우저에서도 막은 화면의 것은 없다', async ({ page }) => {
    await login(page);
    const heat = await catchHeatmap(page);
    await page.addInitScript(() => {
      Object.defineProperty(window, 'navigation', { get: () => undefined });
    });
    const gift = `/gifts/${GIFT_TOKEN.forMe}`;
    await page.goto('/events/101');
    await expect.poll(heat.pages, FLUSH).toEqual(['/events/101']);
    await touch(page);
    await push(page, '/hosts/12');
    await expect.poll(heat.pages, FLUSH).toEqual(['/events/101', '/hosts/12']);
    // 옮긴 뒤에야 멈춰 앞 화면의 마지막 누름은 잃는다 — 다음 화면 것으로 잘못 보내지 않는다
    expect(heat.clicked()).toEqual([]);
    await push(page, gift);
    await expect(page).not.toHaveURL(/\/hosts\/12$/);
    await touch(page);
    await page.waitForTimeout(4_000);
    await push(page, '/events');
    await expect.poll(heat.pages, FLUSH).toEqual(['/events', '/events/101', '/hosts/12']);
    expect(heat.raw.join('\n')).not.toContain(GIFT_TOKEN.forMe);
  });

  test('추적 거부(GPC)를 켠 브라우저에서는 스크립트도 부르지 않는다', async ({ page }) => {
    const heat = await catchHeatmap(page);
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'globalPrivacyControl', { get: () => true });
    });
    await page.goto('/events');
    await page.waitForLoadState('networkidle');
    await touch(page);
    await page.waitForTimeout(4_000);
    expect(heat.urls).toEqual([]);
  });
});

test('운영 도메인이 아니면 ID가 있어도 요청이 0건', async ({ page }) => {
  const heat = await catchHeatmap(page);
  await page.goto('/events');
  await page.locator('a[href="/events/101"]').first().click();
  await expect(page).toHaveURL(/\/events\/101$/);
  await page.waitForLoadState('networkidle');
  expect(heat.urls).toEqual([]);
});
