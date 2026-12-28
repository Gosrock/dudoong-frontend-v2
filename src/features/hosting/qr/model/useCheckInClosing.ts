'use client';

import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useEffect } from 'react';

import { eventManageQuery } from '@/api/event/queries';
import { invalidateEventStatus } from '@/features/hosting/shared/model/event-cache';
import {
  checkInClosingMessage,
  checkInClosingOf,
} from '@/features/hosting/shared/model/qr-check-in-rules';
import { useEventScope } from '@/features/hosting/shared/model/useEventScope';
import { useNowMinute } from '@/ui/hooks/useNowMinute';

/**
 * 체크인 마감 임박 안내(#769). 보일 때만 문구를 돌려준다. 매 분 다시 계산하므로 말단에서 쓴다. UI 동작은 없다.
 * 마감 시각이 지나면 공연 상태(GE-3)를 한 번 다시 읽는다 — 닫혔으면 화면이 "지난 공연"으로 바뀐다
 */
export function useCheckInClosing(eventId: string) {
  const { event, isManager } = useEventScope(eventId);
  const { dataUpdatedAt } = useSuspenseQuery(eventManageQuery(eventId));
  const queryClient = useQueryClient();
  const now = useNowMinute();
  const closing = now && checkInClosingOf(event, new Date(dataUpdatedAt), now);

  const recheck = closing?.kind === 'passed' && now !== null && now >= closing.recheckAt;
  useEffect(() => {
    if (recheck) void invalidateEventStatus(queryClient, eventId);
  }, [recheck, queryClient, eventId]);

  if (!now || closing?.kind !== 'soon') return null;
  return {
    message: checkInClosingMessage(closing.closesAt, now, isManager),
    canEditEndAt: isManager,
  };
}
