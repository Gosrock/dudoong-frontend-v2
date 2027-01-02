/**
 * Content-Security-Policy 초안(P14 보안). `next.config.ts` `headers()`가 모든 경로에 붙인다.
 *
 * **지금은 `Content-Security-Policy-Report-Only`** — 막지 않고 위반만 알린다. 위반은 브라우저 콘솔과 `report-uri`
 * (`/csp-report`, `src/app/csp-report/route.ts` — 구조화 로그 `csp.violation`)로 나온다. e2e·QA는 모든 테스트에서
 * 위반을 모아 하나라도 있으면 실패한다(`e2e/support/fixtures.ts` `cspViolations`). 강제(`CSP_ENFORCE`)로 바꾸는 것은
 * 스테이징에서 실제 SDK(카카오 공유·지도·우편번호)·S3 업로드를 한 바퀴 돈 뒤다(implementation-log P14 — 보안).
 *
 * 왜 nonce가 아닌가: nonce는 요청마다 렌더해야 하는데 호스팅 센터 등은 정적으로 프리렌더된다(tech-decisions §2·§3).
 * 그래서 `script-src`에 `'unsafe-inline'`이 남는다(Next 인라인 부트스트랩·JSON-LD). 이 정책이 막는 것은 **외부 출처 스크립트**·
 * `object`·`<base>` 바꾸기·다른 곳으로의 폼 전송·iframe 삽입(`frame-ancestors`)이다. 인라인 XSS의 1차 방어는 sanitize다(§17).
 *
 * 허용 출처(코드에서 부르는 곳):
 * - 카카오 JS SDK(공유) `t1.kakaocdn.net` — `kakao-sdk.ts` / API `*.kakao.com`. 공유 창은 SDK가 새 창에 폼을 POST한다(`form-action` `sharer.kakao.com`)
 * - 카카오맵 SDK `dapi.kakao.com`(지오코더는 JSONP라 script) → 본체 · 지오코더 라이브러리 `t1.kakaocdn.net` — `kakao-geocoder.ts`.
 *   SDK가 `eval`을 한 번 떠봐 위반 보고가 남지만 동작한다 — `'unsafe-eval'`을 넣지 않는다(cutover-runbook)
 * - 우편번호 `t1.kakaocdn.net` 스크립트(2026-11-22 `t1.daumcdn.net`에서 옮김) + `postcode.map.kakao.com` iframe — `daum-postcode.ts`.
 *   옛 `*.daumcdn.net` · `*.daum.net`은 SDK · 우편번호 스크립트가 더 부르지 않아 뺐다(2026-12-24 실제 파일 확인)
 * - 이미지: 섹션 본문·공지 본문이 임의 https 이미지를 가질 수 있어(sanitize가 http·https 허용) `https:` 전체
 * - S3 업로드(presigned PUT) 서울 리전 버킷(운영 `dudoong` — cutover-runbook. 스테이징 버킷 이름은 미확인이라 리전까지만), 자산 도메인 `*.dudoong.com` — `src/api/upload.ts`
 * - zxing wasm은 자체 호스팅(`'self'`) + 인스턴스화에 `'wasm-unsafe-eval'` — `zxing-wasm.ts`
 * - Google Analytics(GA4) — `src/utils/analytics/gtag.ts`. 구글 안내의 "광고 기능 없이 GA만" 목록 그대로다
 *   (https://developers.google.com/tag-platform/security/guides/csp, 2027-01-01 확인 — 그 `img-src` 두 출처는 위 `https:`에 든다)
 * - Microsoft Clarity(히트맵) — `src/utils/analytics/heatmap.ts`. 스크립트와 수집 주소 하나씩만. 공식 안내의
 *   `*.clarity.ms` · `c.bing.com`은 공식 로더와 광고 쿠키까지 쓸 때의 것이다
 * - 카카오 애드핏은 아직 없다 — 넣을 때 여기에 출처를 더한다(backend-questions #871 행, plan P14)
 */

export const CSP_REPORT_PATH = '/csp-report';

type Options = {
  /** `next dev` — React가 개발 중 `eval`을 쓴다 */
  dev: boolean;
};

export function contentSecurityPolicy({ dev }: Options): string {
  const directives: Record<string, string[]> = {
    'default-src': ["'self'"],
    'script-src': [
      "'self'",
      "'unsafe-inline'",
      "'wasm-unsafe-eval'",
      ...(dev ? ["'unsafe-eval'"] : []),
      'https://t1.kakaocdn.net',
      'https://dapi.kakao.com',
      'https://www.googletagmanager.com',
      'https://scripts.clarity.ms',
    ],
    'style-src': ["'self'", "'unsafe-inline'"],
    'img-src': ["'self'", 'data:', 'blob:', 'https:'],
    'font-src': ["'self'", 'data:'],
    'connect-src': [
      "'self'",
      'https://*.s3.ap-northeast-2.amazonaws.com',
      'https://*.dudoong.com',
      'https://*.kakao.com',
      'https://www.googletagmanager.com',
      'https://*.google-analytics.com',
      'https://*.google.com',
      'https://n.clarity.ms',
      ...(dev ? ['ws:', 'wss:'] : []),
    ],
    'frame-src': ['https://*.kakao.com'],
    'worker-src': ["'self'", 'blob:'],
    'object-src': ["'none'"],
    'base-uri': ["'self'"],
    'form-action': ["'self'", 'https://sharer.kakao.com'],
    'frame-ancestors': ["'none'"],
    'report-uri': [CSP_REPORT_PATH],
  };
  return Object.entries(directives)
    .map(([name, values]) => `${name} ${values.join(' ')}`)
    .join('; ');
}

/**
 * 붙일 헤더 이름. 기본은 Report-Only. `CSP_ENFORCE=1`로 빌드하면 강제 — 빌드 때 정해진다(`headers()`는 빌드 산출물에 들어간다).
 * 강제로 바꿀 때 `frame-ancestors`가 처음 효력을 갖는다(Report-Only에서는 무시된다. 지금은 nginx `X-Frame-Options: DENY`가 막는다).
 */
export const cspHeaderName = (enforce: boolean) =>
  enforce ? 'Content-Security-Policy' : 'Content-Security-Policy-Report-Only';
