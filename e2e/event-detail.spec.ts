import type { Page } from '@playwright/test';
import { http } from 'msw';

import { eventDetailHandlers } from '@/api/__mocks__/event-detail.handlers';
import { saveStoredEvent, storedEvent } from '@/api/__mocks__/event-store';
import { events, MISSING_EVENT_ID } from '@/api/__mocks__/fixtures/event';
import { resetHostingStore } from '@/api/__mocks__/hosting.handlers';
import { formatKstDotDate, kstParts } from '@/api/shared/date';

import { setMockSession } from './support/auth';
import { KAKAO_SCRAP_UA, MOCK_ORIGIN } from './support/env';
import { expect, test } from './support/fixtures';
import type { MockBackend } from './support/mock-backend';

/**
 * 공연 상세 `/events/[eventId]` 라우트 로직(P5b-L) — 상태 코드·메타 태그·조회 위치만 본다(plan §0 테스트 5).
 * 크롤러 계약은 실제 카카오 UA로 확인한다(tech-decisions §2·§10).
 */

const PREPARING_EVENT_ID = 140;

/** 공연 상세 섹션 탭 — 2026-12-20(사용자 요청)부터 섹션을 모두 이어 그리고 탭은 섹션 이동 링크(`nav` · `aria-current`) */
const sectionNav = (page: Page) => page.getByRole('navigation', { name: '공연 안내' });
const sectionTab = (page: Page, title: string) =>
  sectionNav(page).getByRole('link', { name: title, exact: true });
const section = (page: Page, title: string) =>
  page.getByRole('region', { name: title, exact: true });

/** 응답 HTML의 `<head>` 부분 */
const headOf = (html: string) => html.split('</head>')[0] ?? '';
const meta = (head: string, property: string) =>
  new RegExp(`<meta (?:property|name)="${property}" content="([^"]*)"`).exec(head)?.[1] ?? null;

test.describe('공연 상세 — 카카오 크롤러 계약', () => {
  test('실제 카카오 UA로 요청하면 OG(제목·설명·이미지·URL)가 <head>에 있다', async ({
    request,
  }) => {
    const res = await request.get('/events/101', { headers: { 'User-Agent': KAKAO_SCRAP_UA } });
    expect(res.status()).toBe(200);
    const head = headOf(await res.text());
    expect(head).toContain('<title>고스락 제37회 정기공연 | 두둥</title>');
    expect(meta(head, 'og:title')).toBe('고스락 제37회 정기공연');
    // 101 시작은 지금 + 3일 19:00(fixture `kstDaysFromNow`)
    const startAt = events.find((e) => e.eventId === 101)!.startAt!;
    expect(meta(head, 'og:description')).toBe(
      `${formatKstDotDate(startAt)} (${kstParts(startAt).weekday}) 19:00 (120분) · 홍대 롤링홀 · 고스락`,
    );
    expect(meta(head, 'og:image')).toBe('https://image.mock.dudoong.test/event/101/poster.jpeg');
    expect(meta(head, 'og:url')).toBe(`${MOCK_ORIGIN}/events/101`);
    expect(head).toMatch(new RegExp(`<link rel="canonical" href="${MOCK_ORIGIN}/events/101"`));
  });

  test('주소의 앞 0을 떼어 canonical·og:url을 하나로 맞춘다', async ({ request }) => {
    const res = await request.get('/events/0101', { headers: { 'User-Agent': KAKAO_SCRAP_UA } });
    expect(res.status()).toBe(200);
    expect(meta(headOf(await res.text()), 'og:url')).toBe(`${MOCK_ORIGIN}/events/101`);
  });

  for (const [name, id] of [
    ['없는 공연', MISSING_EVENT_ID],
    ['준비중 공연', PREPARING_EVENT_ID],
  ] as const) {
    test(`${name}은 카카오 크롤러에 404`, async ({ request }) => {
      const res = await request.get(`/events/${id}`, {
        headers: { 'User-Agent': KAKAO_SCRAP_UA },
      });
      expect(res.status()).toBe(404);
      expect(meta(headOf(await res.text()), 'og:title')).toBeNull();
    });
  }

  // 셸을 먼저 흘려보내는 Cache Components에서 404를 받는 것은 `htmlLimitedBots`에 걸린 UA뿐이다(이슈 #90 —
  // src/utils/html-limited-bots.ts). Next 기본 목록에 없던 Googlebot·줄인 카카오 UA·다음도 404여야 한다
  for (const ua of [
    'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
    'kakaotalk-scrap/1.0',
    'Mozilla/5.0 (compatible; Yeti/1.1; +https://naver.me/spd)',
    'Mozilla/5.0 (compatible; Daum/4.1; +http://cs.daum.net/faq/15/4118.html?faqId=28966) Daumoa',
  ]) {
    test(`없는 공연은 검색·미리보기 크롤러에 404 — ${ua}`, async ({ request }) => {
      const res = await request.get(`/events/${MISSING_EVENT_ID}`, {
        headers: { 'User-Agent': ua },
      });
      expect(res.status()).toBe(404);
    });
  }

  test('숫자가 아닌 id는 백엔드를 부르지 않고 404', async ({ request, mockApi }) => {
    const res = await request.get('/events/abc', { headers: { 'User-Agent': KAKAO_SCRAP_UA } });
    expect(res.status()).toBe(404);
    expect(mockApi.calls()).toEqual([]);
  });

  test('GP-3이 5xx면 카카오 크롤러는 500을 받는다', async ({ request, mockApi }) => {
    mockApi.use(...eventDetailHandlers.detailServerError(101));
    const res = await request.get('/events/101', { headers: { 'User-Agent': KAKAO_SCRAP_UA } });
    expect(res.status()).toBe(500);
  });

  test('GE-5가 5xx여도 카카오 크롤러는 500을 받는다', async ({ request, mockApi }) => {
    mockApi.use(...eventDetailHandlers.sectionsServerError(101));
    const res = await request.get('/events/101', { headers: { 'User-Agent': KAKAO_SCRAP_UA } });
    expect(res.status()).toBe(500);
  });
});

test.describe('공연 상세 — 브라우저', () => {
  test('서버가 GP-3·GE-5를 조회해 그리고, 브라우저는 다시 조회하지 않으며 재고(GP-5)는 서버에서 부르지 않는다', async ({
    page,
    mockApi,
  }) => {
    const res = await page.goto('/events/101');
    expect(res?.status()).toBe(200);
    await expect(
      page.getByRole('heading', { level: 1, name: '고스락 제37회 정기공연' }),
    ).toBeVisible();
    // 일시는 모바일 아이콘 행(한 줄)·PC 정보 표(일자) 중 화면 크기에 맞는 하나만 보인다(같은 DOM, CSS — patterns §1)
    const start101 = events.find((e) => e.eventId === 101)!.startAt!;
    await expect(
      page
        .getByText(
          new RegExp(
            `^${formatKstDotDate(start101).replaceAll('.', '\\.')} \\(${kstParts(start101).weekday}\\)`,
          ),
        )
        .filter({ visible: true }),
    ).toHaveCount(1);
    // 섹션은 모두 이어 그리고 탭은 섹션 이동 링크(사용자 요청 2026-12-20)
    await expect(sectionTab(page, '세트리스트')).toBeVisible();

    const calls = mockApi.calls();
    const detail = calls.filter((c) => c.path === '/api/v2/events/101');
    const sections = calls.filter((c) => c.path === '/api/v2/events/101/sections');
    // generateMetadata와 페이지가 같은 요청 QueryClient를 써서 한 번만 부른다
    expect(detail.map((c) => c.from)).toEqual(['server']);
    expect(sections.map((c) => c.from)).toEqual(['server']);
    expect(calls.filter((c) => c.path.includes('/ticket-items') && c.from === 'server')).toEqual(
      [],
    );
  });

  /** 가짜 이미지 출처는 응답이 없다 — 칸(282:400)보다 긴 그림으로 채워 포스터가 그려지게 한다 */
  const fillPoster = (page: Page) =>
    page.route('https://image.mock.dudoong.test/**', (route) =>
      route.fulfill({
        contentType: 'image/svg+xml',
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="1067"><rect width="100%" height="100%" fill="#264b96"/></svg>',
      }),
    );
  const poster = (page: Page) => page.getByRole('img', { name: '고스락 제37회 정기공연 포스터' });

  test('PC 포스터는 칸에 맞춰 줄이고 자르지 않는다(contain — 이슈 #93 §1)', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await fillPoster(page);
    await page.goto('/events/101');
    await expect(poster(page)).toBeVisible();
    expect(await poster(page).evaluate((el) => getComputedStyle(el).objectFit)).toBe('contain');
  });

  test('모바일 포스터는 화면 너비를 채우고 위에 맞춘다. 흰 판에 덮인 뒤에는 화면에서 빠진다', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await fillPoster(page);
    await page.goto('/events/101');
    await expect(poster(page)).toBeVisible();
    const frame = poster(page).locator('xpath=..');
    const top = async () => (await frame.boundingBox())!.y;
    const first = await top();
    const box = (await poster(page).boundingBox())!;
    expect(box.x).toBe(0);
    expect(box.width).toBe(390);
    expect(box.y).toBe(first);
    expect(box.height).toBeCloseTo((390 * 1067) / 600, 0);

    // 흰 판이 올라오는 동안은 그 자리에 붙어 있다
    await page.evaluate(() => window.scrollTo(0, 300));
    await expect.poll(top).toBe(first);
    // 다 덮인 뒤에도 붙어 있으면 iOS에서 빠르게 스크롤할 때 글 대신 포스터가 비친다
    await page.evaluate(() => window.scrollTo(0, 1400));
    await expect.poll(async () => (await top()) + 390 * (400 / 282)).toBeLessThan(0);
  });

  test('응답 HTML에 재고 값이 없다', async ({ request, mockApi }) => {
    const res = await request.get('/events/101');
    expect(res.status()).toBe(200);
    const html = await res.text();
    // fixture 101의 티켓: 잔여 42 · 매진 · 1인 제한 4
    expect(html).not.toMatch(/remaining|isSoldOut|isPurchasable|purchaseLimit|ticketItemId/);
    expect(html).not.toMatch(/잔여|매진/);
    expect(mockApi.calls().filter((c) => c.path.includes('/ticket-items'))).toEqual([]);
  });

  test('없는 공연은 not-found 화면(noindex)', async ({ page }) => {
    const res = await page.goto(`/events/${MISSING_EVENT_ID}`);
    // 켠 구성에서 브라우저 UA는 200 + not-found 화면이다(tech-decisions §2·§26). 크롤러는 404(위)
    expect([200, 404]).toContain(res?.status());
    // 셸 안의 공용 404(P4s-V `(audience)/not-found.tsx`)
    await expect(page.getByText('찾을 수 없어요')).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  });

  test('섹션 10개짜리 공연을 모두 그린다', async ({ page, mockApi }) => {
    mockApi.use(...eventDetailHandlers.tenSections(101));
    await page.goto('/events/101');
    // 섹션 10 + 고정 마지막 판매정보
    await expect(sectionNav(page).getByRole('link')).toHaveCount(11);
    await expect(sectionNav(page).getByRole('link').last()).toHaveText('판매정보');
    // 탭마다 눌러 그 섹션(v1 실데이터 — HTML·마크다운 번갈아)으로 가고 그 탭이 골라지는지 본다
    for (let i = 1; i <= 10; i++) {
      await sectionTab(page, `섹션 ${i}`).click();
      const panel = section(page, `섹션 ${i}`);
      await expect(panel).toBeInViewport();
      await expect(panel).not.toHaveText('');
      await expect(panel.getByText('아직 등록된 내용이 없어요')).toHaveCount(0);
      await expect(sectionTab(page, `섹션 ${i}`)).toHaveAttribute('aria-current', 'true');
    }
  });

  test('섹션 본문의 XSS 페이로드는 서버 렌더와 하이드레이션 어디서도 실행되지 않는다', async ({
    page,
    mockApi,
  }) => {
    mockApi.use(...eventDetailHandlers.xssSection(101));
    const res = await page.goto('/events/101');
    const html = (await res?.text()) ?? '';
    // 서버가 그린 본문(<main>). 원본 응답은 하이드레이션 데이터(JSON 문자열)에 그대로 실려 있지만 실행되지 않는다
    const main = /<main[\s>][\s\S]*<\/main>/.exec(html)?.[0] ?? '';
    expect(main).toContain('안전한 글');
    expect(main).not.toMatch(/onerror|<script|__xss/);
    await expect(page.getByText('안전한 글')).toBeVisible();
    expect(await page.evaluate(() => (window as { __xss?: unknown }).__xss)).toBeUndefined();
    await expect(page.locator('main [onerror], main script')).toHaveCount(0);
  });

  test('내용이 없는 섹션은 탭과 본문을 모두 숨긴다(#782-2)', async ({ page, mockApi }) => {
    mockApi.use(
      ...eventDetailHandlers.sectionsOf(103, {
        공연소개: '<p>소개 글</p>',
        예매안내: null,
        세트리스트: '<p></p>',
        유의사항: '<p>유의 글</p>',
      }),
    );
    await page.goto('/events/103');
    await expect(sectionNav(page).getByRole('link')).toHaveText([
      '공연소개',
      '유의사항',
      '판매정보',
    ]);
    await expect(section(page, '예매안내')).toHaveCount(0);
    await expect(section(page, '세트리스트')).toHaveCount(0);
    await expect(page.getByText('아직 등록된 내용이 없어요')).toHaveCount(0);
  });

  test('모두 비었으면 탭 줄 없이 판매정보만', async ({ page, mockApi }) => {
    mockApi.use(...eventDetailHandlers.noSections(103));
    await page.goto('/events/103');
    await expect(section(page, '판매정보')).toBeVisible();
    await expect(sectionNav(page)).toHaveCount(0);
    await expect(page.getByText('아직 등록된 내용이 없어요')).toHaveCount(0);
  });
});

/** 탭 하나가 다 보인다 — 탭 폭은 소수라(글꼴마다 다름) 스크롤 자리 반올림 1px까지는 다 보인 것으로 친다(55px 탭의 1px = 0.018) */
const WHOLE = 0.98;

/** 탭 다섯 개가 화면보다 넓을 때(GUI `2543:3922`, #676) — 탭 줄만 가로로 움직이고 페이지는 그대로 */
test.describe('공연 상세 — 좁은 화면의 탭 줄', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('스크롤로 판매정보가 골라지면 탭 줄이 옮겨져 다 보이고, 세로 스크롤은 그대로', async ({
    page,
    mockApi,
  }) => {
    mockApi.use(
      ...eventDetailHandlers.sectionsOf(103, {
        공연소개: '<p>글</p>',
        예매안내: '<p>글</p>',
        세트리스트: '<p>글</p>',
        유의사항: '<p>글</p>',
      }),
    );
    await page.goto('/events/103'); // 4탭 + 판매정보
    const last = sectionTab(page, '판매정보');
    // 맨 위에서는 탭 줄이 화면 아래에 있다 — 탭 줄이 보이는 자리까지 내려서 잰다
    const showTabRow = () => page.evaluate(() => window.scrollTo(0, 400));
    await showTabRow();
    await expect(sectionTab(page, '공연소개')).toBeInViewport({ ratio: WHOLE });
    await expect(last).not.toBeInViewport({ ratio: WHOLE });
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const bottom = await page.evaluate(() => window.scrollY);
    await expect(last).toHaveAttribute('aria-current', 'true');
    await expect(last).toBeInViewport({ ratio: WHOLE });
    expect(await page.evaluate(() => [window.scrollX, window.scrollY])).toEqual([0, bottom]);
    // 위로 돌아가면 첫 탭이 다시 보인다
    await showTabRow();
    await expect(sectionTab(page, '공연소개')).toHaveAttribute('aria-current', 'true');
    await expect(sectionTab(page, '공연소개')).toBeInViewport({ ratio: WHOLE });
  });
});

/** 섹션 탭 scroll-spy(사용자 요청 2026-12-20) — 스크롤하면 탭이 바뀌고, 탭을 누르면 섹션으로 가고, 바닥이면 판매정보 */
for (const viewport of [
  { name: '모바일', width: 390, height: 844 },
  { name: 'PC', width: 1440, height: 900 },
]) {
  test.describe(`공연 상세 — 섹션 탭 따라가기(${viewport.name})`, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });

    test('스크롤 · 누르기 · 바닥', async ({ page, mockApi }) => {
      mockApi.use(...eventDetailHandlers.tenSections(101));
      await page.goto('/events/101');
      const nav = sectionNav(page);
      await expect(sectionTab(page, '섹션 1')).toHaveAttribute('aria-current', 'true');

      // 누르면 그 섹션 머리가 탭 줄 바로 아래(가리지 않게) + 그 탭이 골라지고 포커스는 섹션으로
      await sectionTab(page, '섹션 5').click();
      await expect(sectionTab(page, '섹션 5')).toHaveAttribute('aria-current', 'true');
      await expect(section(page, '섹션 5')).toBeFocused();
      await expect
        .poll(async () => {
          const navBox = await nav.boundingBox();
          const box = await section(page, '섹션 5').boundingBox();
          return navBox && box ? Math.abs(Math.round(box.y - (navBox.y + navBox.height))) : null;
        })
        .toBe(0);
      await expect(nav.locator('[aria-current="true"]')).toHaveCount(1);
      // 탭 줄은 헤더 바로 아래(관객 화면에는 공지 배너가 없다 — 2027-01-03)
      const navBox = (await nav.boundingBox())!;
      expect(Math.round(navBox.y)).toBe(viewport.width >= 1024 ? 58 : 64);

      // 직접 스크롤하면 그 자리 섹션 탭으로 바뀐다
      await section(page, '섹션 3').evaluate((el) => {
        el.scrollIntoView({ block: 'start' });
        window.scrollBy(0, 40);
      });
      await expect(sectionTab(page, '섹션 3')).toHaveAttribute('aria-current', 'true');

      // 머리가 탭 줄 아래 20에 오는 순간 탭이 넘어간다(#674) — 4 덜 가면 앞 탭 그대로
      const headAt = (gap: number) =>
        section(page, '섹션 4').evaluate((el, g) => {
          const navBottom = document
            .querySelector('nav[aria-label="공연 안내"]')!
            .getBoundingClientRect().bottom;
          const head = el.querySelector('h2')!.getBoundingClientRect().top;
          window.scrollBy(0, head - navBottom - g);
        }, gap);
      await headAt(24);
      await expect(sectionTab(page, '섹션 3')).toHaveAttribute('aria-current', 'true');
      await headAt(19);
      await expect(sectionTab(page, '섹션 4')).toHaveAttribute('aria-current', 'true');

      // 끝까지 내리면 마지막 탭(판매정보)
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await expect(sectionTab(page, '판매정보')).toHaveAttribute('aria-current', 'true');
      await expect(section(page, '판매정보')).toBeInViewport();
    });
  });
}

/**
 * 탭을 누른 뒤 위쪽 높이가 바뀌는 경우 — 티켓 목록(모바일은 탭 위, 브라우저에서만 읽음)이나 크기를 모르는 본문 이미지가 늦게 온다.
 * 부드러운 스크롤은 누른 순간의 자리로 가므로 늘어난 만큼 어긋난 채 멈췄다(main e2e 53332754203 — 85px).
 */
test.describe('공연 상세 — 섹션 탭을 누른 뒤 위쪽 높이가 바뀔 때', () => {
  /** 늦게 오는 응답을 붙잡아 둔다 — `release()`에서 한꺼번에 보낸다 */
  async function holdResponses(page: Page, url: RegExp) {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    await page.route(url, async (route) => {
      await gate;
      await route.fallback();
    });
    return release;
  }
  /** 섹션 머리와 탭 줄 아래의 차이 */
  const gapOf = (page: Page, title: string) =>
    section(page, title).evaluate((el) => {
      const nav = document.querySelector('nav[aria-label="공연 안내"]')!;
      return Math.abs(
        Math.round(el.getBoundingClientRect().top - nav.getBoundingClientRect().bottom),
      );
    });
  const pageHeight = (page: Page) => page.evaluate(() => document.documentElement.scrollHeight);
  /** 300ms 동안 스크롤이 그대로면 멈춘 것 */
  const waitForScrollRest = (page: Page) =>
    page.evaluate(
      () =>
        new Promise<void>((resolve) => {
          let last = window.scrollY;
          let since = performance.now();
          const tick = (now: number) => {
            if (window.scrollY !== last) {
              last = window.scrollY;
              since = now;
            }
            if (now - since > 300) resolve();
            else requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        }),
    );

  for (const late of [
    { name: '본문 이미지', url: /asset\.dudoong\.com/, mobileOnly: false },
    { name: '티켓 목록', url: /\/ticket-items/, mobileOnly: true },
  ]) {
    test(`옮기는 사이에 ${late.name} 높이가 늘어도 그 섹션 머리에 멈춘다`, async ({
      page,
      mockApi,
      isMobile,
    }) => {
      test.skip(late.mobileOnly && !isMobile, 'PC는 티켓 목록이 섹션 위가 아니라 옆에 있다');
      mockApi.use(...eventDetailHandlers.tenSections(101));
      const release = await holdResponses(page, late.url);
      await page.goto('/events/101', { waitUntil: 'domcontentloaded' });
      await expect(sectionTab(page, '섹션 1')).toHaveAttribute('aria-current', 'true');
      const before = await pageHeight(page);
      await sectionTab(page, '섹션 5').click();
      await expect(section(page, '섹션 5')).toBeFocused();
      release();
      await expect.poll(() => pageHeight(page)).toBeGreaterThan(before);
      await waitForScrollRest(page);
      expect(await gapOf(page, '섹션 5')).toBeLessThanOrEqual(1);
      await expect(sectionTab(page, '섹션 5')).toHaveAttribute('aria-current', 'true');
    });
  }

  test('누른 뒤 직접 스크롤했으면 늦게 온 이미지가 끌어당기지 않는다', async ({
    page,
    mockApi,
  }) => {
    mockApi.use(...eventDetailHandlers.tenSections(101));
    const release = await holdResponses(page, /asset\.dudoong\.com/);
    await page.goto('/events/101', { waitUntil: 'domcontentloaded' });
    await expect(sectionTab(page, '섹션 1')).toHaveAttribute('aria-current', 'true');
    await sectionTab(page, '섹션 5').click();
    await expect.poll(() => gapOf(page, '섹션 5')).toBeLessThanOrEqual(1);
    await waitForScrollRest(page);
    await page.mouse.move(150, 400);
    await page.mouse.wheel(0, 300);
    await waitForScrollRest(page);
    expect(await gapOf(page, '섹션 5')).toBe(300);
    const before = await pageHeight(page);
    release();
    await expect.poll(() => pageHeight(page)).toBeGreaterThan(before);
    await waitForScrollRest(page);
    expect(await gapOf(page, '섹션 5')).toBeGreaterThan(250);
  });
});

test.describe('공연 상세 — 섹션이 하나뿐일 때', () => {
  test('섹션 하나 + 판매정보 — 탭 둘, 깨지지 않는다', async ({ page, mockApi }) => {
    mockApi.use(...eventDetailHandlers.xssSection(101));
    await page.goto('/events/101');
    await expect(sectionNav(page).getByRole('link')).toHaveText(['공연 소개', '판매정보']);
    await expect(sectionTab(page, '공연 소개')).toHaveAttribute('aria-current', 'true');
    await sectionTab(page, '판매정보').click();
    await expect(sectionTab(page, '판매정보')).toHaveAttribute('aria-current', 'true');
    await expect(section(page, '판매정보')).toBeInViewport();
  });
});

/**
 * 문의처는 사용자별 값이다(백엔드 #822/#846 — 비로그인 GP-3은 전화·이메일을 가린다). 서버 조회는 그대로 토큰 없이 두고,
 * 로그인 사용자가 연락처를 열 때만 브라우저가 GP-3을 쿠키와 함께 다시 읽는다(A안). fixture 101: 전화 `010-1234-5678`.
 */
test.describe('공연 상세 — 문의처(사용자별 값)', () => {
  /** GP-3 요청마다 출처·쿠키 유무를 남긴다(응답은 기본 핸들러) */
  function spyDetail(mockApi: MockBackend) {
    const seen: { from: string; cookie: boolean }[] = [];
    mockApi.use(
      http.get('*/api/v2/events/101', ({ request }) => {
        seen.push({
          from: request.headers.get('user-agent')?.startsWith('Mozilla/') ? 'browser' : 'server',
          cookie: (request.headers.get('cookie') ?? '').includes('accessToken='),
        });
        return undefined;
      }),
    );
    return seen;
  }

  test('로그인 사용자가 연락처를 열면 원문(전화 링크)이 보이고, 서버 조회에는 여전히 토큰이 없다', async ({
    page,
    mockApi,
  }) => {
    await setMockSession(page, 'loggedIn');
    const seen = spyDetail(mockApi);
    const res = await page.goto('/events/101');
    expect(res?.status()).toBe(200);
    // 응답 HTML(서버 렌더 + 하이드레이션 데이터)에는 원문이 없다
    expect(await res?.text()).not.toContain('010-1234-5678');
    // 문의 입구: 모바일 하단 바 아이콘 버튼 · PC 호스트 옆 버튼 — 화면 크기에 맞는 하나만 보인다
    const open = page.getByRole('button', { name: '문의하기' });
    await expect(open).toBeVisible();
    // 열기 전에는 브라우저가 GP-3을 부르지 않는다
    expect(seen).toEqual([{ from: 'server', cookie: false }]);

    await open.click();
    // 연락처 시트(GUI `759:22611`) — 아이콘 줄. 전화 아이콘은 호스트 홈과 같은 연락처 팝업(값 + [전화 걸기])을 연다
    const contacts = page.getByRole('list', { name: '연락처' });
    const phone = contacts.getByRole('button', { name: '연락처 보기 — 전화' });
    await expect(phone).toBeEnabled();
    await phone.click();
    const popup = page.getByRole('dialog', { name: '전화번호' });
    await expect(popup.getByText('010-1234-5678')).toBeVisible();
    await expect(popup.getByRole('link', { name: '전화 걸기' })).toHaveAttribute(
      'href',
      'tel:01012345678',
    );
    expect(seen).toEqual([
      { from: 'server', cookie: false },
      { from: 'browser', cookie: true },
    ]);
  });

  test('비로그인은 연락처를 열어도 다시 조회하지 않고 가린 전화를 링크 없이 보여 준다', async ({
    page,
    mockApi,
  }) => {
    const seen = spyDetail(mockApi);
    await page.goto('/events/101');
    await page.getByRole('button', { name: '문의하기' }).click();
    const contacts = page.getByRole('list', { name: '연락처' });
    // 아이콘 줄(GUI `759:22611`) — 가린 전화는 링크가 아니라 버튼이고, 누르면 "로그인이 필요해요"(호스트 홈 `1484:8106`과 같음)
    const phone = contacts.getByRole('button', { name: '연락처 보기 — 전화' });
    await expect(phone).toBeVisible();
    await expect(contacts.getByRole('link', { name: /전화/ })).toHaveCount(0);
    await expect(page.locator('a[href^="tel:"]')).toHaveCount(0);
    await phone.click();
    await expect(page.getByRole('alertdialog', { name: '로그인이 필요해요' })).toBeVisible();
    await expect(page.getByText('010-****-5678')).toHaveCount(0);
    expect(seen).toEqual([{ from: 'server', cookie: false }]);
  });
});

test.describe('취소된 공연(E-11 canceledAt) — 공연 상세', () => {
  test.beforeEach(resetHostingStore);
  test.afterEach(resetHostingStore);

  for (const width of [390, 1440]) {
    test(`${width}: "호스트가 취소한 공연" 안내 · 사유, 티켓 옵션 · [티켓 구매하기] 없음, 구조화 데이터 EventCancelled`, async ({
      page,
    }) => {
      const e = storedEvent(101)!;
      saveStoredEvent({ ...e, canceledAt: '2026.11.07 14:30', cancelReason: '공연장 사정' });
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/events/101');
      const notice = page.getByTestId('event-canceled');
      await expect(notice).toContainText('호스트가 취소한 공연이에요');
      await expect(notice).toContainText('취소 사유: 공연장 사정');
      await expect(page.getByRole('button', { name: '티켓 구매하기' })).toHaveCount(0);
      await expect(page.getByRole('heading', { name: '티켓 옵션' })).toHaveCount(0);
      const ld = await page.locator('script[type="application/ld+json"]').first().textContent();
      expect(ld).toContain('https://schema.org/EventCancelled');
    });
  }
});
