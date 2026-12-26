import { CHECK_IN_TOKEN, resetTicketStore } from '@/api/__mocks__/fixtures/my-ticket';

import { setMockSession } from './support/auth';
import { expect, test } from './support/fixtures';

/**
 * P8c-L 라우트 로직 — 셀프 체크인 `/check-in?token=…`(보호). 화면 모양은 보지 않는다(V).
 */
test.beforeEach(() => resetTicketStore());

const selfCalls = (calls: { method: string; path: string }[]) =>
  calls.filter((c) => c.method === 'POST' && c.path === '/api/v2/check-ins/self');

test.describe('셀프 체크인', () => {
  // 보안 전수 검토 L7 — 토큰은 주소 · 로그인 redirect · Referer에 남지 않는다
  test('비로그인 → 로그인 → 토큰 없는 주소로 돌아와 PQ-5', async ({ page, mockApi }) => {
    const token = CHECK_IN_TOKEN.single;
    const leaks: string[] = [];
    page.on('request', (req) => {
      const { pathname, search } = new URL(req.url());
      // 서버 HTML <head>의 정적 파일은 `no-referrer` 메타보다 먼저 나갈 수 있다(security.spec "호스트 초대 링크"와 같다)
      const isStatic = pathname.startsWith('/_next/static/');
      if (!isStatic && (req.headers()['referer'] ?? '').includes(token)) leaks.push(req.url());
      if (pathname !== '/check-in' && search.includes(token)) leaks.push(req.url());
    });
    page.on('framenavigated', (frame) => {
      if (frame.url().includes('/login') && frame.url().includes(token)) leaks.push(frame.url());
    });
    await setMockSession(page, 'anonymous');
    await page.goto(`/check-in?token=${token}`);
    await expect(page).toHaveURL('/login?redirect=%2Fcheck-in');
    expect(selfCalls(mockApi.calls())).toEqual([]);

    await page.getByRole('button', { name: '카카오 로그인' }).click();
    await page.getByRole('link', { name: '기존 사용자로 로그인', exact: true }).click();
    await expect(page).toHaveURL('/check-in');
    // 확인 단계(이슈 #106 §6) — [입장하기] 전에는 요청이 없다
    await expect(page.getByRole('region', { name: '입장 확인' })).toBeVisible();
    expect(selfCalls(mockApi.calls())).toEqual([]);
    await page.getByRole('button', { name: '입장하기' }).click();
    await expect(page.getByRole('region', { name: '체크인 결과' })).toHaveAttribute(
      'data-result',
      'ENTERED',
    );
    expect(selfCalls(mockApi.calls())).toHaveLength(1);
    expect(leaks).toEqual([]);
    expect(await page.evaluate(() => JSON.stringify({ ...sessionStorage }))).not.toContain(token);
  });

  test('로그인한 채 열면 바로 토큰을 주소에서 지우고, 새로고침하면 QR을 다시 찍게 한다', async ({
    page,
    mockApi,
  }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto(`/check-in?token=${CHECK_IN_TOKEN.single}`);
    await expect(page.getByRole('region', { name: '입장 확인' })).toBeVisible();
    await expect(page).toHaveURL('/check-in');
    await expect(page.locator('meta[name="referrer"]')).toHaveAttribute('content', 'no-referrer');
    await page.reload();
    await expect(page.getByRole('region', { name: '체크인 실패' })).toHaveAttribute(
      'data-error',
      'INVALID_QR',
    );
    expect(selfCalls(mockApi.calls())).toEqual([]);
  });

  // B105 · Q326 — 미리보기(PQ-5b)는 읽기만, 입장 요청은 [입장하기]를 눌러야
  test('입장 전에 공연과 내 티켓이 보이고, 미리보기가 실패해도 입장할 수 있다', async ({
    page,
    mockApi,
  }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto(`/check-in?token=${CHECK_IN_TOKEN.single}`);
    const confirm = page.getByRole('region', { name: '입장 확인' });
    await expect(confirm.getByTestId('check-in-poster')).toBeVisible();
    await expect(confirm.getByTestId('check-in-ticket')).toContainText('티켓 번호');
    expect(selfCalls(mockApi.calls())).toEqual([]);

    await page.route('**/api/v2/check-ins/self/preview', (route) => route.abort());
    await page.goto(`/check-in?token=${CHECK_IN_TOKEN.single}`);
    await expect(confirm).toBeVisible();
    await expect(confirm.getByTestId('check-in-poster')).toHaveCount(0);
    await confirm.getByRole('button', { name: '입장하기' }).click();
    await expect(page.getByRole('region', { name: '체크인 결과' })).toHaveAttribute(
      'data-result',
      'ENTERED',
    );
  });

  test('여러 장을 골라 확인 창 없이 한 번에 입장(#608)', async ({ page, mockApi }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto(`/check-in?token=${CHECK_IN_TOKEN.multi}`);
    const picker = page.getByRole('region', { name: '티켓 고르기' });
    await expect(picker.getByRole('checkbox')).toHaveCount(2);
    await picker.getByRole('checkbox').first().click();
    await picker.getByRole('checkbox').last().click();
    // 고르기 전에는 미리보기만
    expect(selfCalls(mockApi.calls())).toEqual([]);
    await picker.getByRole('button', { name: '2장 입장하기' }).click();
    await expect(page.getByRole('region', { name: '체크인 결과' })).toHaveAttribute(
      'data-result',
      'ALL_ENTERED',
    );
    // 티켓마다 1
    expect(selfCalls(mockApi.calls())).toHaveLength(2);
  });

  // 미리보기가 먼저 거른다 — 입장 요청은 나가지 않는다
  for (const [query, kind, previews] of [
    ['?token=invalid-token', 'INVALID_QR', 1],
    ['', 'INVALID_QR', 0],
    [`?token=${CHECK_IN_TOKEN.ended}`, 'EVENT_NOT_OPEN', 1],
  ] as const) {
    test(`/check-in${query} → ${kind}`, async ({ page, mockApi }) => {
      await setMockSession(page, 'loggedIn');
      await page.goto(`/check-in${query}`);
      await expect(page.getByRole('region', { name: '체크인 실패' })).toHaveAttribute(
        'data-error',
        kind,
      );
      expect(selfCalls(mockApi.calls())).toEqual([]);
      const read = mockApi.calls().filter((c) => c.path === '/api/v2/check-ins/self/preview');
      expect(read).toHaveLength(previews);
    });
  }
});
