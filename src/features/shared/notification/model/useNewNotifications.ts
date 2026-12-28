'use client';

import { useQuery } from '@tanstack/react-query';

import { unreadNotificationCountQuery } from '@/api/notification/queries';
import { useSession } from '@/features/shared/auth/model/useSession';

/**
 * 창별 "새 알림이 있음"(붉은 점 — 벨 · 알림함 탭, Design Sync #718)과 안 읽은 수. 둘 다 GN-2 하나로 본다 —
 * 새 알림(안 읽음 + 그 창에서 아직 본 적 없음)은 서버가 정하고, 본 것은 PN-4로 남긴다(`useMarkSeen`, Backend #1110).
 *
 * 다시 읽기: 창 포커스 · 메뉴 열기(`refetch`). 읽음 · 봤음 뒤에는 응답이 캐시를 채운다. 확정 전 · 실패면 점 없음
 */
export function useNewNotifications() {
  const session = useSession();
  const loggedIn = session.status === 'session';
  const {
    data: counts,
    isFetching,
    isSuccess,
    refetch,
  } = useQuery({
    ...unreadNotificationCountQuery(),
    enabled: loggedIn,
    refetchOnWindowFocus: true,
  });

  return {
    loggedIn,
    userId: session.me?.userId,
    counts,
    /** 방금 읽은 서버 값이다. 읽는 중 · 실패(앞 값이 남아 있어도)면 false — `hasNew`의 false가 "없음"인지 "모름"인지 가른다 */
    settled: loggedIn && isSuccess && !isFetching,
    hasNew: {
      audience: loggedIn && (counts?.hasNewAudience ?? false),
      host: loggedIn && (counts?.hasNewHost ?? false),
    },
    refetch,
  };
}
