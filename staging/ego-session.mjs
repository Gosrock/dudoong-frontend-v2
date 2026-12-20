#!/usr/bin/env node
// pnpm staging:ego <역할|번호> [경로]   — ego-browser에 테스트 회원 세션을 넣고 그 화면을 연다
// pnpm staging:ego --logout            — ego-browser의 스테이징 회원 세션을 지운다(서버 로그아웃 + 쿠키 삭제)
//
// 어떻게: 헤드리스 Chromium이 어드민 세션(.auth/staging-admin.json)으로 "이 회원으로 로그인"을 눌러 회원 쿠키를 받고,
// ego-browser가 CDP `Network.setCookie`로 같은 쿠키를 staging.dudoong.com에 넣는다(ego는 쿠키 읽기를 막고 쓰기만 허용).
// 쿠키 값은 화면 · 로그에 찍지 않는다 — 0600 임시 파일로만 넘기고 ego 스크립트가 읽자마자 지운다.
// ⚠ ego 프로필의 스테이징 로그인(같은 이름의 쿠키)은 덮어써진다. 끝나면 --logout.
// 스킬: .claude/skills/staging-scenario/SKILL.md "ego-browser"
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { chromium } from '@playwright/test';

import { assertTestMember, DEFAULT_MEMBERS, redactSecrets, STAGING_ORIGIN } from './guard.ts';

// 실패를 그대로 던지면 Node가 Playwright 호출 기록(쿠키 헤더 포함)을 찍는다 — 가려서 첫 몇 줄만 남긴다
const quit = (e) => {
  const text = e instanceof Error ? `${e.name}: ${e.message}` : String(e);
  console.error(redactSecrets(text).split('\n').slice(0, 3).join('\n'));
  process.exit(1);
};
process.on('uncaughtException', quit);
process.on('unhandledRejection', quit);

const root = path.dirname(new URL(import.meta.url).pathname);
const ADMIN_STATE = path.resolve(root, '..', '.auth', 'staging-admin.json');

const args = process.argv.slice(2);

function ego(script) {
  const r = spawnSync('ego-browser', ['nodejs'], { input: script, encoding: 'utf8' });
  const out = `${r.stdout ?? ''}${r.stderr ?? ''}`
    .split('\n')
    .filter((l) => !l.includes('[ego-browser:notice]'))
    .join('\n')
    .trim();
  if (r.status !== 0) throw new Error(`ego-browser 실패: ${out}`);
  return out;
}

if (args[0] === '--logout') {
  console.log(
    ego(`
const task = await taskSpace("staging 회원 세션");
const page = task.page("p1");
if (!(await page.url()).startsWith(${JSON.stringify(STAGING_ORIGIN)})) await page.goto(${JSON.stringify(STAGING_ORIGIN + '/healthz')});
const r = await page.fetch("/api/v1/auth/logout", { method: "POST", timeout: 15000 }).catch((e) => ({ status: String(e) }));
for (const name of ["accessToken", "refreshToken"]) {
  await page.cdp("Network.deleteCookies", { name, domain: "staging.dudoong.com", path: "/" });
}
await page.evaluate(() => localStorage.removeItem("dd:session"));
console.log("ego 스테이징 회원 세션 지움 — 서버 로그아웃 " + r.status);
await task.finish({ keep: [] });
`),
  );
  process.exit(0);
}

const who = args[0] ?? '';
const target = args[1] ?? '/';
const no = /^[A-D]$/i.test(who) ? DEFAULT_MEMBERS[who.toUpperCase()] : Number(who);
assertTestMember(no);
if (!fs.existsSync(ADMIN_STATE)) {
  console.error('로그인 필요 — `pnpm staging:login` 창에서 어드민 로그인해 주세요');
  process.exit(3);
}
const health = await fetch(`${STAGING_ORIGIN}/healthz`).catch(() => null);
if (!health?.ok) {
  console.error('스테이징 꺼짐 — /healthz 실패(staging-deploy 스킬로 켠다, 관제탑 몫)');
  process.exit(4);
}

// 1) 헤드리스로 회원 쿠키 받기(as-member.ts와 같은 길 — 어드민 사용자 상세 → [이 회원으로 로그인] → [로그인])
const browser = await chromium.launch();
let cookies;
try {
  const context = await browser.newContext({ storageState: ADMIN_STATE, baseURL: STAGING_ORIGIN });
  const page = await context.newPage();
  await page.goto(`/internal-admin/users/${no}`);
  if (new URL(page.url()).pathname.startsWith('/internal-admin/login')) {
    throw new Error('어드민 세션 만료 — `pnpm staging:login`을 다시 해 주세요');
  }
  await page.getByRole('button', { name: '이 회원으로 로그인' }).click({ timeout: 30_000 });
  await page.getByRole('button', { name: '로그인', exact: true }).click();
  await page.waitForURL(
    (u) => u.origin === STAGING_ORIGIN && !u.pathname.startsWith('/internal-admin'),
    {
      timeout: 30_000,
    },
  );
  // 실제로 로그인된 회원도 85~144번인지(요청 번호와 같은지) 본다
  const me = await (
    await context.request.get('/api/v2/me', { headers: { Origin: STAGING_ORIGIN } })
  ).json();
  if (me?.data?.userId !== no) throw new Error(`/me가 ${String(me?.data?.userId)}번 — 멈춘다`);
  assertTestMember(me.data.userId);
  cookies = (await context.cookies(STAGING_ORIGIN))
    .filter((c) => c.name === 'accessToken' || c.name === 'refreshToken')
    .map(({ name, value, domain, path: p, expires, secure, sameSite }) => ({
      name,
      value,
      domain,
      path: p,
      expires,
      secure,
      sameSite,
    }));
  if (cookies.length !== 2) throw new Error('회원 쿠키를 받지 못했다');
} finally {
  await browser.close();
}

// 2) 0600 임시 파일로 넘겨 ego에 넣는다(값은 출력하지 않는다)
const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'stg-ego-')), 'session.json');
fs.writeFileSync(file, JSON.stringify(cookies), { mode: 0o600 });
try {
  console.log(
    ego(`
const fs = await import("node:fs/promises");
const file = ${JSON.stringify(file)};
const cookies = JSON.parse(await fs.readFile(file, "utf8"));
await fs.rm(file, { force: true });
const task = await taskSpace("staging 회원 세션");
const page = task.page("p1");
for (const c of cookies) {
  await page.cdp("Network.setCookie", { ...c, expires: c.expires > 0 ? c.expires : undefined });
}
await page.goto(${JSON.stringify(STAGING_ORIGIN + target)});
await page.waitForLoadState();
console.log({ taskSpaceId: task.spaceId, page: page.label, url: await page.url(), member: ${no} });
`),
  );
} finally {
  fs.rmSync(path.dirname(file), { recursive: true, force: true });
}
console.log(`ego-browser에 회원 ${no}번 세션을 넣었다 — 끝나면 \`pnpm staging:ego --logout\``);
