import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  isNewNotification,
  markSeen,
  readSeenIds,
  resetSeenNotificationsMemory,
  SEEN_NOTIFICATIONS_KEY,
  SEEN_USERS_MAX,
  subscribeSeenIds,
} from './seen-notifications';

beforeEach(() => {
  localStorage.clear();
  resetSeenNotificationsMemory();
});
afterEach(() => vi.restoreAllMocks());

describe('본 알림 기록(#718)', () => {
  it('기록이 없으면 안 읽은 알림은 모두 새 알림, 읽은 알림은 아니다', () => {
    expect(readSeenIds(1)).toEqual({});
    expect(isNewNotification({ notificationId: 3, isRead: false }, undefined)).toBe(true);
    expect(isNewNotification({ notificationId: 3, isRead: true }, undefined)).toBe(false);
    expect(isNewNotification({ notificationId: 3, isRead: false }, 3)).toBe(false);
    expect(isNewNotification({ notificationId: 4, isRead: false }, 3)).toBe(true);
  });

  it('회원별 · 창별로 가장 큰 id만 남기고, 작은 값으로 되돌아가지 않는다', () => {
    const listener = vi.fn();
    const off = subscribeSeenIds(listener);
    markSeen(1, 'AUDIENCE', 10);
    markSeen(1, 'AUDIENCE', 7);
    markSeen(1, 'HOST', 5);
    off();
    expect(readSeenIds(1)).toEqual({ AUDIENCE: 10, HOST: 5 });
    expect(readSeenIds(2)).toEqual({});
    expect(readSeenIds(undefined)).toEqual({});
    expect(listener).toHaveBeenCalledTimes(2);
    expect(JSON.parse(localStorage.getItem(SEEN_NOTIFICATIONS_KEY)!)).toEqual([
      [1, { AUDIENCE: 10, HOST: 5 }],
    ]);
    // 스냅샷은 같은 객체(useSyncExternalStore)
    expect(readSeenIds(1)).toBe(readSeenIds(1));
  });

  it('회원 수 상한을 넘으면 오래 안 쓴 회원부터 버린다', () => {
    for (let id = 1; id <= SEEN_USERS_MAX; id++) markSeen(id, 'HOST', 1);
    markSeen(1, 'HOST', 2);
    markSeen(99, 'HOST', 1);
    expect(readSeenIds(1)).toEqual({ HOST: 2 });
    expect(readSeenIds(2)).toEqual({});
  });

  it.each(['{', '{"1":1}', '[1,[2],["x",{}],[3,null]]', '[[1,{"AUDIENCE":"9"}]]'])(
    '깨진 값(%s)은 없는 것으로 본다',
    (raw) => {
      localStorage.setItem(SEEN_NOTIFICATIONS_KEY, raw);
      expect(readSeenIds(1)).toEqual({});
      markSeen(1, 'AUDIENCE', 2);
      expect(readSeenIds(1)).toEqual({ AUDIENCE: 2 });
    },
  );

  it('저장이 막혀 있으면 이 탭 메모리에만 남는다', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError');
    });
    markSeen(1, 'AUDIENCE', 4);
    expect(readSeenIds(1)).toEqual({ AUDIENCE: 4 });
    expect(localStorage.getItem(SEEN_NOTIFICATIONS_KEY)).toBeNull();
  });
});
