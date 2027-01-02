import { setMockSession } from './support/auth';
import { expect, test } from './support/fixtures';

/**
 * 오프라인 안내(이슈 #784-3, `src/app/OfflineNotice.tsx`). 끊긴 동안 조회는 실패하지 않고 멈춰 있어(TanStack Query `networkMode: 'online'`)
 * 화면이 뼈대로 남는다 — 앱 전체에서 토스트 하나로 알리고, 다시 연결되면 토스트가 사라지고 멈춘 조회가 이어진다.
 */
const NOTICE = '인터넷 연결을 확인해 주세요.';

test.afterEach(async ({ context }) => {
  await context.setOffline(false);
});

test('끊긴 채 화면을 열면 안내가 남아 있고, 다시 연결되면 사라지며 조회가 이어진다', async ({
  page,
  context,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile', '드로어로 옮긴다');
  await setMockSession(page, 'loggedIn');
  await page.goto('/');
  await page.getByRole('button', { name: '메뉴 열기' }).click();
  const orders = page.getByRole('dialog').getByRole('link', { name: '주문 내역' });
  await expect(orders).toBeVisible();
  // 끊기기 전에 화면 틀을 미리 받아 둔다
  await page.waitForLoadState('networkidle');

  await context.setOffline(true);
  await orders.click();
  await expect(page).toHaveURL('/orders');
  await expect(page.getByText(NOTICE)).toBeVisible();
  // 보통 토스트(3초)와 달리 끊긴 동안 남는다
  await page.waitForTimeout(4000);
  await expect(page.getByText(NOTICE)).toBeVisible();
  await expect(page.getByRole('link', { name: /상세내역/ })).toHaveCount(0);

  await context.setOffline(false);
  await expect(page.getByText(NOTICE)).toHaveCount(0);
  await expect(page.getByRole('link', { name: /상세내역/ }).first()).toBeVisible();
});

test('잠깐 끊겼다 이어지면 안내가 뜨지 않는다', async ({ page, context }) => {
  await page.goto('/');
  await expect(page.getByRole('main')).toBeVisible();
  await context.setOffline(true);
  await page.waitForTimeout(500);
  await context.setOffline(false);
  await page.waitForTimeout(3000);
  await expect(page.getByText(NOTICE)).toHaveCount(0);
});
