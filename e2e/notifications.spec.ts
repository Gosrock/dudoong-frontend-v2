import type { Page } from '@playwright/test';

import { NEW_APPROVED_ORDER_UUID, resetTicketStore } from '@/api/__mocks__/fixtures/my-ticket';
import { NOTIFICATION_ID, resetNotificationStore } from '@/api/__mocks__/fixtures/notification';

import { setMockSession } from './support/auth';
import { expect, test } from './support/fixtures';

/**
 * P9b-L 라우트 로직 — 알림함 `/mypage/notifications`(보호, 브라우저 조회)와 알림을 누른 뒤의 이동.
 * 관객 / 호스트 창(`?tab=host`)은 GN-1 `box`로 따로 읽고, [모두 읽음]은 그 창만 PN-3로 읽는다(이슈 #578).
 * 화면 모양(아이콘·빨간 점·상대 시간)은 보지 않는다(V — QA `notifications`).
 * 호스트가 받은 주문 알림의 `?order=` 진입(예매자 관리 주문 상세가 열린 상태)은 P13a-L과 나눈다 — 여기서는 링크 주소만 본다.
 */
test.beforeEach(() => {
  resetTicketStore();
  resetNotificationStore();
});

const PATH = '/mypage/notifications';
const row = (page: Page, text: string) =>
  page.getByTestId('notification').filter({ hasText: text }).first();
const readDone = (page: Page) =>
  page.waitForResponse(
    (r) => r.request().method() === 'POST' && r.url().endsWith('/me/notifications/read'),
  );
const seenDone = (page: Page) =>
  page.waitForResponse(
    (r) => r.request().method() === 'POST' && r.url().endsWith('/me/notifications/seen'),
  );
const readRequest = (page: Page) =>
  page.waitForRequest((r) => r.method() === 'POST' && r.url().endsWith('/me/notifications/read'));

test.describe('알림함', () => {
  test('비로그인이면 로그인으로 가고 돌아올 곳은 알림함', async ({ page }) => {
    await setMockSession(page, 'anonymous');
    await page.goto(PATH);
    await expect(page).toHaveURL(`/login?redirect=${encodeURIComponent(PATH)}`);
  });

  test('로그인하면 200, GN-1은 브라우저에서만 관객 창(box=AUDIENCE) 첫 페이지부터 — 호스트 알림 없이 20건', async ({
    page,
    mockApi,
  }) => {
    await setMockSession(page, 'loggedIn');
    const res = await page.goto(PATH);
    expect(res?.status()).toBe(200);
    await expect(page.getByTestId('notification')).toHaveCount(20);
    await expect(page.locator('[data-testid=notification][data-tab=host]')).toHaveCount(0);
    // 붉은 점(새 알림)은 GN-2가 정한다 — 점 때문에 목록을 더 읽지 않는다(Backend #1110)
    await expect(page.getByRole('tab', { name: '호스트 · 새 알림' })).toBeVisible();
    const lists = mockApi.calls().filter((c) => c.path.startsWith('/api/v2/me/notifications?'));
    expect(lists.map((c) => [c.from, c.path])).toEqual([
      ['browser', '/api/v2/me/notifications?page=0&box=AUDIENCE'],
    ]);
  });

  test('창을 열면 그 창의 최신 id로 PN-4를 한 번 — 새로고침해도 그 창 점은 꺼져 있고 다른 창 점은 남는다(Backend #1110)', async ({
    page,
  }) => {
    await setMockSession(page, 'loggedIn');
    const seen: unknown[] = [];
    page.on('request', (r) => {
      if (r.method() === 'POST' && r.url().endsWith('/me/notifications/seen')) {
        seen.push(r.postDataJSON());
      }
    });
    const dots = page.locator('[data-testid="notification"][data-new="true"]');
    let done = seenDone(page);
    await page.goto(PATH);
    await done;
    await expect(dots).toHaveCount(4);
    await page.getByTestId('notification').last().scrollIntoViewIfNeeded();
    await expect(page.getByTestId('notification')).toHaveCount(24);
    expect(seen).toEqual([{ box: 'AUDIENCE', lastNotificationId: NOTIFICATION_ID.approved }]);

    done = seenDone(page);
    await page.reload();
    await done;
    await expect(page.getByRole('tab', { name: '호스트 · 새 알림' })).toBeVisible();
    await expect(dots).toHaveCount(0);
    await expect(page.locator('[data-testid="notification"][data-read="false"]')).toHaveCount(4);
    done = seenDone(page);
    await page.getByRole('tab', { name: /^호스트/ }).click();
    expect((await done).request().postDataJSON()).toEqual({
      box: 'HOST',
      lastNotificationId: NOTIFICATION_ID.hostPendingApprove,
    });
    await page.goto(PATH);
    await expect(page.getByTestId('notification')).toHaveCount(20);
    await expect(page.getByRole('tab', { name: '호스트', exact: true })).toBeVisible();
  });

  test('관객 창을 열어도 읽지 않고, [모두 읽음]은 그 창만 PN-3 {readAll, box}로 읽어 티켓탭 공지 바가 풀린다(#535)', async ({
    page,
    mockApi,
  }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto('/tickets');
    await expect(page.getByRole('status')).toContainText('NEW 티켓 주문이 승인되었습니다!');

    await page.goto(PATH);
    await expect(page.getByTestId('notification')).toHaveCount(20);
    await expect(row(page, '주문이 승인되어 티켓이 발급되었어요')).toHaveAttribute(
      'data-read',
      'false',
    );
    expect(mockApi.calls().filter((c) => c.path === '/api/v2/me/notifications/read')).toEqual([]);

    const read = readRequest(page);
    const done = readDone(page);
    await page.getByRole('button', { name: '모두 읽음' }).click();
    expect((await read).postDataJSON()).toEqual({ readAll: true, box: 'AUDIENCE' });
    await expect(row(page, '주문이 승인되어 티켓이 발급되었어요')).toHaveAttribute(
      'data-read',
      'true',
    );
    await done;

    await page.goto('/tickets');
    await expect(page.getByTestId('ticket-group').first()).toBeVisible();
    await expect(page.getByRole('status')).toHaveCount(0);
  });

  test('승인 알림을 누르면 주문상세로 간다', async ({ page }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto(PATH);
    await row(page, '주문이 승인되어 티켓이 발급되었어요').getByRole('link').click();
    await expect(page).toHaveURL(`/orders/${NEW_APPROVED_ORDER_UUID}`);
  });

  test('target.type별 이동 — EVENT → 공연 상세, GIFT → 티켓탭, HOST → 호스트 홈(호스트 창)', async ({
    page,
  }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto(PATH);
    await row(page, '공연이 1시간 뒤에 시작됩니다!').getByRole('link').click();
    await expect(page).toHaveURL('/events/101');

    await page.goto(PATH);
    await row(page, '님에게 받은').getByRole('link').click();
    await expect(page).toHaveURL('/tickets');

    await page.goto(`${PATH}?tab=host`);
    await row(page, '매니저(으)로 추가되었습니다').getByRole('link').click();
    await expect(page).toHaveURL('/hosts/11');
  });

  test('호스트 창(?tab=host)은 호스트 알림 5건, [모두 읽음]은 호스트 창만 PN-3로 읽고 주문 알림은 예매자 관리 ?order= 링크', async ({
    page,
  }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto(PATH);
    await expect(page.getByTestId('notification')).toHaveCount(20);
    await page.getByRole('tab', { name: /^호스트/ }).click();
    await expect(page).toHaveURL(`${PATH}?tab=host`);
    await expect(page.getByTestId('notification')).toHaveCount(5);
    const read = readRequest(page);
    await page.getByRole('button', { name: '모두 읽음' }).click();
    expect((await read).postDataJSON()).toEqual({ readAll: true, box: 'HOST' });
    await expect(row(page, '주문(R3000101)이 접수되었습니다').getByRole('link')).toHaveAttribute(
      'href',
      '/hosting/events/101/guests?order=mock-host-order-1',
    );
  });

  test('오래된순을 고르면 GN-1 sort=OLDEST로 다시 읽고, 관심 호스트의 새 공연 알림은 공연 상세로 간다(#578)', async ({
    page,
    mockApi,
  }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto(PATH);
    await expect(page.getByTestId('notification')).toHaveCount(20);
    await page.getByRole('button', { name: '정렬: 최신순' }).click();
    await page.getByRole('menuitem', { name: '오래된순' }).click();
    await expect(page.getByRole('button', { name: '정렬: 오래된순' })).toBeVisible();
    await expect(page.getByTestId('notification').first()).toContainText('공연까지 D-1 남았습니다');
    expect(mockApi.calls().map((c) => c.path)).toContain(
      '/api/v2/me/notifications?page=0&box=AUDIENCE&sort=OLDEST',
    );
    await row(page, '새로운 공연이 등록되었습니다').getByRole('link').click();
    await expect(page).toHaveURL('/events/102');
  });

  test('응답이 늦어도 창은 누르는 즉시 바뀌고 목록 자리만 로딩(PR #587 리뷰)', async ({ page }) => {
    await setMockSession(page, 'loggedIn');
    let release = () => {};
    const gate = new Promise<void>((r) => (release = r));
    await page.route(/\/me\/notifications\?.*box=HOST/, async (route) => {
      await gate;
      await route.continue();
    });
    await page.goto(PATH);
    await expect(page.getByTestId('notification')).toHaveCount(20);
    await page.getByRole('tab', { name: '호스트' }).click();
    // 호스트 창 응답은 아직 막혀 있다 — 앞 창의 행은 남지 않는다
    await expect(page.getByRole('tab', { name: '호스트' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(page.getByTestId('notification')).toHaveCount(0);
    await expect(page.getByRole('button', { name: '정렬: 최신순' })).toBeVisible();
    release();
    await expect(page.getByTestId('notification')).toHaveCount(5);
    await expect(page).toHaveURL(`${PATH}?tab=host`);
    // 곧바로 두 번 바꿔도 마지막에 누른 창에 머문다
    await page.getByRole('tab', { name: '관객' }).click();
    await page.getByRole('tab', { name: '호스트' }).click();
    await expect(page.getByTestId('notification')).toHaveCount(5);
    await expect(page).toHaveURL(`${PATH}?tab=host`);
  });

  test('두 창 모두 [모두 읽음]을 누르면 다시 들어와도 모두 읽음', async ({ page }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto(PATH);
    await expect(page.getByTestId('notification')).toHaveCount(20);
    let done = readDone(page);
    await page.getByRole('button', { name: '모두 읽음' }).click();
    await done;
    await page.getByRole('tab', { name: /^호스트/ }).click();
    await expect(page.getByTestId('notification')).toHaveCount(5);
    done = readDone(page);
    await page.getByRole('button', { name: '모두 읽음' }).click();
    await done;
    await page.goto(PATH);
    await expect(page.getByTestId('notification')).toHaveCount(20);
    await expect(page.locator('[data-testid="notification"][data-read="false"]')).toHaveCount(0);
    await expect(page.locator('[data-testid="notification"][data-new="true"]')).toHaveCount(0);
    await page.goto(`${PATH}?tab=host`);
    await expect(page.getByTestId('notification')).toHaveCount(5);
    await expect(page.locator('[data-testid="notification"][data-read="false"]')).toHaveCount(0);
  });
});

test.describe('PC 벨 팝오버(#721)', () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', 'PC 상단 바의 벨만 팝오버를 연다');
  });
  const bell = (page: Page) => page.getByRole('link', { name: /^알림/ });
  const popover = (page: Page) => page.getByRole('dialog', { name: '알림함' });

  test('벨을 누르면 주소는 그대로 팝오버가 열리고, Esc · 바깥 · 다시 누르기로 닫힌다', async ({
    page,
  }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto('/events');
    await bell(page).click();
    await expect(popover(page).getByTestId('notification')).toHaveCount(20);
    await expect(page).toHaveURL('/events');
    await expect(bell(page)).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Escape');
    await expect(popover(page)).toHaveCount(0);
    await expect(bell(page)).toBeFocused();

    await bell(page).click();
    await expect(popover(page)).toBeVisible();
    await bell(page).click();
    await expect(popover(page)).toHaveCount(0);

    await bell(page).click();
    await expect(popover(page)).toBeVisible();
    // Radix는 연 다음 태스크(setTimeout 0)부터 바깥 누름을 듣는다 — 사람은 못 누르는 0~5ms 안에 누르지 않게 한다
    await page.waitForTimeout(100);
    await page.mouse.click(20, 500);
    await expect(popover(page)).toHaveCount(0);
  });

  test('정렬 메뉴를 써도 팝오버가 남고, 창을 바꿔도 주소는 그대로다', async ({ page }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto('/events');
    await bell(page).click();
    await popover(page).getByRole('button', { name: '정렬: 최신순' }).click();
    await page.getByRole('menuitem', { name: '오래된순' }).click();
    await expect(popover(page).getByTestId('notification').first()).toContainText(
      '공연까지 D-1 남았습니다',
    );
    await popover(page)
      .getByRole('tab', { name: /^호스트/ })
      .click();
    await expect(popover(page).getByTestId('notification')).toHaveCount(5);
    await expect(page).toHaveURL('/events');
  });

  test('다음 페이지는 팝오버 안에서 내릴 때만 읽는다', async ({ page, mockApi }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto('/events');
    await bell(page).click();
    const rows = popover(page).getByTestId('notification');
    await expect(rows).toHaveCount(20);
    await page.waitForTimeout(500);
    expect(mockApi.calls().filter((c) => c.path.includes('page=1&box=AUDIENCE'))).toEqual([]);
    await rows.last().scrollIntoViewIfNeeded();
    await expect(rows).toHaveCount(24);
  });

  test('알림을 누르면 읽고 이동하며 닫힌다. 뒤로가면 앞 화면이고 팝오버는 없다', async ({
    page,
  }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto('/events');
    await bell(page).click();
    const read = readRequest(page);
    await row(page, '공연이 1시간 뒤에 시작됩니다!').getByRole('link').click();
    expect((await read).postDataJSON()).toMatchObject({ notificationIds: [expect.any(Number)] });
    await expect(page).toHaveURL('/events/101');
    await expect(popover(page)).toHaveCount(0);
    await page.goBack();
    await expect(page).toHaveURL('/events');
    await expect(popover(page)).toHaveCount(0);
  });

  test('열린 채 뒤로가거나 폭이 1024 아래로 줄면 닫힌다', async ({ page }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto('/events');
    await page.locator('main a[href^="/events/"]').first().click();
    await expect(page).toHaveURL(/\/events\/\d+$/);
    await bell(page).click();
    await expect(popover(page)).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL('/events');
    await expect(popover(page)).toHaveCount(0);

    await bell(page).click();
    await expect(popover(page)).toBeVisible();
    await page.setViewportSize({ width: 800, height: 900 });
    await expect(popover(page)).toHaveCount(0);
  });

  test('새 탭으로 열 수 있고, 알림함 화면에서는 팝오버를 겹쳐 열지 않는다', async ({
    page,
    context,
  }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto('/events');
    const opened = context.waitForEvent('page');
    await bell(page).click({ modifiers: ['ControlOrMeta'] });
    const tab = await opened;
    await expect(tab).toHaveURL(PATH);
    await tab.close();
    await expect(popover(page)).toHaveCount(0);

    await page.goto(`${PATH}?tab=host`);
    await expect(page.getByTestId('notification')).toHaveCount(5);
    await bell(page).click();
    await expect(page).toHaveURL(PATH);
    await expect(popover(page)).toHaveCount(0);
  });

  test('호스팅 편집 중(저장 안 한 변경) — 벨은 확인 창 없이 열리고, 알림을 누를 때 묻는다', async ({
    page,
  }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting/events/101/info');
    await page.getByLabel('공연 이름').fill('바꾼 이름');
    await bell(page).click();
    await expect(popover(page).getByTestId('notification').first()).toBeVisible();
    await expect(page.getByRole('alertdialog')).toHaveCount(0);
    const read = readRequest(page);
    await row(page, '공연이 1시간 뒤에 시작됩니다!').getByRole('link').click();
    // 가드가 이동을 막아도 누른 알림은 읽는다
    await read;
    const confirm = page.getByRole('alertdialog');
    await expect(confirm).toContainText('저장하지 않고 이동할까요?');
    await expect(popover(page)).toHaveCount(0);
    await confirm.getByRole('button', { name: '이동하기' }).click();
    await expect(page).toHaveURL('/events/101');
    await page.goBack();
    await expect(page).toHaveURL('/hosting/events/101/info');
  });
});
