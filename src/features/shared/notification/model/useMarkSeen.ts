'use client';

import { type QueryClient, useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import { seenNotificationsMutation } from '@/api/notification/mutations';
import { unreadNotificationCountQuery } from '@/api/notification/queries';
import type { NotificationBox, UnreadCount } from '@/api/notification/schema';

import { HAS_NEW_KEY } from './notification-kind';
import { NOTIFICATION_WRITE_SCOPE, READ_MUTATION_KEY } from './useReadNotifications';

/**
 * 이 탭이 PN-4로 보낸 창별 가장 큰 id(메모리만 — 새로고침하면 없다). 같은 id를 다시 보내지 않는 데와,
 * 다음에 열 때 어느 카드가 새 알림인지 가리는 데 쓴다(서버는 창에 새 알림이 있는지만 알려 준다). 실패하면 되돌린다
 */
const sentIds = new WeakMap<QueryClient, Map<string, number>>();
const keyOf = (userId: number, box: NotificationBox) => `${userId}:${box}`;

function sentOf(queryClient: QueryClient) {
  let sent = sentIds.get(queryClient);
  if (!sent) sentIds.set(queryClient, (sent = new Map()));
  return sent;
}

type SeenTarget = { userId: number; box: NotificationBox; id: number };

/**
 * PN-4 봤음 저장(붉은 점 끄기, Backend #1110). 사용자가 누른 동작이 아니라 실패해도 알리지 않는다 — 점이 남고 다음에 열 때 다시 보낸다.
 * 세션 상실은 인증 처리가 맡는다. 화면을 떠나도 캐시가 갱신되게 `useMutation` 옵션에서 처리한다
 */
export function useMarkSeen() {
  const queryClient = useQueryClient();
  const { mutateAsync } = useMutation({
    mutationKey: ['me', 'notifications', 'seen'],
    scope: NOTIFICATION_WRITE_SCOPE,
    // 끊겨도 화면을 다시 읽어 확인할 것이 없다
    meta: { rereadOnLost: false },
    mutationFn: ({ box, id }: SeenTarget, context) =>
      seenNotificationsMutation().mutationFn!({ box, lastNotificationId: id }, context),
    onMutate: ({ userId, box, id }) => {
      const sent = sentOf(queryClient);
      const before = sent.get(keyOf(userId, box));
      sent.set(keyOf(userId, box), id);
      return { before };
    },
    // eslint-disable-next-line no-restricted-syntax -- 보낸 기록 되돌리기는 화면이 사라져도 해야 한다
    onError: (_e, { userId, box, id }, ctx) => {
      const sent = sentOf(queryClient);
      // 그 뒤에 더 큰 id를 보냈으면 그 요청의 기록이다
      if (sent.get(keyOf(userId, box)) !== id) return;
      if (ctx?.before === undefined) sent.delete(keyOf(userId, box));
      else sent.set(keyOf(userId, box), ctx.before);
    },
    onSuccess: async (counts, { box }) => {
      const { queryKey } = unreadNotificationCountQuery();
      // 그 전에 떠난 GN-2가 늦게 와서 덮지 않게
      await queryClient.cancelQueries({ queryKey, exact: true });
      const reading = queryClient.isMutating({ mutationKey: READ_MUTATION_KEY }) > 0;
      // 읽음(PN-3)이 뒤에 기다리면 이 응답의 수는 그 전 값이다 — 낙관 표시를 덮지 않고 이 창의 점만 바꾼다
      queryClient.setQueryData<UnreadCount>(queryKey, (now) =>
        reading && now
          ? { ...now, [HAS_NEW_KEY[box]]: now[HAS_NEW_KEY[box]] && counts[HAS_NEW_KEY[box]] }
          : counts,
      );
    },
  });

  /** 그 창에서 이 탭이 본 것으로 남긴 가장 큰 id */
  const seenId = useCallback(
    (userId: number, box: NotificationBox) => sentOf(queryClient).get(keyOf(userId, box)) ?? 0,
    [queryClient],
  );
  /** 그 창에서 `id`까지 봤다고 남긴다. 이미 보낸 id 이하면 보내지 않는다 */
  const markSeen = useCallback(
    async (userId: number, box: NotificationBox, id: number) => {
      if (id <= seenId(userId, box)) return;
      try {
        await mutateAsync({ userId, box, id });
      } catch {
        // 조용히 넘긴다(위 설명) — 로그는 전역 `MutationCache`가 남긴다
      }
    },
    [mutateAsync, seenId],
  );
  return { seenId, markSeen };
}
