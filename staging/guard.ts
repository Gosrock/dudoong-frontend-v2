/**
 * 스테이징 시나리오 안전 검사(순수 함수 — vitest `staging/guard.test.ts`).
 * - 회원 번호는 85~144번만(백엔드가 만든 가짜 회원). 그 밖은 실제 회원일 수 있다 — 절대 쓰지 않는다.
 * - 대상은 스테이징 하나뿐. 운영·로컬 주소면 던진다.
 */

export const STAGING_ORIGIN = 'https://staging.dudoong.com';
export const TEST_MEMBER_MIN = 85;
export const TEST_MEMBER_MAX = 144;

/** 역할별 기본 테스트 회원(members.ts가 다시 내보낸다). 같은 번호를 두 역할에 쓰지 않는다 */
export const DEFAULT_MEMBERS = {
  /** 호스트 마스터 — 호스트 · 공연 · 티켓을 만들고 승인 · 입금 확인 · 체크인 */
  A: 85,
  /** 매니저로 초대받는 사람 */
  B: 86,
  /** 관객 — 무료 승인형 예매 · 체크인 · 선물 보냄 */
  C: 90,
  /** 관객 — 두둥티켓 예매 · 취소 · 선물 받음 */
  D: 91,
} as const;

export function assertTestMember(n: number): number {
  if (!Number.isInteger(n) || n < TEST_MEMBER_MIN || n > TEST_MEMBER_MAX) {
    throw new Error(
      `회원 ${String(n)}번은 쓸 수 없다 — 테스트 회원은 ${TEST_MEMBER_MIN}~${TEST_MEMBER_MAX}번만`,
    );
  }
  return n;
}

export function assertStagingOrigin(baseURL: string | undefined): string {
  let origin: string;
  try {
    origin = new URL(baseURL ?? '').origin;
  } catch {
    throw new Error(`baseURL이 주소가 아니다: ${String(baseURL)}`);
  }
  if (origin !== STAGING_ORIGIN) {
    throw new Error(`스테이징(${STAGING_ORIGIN})에서만 돈다 — 지금 ${origin}`);
  }
  return origin;
}

/**
 * 오류 · 메모에서 비밀 값을 지운다 — Playwright 요청 오류의 호출 기록에는 `cookie: accessToken=…` 헤더가 그대로 찍힌다.
 * 쿠키 · 인증 헤더 줄은 통째로, JWT 모양 문자열과 `accessToken=` · `refreshToken=` 값은 `[가림]`으로.
 */
export function redactSecrets(text: string): string {
  return text
    .split('\n')
    .filter((line) => !/^\s*-?\s*(cookie|set-cookie|authorization)\s*:/i.test(line))
    .join('\n')
    .replace(/\b(accessToken|refreshToken)=[^;\s'"]+/g, '$1=[가림]')
    .replace(/eyJ[\w-]+\.[\w-]+\.[\w-]+/g, '[가림]');
}
