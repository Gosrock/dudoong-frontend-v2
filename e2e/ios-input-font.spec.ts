import type { Page } from '@playwright/test';

import { CHECKOUT_TICKET } from '@/api/__mocks__/fixtures/order';
import { checkoutHref } from '@/features/audience/checkout/model/checkout-params';

import { setMockSession } from './support/auth';
import { expect, test } from './support/fixtures';

/**
 * iOS는 글자가 16px보다 작은 입력칸을 누르면 화면을 확대한다(실기기 2026-12-31). iOS에만 걸리는 `@supports` 규칙이라 Chromium에는
 * 안 걸린다 — 빌드된 CSS에서 그 묶음 안의 규칙을 꺼내 같은 자리에 넣어, 걸렸을 때의 글자 · 칸 크기를 잰다.
 */
const PAGES = [
  { name: '공연 목록(검색칸)', path: '/events' },
  {
    name: '결제(주관식 옵션)',
    path: checkoutHref(101, { ticketItemId: CHECKOUT_TICKET.paidWithOptions, quantity: 1 }),
  },
  { name: '마이페이지(닉네임)', path: '/mypage' },
  { name: '공연 만들기(이름 · 날짜 · 시간)', path: '/hosting/new/events?step=2&hostId=11' },
  { name: '호스트 만들기', path: '/hosting/new/hosts' },
  { name: '공연 기본 정보', path: '/hosting/events/101/info' },
  { name: '티켓 만들기("원" · 날짜)', path: '/hosting/events/101/tickets/new' },
  { name: '호스트 설정(여러 줄)', path: '/hosting/hosts/11/settings' },
];
/** 글자를 치지 않는 칸은 확대되지 않는다 */
const TEXT_FIELDS =
  'input:not([type=checkbox], [type=radio], [type=file], [type=range], [type=hidden]), textarea, select, [contenteditable="true"]';

const measure = (page: Page) =>
  page.locator(TEXT_FIELDS).evaluateAll((els) =>
    els
      .filter((el) => !el.closest('[aria-hidden="true"]') && el.getClientRects().length > 0)
      .map((el) => ({
        field: el.getAttribute('aria-label') ?? el.getAttribute('name') ?? el.id,
        fontSize: parseFloat(getComputedStyle(el).fontSize),
        height: el.getBoundingClientRect().height,
      })),
  );

const applyIosRules = (page: Page) =>
  page.evaluate(() => {
    let applied = 0;
    for (const sheet of document.styleSheets) {
      let rules: CSSRuleList;
      try {
        rules = sheet.cssRules;
      } catch {
        continue;
      }
      for (let i = rules.length - 1; i >= 0; i -= 1) {
        const rule = rules[i];
        if (!(rule instanceof CSSSupportsRule) || !rule.conditionText.includes('touch-callout'))
          continue;
        for (const inner of [...rule.cssRules].reverse()) {
          sheet.insertRule(inner.cssText, i + 1);
          applied += 1;
        }
      }
    }
    return applied;
  });

for (const { name, path } of PAGES) {
  test(`iOS 규칙이 걸리면 입력칸 글자가 16 이상이고 칸 높이는 그대로다 — ${name}`, async ({
    page,
  }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto(path);
    await expect(page.locator(TEXT_FIELDS).locator('visible=true').first()).toBeVisible();
    await page.waitForLoadState('networkidle');
    const before = await measure(page);
    expect(await applyIosRules(page)).toBeGreaterThan(0);
    const after = await measure(page);
    expect(before.length).toBeGreaterThan(0);
    expect(after.filter((f) => f.fontSize < 16)).toEqual([]);
    expect(after.map((f) => f.height)).toEqual(before.map((f) => f.height));
  });
}
