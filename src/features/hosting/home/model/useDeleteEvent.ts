'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import { toastError } from '@/api/error-toast';
import { deleteEventMutation } from '@/api/event/mutations';
import { MY_EVENTS_KEY } from '@/api/event/queries';
import type { EventStatus } from '@/api/event/schema';
import { handleError } from '@/api/handle-error';
import { applyDeleted } from '@/features/hosting/shared/model/event-cache';
import { canDeleteEvent } from '@/features/hosting/shared/model/event-scope';
import type { ActorRole } from '@/features/shared/permission/model/can';

/** 삭제 결과 — 성공 `true` · 막힘(`Event_400_19`, 목록을 다시 읽음) `'blocked'` · 그 밖 실패 `false` */
export type DeleteEventResult = boolean | 'blocked';

/**
 * 공연 삭제(DE-9, plan P11) — 공연준비 홈 준비중 공연 카드의 ⋮(P10a 자리). 확인 팝업은 V.
 * 준비중 공연 + 매니저 이상만(`canDeleteEvent`) — 아니면 요청하지 않는다. 성공하면 GE-1·GH-1을 무효화하고 그 공연의 관리 캐시를 버린다.
 * `Event_400_19`(준비중 아님 — 그사이 등록됨) → 서버 문구 토스트 + GE-1을 다시 읽고 `'blocked'` — 다시 읽은 목록이 답이라 확인 창은 닫는다
 * (patterns §6 · `useDeleteHost`와 같다. `false`면 창이 낡은 공연으로 열린 채 같은 400을 반복한다).
 * 그 밖은 공용 토스트(handleError) + `false`(창은 열린 채).
 */
export function useDeleteEvent() {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    ...deleteEventMutation(),
    onSuccess: (_, eventId) => applyDeleted(queryClient, eventId),
  });

  /** 지웠으면 `true`. 지울 수 없는 공연·다른 삭제 중이면 요청하지 않고 `false` */
  const deleteEvent = useCallback(
    async (event: {
      eventId: number;
      status: EventStatus;
      myRole: ActorRole | null;
    }): Promise<DeleteEventResult> => {
      if (!canDeleteEvent(event) || mutation.isPending) return false;
      try {
        await mutation.mutateAsync(event.eventId);
        return true;
      } catch (e) {
        let result: DeleteEventResult = false;
        handleError(e, {
          Event_400_19: (error) => {
            toastError(error);
            void queryClient.invalidateQueries({ queryKey: MY_EVENTS_KEY });
            result = 'blocked';
          },
        });
        return result;
      }
    },
    [mutation, queryClient],
  );

  return {
    deleteEvent,
    /** 지우는 중인 공연 id */
    deletingId: mutation.isPending ? (mutation.variables ?? null) : null,
  };
}
