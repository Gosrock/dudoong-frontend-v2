'use client';

import { useQuery, useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { useCallback, useDeferredValue, useMemo, useState } from 'react';

import { notificationsQuery, unreadNotificationCountQuery } from '@/api/notification/queries';
import type { NotificationSort } from '@/api/notification/schema';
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
import { useReadNotifications } from './useReadNotifications';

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
function useInboxTab() {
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
  return [tab, setTab] as const;
}

/** 알림함 정렬 메뉴(GUI `1047:4070` SortButton "최신순") — GN-1 `sort`(Api 2.5.28) */
export const NOTIFICATION_SORT_OPTIONS = [
  { value: 'LATEST', label: '최신순' },
  { value: 'OLDEST', label: '오래된순' },
] as const satisfies readonly { value: NotificationSort; label: string }[];

/** 한 줄 + "새 알림"으로 보일지 */
export type InboxItem = NotificationView & {
  /** 안 읽은 알림(진하게). 누르거나 [모두 읽음]을 누르면 바로 흐려진다(#535 — 옛: 창을 연 방문 동안 진하게) */
  isNew: boolean;
};

/**
 * 알림함(`/mypage/notifications`, plan P9b · GUI #375 · #376). 보호 화면이라 `<AsyncBoundary>` 안에서 GN-1을 무한 쿼리로 읽는다.
 * 관객과 호스팅 센터가 같은 알림함을 쓴다.
 *
 * - **창(관객 / 호스트) · 정렬**: GN-1 `box` · `sort`(Api 2.5.28 — 이슈 #578)로 따로 읽는다. 창은 주소 `?tab=host`(관객은 기본), 정렬은
 *   화면 상태다. 바꾸면 탭 · 정렬 글자는 바로 바뀌고, 목록은 읽힐 때까지(`useDeferredValue`) 화면 전체가 멈춤 표시로 빠지지 않는다 —
 *   창을 바꾸면 `switchingTab`(목록 자리만 로딩), 정렬만 바꾸면 앞 목록을 그대로 둔다(`sorting`)
 * - **다른 창 빨간 점 · [모두 읽음]을 누를 수 있는지**: GN-2 창별 수. 아직 안 불러온 알림도 센다
 * - **[모두 읽음]**(#535 · #536): `readAllInTab()` — PN-3 `{readAll: true, box}`로 그 창 전체(안 불러온 페이지까지)
 * - 다음 페이지 실패는 기존 행을 지우지 않고 `nextPageFailed` + `fetchNext()`로 다시(전역 토스트 없음)
 * - `open(id)` — 알림을 누를 때. 안 읽은 알림만 PN-3 단건(이동은 V가 `href`로)
 */
export function useNotificationInbox(params: PageParams = {}) {
  const [tab, setTab] = useInboxTab();
  const [sort, setSort] = useState<NotificationSort>('LATEST');
  const listTab = useDeferredValue(tab);
  const listSort = useDeferredValue(sort);
  const q = useSuspenseInfiniteQuery(
    notificationsQuery({ ...params, box: boxOfTab(listTab), sort: listSort }),
  );
  const { data: unread } = useQuery(unreadNotificationCountQuery());
  const { read, readBox } = useReadNotifications();
  const switchingTab = listTab !== tab;

  const items: InboxItem[] = useMemo(
    () =>
      flattenPages(q.data, (n) => n.notificationId).map((n) => ({
        ...toNotificationView(n),
        isNew: !n.isRead,
      })),
    [q.data],
  );

  const tabs = useMemo(
    () =>
      NOTIFICATION_TABS.map((t) => ({
        ...t,
        hasUnread: t.key !== tab && (unread?.[t.key] ?? 0) > 0,
      })),
    [unread, tab],
  );
  // GN-2를 못 읽었거나 그 뒤에 온 알림이면 불러온 행으로도 본다
  const hasUnreadInTab =
    (unread?.[tab] ?? 0) > 0 || (!switchingTab && items.some((i) => !i.isRead));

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
