'use client';

import { useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';

import { notificationsQuery } from '@/api/notification/queries';
import type { NotificationBox, NotificationSort } from '@/api/notification/schema';
import { flattenPages, type PageParams } from '@/api/shared/page';

import {
  boxOfTab,
  NOTIFICATION_TABS,
  type NotificationTab,
  notificationTabSearch,
  type NotificationView,
  parseNotificationTab,
  toNotificationView,
} from './notification-kind';
import { useMarkSeen } from './useMarkSeen';
import { useNewNotifications } from './useNewNotifications';
import { useReadNotifications } from './useReadNotifications';

type TabState = readonly [tab: NotificationTab, setTab: (next: NotificationTab) => void];

/** 창을 주소에 남긴다 — 서버를 다시 부르지 않는 얕은 교체(첫 인자 `null`, patterns §13). 알림을 누르고 돌아와도 그 창 */
function replaceTab(tab: NotificationTab) {
  const { pathname, search, hash } = window.location;
  const next = notificationTabSearch(tab, search);
  if (next === search) return;
  window.history.replaceState(null, '', `${pathname}${next}${hash}`);
}

/**
 * 고른 창. 주소가 정본이지만 Next는 `replaceState` 뒤의 주소를 트랜지션으로 늦게 준다 — 그 값만 쓰면 새 창을 읽는 동안
 * 탭이 안 눌린 것처럼 앞 창에 멈춘다(`useDeferredValue`도 트랜지션 안에서는 미루지 않는다). 그래서 누른 창을 바로 상태로 들고,
 * 주소가 달라지면(뒤로 가기 · 벨 링크) 주소를 따른다.
 */
function useUrlTab(): TabState {
  const urlTab = parseNotificationTab(useSearchParams());
  const [tab, setTabState] = useState(urlTab);
  const [seenUrlTab, setSeenUrlTab] = useState(urlTab);
  if (urlTab !== seenUrlTab) {
    setSeenUrlTab(urlTab);
    setTabState(urlTab);
  }
  const setTab = useCallback((next: NotificationTab) => {
    setTabState(next);
    replaceTab(next);
  }, []);
  return [tab, setTab];
}

/** 알림함 정렬 메뉴(GUI `1047:4070` SortButton "최신순") — GN-1 `sort`(Api 2.5.28) */
export const NOTIFICATION_SORT_OPTIONS = [
  { value: 'LATEST', label: '최신순' },
  { value: 'OLDEST', label: '오래된순' },
] as const satisfies readonly { value: NotificationSort; label: string }[];

/** 한 줄 + 붉은 점. 진하게 · 흐리게는 `isRead`가 정한다(누르거나 [모두 읽음]을 누르면 바로 흐려진다 — #535) */
export type InboxItem = NotificationView & {
  /** 새 알림(붉은 점) — 안 읽었고 이번에 열기 전까지 본 적 없다(#718). 읽으면 점도 바로 빠진다 */
  isNew: boolean;
};

/** 창별 기준 — 안 읽은 알림 중 이 id보다 뒤에 온 것에 붉은 점. 아직 정하지 않은 창은 없다 */
type NewAfter = Partial<Record<NotificationBox, number>>;

/**
 * 이번 방문의 붉은 점 기준. 창을 처음 보여 줄 때 한 번 정하고 방문 동안 그대로 쓴다 — 보여 주면 바로 본 것으로 남기지만(PN-4)
 * 카드의 점은 다음에 열 때 사라진다. 방문 중에 새로 온 알림은 기준보다 뒤라 점이 붙는다. 회원이 바뀌면 다시 정한다.
 * `next`가 `undefined`면 아직 정할 수 없다(GN-2 · 목록을 읽는 중)
 */
function useNewAfter(
  userId: number | undefined,
  box: NotificationBox,
  next: () => number | undefined,
) {
  const [visit, setVisit] = useState<{ userId: typeof userId; after: NewAfter }>({
    userId,
    after: {},
  });
  const after = visit.userId === userId ? visit.after : {};
  if (after[box] !== undefined) return after[box];
  const decided = next();
  if (decided !== undefined) setVisit({ userId, after: { ...after, [box]: decided } });
  return decided;
}

/**
 * 알림함(`/mypage/notifications`, plan P9b · GUI #375 · #376). 보호 화면이라 `<AsyncBoundary>` 안에서 GN-1을 무한 쿼리로 읽는다.
 * 관객과 호스팅 센터가 같은 알림함을 쓴다.
 *
 * - **창(관객 / 호스트) · 정렬**: GN-1 `box` · `sort`(Api 2.5.28 — 이슈 #578)로 따로 읽는다. 창은 주소 `?tab=host`(관객은 기본), 정렬은
 *   화면 상태다. 바꾸면 탭 · 정렬 글자는 바로 바뀌고, 목록은 읽힐 때까지(`useDeferredValue`) 화면 전체가 멈춤 표시로 빠지지 않는다 —
 *   창을 바꾸면 `switchingTab`(목록 자리만 로딩), 정렬만 바꾸면 앞 목록을 그대로 둔다(`sorting`)
 * - **붉은 점과 읽음은 다르다**(#718): 창을 열면 그 창을 본 것으로 서버에 남겨(PN-4, `useMarkSeen`) 벨 · 탭 점이 빠지고, 카드의 점은 이번 방문 동안 남는다.
 *   읽음(회색)은 누르거나 [모두 읽음]을 눌러야 한다
 * - **다른 창 빨간 점**: 그 창에 새 알림이 있음(`useNewNotifications`)
 * - **[모두 읽음]을 누를 수 있는지**: GN-2 창별 수. 아직 안 불러온 알림도 센다
 * - **[모두 읽음]**(#535 · #536): `readAllInTab()` — PN-3 `{readAll: true, box}`로 그 창 전체(안 불러온 페이지까지)
 * - 다음 페이지 실패는 기존 행을 지우지 않고 `nextPageFailed` + `fetchNext()`로 다시(전역 토스트 없음)
 * - `open(id)` — 알림을 누를 때. 안 읽은 알림만 PN-3 단건(이동은 V가 `href`로)
 */
export function useNotificationInbox(params: PageParams = {}) {
  return useInbox(useUrlTab(), params);
}

/** PC 벨 팝오버의 알림함(#721) — 페이지와 같고, 창을 주소에 쓰지 않는다. 열 때마다 관객 창부터 */
export function useNotificationPopoverInbox() {
  return useInbox(useState<NotificationTab>('audience'), {});
}

export type NotificationInbox = ReturnType<typeof useInbox>;

function useInbox([tab, setTabState]: TabState, params: PageParams) {
  const [sort, setSort] = useState<NotificationSort>('LATEST');
  const listTab = useDeferredValue(tab);
  const listSort = useDeferredValue(sort);
  const q = useSuspenseInfiniteQuery(
    notificationsQuery({ ...params, box: boxOfTab(listTab), sort: listSort }),
  );
  const { userId, counts, settled, hasNew, refetch } = useNewNotifications();
  const { seenId, markSeen } = useMarkSeen();
  const { read, readBox } = useReadNotifications();
  const switchingTab = listTab !== tab;

  // 새 창의 목록은 지금 읽는데 GN-2가 열 때 값이면, 그 사이 온 알림을 새것으로 가리지 못한 채 본 것으로 남긴다 — 같이 다시 읽는다
  const setTab = useCallback(
    (next: NotificationTab) => {
      setTabState(next);
      void refetch();
    },
    [setTabState, refetch],
  );

  const listBox = boxOfTab(listTab);
  const rows = useMemo(() => flattenPages(q.data, (n) => n.notificationId), [q.data]);
  const latestId = rows.reduce((max, n) => Math.max(max, n.notificationId), 0);
  // 서버는 "이 창에 새 알림이 있는지"만 준다 — PN-4를 보내기 전 값이어야 하므로 GN-2를 읽은 뒤에 기준을 잡고, 그다음에 보낸다(못 읽었으면 보내지 않는다 — 점을 못 본 채 꺼지지 않게).
  // 새 알림이 있으면 이 탭이 마지막으로 본 것보다 뒤(본 기록이 없으면 안 읽은 것 모두), 없으면 지금 최신보다 뒤에 올 것만.
  // 오래된순으로 처음 본 창은 최신 id를 몰라 점을 붙이지 않는다
  const newAfter = useNewAfter(userId, listBox, () => {
    if (userId === undefined || !settled || q.isFetching || latestId === 0) return undefined;
    if (hasNew[listTab]) return seenId(userId, listBox);
    return listSort === 'LATEST' ? latestId : Infinity;
  });

  const items: InboxItem[] = useMemo(
    () =>
      rows.map((n) => ({
        ...toNotificationView(n),
        isNew: newAfter !== undefined && !n.isRead && n.notificationId > newAfter,
      })),
    [rows, newAfter],
  );

  // 보여 준 알림까지 본 것으로 남긴다 — 오래된순이면 아직 안 불러온 새 알림은 본 것이 아니라 점이 남는다. 숨은 화면(Activity)에서는 effect가 돌지 않는다
  const ready = newAfter !== undefined;
  useEffect(() => {
    if (ready && userId !== undefined && latestId > 0) void markSeen(userId, listBox, latestId);
  }, [ready, userId, listBox, latestId, markSeen]);

  const tabs = NOTIFICATION_TABS.map((t) => ({
    ...t,
    /** 다른 창의 붉은 점 — 지금 창은 보고 있으니 없다 */
    hasNew: t.key !== tab && hasNew[t.key],
  }));
  // GN-2를 못 읽었거나 그 뒤에 온 알림이면 불러온 행으로도 본다
  const hasUnreadInTab =
    (counts?.[tab] ?? 0) > 0 || (!switchingTab && items.some((i) => !i.isRead));

  const readAllInTab = useCallback(() => {
    if (hasUnreadInTab) readBox(boxOfTab(tab));
  }, [hasUnreadInTab, readBox, tab]);

  const { hasNextPage, isFetchingNextPage, fetchNextPage } = q;
  const fetchNext = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const open = useCallback(
    (id: number) => {
      const item = items.find((i) => i.id === id);
      if (item && !item.isRead) read(id);
    },
    [items, read],
  );

  return {
    tab,
    tabs,
    setTab,
    sort,
    setSort,
    sortOptions: NOTIFICATION_SORT_OPTIONS,
    /** 창을 바꾸고 그 창의 목록을 아직 읽는 중 — `items`는 앞 창의 것이라 그리지 않는다 */
    switchingTab,
    /** 정렬을 바꾸고 다시 읽는 중 — `items`는 앞 정렬 그대로 */
    sorting: !switchingTab && listSort !== sort,
    items,
    /** 이 창에 알림이 없다 */
    empty: !switchingTab && items.length === 0,
    hasNext: hasNextPage,
    isFetchingNext: isFetchingNextPage,
    nextPageFailed: q.isFetchNextPageError,
    fetchNext,
    open,
    /** 이 창에 안 읽은 알림이 있다 — [모두 읽음]을 누를 수 있다 */
    hasUnreadInTab,
    readAllInTab,
  };
}
