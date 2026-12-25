'use client';

import { useCallback, useState } from 'react';

import { isEventCanceled } from '@/api/event/schema';
import { useEventScope } from '@/features/hosting/shared/model/useEventScope';

import { guestsNoticeOf } from './guest-rules';

/**
 * 제목 아래 노란 안내(끝난 공연 · 구매자 정보 가림 — GUI `2507:12008`, #614). 가림은 목록 값으로만 알 수 있어(#447) 보고 있는 탭이
 * `onMasked`로 알린다. 가림은 공연 단위라 한 번 알려지면 다른 탭으로 옮겨도 남고, 공연이나 역할이 바뀌면 버린다
 */
export function useGuestsNotice(eventId: string) {
  const { event, role, readOnlyReason } = useEventScope(eventId);
  const key = `${eventId}:${role ?? ''}`;
  const [maskedKey, setMaskedKey] = useState<string | null>(null);
  const onMasked = useCallback(() => setMaskedKey(key), [key]);
  const masked = maskedKey === key;
  return {
    notice: guestsNoticeOf({
      ended: readOnlyReason === 'ended',
      canceled: isEventCanceled(event),
      masked,
    }),
    /** 탭에 넘긴다 — 한 탭에서 가림을 보면 다른 탭의 검색 안내도 맞춘다 */
    mask: { masked, onMasked },
  };
}
