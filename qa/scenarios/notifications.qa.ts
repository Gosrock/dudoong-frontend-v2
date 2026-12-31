import type { Page } from '@playwright/test';

import { setMockSession } from '../../e2e/support/auth';
import { resetTicketStore } from '../../src/api/__mocks__/fixtures/my-ticket';
import {
  NOTIFICATION_ID,
  resetNotificationStore,
} from '../../src/api/__mocks__/fixtures/notification';
import { notificationHandlers } from '../../src/api/__mocks__/notification.handlers';
import { envelope, expect, scenario } from '../scenario';

/**
 * 알림함 · 벨 빨간 점(plan P9b 완료 기준 V) — GUI 관객 창 `1047:4070` · 호스트 창 `2025:1471`(2026-11-22 Ready, #375 · #376),
 * 2026-12-17 판(#535 · #536 [모두 읽음], #540 빈 상태 `2370:1544`), 2026-12-27 카드형 · 구역 · 붉은 점과 읽음 나누기(#718 · #719).
 * PC는 벨 아래 팝오버 `2394:1999`(1440 #721) · `2404:2142`(1024 #725). PC에서 주소로 바로 연 화면은 시안이 없다(옛 카드 2열 #551 · #556 틀).
 * mock 알림 29건에 19종 중 환불 예정(`ORDER_REFUND_RESTORED`)만 빼고 다 있다 — 관객 창 24건(두 페이지) · 호스트 창 5건(새 주문 · 멤버 추가 · 환불 요청 · 주문자 취소 · 환불 계좌 변경).
 * 안 읽음은 관객 창 4건(승인 · 곧 시작 · 선물 도착 · 모르는 타입) + 호스트 창 1건(새 주문).
 * 브라우저 시계를 mock 알림 시각 근처(2026.10.25 21:30 KST)로 고정해 상대 시간이 "N분 전"·"N시간 전"으로 갈리게 한다.
 *
 * 범주 검토
 * - 크롤러: 해당 없음 — 보호 화면(브라우저 조회)
 * - 권한: 비로그인 → 로그인(redirect 알림함)은 e2e `notifications.spec`이 본다. 창은 역할이 아니라 서버가 알림마다 준 `box`로 나뉜다
 *   (호스트가 받은 주문 알림의 이동 경로는 e2e가 링크 주소로 본다)
 * - 에러: GN-1 5xx(첫 페이지 · 다음 페이지). PN-4 5xx(NOTI-9). PN-3 실패 되돌림 · 창 읽음 실패는 훅 테스트(`useNotification.test`)가 본다
 */

const PATH = '/mypage/notifications';
const NOW = new Date('2026-10-25T12:30:00Z'); // 2026.10.25 21:30 KST — 가장 새 알림(21:00)의 30분 뒤

const rows = (page: Page) => page.getByTestId('notification');
const row = (page: Page, text: string) => rows(page).filter({ hasText: text }).first();
const tab = (page: Page, name: string) => page.getByRole('tab', { name: new RegExp(`^${name}`) });
const readBody = (page: Page) =>
  page
    .waitForRequest((r) => r.method() === 'POST' && r.url().endsWith('/me/notifications/read'))
    .then((r) => r.postDataJSON() as unknown);

/** 창을 보여 준 뒤의 PN-4(봤음) 응답 */
const seenDone = (page: Page) =>
  page.waitForResponse(
    (r) => r.request().method() === 'POST' && r.url().endsWith('/me/notifications/seen'),
  );

async function open(page: Page, path = PATH) {
  resetTicketStore();
  resetNotificationStore();
  await page.clock.setFixedTime(NOW);
  await setMockSession(page, 'loggedIn');
  await page.goto(path);
  await expect(rows(page).first()).toBeVisible();
}

/** 벨(관객 모바일은 드로어 안, PC는 호스팅 상단 바)의 접근성 이름 */
async function bellName(page: Page, isMobile: boolean) {
  if (isMobile) {
    await page.goto('/');
    await page.getByRole('button', { name: '메뉴 열기' }).click();
    const drawer = page.getByRole('dialog', { name: '메뉴' });
    await expect(drawer).toBeVisible();
    await page.waitForTimeout(600);
    return drawer.getByRole('link', { name: /^알림/ });
  }
  await page.goto('/hosting');
  return page.getByRole('link', { name: /^알림/ }).first();
}

scenario(
  'NOTI-1',
  '관객 창 — 알림 이름 · 아이콘 · 서버 본문, [모두 읽음] · 정렬(최신순 · 오래된순), 호스트 탭에 빨간 점',
  {
    kind: '정상',
    summary:
      '관객 창(GN-1 box=AUDIENCE) 첫 페이지 20건 → 아래로 내리면 다음 페이지 4건(24). 행 머리는 서버 알림 이름(`title` — 디자이너 답 2026-12-17) + 상대 시간, 아래 서버 본문. 모르는 타입은 벨 아이콘. 호스트 창에 안 읽은 새 주문이 있어(GN-2 host) 호스트 탭에 빨간 점. 오래된순은 sort=OLDEST로 다시 읽는다.',
    basis: [
      'GUI 1047:4070 알림함 - 관객(#375)',
      'plan P9b 완료 기준 V',
      'Frontend #578 알림함 창 · 정렬(Api 2.5.28)',
    ],
  },
  async ({ page, step }) => {
    await step(
      '알림함을 열면 관객 창 20건이 이름 · 본문으로, 오른쪽 위 [모두 읽음] · "최신순"',
      async () => {
        await open(page);
        await expect(rows(page)).toHaveCount(20);
        await expect(tab(page, '관객')).toHaveAttribute('aria-selected', 'true');
        await expect(page.getByRole('button', { name: '모두 읽음' })).toBeEnabled();
        await expect(page.getByRole('button', { name: '정렬: 최신순' })).toBeVisible();
        await expect(row(page, '주문이 승인되어 티켓이 발급되었어요')).toContainText(
          '티켓 주문이 승인되었습니다!',
        );
        await expect(row(page, '공연이 1시간 뒤에 시작됩니다!')).toContainText(
          '1시간 뒤에 시작됩니다!',
        );
        await expect(row(page, '님에게 받은')).toContainText('선물받은 티켓이 도착했어요');
        await expect(row(page, '[소음공작소]의 새로운 공연이 등록되었습니다')).toContainText(
          '관심 호스트',
        );
        await expect(rows(page).first()).toContainText('30분 전');
        await expect(page.locator('[data-testid=notification][data-tab=host]')).toHaveCount(0);
      },
    );
    await step('호스트 탭에는 새 알림 빨간 점이 있다', async () => {
      await expect(tab(page, '호스트')).toHaveAccessibleName('호스트 · 새 알림');
      await expect(tab(page, '관객')).toHaveAccessibleName('관객');
    });
    await step('모르는 타입은 깨지지 않고 "알림" + 서버 본문으로 보인다', async () => {
      const unknown = row(page, '프론트가 아직 모르는 알림이에요.');
      await unknown.scrollIntoViewIfNeeded();
      await expect(unknown).toHaveAttribute('data-type', 'UNKNOWN');
      await expect(unknown).toContainText('알림');
    });
    await step('맨 아래로 내리면 다음 페이지를 읽어 24건이 된다', async () => {
      await rows(page).last().scrollIntoViewIfNeeded();
      await expect(rows(page)).toHaveCount(24);
      await rows(page).last().scrollIntoViewIfNeeded();
    });
    await step('정렬 메뉴에서 오래된순을 고르면 가장 오래된 알림부터 다시 읽는다', async () => {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.getByRole('button', { name: '정렬: 최신순' }).click();
      const menu = page.getByRole('menu');
      await expect(menu.getByRole('menuitem', { name: '최신순' })).toHaveAttribute(
        'data-selected',
        'true',
      );
      const listed = page.waitForRequest((r) => r.url().includes('sort=OLDEST'));
      await menu.getByRole('menuitem', { name: '오래된순' }).click();
      expect(new URL((await listed).url()).searchParams.get('box')).toBe('AUDIENCE');
      await expect(page.getByRole('button', { name: '정렬: 오래된순' })).toBeVisible();
      await expect(rows(page).first()).toContainText('공연까지 D-1 남았습니다');
      await expect(rows(page).first()).not.toContainText('30분 전');
    });
  },
);

scenario(
  'NOTI-2',
  '창을 열어도 읽지 않는다 — [모두 읽음]을 누르면 그 창의 새 알림을 읽어 회색 바탕 · 회색 글자',
  {
    kind: '정상',
    summary:
      '#535(2026-12-17): [모두 읽음] 버튼이 생겨 창을 열 때 자동으로 읽지 않는다(옛 #375). 누르면 PN-3 {readAll, box: AUDIENCE} — 관객 창만(호스트 창 새 주문은 그대로), 카드는 바로 회색 글자 + 회색 바탕, 버튼은 비활성. 다시 들어와도 그대로, 호스트 탭 빨간 점은 남는다.',
    basis: [
      'GUI 1047:4070 알림함 - 관객(#535 — 모두 읽음 · 회색 배경 · 회색 글자)',
      'patterns §21',
      'Frontend #578 창별 전체 읽음(Api 2.5.28)',
    ],
  },
  async ({ page, step, note }) => {
    const style = async (text: string) =>
      row(page, text).evaluate((li) => {
        const el = li.firstElementChild as HTMLElement;
        return {
          color: getComputedStyle(el).color,
          background: getComputedStyle(el).backgroundColor,
        };
      });
    await step(
      '열어도 PN-3을 보내지 않는다 — 새 알림은 진한 글자, 원래 읽은 알림은 회색',
      async () => {
        const reads: unknown[] = [];
        page.on('request', (r) => {
          if (r.method() === 'POST' && r.url().endsWith('/me/notifications/read')) reads.push(r);
        });
        await open(page);
        await page.waitForTimeout(500);
        expect(reads).toHaveLength(0);
        await expect(rows(page).first()).toHaveAttribute('data-read', 'false');
        await expect(rows(page).first()).toHaveAttribute('data-new', 'true');
        const fresh = await style('공연이 1시간 뒤에 시작됩니다!');
        const old = await style('모르는 대상으로 온 알림이에요.');
        await note(`새 알림 ${JSON.stringify(fresh)} · 읽은 알림 ${JSON.stringify(old)}`);
        expect(fresh.color).toBe('rgb(20, 20, 19)');
        expect(old.color).toBe('rgb(184, 183, 179)');
        // 읽은 카드는 폭과 상관없이 회색 바탕(#F7F7F6) — 2026-12-27 카드형(#718)
        expect(old.background).toBe('rgb(247, 247, 246)');
        expect(fresh.background).toBe('rgba(0, 0, 0, 0)');
      },
    );
    await step('[모두 읽음]을 누르면 관객 창만 PN-3로 읽고 바로 회색, 버튼은 비활성', async () => {
      const body = readBody(page);
      await page.getByRole('button', { name: '모두 읽음' }).click();
      expect(await body).toEqual({ readAll: true, box: 'AUDIENCE' });
      await expect(page.locator('[data-testid=notification][data-new=true]')).toHaveCount(0);
      expect((await style('공연이 1시간 뒤에 시작됩니다!')).color).toBe('rgb(184, 183, 179)');
      await expect(page.getByRole('button', { name: '모두 읽음' })).toBeDisabled();
    });
    await step('다시 들어와도 관객 창은 모두 회색, 호스트 탭 빨간 점은 그대로', async () => {
      await page.reload();
      await expect(rows(page).first()).toBeVisible();
      await expect(page.locator('[data-testid=notification][data-new=true]')).toHaveCount(0);
      await expect(tab(page, '호스트')).toHaveAccessibleName('호스트 · 새 알림');
    });
  },
);

scenario(
  'NOTI-3',
  '호스트 창 — 주문 알림 · 멤버 추가, [모두 읽음]으로 읽으면 벨 빨간 점이 꺼진다',
  {
    kind: '정상',
    summary:
      '[호스트] 탭 → 주소 ?tab=host, 새 주문 · 멤버 추가 · 환불 요청 · 주문자 취소 · 환불 계좌 변경 알림(이름은 서버 title, 아이콘 outline). 관객 · 호스트 창을 [모두 읽음]으로 읽으면(호스트 창은 새 주문 1건) 벨의 빨간 점이 사라진다(#536).',
    basis: [
      'GUI 2025:1471 알림함 - 호스트(#376 · #536)',
      'plan P9b 완료 기준 V 벨 빨간 점',
      'gui-screens §2 Top bar_Host 벨',
    ],
  },
  async ({ page, step, testInfo }) => {
    const isMobile = testInfo.project.name === 'mobile';
    await step(
      '관객 창을 [모두 읽음]으로 읽어도 호스트 창 새 알림이 남아 벨에 빨간 점이 있다',
      async () => {
        await open(page);
        const done = page.waitForResponse((r) => r.url().endsWith('/me/notifications/read'));
        await page.getByRole('button', { name: '모두 읽음' }).click();
        await done;
        const bell = await bellName(page, isMobile);
        await expect(bell).toHaveAccessibleName('알림(새 알림 있음)');
      },
    );
    await step('[호스트] 탭을 누르면 호스트 창 5건 — 열기만으로는 읽지 않는다', async () => {
      await page.goto(PATH);
      await expect(rows(page).first()).toBeVisible();
      await tab(page, '호스트').click();
      await expect(page).toHaveURL(`${PATH}?tab=host`);
      await expect(rows(page)).toHaveCount(5);
      await expect(row(page, '주문(R3000101)이 접수되었습니다')).toHaveAttribute(
        'data-new',
        'true',
      );
      await expect(row(page, '주문(R3000101)이 접수되었습니다')).toContainText(
        '새 주문이 승인을 기다리고 있어요',
      );
      await expect(row(page, '매니저(으)로 추가되었습니다')).toContainText(
        '호스트 멤버로 추가되었어요',
      );
      await expect(row(page, '환불 요청이 들어왔습니다')).toContainText(
        '주문자가 환불을 요청했어요',
      );
      await expect(row(page, '주문자에 의해 취소되었습니다')).toContainText(
        '주문자가 주문을 취소했어요',
      );
      await expect(row(page, '환불 계좌가 변경되었습니다')).toContainText(
        '환불 계좌가 변경되었어요',
      );
    });
    await step('호스트 창 [모두 읽음] — 호스트 창만 PN-3로 읽는다', async () => {
      const body = readBody(page);
      await page.getByRole('button', { name: '모두 읽음' }).click();
      expect(await body).toEqual({ readAll: true, box: 'HOST' });
      await expect(row(page, '주문(R3000101)이 접수되었습니다')).toHaveAttribute(
        'data-new',
        'false',
      );
    });
    await step('벨의 빨간 점이 사라진다', async () => {
      const bell = await bellName(page, isMobile);
      await expect(bell).toHaveAccessibleName('알림');
    });
  },
);

scenario(
  'NOTI-4',
  '알림을 누르면 대상 화면으로 가고, 돌아오면 그 창 그대로',
  {
    kind: '정상',
    summary:
      '공연 알림(EVENT) → 공연 상세. 호스트 창에서 멤버 추가 → 호스트 홈, 뒤로 오면 호스트 창(?tab=host).',
    basis: ['plan P9b L 범위 target.type 이동', 'patterns §21'],
  },
  async ({ page, step }) => {
    await step('공연 알림을 누르면 공연 상세로 간다', async () => {
      await open(page);
      await row(page, '공연이 1시간 뒤에 시작됩니다!').getByRole('link').click();
      await expect(page).toHaveURL('/events/101');
    });
    await step('호스트 창의 멤버 추가를 누르고 돌아오면 호스트 창이다', async () => {
      await page.goto(`${PATH}?tab=host`);
      await expect(rows(page).first()).toBeVisible();
      await row(page, '매니저(으)로 추가되었습니다').getByRole('link').click();
      await expect(page).toHaveURL('/hosts/11');
      await page.goBack();
      await expect(tab(page, '호스트')).toHaveAttribute('aria-selected', 'true');
      await expect(rows(page)).toHaveCount(5);
    });
  },
);

scenario(
  'NOTI-5',
  '알림이 없으면 빈 상태 — 돋보기 그림 · 제목 · 설명, [모두 읽음] 없음',
  {
    kind: '빈 상태',
    summary:
      'GUI 2370:1544 알림함 - 빈 상태(#540, 2026-12-17) — DS Empty state small: 돋보기 그림 · "아직 받은 알림이 없어요" · "새로운 소식이 생기면 여기에서 알려드릴게요". 빈 창에는 [모두 읽음]이 없다. 두 창 모두.',
    basis: ['GUI 2370:1544 알림함 - 빈 상태(#540)'],
    mocks: notificationHandlers.empty,
  },
  async ({ page, step }) => {
    await step('알림함을 열면 "아직 받은 알림이 없어요"가 보인다', async () => {
      await page.clock.setFixedTime(NOW);
      await setMockSession(page, 'loggedIn');
      await page.goto(PATH);
      await expect(page.getByText('아직 받은 알림이 없어요')).toBeVisible();
      await expect(page.getByText('새로운 소식이 생기면 여기에서 알려드릴게요')).toBeVisible();
      await expect(page.getByRole('button', { name: '모두 읽음' })).toHaveCount(0);
      await expect(page.getByRole('button', { name: '정렬: 최신순' })).toBeVisible();
      await expect(tab(page, '호스트')).toHaveAccessibleName('호스트');
    });
    await step('호스트 창도 빈 상태', async () => {
      await tab(page, '호스트').click();
      await expect(page.getByText('아직 받은 알림이 없어요')).toBeVisible();
    });
  },
);

scenario(
  'NOTI-6',
  '목록을 못 읽으면 다시 시도 화면',
  {
    kind: '에러',
    summary: 'GN-1 5xx — 공용 에러 화면("불러오지 못했어요" + [다시 시도]).',
    basis: ['patterns §4-3 AsyncBoundary', 'notification.handlers listServerError'],
    mocks: notificationHandlers.listServerError,
  },
  async ({ page, step }) => {
    await step('알림함을 열면 "불러오지 못했어요"와 [다시 시도]가 보인다', async () => {
      await setMockSession(page, 'loggedIn');
      await page.goto(PATH);
      await expect(page.getByRole('alert').filter({ hasText: '불러오지 못했어요' })).toBeVisible();
      await expect(page.getByRole('button', { name: '다시 시도' })).toBeVisible();
    });
  },
);

scenario(
  'NOTI-7',
  '다음 페이지를 못 읽으면 기존 행을 두고 아래에 다시 시도',
  {
    kind: '에러',
    summary:
      '두 번째 페이지(page=1) 5xx → 관객 창 20건은 그대로, 아래 "더 불러오지 못했어요" + [다시 시도]. 다시 누르면 24건.',
    basis: ['patterns §12 무한 목록', 'useNotificationInbox nextPageFailed'],
  },
  async ({ page, step }) => {
    let fail = true;
    await page.route(
      (url) => url.pathname.endsWith('/me/notifications') && url.searchParams.get('page') === '1',
      (r) =>
        fail
          ? r.fulfill({
              status: 500,
              contentType: 'application/json',
              body: JSON.stringify(envelope.error(500, 'GLOBAL_500_1')),
            })
          : r.fallback(),
    );
    await step('아래로 내리면 20건 아래에 "더 불러오지 못했어요"가 보인다', async () => {
      await open(page);
      await rows(page).last().scrollIntoViewIfNeeded();
      await expect(page.getByText('더 불러오지 못했어요.')).toBeVisible();
      await expect(rows(page)).toHaveCount(20);
    });
    await step('[다시 시도]를 누르면 나머지 4건이 붙는다', async () => {
      fail = false;
      await page.getByRole('button', { name: '다시 시도' }).click();
      await expect(rows(page)).toHaveCount(24);
    });
  },
);

scenario(
  'NOTI-8',
  '붉은 점은 새 알림에만 — 한 번 열어 보면 사라지고, 안 읽은 카드는 진한 채 남는다',
  {
    kind: '정상',
    summary:
      '#718(2026-12-27): 붉은 점 = 안 읽음 + 알림함에서 본 적 없음. 연 동안은 점이 보이고, 다시 열면 점은 없지만 읽지 않았으므로 흐려지지 않는다. 벨 점은 두 창을 모두 보면 꺼진다. 본 것은 서버에 남는다(PN-4, Backend #1110) — 새로고침해도 꺼져 있다.',
    basis: ['GUI 1047:4070(#718)', 'GUI 2025:1471(#719)', 'patterns §21'],
  },
  async ({ page, step, testInfo }) => {
    const isMobile = testInfo.project.name === 'mobile';
    const news = page.locator('[data-testid=notification][data-new=true]');
    const unread = page.locator('[data-testid=notification][data-read=false]');
    await step('처음 열면 구역 제목과 안 읽은 4건에 붉은 점', async () => {
      const seen = seenDone(page);
      await open(page);
      await expect(news).toHaveCount(4);
      expect((await seen).request().postDataJSON()).toEqual({
        box: 'AUDIENCE',
        lastNotificationId: NOTIFICATION_ID.approved,
      });
      await expect(page.getByRole('heading', { level: 2 })).toHaveText([
        '오늘',
        '지난 7일',
        '이전',
      ]);
    });
    await step('다시 열면 점은 없고 4건은 진한 글자 그대로', async () => {
      await page.reload();
      await expect(rows(page).first()).toBeVisible();
      await expect(news).toHaveCount(0);
      await expect(unread).toHaveCount(4);
    });
    await step('호스트 창을 아직 안 봐서 벨에 점이 남아 있다', async () => {
      await expect(await bellName(page, isMobile)).toHaveAccessibleName('알림(새 알림 있음)');
    });
    await step('호스트 창까지 보면 벨 점이 꺼진다 — 읽지 않았어도', async () => {
      const seen = seenDone(page);
      await page.goto(`${PATH}?tab=host`);
      await expect(news).toHaveCount(1);
      await seen;
      await expect(await bellName(page, isMobile)).toHaveAccessibleName('알림');
    });
    await step('오래된순이면 구역도 이전부터', async () => {
      await page.goto(PATH);
      await page.getByRole('button', { name: '정렬: 최신순' }).click();
      await page.getByRole('menuitem', { name: '오래된순' }).click();
      await expect(page.getByRole('heading', { level: 2 }).first()).toHaveText('이전');
    });
  },
);

scenario(
  'NOTI-9',
  '봤음 저장이 실패하면 조용히 점이 남고, 다시 열면 다시 저장한다. 빈 창은 저장하지 않는다',
  {
    kind: '에러',
    summary:
      'PN-4 5xx — 토스트 없이 벨 점이 그대로, 목록은 정상. 서버가 돌아온 뒤 다시 열면 PN-4를 다시 보내 점이 꺼진다. 알림이 없는 창에서는 PN-4를 보내지 않는다.',
    basis: ['patterns §21', 'Backend #1110'],
    mocks: notificationHandlers.seenServerError,
  },
  async ({ page, step, mockApi, testInfo }) => {
    const isMobile = testInfo.project.name === 'mobile';
    await step('열었는데 저장이 실패 — 토스트 없이 목록 그대로', async () => {
      const seen = seenDone(page);
      await open(page);
      expect((await seen).status()).toBe(500);
      await page.waitForTimeout(300);
      await expect(page.getByText('서버 오류')).toHaveCount(0);
      await expect(rows(page)).toHaveCount(20);
    });
    await step('호스트 창에서도 관객 탭에 점이 남아 있다', async () => {
      await tab(page, '호스트').click();
      await expect(rows(page)).toHaveCount(5);
      await expect(tab(page, '관객')).toHaveAccessibleName('관객 · 새 알림');
      await expect(await bellName(page, isMobile)).toHaveAccessibleName('알림(새 알림 있음)');
    });
    await step('다시 열면 다시 저장해 그 창 점이 꺼진다', async () => {
      mockApi.use(...notificationHandlers.default);
      const seen = seenDone(page);
      await page.goto(PATH);
      expect((await seen).status()).toBe(200);
      await tab(page, '호스트').click();
      await expect(rows(page)).toHaveCount(5);
      await expect(tab(page, '관객')).toHaveAccessibleName('관객');
    });
    await step('빈 창에서는 저장하지 않는다', async () => {
      mockApi.use(...notificationHandlers.empty);
      const sent: string[] = [];
      page.on('request', (r) => {
        if (r.url().endsWith('/me/notifications/seen')) sent.push(r.url());
      });
      await page.goto(PATH);
      await expect(page.getByText('아직 받은 알림이 없어요')).toBeVisible();
      await page.waitForTimeout(300);
      expect(sent).toEqual([]);
    });
  },
);

for (const width of [1440, 1024]) {
  scenario(
    `NOTI-POP-${width}`,
    `PC ${width} — 벨을 누르면 그 아래 360×480 팝오버, 창 · 스크롤 · 빈 창이 그 안에서`,
    {
      kind: '반응형',
      summary:
        '벨 버튼 오른쪽 끝에 맞춰 위 70에 360×480 · 모서리 20. 관객 · 호스팅 상단 바가 같은 부품. 낮은 화면(500)에서는 화면 안에 들어오고 안에서 스크롤한다.',
      basis: [
        width === 1440
          ? 'GUI 2394:1999 [WEB] 알림함 - 관객(#721)'
          : 'GUI 2404:2142 [WEB] 알림함 - 관객 (1024)(#725)',
      ],
      viewports: ['desktop'],
    },
    async ({ page, step, mockApi }) => {
      await page.setViewportSize({ width, height: 900 });
      const bell = page.getByRole('link', { name: /^알림/ });
      const popover = page.getByRole('dialog', { name: '알림함' });
      await step('공연 둘러보기 위에 팝오버 — 자리 · 크기', async () => {
        resetTicketStore();
        resetNotificationStore();
        await page.clock.setFixedTime(NOW);
        await setMockSession(page, 'loggedIn');
        await page.goto('/events');
        await bell.click();
        await expect(rows(page).first()).toBeVisible();
        const box = (await popover.boundingBox())!;
        const at = (await bell.boundingBox())!;
        expect([box.width, box.height, Math.round(box.y)]).toEqual([360, 480, 70]);
        expect(Math.round(box.x + box.width)).toBe(Math.round(at.x + at.width));
        await expect(popover).toHaveCSS('border-radius', '20px');
      });
      await step('안에서 내리면 다음 페이지까지 24건', async () => {
        await rows(page).last().scrollIntoViewIfNeeded();
        await expect(rows(page)).toHaveCount(24);
      });
      await step('호스트 창', async () => {
        await tab(page, '호스트').click();
        await expect(rows(page)).toHaveCount(5);
      });
      await step(
        '호스팅 상단 바에서도 같은 팝오버 — 낮은 화면(500)이면 화면 안에 들어온다',
        async () => {
          await page.setViewportSize({ width, height: 500 });
          await page.goto('/hosting');
          await bell.click();
          await expect(rows(page).first()).toBeVisible();
          const box = (await popover.boundingBox())!;
          expect(Math.round(box.y)).toBe(70);
          expect(box.y + box.height).toBeLessThanOrEqual(500 - 16);
          await page.setViewportSize({ width, height: 900 });
        },
      );
      await step('빈 창', async () => {
        mockApi.use(...notificationHandlers.empty);
        await page.goto('/events');
        await bell.click();
        await expect(popover.getByText('아직 받은 알림이 없어요')).toBeVisible();
      });
      await step('목록 실패 — 팝오버 안에 [다시 시도]', async () => {
        mockApi.use(...notificationHandlers.listServerError);
        await page.goto('/events');
        await bell.click();
        await expect(popover.getByRole('button', { name: '다시 시도' })).toBeVisible();
      });
    },
  );
}

for (const width of [1440, 1024]) {
  scenario(
    `NOTI-PC-${width}`,
    `PC ${width} 직접 주소(디자인 없음) — 제목 · 탭 줄 · 알림 카드 2열`,
    {
      kind: '반응형',
      summary:
        'PC에서 /mypage/notifications로 바로 들어온 화면. 1440 · 1024 시안이 팝오버로 바뀌어(#721 · #725) 디자인이 없다 — 옛 2열 틀에 새 카드. 본문 좌우 40(1024) · 80(1440), 최대 1280. 맨 위로.',
      basis: ['근거 시안 없음(design-requests Q337)', '옛 카드 2열 #551 · #556의 틀'],
      viewports: ['desktop'],
    },
    async ({ page, step }) => {
      await page.setViewportSize({ width, height: 900 });
      await step('카드 두 장이 한 줄에 나란히 — 좌우 여백 · 모서리 16', async () => {
        await open(page);
        const a = await rows(page).nth(0).boundingBox();
        const b = await rows(page).nth(1).boundingBox();
        expect(Math.round(a!.y)).toBe(Math.round(b!.y));
        const margin = width >= 1440 ? 80 : 40;
        expect(Math.round(a!.x)).toBe(margin);
        expect(Math.round(b!.x + b!.width)).toBe(width - margin);
        expect(
          await rows(page)
            .nth(0)
            .evaluate((el) => getComputedStyle(el.firstElementChild!).borderTopLeftRadius),
        ).toBe('16px');
        // 맨 위로는 화면 절반을 내린 뒤에만 보인다(공용 ScrollTopButton #92-8)
        await page.mouse.wheel(0, 1500);
        await expect(page.getByRole('button', { name: '맨 위로' })).toBeVisible();
      });
      await step('읽은 카드는 회색 바탕 · 회색 글자', async () => {
        const old = await row(page, '모르는 대상으로 온 알림이에요.').evaluate((li) => {
          const el = li.firstElementChild as HTMLElement;
          return {
            color: getComputedStyle(el).color,
            background: getComputedStyle(el).backgroundColor,
          };
        });
        expect(old.color).toBe('rgb(184, 183, 179)');
        expect(old.background).toBe('rgb(247, 247, 246)');
      });
    },
  );
}
