'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useCallback, useSyncExternalStore } from 'react';

import { latestNotificationsQuery, unreadNotificationCountQuery } from '@/api/notification/queries';
import type { NotificationBox } from '@/api/notification/schema';
import { useSession } from '@/features/shared/auth/model/useSession';

import {
  isNewNotification,
  readSeenIds,
  serverSeenIds,
  subscribeSeenIds,
} from './seen-notifications';

/** 그 창에 새 알림이 있는지. 안 읽은 것이 없으면 묻지 않는다. 확정 전 · 실패면 false */
function useBoxHasNew(box: NotificationBox, unread: number, seenId: number | undefined) {
  const { data } = useQuery({
    ...latestNotificationsQuery(box, unread),
    enabled: unread > 0,
    // 안 읽은 수가 바뀌어 다시 읽는 동안 점이 꺼졌다 켜지지 않게
    placeholderData: keepPreviousData,
  });
  return unread > 0 && (data?.content.some((n) => isNewNotification(n, seenId)) ?? false);
}

/**
 * 창별 "새 알림이 있음"(붉은 점 — 벨 · 알림함 탭, Design Sync #718). 새 알림 = 안 읽음 + 아직 알림함에서 본 적 없음(`seen-notifications`).
 *
 * GN-2 안 읽은 수만으로는 새 알림인지 알 수 없어, **안 읽은 것이 있는 창만** 최신 몇 건을 읽어(`latestNotificationsQuery`) 본 기록과 비교한다.
 * - 호출: 셸이 뜰 때 GN-2 한 번 + 안 읽은 것이 있는 창마다 GN-1 한 번(최대 2). 안 읽은 것이 없으면 GN-2뿐
 * - 다시 읽기: GN-2는 창 포커스 · 메뉴 열기 · 읽음 뒤. GN-1은 **안 읽은 수가 바뀌었을 때**와, 받은 지 5분이 지나 창 포커스할 때만
 * - 본 기록이 바뀌면(이 탭 · 다른 탭) 다시 읽지 않고 바로 다시 비교한다
 */
export function useNewNotifications() {
  const session = useSession();
  const userId = session.me?.userId;
  const loggedIn = session.status === 'session';
  const { data: unread, refetch } = useQuery({
    ...unreadNotificationCountQuery(),
    enabled: loggedIn,
    refetchOnWindowFocus: true,
  });
  const readSeen = useCallback(() => readSeenIds(userId), [userId]);
  const seen = useSyncExternalStore(subscribeSeenIds, readSeen, serverSeenIds);
  const audience = useBoxHasNew('AUDIENCE', loggedIn ? (unread?.audience ?? 0) : 0, seen.AUDIENCE);
  const host = useBoxHasNew('HOST', loggedIn ? (unread?.host ?? 0) : 0, seen.HOST);

  return { loggedIn, userId, unread, hasNew: { audience, host }, refetch };
}
