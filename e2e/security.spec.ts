import http from 'node:http';

import { MOCK_INVITE_TOKEN } from '@/api/__mocks__/host-store';
import { ZXING_WASM_PATH } from '@/features/hosting/qr/ui/zxing-wasm';

import { setMockSession } from './support/auth';
import { APP_ORIGIN } from './support/env';
import { expect, test } from './support/fixtures';

/**
 * P14 보안 — CSP(Report-Only) 헤더 · 위반 수집 장치 자체 · 보고 받기 · zxing wasm 자체 호스팅.
 * "위반 0"은 이 파일이 아니라 모든 e2e·QA의 자동 fixture(`cspViolations`)가 본다 — 여기서는 그 장치가 위반을 실제로
 * 잡는지(양성 대조)를 먼저 확인한다.
 */
test.describe('CSP', () => {
  test('모든 화면에 Report-Only 정책 — 외부 스크립트는 카카오 · 다음만, jsdelivr 없음', async ({
    page,
  }) => {
    for (const path of ['/', '/hosting', '/login', '/host-invitations']) {
      const res = await page.goto(path);
      const headers = res!.headers();
      expect(headers['content-security-policy']).toBeUndefined();
      const policy = headers['content-security-policy-report-only'];
      expect(policy, path).toContain("default-src 'self'");
      expect(policy).toContain("object-src 'none'");
      expect(policy).toContain('report-uri /csp-report');
      expect(policy).not.toContain('jsdelivr');
      expect(policy).not.toContain("'unsafe-eval'");
    }
  });

  test('허용 목록 밖 스크립트를 넣으면 위반이 잡힌다(수집 장치 양성 대조)', async ({
    page,
    cspViolations,
  }) => {
    await page.route('https://blocked.example/**', (route) =>
      route.fulfill({ contentType: 'text/javascript', body: '' }),
    );
    await page.goto('/');
    await page.evaluate(() => {
      const s = document.createElement('script');
      s.src = 'https://blocked.example/x.js';
      document.head.append(s);
    });
    await expect
      .poll(() => cspViolations.filter((v) => v.includes('https://blocked.example')).length)
      .toBeGreaterThan(0);
    expect(cspViolations[0]).toMatch(/^script-src(-elem)? https:\/\/blocked\.example/);
    // 이 테스트의 의도한 위반 — fixture가 실패시키지 않게 비운다
    cspViolations.length = 0;
  });

  test('/csp-report는 보고를 받고 204', async ({ request }) => {
    const res = await request.post('/csp-report', {
      headers: { 'content-type': 'application/csp-report' },
      data: JSON.stringify({
        'csp-report': {
          'document-uri': 'http://127.0.0.1/gifts/token',
          'effective-directive': 'img-src',
          'blocked-uri': 'https://x.example/a.png',
        },
      }),
    });
    expect(res.status()).toBe(204);
    const junk = await request.post('/csp-report', { data: 'not json' });
    expect(junk.status()).toBe(204);
  });

  test('/csp-report는 16KB를 넘으면 413 — content-length 없는 chunked 본문도 끝까지 받지 않는다', async ({
    request,
  }) => {
    const big = await request.post('/csp-report', { data: 'a'.repeat(16 * 1024 + 1) });
    expect(big.status()).toBe(413);

    // 끝나지 않는 chunked 본문을 Next 서버에 바로 보낸다 — 본문을 다 기다리면 응답이 오지 않는다
    const status = await new Promise<number | undefined>((resolve, reject) => {
      const req = http.request(`${APP_ORIGIN}/csp-report`, { method: 'POST' }, (res) => {
        resolve(res.statusCode);
        req.destroy();
      });
      req.on('error', reject);
      req.write('a'.repeat(32 * 1024));
    });
    expect(status).toBe(413);
  });
});

test('콘솔에 토큰 · 계좌번호가 나오면 잡힌다(수집 장치 양성 대조)', async ({
  page,
  consolePii,
}) => {
  await page.goto('/');
  await page.evaluate(() => console.warn('leak mock-gift-available 110-123-456789'));
  await expect.poll(() => consolePii.length).toBeGreaterThan(1);
  expect(consolePii).toEqual(
    expect.arrayContaining(['선물 토큰(console.warning)', '계좌번호(console.warning)']),
  );
  // 이 테스트의 의도한 출력 — fixture가 실패시키지 않게 비운다
  consolePii.length = 0;
});

test('zxing wasm은 우리 출처에서 받는다', async ({ request }) => {
  const res = await request.get(ZXING_WASM_PATH);
  expect(res.status()).toBe(200);
  expect(res.headers()['content-type']).toContain('application/wasm');
  const body = await res.body();
  // wasm 매직 넘버 `\0asm`
  expect([...body.subarray(0, 4)]).toEqual([0x00, 0x61, 0x73, 0x6d]);
});

/**
 * 호스트 초대 링크 토큰(B33② · 백엔드 #933) — 1회용이지만 링크를 가진 사람이면 누구나 수락할 수 있다. 주소창 · 로그인 `redirect` ·
 * Referer · 콘솔에 남지 않아야 한다(콘솔은 자동 fixture `consolePii`의 "호스트 초대 토큰"이 본다)
 */
test('호스트 초대 링크 — 토큰이 주소 · 로그인 redirect · Referer에 남지 않는다', async ({
  page,
}) => {
  const token = MOCK_INVITE_TOKEN.valid;
  const leaks: string[] = [];
  page.on('request', (req) => {
    const referer = req.headers()['referer'] ?? '';
    // 서버 HTML <head>의 같은 출처 정적 파일은 주소를 지우기 전에 나간다(B43 — nginx 로그). 그 밖(API · 다른 출처)은 없어야 한다
    const sameOriginStatic = new URL(req.url()).pathname.startsWith('/_next/static/');
    if (referer.includes(token) && !sameOriginStatic) leaks.push(`referer ${req.url()}`);
  });
  page.on('framenavigated', (frame) => {
    if (
      frame === page.mainFrame() &&
      frame.url().includes('/login') &&
      frame.url().includes(token)
    ) {
      leaks.push(`login ${frame.url()}`);
    }
  });
  await setMockSession(page, 'anonymous');
  await page.goto(`/host-invitations/${token}`);
  await expect(page).toHaveURL(/\/login\?redirect=/);
  await setMockSession(page, 'loggedIn');
  await page.goto(`/host-invitations/${token}`);
  await expect(page).toHaveURL(/\/host-invitations$/);
  await expect(page.getByRole('button', { name: '수락하기' })).toBeVisible();
  expect(leaks).toEqual([]);
});
