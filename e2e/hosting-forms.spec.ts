import type { Page } from '@playwright/test';

import { saveStoredEvent, storedEvent } from '@/api/__mocks__/event-store';
import { v1RichContent } from '@/api/__mocks__/fixtures/v1-sections';
import { resetHostMockState } from '@/api/__mocks__/host.handlers';
import { resetHostingStore } from '@/api/__mocks__/hosting.handlers';
import { MOCK_S3_ORIGIN } from '@/api/__mocks__/upload-handlers';

import { setMockSession } from './support/auth';
import { goEventMenu, routeEventSdks } from './support/event-scope';
import { expect, test } from './support/fixtures';

/**
 * 호스팅 폼 저장 · 메뉴 이동(코드 전수 리뷰 2026-12-24 묶음 C — 5-3 · 5-5 · 5-8, 같은 꼴 둘). 훅 규칙은 vitest가 보고, 여기서는 실제
 * 입력칸 · 에디터(Tiptap) · Activity 보존 · 기록이 얽힌 흐름만 본다
 */
const resetStores = () => {
  resetHostMockState();
  resetHostingStore();
};
test.beforeEach(async ({ page }) => {
  resetStores();
  await routeEventSdks(page);
  await setMockSession(page, 'loggedIn');
});
test.afterEach(resetStores);

const saveButton = (page: Page) => page.getByRole('button', { name: '저장하기' });

/** 이 요청의 응답을 `release()`까지 붙잡는다 */
async function hold(page: Page, url: string | RegExp, method: string) {
  let release = () => {};
  const gate = new Promise<void>((resolve) => (release = resolve));
  await page.route(url, async (route) => {
    if (route.request().method() === method) await gate;
    await route.fallback();
  });
  return () => release();
}

test('기본 정보: 이름을 지우고 [저장하기]를 누르면 요청 없이 이유가 보인다 — 등록된 공연도 묻지 않는다(5-3)', async ({
  page,
  mockApi,
}) => {
  await page.goto('/hosting/events/101/info');
  await page.getByLabel('공연 이름').fill('');
  await expect(saveButton(page)).toBeEnabled();
  await expect(page.getByRole('button', { name: '미리보기' })).toBeDisabled();
  await saveButton(page).click();
  await expect(page.getByText('공연 이름을 입력해 주세요')).toBeVisible();
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
  expect(mockApi.calls().filter((c) => c.method === 'PATCH')).toEqual([]);
});

test('기본 정보: 저장 응답을 기다리며 이어 쓴 이름이 남고, 다시 저장된다(5-5)', async ({
  page,
}) => {
  await page.goto('/hosting/events/140/info');
  const name = page.getByLabel('공연 이름');
  await name.fill('첫 이름');
  const release = await hold(page, '**/api/v2/events/140/basic', 'PATCH');
  await saveButton(page).click();
  await name.fill('첫 이름 이어서');
  release();
  await expect.poll(() => storedEvent(140)!.name).toBe('첫 이름');
  await expect(saveButton(page)).toBeEnabled();
  await expect(name).toHaveValue('첫 이름 이어서');
  await saveButton(page).click();
  await expect.poll(() => storedEvent(140)!.name).toBe('첫 이름 이어서');
  await expect(saveButton(page)).toBeDisabled();
});

test('상세 정보: 본문 이미지를 올리는 중 탭을 바꿔도 고른 탭의 본문에 들어간다(5-8)', async ({
  page,
}) => {
  await page.route(`${MOCK_S3_ORIGIN}/**`, (route) =>
    route.fulfill({
      status: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'PUT, GET, OPTIONS',
        'Access-Control-Allow-Headers': '*',
      },
      body: '',
    }),
  );
  await page.goto('/hosting/events/140/detail');
  const tabs = page.getByTestId('section');
  await expect(tabs).toHaveCount(4);
  await page.getByRole('textbox', { name: /본문$/ }).click();
  await page.keyboard.type('이미지 앞');
  const release = await hold(page, '**/api/v2/events/140/images', 'POST');
  await page.getByLabel('본문 이미지 올리기').setInputFiles({
    name: 'a.png',
    mimeType: 'image/png',
    buffer: Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      'base64',
    ),
  });
  await tabs.nth(1).click();
  await expect(page.getByRole('textbox', { name: /본문$/ })).not.toContainText('이미지 앞');
  release();
  await expect(saveButton(page)).toBeEnabled();
  await tabs.nth(0).click();
  const editor = page.getByRole('textbox', { name: /본문$/ });
  await expect(editor).toContainText('이미지 앞');
  await expect(editor.locator('img[src]:not(.ProseMirror-separator)')).toHaveCount(1);
  await saveButton(page).click();
  await expect.poll(() => storedEvent(140)!.sections![0]!.content).toContain('<img');
});

test('상세 정보: v1 본문을 누르기만 하고 다른 섹션을 고쳐 저장하면 관객 화면에 링크 · 색 · 표가 그대로다(5-6)', async ({
  page,
}) => {
  const section = { contentFormat: 'MARKDOWN' as const, content: v1RichContent };
  saveStoredEvent({
    ...storedEvent(101)!,
    sections: [
      { ...section, sectionId: 1, title: '소개', sortOrder: 0 },
      { sectionId: 2, title: '안내', content: null, contentFormat: 'HTML', sortOrder: 1 },
    ],
  });
  await page.goto('/hosting/events/101/detail');
  const editor = page.getByRole('textbox', { name: /본문$/ });
  // 누르면 에디터가 끝에 빈 문단을 붙인다 — 사용자가 고친 것이 아니다
  await editor.getByText('우천 시에도 진행해요').click();
  await expect(editor.locator('> p').last()).toHaveText('');
  await expect(saveButton(page)).toBeDisabled();
  await page.getByRole('tab', { name: '안내' }).click();
  await editor.click();
  await page.keyboard.type('현장 예매도 있어요');
  await saveButton(page).click();
  await expect(page.getByRole('alertdialog', { name: '저장했어요' })).toBeVisible();
  expect(storedEvent(101)!.sections).toMatchObject([
    section,
    { content: '<p>현장 예매도 있어요</p>', contentFormat: 'HTML' },
  ]);
  await page.goto('/events/101');
  await expect(page.getByRole('link', { name: '예매 문의' })).toHaveAttribute(
    'href',
    'https://open.kakao.com/o/v1-booking',
  );
  await expect(page.getByRole('cell', { name: '15,000원' })).toBeVisible();
  await expect(page.getByText('일시 : 10월 31일').first()).toHaveCSS('color', 'rgb(252, 0, 0)');
  await expect(page.getByText('현장 예매도 있어요')).toBeVisible();
});

test('상세 정보: v1 본문에 한 글자라도 쓰면 그 섹션은 HTML로 저장된다', async ({ page }) => {
  saveStoredEvent({
    ...storedEvent(101)!,
    sections: [
      {
        sectionId: 1,
        title: '소개',
        content: '**굵게**',
        contentFormat: 'MARKDOWN',
        sortOrder: 0,
      },
    ],
  });
  await page.goto('/hosting/events/101/detail');
  await page.getByRole('textbox', { name: /본문$/ }).click();
  await page.keyboard.press('ControlOrMeta+End');
  await page.keyboard.type('!');
  await saveButton(page).click();
  await expect(page.getByRole('alertdialog', { name: '저장했어요' })).toBeVisible();
  const [saved] = storedEvent(101)!.sections!;
  expect(saved!.contentFormat).toBe('HTML');
  expect(saved!.content).toContain('<strong>굵게');
});

test('QR 체크인: 다시 들어오면 번호 입장 칸이 비어 있다(3-1과 같은 꼴)', async ({ page }) => {
  await page.goto('/hosting/events/101/qr');
  const field = page.getByRole('textbox', { name: '티켓 번호로 입장' });
  await field.fill('T1000118');
  await goEventMenu(page, '예매자 관리');
  await expect(page).toHaveURL('/hosting/events/101/guests');
  await goEventMenu(page, 'QR 체크인');
  await expect(page).toHaveURL('/hosting/events/101/qr');
  await expect(field).toHaveValue('');
});

test.describe('공연 메뉴 드로어(8-1과 같은 꼴)', () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== 'mobile', '드로어는 모바일');
  });
  const drawerLink = async (page: Page, name: string) => {
    await page.getByRole('button', { name: '공연 메뉴 열기' }).click();
    await page.getByRole('dialog').getByRole('link', { name }).click();
  };

  test('고른 메뉴지만 주소의 쿼리가 다르면 그 주소로 가고 드로어가 닫힌다', async ({ page }) => {
    await page.goto('/notices');
    await page.goto('/hosting/events/101/guests?tab=refunds');
    await drawerLink(page, '예매자 관리');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page).toHaveURL('/hosting/events/101/guests');
    await page.goBack();
    await expect(page).toHaveURL('/hosting/events/101/guests?tab=refunds');
    await page.goBack();
    await expect(page).toHaveURL('/notices');
  });

  test('지금 화면의 메뉴를 누르면 드로어만 닫힌다', async ({ page }) => {
    await page.goto('/notices');
    await page.goto('/hosting/events/101/guests');
    await drawerLink(page, '예매자 관리');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page).toHaveURL('/hosting/events/101/guests');
    await page.goBack();
    await expect(page).toHaveURL('/notices');
  });
});
