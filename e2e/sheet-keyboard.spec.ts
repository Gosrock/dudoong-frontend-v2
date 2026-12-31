import type { Page } from '@playwright/test';

import { P9_ORDER } from '@/api/__mocks__/fixtures/order';
import { resetOrderStore } from '@/api/__mocks__/order.handlers';

import { setMockSession } from './support/auth';
import { expect, test } from './support/fixtures';

/**
 * 아이폰 키보드가 올라왔을 때 바텀시트 입력칸이 보이는 범위 안에 있는지(실기기 2026-12-31 — 환불 계좌 시트의 칸이 화면 밖으로 사라짐).
 * Chromium은 iOS 키보드를 띄우지 못한다 — iOS Safari가 `visualViewport`로 알려 주는 숫자(보이는 높이 · 밀림 · 확대)만 흉내 내고
 * 시트가 그 범위에 맞는지 계산으로 본다. 실제 아이폰 확인을 대신하지 않는다.
 */
const LAYOUT_HEIGHT = 740;
const IPHONE_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

type Viewport = { height: number; offsetTop: number; scale: number };
const FULL: Viewport = { height: LAYOUT_HEIGHT, offsetTop: 0, scale: 1 };

const CASES: { name: string; steps: Viewport[] }[] = [
  { name: '키보드 336', steps: [{ height: 404, offsetTop: 0, scale: 1 }] },
  {
    name: '두 번에 나눠 올라옴(키보드 → 자동 완성 줄)',
    steps: [
      { height: 480, offsetTop: 0, scale: 1 },
      { height: 404, offsetTop: 0, scale: 1 },
    ],
  },
  { name: '사파리가 화면을 200 밀어 올림', steps: [{ height: 404, offsetTop: 200, scale: 1 }] },
  { name: '확대 1.143 · 끝까지 밀림', steps: [{ height: 353, offsetTop: 387, scale: 1.143 }] },
  // 입력칸 글자가 14라 iOS가 16 ÷ 14 = 1.143배로 확대한다 — 지금 실기기에서 늘 일어나는 상태
  { name: '확대 1.143 · 밀림 없음', steps: [{ height: 353, offsetTop: 0, scale: 1.143 }] },
  { name: '확대 1.143 · 중간까지 밀림', steps: [{ height: 353, offsetTop: 150, scale: 1.143 }] },
  {
    name: '확대되면서 키보드가 올라오고 나서 밀림',
    steps: [
      { height: 690, offsetTop: 20, scale: 1.072 },
      { height: 353, offsetTop: 60, scale: 1.143 },
      { height: 353, offsetTop: 387, scale: 1.143 },
    ],
  },
  { name: '작은 아이폰 + 확대 1.143', steps: [{ height: 227, offsetTop: 300, scale: 1.143 }] },
  { name: '작은 아이폰(보이는 높이 260)', steps: [{ height: 260, offsetTop: 0, scale: 1 }] },
];

test.use({ viewport: { width: 393, height: LAYOUT_HEIGHT }, userAgent: IPHONE_UA });
test.skip(({ isMobile }) => !isMobile, '바텀시트는 모바일만');

async function setVisualViewport(page: Page, next: Viewport) {
  await page.evaluate(
    ({ height, offsetTop, scale, layout }) => {
      const vv = window.visualViewport!;
      const values = { height, offsetTop, scale };
      for (const [key, value] of Object.entries(values)) {
        Object.defineProperty(vv, key, { configurable: true, get: () => value });
      }
      // iOS Safari의 innerHeight는 확대한 만큼 줄고 키보드에는 줄지 않는다
      Object.defineProperty(window, 'innerHeight', {
        configurable: true,
        get: () => Math.round(layout / scale),
      });
      vv.dispatchEvent(new Event('resize'));
      vv.dispatchEvent(new Event('scroll'));
    },
    { ...next, layout: LAYOUT_HEIGHT },
  );
  // 다음 프레임에 자리를 맞춘다
  await page.waitForTimeout(100);
}

const rects = (page: Page) =>
  page.evaluate(() => {
    const at = (el: Element) => {
      const { top, bottom } = el.getBoundingClientRect();
      return { top: Math.round(top), bottom: Math.round(bottom) };
    };
    const sheet = document.querySelector('[role="dialog"]')!;
    return {
      sheet: at(sheet),
      input: at(document.activeElement!),
      submit: at([...sheet.querySelectorAll('button[type="submit"]')].at(-1)!),
    };
  });

async function openCancelSheet(page: Page) {
  resetOrderStore();
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'platform', { get: () => 'iPhone' }),
  );
  await setMockSession(page, 'loggedIn');
  await page.goto(`/orders/${P9_ORDER.approvedPaid}`);
  await page.getByRole('button', { name: '주문취소' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  // 올라오는 애니메이션(0.5초)이 끝난 자리에서 잰다
  await page.waitForTimeout(700);
  return dialog;
}

for (const { name, steps } of CASES) {
  test(`환불 계좌 시트 — ${name}: 누른 칸과 버튼이 보이는 범위 안에 있다`, async ({ page }) => {
    const dialog = await openCancelSheet(page);
    for (const field of [/예금주/, /계좌번호/]) {
      await setVisualViewport(page, FULL);
      await dialog.getByRole('textbox', { name: field }).tap();
      for (const step of steps) await setVisualViewport(page, step);
      const { height, offsetTop } = steps.at(-1)!;
      const r = await rects(page);
      const seen = JSON.stringify({ visible: [offsetTop, offsetTop + height], ...r });
      expect(r.input.top, seen).toBeGreaterThanOrEqual(Math.max(offsetTop, r.sheet.top));
      expect(r.input.bottom, seen).toBeLessThanOrEqual(r.submit.top);
      expect(r.submit.bottom, seen).toBeLessThanOrEqual(offsetTop + height);
      expect(r.sheet.top, seen).toBeGreaterThanOrEqual(offsetTop);
    }
  });
}

/**
 * 키보드에 맞춰 페이지 높이 자체가 줄어드는 브라우저(`interactiveWidget: 'resizes-content'` — Android Chrome · 최신 iOS Safari).
 * iPhone 17 · iOS 27.3 시뮬레이터(2026-12-31): 높이 714 → 384, 확대 1.142, 보이는 높이 336. 여기서는 창 높이를 실제로 줄인다.
 */
test('환불 계좌 시트 — 키보드에 맞춰 페이지 높이가 줄어도 누른 칸과 버튼이 보이고, 돌아오면 제자리다', async ({
  page,
}) => {
  const dialog = await openCancelSheet(page);
  const before = (await rects(page)).sheet;
  for (const field of [/예금주/, /계좌번호/]) {
    await dialog.getByRole('textbox', { name: field }).tap();
    await page.setViewportSize({ width: 393, height: 384 });
    await expect(async () => {
      const r = await rects(page);
      const seen = JSON.stringify(r);
      expect(r.input.top, seen).toBeGreaterThanOrEqual(r.sheet.top);
      expect(r.input.bottom, seen).toBeLessThanOrEqual(r.submit.top);
      expect(r.submit.bottom, seen).toBeLessThanOrEqual(384);
    }).toPass({ timeout: 3000 });
    await page.setViewportSize({ width: 393, height: LAYOUT_HEIGHT });
    await expect.poll(async () => (await rects(page)).sheet).toEqual(before);
  }
});

test('멤버 초대 시트(막대 손잡이 모양) — 확대 · 밀림이 겹쳐도 누른 칸과 버튼이 보이는 범위 안에 있다', async ({
  page,
}) => {
  await setMockSession(page, 'loggedIn');
  await page.goto('/hosting/hosts/11/members');
  await page.getByRole('button', { name: '멤버 초대하기' }).click();
  const dialog = page.getByRole('dialog', { name: '멤버 초대하기' });
  await expect(dialog).toBeVisible();
  await page.waitForTimeout(700);
  await dialog.getByRole('textbox').first().tap();
  await setVisualViewport(page, { height: 353, offsetTop: 387, scale: 1.143 });
  const input = await dialog.getByRole('textbox').first().boundingBox();
  const submit = await dialog.getByRole('button', { name: '초대하기' }).boundingBox();
  expect(input!.y).toBeGreaterThanOrEqual(387);
  expect(input!.y + input!.height).toBeLessThanOrEqual(submit!.y);
  expect(submit!.y + submit!.height).toBeLessThanOrEqual(740);
});

test('환불 계좌 시트 — 확대가 남은 채 키보드만 내려가도 시트가 제자리로 돌아온다', async ({
  page,
}) => {
  const dialog = await openCancelSheet(page);
  const before = (await rects(page)).sheet;
  await dialog.getByRole('textbox', { name: /계좌번호/ }).tap();
  await setVisualViewport(page, { height: 353, offsetTop: 387, scale: 1.143 });
  await setVisualViewport(page, { height: 647, offsetTop: 93, scale: 1.143 });
  expect((await rects(page)).sheet).toEqual(before);
});

test('환불 계좌 시트 — 키보드가 내려가면 시트가 제자리로 돌아온다', async ({ page }) => {
  const dialog = await openCancelSheet(page);
  const before = (await rects(page)).sheet;
  await dialog.getByRole('textbox', { name: /계좌번호/ }).tap();
  await setVisualViewport(page, { height: 404, offsetTop: 120, scale: 1 });
  await setVisualViewport(page, FULL);
  expect((await rects(page)).sheet).toEqual(before);
});
