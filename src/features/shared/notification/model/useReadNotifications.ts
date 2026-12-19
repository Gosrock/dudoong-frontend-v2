'use client';

import { type InfiniteData, useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import { handleError } from '@/api/handle-error';
import { newApprovedTicketsQuery } from '@/api/my-ticket/queries';
import { readNotificationsMutation } from '@/api/notification/mutations';
import {
  NOTIFICATIONS_INFINITE_KEY,
  unreadNotificationCountQuery,
} from '@/api/notification/queries';
import { type NotificationPage, READ_IDS_MAX, type UnreadCount } from '@/api/notification/schema';

import {
  affectsTicketNotice,
  chunkReadIds,
  readRequestOf,
  type ReadTarget,
  readTargetIncludes,
} from './notification-kind';

type InboxData = InfiniteData<NotificationPage>;

/** 이 요청이 안 읽음 → 읽음으로 바꾼 행(실패하면 이것만 되돌린다)과 그중 티켓탭 공지 바를 푸는 알림(승인·거절)이 있었는지 */
type ReadContext = { changedIds: number[]; ticketNotice: boolean };

function setRead(data: InboxData | undefined, ids: Set<number>, isRead: boolean) {
  if (!data) return data;
  return {
    ...data,
    pages: data.pages.map((page) => ({
      ...page,
      content: page.content.map((n) => (ids.has(n.notificationId) ? { ...n, isRead } : n)),
    })),
  };
}

/**
 * PN-3 읽음(단건·전체). 알림함 행과 벨이 같이 쓴다(patterns §21).
 *
 * - 행의 읽음 표시는 **낙관적으로** 바꾸고, 실패하면 이 요청이 바꾼 행만 되돌린다(실패 토스트는 공용 — handleError)
 * - 벨(GN-2)은 응답 `unreadCount`로 바로 채운다 — 행 수로 차감을 추정하지 않는다(다른 페이지·다른 기기의 알림이 있다)
 * - 승인·거절 알림(`ORDER_APPROVED`·`ORDER_REFUSED`)을 읽었거나 전체 읽음이면 티켓탭 공지 바(G11/T-3)를 다시 읽는다 — 그 알림을 읽으면 승인 띠·거절 띠가 풀린다(#208)
 * - 같은 `scope`로 묶어 하나씩 보낸다 — 나중 응답의 `unreadCount`가 언제나 더 최신이다
 * - 캐시 반영은 `useMutation` 옵션에 둔다 — 알림을 누르고 바로 다른 화면으로 가도(언마운트) 벨·공지 바가 갱신된다
 * - `readSeen(ids)` — 창을 열어 본 안 읽은 알림(GUI #375 "창 열면 모든 새 알림 읽음"). 100개씩 나눠 보내고, 실패해도 토스트를
 *   띄우지 않는다(사용자가 누른 일이 아니다 — 행만 되돌리고 다음에 열 때 다시)
 */
export function useReadNotifications() {
  const queryClient = useQueryClient();
  const bellKey = unreadNotificationCountQuery().queryKey;

  const { mutateAsync, isPending } = useMutation({
    mutationKey: ['me', 'notifications', 'read'],
    scope: { id: 'notifications-read' },
    mutationFn: (target: ReadTarget, context) =>
      readNotificationsMutation().mutationFn!(readRequestOf(target), context),
    onMutate: async (target): Promise<ReadContext> => {
      await queryClient.cancelQueries({ queryKey: NOTIFICATIONS_INFINITE_KEY });
      const changed = new Set<number>();
      let ticketNotice = false;
      for (const [, data] of queryClient.getQueriesData<InboxData>({
        queryKey: NOTIFICATIONS_INFINITE_KEY,
      })) {
        for (const n of data?.pages.flatMap((p) => p.content) ?? []) {
          if (n.isRead || !readTargetIncludes(target, n.notificationId)) continue;
          changed.add(n.notificationId);
          if (affectsTicketNotice(n.type)) ticketNotice = true;
        }
      }
      if (changed.size > 0) {
        queryClient.setQueriesData<InboxData>({ queryKey: NOTIFICATIONS_INFINITE_KEY }, (d) =>
          setRead(d, changed, true),
        );
      }
      return { changedIds: [...changed], ticketNotice };
    },
    // eslint-disable-next-line no-restricted-syntax -- 낙관 갱신 되돌리기는 화면이 사라져도 해야 한다
    onError: (_e, _target, ctx) => {
      if (!ctx || ctx.changedIds.length === 0) return;
      const ids = new Set(ctx.changedIds);
      queryClient.setQueriesData<InboxData>({ queryKey: NOTIFICATIONS_INFINITE_KEY }, (d) =>
        setRead(d, ids, false),
      );
    },
    onSuccess: async (result, target, ctx) => {
      // 그 전에 떠난 GN-2가 늦게 와서 덮지 않게
      await queryClient.cancelQueries({ queryKey: bellKey, exact: true });
      queryClient.setQueryData<UnreadCount>(bellKey, { count: result.unreadCount });
      if (target === 'all' || ctx?.ticketNotice) {
        void queryClient.invalidateQueries({
          queryKey: newApprovedTicketsQuery().queryKey,
          exact: true,
        });
      }
    },
  });

  const send = useCallback(
    async (target: ReadTarget, silent = false) => {
      try {
        await mutateAsync(target);
      } catch (e) {
        if (!silent) handleError(e);
      }
    },
    [mutateAsync],
  );
  /** 한 건 읽음 — 목록에서 누른 알림 */
  const read = useCallback((id: number) => void send(id), [send]);
  /** 모두 읽음 */
  const readAll = useCallback(() => void send('all'), [send]);
  /** 창에서 본 안 읽은 알림 — 100개씩, 조용히 */
  const readSeen = useCallback(
    (ids: readonly number[]) => {
      for (const chunk of chunkReadIds(ids, READ_IDS_MAX)) void send(chunk, true);
    },
    [send],
  );
  /** 고른 여러 건(알림함 [모두 읽음] — 그 창의 불러온 안 읽은 알림) — 100개씩, 실패하면 공용 토스트 */
  const readMany = useCallback(
    (ids: readonly number[]) => {
      for (const chunk of chunkReadIds(ids, READ_IDS_MAX)) void send(chunk);
    },
    [send],
  );

  return { read, readAll, readSeen, readMany, isPending };
}
