import type { Page } from '@playwright/test';

import { GIFT_TOKEN, resetTicketStore } from '@/api/__mocks__/fixtures/my-ticket';
import { GUEST_ORDER } from '@/api/__mocks__/guest-store';
import { resetHostMockState } from '@/api/__mocks__/host.handlers';
import { MOCK_INVITE_TOKEN } from '@/api/__mocks__/host-store';
import { resetHostingStore } from '@/api/__mocks__/hosting.handlers';
import { CANCEL_EVENT_UNCERTAIN_MESSAGE } from '@/features/hosting/event/model/event-cancel';

import { setMockSession } from './support/auth';
import { expect, test } from './support/fixtures';

/**
 * 끊긴 변경 · 느린 서버(스테이징 테스트 버그 2 · 4 · 6, 2026-12-23). 응답을 못 받았는데 서버에는 반영된 경우를 화면이 조회로 확인해
 * 성공으로 잇는지, 변경을 **다시 보내지 않는지** 본다(patterns §4-5).
 */
const resetStores = () => {
  resetHostMockState();
  resetHostingStore();
  resetTicketStore();
};
test.beforeEach(resetStores);
test.afterEach(resetStores);

/** 서버까지 보내 반영시키고(`applied`) 응답만 끊는다 */
const loseResponse = (page: Page, url: string, { applied = true } = {}) =>
  page.route(url, async (route) => {
    if (route.request().method() !== 'POST') return route.fallback();
    if (applied) await route.fetch();
    await route.abort('connectionreset');
  });

/** 이제부터 조회(GET)에 답하지 않는다 — 변경 뒤 다시 읽기가 멈춘 서버 */
const stallReads = (page: Page) =>
  page.route('**/api/v2/**', (route) =>
    route.request().method() === 'GET' ? undefined : route.fallback(),
  );

const CHECKING = '결과를 확인하고 있어요. 잠시만 기다려 주세요.';

test('선물받기 → 받은 티켓 카드가 골라진 티켓탭 + "선물을 받았어요", 주소는 /tickets', async ({
  page,
}) => {
  await setMockSession(page, 'loggedIn');
  // 티켓탭을 먼저 봐서 옛 목록이 캐시에 있어도 받은 카드로 간다
  await page.goto('/tickets');
  await expect(page.getByTestId('ticket-group').first()).toHaveAttribute('data-active', 'true');
  await page.goto(`/gifts/${GIFT_TOKEN.forMe}`);
  await page.getByRole('button', { name: '선물받기' }).click();
  await expect(page.getByText('선물을 받았어요')).toBeVisible();
  await expect(page).toHaveURL(/\/tickets$/);
  const active = page.locator('[data-testid="ticket-group"][data-active="true"]');
  await expect(active).toHaveCount(1);
  await expect(active).toHaveAttribute('id', /^group-ticket:/);
  await expect(active).toBeInViewport({ ratio: 0.9 });
  await expect(active.getByTestId('state-chip')).toHaveText('선물티켓');
});

test('선물받기 응답이 끊겨도 반영됐으면 받은 티켓 카드로 — PG-4는 한 번', async ({
  page,
  mockApi,
}) => {
  await setMockSession(page, 'loggedIn');
  await loseResponse(page, '**/api/v2/gifts/*/accept');
  await page.goto(`/gifts/${GIFT_TOKEN.forMe}`);
  await page.getByRole('button', { name: '선물받기' }).click();
  await expect(page).toHaveURL(/\/tickets$/);
  await expect(page.locator('[data-testid="ticket-group"][data-active="true"]')).toHaveAttribute(
    'id',
    /^group-ticket:/,
  );
  expect(mockApi.calls().filter((c) => c.path.endsWith('/accept'))).toHaveLength(1);
});

test('초대 수락 응답이 끊겨도 반영됐으면 "멤버가 됐어요" — H-20은 한 번', async ({
  page,
  mockApi,
}) => {
  await setMockSession(page, 'loggedIn');
  await loseResponse(page, '**/api/v2/host-invitations/*/accept');
  await page.goto(`/host-invitations/${MOCK_INVITE_TOKEN.valid}`);
  await page.getByRole('button', { name: '수락하기' }).click();
  await expect(page.getByRole('heading', { name: '‘소음공작소’의 멤버가 됐어요!' })).toBeVisible();
  expect(mockApi.calls().filter((c) => c.path.endsWith('/accept'))).toHaveLength(1);
});

test('호스트 만들기 응답이 끊겨도 만들어졌으면 호스트 탭에 새 호스트 하나 — PH-2는 한 번', async ({
  page,
  mockApi,
}) => {
  await setMockSession(page, 'loggedIn');
  await loseResponse(page, '**/api/v2/hosts');
  await page.goto('/hosting/new/hosts');
  await page.getByLabel('호스트 이름').fill('끊긴 밴드');
  await page.getByRole('combobox', { name: '연락처 유형 1' }).click();
  await page.getByRole('option', { name: '유튜브' }).click();
  await page.getByLabel('연락처 1').fill('https://youtube.com/@newband');
  await page.getByRole('button', { name: '완료', exact: true }).click();
  await expect(page).toHaveURL('/hosting?tab=hosts');
  await expect(page.getByTestId('my-host').first().getByRole('link')).toHaveText('끊긴 밴드');
  await expect(page.getByTestId('my-host')).toHaveCount(2);
  expect(
    mockApi.calls().filter((c) => c.method === 'POST' && c.path === '/api/v2/hosts'),
  ).toHaveLength(1);
});

async function openCancel(page: Page) {
  await setMockSession(page, 'loggedIn');
  await page.goto('/hosting/events/101/dashboard');
  await page.getByTestId('event-cancel').getByRole('button', { name: '공연 취소하기' }).click();
  const dialog = page.getByRole('dialog', { name: '공연을 취소할까요?' });
  await dialog.getByRole('textbox', { name: '취소 사유' }).fill('공연장 사정');
  await dialog.getByRole('checkbox').check();
  return { dialog, submit: dialog.getByRole('button', { name: '취소하기', exact: true }) };
}

test('공연 취소 — 취소 뒤 다시 읽는 조회가 멈춰도 창은 바로 닫힌다', async ({ page }) => {
  const { dialog, submit } = await openCancel(page);
  await stallReads(page);
  await submit.click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByTestId('event-canceled')).toContainText('취소된 공연이에요.');
});

test('공연 취소 응답이 끊겨도 취소됐으면 창이 닫히고 결과 — E-11은 한 번', async ({
  page,
  mockApi,
}) => {
  const { dialog, submit } = await openCancel(page);
  await loseResponse(page, '**/api/v2/events/101/cancel');
  await submit.click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByTestId('event-canceled')).toContainText('취소된 공연이에요.');
  await expect(page.getByTestId('event-cancel-result')).toContainText('건을 거절·취소했');
  expect(mockApi.calls().filter((c) => c.path.endsWith('/cancel'))).toHaveLength(1);
});

test('공연 취소가 서버에 닿지 않았으면 — 확인하는 중 안내 → 창은 열린 채 사유가 남고 다시 누를 수 있다', async ({
  page,
}) => {
  test.setTimeout(60_000);
  const { dialog, submit } = await openCancel(page);
  await loseResponse(page, '**/api/v2/events/101/cancel', { applied: false });
  await submit.click();
  await expect(page.getByText(CHECKING)).toBeVisible();
  await expect(page.getByText(CANCEL_EVENT_UNCERTAIN_MESSAGE)).toBeVisible({ timeout: 25_000 });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('textbox', { name: '취소 사유' })).toHaveValue('공연장 사정');
  await expect(submit).toBeEnabled();

  // 창을 닫고 대시보드 [주문 처리하기]로 이어도 처음 사유로 보낸다
  await page.unroute('**/api/v2/events/101/cancel');
  await dialog.getByRole('button', { name: '돌아가기' }).click();
  await expect(dialog).toHaveCount(0);
  await page.getByRole('button', { name: '주문 처리하기' }).click();
  await expect(page.getByTestId('event-canceled')).toContainText('사유: 공연장 사정');
});

test('공연 취소 — 확인하지 못해 열린 창은 뒤늦게 취소가 보이면 닫히고 결과를 보인다', async ({
  page,
}) => {
  test.setTimeout(60_000);
  const { dialog, submit } = await openCancel(page);
  let down = true;
  await page.route('**/api/v2/events/101/manage', (route) =>
    down ? route.abort('connectionreset') : route.fallback(),
  );
  await loseResponse(page, '**/api/v2/events/101/cancel');
  await submit.click();
  await expect(page.getByText(CANCEL_EVENT_UNCERTAIN_MESSAGE)).toBeVisible({ timeout: 25_000 });
  await expect(dialog).toBeVisible();
  down = false;
  await expect(dialog).toHaveCount(0, { timeout: 10_000 });
  await expect(page.getByTestId('event-canceled')).toContainText('취소된 공연이에요.');
  await expect(page.getByTestId('event-canceled')).not.toContainText('확인하지 못했어요');
  await expect(page.getByTestId('event-cancel')).toHaveCount(0);
});

test('간편 공연 만들기 — 새 호스트를 만든 뒤 목록이 늦게 와도 Step1로 돌아가지 않는다', async ({
  page,
}) => {
  await setMockSession(page, 'loggedIn');
  await page.goto('/hosting/new/events?step=1');
  await page.getByRole('button', { name: '새 호스트 추가' }).click();
  await page.getByLabel('호스트 이름').fill('느린 밴드');
  await page.getByRole('combobox', { name: '연락처 유형 1' }).click();
  await page.getByRole('option', { name: '유튜브' }).click();
  await page.getByLabel('연락처 1').fill('https://youtube.com/@slowband');
  await page.route('**/api/v2/me/hosts*', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await route.fallback();
  });
  await page.getByRole('button', { name: '다음' }).click();
  await expect(page.getByTestId('selected-host')).toHaveText('느린 밴드');
  await expect(page).toHaveURL(/\/hosting\/new\/events\?step=2&hostId=\d+$/);
});

test.describe('나머지 화면 — 변경 뒤 조회가 멈춰도 창 · 버튼이 풀린다(patterns §6)', () => {
  const orderDetail = (page: Page) =>
    page.getByRole('dialog').filter({ has: page.getByTestId('order-detail') });

  test('예매자 주문 승인 — 상세와 뒤 목록이 바로 승인 완료', async ({ page }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto(`/hosting/events/101/guests?order=${GUEST_ORDER.pendingTransfer}`);
    const detail = orderDetail(page);
    await expect(detail.getByTestId('detail-status')).toHaveText('승인 대기');
    await stallReads(page);
    await detail.getByRole('button', { name: '승인' }).click();
    await expect(detail.getByTestId('detail-status')).toHaveText('승인 완료');
    await expect(detail.getByRole('button', { name: '승인' })).toHaveCount(0);
  });

  test('예매자 주문 승인 응답이 끊겨도 승인됐으면 승인 완료 — PR-3은 한 번', async ({
    page,
    mockApi,
  }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto(`/hosting/events/101/guests?order=${GUEST_ORDER.pendingTransfer}`);
    const detail = orderDetail(page);
    await loseResponse(page, '**/api/v2/events/101/orders/*/approve');
    await detail.getByRole('button', { name: '승인' }).click();
    await expect(detail.getByTestId('detail-status')).toHaveText('승인 완료');
    expect(mockApi.calls().filter((c) => c.path.endsWith('/approve'))).toHaveLength(1);
  });

  test('멤버 삭제 — 확인 창이 바로 닫히고 목록에서 빠진다', async ({ page }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting/hosts/11/members');
    const members = page.getByTestId('member-role');
    await expect(members).toHaveCount(4);
    await page.getByRole('button', { name: '이드럼 메뉴' }).click();
    await page.getByRole('menuitem', { name: '멤버 삭제' }).click();
    const confirm = page.getByRole('alertdialog', { name: '이드럼님을 멤버에서 삭제할까요?' });
    await stallReads(page);
    await confirm.getByRole('button', { name: '삭제하기' }).click();
    await expect(confirm).toHaveCount(0);
    await expect(members).toHaveCount(3);
  });

  test('티켓 삭제 — 확인 창이 바로 닫히고 카드가 빠진다', async ({ page }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting/events/101/tickets');
    const cards = page.getByTestId('ticket-card');
    await expect(cards).toHaveCount(3);
    await page.getByRole('button', { name: '초대권 메뉴' }).click();
    await page.getByRole('menuitem', { name: '삭제하기' }).click();
    await stallReads(page);
    await page.getByRole('alertdialog').getByRole('button', { name: '삭제' }).click();
    await expect(page.getByRole('alertdialog')).toHaveCount(0);
    await expect(cards).toHaveCount(2);
  });
});
