/**
 * 스테이징 시나리오 안전 검사(순수 함수 — vitest `staging/guard.test.ts`).
 * - 회원 번호는 85~144번만(백엔드가 만든 가짜 회원). 그 밖은 실제 회원일 수 있다 — 절대 쓰지 않는다.
 * - 대상은 스테이징 하나뿐. 운영·로컬 주소면 던진다.
 */

export const STAGING_ORIGIN = 'https://staging.dudoong.com';
export const TEST_MEMBER_MIN = 85;
export const TEST_MEMBER_MAX = 144;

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
