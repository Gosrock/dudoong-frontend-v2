import type { Page } from '@playwright/test';
import { http } from 'msw';

import { MISSING_HOST_ID } from '@/api/__mocks__/fixtures/host';
import { hostSets, resetHostMockState } from '@/api/__mocks__/host.handlers';
import { actAsRole } from '@/api/__mocks__/host-store';
import { resetHostingStore } from '@/api/__mocks__/hosting.handlers';
import { errors as mockErrors, fail } from '@/api/__mocks__/respond';
import { MOCK_S3_ORIGIN } from '@/api/__mocks__/upload-handlers';

import { setMockSession } from './support/auth';
import { expect, test } from './support/fixtures';

/**
 * P10b-L 라우트 로직 — 호스트 설정(`/hosting/hosts/[hostId]/settings`)·멤버(`/hosting/hosts/[hostId]/members`).
 * 호스팅 센터라 조회는 브라우저에서만 한다(셸만 렌더). 최소 마크업이라 상태·요청·버튼 노출만 본다(모양은 V).
 * mock 저장소(`host-store.ts`)가 설정·멤버 변경을 다음 조회에 반영한다 — 테스트마다 되돌린다.
 */
const resetStores = () => {
  resetHostMockState();
  resetHostingStore();
};
test.beforeEach(resetStores);
// 다른 spec이 같은 워커에서 이어 돈다 — 바꾼 저장소를 남기지 않는다
test.afterEach(resetStores);

const S3_CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'PUT',
  'access-control-allow-headers': 'content-type',
};

/** 가짜 S3(다른 출처) — 브라우저의 PUT을 받아 기록한다 */
async function routeS3(page: Page) {
  const puts: { url: string; contentType: string | undefined }[] = [];
  // 올린 이미지 주소(가짜 이미지 출처)도 실제 PNG로 답한다 — 미리보기가 그려지게
  await page.route(/\/host\/11\/[0-9a-f-]{36}\.png$/, (route) =>
    route.fulfill({ status: 200, contentType: 'image/png', body: PNG.buffer }),
  );
  await page.route(`${MOCK_S3_ORIGIN}/**`, async (route) => {
    const req = route.request();
    if (req.method() === 'PUT') {
      puts.push({ url: req.url(), contentType: req.headers()['content-type'] });
    }
    await route.fulfill({ status: 200, headers: S3_CORS, body: '' });
  });
  return puts;
}

/**
 * 1×1 투명 PNG — 실제 이미지여야 한다: 고르면 "이미지 위치 조정"에서 그리고 자르며, 미리보기는 못 불러오면 숨긴다
 * (올린 이미지 주소 GET도 이 이미지로 답한다 — `routeS3`)
 */
const PNG = {
  name: 'logo.png',
  mimeType: 'image/png',
  buffer: Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
    'base64',
  ),
};

test.describe('접근 — 실제 호스트 하위 라우트', () => {
  for (const sub of ['settings', 'members'] as const) {
    test(`${sub}: 비로그인이면 로그인으로 가고 돌아올 곳이 남는다`, async ({ page }) => {
      await setMockSession(page, 'anonymous');
      await page.goto(`/hosting/hosts/11/${sub}`);
      await expect(page).toHaveURL(
        `/login?redirect=${encodeURIComponent(`/hosting/hosts/11/${sub}`)}`,
      );
    });

    test(`${sub}: 비멤버는 공용 403 안내 — 서버는 /api를 부르지 않는다`, async ({
      page,
      mockApi,
    }) => {
      await setMockSession(page, 'loggedIn');
      const res = await page.goto(`/hosting/hosts/12/${sub}`);
      expect(res?.status()).toBe(200);
      await expect(page.getByText('권한이 없어요')).toBeVisible();
      await expect(page.getByRole('link', { name: '공연준비 홈으로' })).toHaveAttribute(
        'href',
        '/hosting',
      );
      expect(mockApi.calls().filter((c) => c.from === 'server')).toEqual([]);
    });

    test(`${sub}: 없는 호스트는 공용 404 안내`, async ({ page }) => {
      await setMockSession(page, 'loggedIn');
      await page.goto(`/hosting/hosts/${MISSING_HOST_ID}/${sub}`);
      await expect(page.getByText('찾을 수 없어요')).toBeVisible();
    });
  }
});

test.describe('호스트 설정', () => {
  test('이름을 바꿔 저장하면 바뀐 필드만 PH-4 — 공연준비 홈 호스트 카드에도 반영', async ({
    page,
    mockApi,
  }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting/hosts/11/settings');
    const name = page.getByLabel('호스트 이름');
    await expect(name).toHaveValue('고스락');
    await name.fill('고스락 밴드');
    await page.getByRole('button', { name: '저장' }).click();
    await expect(page.getByText('저장했어요')).toBeVisible();
    const writes = mockApi.calls().filter((c) => c.method !== 'GET');
    expect(writes.map((c) => [c.from, c.method, c.path, c.status])).toEqual([
      ['browser', 'PATCH', '/api/v2/hosts/11', 200],
    ]);
    await page.goto('/hosting?tab=hosts');
    await expect(page.getByTestId('my-host').getByRole('link')).toHaveText('고스락 밴드');
  });

  test('이미지: 발급(PH-15) → S3 PUT → 저장(PH-4 profileImageKey) → 새 이미지 주소', async ({
    page,
    mockApi,
  }) => {
    const puts = await routeS3(page);
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting/hosts/11/settings');
    const chooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: '프로필 이미지 업로드' }).click();
    await (await chooser).setFiles(PNG);
    // 고르면 "이미지 위치 조정"(GUI 1458:4961) — [적용]하면 자른 이미지를 올린다
    await page
      .getByRole('dialog', { name: '이미지 위치 조정' })
      .getByRole('button', { name: '적용' })
      .click();
    const profile = page.getByTestId('image-PROFILE').getByRole('img');
    await expect(profile).toHaveAttribute('src', /\/host\/11\/[0-9a-f-]{36}\.png$/);
    expect(puts).toEqual([
      { url: expect.stringMatching(/\/host\/11\/[0-9a-f-]{36}\.png\?/), contentType: 'image/png' },
    ]);
    await page.getByRole('button', { name: '저장' }).click();
    await expect(page.getByText('저장했어요')).toBeVisible();
    expect(
      mockApi
        .calls()
        .filter((c) => c.method !== 'GET')
        .map((c) => [c.method, c.path, c.status]),
    ).toEqual([
      ['POST', '/api/v2/hosts/11/images', 200],
      ['PATCH', '/api/v2/hosts/11', 200],
    ]);
    // 새로 열어도 저장된 이미지
    const src = await profile.getAttribute('src');
    await page.reload();
    await expect(page.getByTestId('image-PROFILE').getByRole('img')).toHaveAttribute('src', src!);
  });

  test('호스트 홈 → 설정에서 저장 → 뒤로 가기: 호스트 홈이 오류 없이 새 값으로 그려진다(#92-6)', async ({
    page,
  }) => {
    const puts = await routeS3(page);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    // 이미지 주소(가짜 S3·CDN) 로드 실패는 이 검사의 대상이 아니다
    page.on(
      'console',
      (m) =>
        m.type() === 'error' &&
        !m.text().startsWith('Failed to load resource') &&
        errors.push(m.text()),
    );
    await setMockSession(page, 'loggedIn');
    // 스테이징 흐름: 공연준비 홈(호스트 카드 링크가 /hosts/11을 프리페치) → 호스트 홈 → 설정
    await page.goto('/hosting?tab=hosts');
    await page.getByTestId('my-host').getByRole('link').first().click();
    await expect(page).toHaveURL('/hosts/11');
    await expect(page.getByRole('heading', { name: '고스락' })).toBeVisible();
    await page.getByRole('link', { name: '설정' }).click();
    await expect(page).toHaveURL('/hosting/hosts/11/settings');
    await page.getByLabel('소개글').fill('새 소개글');
    const chooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: '프로필 이미지 업로드' }).click();
    await (await chooser).setFiles(PNG);
    // 고르면 "이미지 위치 조정"(GUI 1458:4961) — [적용]하면 자른 이미지를 올린다
    await page
      .getByRole('dialog', { name: '이미지 위치 조정' })
      .getByRole('button', { name: '적용' })
      .click();
    await expect(page.getByTestId('image-PROFILE').getByRole('img')).toHaveAttribute(
      'src',
      /\/host\/11\//,
    );
    await expect.poll(() => puts.length).toBe(1);
    await page.getByRole('button', { name: '저장' }).click();
    await expect(page.getByText('저장했어요')).toBeVisible();
    await page.getByRole('link', { name: '뒤로 가기' }).click();
    await expect(page).toHaveURL('/hosts/11');
    // 설정 화면은 Activity로 숨겨져 DOM에 남는다 — 보이는 것만 본다
    await expect(page.getByText('새 소개글').filter({ visible: true })).toBeVisible();
    await expect(page.getByText('화면을 불러오지 못했어요')).toHaveCount(0);
    expect(errors.filter((m) => !m.includes('favicon'))).toEqual([]);
  });

  test('일반 멤버는 읽기 전용 — 저장 버튼이 없다', async ({ page }) => {
    actAsRole(11, 'GUEST');
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting/hosts/11/settings');
    await expect(page.getByTestId('read-only')).toBeVisible();
    await expect(page.getByRole('button', { name: '저장' })).toHaveCount(0);
  });
});

/**
 * 호스트 삭제(H-22 — Api 2.5.16, #348 B73 · Design Sync #293). GUI `741:31204` · 확인 창 `1549:15221` · `1551:104649`.
 * 기본 고스락(11)은 등록한 공연이 있어 막힌다(H-3 `deletable: false`) — 지울 수 있는 상태는 `hostSets.deletable`
 */
test.describe('호스트 설정 — 호스트 삭제', () => {
  const section = (page: Page) => page.getByTestId('host-delete');

  test('등록한 공연이 있으면 [호스트 삭제하기]를 막고 사유', async ({ page, mockApi }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting/hosts/11/settings');
    await expect(section(page).getByRole('button', { name: '호스트 삭제하기' })).toBeDisabled();
    await expect(section(page)).toContainText('등록한 공연이 있는 호스트는 삭제할 수 없어요.');
    expect(mockApi.calls().filter((c) => c.method === 'DELETE')).toEqual([]);
  });

  test('준비중 공연 2개 → 확인 창 n개 안내 → H-22 → 토스트 · 공연 준비 홈 호스트 탭(replace), 목록에서 빠진다', async ({
    page,
    mockApi,
  }) => {
    mockApi.use(...hostSets.deletable(11, 2));
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting?tab=hosts');
    await expect(page.getByTestId('my-role')).toHaveCount(1);
    await page.goto('/hosting/hosts/11/settings');
    await section(page).getByRole('button', { name: '호스트 삭제하기' }).click();
    const confirm = page.getByRole('alertdialog', { name: '호스트를 삭제할까요?' });
    await expect(confirm).toContainText(
      '준비중 공연 2개도 함께 삭제돼요. 삭제한 호스트는 되돌릴 수 없어요.',
    );
    await confirm.getByRole('button', { name: '삭제하기' }).click();
    await expect(page).toHaveURL('/hosting?tab=hosts');
    await expect(page.getByText('호스트를 삭제했습니다.')).toBeVisible();
    await expect(page.getByTestId('my-role')).toHaveCount(0);
    expect(
      mockApi
        .calls()
        .filter((c) => c.method === 'DELETE')
        .map((c) => [c.path, c.status]),
    ).toEqual([['/api/v2/hosts/11', 200]]);
    // 설정 화면은 history에 남지 않았다(replace) — 뒤로가면 그 앞 화면
    await page.goBack();
    await expect(page).not.toHaveURL('/hosting/hosts/11/settings');
  });

  test('확인 창 사이에 막히면(HOST_400_22) 창을 닫고 사유를 보인다', async ({ page, mockApi }) => {
    mockApi.use(...hostSets.deleteFails(11), ...hostSets.deletable(11, 0));
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting/hosts/11/settings');
    await section(page).getByRole('button', { name: '호스트 삭제하기' }).click();
    const confirm = page.getByRole('alertdialog', { name: '호스트를 삭제할까요?' });
    await expect(confirm).toContainText('삭제한 호스트는 되돌릴 수 없어요.');
    await confirm.getByRole('button', { name: '삭제하기' }).click();
    await expect(confirm).toHaveCount(0);
    await expect(section(page)).toContainText('등록한 공연이 있는 호스트는 삭제할 수 없어요.');
    await expect(page).toHaveURL('/hosting/hosts/11/settings');
  });

  test('매니저 · 일반 멤버에게는 영역이 없다(H-3 값 null · can(deleteHost))', async ({ page }) => {
    actAsRole(11, 'MANAGER');
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting/hosts/11/settings');
    await expect(page.getByLabel('호스트 이름')).toBeVisible();
    await expect(section(page)).toHaveCount(0);
  });
});

/** 멤버 행 이름 → 역할 라벨 */
const roles = (page: Page) => page.getByTestId('member-role');
const row = (page: Page, name: string) =>
  page.getByTestId('member-row').filter({ has: page.getByText(name, { exact: true }) });
/** 행의 ⋮ 메뉴를 연다 — 항목은 `menuitem` */
const openMenu = async (page: Page, name: string) => {
  await row(page, name)
    .getByRole('button', { name: `${name} 메뉴` })
    .click();
  return page.getByRole('menuitem');
};
/** [+ 멤버 초대하기] → 초대 모달의 역할 드롭다운을 열어 선택지를 본다 */
const openInviteRoles = async (page: Page) => {
  await page.getByRole('button', { name: '멤버 초대하기' }).click();
  const role = page.getByRole('dialog', { name: '멤버 초대하기' }).getByLabel('역할');
  return role;
};

test.describe('멤버 관리 — 3시점', () => {
  test('마스터: 역할 변경·삭제·양도와 초대(역할 매니저·일반)가 보이고 권한 가이드에 "호스트 삭제"가 없다', async ({
    page,
  }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting/hosts/11/members');
    await expect(roles(page)).toHaveText(['마스터', '매니저', '일반', '일반']);
    await expect(row(page, '두둥이').getByRole('button')).toHaveCount(0);
    await expect(await openMenu(page, '이드럼')).toHaveText([
      '권한 변경',
      '마스터 양도',
      '멤버 삭제',
    ]);
    await page.keyboard.press('Escape');
    const role = await openInviteRoles(page);
    await expect(role).toHaveText('일반');
    await expect(role).toBeEnabled();
    await role.click();
    await expect(page.getByRole('option')).toHaveText(['일반', '매니저']);
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: '멤버 권한에 대해서' }).click();
    const guide = page.getByRole('table', { name: '권한 가이드' });
    await expect(guide).toBeVisible();
    await expect(guide).not.toContainText('호스트 삭제');
  });

  test('매니저: 일반 멤버 삭제만, 초대 역할은 "일반" 고정', async ({ page }) => {
    actAsRole(11, 'MANAGER');
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting/hosts/11/members');
    await expect(roles(page)).toHaveText(['마스터', '매니저', '일반', '일반']);
    await expect(row(page, '김매니저').getByRole('button')).toHaveCount(0);
    await expect(row(page, '두둥이').getByRole('button')).toHaveCount(0);
    await expect(await openMenu(page, '이드럼')).toHaveText(['멤버 삭제']);
    await page.keyboard.press('Escape');
    const role = await openInviteRoles(page);
    await expect(role).toHaveText('일반');
    await expect(role).toBeDisabled();
  });

  test('일반: 목록만 — 버튼·초대 없음', async ({ page }) => {
    actAsRole(11, 'GUEST');
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting/hosts/11/members');
    await expect(roles(page)).toHaveCount(4);
    await expect(page.getByTestId('member-row').getByRole('button')).toHaveCount(0);
    await expect(page.getByRole('button', { name: '멤버 초대하기' })).toHaveCount(0);
  });
});

test.describe('멤버 관리 — 변경', () => {
  // 화면은 한 명씩(와이어 503:32779) — 여러 줄 매핑은 L 단위 테스트(member-rules · useHostMembers)
  test('초대: 이미 멤버면 그 줄에 사유 · [초대하기] 비활성 — 고쳐서 다시 내면 H-16 초대장 · 대기 목록에 생기고 멤버는 그대로(#348 B71)', async ({
    page,
    mockApi,
  }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting/hosts/11/members');
    await expect(page.getByTestId('invitation-row')).toHaveCount(3);
    await page.getByRole('button', { name: '멤버 초대하기' }).click();
    const dialog = page.getByRole('dialog', { name: '멤버 초대하기' });
    await expect(dialog).toContainText('상대방 승인 후 멤버로 추가돼요.');
    const email = dialog.getByLabel('초대할 이메일');
    await email.fill('drum@example.com');
    await dialog.getByRole('button', { name: '초대하기' }).click();
    await expect(dialog.getByRole('alert')).toHaveText('이미 이 호스트의 멤버예요.');
    await expect(dialog.getByLabel('초대할 이메일')).toHaveAttribute('aria-invalid', 'true');
    await expect(dialog.getByRole('button', { name: '초대하기' })).toBeDisabled();
    await email.fill('guitar@example.com');
    await expect(dialog.getByRole('alert')).toHaveCount(0);
    await dialog.getByRole('button', { name: '초대하기' }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByText('초대장을 보냈어요')).toBeVisible();
    // 수락 전이라 멤버가 아니다 — 대기 목록에 이메일 줄로 생긴다. 가입한 계정이어도 이름은 보이지 않는다(디자이너 답 2026-12-20)
    await expect(roles(page)).toHaveCount(4);
    await expect(page.getByTestId('invitation-row')).toHaveCount(4);
    const added = page.getByTestId('invitation-row').last();
    await expect(added).toContainText('guitar@example.com');
    await expect(added).toContainText(/일반 · \d{4}\.\d{2}\.\d{2} \d{2}:\d{2}까지/);
    await expect(added).not.toContainText(/박.타/);
    expect(
      mockApi
        .calls()
        .filter((c) => c.method === 'POST')
        .map((c) => [c.path, c.status]),
    ).toEqual([
      ['/api/v2/hosts/11/invitations', 400],
      ['/api/v2/hosts/11/invitations', 200],
    ]);
  });

  test('역할 변경: 일반 → 매니저, 응답 목록으로 바로 바뀐다(GH-6을 다시 읽지 않는다)', async ({
    page,
    mockApi,
  }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting/hosts/11/members');
    await (await openMenu(page, '이드럼')).filter({ hasText: '권한 변경' }).click();
    const popup = page.getByRole('alertdialog', { name: '멤버 권한 변경' });
    await expect(popup.getByLabel('지금 권한')).toHaveValue('일반');
    await expect(popup.getByLabel('바꿀 권한')).toHaveText('매니저');
    await popup.getByRole('button', { name: '변경하기' }).click();
    await expect(popup).toHaveCount(0);
    await expect(page.getByText('멤버의 권한을 변경하였습니다.')).toBeVisible();
    await expect(row(page, '이드럼').getByTestId('member-role')).toHaveText('매니저');
    await expect(roles(page)).toHaveText(['마스터', '매니저', '매니저', '일반']);
    expect(
      mockApi.calls().filter((c) => c.path === '/api/v2/hosts/11/members' && c.method === 'GET'),
    ).toHaveLength(1);
  });

  test('삭제: 행이 사라진다', async ({ page }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting/hosts/11/members');
    await (await openMenu(page, '이드럼')).filter({ hasText: '멤버 삭제' }).click();
    await page
      .getByRole('alertdialog', { name: '이드럼님을 멤버에서 삭제할까요?' })
      .getByRole('button', { name: '삭제하기' })
      .click();
    await expect(roles(page)).toHaveText(['마스터', '매니저', '일반']);
    await expect(row(page, '이드럼')).toHaveCount(0);
  });

  test('마스터 양도: 내가 매니저가 되고 버튼이 매니저 기준으로 바뀐다 — myRole 쿼리를 다시 읽는다', async ({
    page,
    mockApi,
  }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting/hosts/11/members');
    await (await openMenu(page, '김매니저')).filter({ hasText: '마스터 양도' }).click();
    const popup = page.getByRole('alertdialog', { name: '마스터 권한을 양도하시겠어요?' });
    // GUI `1422:1395` — 받는 멤버 줄 없이 안내만(받는 사람은 ⋮를 연 행)
    await expect(popup).toContainText('현재 마스터는 매니저 권한으로 변경돼요.');
    await popup.getByRole('button', { name: '양도하기' }).click();
    await expect(page.getByText('마스터 권한을 양도하였습니다.')).toBeVisible();
    await expect(row(page, '김매니저').getByTestId('member-role')).toHaveText('마스터');
    await expect(row(page, '두둥이').getByTestId('member-role')).toHaveText('매니저');
    await expect(row(page, '김매니저').getByRole('button')).toHaveCount(0);
    await expect(await openMenu(page, '이드럼')).toHaveText(['멤버 삭제']);
    await page.keyboard.press('Escape');
    await expect(await openInviteRoles(page)).toBeDisabled();
    await page.keyboard.press('Escape');
    // GH-3 viewer를 다시 읽었다(처음 + 양도 뒤)
    expect(
      mockApi.calls().filter((c) => c.method === 'GET' && c.path === '/api/v2/hosts/11'),
    ).toHaveLength(2);
    // 공연준비 홈 호스트 카드도 매니저
    await page.goto('/hosting?tab=hosts');
    await expect(page.getByTestId('my-role')).toHaveText('매니저');
  });
});

/**
 * 초대 대기(H-16~H-18 — 모든 초대 승인 방식, #348 B71 · Api 2.5.16). GUI `1452:56710` · `1452:57010` · `1476:7882` · 오류 `1476:7242` ·
 * 다시 초대 안내 `1476:7459`
 */
test.describe('멤버 관리 — 초대 대기', () => {
  test('미가입 이메일도 같은 H-16 — 대기 목록에 이메일 줄(이름 없음)로 생긴다, 링크 화면은 없다', async ({
    page,
    mockApi,
  }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting/hosts/11/members');
    await expect(page.getByTestId('invitation-row')).toHaveCount(3);
    await page.getByRole('button', { name: '멤버 초대하기' }).click();
    const dialog = page.getByRole('dialog', { name: '멤버 초대하기' });
    await dialog.getByLabel('초대할 이메일').fill('nobody@example.com');
    await dialog.getByRole('button', { name: '초대하기' }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByText('초대장을 보냈어요')).toBeVisible();
    await expect(page.getByRole('dialog', { name: '초대 링크를 만들었어요' })).toHaveCount(0);
    const last = page.getByTestId('invitation-row').last();
    await expect(last).toContainText('nobody@example.com');
    await expect(last).toContainText(/일반 · \d{4}\.\d{2}\.\d{2} \d{2}:\d{2}까지/);
    expect(
      mockApi
        .calls()
        .filter((c) => c.method === 'POST')
        .map((c) => [c.path, c.status]),
    ).toEqual([['/api/v2/hosts/11/invitations', 200]]);
  });

  test('가입한 계정이 있는 초대도 이메일 + 역할 · 만료만 — 가린 이름 · 아바타 없음, [취소]는 이메일로 부른다', async ({
    page,
  }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting/hosts/11/members');
    // 디자이너 답 2026-12-20(Figma 2045065082) — 미가입 이메일 줄과 같은 모양
    const named = page.getByTestId('invitation-row').filter({ hasText: 'dudoong@example.com' });
    await expect(named).toContainText(/매니저 · \d{4}\.\d{2}\.\d{2} \d{2}:\d{2}까지/);
    await expect(named).not.toContainText('두*이');
    await expect(named.getByRole('img')).toHaveCount(0);
    await expect(
      named.getByRole('button', { name: 'dudoong@example.com 초대 취소' }),
    ).toBeVisible();
  });

  test('발급 한도(HOST_400_21)면 칸 아래 사유, 시트는 열린 채(GUI 1476:7242)', async ({ page }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting/hosts/11/members');
    await page.getByRole('button', { name: '멤버 초대하기' }).click();
    const dialog = page.getByRole('dialog', { name: '멤버 초대하기' });
    await dialog.getByLabel('초대할 이메일').fill('limit@example.com');
    await dialog.getByRole('button', { name: '초대하기' }).click();
    await expect(dialog.getByRole('alert')).toHaveText(
      '오늘은 더 초대할 수 없어요 (최대 하루 20건). 나중에 다시 시도해 주세요.',
    );
    await expect(dialog.getByRole('button', { name: '초대하기' })).toBeDisabled();
    await expect(page.getByTestId('invitation-row')).toHaveCount(3);
  });

  test('이미 대기 초대가 있는 이메일을 적으면 옛 링크 무효 안내(GUI 1476:7459) — 없는 이메일은 안내 없음', async ({
    page,
  }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting/hosts/11/members');
    await expect(page.getByTestId('invitation-row')).toHaveCount(3);
    await page.getByRole('button', { name: '멤버 초대하기' }).click();
    const dialog = page.getByRole('dialog', { name: '멤버 초대하기' });
    const email = dialog.getByLabel('초대할 이메일');
    await email.fill('Pending-Guest@example.com');
    await expect(dialog.getByTestId('invite-reinvite-notice')).toHaveText(
      '이미 보낸 초대가 있어요. 다시 초대하면 이전 링크는 쓸 수 없게 돼요.',
    );
    await email.fill('nobody@example.com');
    await expect(dialog.getByTestId('invite-reinvite-notice')).toHaveCount(0);
  });

  test('초대 대기 [취소] → 확인 → H-18, 줄이 사라진다', async ({ page, mockApi }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting/hosts/11/members');
    await page.getByRole('button', { name: 'pending-guest@example.com 초대 취소' }).click();
    await page.getByRole('button', { name: '초대 취소', exact: true }).click();
    await expect(page.getByText('초대를 취소했어요')).toBeVisible();
    await expect(page.getByTestId('invitation-row')).toHaveCount(2);
    expect(
      mockApi
        .calls()
        .filter((c) => c.method === 'DELETE')
        .map((c) => [c.path, c.status]),
    ).toEqual([['/api/v2/hosts/11/invitations/405', 200]]);
  });

  test('매니저는 매니저 초대를 취소할 수 없다(버튼 없음), 일반 멤버는 목록을 읽지 않는다', async ({
    page,
    mockApi,
  }) => {
    actAsRole(11, 'MANAGER');
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting/hosts/11/members');
    const rows = page.getByTestId('invitation-row');
    await expect(rows).toHaveCount(3);
    await expect(rows.filter({ hasText: 'pending-guest@' }).getByRole('button')).toHaveCount(1);
    await expect(rows.filter({ hasText: 'pending-manager@' }).getByRole('button')).toHaveCount(0);

    actAsRole(11, 'GUEST');
    await page.reload();
    await expect(roles(page)).toHaveCount(4);
    await expect(page.getByTestId('pending-invitations')).toHaveCount(0);
    expect(
      mockApi.calls().filter((c) => c.path === '/api/v2/hosts/11/invitations' && c.status === 403),
    ).toEqual([]);
  });

  test('서버에 초대 API가 없으면(운영 2.5.3 — 404) 목록을 숨기고 멤버 화면은 그대로', async ({
    page,
    mockApi,
  }) => {
    mockApi.use(
      http.get('*/api/v2/hosts/:hostId/invitations', ({ request }) =>
        fail(request, 404, 'GLOBAL_404_1', 'No static resource'),
      ),
    );
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting/hosts/11/members');
    await expect(roles(page)).toHaveCount(4);
    await expect(page.getByTestId('pending-invitations')).toHaveCount(0);
    await expect(page.getByRole('region', { name: '초대 대기' })).toHaveCount(0);
  });

  test('초대 대기 목록이 5xx(스테이징 DDL 전)면 그 자리만 다시 시도', async ({ page, mockApi }) => {
    mockApi.use(
      http.get('*/api/v2/hosts/:hostId/invitations', ({ request }) =>
        mockErrors.serverError(request),
      ),
    );
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting/hosts/11/members');
    await expect(roles(page)).toHaveCount(4);
    await expect(page.getByText('초대 대기 목록을 불러오지 못했어요')).toBeVisible();
  });
});
