import { readSessionFlag, setMockSession } from './support/auth';
import { MOCK_ORIGIN } from './support/env';
import { expect, test } from './support/fixtures';

/**
 * 로그아웃 뒤 뒤로가기 — **실제 bfcache 복원**(plan P4b-L, tech-decisions §4 인증 표 "뒤로가기 캐시").
 *
 * Playwright는 Chromium을 `--disable-back-forward-cache`로 띄워 기본 e2e에서는 bfcache가 일어나지 않는다(auth.spec.ts).
 * 이 파일만 새 headless(`channel: 'chromium'`, 전체 Chrome)에서 그 인자를 빼 bfcache를 켠다. 브라우저 옵션이 달라
 * 별도 워커에서 돌고, 가짜 백엔드도 그 워커에서 다시 뜬다.
 */
test.use({
  channel: 'chromium',
  launchOptions: { ignoreDefaultArgs: ['--disable-back-forward-cache'] },
});

const USER = '두둥이';

test('로그아웃 뒤 뒤로가기로 bfcache에서 복원돼도 pageshow가 새로고침해 이전 사용자 화면이 남지 않는다', async ({
  page,
}) => {
  // 복원(persisted)을 기록한다 — pageshow 핸들러가 새로고침해도 남게 sessionStorage에
  await page.addInitScript(() => {
    addEventListener('pageshow', (e) => {
      if (e.persisted) sessionStorage.setItem('e2e:bfcache-restored', location.pathname);
    });
  });
  // 마이페이지의 [로그아웃]은 PC에만 있다(모바일은 햄버거 메뉴 — #912). 보는 것은 폭과 상관없는 복원이다
  await page.setViewportSize({ width: 1440, height: 900 });
  await setMockSession(page, 'loggedIn');
  await page.goto('/mypage');
  await expect(page.getByTestId('profile-name')).toHaveText(USER);

  await page.getByRole('main').getByRole('button', { name: '로그아웃' }).click();
  await expect(page).toHaveURL(`${MOCK_ORIGIN}/`);
  expect(await readSessionFlag(page)).toBeNull();

  // bfcache 복원은 load를 다시 내지 않는다 — commit까지만 기다린다
  await page.goBack({ waitUntil: 'commit' });
  await expect(page).toHaveURL(/\/login\?redirect=%2Fmypage$/);
  // 보호 화면 본문. 상단 바에 이름이 남는 것(보안 전수 검토 L5)은 여기서 보지 않는다
  await expect(page.getByTestId('profile-name')).toHaveCount(0);
  // 실제로 bfcache에서 복원됐었다(그래서 pageshow 핸들러가 새로고침했다)
  expect(await page.evaluate(() => sessionStorage.getItem('e2e:bfcache-restored'))).toBe('/mypage');
});

/** 복원된 문서가 실제로 새로고침됐는지 — 새 문서에는 이 표시가 없다 */
const DOC_MARK = '__ddSameDocument';

test('/events에서 로그아웃 → 뒤로가기: 복원된 문서를 새로 읽어 앞사람의 메뉴가 남지 않는다(1-1/8-11 · 보안 L5)', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await setMockSession(page, 'loggedIn');
  await page.goto('/events');
  const account = page.getByRole('button', { name: /내 메뉴/ });
  await expect(account).toBeVisible();
  await page.evaluate((k) => Object.assign(window, { [k]: true }), DOC_MARK);
  await account.click();
  await page.getByRole('menuitem', { name: '로그아웃' }).click();
  await expect(page).toHaveURL(`${MOCK_ORIGIN}/`);

  await page.goBack({ waitUntil: 'commit' });
  await expect(page).toHaveURL(/\/events$/);
  await expect(account).toHaveCount(0);
  await expect
    .poll(() => page.evaluate((k) => k in window, DOC_MARK), { message: '새로 읽은 문서' })
    .toBe(false);
});

test('세션 만료 안내 → 뒤로가기: "확인 중"에 멈추지 않고 로그인으로 보낸다(1-1)', async ({
  page,
}) => {
  await setMockSession(page, 'expiredRefreshFails');
  await page.goto('/mypage');
  await expect(page).toHaveURL(/\/login\/expired\?redirect=/);
  await page.goBack({ waitUntil: 'commit' });
  await expect(page).toHaveURL(/\/login\?redirect=%2Fmypage$/);
  await expect(page.getByRole('button', { name: '카카오 로그인' })).toBeVisible();
});
