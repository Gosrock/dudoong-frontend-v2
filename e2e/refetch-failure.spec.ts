import type { Page } from '@playwright/test';
import { delay, http } from 'msw';

import {
  listMyTickets,
  NEW_APPROVED_ORDER_UUID,
  resetTicketStore,
} from '@/api/__mocks__/fixtures/my-ticket';
import { resetHostMockState } from '@/api/__mocks__/host.handlers';
import { resetHostingStore } from '@/api/__mocks__/hosting.handlers';
import { errors, fail } from '@/api/__mocks__/respond';

import { setMockSession } from './support/auth';
import { expect, test } from './support/fixtures';

/**
 * 조회 실패 · 무한 목록 · 표(코드 전수 리뷰 2026-12-24 묶음 B) — 화면에 값이 있는 채 다시 읽기가 실패하거나, 실패한 화면에서
 * 새로고침 없이 벗어나는 길(patterns §4-5).
 */
const resetStores = () => {
  resetTicketStore();
  resetHostMockState();
  resetHostingStore();
};
test.beforeEach(resetStores);
test.afterEach(resetStores);

/** 다른 탭에 갔다 온 것처럼 — TanStack Query의 창 복귀 재조회 */
const comeBack = (page: Page) =>
  page.evaluate(() => window.dispatchEvent(new Event('visibilitychange')));

/** 승인된 묶음의 입장 QR 층을 연다 */
async function openLayer(page: Page) {
  const group = page.locator(`[id="group-${NEW_APPROVED_ORDER_UUID}"]`);
  // 가운데 카드가 아니면 첫 누름은 넘기기만 한다
  if ((await group.getAttribute('data-active')) !== 'true') await group.getByRole('button').click();
  await expect(group).toHaveAttribute('data-active', 'true');
  // 카드가 커지는 전환이 끝난 뒤에 — 도중에 누르면 Playwright가 누를 곳을 찾느라 캐러셀을 끝까지 민다(실제 마우스 입력은 그대로)
  await group.evaluate((el) =>
    Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished)),
  );
  await group.getByRole('button', { name: '입장 QR 보기' }).click();
  return page.getByRole('dialog', { name: '입장 QR' });
}

test.describe('입장 QR 층(4-1)', () => {
  const failDetail = http.get('*/api/v2/me/tickets/:uuid', ({ request, params }) =>
    params.uuid === 'new-approved' ? undefined : errors.serverError(request),
  );

  async function openFailed(page: Page) {
    const layer = await openLayer(page);
    await expect(layer.getByRole('alert')).toBeVisible();
    return layer;
  }

  test('[다시 시도]를 누르면 층이 열린 채 QR이 나온다', async ({ page, mockApi }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto('/tickets');
    mockApi.use(failDetail);
    const layer = await openFailed(page);
    mockApi.reset();
    await layer.getByRole('button', { name: '다시 시도' }).click();
    await expect(layer.getByTestId('qr-value')).toBeVisible();
  });

  test('실패한 층을 닫았다가 다시 열면 다시 읽는다', async ({ page, mockApi }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto('/tickets');
    mockApi.use(failDetail);
    const layer = await openFailed(page);
    await page.keyboard.press('Escape');
    await expect(layer).toHaveCount(0);
    mockApi.reset();
    await page
      .locator(`[id="group-${NEW_APPROVED_ORDER_UUID}"]`)
      .getByRole('button', { name: '입장 QR 보기' })
      .click();
    await expect(layer.getByTestId('qr-value')).toBeVisible();
  });
});

test('선물을 취소하는 사이 상대가 받았으면 시트에 안내가 남고, 닫으면 층도 닫힌다', async ({
  page,
  mockApi,
}) => {
  await setMockSession(page, 'loggedIn');
  await page.goto('/tickets');
  const layer = await openLayer(page);
  await layer.getByRole('button', { name: '2번째 티켓으로' }).click();
  await layer.getByRole('button', { name: '선물 취소' }).click();
  const sheet = page.getByRole('dialog', { name: '선물을 취소할까요?' });
  await expect(sheet).toBeVisible();
  // 받는 순간 uuid가 바뀐다 — 옛 티켓 상세는 404
  mockApi.use(
    http.delete('*/api/v2/me/gifts/:giftId', ({ request }) =>
      fail(request, 400, 'Gift_400_3', '이미 처리된 선물입니다'),
    ),
    http.get('*/api/v2/me/tickets/:uuid', ({ request, params }) =>
      params.uuid === 'new-approved'
        ? undefined
        : fail(request, 404, 'IssuedTicket_404_1', '없는 티켓'),
    ),
  );
  await sheet.getByRole('button', { name: '선물 취소하기' }).click();
  await expect(sheet.getByRole('alert')).toHaveText('이미 처리된 선물이에요');
  await page.waitForTimeout(500);
  await expect(sheet.getByRole('alert')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(sheet).toHaveCount(0);
  await expect(layer).toHaveCount(0);
});

test('선물 결과 화면에서 헤더로 나갔다가 티켓에 다시 들어오면 목록이 나온다(PR #596 리뷰 60)', async ({
  page,
}) => {
  await setMockSession(page, 'loggedIn');
  await page.goto('/tickets');
  const key = listMyTickets().groups.find((g) => g.orderUuid === null)!.groupKey;
  const layer = page.getByRole('dialog', { name: '입장 QR' });
  await expect(async () => {
    if (!(await layer.isVisible()))
      await page.locator(`[id="group-${key}"]`).getByRole('button').click({ timeout: 1000 });
    await expect(layer).toBeVisible({ timeout: 1000 });
  }).toPass();
  await layer.getByRole('button', { name: '선물 반환' }).click();
  await page.getByRole('button', { name: '선물 돌려주기' }).click();
  const done = page.getByRole('heading', { name: '선물 반송 완료' });
  await expect(done).toBeVisible();
  await page.getByRole('banner').getByRole('link').first().click();
  await expect(page).toHaveURL('/');
  await page.evaluate(() => {
    const next = (window as unknown as { next: { router: { push: (href: string) => void } } }).next;
    next.router.push('/tickets');
  });
  await expect(page).toHaveURL('/tickets');
  await expect(page.getByTestId('ticket-group').first()).toBeVisible();
  await expect(done).toBeHidden();
  // 떠날 때 남은 결과 화면의 기록도 뒤로가기를 헛돌게 하지 않는다
  await page.goBack();
  await expect(page).toHaveURL('/');
});

test('태그를 켰다 끈 뒤에도 아래로 내리면 다음 페이지를 읽는다(2-1)', async ({ page, mockApi }) => {
  await page.setViewportSize({ width: 390, height: 500 });
  await page.goto('/events');
  await expect(page.getByRole('list').getByRole('link').first()).toBeVisible();
  await page.getByRole('button', { name: /^태그(\s*,|$)/ }).click();
  const chip = page
    .getByRole('dialog', { name: '태그 고르기' })
    .getByRole('button', { name: '락밴드', exact: true });
  await chip.click();
  await expect(page).toHaveURL(/tagIds=2/);
  await expect.poll(() => mockApi.calls().some((c) => c.path.includes('tagIds=2'))).toBe(true);
  // 캐시로 돌아온 목록의 다시 읽기가 화면을 그린 뒤에 끝나게
  mockApi.use(
    http.get('*/api/v2/events', async () => {
      await delay(300);
      return undefined;
    }),
  );
  await chip.click();
  await expect(page).toHaveURL(/\/events$/);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(800);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect
    .poll(() => mockApi.calls().some((c) => /\/events\?(?!.*tagIds).*page=1/.test(c.path)))
    .toBe(true);
});

test.describe('예매자 관리 표', () => {
  test('주문 체크박스에서 Space를 누르면 고르고 포커스가 남는다(6-8)', async ({ page }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting/events/101/guests');
    const box = page.getByRole('checkbox', { name: /주문 선택$/ }).first();
    await box.focus();
    await page.keyboard.press('Space');
    await expect(box).toBeChecked();
    await expect(box).toBeFocused();
    await page.keyboard.press('Space');
    await expect(box).not.toBeChecked();
  });

  test('창에 돌아온 재조회가 5xx여도 보던 명단이 남는다(6-4)', async ({ page, mockApi }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting/events/101/guests');
    await expect(page.getByTestId('order-row')).toHaveCount(10);
    mockApi.use(
      http.get('*/api/v2/events/101/orders', ({ request }) => errors.serverError(request)),
    );
    const failed = () =>
      mockApi.calls().filter((c) => c.path.includes('/events/101/orders') && c.status === 500);
    await comeBack(page);
    await expect.poll(() => failed().length).toBe(2);
    await page.waitForTimeout(300);
    await expect(page.getByTestId('order-row')).toHaveCount(10);
  });
});

test('공연 상세: 창에 돌아온 재조회가 5xx여도 티켓 목록이 남는다(F1)', async ({
  page,
  mockApi,
}) => {
  await page.goto('/events/101');
  const tickets = page.getByRole('button', { name: /잔여 \d+매/ }).locator('visible=true');
  await expect(tickets.first()).toBeVisible();
  mockApi.use(
    http.get('*/api/v2/events/101/ticket-items', ({ request }) => errors.serverError(request)),
  );
  await comeBack(page);
  await expect
    .poll(() => mockApi.calls().filter((c) => c.status === 500).length)
    .toBeGreaterThanOrEqual(2);
  await page.waitForTimeout(300);
  await expect(tickets.first()).toBeVisible();
  await expect(page.getByText('티켓 정보를 불러오지 못했어요.')).toHaveCount(0);
});
