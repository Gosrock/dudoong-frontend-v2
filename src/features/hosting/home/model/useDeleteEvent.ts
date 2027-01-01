'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef } from 'react';

import { toastError } from '@/api/error-toast';
import { isForbidden } from '@/api/errors';
import { deleteEventMutation } from '@/api/event/mutations';
import { MY_EVENTS_KEY } from '@/api/event/queries';
import type { EventStatus } from '@/api/event/schema';
import { handleError } from '@/api/handle-error';
import { applyDeleted } from '@/features/hosting/shared/model/event-cache';
import { canDeleteEvent } from '@/features/hosting/shared/model/event-scope';
import type { ActorRole } from '@/features/shared/permission/model/can';

/** 삭제 결과 — 성공 `true` · 막힘(`Event_400_19`, 목록을 다시 읽음) `'blocked'` · 이미 없는 공연(`Event_404_1`, 목록에서 뺌) `'missing'` · 그새 내 역할이 바뀜(403, 목록을 다시 읽음) `'reread'` · 그 밖 실패 `false` */
export type DeleteEventResult = boolean | 'blocked' | 'missing' | 'reread';

/**
 * 공연 삭제(DE-9, plan P11) — 공연준비 홈 준비중 공연 카드의 ⋮(P10a 자리). 확인 팝업은 V.
 * 준비중 공연 + 매니저 이상만(`canDeleteEvent`) — 아니면 요청하지 않는다. 성공하면 GE-1·GH-1을 무효화하고 그 공연의 관리 캐시를 버린다.
 * `Event_400_19`(준비중 아님 — 그사이 등록됨) → 서버 문구 토스트 + GE-1을 다시 읽고 `'blocked'` — 다시 읽은 목록이 답이라 확인 창은 닫는다
 * (patterns §6 · `useDeleteHost`와 같다. `false`면 창이 낡은 공연으로 열린 채 같은 400을 반복한다).
 * `Event_404_1`(다른 곳에서 먼저 지움, #809) → 서버 문구 토스트 + 성공과 같게 목록에서 빼고 `'missing'`(창 닫음).
 * 그 밖은 공용 토스트(handleError) + `false`(창은 열린 채).
 */
export function useDeleteEvent() {
  const queryClient = useQueryClient();
  // `isPending`은 다시 그린 뒤에야 바뀐다 — 더블클릭은 ref로 막는다(#808)
  const inflight = useRef(false);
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
      if (!canDeleteEvent(event) || inflight.current) return false;
      inflight.current = true;
      try {
        await mutation.mutateAsync(event.eventId);
        return true;
      } catch (e) {
        let result: DeleteEventResult = false;
        if (isForbidden(e)) {
          toastError(e);
          void queryClient.invalidateQueries({ queryKey: MY_EVENTS_KEY });
          return 'reread';
        }
        handleError(e, {
          Event_400_19: (error) => {
            toastError(error);
            void queryClient.invalidateQueries({ queryKey: MY_EVENTS_KEY });
            result = 'blocked';
          },
          Event_404_1: (error) => {
            toastError(error);
            applyDeleted(queryClient, event.eventId);
            result = 'missing';
          },
        });
        return result;
      } finally {
        inflight.current = false;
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
