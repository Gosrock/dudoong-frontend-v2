import type { BrowserContext } from '@playwright/test';
import { describe, expect, it, vi } from 'vitest';

import { closeMemberContext } from './as-member';

/** `/api/v2/me`가 주는 회원 번호만 정한 가짜 컨텍스트 */
function contextOf(me: { status: number; userId?: number } | 'throws') {
  const get = vi.fn(async () => {
    if (me === 'throws') throw new Error('timeout');
    return {
      ok: () => me.status < 400,
      status: () => me.status,
      text: async () =>
        JSON.stringify({ success: me.status < 400, data: { userId: me.userId ?? null } }),
    };
  });
  const post = vi.fn(async () => ({}));
  const close = vi.fn(async () => {});
  return {
    context: { request: { get, post }, close } as unknown as BrowserContext,
    post,
    close,
  };
}

describe('closeMemberContext — 어드민 세션을 로그아웃하지 않는다(#824)', () => {
  it('시험 회원이면 로그아웃하고 닫는다', async () => {
    const c = contextOf({ status: 200, userId: 85 });
    await closeMemberContext(c.context);
    expect(c.post).toHaveBeenCalledWith('/api/v1/auth/logout', expect.anything());
    expect(c.close).toHaveBeenCalledOnce();
  });

  it.each([
    ['아직 어드민(시험 회원이 아님)', { status: 200, userId: 1 }],
    ['401', { status: 401 }],
    ['응답 없음', 'throws'],
  ] as const)('%s → 닫기만', async (_name, me) => {
    const c = contextOf(me);
    await closeMemberContext(c.context);
    expect(c.post).not.toHaveBeenCalled();
    expect(c.close).toHaveBeenCalledOnce();
  });
});
