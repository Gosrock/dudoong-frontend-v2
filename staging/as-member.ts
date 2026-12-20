import fs from 'node:fs';
import path from 'node:path';

import {
  type APIResponse,
  type Browser,
  type BrowserContext,
  expect,
  type Page,
} from '@playwright/test';

import { assertStagingOrigin, assertTestMember, STAGING_ORIGIN } from './guard';
import type { Role } from './members';

/**
 * 스테이징 회원 바꾸기(어드민 "이 회원으로 로그인").
 *
 * 어드민 로그인은 메인 사이트와 같은 `accessToken` · `refreshToken` 쿠키다. 어드민 사용자 상세의
 * [이 회원으로 로그인] → 확인 창 [로그인]은 `POST /internal-api/v1/users/{n}/login`으로 **그 브라우저의 쿠키를 회원 것으로 바꾸고**
 * 메인 사이트로 이동한다. 그래서 회원마다 어드민 세션 파일로 **새 브라우저 컨텍스트**를 열어 거기서 버튼을 누른다 —
 * 그 컨텍스트가 곧 회원 컨텍스트가 되고, 저장한 어드민 세션 파일은 건드리지 않는다(어드민 리프레시 토큰을 쓰지 않는다).
 */

export const ADMIN_STATE = path.resolve(__dirname, '..', '.auth', 'staging-admin.json');

export type MemberSession = {
  role: Role | undefined;
  no: number;
  /** GM-1 이름(닉네임) */
  name: string;
  /** GM-1 이메일 — 호스트 초대에 쓴다. 리포트에 적지 않는다 */
  email: string | null;
  userId: number;
  context: BrowserContext;
  page: Page;
  /** 같은 출처 `/api/v2` 호출(이 회원 쿠키 · Origin 헤더). 래퍼를 벗긴 `data`를 돌려주고, 실패면 code와 함께 던진다 */
  api: <T = unknown>(method: string, apiPath: string, body?: unknown) => Promise<T>;
  /** 서버 세션을 지우고(`POST /api/v1/auth/logout`) 컨텍스트를 닫는다 */
  logout: () => Promise<void>;
};

/** 어드민 세션 파일이 있는지, 스테이징인지 본다. 회원마다 이 브라우저에서 새 컨텍스트를 연다 */
export async function adminContext(browser: Browser) {
  assertStagingOrigin(STAGING_ORIGIN);
  if (!fs.existsSync(ADMIN_STATE)) {
    throw new Error('로그인 필요 — `pnpm staging:login` 창에서 어드민 로그인해 주세요');
  }
  // 한 번만 확인해 두면 회원마다 같은 확인을 하지 않아도 된다
  const probe = await browser.newContext({ storageState: ADMIN_STATE, baseURL: STAGING_ORIGIN });
  try {
    const me = await probe.request.get('/internal-api/v1/auth/me', {
      headers: { Origin: STAGING_ORIGIN },
    });
    if (me.status() === 401)
      throw new Error('어드민 세션 만료 — `pnpm staging:login`을 다시 해 주세요');
    if (me.status() === 403)
      throw new Error('어드민 403 — 관리자 계정이 아니거나 IP 허용 목록에 막혔다');
    if (!me.ok()) throw new Error(`어드민 확인 실패 HTTP ${me.status()}`);
  } finally {
    await probe.close();
  }
  return {
    browser,
    close: async () => {},
  };
}

export type AdminHandle = Awaited<ReturnType<typeof adminContext>>;

async function unwrap<T>(res: APIResponse, label: string): Promise<T> {
  const text = await res.text();
  let json: { success?: boolean; data?: T; code?: string; reason?: string } = {};
  try {
    json = text ? (JSON.parse(text) as typeof json) : {};
  } catch {
    // HTML 에러 등
  }
  if (!res.ok() || json.success === false) {
    const code = json.code ? ` ${json.code}` : '';
    const reason = json.reason ? ` ${json.reason}` : '';
    throw new Error(`${label} → HTTP ${res.status()}${code}${reason}`);
  }
  return json.data as T;
}

export async function asMember(
  admin: AdminHandle,
  no: number,
  options: { role?: Role; viewport?: { width: number; height: number }; isMobile?: boolean } = {},
): Promise<MemberSession> {
  assertTestMember(no);
  const context = await admin.browser.newContext({
    storageState: ADMIN_STATE,
    baseURL: STAGING_ORIGIN,
    viewport: options.viewport ?? { width: 1280, height: 900 },
    isMobile: options.isMobile,
    hasTouch: options.isMobile,
    locale: 'ko-KR',
    timezoneId: 'Asia/Seoul',
    permissions: ['camera'],
  });
  assertStagingOrigin(STAGING_ORIGIN);
  const page = await context.newPage();
  // 스테이징 어드민이 느릴 때가 있다(첫 화면 15초+) — 한 번 더 해 본다
  for (let attempt = 1; ; attempt += 1) {
    try {
      await page.goto(`/internal-admin/users/${no}`);
      if (new URL(page.url()).pathname.startsWith('/internal-admin/login')) {
        throw new Error('어드민 세션 만료 — `pnpm staging:login`을 다시 해 주세요');
      }
      await page.getByRole('button', { name: '이 회원으로 로그인' }).click({ timeout: 30_000 });
      // 확인 창 "이 회원으로 로그인 (테스트용)" → [로그인]
      await page.getByRole('button', { name: '로그인', exact: true }).click();
      await page.waitForURL(
        (u) => u.origin === STAGING_ORIGIN && !u.pathname.startsWith('/internal-admin'),
        { timeout: 30_000 },
      );
      break;
    } catch (e) {
      const message = (e instanceof Error ? e.message.split('\n')[0] : undefined) ?? String(e);
      if (attempt < 2 && !message.includes('만료')) continue;
      await context.close();
      throw new Error(`회원 ${no}번으로 로그인하지 못했다: ${message}`);
    }
  }

  const api: MemberSession['api'] = async (method, apiPath, body) => {
    const url = apiPath.startsWith('/') ? apiPath : `/api/v2/${apiPath}`;
    const res = await context.request.fetch(url, {
      method,
      data: body === undefined ? undefined : body,
      headers: { Origin: STAGING_ORIGIN },
      timeout: 60_000,
    });
    return unwrap(res, `${method} ${url}`);
  };

  const me = await api<{ userId: number; name: string | null; email: string | null }>('GET', 'me');
  // 메인 사이트가 GM-1 성공 뒤 dd:session을 세운다 — 로그인으로 보이는지 확인
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('dd:session') !== null), {
      timeout: 15_000,
    })
    .toBe(true);

  let closed = false;
  return {
    role: options.role,
    no,
    name: me.name ?? `회원${no}`,
    email: me.email,
    userId: me.userId,
    context,
    page,
    api,
    logout: async () => {
      if (closed) return;
      closed = true;
      try {
        await context.request.post('/api/v1/auth/logout', { headers: { Origin: STAGING_ORIGIN } });
      } finally {
        await context.close();
      }
    },
  };
}
