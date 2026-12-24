import { CHECK_IN_TOKEN } from '@/api/__mocks__/fixtures/my-ticket';
import { MOCK_INVITE_TOKEN } from '@/api/__mocks__/host-store';

import { setMockSession } from './support/auth';
import { MOCK_ORIGIN } from './support/env';
import { expect, test } from './support/fixtures';

/**
 * 백엔드는 카카오 `redirect_uri`를 요청의 Referer로 고른다(api-contract §9). 토큰 링크 화면의 `referrer: no-referrer` 메타는
 * 화면을 옮겨도 문서에 남으므로, 거기서 로그인으로 가면 링크 요청에 Referer가 빠졌다(2026-12-24).
 */
for (const [name, path] of [
  ['셀프 체크인', `/check-in?token=${CHECK_IN_TOKEN.single}`],
  ['호스트 초대', `/host-invitations/${MOCK_INVITE_TOKEN.valid}`],
] as const) {
  test(`${name} → 로그인 — 카카오 링크 요청에 Referer가 있고 토큰은 없다`, async ({ page }) => {
    await setMockSession(page, 'anonymous');
    await page.goto(path);
    await expect(page).toHaveURL(/\/login\?redirect=/);
    const link = page.waitForRequest('**/api/v1/auth/oauth/kakao/link');
    await page.getByRole('button', { name: '카카오 로그인' }).click();
    const referer = (await (await link).allHeaders())['referer'] ?? '';
    expect(referer).toMatch(new RegExp(`^${MOCK_ORIGIN}/login`));
    expect(referer).not.toContain('mock-');
  });
}
