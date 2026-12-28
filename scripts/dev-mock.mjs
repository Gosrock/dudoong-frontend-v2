#!/usr/bin/env node
// pnpm dev:mock [next dev 인자...] — 백엔드 없이 개발 서버를 띄운다.
//
// 1. 가짜 백엔드(e2e/support/mock-backend.ts — `/api/*`를 MSW 기본 핸들러로 응답)를 MOCK_API_PORT(기본 4200)에 띄운다
// 2. `next dev`를 DEV_API_ORIGIN(브라우저 /api rewrite)과 API_INTERNAL_URL(서버 조회)이 그쪽을 향하게 띄운다
//    — 서버 조회는 rewrite를 타지 않으므로 둘 다 준다(tech-decisions §12)
// 둘 중 하나가 끝나면 다른 것도 끈다.
//
// 카카오 로그인(plan P4b): /login의 [카카오 로그인]이 실제 카카오 대신 가짜 인증 화면(/api/__mock/kakao/authorize)으로 간다.
// 거기서 기존·신규·정지 사용자나 state 불일치·동의 취소를 고르면 /kakao/callback으로 돌아온다(src/api/__mocks__/auth.handlers.ts).
//
// 세션 흉내(plan P4a mock 3상태): 브라우저에서 아래 주소를 열면 쿠키와 dd:session을 세우고 ?redirect=로 돌아간다.
//   /api/__mock/login  로그인 · /api/__mock/expire 만료(재발급 성공) · /api/__mock/expire?refresh=fail 만료(재발급 실패)
//   /api/__mock/logout 비로그인. 공개 GET은 쿠키를 싣지 않으므로 계속 익명 값이다.
//   /api/__mock/host-deletable?hostId=11&preparing=2 — 그 호스트를 마스터로 지울 수 있게(H-3 `deletable: true`, H-22 성공 — #348 B73).
//   /api/__mock/home-with-past — 공연홈 근래 공연에 끝난 공연 2개를 섞는다(흐린 카드 확인, #356).
//   /api/__mock/hosting-mixed-roles — 내 호스트에 일반 멤버(GUEST) 호스트를 섞는다(공연준비 홈 · 간편 공연 만들기 호스트 선택 흐림, #496).
//   /api/__mock/tickets-canceled — 티켓 페이지에 취소 · 환불 완료 · 섞인 묶음을 더한다(#697 · #698).
//   /api/__mock/gift-memo-missing — 주문상세의 선물한 티켓에 메모가 없다(선물메모 "-", #705).
//   /api/__mock/order-detail?name=&status=&refund= — 주문상세의 공연 이름 · 주문 상태를 바꾼다(#713~#717).
//   /api/__mock/event-today?eventId=101 — 그 공연을 당일(dDay 0)로("D-DAY").
//   /api/__mock/check-in-closing?eventId=101&minutes=30&role=GUEST — 그 공연을 n분 뒤 끝나게(QR 체크인 마감 임박 안내, #769).
//     role을 주면 공연 호스트에서 그 역할로 본다(GUEST = 수정 불가 안내).
//   /api/__mock/v1-sections?eventId=101 — 그 공연 본문을 v1(MARKDOWN — 링크 · 글자색 · 표)로. 다른 탭을 고쳐 저장해도 원문이 남는지(Backend #1111).
//   기본 고스락(11)은 등록한 공연이 있어 막힌다. dev 서버를 다시 띄우면 풀린다
import './ts-import.mjs';

import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { http, HttpResponse } from 'msw';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { startMockBackend } = await import('../e2e/support/mock-backend.ts');
const { actAsRole } = await import('../src/api/__mocks__/host-store.ts');
const { hostSets } = await import('../src/api/__mocks__/host.handlers.ts');
const { eventBrowseSets } = await import('../src/api/__mocks__/event.handlers.ts');
const { orderHandlers } = await import('../src/api/__mocks__/order.handlers.ts');
const { saveStoredEvent, setStoredEndAt, storedEvent } =
  await import('../src/api/__mocks__/event-store.ts');
const { hostingSets } = await import('../src/api/__mocks__/hosting.handlers.ts');
const { addCanceledTickets } = await import('../src/api/__mocks__/fixtures/my-ticket.ts');
const { formatKstDateTime } = await import('../src/api/shared/date.ts');
const { v1RichContent } = await import('../src/api/__mocks__/fixtures/v1-sections.ts');
const { setMockS3Origin } = await import('../src/api/__mocks__/upload-handlers.ts');

const MOCK_PORT = Number(process.env.MOCK_API_PORT ?? 4200);
const APP_PORT = Number(process.env.PORT ?? 3000);
const MOCK_ORIGIN = `http://127.0.0.1:${MOCK_PORT}`;

// MOCK_COOKIE_SAMESITE=Strict — 운영처럼 토큰 쿠키를 SameSite=Strict로 내린다(plan P4b SameSite 재현)
const SAME_SITE = process.env.MOCK_COOKIE_SAMESITE || null;
if (SAME_SITE && !['Strict', 'Lax', 'None'].includes(SAME_SITE)) {
  console.error(`[dev:mock] MOCK_COOKIE_SAMESITE는 Strict·Lax·None 중 하나: ${SAME_SITE}`);
  process.exit(1);
}

const backend = await startMockBackend({
  port: MOCK_PORT,
  appOrigin: `http://127.0.0.1:${APP_PORT}`,
  tokenCookieSameSite: SAME_SITE,
});

// mock 세션 3상태(plan P4a). 쿠키는 백엔드처럼 응답 Set-Cookie로, `dd:session`(세션 표시)은 같은 출처 HTML의
// 스크립트로 세운다 — 실제로는 로그인 콜백(P4b)이 세운다. 값은 src/api/__mocks__/respond.ts의 쿠키 규칙을 따른다.
const cookie = (name, value, maxAge) =>
  `${name}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; SameSite=Lax`;
const safePath = (raw) =>
  typeof raw === 'string' && raw.startsWith('/') && !raw.startsWith('//') && !raw.includes('\\')
    ? raw
    : '/';
/** flag: 'new' = 새 무작위 값, 'keep' = 있으면 두고 없으면 새로, 'clear' = 지운다 */
const sessionPage = (request, cookies, flag) => {
  const to = safePath(new URL(request.url).searchParams.get('redirect'));
  const script =
    flag === 'clear'
      ? "localStorage.removeItem('dd:session');"
      : flag === 'keep'
        ? "if(!localStorage.getItem('dd:session'))localStorage.setItem('dd:session',crypto.getRandomValues(new Uint32Array(4)).join('-'));"
        : "localStorage.setItem('dd:session',crypto.getRandomValues(new Uint32Array(4)).join('-'));";
  const headers = new Headers({ 'content-type': 'text/html; charset=utf-8' });
  for (const c of cookies) headers.append('set-cookie', c);
  return new HttpResponse(
    `<!doctype html><meta charset="utf-8"><script>${script}location.replace(${JSON.stringify(to).replace(/</g, '\\u003c')})</script>`,
    { status: 200, headers },
  );
};
// 가짜 S3 — presigned URL을 같은 출처 상대 경로로(페이지가 localhost든 127.0.0.1이든 — 브라우저가 `s3.mock.dudoong.test`에 닿지 못한다). PUT은 아래 핸들러가 200
setMockS3Origin('/api/__mock/s3');

// reset()을 부르지 않으므로 계속 남는다
backend.use(
  http.put('*/api/__mock/s3/*', () => new HttpResponse(null, { status: 200 })),
  // 로그인: 유효한 액세스·리프레시 쿠키 + 새 세션 표시
  http.get('*/api/__mock/login', ({ request }) =>
    sessionPage(
      request,
      [cookie('accessToken', 'mock', 86_400), cookie('refreshToken', 'mock-refresh', 86_400)],
      'new',
    ),
  ),
  // 만료: 액세스 쿠키 expired(보호 요청 401 AUTH_401_1). ?refresh=fail이면 리프레시 토큰도 무효(재발급 403)
  http.get('*/api/__mock/expire', ({ request }) => {
    const fail = new URL(request.url).searchParams.get('refresh') === 'fail';
    return sessionPage(
      request,
      [
        cookie('accessToken', 'expired', 86_400),
        cookie('refreshToken', fail ? 'revoked' : 'mock-refresh', 86_400),
      ],
      'keep',
    );
  }),
  // 비로그인: 쿠키와 세션 표시를 모두 지운다
  http.get('*/api/__mock/logout', ({ request }) =>
    sessionPage(request, [cookie('accessToken', '', 0), cookie('refreshToken', '', 0)], 'clear'),
  ),
  // 호스트 삭제 확인 창을 보려고 — 그 호스트를 지울 수 있게 한다(준비중 공연 n개)
  http.get('*/api/__mock/host-deletable', ({ request }) => {
    const url = new URL(request.url);
    const hostId = Number(url.searchParams.get('hostId') ?? 11);
    const preparing = Number(url.searchParams.get('preparing') ?? 0);
    backend.use(...hostSets.deletable(hostId, preparing));
    return sessionPage(request, [], 'keep');
  }),
  // 공연홈 근래 공연에 끝난 공연을 섞는다(시작 전 1 + 지난 2 — 끝난 카드 흐림 #356 확인용). 되돌리려면 dev:mock을 다시 띄운다
  http.get('*/api/__mock/home-with-past', ({ request }) => {
    backend.use(...eventBrowseSets.homeWithPast);
    return sessionPage(request, [], 'keep');
  }),
  // 내 호스트(GH-1)에 일반 멤버 호스트를 섞는다(호스트 선택 30% 흐림 · 토스트 확인, #496 · #507). 되돌리려면 dev:mock을 다시 띄운다
  http.get('*/api/__mock/hosting-mixed-roles', ({ request }) => {
    backend.use(...hostingSets.mixedRoles);
    return sessionPage(request, [], 'keep');
  }),
  // 티켓 페이지에 취소된 티켓을 더한다(#697 · #698 확인용). 되돌리려면 dev:mock을 다시 띄운다
  http.get('*/api/__mock/tickets-canceled', ({ request }) => {
    addCanceledTickets();
    return sessionPage(request, [], 'keep');
  }),
  // 선물한 티켓에 메모가 없는 주문상세(#705 확인용). 되돌리려면 dev:mock을 다시 띄운다
  http.get('*/api/__mock/gift-memo-missing', ({ request }) => {
    backend.use(...orderHandlers.giftMemoMissing);
    return sessionPage(request, [], 'keep');
  }),
  // 주문상세를 바꿔 본다 — ?name= 공연 이름, ?status=&refund= 주문 상태(발급 전 취소 등). 값 없이 열면 원래대로(#713~#717 확인용)
  http.get('*/api/__mock/order-detail', ({ request }) => {
    const q = new URL(request.url).searchParams;
    const patch = {
      ...(q.get('status') && { status: q.get('status') }),
      ...(q.get('refund') && { refundStatus: q.get('refund') }),
    };
    backend.use(...orderHandlers.detailWith(patch, q.get('name') ?? undefined));
    return sessionPage(request, [], 'keep');
  }),
  // 등록한 공연(기본 101)을 당일로 — 공연준비 홈 · 사이드바 · 대시보드의 "D-DAY". 되돌리려면 dev:mock을 다시 띄운다
  http.get('*/api/__mock/event-today', ({ request }) => {
    const eventId = Number(new URL(request.url).searchParams.get('eventId') ?? 101);
    const event = storedEvent(eventId);
    if (event) saveStoredEvent({ ...event, dDay: 0 });
    return sessionPage(request, [], 'keep');
  }),
  // 등록한 공연(기본 101)을 n분 뒤 끝나게 — QR 체크인 마감 임박 안내(#769 확인용). 되돌리려면 dev:mock을 다시 띄운다
  http.get('*/api/__mock/check-in-closing', ({ request }) => {
    const q = new URL(request.url).searchParams;
    const eventId = Number(q.get('eventId') ?? 101);
    const minutes = Number(q.get('minutes') ?? 30);
    setStoredEndAt(eventId, formatKstDateTime(new Date(Date.now() + minutes * 60_000)));
    const event = storedEvent(eventId);
    const role = q.get('role');
    if (event && role) actAsRole(event.host.hostId, role);
    return sessionPage(request, [], 'keep');
  }),
  // 공연(기본 101) 본문을 v1에서 옮겨 온 것으로 — 상세 정보 저장이 원문을 지키는지 볼 때. 되돌리려면 dev:mock을 다시 띄운다
  http.get('*/api/__mock/v1-sections', ({ request }) => {
    const eventId = Number(new URL(request.url).searchParams.get('eventId') ?? 101);
    const event = storedEvent(eventId);
    const section = (sectionId, title, content, contentFormat) => ({
      sectionId,
      title,
      content,
      contentFormat,
      sortOrder: sectionId,
    });
    if (event) {
      saveStoredEvent({
        ...event,
        sections: [
          section(1, '공연소개', v1RichContent, 'MARKDOWN'),
          section(2, '예매안내', '<p>현장 예매는 없어요</p>', 'HTML'),
        ],
      });
    }
    return sessionPage(request, [], 'keep');
  }),
);
console.log(
  `[dev:mock] 가짜 백엔드 ${MOCK_ORIGIN}/api (세션 흉내: /api/__mock/login · /api/__mock/expire[?refresh=fail] · /api/__mock/logout, 모두 ?redirect=/경로)`,
);
console.log(
  `[dev:mock] 카카오 로그인은 가짜 인증 화면으로 간다. 토큰 쿠키 SameSite: ${SAME_SITE ?? 'Lax(기본)'}`,
);

// 핸들러가 없는 요청은 MOCK_UNHANDLED(500)로 응답한다 — 알아차리게 찍는다
let reported = 0;
const unhandledTimer = setInterval(() => {
  const list = backend.unhandled();
  for (const call of list.slice(reported)) {
    console.warn(`[dev:mock] 핸들러 없음: ${call.method} ${call.path} (${call.from})`);
  }
  reported = list.length;
}, 1000);

// 카카오 키는 next.config.ts가 빌드 때 검증한다. .env.local 등에 있으면 그 값을 쓰고, 없을 때만 자리 값을 준다
const hasKakaoKey =
  !!process.env.NEXT_PUBLIC_KAKAO_JS_KEY ||
  ['.env.local', '.env.development.local', '.env.development', '.env'].some((f) => {
    const file = path.join(root, f);
    return (
      existsSync(file) && /^\s*NEXT_PUBLIC_KAKAO_JS_KEY\s*=\s*\S/m.test(readFileSync(file, 'utf8'))
    );
  });
if (!hasKakaoKey)
  console.log(
    '[dev:mock] NEXT_PUBLIC_KAKAO_JS_KEY가 없어 자리 값을 쓴다(카카오 SDK는 동작하지 않는다)',
  );

const next = spawn(
  'pnpm',
  ['exec', 'next', 'dev', '--port', String(APP_PORT), ...process.argv.slice(2)],
  {
    cwd: root,
    stdio: 'inherit',
    env: {
      ...process.env,
      DEV_API_ORIGIN: MOCK_ORIGIN,
      API_INTERNAL_URL: `${MOCK_ORIGIN}/api/v2`,
      // 카메라 없이 QR 판독 값을 넣는 테스트 경로(`dd:qr-scan`) — 운영 빌드에서는 꺼져 있다(scan-injection.ts)
      NEXT_PUBLIC_QR_SCAN_INJECTION: '1',
      ...(hasKakaoKey ? {} : { NEXT_PUBLIC_KAKAO_JS_KEY: 'dev-mock-placeholder' }),
    },
  },
);

let closing = false;
async function shutdown(code) {
  if (closing) return;
  closing = true;
  clearInterval(unhandledTimer);
  if (next.exitCode === null) next.kill('SIGTERM');
  await backend.close();
  process.exit(code);
}

next.on('exit', (code) => void shutdown(code ?? 0));
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => void shutdown(0));
}
