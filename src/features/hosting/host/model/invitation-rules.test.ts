import { describe, expect, it } from 'vitest';

import { canCancelInvitation, hasPendingInvitation, invitationRowsOf } from './invitation-rules';

describe('초대 취소 권한(can) — 매니저는 일반 초대만', () => {
  it.each([
    ['MASTER', 'MANAGER', true],
    ['MASTER', 'GUEST', true],
    ['MANAGER', 'MANAGER', false],
    ['MANAGER', 'GUEST', true],
    ['GUEST', 'GUEST', false],
    ['SUPER_ADMIN', 'MANAGER', false],
    ['SUPER_ADMIN', 'GUEST', true],
  ] as const)('%s가 %s 초대 → %s', (me, role, allowed) => {
    expect(canCancelInvitation(me, role)).toBe(allowed);
  });

  it('대기 줄 — 역할 이름 · 취소 가능', () => {
    expect(
      invitationRowsOf(
        [
          { invitationId: 1, email: 'a@x.com', role: 'GUEST', expiresAt: '2026.11.11 12:00' },
          { invitationId: 2, email: 'b@x.com', role: 'MANAGER', expiresAt: '2026.11.11 12:00' },
        ],
        'MANAGER',
      ).map((r) => [r.invitationId, r.roleLabel, r.cancelable]),
    ).toEqual([
      [1, '일반', true],
      [2, '매니저', false],
    ]);
  });
});

it('대기 줄에는 이름을 싣지 않는다 — 가입한 계정이어도 이메일 · 역할 · 만료만(디자이너 답 2026-12-20, Figma 2045065082)', () => {
  const [row] = invitationRowsOf(
    [
      {
        invitationId: 1,
        email: 'a@x.com',
        role: 'GUEST',
        expiresAt: '2026.11.11 12:00',
        inviteeNickname: '박*타',
        inviteeProfileImageUrl: 'https://img/1.png',
      },
    ],
    'MASTER',
  );
  expect(row).toEqual({
    invitationId: 1,
    email: 'a@x.com',
    roleLabel: '일반',
    expiresAt: '2026.11.11 12:00',
    cancelable: true,
  });
});

describe('같은 이메일 대기 초대(H-16 재초대 — 옛 링크 무효 안내)', () => {
  const list = [{ email: 'pending-guest@example.com' }, { email: 'other@example.com' }];
  it('대소문자 · 앞뒤 공백을 가리지 않고 찾는다(서버는 소문자로 저장)', () => {
    expect(hasPendingInvitation(list, ' Pending-Guest@Example.com ')).toBe(true);
  });
  it('없거나 빈 이메일이면 false', () => {
    expect(hasPendingInvitation(list, 'new@example.com')).toBe(false);
    expect(hasPendingInvitation(list, '  ')).toBe(false);
    expect(hasPendingInvitation([], 'pending-guest@example.com')).toBe(false);
  });
});
