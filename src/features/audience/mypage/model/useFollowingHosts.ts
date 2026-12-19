'use client';

import {
  type InfiniteData,
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';
import { useCallback, useMemo, useRef, useState } from 'react';

import { handleError } from '@/api/handle-error';
import { unfollowHostMutation } from '@/api/host/mutations';
import { hostViewerQuery } from '@/api/host/queries';
import { FOLLOWING_HOSTS_KEY, followingHostsQuery } from '@/api/me/queries';
import type { FollowingHost, FollowingHostFilter, FollowingHostSort } from '@/api/me/schema';
import { flattenPages, infiniteListControls, type Page } from '@/api/shared/page';
import { eventHref, hostHref } from '@/features/shared/routes';

import { FOLLOWING_TABS, representativeBadge } from './lists';

/** 관심 호스트 기본 정렬 — 화면 라벨 "공연임박순"(Design Sync #533, 옛 "최신공연순") */
export const FOLLOWING_SORT = 'LATEST_EVENT' as const;

/**
 * 정렬 고르기(GUI `1175:20346` annotation "최근공연순 / 최근저장순 / 이름순(가-하, A-Z)", Design Sync #371). 서버(GM-4)가 주는
 * `LATEST_EVENT` · `FOLLOWED` 둘만 둔다 — 이름순은 서버 값이 없어 대기(PR "사용자 대기"). 라벨은 #533(2026-12-17) "공연임박순" · "최근저장순" —
 * 펼친 메뉴 GUI `2369:1149`(#534)도 두 줄뿐이라 이름순 자리가 없다(B74 답이 와도 디자인이 정할 때까지 넣지 않는다)
 */
export const FOLLOWING_SORT_OPTIONS = [
  { sort: 'LATEST_EVENT', label: '공연임박순' },
  { sort: 'FOLLOWED', label: '최근저장순' },
] as const satisfies readonly { sort: FollowingHostSort; label: string }[];

type FollowingPages = InfiniteData<Page<FollowingHost>, number>;

/** 모든 필터의 캐시에서 그 호스트를 뺀다 */
const withoutHost = (data: FollowingPages | undefined, hostId: number) =>
  data && {
    ...data,
    pages: data.pages.map((p) => ({ ...p, content: p.content.filter((h) => h.hostId !== hostId) })),
  };

/**
 * 관심 호스트(`/mypage/following`, GM-4 + 해제 PH-13 DELETE). 필터 탭(`status` 3값)은 훅 안 상태라 탭을 바꾸면 새 키의 첫 페이지부터
 * 읽는다(patterns §12). 탭이 경계 밖에 남도록 `useInfiniteQuery`로 읽고 `listStatus`·`retry`를 준다.
 *
 * `unfollow(hostId)` — DELETE 성공 응답 뒤 모든 필터의 목록 캐시에서 그 호스트를 뺀다(목록을 다시 읽지 않는다). 호스트 홈의 viewer 키
 * (`isFollowing`)도 맞춘다. 실패는 공용 토스트(handleError), 목록은 그대로. 알려진 한계: 페이지 방식이라 뺀 뒤 다음 페이지를 읽으면 한 줄이
 * 앞 페이지로 밀려 보이지 않을 수 있다(서버 offset).
 */
export function useFollowingHosts() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<FollowingHostFilter>('ALL');
  // 처음은 "공연임박순"(GM-4 `sort=LATEST_EVENT`, #348 B68). 바꾸면 새 키의 첫 페이지부터 읽는다
  const [sort, setSort] = useState<FollowingHostSort>(FOLLOWING_SORT);
  const list = useInfiniteQuery(followingHostsQuery({ status, sort }));

  // 캐시 반영은 화면이 사라져도(연달아 해제해도) 해야 하므로 옵션의 onSuccess에 둔다
  const { mutateAsync } = useMutation({
    mutationFn: (hostId: number, context) =>
      unfollowHostMutation(hostId).mutationFn!(undefined, context),
    onSuccess: (res, hostId) => {
      queryClient.setQueriesData<FollowingPages>({ queryKey: [...FOLLOWING_HOSTS_KEY] }, (d) =>
        withoutHost(d, hostId),
      );
      queryClient.setQueryData(hostViewerQuery(String(hostId)).queryKey, (old) =>
        old ? { ...old, isFollowing: res.isFollowing, followerCount: res.followerCount } : old,
      );
    },
  });

  // 행별 요청 중 — 누른 즉시 그 행을 잠가야 해서 useState로 든다. `useMutationState`는 MutationCache 알림이 다음 틱이라
  // 누른 직후 잠기지 않는다(테스트가 지킨다 — 코드 패턴 점검 A13 확인 결과, 그대로). finally로 풀어 굳지 않는다
  const [unfollowing, setUnfollowing] = useState<ReadonlySet<number>>(new Set());
  // 막기는 ref로 — state는 다시 그린 뒤에야 보여 같은 틱의 둘째 누름이 DELETE를 또 보냈다(직접 써 보기 2026-12-19)
  const sending = useRef(new Set<number>());

  const unfollow = useCallback(
    (hostId: number) => {
      if (sending.current.has(hostId)) return;
      sending.current.add(hostId);
      setUnfollowing((s) => new Set(s).add(hostId));
      void (async () => {
        try {
          await mutateAsync(hostId);
        } catch (e) {
          handleError(e);
        } finally {
          sending.current.delete(hostId);
          setUnfollowing((s) => {
            const next = new Set(s);
            next.delete(hostId);
            return next;
          });
        }
      })();
    },
    [mutateAsync],
  );

  const hosts = useMemo(
    () =>
      flattenPages(list.data, (h) => h.hostId).map((h) => ({
        ...h,
        href: hostHref(h.hostId),
        badge: representativeBadge(h.representativeEvent),
        eventHref: h.representativeEvent ? eventHref(h.representativeEvent.eventId) : null,
      })),
    [list.data],
  );

  return {
    tabs: FOLLOWING_TABS,
    status,
    setStatus,
    sort,
    setSort,
    sortOptions: FOLLOWING_SORT_OPTIONS,
    hosts,
    /** 첫 페이지 상태(`pending` 동안 목록 자리 스켈레톤, `error`면 `retry`) */
    listStatus: list.status,
    empty: list.status === 'success' && hosts.length === 0,
    ...infiniteListControls(list),
    unfollow,
    isUnfollowing: (hostId: number) => unfollowing.has(hostId),
  };
}
