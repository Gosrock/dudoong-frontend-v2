#!/usr/bin/env node
// pnpm staging:login — 스테이징 어드민 세션을 한 번 만든다(사람이 로그인).
//
// 스테이징 어드민(/internal-admin)에는 따로 로그인 폼이 없다. 메인 사이트(카카오)에서 **관리자 계정**으로 로그인하면
// 같은 `accessToken` 쿠키로 어드민이 열린다(어드민 화면 "메인 사이트에서 로그인 후 다시 방문해주세요").
// 이 스크립트는 창을 열어 어드민 로그인 화면을 띄우고, 사용자가 로그인해 `accessToken` 쿠키가 생기면
// 쿠키만 `.auth/staging-admin.json`에 저장한다(localStorage는 버린다). 비밀번호는 다루지 않는다.
//
// 저장한 세션은 어드민 화면 · `/internal-api`에만 쓴다. **메인 사이트를 이 세션으로 열지 않는다** — 프론트가 재발급하면
// 리프레시 토큰이 회전해 저장본이 낡는다(api-contract §9). 액세스 토큰 수명(스테이징 6일) 동안 쓰고, 끝나면 다시 한다.
// 회원 세션은 저장하지 않는다 — 실행마다 asMember(n)로 새로 만든다(staging/as-member.ts).
//
//   pnpm staging:login            # 창 열기 → 로그인 기다림(최대 15분) → 저장 → 어드민 확인
//   pnpm staging:login --check    # 저장된 세션이 아직 살아 있는지만 확인
//   pnpm staging:login --from-cdp http://127.0.0.1:9222   # 이미 로그인한 브라우저(CDP)의 쿠키를 저장
import fs from 'node:fs';
import path from 'node:path';

import { chromium } from '@playwright/test';

import { redactSecrets } from './guard.ts';

// 실패를 그대로 던지면 Node가 Playwright 호출 기록(쿠키 헤더 포함)을 찍는다 — 가려서 첫 몇 줄만 남긴다
const quit = (e) => {
  const text = e instanceof Error ? `${e.name}: ${e.message}` : String(e);
  console.error(redactSecrets(text).split('\n').slice(0, 3).join('\n'));
  process.exit(1);
};
process.on('uncaughtException', quit);
process.on('unhandledRejection', quit);

const ORIGIN = 'https://staging.dudoong.com';
const LOGIN_URL = `${ORIGIN}/internal-admin/login`;
const USERS_URL = `${ORIGIN}/internal-admin/users`;
const ME_API = `${ORIGIN}/internal-api/v1/auth/me`;
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const STATE = path.join(root, '.auth', 'staging-admin.json');

const args = process.argv.slice(2);

/** 저장된 세션으로 어드민 API · 사용자 목록이 열리는지 본다. 값(쿠키)은 출력하지 않는다 */
async function check() {
  if (!fs.existsSync(STATE)) return { ok: false, why: '세션 파일 없음' };
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({ storageState: STATE });
    const me = await context.request.get(ME_API, { headers: { Origin: ORIGIN } });
    if (me.status() === 401) return { ok: false, why: '어드민 API 401(만료)' };
    if (me.status() === 403)
      return { ok: false, why: '어드민 API 403 — 관리자 계정이 아니거나 IP 허용 목록에 막힘' };
    if (!me.ok()) return { ok: false, why: `어드민 API HTTP ${me.status()}` };
    const page = await context.newPage();
    await page.goto(USERS_URL, { waitUntil: 'domcontentloaded' });
    await page.waitForLoadState('networkidle').catch(() => {});
    if (new URL(page.url()).pathname.startsWith('/internal-admin/login'))
      return { ok: false, why: '로그인 화면으로 돌아감' };
    const rows = await page.locator('table tbody tr, a[href*="/users/"]').count();
    return { ok: true, why: `사용자 목록 ${rows}줄` };
  } finally {
    await browser.close();
  }
}

function report(r) {
  console.log(
    r.ok
      ? `staging:login 성공 — 어드민 사용자 목록이 열린다(${r.why})`
      : `staging:login 실패 — ${r.why}. \`pnpm staging:login\`을 다시 해 주세요`,
  );
  process.exit(r.ok ? 0 : 1);
}

function save(cookies) {
  fs.mkdirSync(path.dirname(STATE), { recursive: true });
  const mine = cookies.filter((c) => c.domain.replace(/^\./, '').endsWith('dudoong.com'));
  fs.writeFileSync(STATE, JSON.stringify({ cookies: mine, origins: [] }, null, 2), { mode: 0o600 });
}

if (args.includes('--check')) report(await check());

const cdpIndex = args.indexOf('--from-cdp');
if (cdpIndex >= 0) {
  const endpoint = args[cdpIndex + 1];
  if (!endpoint) throw new Error('--from-cdp <CDP 주소>');
  const browser = await chromium.connectOverCDP(endpoint);
  const cookies = (await Promise.all(browser.contexts().map((c) => c.cookies(ORIGIN)))).flat();
  if (!cookies.some((c) => c.name === 'accessToken')) {
    console.log('staging:login 실패 — 그 브라우저에 스테이징 accessToken 쿠키가 없다(먼저 로그인)');
    process.exit(1);
  }
  save(cookies);
  // 연결만 끊는다(사용자 브라우저를 닫지 않는다)
  report(await check());
}

console.log('로그인 필요 — `pnpm staging:login` 창에서 어드민 로그인해 주세요');
console.log(
  '  창에서: 메인 사이트로 이동 → 관리자 계정으로 카카오 로그인 → 끝나면 자동 저장(창이 닫힌다)',
);
const browser = await chromium.launch({ headless: false });
const context = await browser.newContext({ viewport: { width: 1280, height: 860 } });
const page = await context.newPage();
page.on('framenavigated', (f) => {
  if (f === page.mainFrame()) console.log(`  창: ${new URL(f.url()).pathname}`);
});
await page.goto(LOGIN_URL);

const deadline = Date.now() + 15 * 60_000;
let saved = false;
while (Date.now() < deadline && browser.isConnected()) {
  const cookies = await context.cookies(ORIGIN).catch(() => []);
  // 카카오 콜백이 끝나 메인 사이트 · 어드민 어디든 도착했고 accessToken이 있으면 저장
  const path = page.isClosed() ? '' : new URL(page.url()).pathname;
  if (cookies.some((c) => c.name === 'accessToken') && !path.startsWith('/kakao')) {
    await new Promise((r) => setTimeout(r, 1500));
    save(await context.cookies(ORIGIN));
    saved = true;
    break;
  }
  await new Promise((r) => setTimeout(r, 1000));
}
await browser.close().catch(() => {});
if (!saved) {
  console.log('staging:login 실패 — 15분 안에 로그인하지 않았거나 창이 닫혔다');
  process.exit(1);
}
report(await check());
