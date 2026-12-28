'use client';

import { useCallback } from 'react';

import { useNewNotifications } from './useNewNotifications';

/**
 * 알림 벨(GN-2, patterns §21). 관객 헤더·호스팅 셸이 같이 쓴다(S7 — P9b가 먼저 만들었다).
 *
 * - 세션이 있을 때만 부른다(`visible`). 익명·세션 확인 중에는 요청하지 않는다
 * - `hasNew` — 어느 창이든 새 알림이 있으면 빨간 점(숫자는 그리지 않는다). 알림함에서 본 창은 안 읽었어도 빠진다(#718 — 옛: `count > 0`).
 *   확정 전·실패면 false. 서버 값(GN-2 `hasNew*`)이다 — `useNewNotifications`
 * - 창 포커스로 다시 읽는다(`staleTime` 0). 메뉴·드로어를 열 때는 `refresh()`
 * - 읽음(PN-3) 뒤에는 응답 `unreadCount`가 GN-2 캐시를 바로 채운다(`useReadNotifications`)
 */
export function useNotificationBell() {
  const { loggedIn, hasNew, refetch } = useNewNotifications();
  const refresh = useCallback(() => {
    if (loggedIn) void refetch();
  }, [loggedIn, refetch]);

  return {
    /** 벨을 그릴지(로그인 확정) */
    visible: loggedIn,
    /** 빨간 점 */
    hasNew: hasNew.audience || hasNew.host,
    refresh,
  };
}
