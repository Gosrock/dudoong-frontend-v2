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
import type {
  Notification,
  NotificationBox,
  NotificationPage,
  UnreadCount,
} from '@/api/notification/schema';

import {
  affectsTicketNotice,
  countsAfterRead,
  countsWithoutBox,
  readRequestOf,
  type ReadTarget,
  readTargetIncludes,
} from './notification-kind';

type InboxData = InfiniteData<NotificationPage>;

type ReadContext = {
  /** 이 요청이 안 읽음 → 읽음으로 바꾼 행 — 실패하면 이것만 되돌린다 */
  changedIds: number[];
  /** 한 건 읽음에서 그 알림의 창 */
  readBox: Notification['box'] | null;
  /** 바꾼 행 중 티켓탭 공지 바를 푸는 알림(승인·거절)이 있었는지 */
  ticketNotice: boolean;
  /** 창 전체 읽음의 낙관 표시 전 안 읽은 수 */
  prevCounts: UnreadCount | undefined;
};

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

/** PN-3 · PN-4 공용 — 하나씩 보내야 나중 응답이 언제나 더 최신이다 */
export const NOTIFICATION_WRITE_SCOPE = { id: 'notifications-read' };
export const READ_MUTATION_KEY = ['me', 'notifications', 'read'] as const;

/**
 * PN-3 읽음(한 건 · 창 전체). 알림함 행과 벨이 같이 쓴다(patterns §21).
 *
 * - 행의 읽음 표시와 창 전체 읽음의 안 읽은 수는 **낙관적으로** 바꾸고, 실패하면 이 요청이 바꾼 것만 되돌린다(실패 토스트는 공용 — handleError).
 *   행은 불러온 모든 목록(창 · 정렬별 캐시)에서 함께 바뀐다
 * - 성공하면 GN-2(벨 · 창별 점)를 응답 `unreadCount`로 바로 채운다(`countsAfterRead`) — 행 수로 차감을 추정하지 않는다
 * - `readBox(box)` — [모두 읽음] `{readAll: true, box}`(Api 2.5.28 — 이슈 #578). 아직 안 불러온 알림까지 그 창만 읽는다
 * - 승인·거절 알림(`ORDER_APPROVED`·`ORDER_REFUSED`)을 읽었거나 관객 창을 모두 읽었으면 티켓탭 공지 바(G11/T-3)를 다시 읽는다 — 그 알림을 읽으면 승인 띠·거절 띠가 풀린다(#208)
 * - 봤음(PN-4, `useMarkSeen`)과 같은 `scope`로 묶어 하나씩 보낸다 — 나중 응답의 `unreadCount`가 언제나 더 최신이다
 * - 캐시 반영은 `useMutation` 옵션에 둔다 — 알림을 누르고 바로 다른 화면으로 가도(언마운트) 벨·공지 바가 갱신된다
 */
export function useReadNotifications() {
  const queryClient = useQueryClient();
  const bellKey = unreadNotificationCountQuery().queryKey;

  const { mutateAsync, isPending } = useMutation({
    mutationKey: READ_MUTATION_KEY,
    scope: NOTIFICATION_WRITE_SCOPE,
    mutationFn: (target: ReadTarget, context) =>
      readNotificationsMutation().mutationFn!(readRequestOf(target), context),
    onMutate: async (target): Promise<ReadContext> => {
      await queryClient.cancelQueries({ queryKey: NOTIFICATIONS_INFINITE_KEY });
      const prevCounts = queryClient.getQueryData<UnreadCount>(bellKey);
      if (typeof target !== 'number' && prevCounts) {
        await queryClient.cancelQueries({ queryKey: bellKey, exact: true });
        queryClient.setQueryData<UnreadCount>(bellKey, countsWithoutBox(prevCounts, target.box));
      }
      const changed = new Set<number>();
      let ticketNotice = false;
      let readBox: ReadContext['readBox'] = null;
      for (const [, data] of queryClient.getQueriesData<InboxData>({
        queryKey: NOTIFICATIONS_INFINITE_KEY,
      })) {
        for (const n of data?.pages.flatMap((p) => p.content) ?? []) {
          if (n.isRead || !readTargetIncludes(target, n)) continue;
          changed.add(n.notificationId);
          readBox = n.box;
          if (affectsTicketNotice(n.type)) ticketNotice = true;
        }
      }
      if (changed.size > 0) {
        queryClient.setQueriesData<InboxData>({ queryKey: NOTIFICATIONS_INFINITE_KEY }, (d) =>
          setRead(d, changed, true),
        );
      }
      return { changedIds: [...changed], readBox, ticketNotice, prevCounts };
    },
    // eslint-disable-next-line no-restricted-syntax -- 낙관 갱신 되돌리기는 화면이 사라져도 해야 한다
    onError: (_e, target, ctx) => {
      if (!ctx) return;
      if (typeof target !== 'number' && ctx.prevCounts) {
        queryClient.setQueryData<UnreadCount>(bellKey, ctx.prevCounts);
        // 그 사이 봤음(PN-4)이 끝났으면 되돌린 점이 옛 값이다
        void queryClient.invalidateQueries({ queryKey: bellKey, exact: true });
      }
      if (ctx.changedIds.length === 0) return;
      const ids = new Set(ctx.changedIds);
      queryClient.setQueriesData<InboxData>({ queryKey: NOTIFICATIONS_INFINITE_KEY }, (d) =>
        setRead(d, ids, false),
      );
    },
    onSuccess: async (result, target, ctx) => {
      // 그 전에 떠난 GN-2가 늦게 와서 덮지 않게
      await queryClient.cancelQueries({ queryKey: bellKey, exact: true });
      const counts = countsAfterRead(
        target,
        ctx?.readBox ?? null,
        result.unreadCount,
        queryClient.getQueryData<UnreadCount>(bellKey),
      );
      if (counts) queryClient.setQueryData<UnreadCount>(bellKey, counts);
      else void queryClient.invalidateQueries({ queryKey: bellKey, exact: true });
      const readAudience = typeof target !== 'number' && target.box === 'AUDIENCE';
      if (readAudience || ctx?.ticketNotice) {
        void queryClient.invalidateQueries({
          queryKey: newApprovedTicketsQuery().queryKey,
          exact: true,
        });
      }
    },
  });

  const send = useCallback(
    async (target: ReadTarget) => {
      try {
        await mutateAsync(target);
      } catch (e) {
        handleError(e);
      }
    },
    [mutateAsync],
  );
  /** 한 건 읽음 — 목록에서 누른 알림 */
  const read = useCallback((id: number) => void send(id), [send]);
  /** 창 전체 읽음 — [모두 읽음] */
  const readBox = useCallback((box: NotificationBox) => void send({ box }), [send]);

  return { read, readBox, isPending };
}
