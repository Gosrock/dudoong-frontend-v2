import type { Page } from '@playwright/test';

import {
  NEW_APPROVED_ORDER_UUID,
  resetTicketStore,
  TICKET_UUID,
} from '@/api/__mocks__/fixtures/my-ticket';

import { setMockSession } from './support/auth';
import { centerCard, toLayerTicket } from './support/carousel';
import { expect, test } from './support/fixtures';

/**
 * P8-L 라우트 로직 — 티켓탭 `/tickets`(보호, 브라우저 조회). 화면 모양은 QA 시나리오(`qa/scenarios/tickets.qa.ts`)가 본다.
 */

/** 묶음 카드를 가운데로 넘기고 눌러 입장 QR 층을 연다(P8-V) */
async function openQr(page: Page, groupKey: string) {
  const group = page.locator(`#group-${groupKey}`);
  await centerCard(group);
  await group.getByRole('button', { name: '입장 QR 보기' }).click();
  return page.getByRole('dialog', { name: '입장 QR' });
}
test.beforeEach(() => resetTicketStore());

test.describe('티켓탭', () => {
  test('비로그인이면 로그인으로 가고 돌아올 곳은 /tickets', async ({ page }) => {
    await setMockSession(page, 'anonymous');
    await page.goto('/tickets');
    await expect(page).toHaveURL('/login?redirect=%2Ftickets');
  });

  test('들어가면 T-1·T-3만(브라우저), T-2는 카드를 열 때만 — 열면 공지 바가 풀린다', async ({
    page,
    mockApi,
  }) => {
    await setMockSession(page, 'loggedIn');
    const res = await page.goto('/tickets');
    expect(res?.status()).toBe(200);
    await expect(page.getByRole('status')).toContainText('NEW 티켓 주문이 승인되었습니다!');
    const detail = (p: string) => /^\/api\/v2\/me\/tickets\/(?!new-approved)/.test(p);
    expect(mockApi.calls().filter((c) => detail(c.path))).toEqual([]);
    expect(
      mockApi
        .calls()
        .filter((c) => c.path.startsWith('/api/v2/me/tickets'))
        .every((c) => c.from === 'browser'),
    ).toBe(true);

    await openQr(page, NEW_APPROVED_ORDER_UUID);
    await expect(page.getByTestId('qr-value')).toHaveAttribute('data-value', TICKET_UUID.approved);
    expect(
      mockApi
        .calls()
        .filter((c) => detail(c.path))
        .map((c) => c.path),
    ).toEqual([`/api/v2/me/tickets/${TICKET_UUID.approved}`]);
    await expect(page.getByRole('status')).toHaveCount(0);
  });

  test('상태가 섞인 주문도 카드 칩은 하나(개수 없음) — 페이저로 넘기면 그 티켓 상태로 바뀐다', async ({
    page,
  }) => {
    // GUI 2301:69515 · 사용자 결정 2026-11-08(디자인 확인 요청 1262:286). 이 주문은 승인완료 · 선물 대기중 · 선물완료 3장
    await setMockSession(page, 'loggedIn');
    await page.goto('/tickets');
    const chip = page.locator(`#group-${NEW_APPROVED_ORDER_UUID}`).getByTestId('state-chip');
    // 칩은 가운데 카드에만 있다(GUI 2301:69515)
    await centerCard(page.locator(`#group-${NEW_APPROVED_ORDER_UUID}`));
    // 옆 카드를 누르면 넘어가기만 한다
    await expect(page.getByRole('dialog', { name: '입장 QR' })).toHaveCount(0);
    await expect(chip).toHaveCount(1);
    await expect(chip).toHaveText('승인완료');

    const layer = await openQr(page, NEW_APPROVED_ORDER_UUID);
    await toLayerTicket(layer, 2);
    await expect(layer.getByText('(2/3)')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(layer).toHaveCount(0);
    await expect(chip).toHaveCount(1);
    await expect(chip).toHaveText('선물 대기중');
  });

  test('입장 QR을 열면 옆 묶음의 포스터가 비치지 않고, 닫으면 돌아온다', async ({ page }) => {
    // GUI 2301:70415(모바일 — 양옆 회색 카드) · 2322:89404(PC — 좌우 버튼만)
    await setMockSession(page, 'loggedIn');
    await page.goto('/tickets');
    const others = page.locator('[data-testid="ticket-group"][data-active="false"]');
    const layer = await openQr(page, NEW_APPROVED_ORDER_UUID);
    const total = await others.count();
    expect(total).toBeGreaterThan(0);
    await expect(others.filter({ visible: true })).toHaveCount(0);

    await page.keyboard.press('Escape');
    await expect(layer).toHaveCount(0);
    await expect(others.filter({ visible: true })).toHaveCount(total);
  });

  test('티켓이 한 장뿐인 묶음은 QR을 열어도 옆 포스터를 감추지 않는다', async ({ page }) => {
    // GUI 2569:28930 `(1/1)` — 양옆 포스터가 딤 뒤로 비친다
    await setMockSession(page, 'loggedIn');
    await page.goto('/tickets');
    const received = page.locator('[id^="group-ticket:"]').first();
    await centerCard(received);
    await received.getByRole('button', { name: '입장 QR 보기' }).click();
    await expect(page.getByRole('dialog', { name: '입장 QR' })).toContainText('(1/1)');
    const others = page.locator('[data-testid="ticket-group"][data-active="false"]');
    const total = await others.count();
    expect(total).toBeGreaterThan(0);
    await expect(others.filter({ visible: true })).toHaveCount(total);
  });

  test('선물 보내기 → 링크 생성 → 같은 티켓은 QR 대신 선물 대기 안내', async ({
    page,
    mockApi,
  }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto('/tickets');
    const layer = await openQr(page, NEW_APPROVED_ORDER_UUID);
    await expect(page.getByTestId('qr-value')).toBeVisible();
    await layer.getByRole('button', { name: '선물하기' }).click();
    const sheet = page.getByRole('dialog', { name: '티켓을 선물할까요?' });
    const send = sheet.getByRole('button', { name: '티켓 선물하기' });
    // 유의사항 확인 체크 전에는 보낼 수 없다(#19)
    await expect(send).toBeDisabled();
    await sheet.getByRole('checkbox', { name: '티켓 선물하기 관련 유의사항 확인' }).check();
    await send.click();
    await expect(page.getByRole('heading', { name: '선물 링크 생성 완료!' })).toBeVisible();
    await expect(page.getByTestId('gift-link')).toHaveAttribute(
      'data-value',
      /\/gifts\/mock-gift-new-\d+$/,
    );
    await page.getByRole('textbox', { name: '선물 대상 메모' }).fill('친구');
    await page.getByRole('textbox', { name: '선물 대상 메모' }).press('Enter');
    await expect(page.getByText('메모를 저장했어요')).toBeVisible();
    await page.getByRole('button', { name: '티켓 페이지로' }).click();
    await openQr(page, NEW_APPROVED_ORDER_UUID);
    await expect(page.getByTestId('qr-notice')).toHaveText('선물중인 티켓');
    await expect(page.getByTestId('qr-value')).toHaveCount(0);
    const posts = mockApi.calls().filter((c) => c.method === 'POST');
    expect(posts.map((c) => c.path)).toEqual([`/api/v2/me/tickets/${TICKET_UUID.approved}/gift`]);
    // 메모는 링크 생성 뒤 PG-8(PATCH)로
    expect(
      mockApi.calls().filter((c) => c.method === 'PATCH' && c.path.startsWith('/api/v2/me/gifts/')),
    ).toHaveLength(1);
  });
});
