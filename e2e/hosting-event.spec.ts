import type { Page } from '@playwright/test';

import { setEventCancelScenario } from '@/api/__mocks__/event-store';
import { resetHostMockState } from '@/api/__mocks__/host.handlers';
import { actAsRole } from '@/api/__mocks__/host-store';
import { hostingSets, resetHostingStore } from '@/api/__mocks__/hosting.handlers';
import { MOCK_S3_ORIGIN } from '@/api/__mocks__/upload-handlers';

import { setMockSession } from './support/auth';
import {
  eventMenu,
  goEventMenu,
  pickFakeAddress,
  pickOption,
  routeEventSdks,
} from './support/event-scope';
import { expect, test } from './support/fixtures';

/**
 * P11-L 라우트 로직 — 간편 공연 만들기(`/hosting/new/events?step=`)·공연 스코프(`/hosting/events/[eventId]/…`)·
 * 대시보드 체크리스트·등록·기본 정보·상세 정보·공연 삭제. 호스팅 센터라 조회는 브라우저에서만 한다(셸만 렌더).
 * P11-V 마크업(사이드바 · 모바일 ☰ 드로어 · 팝업 · 토스트 · 우편번호 창)에 맞춰 상태·요청 본문·메뉴를 본다. mock 저장소(`event-store.ts`)가 변경을 다음 조회에 반영한다 — 테스트마다 되돌린다.
 */
const resetStores = () => {
  resetHostMockState();
  resetHostingStore();
};
test.beforeEach(resetStores);
test.afterEach(resetStores);

const S3_CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'PUT',
  'access-control-allow-headers': 'content-type',
};

/** 가짜 S3(다른 출처) + 카카오맵·우편번호 SDK 가짜(`support/event-scope`) */
async function routeExternal(page: Page) {
  await page.route(`${MOCK_S3_ORIGIN}/**`, (route) =>
    route.fulfill({ status: 200, headers: S3_CORS, body: '' }),
  );
  await routeEventSdks(page);
}

const PNG = { name: 'poster.png', mimeType: 'image/png', buffer: Buffer.from([0x89, 0x50, 0x4e]) };

const menu = eventMenu;
const goMenu = goEventMenu;
const pick = pickOption;

/** 간편 만들기 Step2를 채우고 만든다(티켓 없음) → 대시보드 */
async function createNoTicketEvent(page: Page, name = '여름 버스킹') {
  await page.getByLabel('공연 이름').fill(name);
  await page.getByLabel('날짜').fill('2030-05-01');
  await page.getByLabel('시작 시각').fill('19:00');
  await page.getByLabel('종료 시각').fill('21:00');
  await page.getByRole('radio', { name: '티켓 없음' }).click();
  await page.getByRole('button', { name: '완료' }).click();
}

test.describe('간편 공연 만들기', () => {
  // 코드 전수 리뷰 2-7 — 상한이 없으면 연도 칸이 6자리까지 받아 값이 비었다
  test('날짜 칸에 숫자를 이어 쳐도 연도가 네 자리를 넘지 않는다', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', '손으로 치는 날짜 칸은 데스크탑뿐');
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting/new/events');
    await page.getByRole('button', { name: /고스락/ }).click();
    const date = page.getByLabel('날짜');
    await date.focus();
    // 연 · 월 · 일 칸의 순서는 브라우저 언어를 따른다 — 어느 순서든 상한이 없으면 연도가 다섯 자리를 넘는 숫자열
    await page.keyboard.type('101720261');
    await expect(date).toHaveValue(/^\d{4}-\d{2}-\d{2}$/);
  });

  test('일반 멤버인 호스트는 고를 수 없다 — 마스터 호스트를 골라 Step2 → 만들면 대시보드(?created=1)', async ({
    page,
    mockApi,
  }) => {
    mockApi.use(...hostingSets.mixedRoles);
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting/new/events');
    await expect(page.getByRole('button', { name: /소음공작소/ })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    // [다음] 없이 줄을 누르면 바로 Step2(GUI 41:1996) — 고를 수 없는 줄은 눌러도 그대로
    await expect(page.getByRole('button', { name: '다음' })).toHaveCount(0);
    await page.getByRole('button', { name: /소음공작소/ }).click({ force: true });
    // 누르면 토스트로 까닭을 알린다(Design Sync #507 GUI 2331:55767)
    await expect(page.getByText('마스터, 매니저인 호스트만 공연을 만들 수 있어요.')).toBeVisible();
    await expect(page.getByTestId('wizard-step')).toHaveAttribute('data-step', '1');
    await page.getByRole('button', { name: /고스락/ }).click();
    await expect(page).toHaveURL(/\/hosting\/new\/events\?step=2&hostId=\d+$/);
    await expect(page.getByTestId('selected-host')).toHaveText('고스락');
    // 새로고침해도 고른 호스트가 주소(&hostId=)로 남는다(이슈 #93 §4)
    await page.reload();
    await expect(page.getByTestId('wizard-step')).toHaveAttribute('data-step', '2');
    await expect(page.getByTestId('selected-host')).toHaveText('고스락');

    await createNoTicketEvent(page);
    // 만든 직후 ?created=1 → 토스트를 띄우고 주소에서 지운다
    await expect(page.getByText('새로운 공연이 추가되었습니다!')).toBeVisible();
    await expect(page).toHaveURL('/hosting/events/7001/dashboard');
    const create = mockApi.calls().filter((c) => c.method === 'POST');
    expect(create.map((c) => [c.from, c.path, c.status])).toEqual([
      ['browser', '/api/v2/events', 200],
    ]);
    // 서버는 /api를 부르지 않는다(셸만)
    expect(mockApi.calls().filter((c) => c.from === 'server')).toEqual([]);
  });

  test('Step1 안에서 호스트를 만들면 그 호스트가 골라진 채 ?step=2로 간다', async ({ page }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting/new/events?step=1');
    await page.getByRole('button', { name: '새 호스트 추가' }).click();
    await page.getByLabel('호스트 이름').fill('새 밴드');
    await pick(page, '연락처 유형 1', '인스타그램');
    await page.getByLabel('연락처 1').fill('@newband');
    await page.getByRole('button', { name: '다음' }).click();
    await expect(page).toHaveURL(/\/hosting\/new\/events\?step=2&hostId=\d+$/);
    await expect(page.getByTestId('selected-host')).toHaveText('새 밴드');
    // 뒤로가기 = Step1, 만든 호스트가 골라져 있다
    await page.goBack();
    await expect(page.getByTestId('wizard-step')).toHaveAttribute('data-step', '1');
    await expect(page.getByRole('button', { name: /새 밴드/ })).toHaveAttribute(
      'aria-current',
      'true',
    );
  });

  test('?step=2로 바로 들어오면(고른 호스트 없음) Step1로', async ({ page }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting/new/events?step=2');
    await expect(page).toHaveURL('/hosting/new/events?step=1');
  });
});

test.describe('공연 스코프 — 접근', () => {
  test('비로그인이면 로그인으로 가고 돌아올 곳이 남는다', async ({ page }) => {
    await setMockSession(page, 'anonymous');
    await page.goto('/hosting/events/140/info');
    await expect(page).toHaveURL(
      `/login?redirect=${encodeURIComponent('/hosting/events/140/info')}`,
    );
  });

  test('비멤버는 공용 403 안내 — 서버는 /api를 부르지 않는다', async ({ page, mockApi }) => {
    await setMockSession(page, 'loggedIn');
    const res = await page.goto('/hosting/events/102/dashboard');
    expect(res?.status()).toBe(200);
    await expect(page.getByText('권한이 없어요')).toBeVisible();
    await expect(page.getByRole('link', { name: '공연준비 홈으로' })).toHaveAttribute(
      'href',
      '/hosting',
    );
    expect(mockApi.calls().filter((c) => c.from === 'server')).toEqual([]);
  });

  test('없는 공연·숫자가 아닌 id는 공용 404, /hosting/events/[id]는 대시보드로', async ({
    page,
  }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting/events/999999/info');
    await expect(page.getByText('찾을 수 없어요')).toBeVisible();
    await page.goto('/hosting/events/abc/dashboard');
    await expect(page.getByText('찾을 수 없어요')).toBeVisible();
    await page.goto('/hosting/events/140');
    await expect(page).toHaveURL('/hosting/events/140/dashboard');
  });

  test('일반 멤버는 읽기 전용 — 기본 정보·상세 정보에 저장 버튼이 없고, 대시보드에 [등록하기]가 없다', async ({
    page,
  }) => {
    actAsRole(11, 'GUEST');
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting/events/140/info');
    await expect(page.getByTestId('read-only')).toHaveText(
      '일반 멤버는 공연 정보를 볼 수만 있어요.',
    );
    await expect(page.getByLabel('공연 이름')).toHaveAttribute('readonly', '');
    await expect(page.getByRole('button', { name: '저장하기' })).toHaveCount(0);
    await page.goto('/hosting/events/140/detail');
    await expect(page.getByText('공연 상세 내용을 적어주세요.')).toBeVisible();
    await expect(page.getByRole('button', { name: '저장하기' })).toHaveCount(0);
    await page.goto('/hosting/events/140/dashboard');
    await expect(page.getByTestId('checklist-progress')).toBeVisible();
    await expect(page.getByRole('button', { name: '공연 등록하기' })).toHaveCount(0);
  });
});

test.describe('만들기 → 기본 정보 → 섹션 → 등록 완주(티켓 없음 공연)', () => {
  test('체크리스트를 채우면 등록 준비 완료, 등록하면 메뉴가 6개로 바뀌고 공연 상세가 열린다', async ({
    page,
    mockApi,
  }) => {
    await routeExternal(page);
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting/new/events?hostId=11');
    await expect(page.getByRole('button', { name: /고스락/ })).toHaveAttribute(
      'aria-current',
      'true',
    );
    await page.getByRole('button', { name: /고스락/ }).click();
    await createNoTicketEvent(page, '여름 버스킹');
    await expect(page).toHaveURL(/\/hosting\/events\/7001\/dashboard/);
    await expect(page.getByText('새로운 공연이 추가되었습니다!')).toBeVisible();
    await expect(menu(page)).toHaveText(['대시보드', '기본 정보', '상세 정보', '티켓 관리']);
    // 티켓 없는 공연은 ③ 행이 없다(GUI 1929:6909 · 1913:39649 — #333 · #334)
    await expect(page.getByTestId('checklist-progress')).toHaveText('0/2');
    await expect(page.getByTestId('checklist-ticket')).toHaveCount(0);
    await expect(page.getByRole('button', { name: '공연 등록하기' })).toBeDisabled();

    // 기본 정보 — 포스터 · 장소(주소 → 좌표) · 문의처
    await goMenu(page, '기본 정보');
    await page.getByLabel('포스터 올리기').setInputFiles(PNG);
    await expect(page.getByTestId('poster').getByRole('img')).toHaveAttribute(
      'src',
      /\/event\/7001\/[0-9a-f-]{36}\.png$/,
    );
    // 주소 칸 → 우편번호 창(가짜) → 고르면 좌표(가짜 Geocoder) → 지도 미리보기. 고르기 전에는 돋보기 + 안내(GUI 1588:53077, #313)
    await expect(page.getByTestId('place-map')).toHaveText('지도를 검색하면 지도가 보여요');
    await pickFakeAddress(page);
    await expect(page.getByTestId('place-map-empty')).toHaveCount(0);
    await expect(page.getByRole('textbox', { name: '주소 검색' })).toHaveValue(
      '서울 마포구 어울마당로 35',
    );
    await expect(page.getByTestId('place-map')).toHaveAttribute('data-lat', '37.5509');
    await expect(page.getByTestId('place-map')).toHaveAttribute('data-lng', '126.9219');
    await page.getByLabel('공연장 이름').fill('롤링홀');
    await page.getByLabel('상세주소').fill('지하 1층');
    // 새 공연은 문의처가 비어 호스트(고스락) 대표 연락처로 미리 채워져 있다(Q76) — 첫 줄만 고친다
    await expect(page.getByLabel('문의처 1', { exact: true })).toHaveValue('@gosrock_official');
    await pick(page, '문의처 유형 1', '인스타그램');
    await page.getByLabel('문의처 1', { exact: true }).fill('@busking');
    const patch = page.waitForRequest(
      (r) => r.method() === 'PATCH' && r.url().endsWith('/api/v2/events/7001/basic'),
    );
    await page.getByRole('button', { name: '저장하기' }).click();
    expect((await patch).postDataJSON()).toEqual({
      posterImageKey: expect.stringMatching(/^event\/7001\/[0-9a-f-]{36}\.png$/),
      place: {
        name: '롤링홀',
        address: '서울 마포구 어울마당로 35',
        latitude: 37.5509,
        longitude: 126.9219,
        detailAddress: '지하 1층',
      },
      contacts: [
        { type: 'INSTAGRAM', value: '@busking' },
        { type: 'YOUTUBE', value: 'https://www.youtube.com/@gosrock' },
        { type: 'EMAIL', value: 'gosrock@example.com' },
      ],
    });
    await expect(page.getByText('저장했어요')).toBeVisible();

    // 대시보드 — ①이 찼다
    await goMenu(page, '대시보드');
    await expect(page.getByTestId('checklist-basic')).toHaveAttribute('data-done', 'true');
    // 티켓 없는 공연이라 ③ 줄이 없다 — 두 줄 중 하나
    await expect(page.getByTestId('checklist-progress')).toHaveText('1/2');

    // 상세 정보 — 첫 탭 본문
    await goMenu(page, '상세 정보');
    await page.getByRole('textbox', { name: '공연소개 본문' }).fill('여름밤 버스킹에 초대합니다');
    await page.getByRole('button', { name: '저장하기' }).click();
    await expect(page.getByText('저장했어요')).toBeVisible();

    // 대시보드 — 다 채우면 등록 준비 끝(GUI 1929:6663 — 팝업 없이 버튼이 켜진다)
    await goMenu(page, '대시보드');
    await expect(page.getByTestId('checklist-progress')).toHaveText('2/2');
    await expect(page.getByRole('alertdialog')).toHaveCount(0);
    // [공연 등록하기] → 확인 팝업 [등록하기] → 토스트(GUI 1929:7633 · 1929:7691)
    await page.getByRole('button', { name: '공연 등록하기' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: '등록하기' }).click();
    await expect(page.getByText('공연을 등록했어요.')).toBeVisible();
    await expect(page.getByTestId('dashboard-registered')).toBeVisible();
    await expect(menu(page)).toHaveText([
      '대시보드',
      '기본 정보',
      '상세 정보',
      '티켓 관리',
      '예매자 관리',
      'QR 체크인',
    ]);
    expect(
      mockApi
        .calls()
        .filter((c) => c.method === 'POST' && c.path.endsWith('/open'))
        .map((c) => [c.path, c.status]),
    ).toEqual([['/api/v2/events/7001/open', 200]]);

    // 공연 상세(관객) — 저장·등록이 바로 반영돼 있다
    // "공연 페이지 보기"는 새 탭 — 주소만 보고 같은 탭으로 연다
    await expect(page.getByTestId('event-sidebar').locator('a[href="/events/7001"]')).toHaveText(
      '공연 페이지 보기',
    );
    await page.goto('/events/7001');
    await expect(page.getByRole('heading', { level: 1, name: '여름 버스킹' })).toBeVisible();
    await expect(page.getByText('여름밤 버스킹에 초대합니다').first()).toBeVisible();
  });
});

test.describe('등록된 공연 수정', () => {
  test('기본 정보: 등록된 공연을 저장하면 안내가 필요하다는 상태, 티켓 여부는 잠겨 있다', async ({
    page,
  }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting/events/101/info');
    // 모바일은 라디오 아래, PC는 제목 옆(748:34543) — 어느 폭이든 하나만 보인다
    await expect(
      page.getByText('등록 후에는 바꿀 수 없어요').filter({ visible: true }),
    ).toHaveCount(1);
    await expect(page.getByRole('radio', { name: '티켓 없음' })).toBeDisabled();
    await page.getByLabel('공연 이름').fill('고스락 제37회 정기공연 (앵콜)');
    await page.getByRole('button', { name: '저장하기' }).click();
    // 등록된 공연 저장 → 저장 전 확인(예매자에게 알림이 가지 않는다 — GUI 1595:2407, #319). [취소]면 저장하지 않는다
    const confirm = page.getByRole('alertdialog', { name: '변경 내용을 저장할까요?' });
    await expect(confirm).toContainText('이미 예매한 관객에게는 바뀐 내용이 따로 알려지지 않아요');
    await confirm.getByRole('button', { name: '취소' }).click();
    await expect(confirm).toBeHidden();
    await expect(page.getByLabel('공연 이름')).toHaveValue('고스락 제37회 정기공연 (앵콜)');
    await page.getByRole('button', { name: '저장하기' }).click();
    await confirm.getByRole('button', { name: '저장하기' }).click();
    await expect(confirm).toBeHidden();
    await expect(page.getByText('저장했어요')).toBeVisible();
    await page.goto('/events/101');
    await expect(
      page.getByRole('heading', { level: 1, name: '고스락 제37회 정기공연 (앵콜)' }),
    ).toBeVisible();
  });

  test('상세 정보: 섹션 저장은 전체 교체 — 뺀 탭은 공연 상세에서도 사라진다', async ({
    page,
  }, testInfo) => {
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting/events/101/detail');
    await expect(page.getByTestId('section')).toHaveCount(4);
    // 탭 줄 끝 고정 "판매정보"(사용자 요청 2026-12-20) — 두 번 눌러도 메뉴가 없고 읽기 전용 본문, 저장 본문에도 없다
    const fixed = page.getByRole('tab', { name: '판매정보' });
    await expect(
      page.getByRole('tablist', { name: '상세 정보 탭' }).getByRole('tab').last(),
    ).toHaveText('판매정보');
    await fixed.click();
    await fixed.click();
    await expect(fixed).not.toHaveAttribute('aria-haspopup');
    await expect(page.getByRole('menuitem')).toHaveCount(0);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByTestId('sale-info-preview')).toBeVisible();
    await expect(page.getByTestId('sale-info-preview')).toContainText('두둥 서비스 티켓 종류 안내');
    await expect(page.getByTestId('sale-info-preview').getByRole('textbox')).toHaveCount(0);
    // 고른 탭을 한 번 더 누르면 탭 메뉴(#191) — PC 드롭다운 · 모바일 시트
    const tab = page.getByRole('tab', { name: '세트리스트' });
    await tab.click();
    await tab.click();
    // 모바일은 탭 줄이 뒤로 밀려 첫 탭이 가려진 채다 — 지우면 첫 탭을 고르고 탭 줄도 처음으로(GUI `1336:1131`)
    const firstTab = page.getByRole('tab', { name: '공연 소개' });
    if (testInfo.project.name === 'mobile') {
      await expect(firstTab).not.toBeInViewport({ ratio: 1 });
    }
    await page
      .getByRole('menuitem', { name: '탭 삭제' })
      .or(page.getByRole('dialog').getByRole('button', { name: '탭 삭제' }))
      .click();
    await page
      .getByRole('alertdialog', { name: '‘세트리스트’ 탭을 삭제할까요?' })
      .getByRole('button', { name: '삭제' })
      .click();
    await expect(page.getByTestId('section')).toHaveCount(3);
    await expect(page.getByText('탭을 삭제했어요.')).toBeVisible();
    await expect(firstTab).toHaveAttribute('aria-selected', 'true');
    await expect(firstTab).toBeInViewport({ ratio: 1 });
    const put = page.waitForRequest(
      (r) => r.method() === 'PUT' && r.url().endsWith('/api/v2/events/101/sections'),
    );
    await page.getByRole('button', { name: '저장하기' }).click();
    const body = (await put).postDataJSON() as { sections: { title: string; sortOrder: number }[] };
    expect(body.sections.map((s) => [s.title, s.sortOrder])).toEqual([
      ['공연 소개', 0],
      ['예매안내', 1],
      ['유의사항', 2],
    ]);
    await expect(page.getByRole('alertdialog', { name: '저장했어요' })).toBeVisible();
    await page.goto('/events/101');
    // 공연 상세는 섹션을 이어 그리고 탭은 섹션 이동 링크 + 고정 마지막 판매정보(사용자 요청 2026-12-20)
    const tabs = page.getByRole('navigation', { name: '공연 안내' }).getByRole('link');
    // "유의사항"은 본문이 없어 관객에게 숨는다(#782-2) — 저장 본문에는 남아 있다(위)
    await expect(tabs).toHaveText(['공연 소개', '예매안내', '판매정보']);
    await expect(tabs.filter({ hasText: '세트리스트' })).toHaveCount(0);
  });
});

test.describe('공연 삭제 — 준비중 카드 ⋮', () => {
  test('준비중 공연만 ⋮ [삭제]가 있고, 확인하면 목록에서 사라진다', async ({ page, mockApi }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting');
    const card = (name: string) => page.getByTestId('my-event').filter({ hasText: name });
    const menu = (name: string) => card(name).getByRole('button', { name: '공연 메뉴' });
    await expect(menu('고스락 신입 환영 공연(준비중)')).toBeVisible();
    await expect(menu('고스락 제37회 정기공연')).toHaveCount(0);
    await menu('고스락 신입 환영 공연(준비중)').click();
    await page.getByRole('menuitem', { name: '삭제' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: '삭제' }).click();
    await expect(card('고스락 신입 환영 공연(준비중)')).toHaveCount(0);
    expect(
      mockApi
        .calls()
        .filter((c) => c.method === 'DELETE')
        .map((c) => [c.path, c.status]),
    ).toEqual([['/api/v2/events/140', 200]]);
  });

  test('일반 멤버에게는 ⋮가 없다', async ({ page }) => {
    actAsRole(11, 'GUEST');
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting');
    await expect(page.getByTestId('my-event').first()).toBeVisible();
    await expect(page.getByRole('button', { name: '공연 메뉴' })).toHaveCount(0);
  });
});

test.describe('공연 취소 E-11(Api 2.5.8) — 대시보드 맨 아래', () => {
  test('마스터: 사유 · 확인 체크 없이는 보내지 않고, 사유를 넣어 취소하면 "취소된 공연" 안내 · 결과', async ({
    page,
    mockApi,
  }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting/events/101/dashboard');
    const section = page.getByTestId('event-cancel');
    await section.getByRole('button', { name: '공연 취소하기' }).click();
    const dialog = page.getByRole('dialog', { name: '공연을 취소할까요?' });
    await expect(dialog).toContainText('되돌릴 수 없어요');
    // 승인 대기 2건(유료) + 승인 완료 2건 중 유료 1건 — 무료 초대권은 세지 않는다(GUI 2638:7187, #739)
    await expect(dialog).toContainText('결제한 주문 3건은 환불 요청이 생겨요.');
    // 사유 · 확인 체크가 없으면 [취소하기]가 꺼져 있다(GUI 1912:3581 체크 전)
    const submit = dialog.getByRole('button', { name: '취소하기', exact: true });
    await expect(submit).toBeDisabled();
    await dialog.getByRole('checkbox').check();
    await expect(submit).toBeDisabled();
    expect(mockApi.calls().filter((c) => c.method === 'POST')).toEqual([]);

    await dialog.getByRole('textbox', { name: '취소 사유' }).fill('공연장 사정');
    await submit.click();
    await expect(dialog).toHaveCount(0);
    const notice = page.getByTestId('event-canceled');
    await expect(notice).toContainText('취소된 공연이에요.');
    await expect(notice).toContainText('사유: 공연장 사정');
    await expect(page.getByTestId('event-cancel-result')).toContainText('건을 거절·취소했');
    await expect(section).toHaveCount(0);
    // 남은 주문이 없으면 [주문 처리하기]를 숨긴다
    await expect(page.getByRole('button', { name: '주문 처리하기' })).toHaveCount(0);
    expect(
      mockApi
        .calls()
        .filter((c) => c.method === 'POST')
        .map((c) => [c.path, c.status]),
    ).toEqual([['/api/v2/events/101/cancel', 200]]);
  });

  test('2.5.9 GE-3 남은 수: 새로고침해도 남은 주문이 있으면 [다시 처리], 다시 처리할 수 없으면 고객센터 안내', async ({
    page,
  }) => {
    setEventCancelScenario({ limit: 1 });
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting/events/101/dashboard');
    await page.getByTestId('event-cancel').getByRole('button', { name: '공연 취소하기' }).click();
    const dialog = page.getByRole('dialog', { name: '공연을 취소할까요?' });
    await dialog.getByRole('textbox', { name: '취소 사유' }).fill('공연장 사정');
    await dialog.getByRole('checkbox').check();
    await dialog.getByRole('button', { name: '취소하기', exact: true }).click();
    await expect(page.getByTestId('event-canceled')).toContainText('취소된 공연이에요.');

    // 새로 열어도 처리 결과 수는 같다(GE-3 cancelResult — 2.5.28) · cancelRemainingCount > 0 · cancelRetryable true로 버튼
    await page.reload();
    await expect(page.getByTestId('event-canceled')).toContainText('취소된 공연이에요.');
    await expect(page.getByTestId('event-cancel-result')).toContainText(/주문 1건을 거절·취소했/);
    await expect(page.getByRole('button', { name: '주문 처리하기' })).toBeVisible();
    await expect(page.getByTestId('event-cancel-result')).toContainText(
      /처리하지 못한 주문이 \d+건 있어요\./,
    );
    await expect(page.getByTestId('event-cancel-contact')).toHaveCount(0);

    // 정산 기록이 생기면(cancelRetryable false) 버튼 대신 안내
    setEventCancelScenario({ settled: [101] });
    await page.reload();
    await expect(page.getByTestId('event-canceled')).toContainText('취소된 공연이에요.');
    await expect(page.getByTestId('event-cancel-result')).toContainText(
      /처리하지 못한 주문이 \d+건 있어요\. 두둥 고객센터에 문의해 주세요\./,
    );
    await expect(
      page.getByTestId('event-cancel-contact').getByRole('link', { name: '문의하기' }),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: '주문 처리하기' })).toHaveCount(0);
  });

  test('2.5.9 GE-3 남은 수 0이면 새로 열어도 [다시 처리]가 없다', async ({ page }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting/events/101/dashboard');
    await page.getByTestId('event-cancel').getByRole('button', { name: '공연 취소하기' }).click();
    const dialog = page.getByRole('dialog', { name: '공연을 취소할까요?' });
    await dialog.getByRole('textbox', { name: '취소 사유' }).fill('공연장 사정');
    await dialog.getByRole('checkbox').check();
    await dialog.getByRole('button', { name: '취소하기', exact: true }).click();
    await expect(page.getByTestId('event-canceled')).toContainText('취소된 공연이에요.');
    await page.reload();
    await expect(page.getByTestId('event-canceled')).toContainText('취소된 공연이에요.');
    await expect(page.getByRole('button', { name: '주문 처리하기' })).toHaveCount(0);
    await expect(page.getByTestId('event-cancel-contact')).toHaveCount(0);
  });

  test('매니저 · 일반 멤버에게는 [공연 취소하기]가 없다', async ({ page }) => {
    actAsRole(11, 'MANAGER');
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting/events/101/dashboard');
    await expect(page.getByTestId('dashboard-registered')).toBeVisible();
    await expect(page.getByTestId('event-cancel')).toHaveCount(0);
  });
});

/** 모바일 탭 줄(Design Sync #758) — (+)는 제자리, 가려진 탭이 있는 쪽만 흐리게, 고른 탭은 흐린 자리에 두지 않는다 */
test.describe('상세 정보 탭 줄 — 모바일 가로 스크롤', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('처음 · 가운데 · 끝에서 흐림이 켜지고 꺼지고, (+)는 움직이지 않는다', async ({ page }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting/events/101/detail');
    const list = page.getByRole('tablist', { name: '상세 정보 탭' });
    const add = page.getByRole('button', { name: '탭 추가' });
    await expect(list).toHaveAttribute('data-fade-end');
    await expect(list).not.toHaveAttribute('data-fade-start');
    const plus = await add.boundingBox();

    await list.evaluate((el) => (el.scrollLeft = 40));
    await expect(list).toHaveAttribute('data-fade-start');
    await expect(list).toHaveAttribute('data-fade-end');

    await list.evaluate((el) => (el.scrollLeft = el.scrollWidth));
    await expect(list).not.toHaveAttribute('data-fade-end');
    expect(await add.boundingBox()).toEqual(plus);

    await list.evaluate((el) => (el.scrollLeft = 0));
    await expect(list).not.toHaveAttribute('data-fade-start');
  });

  test('탭을 더하면 새 탭이 보이는 자리로, 지우면 처음으로 간다', async ({ page }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting/events/101/detail');
    const list = page.getByRole('tablist', { name: '상세 정보 탭' });
    await page.getByRole('button', { name: '탭 추가' }).click();
    const added = page.getByRole('tab', { name: '새 탭' });
    await expect(added).toHaveAttribute('aria-selected', 'true');
    // 오른쪽 40은 흐린 자리
    const box = async (l: typeof list) => (await l.boundingBox())!;
    await expect
      .poll(async () => {
        const [row, tab] = [await box(list), await box(added)];
        return tab.x >= row.x && tab.x + tab.width <= row.x + row.width - 39;
      })
      .toBe(true);

    await added.click();
    await page.getByRole('button', { name: '탭 삭제' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: '삭제' }).click();
    await expect(added).toHaveCount(0);
    await expect.poll(() => list.evaluate((el) => el.scrollLeft)).toBe(0);
  });
});
