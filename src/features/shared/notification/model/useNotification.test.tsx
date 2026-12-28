import {
  type QueryClient,
  QueryClientProvider,
  useQuery,
  useSuspenseInfiniteQuery,
} from '@tanstack/react-query';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { delay, http } from 'msw';
import { type ReactNode, StrictMode, Suspense } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  NEW_APPROVED_ORDER_UUID,
  resetTicketStore,
  setUnreadRefused,
} from '@/api/__mocks__/fixtures/my-ticket';
import {
  addNotification,
  markNotificationUnread,
  NOTIFICATION_ID,
  readNotifications,
  resetNotificationStore,
  seeNotifications,
} from '@/api/__mocks__/fixtures/notification';
import { notificationHandlers } from '@/api/__mocks__/notification.handlers';
import { errors } from '@/api/__mocks__/respond';
import { server } from '@/api/__mocks__/server';
import { newApprovedTicketsQuery } from '@/api/my-ticket/queries';
import { notificationsQuery, unreadNotificationCountQuery } from '@/api/notification/queries';
import { shouldToastQueryError } from '@/api/query-client';
import { errorToast } from '@/test/error-toast';
import { installLoggedInFetch } from '@/test/login-fetch';
import { createTestQueryClient } from '@/test/render';
import { recordRequests } from '@/test/requests';

import { useNotificationBell } from './useNotificationBell';
import { useNotificationInbox, useNotificationPopoverInbox } from './useNotificationInbox';
import { useReadNotifications } from './useReadNotifications';

/** Next의 `useSearchParams`를 흉내 낸다 — `replaceState` 뒤의 주소를 실제처럼 **트랜지션으로** 준다(긴급 갱신으로 흉내 내면 멈춤을 못 잡는다) */
const urlListeners = vi.hoisted(() => new Set<() => void>());
vi.mock('next/navigation', async () => {
  const { startTransition, useEffect, useMemo, useState } = await import('react');
  return {
    useSearchParams: () => {
      const [search, setSearch] = useState(() => window.location.search);
      useEffect(() => {
        const sync = () => startTransition(() => setSearch(window.location.search));
        urlListeners.add(sync);
        return () => void urlListeners.delete(sync);
      }, []);
      return useMemo(() => new URLSearchParams(search), [search]);
    },
  };
});

const realReplace = window.history.replaceState.bind(window.history);
let restore: (() => void) | null = null;
const clients: QueryClient[] = [];
beforeEach(() => {
  resetTicketStore();
  resetNotificationStore();
  realReplace(null, '', '/mypage/notifications');
  vi.spyOn(window.history, 'replaceState').mockImplementation((...args) => {
    realReplace(...args);
    urlListeners.forEach((cb) => cb());
  });
});
afterEach(async () => {
  // 떠난 읽음 · 봤음 요청이 다음 테스트의 가짜 서버 상태를 바꾸지 않게 끝나기를 기다린다
  cleanup();
  const used = clients.splice(0);
  await waitFor(() => expect(used.map((c) => c.isMutating())).toEqual(used.map(() => 0)));
  vi.restoreAllMocks();
  restore?.();
  restore = null;
  realReplace(null, '', '/');
});
const loggedIn = () => {
  restore = installLoggedInFetch();
};

function setup() {
  const queryClient = createTestQueryClient();
  clients.push(queryClient);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <Suspense fallback={null}>{children}</Suspense>
    </QueryClientProvider>
  );
  return { queryClient, wrapper };
}

/** 벨과 알림함이 한 화면에 같이 있다(관객 헤더 + 알림함) */
function useBoth() {
  return { bell: useNotificationBell(), inbox: useNotificationInbox() };
}

const LIST = 'GET /api/v2/me/notifications';
const isInboxList = (r: { method: string; path: string }) => `${r.method} ${r.path}` === LIST;
const COUNT = 'GET /api/v2/me/notifications/unread-count';
const READ = 'POST /api/v2/me/notifications/read';
const SEEN = 'POST /api/v2/me/notifications/seen';
const NOTICE = 'GET /api/v2/me/tickets/new-approved';

describe('벨 — useNotificationBell', () => {
  it('비로그인이면 GN-2를 부르지 않고 벨을 그리지 않는다', async () => {
    const sent = recordRequests();
    const { wrapper } = setup();
    const { result } = renderHook(() => useNotificationBell(), { wrapper });
    await waitFor(async () => expect(await sent.lines()).toContain('GET /api/v2/me'));
    await new Promise((r) => setTimeout(r, 20));
    expect(result.current).toMatchObject({ visible: false, hasNew: false });
    expect(await sent.lines()).not.toContain(COUNT);
  });

  it('로그인하면 GN-2(쿠키 포함)를 읽고 본 적 없는 안 읽은 알림이 있으면 빨간 점', async () => {
    loggedIn();
    const sent = recordRequests();
    const { wrapper } = setup();
    const { result } = renderHook(() => useNotificationBell(), { wrapper });
    await waitFor(() => expect(result.current.hasNew).toBe(true));
    expect(result.current.visible).toBe(true);
    const count = (await sent.list()).find((r) => r.path.endsWith('/unread-count'));
    expect(count?.credentials).toBe('include');
  });

  it('안 읽은 알림이 0이면 빨간 점이 없다', async () => {
    loggedIn();
    server.use(...notificationHandlers.empty);
    const { wrapper, queryClient } = setup();
    const { result } = renderHook(() => useNotificationBell(), { wrapper });
    await waitFor(() =>
      expect(queryClient.getQueryData(unreadNotificationCountQuery().queryKey)).toMatchObject({
        count: 0,
        audience: 0,
        host: 0,
      }),
    );
    expect(result.current).toMatchObject({ visible: true, hasNew: false });
  });

  it('벨 조회(GN-2)는 배경 재조회가 실패해도 전역 토스트를 띄우지 않는다(meta.silent)', () => {
    const { meta } = unreadNotificationCountQuery();
    const backgroundFailure = { data: { count: 1 }, fetchMeta: null };
    expect(shouldToastQueryError(new Error('x'), backgroundFailure, meta)).toBe(false);
    expect(shouldToastQueryError(new Error('x'), backgroundFailure)).toBe(true);
  });

  it('GN-2가 실패하면 빨간 점 없이 둔다(벨은 화면을 막지 않는다)', async () => {
    loggedIn();
    server.use(...notificationHandlers.countServerError);
    const { wrapper, queryClient } = setup();
    const { result } = renderHook(() => useNotificationBell(), { wrapper });
    await waitFor(() =>
      expect(queryClient.getQueryState(unreadNotificationCountQuery().queryKey)?.status).toBe(
        'error',
      ),
    );
    expect(result.current).toMatchObject({ visible: true, hasNew: false });
  });

  it('refresh()는 GN-2를 다시 읽는다(메뉴·드로어 진입)', async () => {
    loggedIn();
    const sent = recordRequests();
    const { wrapper } = setup();
    const { result } = renderHook(() => useNotificationBell(), { wrapper });
    await waitFor(() => expect(result.current.hasNew).toBe(true));
    act(() => result.current.refresh());
    await waitFor(async () =>
      expect((await sent.lines()).filter((l) => l === COUNT)).toHaveLength(2),
    );
  });
});

/** 알림함 목록 캐시를 보면서 읽음 훅을 쓴다(알림함 화면 없이 — 창을 열면 읽는 동작과 떼어 본다) */
function useReader() {
  const list = useSuspenseInfiniteQuery(notificationsQuery());
  const rows = list.data.pages.flatMap((p) => p.content);
  return {
    ...useReadNotifications(),
    bell: useNotificationBell(),
    isRead: (id: number) => rows.find((n) => n.notificationId === id)?.isRead,
  };
}

describe('읽음 — useReadNotifications', () => {
  it('한 건 읽음은 PN-3 {notificationIds:[id]} → 행은 바로 읽음, 벨은 응답 unreadCount로, 승인 알림이면 티켓탭 공지 바가 풀린다', async () => {
    loggedIn();
    const { wrapper, queryClient } = setup();
    // 공지 바를 그리는 티켓탭(T-3)이 같이 떠 있다
    const { result } = renderHook(
      () => ({ ...useReader(), notice: useQuery(newApprovedTicketsQuery()) }),
      { wrapper },
    );
    await waitFor(() => expect(result.current?.notice.data?.hasNew).toBe(true));
    await waitFor(() => expect(result.current.bell.hasNew).toBe(true));

    const sent = recordRequests();
    act(() => result.current.read(NOTIFICATION_ID.approved));
    // 낙관: 응답 전에 행이 읽음
    await waitFor(() => expect(result.current.isRead(NOTIFICATION_ID.approved)).toBe(true));
    await waitFor(() =>
      expect(queryClient.getQueryData(unreadNotificationCountQuery().queryKey)).toMatchObject({
        count: 4,
        audience: 3,
        host: 1,
      }),
    );
    await waitFor(() => expect(result.current.notice.data?.hasNew).toBe(false));
    const list = await sent.list();
    expect(list.filter((r) => `${r.method} ${r.path}` === READ).map((r) => r.body)).toEqual([
      { notificationIds: [NOTIFICATION_ID.approved] },
    ]);
    // 벨은 다시 읽지 않고 응답으로 채웠다
    expect(list.map((r) => `${r.method} ${r.path}`)).not.toContain(COUNT);
    expect(list.map((r) => `${r.method} ${r.path}`)).toContain(NOTICE);
  });

  it('읽고 바로 화면을 떠나도(언마운트) 벨과 공지 바가 갱신된다', async () => {
    loggedIn();
    const { wrapper, queryClient } = setup();
    // 헤더의 벨 + 이동할 티켓탭의 공지 바(알림함이 사라져도 남는다)
    const shell = renderHook(
      () => ({ bell: useNotificationBell(), notice: useQuery(newApprovedTicketsQuery()) }),
      { wrapper },
    );
    const reader = renderHook(() => useReader(), { wrapper });
    await waitFor(() => expect(shell.result.current.notice.data?.hasNew).toBe(true));
    await waitFor(() =>
      expect(reader.result.current?.isRead(NOTIFICATION_ID.approved)).toBe(false),
    );
    act(() => reader.result.current.read(NOTIFICATION_ID.approved));
    reader.unmount();
    await waitFor(() =>
      expect(queryClient.getQueryData(unreadNotificationCountQuery().queryKey)).toMatchObject({
        count: 4,
        audience: 3,
        host: 1,
      }),
    );
    await waitFor(() => expect(shell.result.current.notice.data?.hasNew).toBe(false));
  });

  it('거절 알림을 읽으면 티켓탭 공지 바(T-3)를 다시 읽어 거절 띠가 풀린다(#208)', async () => {
    setUnreadRefused(['mock-order-tickets-c']);
    markNotificationUnread(NOTIFICATION_ID.refused);
    loggedIn();
    const { wrapper } = setup();
    const { result } = renderHook(
      () => ({ ...useReader(), notice: useQuery(newApprovedTicketsQuery()) }),
      { wrapper },
    );
    await waitFor(() =>
      expect(result.current?.notice.data?.refusedOrderUuids).toEqual(['mock-order-tickets-c']),
    );
    await waitFor(() => expect(result.current.isRead(NOTIFICATION_ID.refused)).toBe(false));

    const sent = recordRequests();
    act(() => result.current.read(NOTIFICATION_ID.refused));
    await waitFor(() => expect(result.current.notice.data?.refusedOrderUuids).toEqual([]));
    const lines = await sent.lines();
    expect(lines).toContain(READ);
    expect(lines).toContain(NOTICE);
    // 승인 띠는 그대로(거절 알림은 승인 알림을 읽지 않는다)
    expect(result.current.notice.data?.hasNew).toBe(true);
  });

  it('승인·거절 알림이 아닌 알림을 읽으면 공지 바(T-3)를 다시 읽지 않는다', async () => {
    loggedIn();
    const { wrapper } = setup();
    const { result } = renderHook(() => useReader(), { wrapper });
    await waitFor(() => expect(result.current?.bell.hasNew).toBe(true));
    const sent = recordRequests();
    act(() => result.current.read(NOTIFICATION_ID.giftReceived));
    await waitFor(() => expect(result.current.isPending).toBe(false));
    await waitFor(async () => expect(await sent.lines()).toContain(READ));
    expect(await sent.lines()).not.toContain(NOTICE);
  });

  it('PN-3이 실패하면 이 요청이 바꾼 행만 안 읽음으로 되돌리고 벨은 그대로, 공용 토스트', async () => {
    loggedIn();
    // 낙관 표시를 볼 수 있게 실패 응답을 늦춘다
    server.use(
      http.post('*/api/v2/me/notifications/read', async ({ request }) => {
        await delay(100);
        return errors.serverError(request);
      }),
    );
    const { wrapper, queryClient } = setup();
    const { result } = renderHook(() => useReader(), { wrapper });
    await waitFor(() => expect(result.current?.bell.hasNew).toBe(true));
    act(() => result.current.read(NOTIFICATION_ID.startingSoon));
    await waitFor(() => expect(result.current.isRead(NOTIFICATION_ID.startingSoon)).toBe(true));
    await waitFor(() => expect(result.current.isRead(NOTIFICATION_ID.startingSoon)).toBe(false));
    // 원래 읽음이던 행은 그대로 읽음
    expect(result.current.isRead(NOTIFICATION_ID.memberAdded)).toBe(true);
    expect(queryClient.getQueryData(unreadNotificationCountQuery().queryKey)).toMatchObject({
      count: 5,
      audience: 4,
      host: 1,
    });
    await waitFor(() =>
      expect(errorToast).toHaveBeenCalledWith(
        '일시적인 오류가 발생했어요. 문제가 계속되면 고객센터로 문의해 주세요.',
        'mutation:GLOBAL_500_1',
      ),
    );
  });

  it('창 전체 읽음은 PN-3 {readAll:true, box} → 그 창의 불러온 행만 읽음, 다른 창 수는 그대로 · 모두 읽으면 벨 0', async () => {
    loggedIn();
    const { wrapper, queryClient } = setup();
    const { result } = renderHook(() => useReader(), { wrapper });
    await waitFor(() => expect(result.current?.bell.hasNew).toBe(true));
    const counts = () => queryClient.getQueryData(unreadNotificationCountQuery().queryKey);
    const sent = recordRequests();
    act(() => result.current.readBox('HOST'));
    await waitFor(() =>
      expect(result.current.isRead(NOTIFICATION_ID.hostPendingApprove)).toBe(true),
    );
    await waitFor(() => expect(result.current.isPending).toBe(false));
    expect(result.current.isRead(NOTIFICATION_ID.approved)).toBe(false);
    expect(counts()).toMatchObject({ count: 4, audience: 4, host: 0 });
    act(() => result.current.readBox('AUDIENCE'));
    await waitFor(() => expect(result.current.isRead(NOTIFICATION_ID.approved)).toBe(true));
    await waitFor(() => expect(result.current.bell.hasNew).toBe(false));
    await waitFor(() => expect(result.current.isPending).toBe(false));
    expect(counts()).toMatchObject({ count: 0, audience: 0, host: 0 });
    const list = await sent.list();
    expect(list.filter((r) => `${r.method} ${r.path}` === READ).map((r) => r.body)).toEqual([
      { readAll: true, box: 'HOST' },
      { readAll: true, box: 'AUDIENCE' },
    ]);
  });

  it('창 전체 읽음이 실패하면 바꾼 행과 창별 수를 되돌리고 공용 토스트', async () => {
    loggedIn();
    server.use(
      http.post('*/api/v2/me/notifications/read', async ({ request }) => {
        await delay(200);
        return errors.serverError(request);
      }),
    );
    const { wrapper, queryClient } = setup();
    const { result } = renderHook(() => useReader(), { wrapper });
    await waitFor(() => expect(result.current?.bell.hasNew).toBe(true));
    const counts = () => queryClient.getQueryData(unreadNotificationCountQuery().queryKey);
    act(() => result.current.readBox('AUDIENCE'));
    await waitFor(() => expect(result.current.isRead(NOTIFICATION_ID.approved)).toBe(true));
    await waitFor(() => expect(counts()).toMatchObject({ count: 1, audience: 0, host: 1 }));
    await waitFor(() => expect(result.current.isRead(NOTIFICATION_ID.approved)).toBe(false));
    expect(counts()).toMatchObject({ count: 5, audience: 4, host: 1 });
    expect(result.current.isRead(NOTIFICATION_ID.memberAdded)).toBe(true);
    await waitFor(() => expect(errorToast).toHaveBeenCalled());
  });

  it('안 읽은 수(GN-2)를 못 읽은 채 한 건을 읽으면 창별 수를 추정하지 않고 GN-2를 다시 읽는다', async () => {
    loggedIn();
    server.use(...notificationHandlers.countServerError);
    const { wrapper, queryClient } = setup();
    const { result } = renderHook(() => useReader(), { wrapper });
    const key = unreadNotificationCountQuery().queryKey;
    await waitFor(() => expect(queryClient.getQueryState(key)?.status).toBe('error'));
    server.resetHandlers();
    act(() => result.current.read(NOTIFICATION_ID.approved));
    await waitFor(() =>
      expect(queryClient.getQueryData(key)).toMatchObject({ count: 4, audience: 3, host: 1 }),
    );
  });
});

describe('알림함 — useNotificationInbox(GUI #375 · #376)', () => {
  it('관객 창(기본)은 GN-1 box=AUDIENCE로 읽어 호스트 창 알림이 없다. 다음 페이지는 page=1로 이어 읽는다', async () => {
    loggedIn();
    const sent = recordRequests();
    const { wrapper } = setup();
    const { result } = renderHook(() => useNotificationInbox(), { wrapper });
    await waitFor(() => expect(result.current?.items.length).toBeGreaterThan(0));
    expect(result.current.tab).toBe('audience');
    expect(result.current.items).toHaveLength(20);
    expect(result.current.items.every((i) => i.tab === 'audience')).toBe(true);
    // 새 종류 — 관심 호스트의 새 공연(#578)
    expect(
      result.current.items.find((i) => i.id === NOTIFICATION_ID.followedHostEvent),
    ).toMatchObject({
      label: '관심 호스트',
      icon: 'favorite',
      text: '[소음공작소]의 새로운 공연이 등록되었습니다. 확인해보세요!',
      href: '/events/102',
    });
    expect(result.current.hasNext).toBe(true);
    act(() => result.current.fetchNext());
    await waitFor(() => expect(result.current.items).toHaveLength(24));
    expect(result.current.hasNext).toBe(false);
    const lists = (await sent.list()).filter(isInboxList);
    expect(lists.map((r) => r.query)).toEqual([
      { page: '0', box: 'AUDIENCE' },
      { page: '1', box: 'AUDIENCE' },
    ]);
  });

  it('?tab=host면 호스트 창 — 호스트가 받는 주문 알림 4종 + 멤버 추가, 아이콘은 주문 상세 · 사람', async () => {
    loggedIn();
    realReplace(null, '', '/mypage/notifications?tab=host');
    const { wrapper } = setup();
    const { result } = renderHook(() => useNotificationInbox(), { wrapper });
    await waitFor(() => expect(result.current?.items.length).toBeGreaterThan(0));
    expect(result.current.tab).toBe('host');
    expect(result.current.items.map((i) => [i.type, i.label, i.icon])).toEqual([
      ['ORDER_PENDING_APPROVE', '새 주문이 승인을 기다리고 있어요', 'order-detail'],
      ['HOST_MEMBER_ADDED', '호스트 멤버로 추가되었어요', 'people'],
      ['ORDER_REFUND_REQUESTED', '주문자가 환불을 요청했어요', 'order-detail'],
      ['ORDER_CANCELED_BY_USER', '주문자가 주문을 취소했어요', 'order-detail'],
      ['REFUND_ACCOUNT_CHANGED', '환불 계좌가 변경되었어요', 'order-detail'],
    ]);
  });

  it('창을 열어도 자동으로 읽지 않는다(#535). [모두 읽음]은 그 창 전체를 PN-3 {readAll, box}로 읽고 바로 흐려진다. 다른 창에는 빨간 점', async () => {
    loggedIn();
    const sent = recordRequests();
    const { wrapper, queryClient } = setup();
    const { result } = renderHook(
      () => ({ ...useBoth(), notice: useQuery(newApprovedTicketsQuery()) }),
      { wrapper },
    );
    await waitFor(() => expect(result.current?.inbox.items.length).toBeGreaterThan(0));
    await waitFor(() => expect(result.current.notice.data?.hasNew).toBe(true));
    await new Promise((r) => setTimeout(r, 20));
    // 창을 연 것만으로는 PN-3을 보내지 않는다 — 안 읽은 행은 진하게, 원래 읽은 행은 흐리게
    expect((await sent.list()).filter((r) => `${r.method} ${r.path}` === READ)).toEqual([]);
    const item = (id: number) => result.current.inbox.items.find((i) => i.id === id)!;
    expect(item(NOTIFICATION_ID.approved)).toMatchObject({ isRead: false, isNew: true });
    expect(item(NOTIFICATION_ID.unknownTarget)).toMatchObject({ isRead: true, isNew: false });
    expect(result.current.inbox.hasUnreadInTab).toBe(true);

    act(() => result.current.inbox.readAllInTab());
    await waitFor(() =>
      expect(queryClient.getQueryData(unreadNotificationCountQuery().queryKey)).toMatchObject({
        count: 1,
        audience: 0,
        host: 1,
      }),
    );
    await waitFor(() => expect(result.current.notice.data?.hasNew).toBe(false));
    const reads = (await sent.list()).filter((r) => `${r.method} ${r.path}` === READ);
    expect(reads.map((r) => r.body)).toEqual([{ readAll: true, box: 'AUDIENCE' }]);
    // 읽은 행은 바로 흐려진다(옛: 이번 방문 동안 진하게)
    expect(item(NOTIFICATION_ID.approved)).toMatchObject({ isRead: true, isNew: false });
    expect(result.current.inbox.hasUnreadInTab).toBe(false);
    // 승인 알림을 읽어 티켓탭 공지 바가 풀린다
    await waitFor(() => expect(result.current.notice.data?.hasNew).toBe(false));
    // 호스트 창의 새 주문 알림은 아직 안 읽음 → 호스트 탭 빨간 점, 벨도 빨간 점
    expect(result.current.inbox.tabs).toEqual([
      { key: 'audience', label: '관객', hasNew: false },
      { key: 'host', label: '호스트', hasNew: true },
    ]);
    expect(result.current.bell.hasNew).toBe(true);
  });

  it('호스트 창으로 바꾸면 주소 ?tab=host. 그 창의 [모두 읽음]은 호스트 알림만 읽어 벨이 꺼지고, 읽을 것이 없으면 다시 보내지 않는다', async () => {
    loggedIn();
    const { wrapper } = setup();
    const { result } = renderHook(() => useBoth(), { wrapper });
    await waitFor(() => expect(result.current?.inbox.items.length).toBeGreaterThan(0));
    // 관객 창을 먼저 비운다
    act(() => result.current.inbox.readAllInTab());
    await waitFor(() => expect(result.current.inbox.hasUnreadInTab).toBe(false));
    const sent = recordRequests();
    act(() => result.current.inbox.setTab('host'));
    expect(window.location.search).toBe('?tab=host');
    // 탭은 바로 바뀌고, 앞 창의 행은 호스트 창 것으로 보이지 않게 알린다
    await waitFor(() => expect(result.current.inbox.tab).toBe('host'));
    await waitFor(() => expect(result.current.inbox.switchingTab).toBe(false));
    expect(
      result.current.inbox.items.find((i) => i.id === NOTIFICATION_ID.hostPendingApprove),
    ).toMatchObject({ isRead: false, isNew: true });
    act(() => result.current.inbox.readAllInTab());
    await waitFor(() => expect(result.current.bell.hasNew).toBe(false));
    expect(
      result.current.inbox.items.find((i) => i.id === NOTIFICATION_ID.hostPendingApprove),
    ).toMatchObject({ isRead: true, isNew: false });
    act(() => result.current.inbox.readAllInTab());
    act(() => result.current.inbox.setTab('audience'));
    expect(window.location.search).toBe('');
    await new Promise((r) => setTimeout(r, 20));
    const reads = (await sent.list()).filter((r) => `${r.method} ${r.path}` === READ);
    expect(reads.map((r) => r.body)).toEqual([{ readAll: true, box: 'HOST' }]);
  });

  it('모르는 타입 · 모르는 대상이 와도 깨지지 않고 관객 창에 기본 아이콘 + 서버 이름 + 서버 본문으로 나온다', async () => {
    loggedIn();
    const { wrapper } = setup();
    const { result } = renderHook(() => useNotificationInbox(), { wrapper });
    await waitFor(() => expect(result.current?.items.length).toBeGreaterThan(0));
    const unknown = result.current.items.find((i) => i.id === NOTIFICATION_ID.unknownType)!;
    expect(unknown).toMatchObject({
      type: 'UNKNOWN',
      tab: 'audience',
      label: '새로운 종류의 알림',
      icon: 'default',
      href: '/events/101',
    });
    expect(unknown.text).not.toBe('');
    const unknownTarget = result.current.items.find((i) => i.id === NOTIFICATION_ID.unknownTarget)!;
    expect(unknownTarget.href).toBeNull();
  });

  it('target.type 4종별 이동 경로가 행에 붙는다', async () => {
    loggedIn();
    const { wrapper } = setup();
    const audience = renderHook(() => useNotificationInbox(), { wrapper });
    await waitFor(() => expect(audience.result.current?.items.length).toBeGreaterThan(0));
    const href = (id: number) => audience.result.current.items.find((i) => i.id === id)?.href;
    expect(href(NOTIFICATION_ID.approved)).toBe(`/orders/${NEW_APPROVED_ORDER_UUID}`);
    expect(href(NOTIFICATION_ID.giftReceived)).toBe('/tickets');
    expect(href(NOTIFICATION_ID.startingSoon)).toBe('/events/101');
    act(() => audience.result.current.setTab('host'));
    await waitFor(() => expect(audience.result.current.tab).toBe('host'));
    await waitFor(() => expect(audience.result.current.switchingTab).toBe(false));
    expect(href(NOTIFICATION_ID.hostPendingApprove)).toBe(
      '/hosting/events/101/guests?order=mock-host-order-1',
    );
    expect(href(NOTIFICATION_ID.memberAdded)).toBe('/hosts/11');
  });

  it('이미 읽은 알림을 누르면 PN-3을 보내지 않고, 안 읽은 알림을 누르면 그 한 건만 읽는다', async () => {
    loggedIn();
    const { wrapper } = setup();
    const { result } = renderHook(() => useNotificationInbox(), { wrapper });
    await waitFor(() => expect(result.current?.items.length).toBeGreaterThan(0));
    const sent = recordRequests();
    act(() => result.current.open(NOTIFICATION_ID.unknownTarget));
    await new Promise((r) => setTimeout(r, 20));
    expect(await sent.lines()).not.toContain(READ);
    act(() => result.current.open(NOTIFICATION_ID.approved));
    await waitFor(async () => expect(await sent.lines()).toContain(READ));
    const reads = (await sent.list()).filter((r) => `${r.method} ${r.path}` === READ);
    expect(reads.map((r) => r.body)).toEqual([{ notificationIds: [NOTIFICATION_ID.approved] }]);
    // 다시 눌러도(이미 읽음) 보내지 않는다
    act(() => result.current.open(NOTIFICATION_ID.approved));
    await new Promise((r) => setTimeout(r, 20));
    expect((await sent.list()).filter((r) => `${r.method} ${r.path}` === READ)).toHaveLength(1);
  });

  it('다음 페이지가 실패하면 기존 행을 지우지 않고 nextPageFailed → fetchNext로 다시', async () => {
    loggedIn();
    const { wrapper } = setup();
    const { result } = renderHook(() => useNotificationInbox(), { wrapper });
    await waitFor(() => expect(result.current?.items).toHaveLength(20));
    server.use(...notificationHandlers.listServerError);
    act(() => result.current.fetchNext());
    await waitFor(() => expect(result.current.nextPageFailed).toBe(true));
    expect(result.current.items).toHaveLength(20);
    server.resetHandlers();
    act(() => result.current.fetchNext());
    await waitFor(() => expect(result.current.items).toHaveLength(24));
    expect(result.current.nextPageFailed).toBe(false);
  });

  it('창은 누르는 즉시 바뀌고, 그 창을 읽는 동안 앞 창 목록 대신 로딩 · 주소가 바뀌면 주소를 따른다', async () => {
    loggedIn();
    const { wrapper } = setup();
    const { result } = renderHook(() => useNotificationInbox(), { wrapper });
    await waitFor(() => expect(result.current?.items).toHaveLength(20));
    act(() => result.current.setTab('host'));
    expect(result.current).toMatchObject({ tab: 'host', switchingTab: true, empty: false });
    await waitFor(() => expect(result.current.switchingTab).toBe(false));
    expect(result.current.items).toHaveLength(5);
    // 벨 링크 · 뒤로 가기처럼 밖에서 주소만 바뀐 때
    act(() => window.history.replaceState(null, '', '/mypage/notifications'));
    await waitFor(() => expect(result.current.tab).toBe('audience'));
    expect(result.current.items).toHaveLength(20);
  });

  it('정렬 — 오래된순은 GN-1 sort=OLDEST로 첫 페이지부터, 읽힐 때까지 앞 목록을 둔다(#578)', async () => {
    loggedIn();
    const { wrapper } = setup();
    const { result } = renderHook(() => useNotificationInbox(), { wrapper });
    await waitFor(() => expect(result.current?.items).toHaveLength(20));
    expect(result.current.sort).toBe('LATEST');
    expect(result.current.sortOptions).toEqual([
      { value: 'LATEST', label: '최신순' },
      { value: 'OLDEST', label: '오래된순' },
    ]);
    const sent = recordRequests();
    act(() => result.current.setSort('OLDEST'));
    expect(result.current).toMatchObject({ sort: 'OLDEST', sorting: true });
    expect(result.current.items[0]!.id).toBe(NOTIFICATION_ID.approved);
    await waitFor(() => expect(result.current.sorting).toBe(false));
    const ids = result.current.items.map((i) => i.id);
    expect(ids).toEqual([...ids].sort((a, b) => a - b));
    const lists = (await sent.list()).filter(isInboxList);
    expect(lists.map((r) => r.query)).toEqual([{ page: '0', box: 'AUDIENCE', sort: 'OLDEST' }]);
    // 최신순에서 읽은 알림은 오래된순에서도 읽음 — 두 정렬의 캐시를 같이 바꾼다
    act(() => result.current.readAllInTab());
    act(() => result.current.setSort('LATEST'));
    await waitFor(() => expect(result.current.sorting).toBe(false));
    await waitFor(() => expect(result.current.items.every((i) => i.isRead)).toBe(true));
  });

  it('아직 안 불러온 페이지에만 안 읽은 알림이 있어도 [모두 읽음]을 누를 수 있다(창별 수)', async () => {
    loggedIn();
    const { wrapper } = setup();
    readNotifications('all');
    markNotificationUnread(97); // 관객 창 마지막(둘째 페이지)
    const { result } = renderHook(() => useNotificationInbox(), { wrapper });
    await waitFor(() => expect(result.current?.items).toHaveLength(20));
    expect(result.current.items.every((i) => i.isRead)).toBe(true);
    await waitFor(() => expect(result.current.hasUnreadInTab).toBe(true));
    act(() => result.current.readAllInTab());
    await waitFor(() => expect(result.current.hasUnreadInTab).toBe(false));
    act(() => result.current.fetchNext());
    await waitFor(() => expect(result.current.items).toHaveLength(24));
    expect(result.current.items.at(-1)).toMatchObject({ id: 97, isRead: true });
  });

  it('알림이 없으면 빈 상태, [모두 읽음]으로 읽을 것도 없다', async () => {
    loggedIn();
    server.use(...notificationHandlers.empty);
    const { wrapper } = setup();
    const { result } = renderHook(() => useNotificationInbox(), { wrapper });
    await waitFor(() => expect(result.current?.empty).toBe(true));
    expect(result.current.hasNext).toBe(false);
    expect(result.current.hasUnreadInTab).toBe(false);
  });
});

describe('붉은 점(새 알림)과 읽음 — Design Sync #718, 서버 저장 Backend #1110', () => {
  const seenBodies = async (sent: ReturnType<typeof recordRequests>) =>
    (await sent.list()).filter((r) => `${r.method} ${r.path}` === SEEN).map((r) => r.body);
  const newIds = (items: { id: number; isNew: boolean }[]) =>
    items.filter((i) => i.isNew).map((i) => i.id);
  const AUDIENCE_SEEN = { box: 'AUDIENCE', lastNotificationId: NOTIFICATION_ID.approved };
  const HOST_SEEN = { box: 'HOST', lastNotificationId: NOTIFICATION_ID.hostPendingApprove };
  const settle = () => new Promise((r) => setTimeout(r, 50));
  const useBellAndPopover = () => ({
    bell: useNotificationBell(),
    inbox: useNotificationPopoverInbox(),
  });

  it('열면 그 창의 최신 id로 PN-4 → 벨 점은 본 창부터 빠지고 카드 점은 이번 방문 동안 남는다. 다시 열면 점은 없고 안 읽음은 그대로', async () => {
    loggedIn();
    const sent = recordRequests();
    const { wrapper } = setup();
    const bell = renderHook(() => useNotificationBell(), { wrapper });
    await waitFor(() => expect(bell.result.current.hasNew).toBe(true));

    const first = renderHook(() => useNotificationPopoverInbox(), { wrapper });
    await waitFor(() => expect(first.result.current?.items).toHaveLength(20));
    const unread = first.result.current.items.filter((i) => !i.isRead).map((i) => i.id);
    expect(unread).toHaveLength(4);
    await waitFor(() => expect(newIds(first.result.current.items)).toEqual(unread));
    await waitFor(async () => expect(await seenBodies(sent)).toEqual([AUDIENCE_SEEN]));
    await settle();
    // 호스트 창은 아직 안 봤다
    expect(first.result.current.tabs.map((t) => t.hasNew)).toEqual([false, true]);
    expect(bell.result.current.hasNew).toBe(true);
    act(() => first.result.current.setTab('host'));
    await waitFor(() => expect(first.result.current.items).toHaveLength(5));
    await waitFor(() =>
      expect(newIds(first.result.current.items)).toEqual([NOTIFICATION_ID.hostPendingApprove]),
    );
    await waitFor(() => expect(bell.result.current.hasNew).toBe(false));
    // 돌아와도 이번 방문이다
    act(() => first.result.current.setTab('audience'));
    await waitFor(() => expect(first.result.current.items).toHaveLength(20));
    expect(newIds(first.result.current.items)).toEqual(unread);
    expect(first.result.current.tabs.map((t) => t.hasNew)).toEqual([false, false]);
    first.unmount();

    const second = renderHook(() => useNotificationPopoverInbox(), { wrapper });
    await waitFor(() => expect(second.result.current?.items).toHaveLength(20));
    await settle();
    expect(newIds(second.result.current.items)).toEqual([]);
    expect(second.result.current.items.filter((i) => !i.isRead).map((i) => i.id)).toEqual(unread);
    expect(second.result.current.hasUnreadInTab).toBe(true);
    // 같은 id로 다시 보내지 않고, 읽음 요청은 없었다
    expect(await seenBodies(sent)).toEqual([AUDIENCE_SEEN, HOST_SEEN]);
    expect(await sent.lines()).not.toContain(READ);
  });

  it('새로 연 탭(메모리 없음) — 서버가 본 창이라고 하면 벨도 카드도 점이 없다', async () => {
    loggedIn();
    seeNotifications('AUDIENCE', NOTIFICATION_ID.approved);
    seeNotifications('HOST', NOTIFICATION_ID.hostPendingApprove);
    const { wrapper } = setup();
    const { result } = renderHook(useBellAndPopover, { wrapper });
    await waitFor(() => expect(result.current?.inbox.items).toHaveLength(20));
    await waitFor(() => expect(result.current.inbox.hasUnreadInTab).toBe(true));
    await settle();
    expect(result.current.bell.hasNew).toBe(false);
    expect(newIds(result.current.inbox.items)).toEqual([]);
  });

  it('GN-2가 목록보다 늦어도 PN-4는 GN-2 뒤에 보낸다 — 카드 점을 잃지 않는다', async () => {
    loggedIn();
    let release = () => {};
    const gate = new Promise<void>((r) => (release = r));
    server.use(
      http.get('*/api/v2/me/notifications/unread-count', async () => {
        await gate;
        return undefined; // 기본 핸들러로
      }),
    );
    const sent = recordRequests();
    const { wrapper } = setup();
    const { result } = renderHook(useBellAndPopover, { wrapper });
    await waitFor(() => expect(result.current?.inbox.items).toHaveLength(20));
    await settle();
    expect(await seenBodies(sent)).toEqual([]);
    release();
    await waitFor(() => expect(newIds(result.current.inbox.items)).toHaveLength(4));
    await waitFor(async () => expect(await seenBodies(sent)).toEqual([AUDIENCE_SEEN]));
  });

  it('GN-2를 못 읽으면 PN-4를 보내지 않는다 — 다시 읽히면 점을 보이고 보낸다', async () => {
    loggedIn();
    server.use(...notificationHandlers.countServerError);
    const sent = recordRequests();
    const { wrapper, queryClient } = setup();
    const { result } = renderHook(useBellAndPopover, { wrapper });
    const key = unreadNotificationCountQuery().queryKey;
    await waitFor(() => expect(result.current?.inbox.items).toHaveLength(20));
    await waitFor(() => expect(queryClient.getQueryState(key)?.status).toBe('error'));
    await settle();
    expect(await seenBodies(sent)).toEqual([]);
    server.resetHandlers();
    act(() => result.current.bell.refresh());
    await waitFor(() => expect(newIds(result.current.inbox.items)).toHaveLength(4));
    await waitFor(async () => expect(await seenBodies(sent)).toEqual([AUDIENCE_SEEN]));
  });

  it('머무는 동안 다른 창에 온 새 알림도 그 창으로 바꾸면 카드에 점이 붙는다', async () => {
    loggedIn();
    readNotifications('all', 'HOST');
    const sent = recordRequests();
    const { wrapper } = setup();
    const { result } = renderHook(useBellAndPopover, { wrapper });
    await waitFor(async () => expect(await seenBodies(sent)).toEqual([AUDIENCE_SEEN]));
    await waitFor(() => expect(result.current.bell.hasNew).toBe(false));
    const arrived = addNotification('HOST');
    act(() => result.current.inbox.setTab('host'));
    await waitFor(() => expect(newIds(result.current.inbox.items)).toEqual([arrived]));
    await waitFor(async () =>
      expect((await seenBodies(sent)).at(-1)).toEqual({ box: 'HOST', lastNotificationId: arrived }),
    );
  });

  it('StrictMode · 다음 페이지 · 다시 조회에도 같은 id로 한 번만 보낸다', async () => {
    loggedIn();
    const sent = recordRequests();
    const { wrapper: Base, queryClient } = setup();
    const { result } = renderHook(useBellAndPopover, {
      wrapper: ({ children }) => (
        <StrictMode>
          <Base>{children}</Base>
        </StrictMode>
      ),
    });
    await waitFor(async () => expect(await seenBodies(sent)).toEqual([AUDIENCE_SEEN]));
    act(() => result.current.inbox.fetchNext());
    await waitFor(() => expect(result.current.inbox.items).toHaveLength(24));
    await act(() => queryClient.invalidateQueries({ queryKey: ['me', 'notifications'] }));
    await settle();
    expect(await seenBodies(sent)).toEqual([AUDIENCE_SEEN]);
  });

  it('빈 창에서는 보내지 않는다', async () => {
    loggedIn();
    server.use(...notificationHandlers.empty);
    const sent = recordRequests();
    const { wrapper } = setup();
    const { result } = renderHook(useBellAndPopover, { wrapper });
    await waitFor(() => expect(result.current?.inbox.empty).toBe(true));
    await settle();
    expect(await seenBodies(sent)).toEqual([]);
  });

  it('PN-4가 실패하면 토스트 없이 점이 남고, 다음에 열 때 다시 보낸다', async () => {
    loggedIn();
    readNotifications('all', 'HOST');
    server.use(...notificationHandlers.seenServerError);
    const sent = recordRequests();
    const { wrapper } = setup();
    const bell = renderHook(() => useNotificationBell(), { wrapper });
    const first = renderHook(() => useNotificationPopoverInbox(), { wrapper });
    await waitFor(async () => expect(await seenBodies(sent)).toEqual([AUDIENCE_SEEN]));
    await settle();
    expect(bell.result.current.hasNew).toBe(true);
    expect(errorToast).not.toHaveBeenCalled();
    first.unmount();

    server.resetHandlers();
    const second = renderHook(() => useNotificationPopoverInbox(), { wrapper });
    await waitFor(() => expect(newIds(second.result.current?.items ?? [])).toHaveLength(4));
    await waitFor(() => expect(bell.result.current.hasNew).toBe(false));
    expect(await seenBodies(sent)).toEqual([AUDIENCE_SEEN, AUDIENCE_SEEN]);
  });

  it('PN-4가 늦는 동안 [모두 읽음]을 눌러도 안 읽은 수가 되살아나지 않는다', async () => {
    loggedIn();
    let release = () => {};
    const gate = new Promise<void>((r) => (release = r));
    server.use(
      http.post('*/api/v2/me/notifications/seen', async () => {
        await gate;
        return undefined;
      }),
      http.post('*/api/v2/me/notifications/read', async () => {
        await delay(100);
        return undefined;
      }),
    );
    const sent = recordRequests();
    const { wrapper, queryClient } = setup();
    const { result } = renderHook(useBellAndPopover, { wrapper });
    await waitFor(async () => expect(await seenBodies(sent)).toHaveLength(1));
    const audience: (number | undefined)[] = [];
    const key = unreadNotificationCountQuery().queryKey;
    act(() => result.current.inbox.readAllInTab());
    await waitFor(() => expect(result.current.inbox.hasUnreadInTab).toBe(false));
    const off = queryClient
      .getQueryCache()
      .subscribe(() => audience.push(queryClient.getQueryData(key)?.audience));
    release();
    await waitFor(async () => expect(await sent.lines()).toContain(READ));
    await waitFor(() => expect(queryClient.isMutating()).toBe(0));
    off();
    expect(new Set(audience)).toEqual(new Set([0]));
    expect(queryClient.getQueryData(key)).toEqual({
      count: 1,
      audience: 0,
      host: 1,
      hasNewAudience: false,
      hasNewHost: true,
    });
  });

  it('방문 중 · 다음 방문에 새로 온 알림에만 점이 붙고, 누르면 그 점만 바로 빠진다', async () => {
    loggedIn();
    readNotifications('all', 'HOST');
    const sent = recordRequests();
    const { wrapper, queryClient } = setup();
    const bell = renderHook(() => useNotificationBell(), { wrapper });
    // 서버에서는 이미 본 창 — 이번 방문의 카드에는 점이 없다
    seeNotifications('AUDIENCE', NOTIFICATION_ID.approved);
    const first = renderHook(() => useNotificationPopoverInbox(), { wrapper });
    await waitFor(async () => expect(await seenBodies(sent)).toEqual([AUDIENCE_SEEN]));
    expect(newIds(first.result.current.items)).toEqual([]);

    const during = addNotification();
    await act(() => queryClient.invalidateQueries({ queryKey: ['me', 'notifications'] }));
    await waitFor(() => expect(newIds(first.result.current.items)).toEqual([during]));
    // 보고 있으니 바로 본 것으로 남긴다
    await waitFor(async () =>
      expect((await seenBodies(sent)).at(-1)).toEqual({
        box: 'AUDIENCE',
        lastNotificationId: during,
      }),
    );
    await waitFor(() => expect(bell.result.current.hasNew).toBe(false));
    first.unmount();

    const later = addNotification();
    const second = renderHook(() => useNotificationPopoverInbox(), { wrapper });
    // 1초 안에 다시 열면 받아 둔 목록을 그대로 쓴다(suspense 최소 staleTime) — 사람이 다시 여는 때처럼 다시 읽게 한다
    await act(() => queryClient.invalidateQueries({ queryKey: ['me', 'notifications'] }));
    // 앞에서 본 안 읽은 알림에는 붙지 않는다
    await waitFor(() => expect(newIds(second.result.current?.items ?? [])).toEqual([later]));
    act(() => second.result.current.open(later));
    await waitFor(() => expect(newIds(second.result.current.items)).toEqual([]));
  });

  it('읽음이 실패하면 되돌린 카드에 점도 돌아온다', async () => {
    loggedIn();
    server.use(
      http.post('*/api/v2/me/notifications/read', async ({ request }) => {
        await delay(100);
        return errors.serverError(request);
      }),
    );
    const { wrapper } = setup();
    const { result } = renderHook(() => useNotificationPopoverInbox(), { wrapper });
    const isNew = () => result.current?.items.find((i) => i.id === NOTIFICATION_ID.approved)?.isNew;
    await waitFor(() => expect(isNew()).toBe(true));
    act(() => result.current.open(NOTIFICATION_ID.approved));
    await waitFor(() => expect(isNew()).toBe(false));
    await waitFor(() => expect(isNew()).toBe(true));
  });

  it('벨은 GN-2만 부른다 — 목록(GN-1)을 더 읽지 않는다', async () => {
    loggedIn();
    const sent = recordRequests();
    const { wrapper } = setup();
    const { result } = renderHook(() => useNotificationBell(), { wrapper });
    await waitFor(() => expect(result.current.hasNew).toBe(true));
    await settle();
    const lines = (await sent.lines()).filter((l) => l.includes('/me/notifications'));
    expect(lines).toEqual([COUNT]);
  });

  it('안 읽은 알림이 모두 본 것이면 벨 점이 없고, 새로 오면 켜진다', async () => {
    loggedIn();
    // 가장 새 알림(승인)은 이미 읽었고, 그 뒤 알림이 새로 온다
    readNotifications([NOTIFICATION_ID.approved, NOTIFICATION_ID.startingSoon]);
    seeNotifications('AUDIENCE', NOTIFICATION_ID.startingSoon - 1);
    seeNotifications('HOST', NOTIFICATION_ID.hostPendingApprove);
    const { wrapper, queryClient } = setup();
    const { result } = renderHook(() => useNotificationBell(), { wrapper });
    await waitFor(() =>
      expect(queryClient.getQueryData(unreadNotificationCountQuery().queryKey)).toMatchObject({
        count: 3,
      }),
    );
    expect(result.current.hasNew).toBe(false);
    markNotificationUnread(NOTIFICATION_ID.startingSoon);
    act(() => result.current.refresh());
    await waitFor(() => expect(result.current.hasNew).toBe(true));
  });

  it('팝오버의 창은 주소를 바꾸지 않는다', async () => {
    loggedIn();
    const { wrapper } = setup();
    const { result } = renderHook(() => useNotificationPopoverInbox(), { wrapper });
    await waitFor(() => expect(result.current?.items).toHaveLength(20));
    act(() => result.current.setTab('host'));
    await waitFor(() => expect(result.current.items).toHaveLength(5));
    expect(window.location.search).toBe('');
  });
});
