import type { Page } from '@playwright/test';

import { CHECKOUT_TICKET } from '@/api/__mocks__/fixtures/order';
import { checkoutHref } from '@/features/audience/checkout/model/checkout-params';

import { setMockSession } from './support/auth';
import { expect, test } from './support/fixtures';

/**
 * iOS는 글자가 16px보다 작은 입력칸을 누르면 화면을 확대한다(실기기 2026-12-31). DS가 입력 글자를 16으로 올렸다(2026-12-31 판) —
 * 새 칸이나 화면별 스타일이 다시 줄이지 않는지 본다
 */
const PAGES: { name: string; path: string; open?: (page: Page) => Promise<void> }[] = [
  { name: '공연 목록(검색칸)', path: '/events' },
  {
    name: '결제(주관식 옵션)',
    path: checkoutHref(101, { ticketItemId: CHECKOUT_TICKET.paidWithOptions, quantity: 1 }),
  },
  { name: '마이페이지(닉네임)', path: '/mypage' },
  { name: '공연 만들기(이름 · 날짜 · 시간)', path: '/hosting/new/events?step=2&hostId=11' },
  { name: '호스트 만들기', path: '/hosting/new/hosts' },
  { name: '공연 기본 정보', path: '/hosting/events/101/info' },
  { name: '공연 상세 정보(에디터)', path: '/hosting/events/101/detail' },
  {
    name: '티켓 만들기(가격 · 판매 기간)',
    path: '/hosting/events/101/tickets/new',
    open: async (page) => {
      await page.getByRole('switch', { name: /판매 기간/ }).click();
      await expect(page.locator('input[type=time]').first()).toBeVisible();
    },
  },
  {
    name: '공연 취소(여러 줄)',
    path: '/hosting/events/101/dashboard',
    open: async (page) => {
      await page.getByRole('button', { name: '공연 취소하기' }).click();
      await expect(page.locator('textarea')).toBeVisible();
    },
  },
  { name: '예매자 관리(검색칸)', path: '/hosting/events/101/guests' },
  { name: '호스트 설정', path: '/hosting/hosts/11/settings' },
];
/** 글자를 치지 않는 칸은 확대되지 않는다 */
const TEXT_FIELDS =
  'input:not([type=checkbox], [type=radio], [type=file], [type=range], [type=hidden]), textarea, select, [contenteditable="true"]';

const measure = (page: Page) =>
  page.locator(TEXT_FIELDS).evaluateAll((els) =>
    els
      .filter((el) => !el.closest('[aria-hidden="true"]') && el.getClientRects().length > 0)
      .map((el) => ({
        field:
          el.getAttribute('aria-label') ??
          el.getAttribute('name') ??
          el.getAttribute('placeholder') ??
          el.id,
        fontSize: parseFloat(getComputedStyle(el).fontSize),
      })),
  );

// 외부 지도 SDK가 멈추면 `networkidle`에 닿지 못한다(a11y.spec.ts와 같은 이유)
test.beforeEach(({ page }) => page.route('https://dapi.kakao.com/**', (route) => route.abort()));

for (const { name, path, open } of PAGES) {
  test(`입력칸 글자가 16 이상이다 — ${name}`, async ({ page }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    await open?.(page);
    await expect(page.locator(TEXT_FIELDS).locator('visible=true').first()).toBeVisible();
    const fields = await measure(page);
    expect(fields.length).toBeGreaterThan(0);
    expect(fields.filter((f) => f.fontSize < 16)).toEqual([]);
  });
}
