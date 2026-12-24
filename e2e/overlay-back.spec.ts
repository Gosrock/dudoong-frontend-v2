import type { Page } from '@playwright/test';

import {
  hostCheckIn,
  listMyTickets,
  NEW_APPROVED_ORDER_UUID,
  resetTicketStore,
  TICKET_UUID,
} from '@/api/__mocks__/fixtures/my-ticket';
import { resetHostMockState } from '@/api/__mocks__/host.handlers';
import { resetHostingStore } from '@/api/__mocks__/hosting.handlers';

import { setMockSession } from './support/auth';
import { expect, test } from './support/fixtures';

/**
 * 오버레이와 뒤로가기 기록(코드 전수 리뷰 2026-12-24 — 2-2/4-5 · 2-3 · 4-6 · 4-9 · 8-1 · 8-2 · 8-4, patterns §6).
 * 닫은 오버레이는 기록을 남기지 않고(뒤로가기 한 번 = 앞 화면), 닫기를 거절하면 기록이 남아 다음 뒤로가기도 오버레이가 받는다.
 */
const resetStores = () => {
  resetTicketStore();
  resetHostMockState();
  resetHostingStore();
};
test.beforeEach(resetStores);
test.afterEach(resetStores);

/** 앞 화면 하나(`/notices`)를 둔 채 연다 — 뒤로가기 한 번이면 거기로 가야 한다 */
async function openFrom(page: Page, path: string) {
  await setMockSession(page, 'loggedIn');
  await page.goto('/notices');
  await page.goto(path);
}

async function openQr(page: Page, groupKey: string) {
  const group = page.locator(`[id="group-${groupKey}"]`);
  await expect(group).toBeVisible();
  const layer = page.getByRole('dialog', { name: '입장 QR' });
  // 옆 카드의 버튼 이름은 "… 카드로", 가운데 카드는 "입장 QR 보기" — 목록이 스스로 가운데를 맞추는 중이면 첫 누르기가 곧 QR을 연다
  await expect(async () => {
    if (!(await layer.isVisible())) await group.getByRole('button').click({ timeout: 1000 });
    await expect(layer).toBeVisible({ timeout: 1000 });
  }).toPass();
  await expect(layer).toBeVisible();
  return layer;
}
const receivedKey = () => listMyTickets().groups.find((g) => g.orderUuid === null)!.groupKey;

test.describe('입장 QR 층 · 선물 결과(2-2 · 4-5 · 4-6 · 4-9)', () => {
  test('바깥을 눌러 두 번 여닫아도 뒤로가기 한 번에 앞 화면으로', async ({ page }) => {
    await openFrom(page, '/tickets');
    for (let i = 0; i < 2; i += 1) {
      const layer = await openQr(page, NEW_APPROVED_ORDER_UUID);
      await page.getByTestId('qr-layer').click({ position: { x: 3, y: 3 } });
      await expect(layer).toHaveCount(0);
    }
    await page.goBack();
    await expect(page).toHaveURL('/notices');
  });

  test('뒤로가기는 QR 층만 닫고, 한 번 더 누르면 앞 화면으로', async ({ page }) => {
    await openFrom(page, '/tickets');
    const layer = await openQr(page, NEW_APPROVED_ORDER_UUID);
    await page.goBack();
    await expect(layer).toHaveCount(0);
    await expect(page).toHaveURL('/tickets');
    await page.goBack();
    await expect(page).toHaveURL('/notices');
  });

  test('선물 보내기 → 결과 화면 → [티켓 페이지로] 뒤 뒤로가기 한 번에 앞 화면으로', async ({
    page,
  }) => {
    await openFrom(page, '/tickets');
    const layer = await openQr(page, NEW_APPROVED_ORDER_UUID);
    await layer.getByRole('button', { name: '선물하기' }).click();
    const sheet = page.getByRole('dialog', { name: '티켓을 선물할까요?' });
    await sheet.getByRole('checkbox', { name: '티켓 선물하기 관련 유의사항 확인' }).check();
    await sheet.getByRole('button', { name: '티켓 선물하기' }).click();
    const done = page.getByRole('heading', { name: '선물 링크 생성 완료!' });
    await expect(done).toBeVisible();
    // 결과 화면이 스스로 닫히지 않는다(층 · 시트 기록을 걷는 뒤로가기를 자기 것으로 받지 않는다)
    await page.waitForTimeout(500);
    await expect(done).toBeVisible();
    await page.getByRole('button', { name: '티켓 페이지로' }).click();
    await expect(done).toHaveCount(0);
    await page.goBack();
    await expect(page).toHaveURL('/notices');
  });

  test('선물 반환 → [다른 공연 둘러보기] → 티켓탭에는 목록이 나온다', async ({ page }) => {
    await openFrom(page, '/tickets');
    const layer = await openQr(page, receivedKey());
    await layer.getByRole('button', { name: '선물 반환' }).click();
    await page.getByRole('button', { name: '선물 돌려주기' }).click();
    const done = page.getByRole('heading', { name: '선물 반송 완료' });
    await expect(done).toBeVisible();
    await page.getByRole('link', { name: '다른 공연 둘러보기' }).click();
    await expect(page).toHaveURL('/');
    await page.goBack();
    await expect(page).toHaveURL('/tickets');
    await expect(page.getByTestId('ticket-group').first()).toBeVisible();
    await expect(done).toHaveCount(0);
    await page.goBack();
    await expect(page).toHaveURL('/notices');
  });

  test('반환 시트를 연 사이 입장 처리됐으면 시트에 안내가 남는다(Gift_400_7)', async ({ page }) => {
    await openFrom(page, '/tickets');
    const layer = await openQr(page, receivedKey());
    await layer.getByRole('button', { name: '선물 반환' }).click();
    const sheet = page.getByRole('dialog', { name: '선물을 돌려주시겠어요?' });
    await expect(sheet).toBeVisible();
    expect(hostCheckIn(101, TICKET_UUID.received).result).toBe('ENTERED');
    await sheet.getByRole('button', { name: '선물 돌려주기' }).click();
    // 뒤 카드가 최신 상태로 바뀐 뒤에도 시트와 안내가 남아 있다
    await expect(page.getByTestId('ticket-back').first()).toHaveAttribute('data-state', 'ENTERED');
    await expect(sheet.getByRole('alert')).toBeVisible();
  });
});

test.describe('닫기를 묻는 시트(2-3)', () => {
  test('옵션 만들기: 뒤로가기 → [계속 수정하기] → 다시 뒤로가기도 묻는다, [닫기]면 기록이 남지 않는다', async ({
    page,
  }) => {
    await openFrom(page, '/hosting/events/101/tickets');
    await page
      .getByTestId('ticket-card')
      .filter({ hasText: '초대권' })
      .getByRole('button', { name: '티켓 옵션 추가' })
      .click();
    await page.getByRole('button', { name: '새 옵션 직접 만들기' }).click();
    const create = page.getByRole('dialog', { name: '새 옵션 직접 만들기' });
    await create.getByLabel('옵션 이름').fill('좋은 자리');
    const confirm = page.getByRole('alertdialog', { name: '옵션 만들기를 그만둘까요?' });
    for (let i = 0; i < 2; i += 1) {
      await page.goBack();
      await expect(confirm).toBeVisible();
      await confirm.getByRole('button', { name: '계속 수정하기' }).click();
      await expect(confirm).toHaveCount(0);
      await expect(page).toHaveURL('/hosting/events/101/tickets');
      await expect(create.getByLabel('옵션 이름')).toHaveValue('좋은 자리');
    }
    await page.goBack();
    // PC 창의 ✕도 이름이 "닫기"다 — ✕는 묻는 창만 닫으므로 글자가 보이는 아래 버튼을 고른다
    await confirm.getByRole('button', { name: '닫기' }).filter({ hasText: '닫기' }).click();
    await expect(confirm).toHaveCount(0);
    await expect(create).toHaveCount(0);
    await page.goBack();
    await expect(page).toHaveURL('/notices');
  });

  test('요청 중 뒤로가기는 시트를 닫지 않고, 다시 눌러도 화면을 떠나지 않는다', async ({
    page,
  }) => {
    await openFrom(page, '/tickets');
    const layer = await openQr(page, NEW_APPROVED_ORDER_UUID);
    await layer.getByRole('button', { name: '선물하기' }).click();
    const sheet = page.getByRole('dialog', { name: '티켓을 선물할까요?' });
    await sheet.getByRole('checkbox', { name: '티켓 선물하기 관련 유의사항 확인' }).check();
    let finish = () => {};
    const gate = new Promise<void>((resolve) => (finish = resolve));
    await page.route('**/api/v2/me/tickets/*/gift', async (route) => {
      await gate;
      await route.fallback();
    });
    await sheet.getByRole('button', { name: '티켓 선물하기' }).click();
    for (let i = 0; i < 3; i += 1) {
      await page.goBack();
      await expect(page).toHaveURL('/tickets');
      await expect(sheet).toBeVisible();
    }
    finish();
    await expect(page.getByRole('heading', { name: '선물 링크 생성 완료!' })).toBeVisible();
  });
});

test.describe('햄버거 드로어(8-1 · 8-4)', () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', '드로어는 모바일');
  });

  test('쿼리만 다른 같은 화면의 메뉴를 누르면 드로어가 닫히고 그 주소로 간다', async ({ page }) => {
    await openFrom(page, '/hosting?tab=hosts');
    await page.getByRole('button', { name: '메뉴 열기' }).click();
    const drawer = page.getByRole('dialog');
    await drawer.getByRole('link', { name: '공연 준비하기' }).click();
    await expect(page).toHaveURL('/hosting');
    await expect(drawer).toHaveCount(0);
    await page.goBack();
    await expect(page).toHaveURL('/hosting?tab=hosts');
    await page.goBack();
    await expect(page).toHaveURL('/notices');
  });

  test('알림 벨로 간 뒤 뒤로가기 두 번이면 메뉴를 연 화면을 지나 앞 화면으로', async ({ page }) => {
    await openFrom(page, '/orders');
    await page.getByRole('button', { name: '메뉴 열기' }).click();
    await page.getByRole('dialog').getByRole('link', { name: /^알림/ }).click();
    await expect(page).toHaveURL('/mypage/notifications');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await page.goBack();
    await expect(page).toHaveURL('/orders');
    await page.goBack();
    await expect(page).toHaveURL('/notices');
  });
});

test('공연 메뉴 드로어의 알림 벨도 뒤로가기 두 번이면 앞 화면으로(8-4와 같은 꼴)', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile', '드로어는 모바일');
  await openFrom(page, '/hosting/events/101/guests');
  await page.getByRole('button', { name: '공연 메뉴 열기' }).click();
  await page.getByRole('dialog').getByRole('link', { name: /^알림/ }).click();
  await expect(page).toHaveURL('/mypage/notifications');
  await page.goBack();
  await expect(page).toHaveURL(/\/hosting\/events\/101\/guests/);
  await page.goBack();
  await expect(page).toHaveURL('/notices');
});

test('공연 취소에 성공한 뒤 뒤로가기 한 번에 앞 화면으로(2-2)', async ({ page }) => {
  await openFrom(page, '/hosting/events/101/dashboard');
  await page.getByRole('button', { name: '공연 취소하기' }).click();
  const dialog = page.getByRole('dialog', { name: /취소/ });
  await dialog.getByRole('textbox').fill('공연장 사정');
  await dialog.getByRole('checkbox').click();
  await dialog.getByRole('button', { name: '취소하기', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await page.goBack();
  await expect(page).toHaveURL('/notices');
});

test('가입 창을 Esc로 닫으면 쓴 콜백 주소가 기록에 남지 않는다(8-2)', async ({ page }) => {
  await setMockSession(page, 'anonymous');
  await page.goto('/notices');
  await page.goto('/login');
  await page.getByRole('button', { name: '카카오 로그인' }).click();
  await page.getByRole('link', { name: '신규 사용자(가입)' }).click();
  await expect(page.getByRole('heading', { name: '회원가입' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/\/login/);
  const seen: string[] = [];
  for (let i = 0; i < 3; i += 1) {
    await page.goBack();
    seen.push(page.url());
  }
  expect(seen.filter((u) => u.includes('/kakao/callback'))).toEqual([]);
});
