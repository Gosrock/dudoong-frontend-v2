import { shellMenu } from '@/features/shared/shell/model/shell-menu';

import { setMockSession } from './support/auth';
import { expect, test } from './support/fixtures';

/**
 * P4s-L 라우트 로직 — 셸 메뉴의 미로그인 항목이 로그인으로 보내고 로그인 뒤 그 항목으로 돌아오는지, 비로그인 `/hosting/**`이
 * 세션 확정 전에 호스팅 쿼리를 보내지 않는지. 셸 마크업은 P4s-V라 메뉴 주소는 `shellMenu(null)`에서 읽는다. 캡처는 없다.
 */

test.describe('셸 메뉴 — 미로그인 항목', () => {
  test('벨(/login?redirect=/mypage/notifications)로 로그인하면 알림함으로 돌아온다', async ({
    page,
  }) => {
    const bell = shellMenu(null).bell;
    expect(bell.href).toBe(`/login?redirect=${encodeURIComponent('/mypage/notifications')}`);
    await setMockSession(page, 'anonymous');
    await page.goto(bell.href);
    await page.getByRole('button', { name: '카카오 로그인' }).click();
    await expect(page.getByRole('heading', { name: '가짜 카카오 로그인' })).toBeVisible();
    await page.getByRole('link', { name: '기존 사용자로 로그인', exact: true }).click();
    await expect(page).toHaveURL('/mypage/notifications');
  });

  test('"공연 준비"로 로그인하면 공연준비 홈으로 돌아온다', async ({ page }) => {
    const hosting = shellMenu(null).shortcuts.find((l) => l.key === 'hosting')!;
    await setMockSession(page, 'anonymous');
    await page.goto(hosting.href);
    await page.getByRole('button', { name: '카카오 로그인' }).click();
    await page.getByRole('link', { name: '기존 사용자로 로그인', exact: true }).click();
    await expect(page).toHaveURL('/hosting');
  });
});

test.describe('비로그인 /hosting/**', () => {
  for (const path of ['/hosting', '/hosting/new/events', '/hosting/events/140/dashboard']) {
    test(`${path}: 로그인으로 가고, GM-1 말고는 /api를 부르지 않는다`, async ({
      page,
      mockApi,
    }) => {
      await setMockSession(page, 'anonymous');
      await page.goto(path);
      await expect(page).toHaveURL(`/login?redirect=${encodeURIComponent(path)}`);
      // 로그인 화면은 관객 셸이라 공지 배너(GA-3 audience=USER, 공개 GET — P9c-V)를 부른다. 호스팅 쪽 조회가 아니라 셈에서 뺀다
      const calls = mockApi.calls().filter((c) => c.path.startsWith('/api/v2/'));
      const banners = calls.filter((c) => c.path.startsWith('/api/v2/notices/banners'));
      expect(banners.every((c) => c.from === 'browser' && c.path.includes('audience=USER'))).toBe(
        true,
      );
      const api = calls
        .filter((c) => !c.path.startsWith('/api/v2/notices/banners'))
        .map((c) => c.path.split('?')[0]);
      expect([...new Set(api)]).toEqual(['/api/v2/me']);
    });
  }
});

/**
 * 이슈 #95 — 상단 바는 `position: fixed`(sticky는 고무줄 오버스크롤 때 콘텐츠와 같이 밀렸다). 고무줄 자체는 자동 검사로
 * 재현할 수 없어(QA SHELL-12 실기기), 스크롤 끝에서 바가 fixed · top 0인지와 맨 위에서 바 자리가 비어 있는지를 본다.
 */
test.describe('상단 바 고정(이슈 #95)', () => {
  for (const { width, height, barH } of [
    { width: 390, height: 844, barH: 64 },
    { width: 1440, height: 900, barH: 58 },
  ]) {
    test(`${width}: 주문내역 스크롤 끝에서도 바가 fixed · top 0, 맨 위에서 첫 내용은 바 아래`, async ({
      page,
    }) => {
      await setMockSession(page, 'loggedIn');
      await page.setViewportSize({ width, height });
      await page.goto('/orders');
      await expect(page.getByRole('main')).toBeVisible();
      const firstTop = await page.evaluate(() => {
        const el =
          document.querySelector('[data-testid="notice-banner"]') ?? document.querySelector('main');
        return el!.getBoundingClientRect().top;
      });
      expect(firstTop).toBeGreaterThanOrEqual(barH);
      // 목록은 main 뒤에 채워진다 — 채워질 때까지 끝으로 다시 스크롤한다
      await expect
        .poll(() =>
          page.evaluate(() => {
            window.scrollTo(0, document.documentElement.scrollHeight);
            return window.scrollY;
          }),
        )
        .toBeGreaterThan(0);
      const bars = await page.evaluate(() =>
        [...document.querySelectorAll('body *')]
          .filter((e) => {
            const r = e.getBoundingClientRect();
            return getComputedStyle(e).position === 'fixed' && r.height > 0 && r.top === 0;
          })
          // 화면 폭 전체(스크롤바 폭만큼은 봐준다)
          .filter((e) => e.clientWidth >= innerWidth - 20)
          .map((e) => Math.round(e.getBoundingClientRect().height)),
      );
      expect(bars).toContain(barH);
    });
  }
});

/** 모바일 로고 헤더의 로고를 누르면 홈(`/`) — PC 상단 바 로고와 같다(사용자 요청 2026-11-08). 관객 · 호스팅 둘 다 */
test.describe('모바일 로고 헤더 — 로고 → 홈', () => {
  for (const { from, session } of [
    { from: '/events', session: null },
    { from: '/hosting', session: 'loggedIn' as const },
  ]) {
    test(`${from}: 로고("두둥 홈")를 누르면 / 로 간다`, async ({ page }) => {
      if (session) await setMockSession(page, session);
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(from);
      const logo = page.getByRole('link', { name: '두둥 홈' });
      await expect(logo).toBeVisible();
      await expect(logo).toHaveAttribute('href', '/');
      await logo.click();
      await expect(page).toHaveURL(/\/$/);
    });
  }
});

/**
 * 상단 공지 배너 — 헤더 바로 아래 고정(사용자 요청 2026-12-20). 배너 높이는 문서 변수 `--notice-banner-h`로 셸 전체가 안다
 * (문서 `scroll-padding-top` · sticky `top` · `useStickyOffset`). 닫으면 0, 닫은 공지는 새로고침해도 다시 뜨지 않는다(`dd:noticeBannerDismissed`).
 */
test.describe('공지 배너 — 헤더 아래 고정', () => {
  for (const { width, height, barH } of [
    { width: 390, height: 844, barH: 64 },
    { width: 1440, height: 900, barH: 58 },
  ]) {
    for (const { path, session } of [
      { path: '/', session: null },
      { path: '/hosting', session: 'loggedIn' as const },
    ]) {
      test(`${width} ${path}: 스크롤 뒤에도 바로 아래 붙어 있고, 닫으면 변수가 0 · 새로고침해도 안 뜬다`, async ({
        page,
      }) => {
        if (session) await setMockSession(page, session);
        await page.setViewportSize({ width, height });
        await page.goto(path);
        const banner = page.getByTestId('notice-banner');
        await expect(banner).toBeVisible();
        const bannerVar = () =>
          page.evaluate(() =>
            getComputedStyle(document.documentElement).getPropertyValue('--notice-banner-h').trim(),
          );
        const bannerH = Math.round((await banner.boundingBox())!.height);
        expect(bannerH).toBeGreaterThan(0);
        await expect.poll(bannerVar).toBe(`${bannerH}px`);
        expect(Math.round((await banner.boundingBox())!.y)).toBe(barH);
        // 본문 첫 줄은 배너 밑에 가려지지 않는다
        const mainTop = await page
          .getByRole('main')
          .evaluate((el) => el.getBoundingClientRect().top);
        expect(Math.round(mainTop)).toBeGreaterThanOrEqual(barH + bannerH);

        // 스크롤해도 바로 아래 그대로(문서가 짧으면 키워서라도 스크롤한다)
        await page.evaluate(() => {
          document.body.style.paddingBottom = '2000px';
          window.scrollTo(0, 600);
        });
        await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
        await expect(banner).toBeInViewport();
        expect(Math.round((await banner.boundingBox())!.y)).toBe(barH);
        expect(await banner.evaluate((el) => getComputedStyle(el).position)).toBe('fixed');

        // 호스팅은 배너가 둘(ALL 30 · HOST 28) — 닫으면 다음 배너가 같은 자리에 뜬다. 다 닫으면 변수 0
        await page.getByRole('button', { name: '배너 닫기' }).click();
        if (session) {
          await expect(banner).toContainText('[호스트]');
          await page.getByRole('button', { name: '배너 닫기' }).click();
        }
        await expect(page.getByTestId('notice-banner')).toHaveCount(0);
        await expect.poll(bannerVar).toBe('0px');

        // 새로고침 — 배너 조회가 끝난 뒤에도 닫은 공지는 다시 뜨지 않는다
        const bannersLoaded = page.waitForResponse((r) =>
          r.url().includes('/api/v2/notices/banners'),
        );
        await page.reload();
        await bannersLoaded;
        await expect(page.getByRole('main')).toBeVisible();
        await expect(page.getByTestId('notice-banner')).toHaveCount(0);
        await expect.poll(bannerVar).toBe('0px');
      });
    }
  }
});
