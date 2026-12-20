import { assertTestMember } from './guard';

/**
 * 시나리오 역할 → 스테이징 회원 번호. 바꾸려면 여기 기본값을 고치거나 실행 때 `--member A=87`.
 * 같은 번호를 두 역할에 쓰지 않는다(한 사람이 호스트이면서 관객이면 권한·알림 확인이 섞인다).
 */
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

export type Role = keyof typeof DEFAULT_MEMBERS;
export type Members = Record<Role, number>;

const ROLES = Object.keys(DEFAULT_MEMBERS) as Role[];

/**
 * `A=87,C=92` 또는 `['A=87', 'C=92']`를 기본값 위에 덮는다. 번호 범위 · 겹침 · 모르는 역할은 던진다.
 */
export function resolveMembers(overrides: string | string[] | undefined): Members {
  const members: Members = { ...DEFAULT_MEMBERS };
  const parts = (Array.isArray(overrides) ? overrides : [overrides ?? ''])
    .flatMap((s) => s.split(','))
    .map((s) => s.trim())
    .filter(Boolean);
  for (const part of parts) {
    const m = /^([A-Za-z]+)=(\d+)$/.exec(part);
    if (!m) throw new Error(`--member 형식은 역할=번호(예: A=87) — 받은 값 "${part}"`);
    const role = m[1]!.toUpperCase();
    if (!ROLES.includes(role as Role)) {
      throw new Error(`모르는 역할 ${role} — 있는 역할 ${ROLES.join(', ')}`);
    }
    members[role as Role] = Number(m[2]);
  }
  for (const role of ROLES) assertTestMember(members[role]);
  const seen = new Map<number, Role>();
  for (const role of ROLES) {
    const other = seen.get(members[role]);
    if (other) throw new Error(`회원 ${members[role]}번을 ${other}와 ${role} 두 역할에 쓸 수 없다`);
    seen.set(members[role], role);
  }
  return members;
}

export const describeMembers = (m: Members) => ROLES.map((r) => `${r}=${m[r]}`).join(' · ');
