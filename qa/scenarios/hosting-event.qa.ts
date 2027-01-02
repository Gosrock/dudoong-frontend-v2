import type { Page, TestInfo } from '@playwright/test';

import { setMockSession } from '../../e2e/support/auth';
import { goEventMenu, pickFakeAddress, routeEventSdks } from '../../e2e/support/event-scope';
import { setEventCancelScenario } from '../../src/api/__mocks__/event-store';
import { resetHostMockState } from '../../src/api/__mocks__/host.handlers';
import { actAsRole } from '../../src/api/__mocks__/host-store';
import { hostingSets, resetHostingStore } from '../../src/api/__mocks__/hosting.handlers';
import { MOCK_S3_ORIGIN } from '../../src/api/__mocks__/upload-handlers';
import { envelope, expect, http, HttpResponse, scenario } from '../scenario';

/**
 * P11-V 공연 사이드바 · 대시보드(등록 전) · 기본 정보 · 상세 정보 · 간편 만들기(plan P11 완료 기준 V).
 * GUI 근거(Ready for dev): 대시보드 등록 전 `727:23088`·`745:32167`·`727:23210`, 기본 정보 `748:33351`·`748:33451`·`748:34006`,
 * 상세 정보 `767:39585`·`767:39645` — PC 캡처는 Figma 프레임과 같은 1440으로 찍는다. 간편 만들기는 와이어 `108:2136`·`108:2200`.
 * 팝업·토스트·우편번호 창·지도 빈 칸은 디자인 없음(DS `Popup`·`toast`).
 *
 * 범주 검토
 * - 크롤러: 해당 없음 — 호스팅 센터(로그인 게이트 안, 서버 조회 없음)
 * - 에러: 화면 코드(patterns §24 P11)는 L 훅 테스트·e2e `hosting-event.spec`이 본다. 여기서는 체크리스트 조회 실패(재시도)만
 * - 반응형: 모든 시나리오 mobile · desktop. PC는 1440(Figma 폭), 모바일은 ☰ 드로어 · 제목 ▾ 공연 전환
 */

const S3_CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'PUT',
  'access-control-allow-headers': 'content-type',
};
const PNG = { name: 'poster.png', mimeType: 'image/png', buffer: Buffer.from([0x89, 0x50, 0x4e]) };

const reset = () => {
  resetHostMockState();
  resetHostingStore();
};

/** PC는 Figma 프레임 폭(1440)으로 */
async function setUp(page: Page, testInfo: TestInfo) {
  reset();
  if (testInfo.project.name === 'desktop')
    await page.setViewportSize({ width: 1440, height: 1024 });
  await page.route(`${MOCK_S3_ORIGIN}/**`, (r) =>
    r.fulfill({ status: 200, headers: S3_CORS, body: '' }),
  );
  await routeEventSdks(page);
  await setMockSession(page, 'loggedIn');
}

const isDesktop = (testInfo: TestInfo) => testInfo.project.name === 'desktop';

/** 상세 정보 탭 메뉴 — 고른 탭을 한 번 더 누르면 PC 드롭다운 · 모바일 시트(#191) */
async function openTabMenu(page: Page, name: string) {
  const tab = page.getByRole('tab', { name, exact: true });
  if ((await tab.getAttribute('aria-selected')) !== 'true') await tab.click();
  await tab.click();
}
const tabMenuItem = (page: Page, testInfo: TestInfo, label: string) =>
  isDesktop(testInfo)
    ? page.getByRole('menuitem', { name: label })
    : page.getByRole('dialog').getByRole('button', { name: label });

scenario(
  'HE-1',
  '등록 전 대시보드 — 사이드바 메뉴 4개 · 공연 카드, 체크리스트 0/3 · [공연 등록하기] 비활성',
  {
    kind: '정상',
    summary:
      'PC: 검정 사이드바(← 내 공연 · 공연명 · 호스트 · 메뉴 4 · "공연 페이지 보기" 없음 — GUI `사이드바_공연 정보` 1861:2065) + 머리(포스터 · 일자 · 시간) + 체크리스트. 모바일: "대시보드 ▾ / 공연명" 헤더.',
    basis: [
      'plan P11 완료 기준 V(사이드바 등록 전 4개 · 모바일 헤더)',
      'GUI 1929:6181 · 727:23088 · 1861:2065(Design Sync #333 · #335)',
      'gui-screens §3 셸',
    ],
  },
  async ({ page, step, testInfo }) => {
    await setUp(page, testInfo);
    await step('준비중 공연의 대시보드를 열면 체크리스트 0/3이 보인다', async () => {
      await page.goto('/hosting/events/140/dashboard');
      await expect(page.getByRole('heading', { name: '필수 체크리스트' })).toBeVisible();
      await expect(page.getByTestId('checklist-progress')).toHaveText('0/3');
      await expect(page.getByRole('button', { name: '공연 등록하기' })).toBeDisabled();
    });
    if (isDesktop(testInfo)) {
      await step(
        'PC 1440 — 체크리스트 묶음은 가운데 784(카드 736), 오른쪽 388은 빈 칸 · › 회색(GUI 727:23210 · 1929:6181, Ready 전수조사 2026-12-06)',
        async () => {
          await page.setViewportSize({ width: 1440, height: 1024 });
          const card = page.getByTestId('dashboard-checklist').locator('> div');
          expect(Math.round((await card.boundingBox())?.width ?? 0)).toBe(736);
          const chevron = page.getByTestId('checklist-basic').locator('a > span').last();
          await expect(chevron).toHaveCSS('color', 'rgb(142, 141, 137)');
        },
      );
    }
    await step(
      '체크 표시는 바운딩 없는 회색 ✓(DS `Box` no fill — Design Sync #400 · #401)',
      async () => {
        const marks = page.getByTestId('dashboard-checklist').locator('[data-state]');
        await expect(marks).toHaveCount(3);
        for (const mark of await marks.all()) {
          await expect(mark).toHaveAttribute('data-state', 'unchecked');
          await expect(mark.locator('svg')).toHaveCount(1);
          await expect(mark).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
          await expect(mark).toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)');
          await expect(mark).toHaveCSS('color', 'rgb(221, 220, 218)');
        }
      },
    );
    await step(
      isDesktop(testInfo)
        ? '사이드바에 메뉴 4개 · 대시보드 선택, "공연 페이지 보기"가 없다'
        : '모바일 헤더에 "대시보드" 제목과 공연명이 보인다',
      async () => {
        if (isDesktop(testInfo)) {
          const side = page.getByTestId('event-sidebar');
          await expect(side.locator('li')).toHaveText([
            '대시보드',
            '기본 정보',
            '상세 정보',
            '티켓 관리',
          ]);
          await expect(side.getByRole('link', { name: '대시보드' })).toHaveAttribute(
            'aria-current',
            'page',
          );
          await expect(side.getByText('공연 페이지 보기')).toHaveCount(0);
        } else {
          await expect(
            page.getByRole('button', {
              name: /^대시보드 — 고스락 신입 환영 공연.*공연 화면 바꾸기/,
            }),
          ).toBeVisible();
        }
      },
    );
  },
);

scenario(
  'HE-2',
  '체크리스트 3/3 — [공연 등록하기] → 등록 확인 팝업(GUI 1929:7633), 돌아가기면 그대로',
  {
    kind: '정상',
    summary:
      '세 항목이 모두 찬 상태(GE-7)면 검정 체크 3개 + 보라 버튼(등록 준비 끝 — 팝업 없음). 누르면 "공연을 등록할까요?" 팝업(돌아가기 / 등록하기).',
    basis: [
      'GUI 1929:6663 · 745:32167',
      'GUI 1929:7633 · 1913:46515 등록 확인 팝업(#333 · #334)',
      'plan P11 V',
    ],
    mocks: [
      http.get('*/api/v2/events/140/checklist', () =>
        HttpResponse.json(
          envelope.ok({
            isBasicFilled: true,
            isDetailFilled: true,
            hasValidTicket: true,
            ticketRequired: true,
            canOpen: true,
          }),
        ),
      ),
    ],
  },
  async ({ page, step, testInfo }) => {
    await setUp(page, testInfo);
    await step('3/3이면 체크 3개와 활성 [공연 등록하기]', async () => {
      await page.goto('/hosting/events/140/dashboard');
      await expect(page.getByTestId('checklist-progress')).toHaveText('3/3');
      await expect(page.getByRole('button', { name: '공연 등록하기' })).toBeEnabled();
      // 켜진 체크도 채움 없이 검정 ✓만(DS `Box` no fill — #400 · #401)
      const marks = page.getByTestId('dashboard-checklist').locator('[data-state="checked"]');
      await expect(marks).toHaveCount(3);
      for (const mark of await marks.all()) {
        await expect(mark).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
        await expect(mark).toHaveCSS('color', 'rgb(20, 20, 19)');
      }
    });
    await step('누르면 등록 확인 팝업이 뜬다', async () => {
      await page.getByRole('button', { name: '공연 등록하기' }).click();
      const dialog = page.getByRole('alertdialog', { name: '공연을 등록할까요?' });
      await expect(dialog).toContainText('모든 사용자에게 공개되고 삭제할 수 없어요');
      await expect(dialog).toContainText('대시보드에서 공연을 취소할 수 있어요');
    });
    await step('[돌아가기]하면 닫히고 등록 요청은 없다', async () => {
      await page.getByRole('alertdialog').getByRole('button', { name: '돌아가기' }).click();
      await expect(page.getByRole('alertdialog')).toHaveCount(0);
    });
  },
);

scenario(
  'HE-3',
  '등록된 공연 — 메뉴 6개 · 예매자 관리 배지 · "공연 페이지 보기", 모바일 ☰ 드로어 · 제목 ▾ 화면 메뉴',
  {
    kind: '반응형',
    summary:
      'PC 사이드바는 등록 후 6개 + 승인 대기 수 배지 + 맨 아래 "공연 페이지 보기"(새 탭). 모바일은 ☰ → 같은 내용의 드로어, 제목 ▾ → 내 공연 목록 시트(Q37 기본안).',
    basis: [
      'plan P11 완료 기준 V(등록 후 6개 · 공연 페이지 보기 · 모바일 헤더)',
      'GUI 748:34006 사이드바',
      'design-requests Q37 · Q39 8번',
    ],
  },
  async ({ page, step, testInfo }) => {
    await setUp(page, testInfo);
    await page.goto('/hosting/events/101/info');
    if (isDesktop(testInfo)) {
      await step('사이드바에 메뉴 6개 · 기본 정보 선택 · "공연 페이지 보기"', async () => {
        const side = page.getByTestId('event-sidebar');
        await expect(side.locator('li')).toHaveCount(6);
        await expect(side.getByRole('link', { name: '기본 정보' })).toHaveAttribute(
          'aria-current',
          'page',
        );
        await expect(side.getByRole('link', { name: '공연 페이지 보기' })).toHaveAttribute(
          'href',
          '/events/101',
        );
      });
    } else {
      await step('☰를 누르면 공연 메뉴 드로어(메뉴 6개)가 열린다', async () => {
        await page.getByRole('button', { name: '공연 메뉴 열기' }).click();
        await expect(page.getByRole('dialog').locator('li')).toHaveCount(6);
      });
      await step(
        '드로어를 닫고 제목 ▾를 누르면 이 공연의 화면 메뉴(지금 화면 기본 정보 ✓) — 대시보드로 간다(GUI 1880:34018)',
        async () => {
          await page.keyboard.press('Escape');
          await expect(page.getByRole('dialog')).toHaveCount(0);
          await page.getByRole('button', { name: /공연 화면 바꾸기/ }).click();
          const menu = page.getByRole('menu');
          await expect(menu.getByRole('menuitem')).toHaveCount(6);
          await expect(menu.getByRole('menuitem', { name: '기본 정보' })).toHaveAttribute(
            'aria-current',
            'page',
          );
          await menu.getByRole('menuitem', { name: '대시보드' }).click();
          await expect(page).toHaveURL(/\/hosting\/events\/101\/dashboard$/);
        },
      );
      await step(
        '▾ 메뉴는 제목을 덮어 열린다 — 면 왼쪽 위가 제목 왼쪽 − 10 · 머리 위 11 근처(GUI 1880:34018, Ready 전수조사 2026-12-06)',
        async () => {
          const title = page.getByRole('button', { name: /공연 화면 바꾸기/ });
          const t = await title.boundingBox();
          await title.click();
          const m = await page.getByRole('menu').boundingBox();
          expect(Math.round((m?.x ?? 0) - (t?.x ?? 0))).toBe(-10);
          expect(Math.abs((m?.y ?? 0) - (t?.y ?? 0))).toBeLessThanOrEqual(1);
          // 여는 누르기가 겹친 항목을 고르지 않는다 — 메뉴가 열린 채, 대시보드에 머문다
          await expect(page.getByRole('menu')).toBeVisible();
          await expect(page).toHaveURL(/\/hosting\/events\/101\/dashboard$/);
          await page.keyboard.press('Escape');
        },
      );
      await step(
        '기본 정보에서 고친 뒤 ▾ 메뉴로 옮기면 "저장하지 않고 이동할까요?" — [계속 작성]은 머물고 [이동하기]는 옮긴다(GUI 1336:1168, Ready 전수조사 2026-12-06 #7)',
        async () => {
          await page.goto('/hosting/events/101/info');
          await page
            .getByRole('textbox', { name: /공연 이름/ })
            .fill('고스락 제37회 정기공연 수정');
          await page.getByRole('button', { name: /공연 화면 바꾸기/ }).click();
          await page.getByRole('menu').getByRole('menuitem', { name: '대시보드' }).click();
          const confirm = page.getByRole('alertdialog', { name: '저장하지 않고 이동할까요?' });
          await expect(confirm).toBeVisible();
          await confirm.getByRole('button', { name: '계속 작성' }).click();
          await expect(page).toHaveURL(/\/hosting\/events\/101\/info$/);
          await page.getByRole('button', { name: /공연 화면 바꾸기/ }).click();
          await page.getByRole('menu').getByRole('menuitem', { name: '대시보드' }).click();
          await page
            .getByRole('alertdialog', { name: '저장하지 않고 이동할까요?' })
            .getByRole('button', { name: '이동하기' })
            .click();
          await expect(page).toHaveURL(/\/hosting\/events\/101\/dashboard$/);
        },
      );
    }
  },
);

scenario(
  'HE-4',
  '기본 정보 — 포스터 미리보기, 주소 검색 → 지도 마커 좌표, 저장할 수 있을 때만 [미리보기]',
  {
    kind: '정상',
    summary:
      '빈 폼은 [미리보기][저장하기] 비활성, 지도 칸은 글자 없는 회색 칸. 포스터를 올리면 그 자리에 미리보기, 주소를 고르면 좌표를 얻고 지도 칸이 그 좌표로 그려진다. 바꾸면 [미리보기]가 열린다. 저장하면 토스트.',
    basis: [
      'plan P11 완료 기준 V(포스터 미리보기 · 미리보기 조건 · 지도 미리보기)',
      'GUI 748:33351 · 748:33451 · 748:34006',
      'gui-screens §2 기본 정보',
    ],
  },
  async ({ page, step, testInfo }) => {
    await setUp(page, testInfo);
    await step(
      '기본 정보를 열면 [미리보기]·[저장하기]가 비활성, 지도 칸은 돋보기 + "지도를 검색하면 지도가 보여요"(GUI 1588:53077, #313)',
      async () => {
        await page.goto('/hosting/events/140/info');
        await expect(page.getByRole('button', { name: '미리보기' })).toBeDisabled();
        await expect(page.getByRole('button', { name: '저장하기' })).toBeDisabled();
        const map = page.getByTestId('place-map');
        await expect(map).toHaveText('지도를 검색하면 지도가 보여요');
        expect((await map.boundingBox())?.height).toBe(isDesktop(testInfo) ? 147 : 170);
      },
    );
    await step(
      '포스터 · [이미지 업로드]는 왼쪽 정렬 — 모바일 primary 2 · 폭 180 · 가운데, PC Secondary. "티켓 있음/없음" 글자 16, PC 문의처 ✕는 600 칸 밖(GUI 748:34006 · 2959:56845, #894 · #895)',
      async () => {
        const posterBox = page.getByTestId('poster');
        const title = await posterBox.getByText('공연 포스터').boundingBox();
        const upload = posterBox.getByRole('button', { name: '이미지 업로드' });
        const b = await upload.boundingBox();
        expect(Math.round(b?.x ?? 0)).toBe(Math.round(title?.x ?? -1));
        const icon = upload.locator('svg').filter({ visible: true });
        await expect(icon).toHaveCount(1);
        const iconLeft = Math.round(((await icon.boundingBox())?.x ?? 0) - (b?.x ?? 0));
        if (isDesktop(testInfo)) {
          expect(iconLeft).toBeLessThanOrEqual(18);
          await expect(upload).toHaveCSS('background-color', 'rgb(255, 255, 255)');
        } else {
          expect(Math.round(b?.width ?? 0)).toBe(180);
          // 아이콘 + 글자가 가운데 — 왼쪽 여백(16)보다 안쪽
          expect(iconLeft).toBeGreaterThan(25);
          await expect(upload).toHaveCSS('background-color', 'rgb(242, 238, 255)');
        }
        await expect(page.getByText('티켓 있음', { exact: true })).toHaveCSS('font-size', '16px');
        await expect(page.getByText('티켓 없음', { exact: true })).toHaveCSS('font-size', '16px');
        if (isDesktop(testInfo)) {
          const name = await page.getByRole('textbox', { name: /공연 이름/ }).boundingBox();
          const remove = await page.getByRole('button', { name: '문의처 1 삭제' }).boundingBox();
          // ✕ 왼쪽 = 다른 칸 오른쪽 끝 + 8
          expect(
            Math.round((remove?.x ?? 0) - ((name?.x ?? 0) + (name?.width ?? 0))),
          ).toBeGreaterThanOrEqual(8);
        }
      },
    );
    await step('포스터를 올리면 포스터 미리보기와 [이미지 수정]', async () => {
      await page.getByLabel('포스터 올리기').setInputFiles(PNG);
      await expect(page.getByRole('img', { name: '포스터 미리보기' })).toBeVisible();
      await expect(page.getByRole('button', { name: '이미지 수정' })).toBeVisible();
    });
    await step(
      '주소 칸을 누르면 "주소 검색" 창 — 우편번호 서비스를 담는 칸(PC 모달 1592:16734 · 모바일 시트 1592:16559, #314 · #315)',
      async () => {
        await page.getByRole('button', { name: '주소 검색 열기' }).click();
        const dialog = page.getByRole('dialog', { name: '주소 검색' });
        await expect(dialog.getByTestId('postcode')).toBeVisible();
        // ✕는 PC 모달만 — 모바일 시트에는 없다(1592:16559, #894)
        const closeButton = dialog.locator('button[aria-label="닫기"]');
        if (isDesktop(testInfo)) await expect(closeButton).toBeVisible();
        else await expect(closeButton).toHaveCount(0);
        // 여는 애니메이션(크기 0.97 → 1)이 끝난 값으로 잰다
        await expect
          .poll(async () => (await dialog.getByTestId('postcode').boundingBox())?.height)
          .toBe(testInfo.project.name === 'desktop' ? 494 - 2 : 650 - 2);
        // 검색 칸 아래 여백 34(1592:16734 · 1592:16559 paddingBottom 34)
        await expect
          .poll(() =>
            dialog.evaluate((el) =>
              Math.round(
                el.getBoundingClientRect().bottom -
                  el
                    .querySelector('[data-testid="postcode"]')!
                    .parentElement!.getBoundingClientRect().bottom,
              ),
            ),
          )
          .toBe(34);
        if (isDesktop(testInfo)) await closeButton.click();
        else await page.keyboard.press('Escape');
        await expect(dialog).toBeHidden();
      },
    );
    await step('주소를 고르면 지도 칸이 그 좌표로 그려진다', async () => {
      await pickFakeAddress(page);
      await expect(page.getByRole('textbox', { name: '주소 검색' })).toHaveValue(
        '서울 마포구 어울마당로 35',
      );
      await expect(page.getByTestId('place-map')).toHaveAttribute('data-lat', '37.5509');
      await expect(page.getByTestId('place-map')).toHaveAttribute('data-lng', '126.9219');
      await page.getByLabel('공연장 이름').fill('롤링홀');
    });
    await step(
      '주소 칸 ✕를 누르면 주소와 지도가 비고, 다시 고를 수 있다(748:33489, #894)',
      async () => {
        await page.getByRole('button', { name: '주소 지우기' }).click();
        const address = page.getByRole('textbox', { name: '주소 검색' });
        await expect(address).toHaveValue('');
        await expect(address).toBeFocused();
        await expect(page.getByTestId('place-map')).toHaveText('지도를 검색하면 지도가 보여요');
        await expect(page.getByRole('button', { name: '주소 지우기' })).toHaveCount(0);
        await pickFakeAddress(page);
        await expect(address).toHaveValue('서울 마포구 어울마당로 35');
      },
    );
    await step(
      '문의처 유형을 누르면 모바일은 바텀시트 "연락처 유형을 선택해 주세요."(2991:69863, #904), PC는 목록',
      async () => {
        const type = page.getByRole('combobox', { name: '문의처 유형 1' });
        await type.click();
        const sheet = page.getByRole('dialog', { name: '연락처 유형을 선택해 주세요.' });
        if (isDesktop(testInfo)) await expect(sheet).toHaveCount(0);
        else await expect(sheet).toBeVisible();
        await page.getByRole('option', { name: '인스타그램' }).click();
        await expect(page.getByRole('option')).toHaveCount(0);
        await expect(type).toContainText('인스타그램');
      },
    );
    await step(
      '[미리보기]는 primary 2(바탕 Violet 50, #894 · #895), [+ 문의처 추가]는 primary 2 small 32 · 바탕 Violet 50(Design Sync #398 · #399 · #409 · #410)',
      async () => {
        const preview = page.getByRole('button', { name: '미리보기' });
        await expect(preview).toBeEnabled();
        await expect(preview).toHaveCSS('background-color', 'rgb(242, 238, 255)');
        await expect(preview).toHaveCSS('color', 'rgb(99, 62, 231)');
        const add = page.getByRole('button', { name: '문의처 추가' });
        // primary 2 바탕 Violet 50(#F2EEFF) — 2026-11-29 DS 판(#409), 전에는 Violet 100
        await expect(add).toHaveCSS('background-color', 'rgb(242, 238, 255)');
        await expect(add).toHaveCSS('color', 'rgb(99, 62, 231)');
        expect((await add.boundingBox())?.height).toBe(32);
      },
    );
    await step('바꿨으니 [미리보기]가 열리고 포스터 · 공연명 · 장소가 보인다', async () => {
      await page.getByRole('button', { name: '미리보기' }).click();
      const preview = page.getByTestId('info-preview');
      await expect(preview).toContainText('고스락 신입 환영 공연(준비중)');
      await expect(preview).toContainText('롤링홀 · 서울 마포구 어울마당로 35');
      await page.keyboard.press('Escape');
    });
    await step(
      '태그는 서버 분류별 묶음 — 공연구분 · 장르 · 장소 · 팀(1590:805 · 1590:832, #316 · #317)',
      async () => {
        const groups = page.getByTestId('tag-groups');
        await groups.scrollIntoViewIfNeeded();
        for (const name of ['공연구분', '장르', '장소', '팀']) {
          await expect(groups.getByRole('group', { name, exact: true })).toBeVisible();
        }
        await groups
          .getByRole('group', { name: '장르' })
          .getByRole('button', { name: '락밴드' })
          .click();
        await expect(groups.getByRole('button', { name: '락밴드' })).toHaveAttribute(
          'aria-pressed',
          'true',
        );
      },
    );
    await step('[저장하기]를 누르면 "저장했어요" 토스트', async () => {
      await page.getByRole('button', { name: '저장하기' }).click();
      await expect(page.getByText('저장했어요')).toBeVisible();
    });
    if (!isDesktop(testInfo)) {
      await step('모바일 알림은 [저장하기] 위에 뜬다 — 버튼이 가리지 않는다(#803)', async () => {
        const toast = page.locator('[data-sonner-toast]').filter({ hasText: '저장했어요' });
        const save = page.getByRole('button', { name: '저장하기' });
        // 올라오는 움직임이 끝난 자리
        await expect
          .poll(async () => {
            const [t, b] = [await toast.boundingBox(), await save.boundingBox()];
            return t && b ? t.y + t.height <= b.y : false;
          })
          .toBe(true);
      });
      await step('알림을 터치해도 시간이 지나면 사라진다(#803)', async () => {
        const toast = page.locator('[data-sonner-toast]').filter({ hasText: '저장했어요' });
        await toast.tap();
        await expect(toast).toHaveCount(0, { timeout: 6_000 });
      });
    }
  },
);

scenario(
  'HE-5',
  '등록된 공연의 기본 정보는 저장 전에 확인, 티켓 여부는 잠겨 있다',
  {
    kind: '정상',
    summary:
      '서버는 예매자에게 알리지 않는다 — 저장 전 확인 창(GUI 1595:2407, Design Sync #319)으로 알리고, 저장하면 토스트. 등록 후 티켓 여부 라디오는 비활성 + 안내.',
    basis: [
      'plan P11 완료 기준 V "등록된 공연을 저장하면 안내 팝업" → GUI 1595:2407 저장 전 확인(#319)',
      'api-contract §6 Event_400_18',
    ],
  },
  async ({ page, step, testInfo }) => {
    await setUp(page, testInfo);
    await step('등록된 공연(101) 기본 정보 — 티켓 여부가 잠겨 있다', async () => {
      await page.goto('/hosting/events/101/info');
      await expect(page.getByRole('radio', { name: '티켓 없음' })).toBeDisabled();
      // 모바일은 라디오 아래, PC는 제목 옆(748:34543) — 어느 폭이든 하나만 보인다
      await expect(
        page.getByText('등록 후에는 바꿀 수 없어요').filter({ visible: true }),
      ).toHaveCount(1);
    });
    await step(
      '이름을 바꿔 [저장하기]를 누르면 저장 전 확인 "변경 내용을 저장할까요?"(GUI 1595:2407, #319)',
      async () => {
        await page.getByLabel('공연 이름').fill('고스락 제37회 정기공연 (앵콜)');
        await page.getByRole('button', { name: '저장하기' }).click();
        await expect(
          page.getByRole('alertdialog', { name: '변경 내용을 저장할까요?' }),
        ).toContainText('이미 예매한 관객에게는 바뀐 내용이 따로 알려지지 않아요');
      },
    );
    await step('확인 창의 [저장하기]로 저장하면 창이 닫히고 "저장했어요" 토스트', async () => {
      const confirm = page.getByRole('alertdialog', { name: '변경 내용을 저장할까요?' });
      await confirm.getByRole('button', { name: '저장하기' }).click();
      await expect(confirm).toBeHidden();
      await expect(page.getByText('저장했어요')).toBeVisible();
    });
  },
);

scenario(
  'HE-6',
  '상세 정보 — 탭 · 에디터 카드, 탭 메뉴로 이름 바꾸기 · 삭제, 저장하면 전체 교체',
  {
    kind: '정상',
    summary:
      '기본 4탭 + 탭 추가(+) + 툴바 있는 에디터 카드. 본문을 쓰면 [미리보기]가 섹션 뷰어로 열린다. 고른 탭을 한 번 더 누르면 탭 메뉴(PC 드롭다운 · 모바일 시트) — [이름 바꾸기]는 PC 탭 입력칸 · 모바일 창, [탭 삭제]는 확인 뒤 토스트. 저장하면 PE-6 본문이 남은 탭으로 바뀐다(전체 교체).',
    basis: [
      'GUI 767:39585 · 767:39645(#190)',
      'GUI 고정 판매정보 탭 2517:1012 · 2517:1305(#622)',
      'GUI 탭 메뉴 1316:383 · 1336:957(#191) · 이름 변경 1320:383 · 1336:1015(#192) · 삭제 1325:14881 · 1325:15101 · 1336:1073 · 1336:1131(#193)',
      'plan P11 완료 기준 V "섹션 저장이 전체 교체임을 UI가 반영"',
      'P5b SectionViewer 재사용',
    ],
  },
  async ({ page, step, testInfo }) => {
    await setUp(page, testInfo);
    await step(
      '상세 정보를 열면 탭 4개(공연 소개 선택)와 툴바 있는 에디터 카드가 보인다',
      async () => {
        await page.goto('/hosting/events/101/detail');
        await expect(page.getByTestId('section')).toHaveCount(4);
        const toolbar = page.getByRole('toolbar', { name: '본문 서식' });
        await expect(toolbar.getByRole('button')).toHaveText(['B', 'H', '', '이미지']);
      },
    );
    await step('본문을 쓰면 [미리보기]가 열리고 섹션 뷰어로 보인다', async () => {
      const editor = page.getByRole('textbox', { name: /본문$/ });
      await editor.click();
      await page.keyboard.press('ControlOrMeta+End');
      await page.keyboard.type(' 앵콜 공연이 추가되었어요');
      await page.getByRole('button', { name: '미리보기' }).click();
      await expect(page.getByTestId('sections-preview')).toContainText('앵콜 공연이 추가되었어요');
      // 자물쇠는 편집 화면에만(#622)
      const saleTab = page
        .getByTestId('sections-preview')
        .getByRole('tab', { name: '판매정보', exact: true });
      await expect(saleTab).toBeVisible();
      await expect(saleTab.locator('svg')).toHaveCount(0);
      await page.keyboard.press('Escape');
      await expect(page.getByTestId('sections-preview')).toHaveCount(0);
    });
    await step(
      '탭 줄 끝 고정 [판매정보] — 두 번 눌러도 메뉴 없이 읽기 전용 판매정보(사용자 요청 2026-12-20)',
      async () => {
        const fixed = page.getByRole('tab', { name: '판매정보' });
        await expect(
          page.getByRole('tablist', { name: '상세 정보 탭' }).getByRole('tab').last(),
        ).toHaveText('판매정보');
        await expect(fixed).toHaveAccessibleName('판매정보 (읽기 전용)');
        await fixed.click();
        await fixed.click();
        await expect(tabMenuItem(page, testInfo, '이름 바꾸기')).toHaveCount(0);
        const preview = page.getByTestId('sale-info-preview');
        await expect(preview).toContainText('두둥 서비스 티켓 종류 안내');
        await expect(preview.getByRole('textbox')).toHaveCount(0);
        await expect(
          page.getByText(
            '판매정보는 두둥이 모든 공연 상세 마지막에 자동으로 넣는 탭이에요. 수정하거나 삭제할 수 없어요.',
          ),
        ).toBeVisible();
      },
    );
    await step('다른 탭을 누르면 고르기만, 고른 탭을 한 번 더 누르면 탭 메뉴', async () => {
      await page.getByRole('tab', { name: '세트리스트' }).click();
      await expect(tabMenuItem(page, testInfo, '이름 바꾸기')).toHaveCount(0);
      await openTabMenu(page, '세트리스트');
      await expect(tabMenuItem(page, testInfo, '이름 바꾸기')).toBeVisible();
      await expect(tabMenuItem(page, testInfo, '탭 삭제')).toBeVisible();
    });
    await step(
      '[이름 바꾸기] — PC는 탭이 입력칸, 모바일은 창. 바꾸면 탭 이름이 바뀐다',
      async () => {
        await tabMenuItem(page, testInfo, '이름 바꾸기').click();
        const field = page.getByRole('textbox', { name: '탭 이름' });
        await expect(field).toBeFocused();
        await expect(field).toHaveValue('세트리스트');
        await field.fill('곡 목록');
        if (isDesktop(testInfo)) {
          await expect(page.getByText('4/20')).toBeVisible();
          await page.keyboard.press('Enter');
        } else {
          await expect(page.getByRole('alertdialog', { name: '탭 이름 바꾸기' })).toContainText(
            '4/20',
          );
          await page.getByRole('alertdialog').getByRole('button', { name: '저장' }).click();
        }
        await expect(page.getByRole('tab', { name: '곡 목록' })).toBeVisible();
      },
    );
    await step(
      '[탭 삭제] — 확인 창(빨강 [삭제]) 뒤 탭이 3개가 되고 "탭을 삭제했어요."',
      async () => {
        await openTabMenu(page, '곡 목록');
        await tabMenuItem(page, testInfo, '탭 삭제').click();
        const confirm = page.getByRole('alertdialog', { name: '‘곡 목록’ 탭을 삭제할까요?' });
        await expect(confirm).toContainText(
          '탭에 작성한 내용이 모두 삭제돼요. 삭제한 내용은 되돌릴 수 없어요.',
        );
        await confirm.getByRole('button', { name: '삭제' }).click();
        await expect(page.getByTestId('section')).toHaveCount(3);
        await expect(page.getByText('탭을 삭제했어요.')).toBeVisible();
      },
    );
    await step('저장하면 PE-6 본문에 남은 탭 3개만 간다', async () => {
      const put = page.waitForRequest(
        (r) => r.method() === 'PUT' && r.url().endsWith('/api/v2/events/101/sections'),
      );
      await page.getByRole('button', { name: '저장하기' }).click();
      const body = (await put).postDataJSON() as { sections: { title: string }[] };
      expect(body.sections.map((s) => s.title)).toEqual(['공연 소개', '예매안내', '유의사항']);
      // 고정 판매정보는 서버 섹션이 아니다 — 저장 본문에 없다
      await expect(page.getByRole('alertdialog', { name: '저장했어요' })).toBeVisible();
    });
  },
);

scenario(
  'HE-16',
  '상세 정보 — 새 탭은 "새 탭", 저장하지 않고 다른 메뉴로 가면 확인',
  {
    kind: '정상',
    summary:
      '(+)로 더한 탭은 이름 "새 탭"으로 시작한다. 고친 채 메뉴로 가면 "저장하지 않고 이동할까요?" — [계속 작성]이면 머문다.',
    basis: [
      'GUI 탭 이름 변경 1320:383(새 탭 3/20 — #192)',
      'GUI 저장 없이 이동시 확인 1331:838 · 1336:1168(#194 · #195)',
    ],
  },
  async ({ page, step, testInfo }) => {
    await setUp(page, testInfo);
    await step('(+)를 누르면 "새 탭"이 생기고 골라진다', async () => {
      await page.goto('/hosting/events/101/detail');
      await expect(page.getByTestId('section')).toHaveCount(4);
      await page.getByRole('button', { name: '탭 추가' }).click();
      await expect(page.getByRole('tab', { name: '새 탭' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
    });
    await step(
      '메뉴로 가려 하면 "저장하지 않고 이동할까요?" — [계속 작성]이면 머문다',
      async () => {
        await goEventMenu(page, '대시보드');
        const dialog = page.getByRole('alertdialog', { name: '저장하지 않고 이동할까요?' });
        await expect(dialog).toContainText('저장하지 않은 변경 사항은 사라져요.');
        await expect(dialog.getByRole('button', { name: '이동하기' })).toBeVisible();
        await dialog.getByRole('button', { name: '계속 작성' }).click();
        await expect(dialog).toHaveCount(0);
        await expect(page).toHaveURL('/hosting/events/101/detail');
        await expect(page.getByTestId('section')).toHaveCount(5);
      },
    );
  },
);

scenario(
  'HE-7',
  '일반 멤버는 읽기 전용 — 제목 아래 노란 안내, 저장 바 · 등록 버튼 없음',
  {
    kind: '권한',
    summary:
      '일반 멤버(GUEST)는 볼 수만 있다. 칸은 읽기 전용, 하단 바와 [공연 등록하기]가 없다. 안내는 화면마다 노란 상자(디자이너 답 2026-12-31).',
    basis: ['plan P11 완료 기준 V "일반 멤버는 읽기 전용 화면"', 'patterns §22'],
  },
  async ({ page, step, testInfo }) => {
    await setUp(page, testInfo);
    actAsRole(11, 'GUEST');
    const notice = page
      .getByRole('paragraph')
      .filter({ has: page.getByTestId('read-only') })
      .locator('visible=true');
    const expectNotice = async () => {
      await expect(notice).toHaveText('일반 멤버는 공연 정보를 볼 수만 있어요.');
      await expect(notice).toHaveCSS('background-color', 'rgb(254, 251, 233)');
    };
    await step('기본 정보 — 노란 안내와 읽기 전용 칸, [저장하기] 없음', async () => {
      await page.goto('/hosting/events/140/info');
      await expectNotice();
      await expect(page.getByLabel('공연 이름')).toHaveAttribute('readonly', '');
      await expect(page.getByRole('button', { name: '저장하기' })).toHaveCount(0);
    });
    await step('상세 정보 — 툴바 없이 본문만, 고른 탭을 눌러도 탭 메뉴가 없다', async () => {
      await goEventMenu(page, '상세 정보');
      await expectNotice();
      await expect(page.getByRole('tab', { name: '공연소개' })).toBeVisible();
      await expect(page.getByRole('toolbar', { name: '본문 서식' })).toHaveCount(0);
      await page.getByRole('tab', { name: '공연소개' }).click();
      await expect(page.getByRole('menu')).toHaveCount(0);
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await expect(page.getByRole('button', { name: '저장하기' })).toHaveCount(0);
    });
    await step('티켓 관리 — 노란 안내, 추가 버튼 없음', async () => {
      await goEventMenu(page, '티켓 관리');
      await expectNotice();
      await expect(page.getByRole('link', { name: /새 티켓 만들기/ })).toHaveCount(0);
    });
    await step('QR 체크인(등록된 공연) — 노란 안내', async () => {
      await page.goto('/hosting/events/101/qr');
      await expectNotice();
    });
    await step('대시보드 — [공연 등록하기]가 없다', async () => {
      await page.goto('/hosting/events/140/dashboard');
      await expectNotice();
      await expect(page.getByRole('heading', { name: '필수 체크리스트' })).toBeVisible();
      await expect(page.getByRole('button', { name: '공연 등록하기' })).toHaveCount(0);
    });
  },
);

scenario(
  'HE-8a',
  '간편 공연 만들기 — 일반 멤버 호스트는 흐리게(칩은 그대로), 누르면 토스트 · 고르기 안 됨, 공연 정보 안내 문구',
  {
    kind: '권한',
    summary:
      '일반 멤버 호스트 줄은 아바타 · 글자 30%, 역할 칩 "일반"은 100%(Design Sync #496). 둘째 줄은 "등록된 공연 n" 그대로. 누름 효과 없이 토스트 "마스터, 매니저인 호스트만 공연을 만들 수 있어요."(#497 · #507). 새 호스트 추가 원은 보라 점선. Step2 안내 "공연이 확정되기 전까지 수정할 수 있어요."(#498).',
    basis: [
      'GUI 41:1996 · 2320:2598 · 2331:55767 · 55:3164 · PC 2332:4231 · 2332:4310 · 2332:4687',
      'Design Sync #496 · #497 · #498 · #507 · #514',
    ],
    mocks: [...hostingSets.mixedRoles],
  },
  async ({ page, step, testInfo }) => {
    await setUp(page, testInfo);
    const guest = page.getByRole('button', { name: /소음공작소/ });
    await step('일반 멤버 줄은 흐리고 칩은 진하며, 둘째 줄은 "등록된 공연 n"', async () => {
      await page.goto('/hosting/new/events');
      await expect(guest).toHaveAttribute('aria-disabled', 'true');
      await expect(guest).toContainText('등록된 공연');
      await expect(guest.locator('img, span').first()).toHaveCSS('opacity', '0.3');
      await expect(guest.getByText('일반', { exact: true })).toBeVisible();
    });
    await step('일반 멤버 줄을 누르면 토스트만 뜨고 Step1에 머문다', async () => {
      await guest.click({ force: true });
      await expect(
        page.getByText('마스터, 매니저인 호스트만 공연을 만들 수 있어요.'),
      ).toBeVisible();
      await expect(page.getByTestId('wizard-step')).toHaveAttribute('data-step', '1');
    });
    await step('마스터 호스트를 누르면 Step2 — 안내 문구가 통일된 판이다', async () => {
      await page.getByRole('button', { name: /고스락/ }).click();
      await expect(page.getByTestId('wizard-step')).toHaveAttribute('data-step', '2');
      await expect(page.getByText('공연이 확정되기 전까지 수정할 수 있어요.')).toBeVisible();
      await expect(page.getByText('0/25')).toBeVisible();
    });
  },
);

scenario(
  'HE-8b',
  '새 공연을 쓰다 나가면 "저장하지 않고 이동할까요?" — 단계 사이를 오갈 때는 묻지 않고 값이 남는다',
  {
    kind: '정상',
    summary:
      'Step2에서 이름을 쓴 뒤 ←로 Step1에 갔다 와도 묻지 않고 이름이 남는다. 화면을 나가면(Step1 ← · PC 상단 바 메뉴) 확인 창. 공연을 만든 뒤 대시보드로 갈 때는 묻지 않는다(HE-8).',
    basis: ['이슈 #784-2', 'design-requests Q219'],
  },
  async ({ page, step, testInfo }) => {
    await setUp(page, testInfo);
    const dialog = page.getByRole('alertdialog', { name: '저장하지 않고 이동할까요?' });
    const name = page.getByLabel('공연 이름');
    await page.goto('/hosting/new/events');
    await step('Step2에서 이름을 쓰고 ←로 호스트 고르기에 가도 묻지 않는다', async () => {
      await page.getByRole('button', { name: /고스락/ }).click();
      await name.fill('겨울 공연');
      if (testInfo.project.name === 'mobile') {
        await page.getByRole('button', { name: '뒤로' }).click();
      } else {
        await page.goBack();
      }
      await expect(page.getByRole('heading', { name: '호스트를 선택해 주세요.' })).toBeVisible();
      await expect(dialog).toHaveCount(0);
    });
    await step('여기서 화면을 나가려 하면 확인 창이 뜬다', async () => {
      if (testInfo.project.name === 'mobile') {
        await page.getByRole('button', { name: '뒤로' }).click();
      } else {
        await page.getByRole('link', { name: '공연 둘러보기' }).locator('visible=true').click();
      }
      await expect(dialog).toBeVisible();
    });
    await step('[계속 작성]하고 다시 Step2로 가면 쓴 이름이 남아 있다', async () => {
      await dialog.getByRole('button', { name: '계속 작성' }).click();
      await page.getByRole('button', { name: /고스락/ }).click();
      await expect(name).toHaveValue('겨울 공연');
    });
  },
);

scenario(
  'HE-8',
  '간편 공연 만들기 — 호스트 줄 누르기 → 공연 만들기 → 대시보드 + 토스트',
  {
    kind: '정상',
    summary:
      '← 만 있는 머리 + 진행 막대 72(1단계 35). 호스트 줄(아바타 60 · 역할 칩)을 누르면 [다음] 없이 바로 Step2. Step2 제목에 호스트 이름, 처음 "티켓 있음", 칸이 비면 [완료] Disabled → 채우면 [완료] → 대시보드 + "새로운 공연이 추가되었습니다!".',
    basis: [
      'GUI 41:1996 · 41:2343 · 2252:36353 · 55:3164 · 82:2978 · 298:2617(Design Sync #428)',
      'design-requests Q7',
    ],
  },
  async ({ page, step, testInfo }) => {
    await setUp(page, testInfo);
    await step('Step1 — 진행 막대 1단계, 호스트 줄과 "새 호스트 추가", [다음] 없음', async () => {
      await page.goto('/hosting/new/events');
      await expect(page.getByTestId('wizard-step')).toHaveAttribute('data-step', '1');
      await expect(page.getByRole('heading', { name: '호스트를 선택해 주세요.' })).toBeVisible();
      await expect(page.getByRole('button', { name: /고스락/ })).toBeVisible();
      await expect(page.getByRole('button', { name: '새 호스트 추가' })).toBeVisible();
      await expect(page.getByRole('button', { name: '다음' })).toHaveCount(0);
    });
    await step(
      '"새 호스트 추가" — 같은 진행 막대 아래 새 호스트 폼, 빈 폼이면 [다음] Disabled',
      async () => {
        await page.getByRole('button', { name: '새 호스트 추가' }).click();
        await expect(page.getByRole('heading', { name: '새 호스트 만들기' })).toBeVisible();
        await expect(page.getByTestId('wizard-step')).toHaveAttribute('data-step', '1');
        await expect(page.getByRole('button', { name: '다음' })).toBeDisabled();
        await page.getByRole('button', { name: '뒤로' }).click();
        await expect(page.getByRole('heading', { name: '호스트를 선택해 주세요.' })).toBeVisible();
      },
    );
    await step(
      '호스트 줄을 누르면 바로 Step2 — 제목에 호스트 이름, 티켓 있음이 골라져 있고 [완료]는 Disabled',
      async () => {
        await page.getByRole('button', { name: /고스락/ }).click();
        await expect(page).toHaveURL(/\/hosting\/new\/events\?step=2&hostId=\d+$/);
        await expect(
          page.getByRole('heading', { name: /공연을 새로 만들어볼까요\?/ }),
        ).toBeVisible();
        await expect(page.getByTestId('selected-host')).toHaveText('고스락');
        await expect(page.getByRole('radio', { name: '티켓 있음' })).toBeChecked();
        await expect(page.getByRole('button', { name: '완료' })).toBeDisabled();
      },
    );
    await step('칸을 채우면 [완료]가 켜진다 · 종료가 시작보다 빠르면 다음 날 안내', async () => {
      await page.getByLabel('공연 이름').fill('여름 버스킹');
      await page.getByLabel('날짜').fill('2030-05-01');
      await page.getByLabel('시작 시각').fill('23:00');
      await page.getByLabel('종료 시각').fill('01:00');
      await page.getByRole('radio', { name: '티켓 없음' }).click();
      await expect(page.getByTestId('overnight')).toBeVisible();
      await expect(page.getByRole('button', { name: '완료' })).toBeEnabled();
    });
    await step('[완료]를 누르면 대시보드로 가고 토스트가 뜬다', async () => {
      await page.getByRole('button', { name: '완료' }).click();
      await expect(page).toHaveURL('/hosting/events/7001/dashboard');
      await expect(page.getByText('새로운 공연이 추가되었습니다!')).toBeVisible();
    });
  },
);

scenario(
  'HE-9',
  '저장하지 않고 다른 메뉴로 가면 이탈 경고',
  {
    kind: '정상',
    summary:
      '바꾼 칸이 있으면 메뉴 링크를 눌러도 바로 가지 않고 "저장하지 않고 이동할까요?"로 묻는다. [계속 작성]이면 머문다, [이동하기]면 간다.',
    basis: ['GUI 저장 없이 이동시 확인 1331:838 · 1336:1168(#194 · #195)', 'patterns §6 오버레이'],
  },
  async ({ page, step, testInfo }) => {
    await setUp(page, testInfo);
    await step('기본 정보에서 이름을 바꾸고 대시보드로 가려 하면 팝업', async () => {
      await page.goto('/hosting/events/140/info');
      await page.getByLabel('공연 이름').fill('이름 바꿈');
      await goEventMenu(page, '대시보드');
      await expect(
        page.getByRole('alertdialog', { name: '저장하지 않고 이동할까요?' }),
      ).toBeVisible();
    });
    await step('[이동하기]를 누르면 대시보드로 간다', async () => {
      await page.getByRole('alertdialog').getByRole('button', { name: '이동하기' }).click();
      await expect(page).toHaveURL('/hosting/events/140/dashboard');
    });
  },
);

scenario(
  'HE-10',
  '체크리스트를 불러오지 못하면 안내 + [다시 시도]',
  {
    kind: '에러',
    summary:
      'GE-7 실패 — 카드 안 행 자리에 실패 문구와 재시도(가운데), [공연 등록하기]는 꺼진 채. 머리·사이드바는 그대로.',
    basis: ['patterns §11', 'GUI 1929:7393 · 1913:39956(Design Sync #333 · #334)'],
    mocks: [
      http.get('*/api/v2/events/140/checklist', () =>
        HttpResponse.json(envelope.error(500, 'INTERNAL_SERVER_ERROR'), { status: 500 }),
      ),
    ],
  },
  async ({ page, step, testInfo }) => {
    await setUp(page, testInfo);
    await step('대시보드를 열면 체크리스트 실패 안내와 [다시 시도]', async () => {
      await page.goto('/hosting/events/140/dashboard');
      const alert = page.getByRole('alert').filter({ hasText: '체크리스트를 불러오지 못했어요' });
      await expect(alert.getByRole('button', { name: '다시 시도' })).toBeVisible({
        timeout: 15_000,
      });
    });
  },
);

scenario(
  'HE-15',
  '지도 서비스를 불러오지 못하면 지도 칸에 일러스트 + "지도 서비스를 불러오지 못했어요."',
  {
    kind: '에러',
    summary:
      '카카오맵 SDK를 불러오지 못하면 지도 칸(높이 모바일 170 · PC 147)이 GUI대로 일러스트와 안내 문구를 보인다. 저장된 좌표가 있는 공연도, 주소를 새로 고른 공연(좌표 찾기 실패)도 같은 칸이고, 주소 칸 아래 따로 안내 줄을 띄우지 않는다.',
    basis: [
      'GUI 1269:29502 · 1277:29907(Design Sync #181)',
      'GUI 748:33451 지도 높이 170(Design Sync #894) · 748:34006 147(#895)',
    ],
  },
  async ({ page, step, testInfo }) => {
    await setUp(page, testInfo);
    // setUp의 가짜 SDK보다 나중에 건 route가 먼저 잡는다
    await page.route('https://dapi.kakao.com/**', (route) => route.abort());
    await step(
      '좌표가 저장된 공연(101) — 지도 칸에 일러스트 + 문구, 높이 모바일 170 · PC 147',
      async () => {
        await page.goto('/hosting/events/101/info');
        const map = page.getByTestId('place-map');
        await expect(map.getByRole('status')).toHaveText('지도 서비스를 불러오지 못했어요.');
        expect((await map.boundingBox())?.height).toBe(isDesktop(testInfo) ? 147 : 170);
        await map.scrollIntoViewIfNeeded();
      },
    );
    await step('주소를 새로 고른 공연(140) — 좌표를 못 찾아도 안내는 지도 칸 한 곳', async () => {
      await page.goto('/hosting/events/140/info');
      // 고르기 전은 지도 검색 전 안내(GUI 1588:53077, #313) — SDK 실패 안내가 아니다
      await expect(page.getByTestId('place-map')).toHaveText('지도를 검색하면 지도가 보여요');
      await pickFakeAddress(page);
      const map = page.getByTestId('place-map');
      await expect(map.getByRole('status')).toHaveText('지도 서비스를 불러오지 못했어요.');
      await expect(page.getByText('위치를 확인할 수 없어요', { exact: false })).toHaveCount(0);
      await map.scrollIntoViewIfNeeded();
    });
  },
);

scenario.manual('HE-11', '실제 카카오맵 · 우편번호 SDK로 주소 검색 → 지도 마커', {
  kind: '정상',
  basis: [
    'plan P11-L 완료 기준 "실제 SDK 동작은 V"',
    'tech-decisions §12 NEXT_PUBLIC_KAKAO_JS_KEY',
  ],
  how: '스테이징(카카오 앱에 도메인 등록 + 실제 키)에서 기본 정보 → 주소 칸 → 우편번호 창에서 주소 선택 → 지도에 마커가 그 위치로 나오는지, 저장 뒤 다시 열어도 지도가 보이는지 본다. 모바일 Safari·카카오톡 인앱에서 우편번호 창이 시트 안에서 스크롤되는지도.',
});

scenario(
  'HE-12',
  '공연 취소(E-11) — 마스터: 사유 · 확인 체크 → 취소, 남은 주문이 있으면 [주문 처리하기]',
  {
    kind: '정상',
    summary:
      '대시보드(등록 후) 맨 아래 "공연 취소" + 빨간 [공연 취소하기](마스터 · 시작 전 OPEN). 확인 창(PC 모달 · 모바일 시트)에 분홍 안내(남은 주문 n건 · 결제한 주문 m건 — 승인 대기 · 승인 완료 중 유료) + 사유(필수 · 100자) + 확인 체크 — 둘 다 있어야 [취소하기]. 취소하면 머리 아래 분홍 "취소된 공연이에요" · 날짜 · 사유 · 결과, 포스터 칩 "취소됨". 한 번에 다 처리하지 못하면 "처리하지 못한 주문이 n건 있어요." + [주문 처리하기](같은 API — 멱등).',
    basis: [
      '이슈 #136 §7',
      '백엔드 #932(E-11 응답 remaining · failed)',
      'GUI 1912:3126 · 1912:3581 · 1913:37541 · 1912:3661 · 1912:4413 · 1913:37303 · 1912:4466(Design Sync #326 · #332 · #891 · #893)',
    ],
  },
  async ({ page, step, testInfo }) => {
    await setUp(page, testInfo);
    // 한 번에 1건만 처리하게 해 남은 주문을 만든다(서버 상한 100건 흉내)
    setEventCancelScenario({ limit: 1 });
    const dialog = page.getByRole('dialog', { name: '공연을 취소할까요?' });
    await step('등록된 공연(101) 대시보드 맨 아래 [공연 취소하기]', async () => {
      await page.goto('/hosting/events/101/dashboard');
      await expect(page.getByTestId('event-cancel')).toContainText(
        '시작 전 공연만 취소할 수 있어요.',
      );
      // 제목 ↔ 설명 4(`space/1`, Design Sync #404)
      const desc = await page
        .getByTestId('event-cancel')
        .getByText('시작 전 공연만 취소할 수 있어요.', { exact: false })
        .boundingBox();
      const titleBox = await page
        .getByTestId('event-cancel')
        .getByRole('heading', { name: '공연 취소' })
        .boundingBox();
      expect(desc && titleBox).toBeTruthy();
      expect(Math.round(desc!.y - (titleBox!.y + titleBox!.height))).toBe(4);
      // 제목 · 본문 · 버튼(Design Sync #891 · #893) — 모바일은 제목 16 · 본문이 왼쪽 끝부터, PC는 14 · 아이콘 옆 칸
      const pc = isDesktop(testInfo);
      const title = page.getByTestId('event-cancel').getByRole('heading', { name: '공연 취소' });
      await expect(title).toHaveCSS('font-size', pc ? '14px' : '16px');
      expect(Math.round(titleBox!.x - desc!.x)).toBe(pc ? 0 : 24);
      const button = page.getByRole('button', { name: '공연 취소하기' });
      await expect(button).toHaveCSS('font-size', '14px');
      const buttonBox = await button.boundingBox();
      expect(Math.round(buttonBox!.height)).toBe(32);
      expect(Math.round(buttonBox!.y - (desc!.y + desc!.height))).toBe(pc ? 16 : 12);
    });
    await step(
      '누르면 분홍 안내(남은 주문 수) + 사유 칸 + 확인 체크 — 둘 다 없으면 [취소하기]가 꺼져 있다',
      async () => {
        await page.getByRole('button', { name: '공연 취소하기' }).click();
        await expect(dialog).toContainText(/남은 주문 \d+건이 모두 거절·취소되고/);
        // 승인 대기 2건(유료) + 승인 완료 2건 중 유료 1건 — 무료 초대권은 세지 않는다(GUI 2638:7187, #739)
        await expect(dialog).toContainText('결제한 주문 3건은 환불 요청이 생겨요.');
        await expect(dialog.getByRole('button', { name: '취소하기', exact: true })).toBeDisabled();
      },
    );
    await step(
      '확인 창 배치 — 제목 ↔ 분홍 안내 PC 4 · 모바일 16, 글자 수 "0/100"은 칸 안, ✕는 PC 창 · 모바일 시트 모두(입력하는 시트 — 사용자 결정 2027-01-01. 1912:3581 · 1912:4413)',
      async () => {
        // 분홍 상자 = 안내 글자의 바깥 칸. 모바일 시트는 올라오는 중일 수 있어 한 번에 잰다
        const gap = () =>
          dialog.evaluate((el) => {
            const title = el.querySelector('h2')!.getBoundingClientRect();
            const text = [...el.querySelectorAll('span')].find(
              (n) => n.children.length === 0 && /^남은 주문 \d+건이/.test(n.textContent ?? ''),
            )!;
            return Math.round(text.parentElement!.getBoundingClientRect().top - title.bottom);
          });
        await expect.poll(gap).toBe(isDesktop(testInfo) ? 4 : 16);
        // 글자 수 "0/100"은 입력칸 상자 안(같은 부모)
        const reason = dialog.getByRole('textbox', { name: '취소 사유' });
        await expect(reason.locator('..')).toContainText('0/100');
        await expect(dialog.locator('button[aria-label="닫기"]')).toBeVisible();
        await expect(dialog.getByText('걸 확인했어요.', { exact: false })).toHaveCSS(
          'font-size',
          isDesktop(testInfo) ? '14px' : '16px',
        );
      },
    );
    await step(
      '사유 · 확인 체크를 하면 [취소하기]가 켜진다(GUI 1913:37541 · 1913:37303)',
      async () => {
        await dialog
          .getByRole('textbox', { name: '취소 사유' })
          .fill('공연장 사정으로 공연을 취소합니다');
        await dialog.getByRole('checkbox').check();
        await expect(dialog.getByRole('button', { name: '취소하기', exact: true })).toBeEnabled();
      },
    );
    await step(
      '취소하면 "취소된 공연" 안내 · 결과 · 남은 주문 안내 + [주문 처리하기](GUI 1912:3661)',
      async () => {
        await dialog.getByRole('button', { name: '취소하기', exact: true }).click();
        await expect(dialog).toHaveCount(0);
        await expect(page.getByTestId('event-canceled')).toContainText('취소된 공연이에요.');
        await expect(page.getByTestId('event-canceled')).toContainText('사유: 공연장 사정으로');
        await expect(page.getByTestId('event-cancel-result')).toContainText('처리하지 못한 주문이');
        await expect(page.getByRole('button', { name: '주문 처리하기' })).toBeVisible();
      },
    );
    await step('[주문 처리하기]를 다 끝날 때까지 누르면 버튼이 사라진다', async () => {
      setEventCancelScenario({ limit: 100 });
      await page.getByRole('button', { name: '주문 처리하기' }).click();
      await expect(page.getByRole('button', { name: '주문 처리하기' })).toHaveCount(0);
      await expect(page.getByTestId('event-cancel-result')).not.toContainText('처리하지 못한');
    });
  },
);

scenario(
  'HE-13',
  '공연 취소 — 매니저에게는 버튼이 없고, 시작한 공연(Event_400_29)이면 오버레이가 닫히고 토스트',
  {
    kind: '권한',
    summary:
      '[공연 취소하기]는 마스터만(`can(role, "cancelEvent")`). 그사이 시작했으면 서버 `Event_400_29` → 오버레이를 닫고 서버 문구 토스트 + GE-3 다시 읽기.',
    basis: ['이슈 #136 §7', 'patterns §22 · §11', 'error-codes Event_400_29'],
    mocks: [
      http.post('*/api/v2/events/101/cancel', () =>
        HttpResponse.json(
          envelope.error(
            400,
            'Event_400_29',
            '이미 시작했거나 끝났거나 정산된 공연은 취소 처리할 수 없어요.',
          ),
          { status: 400 },
        ),
      ),
    ],
  },
  async ({ page, step, testInfo }) => {
    await setUp(page, testInfo);
    await step('마스터: 시작한 공연 응답이면 오버레이가 닫히고 토스트가 뜬다', async () => {
      await page.goto('/hosting/events/101/dashboard');
      await page.getByRole('button', { name: '공연 취소하기' }).click();
      const dialog = page.getByRole('dialog', { name: '공연을 취소할까요?' });
      await dialog.getByRole('textbox', { name: '취소 사유' }).fill('사유');
      await dialog.getByRole('checkbox').check();
      await dialog.getByRole('button', { name: '취소하기', exact: true }).click();
      await expect(
        page.getByText('이미 시작했거나 끝났거나 정산된 공연은 취소 처리할 수 없어요.'),
      ).toBeVisible();
      await expect(dialog).toHaveCount(0);
    });
    await step('매니저: [공연 취소하기]가 없다', async () => {
      actAsRole(11, 'MANAGER');
      await page.goto('/hosting/events/101/dashboard');
      await expect(page.getByTestId('dashboard-registered')).toBeVisible();
      await expect(page.getByTestId('event-cancel')).toHaveCount(0);
    });
  },
);

scenario(
  'HE-14',
  '취소된 공연을 다시 열면 GE-3 남은 수로 — [주문 처리하기] 또는 고객센터 안내 + [문의하기](Api 2.5.9)',
  {
    kind: '정상',
    summary:
      '취소된 공연을 새로 열어도 처리 결과 수가 같다(GE-3 `cancelResult` — 2.5.28). GE-3 `cancelRemainingCount > 0` · `cancelRetryable true`면 마스터에게 "처리하지 못한 주문이 n건 있어요." + [주문 처리하기], `cancelRetryable false`(지난 공연 · 정산 기록)면 "… 두둥 고객센터에 문의해 주세요." + [문의하기](GUI 1912:4037 — 목적지 🤖 카카오톡 채널), 0이면 둘 다 없다.',
    basis: [
      '이슈 #150 · 백엔드 #940(B44)',
      'api-contract GE-3 cancelRemainingCount · cancelRetryable(2.5.9) · cancelResult(2.5.28, #581)',
      'GUI 1912:3661 · 1912:4037(Design Sync #332)',
    ],
  },
  async ({ page, step, testInfo }) => {
    await setUp(page, testInfo);
    setEventCancelScenario({ limit: 1 });
    await step('공연(101)을 취소하되 남은 주문을 남긴다', async () => {
      await page.goto('/hosting/events/101/dashboard');
      await page.getByRole('button', { name: '공연 취소하기' }).click();
      const dialog = page.getByRole('dialog', { name: '공연을 취소할까요?' });
      await dialog.getByRole('textbox', { name: '취소 사유' }).fill('공연장 사정');
      await dialog.getByRole('checkbox').check();
      await dialog.getByRole('button', { name: '취소하기', exact: true }).click();
      await expect(page.getByTestId('event-canceled')).toContainText('취소된 공연이에요.');
    });
    await step(
      '새로고침 — 처리 결과 수가 그대로이고, GE-3 남은 수로 남은 주문 안내 + [주문 처리하기]',
      async () => {
        await page.reload();
        await expect(page.getByTestId('event-canceled')).toContainText('취소된 공연이에요.');
        await expect(page.getByTestId('event-cancel-result')).toContainText(
          /주문 1건을 거절·취소했/,
        );
        await expect(page.getByTestId('event-cancel-result')).toContainText(
          /처리하지 못한 주문이 \d+건 있어요\./,
        );
        await expect(page.getByRole('button', { name: '주문 처리하기' })).toBeVisible();
        // 취소 안내가 이미 있어 읽기 전용 상자를 겹쳐 두지 않는다(#804)
        await expect(page.getByTestId('read-only')).toHaveCount(0);
      },
    );
    await step(
      '기본 정보 · 상세 정보 · 티켓은 볼 수만 있다 — "취소된 공연은 수정할 수 없어요"(#804)',
      async () => {
        for (const path of ['info', 'detail', 'tickets']) {
          await page.goto(`/hosting/events/101/${path}`);
          await expect(page.getByTestId('read-only')).toHaveText('취소된 공연은 수정할 수 없어요.');
          await expect(page.getByRole('button', { name: '저장하기' })).toHaveCount(0);
          await expect(page.getByRole('button', { name: '새 티켓 만들기' })).toHaveCount(0);
        }
        await page.goto('/hosting/events/101/dashboard');
      },
    );
    await step(
      '정산 기록이 생긴 공연(cancelRetryable false) — 버튼 대신 고객센터 안내',
      async () => {
        setEventCancelScenario({ settled: [101] });
        await page.reload();
        await expect(page.getByTestId('event-cancel-result')).toContainText(
          '두둥 고객센터에 문의해 주세요.',
        );
        await expect(
          page.getByTestId('event-cancel-contact').getByRole('link', { name: '문의하기' }),
        ).toBeVisible();
        await expect(page.getByRole('button', { name: '주문 처리하기' })).toHaveCount(0);
      },
    );
  },
);

scenario(
  'HE-17',
  '등록 전 체크리스트 — 불러오는 중 스켈레톤 · 티켓 없는 공연은 두 줄',
  {
    kind: '정상',
    summary:
      'GE-7을 기다리는 동안 행 자리에 스켈레톤 3줄(160×20). 티켓 없는 공연(`ticketRequired=false`)은 ③ "하나 이상의 티켓 생성" 줄이 없다.',
    basis: [
      'GUI 1929:7153 · 1913:40061 불러오는 중 · 1929:6909 · 1913:39649 티켓 없는 공연(Design Sync #333 · #334)',
    ],
  },
  async ({ page, step, testInfo }) => {
    await setUp(page, testInfo);
    await step('GE-7이 오기 전 — 스켈레톤 3줄, [공연 등록하기]는 꺼짐', async () => {
      await page.route(/\/api\/v2\/events\/140\/checklist(\?|$)/, () => {
        // 응답하지 않는다
      });
      await page.goto('/hosting/events/140/dashboard');
      await expect(page.getByLabel('체크리스트 불러오는 중')).toBeVisible();
      await expect(page.getByRole('button', { name: '공연 등록하기' })).toBeDisabled();
    });
    await step('티켓 없는 공연 — 행 두 줄(기본 정보 · 상세 정보)', async () => {
      await page.unroute(/\/api\/v2\/events\/140\/checklist(\?|$)/);
      await page.route(/\/api\/v2\/events\/140\/checklist(\?|$)/, (r) =>
        r.fulfill({
          json: envelope.ok({
            isBasicFilled: true,
            isDetailFilled: true,
            hasValidTicket: false,
            ticketRequired: false,
            canOpen: true,
          }),
        }),
      );
      await page.goto('/hosting/events/140/dashboard');
      await expect(page.getByTestId('checklist-progress')).toHaveText('2/2');
      await expect(page.getByTestId('checklist-ticket')).toHaveCount(0);
      await expect(page.getByRole('button', { name: '공연 등록하기' })).toBeEnabled();
    });
  },
);

scenario(
  'HE-18',
  '취소·환불 기준 — 기본 정보에서 저장하면 공연 상세 · 결제 화면의 두둥 기본 문구 위에 보이고, 지우면 사라진다',
  {
    kind: '정상',
    summary:
      '선택 입력(최대 1,000자 + 글자 수). 바뀔 때만 `refundPolicy`를 보내고 빈 문자열이면 지운다. 구매자 화면은 호스트 기준(줄바꿈 그대로)을 두둥 기본 문구 위에 보인다. 주문할 때의 기준은 주문상세 단위 테스트가 본다.',
    basis: [
      '이슈 #848(사용자 결정 2027-01-01 — 입력은 선택)',
      '백엔드 #870(Api 2.5.44) E-4 · P-3 · O-0',
      '입력 칸 · 표시 자리는 디자인 없음(🤖)',
    ],
  },
  async ({ page, step, testInfo }) => {
    await setUp(page, testInfo);
    const field = page.getByRole('textbox', { name: '취소·환불 기준' });
    const save = async () => {
      await page.getByRole('button', { name: '저장하기' }).click();
      const request = page.waitForRequest(
        (r) => r.method() === 'PATCH' && r.url().endsWith('/events/101/basic'),
      );
      const confirm = page.getByRole('alertdialog', { name: '변경 내용을 저장할까요?' });
      await confirm.getByRole('button', { name: '저장하기' }).click();
      const body = (await request).postDataJSON() as unknown;
      // 확인 창은 닫히면서 뒤로가기로 자기 기록을 지운다 — 다 닫히기 전에 다른 화면을 열면 그 이동이 취소된다
      await expect(confirm).toBeHidden();
      return body;
    };
    const host = page.getByTestId('host-refund-policy').filter({ visible: true });
    await step('기본 정보 — 빈 칸 0/1000, 두 줄을 쓰고 저장하면 그 칸만 보낸다', async () => {
      await page.goto('/hosting/events/101/info');
      await expect(page.getByTestId('refund-policy-field')).toContainText('0/1000');
      await field.fill('공연 3일 전까지 전액 환불\n그 뒤로는 환불되지 않아요.');
      expect(await save()).toEqual({
        refundPolicy: '공연 3일 전까지 전액 환불\n그 뒤로는 환불되지 않아요.',
      });
      await expect(page.getByRole('button', { name: '저장하기' })).toBeDisabled();
      await field.scrollIntoViewIfNeeded();
    });
    await step('공연 상세 판매정보 — "취소·환불 기준" 묶음에 호스트 기준과 기본 문구', async () => {
      await page.goto('/events/101');
      await expect(host).toContainText('공연 3일 전까지 전액 환불');
      await host.scrollIntoViewIfNeeded();
    });
    await step('결제 화면 환불/취소 규정 — 기본 문구 위에 호스트 기준', async () => {
      await page.goto('/events/101/checkout?ticketItemId=504&quantity=1');
      if (!isDesktop(testInfo)) {
        await page.getByRole('button', { name: 'DUDOONG 구매 및 환불/취소 규정 내용' }).click();
      }
      await expect(host).toContainText('그 뒤로는 환불되지 않아요.');
      await host.scrollIntoViewIfNeeded();
    });
    await step('지우고 저장하면 빈 문자열 — 공연 상세에는 기본 문구만', async () => {
      await page.goto('/hosting/events/101/info');
      await field.fill('');
      expect(await save()).toEqual({ refundPolicy: '' });
      await expect(page.getByRole('button', { name: '저장하기' })).toBeDisabled();
      await page.goto('/events/101');
      await expect(page.getByTestId('refund-policy').filter({ visible: true })).toBeVisible();
      await expect(host).toHaveCount(0);
    });
  },
);
