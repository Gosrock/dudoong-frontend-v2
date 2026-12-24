import type { InfiniteData, QueryClient } from '@tanstack/react-query';

import { isEventManageQueryKey, MY_EVENTS_KEY } from '@/api/event/queries';
import {
  hostDetailQuery,
  hostMembersQuery,
  hostViewerQuery,
  MY_HOSTS_KEY,
  myHostsQuery,
} from '@/api/host/queries';
import type { HostMember, HostViewer, MyHost } from '@/api/host/schema';
import { FOLLOWING_HOSTS_KEY, meQuery } from '@/api/me/queries';
import { filterPages, type Page } from '@/api/shared/page';
import { lostCheckOptions } from '@/api/uncertain';
import { can } from '@/features/shared/permission/model/can';

import { putFresh } from './event-cache';

/**
 * 호스트 설정·멤버 변경 뒤의 캐시 반영(plan P10b, patterns §4-2 · §22). 변경 응답이 "화면을 다시 그릴 값"이라 받은 값을 바로 넣고,
 * 같은 값을 보여 주는 다른 쿼리만 무효화한다. 다시 읽기는 기다리지 않는다(patterns §6).
 */

type MyHostPages = InfiniteData<Page<MyHost>, number>;

/**
 * PH-2(호스트 만들기) 뒤 — 받아 둔 GH-1 맨 앞(id 큰 순)에 새 호스트를 넣고(응답은 id뿐이라 이름은 보낸 값, 만든 사람은 마스터), GH-1과
 * 햄버거 호스트 줄(GM-1)을 다시 읽는다. 화면이 사라져도 하도록 mutation 옵션에서 부른다
 */
export function applyCreatedHost(
  queryClient: QueryClient,
  created: { hostId: number; name: string },
) {
  queryClient.setQueryData<MyHostPages>(myHostsQuery().queryKey, (data) => {
    const [first, ...rest] = data?.pages ?? [];
    if (!data || !first || first.content.some((h) => h.hostId === created.hostId)) return data;
    const host: MyHost = {
      hostId: created.hostId,
      name: created.name.trim(),
      profileImageUrl: null,
      myRole: 'MASTER',
      eventCount: 0,
    };
    return { ...data, pages: [{ ...first, content: [host, ...first.content] }, ...rest] };
  });
  void queryClient.invalidateQueries({ queryKey: MY_HOSTS_KEY });
  void queryClient.invalidateQueries({ queryKey: meQuery().queryKey, exact: true });
}

/**
 * H-22(호스트 삭제) 뒤 — 내 호스트(GH-1) · 햄버거 호스트 줄(GM-1)에서 바로 빼고, 관심 호스트(GM-4) · 내 공연(GE-1 — 준비중 공연이 함께
 * 지워졌다)까지 다시 읽는다. 그 호스트 키(`['hosts', id]` 접두)는 낡은 값으로만 둔다 — 지금 화면이 다시 읽으면 404가 먼저 보인다
 */
export function applyDeletedHost(queryClient: QueryClient, hostId: string) {
  const id = Number(hostId);
  queryClient.setQueriesData<MyHostPages>({ queryKey: [...MY_HOSTS_KEY, 'infinite'] }, (data) =>
    filterPages(data, (h) => h.hostId !== id),
  );
  queryClient.setQueryData(meQuery().queryKey, (me) =>
    me?.hosts.some((h) => h.hostId === id)
      ? { ...me, hosts: me.hosts.filter((h) => h.hostId !== id), hostCount: me.hostCount - 1 }
      : me,
  );
  void queryClient.invalidateQueries({ queryKey: ['hosts', hostId], refetchType: 'none' });
  void queryClient.invalidateQueries({ queryKey: MY_HOSTS_KEY });
  void queryClient.invalidateQueries({ queryKey: FOLLOWING_HOSTS_KEY });
  void queryClient.invalidateQueries({ queryKey: MY_EVENTS_KEY });
  void queryClient.invalidateQueries({ queryKey: meQuery().queryKey, exact: true });
}

/**
 * 만들기 전에 알던 가장 새 내 호스트 id(없으면 0) — 끊긴 PH-2 뒤 "방금 만든 호스트"를 전부터 있던 것과 가른다. GH-1(id 큰 순) 첫 줄과
 * GM-1 `hosts`(최대 10개) 중 큰 값. 둘 다 없거나 GM-1이 일부만 담고 있으면 모른다(null)
 */
export function newestKnownHostId(queryClient: QueryClient): number | null {
  const list = queryClient.getQueryData(myHostsQuery().queryKey)?.pages[0]?.content;
  const me = queryClient.getQueryData(meQuery().queryKey);
  if (!list && !(me && me.hostCount <= me.hosts.length)) return null;
  return Math.max(
    0,
    ...(list ?? []).map((h) => h.hostId),
    ...(me?.hosts ?? []).map((h) => h.hostId),
  );
}

/** 끊긴 PH-2가 반영됐는지 GH-1에서 본다 — 전에 없던, 내가 마스터인, 같은 이름의 호스트. 확실하지 않으면 null */
export async function findCreatedHost(
  queryClient: QueryClient,
  name: string,
  newestBefore: number | null,
): Promise<{ hostId: number } | null> {
  if (newestBefore === null) return null;
  const { pages } = await queryClient.fetchInfiniteQuery({
    ...myHostsQuery(),
    ...lostCheckOptions(myHostsQuery().queryKey),
  });
  const created = pages[0]?.content.find(
    (h) => h.hostId > newestBefore && h.name === name.trim() && can(h.myRole, 'deleteHost'),
  );
  return created ? { hostId: created.hostId } : null;
}

/** 멤버 변경 3종(PH-10 · DH-11 · PH-12)의 응답 = 변경 뒤 멤버 전체 목록 → GH-6 키에 그대로 */
export function applyMembers(queryClient: QueryClient, hostId: string, members: HostMember[]) {
  putFresh(queryClient, hostMembersQuery(hostId).queryKey, members);
}

/**
 * 멤버 수가 바뀌었다(초대·삭제) — 호스트 홈의 `memberCount`(GH-3 공개·viewer). GH-6 키(`['hosts', id, 'members']`)는 방금 넣었으므로
 * 접두가 아니라 두 키만 정확히 무효화한다.
 */
export function invalidateHostSummary(queryClient: QueryClient, hostId: string) {
  void queryClient.invalidateQueries({ queryKey: hostDetailQuery(hostId).queryKey, exact: true });
  void queryClient.invalidateQueries({ queryKey: hostViewerQuery(hostId).queryKey, exact: true });
}

/**
 * PH-4 성공 — 응답(GH-3과 같은 모양, 요청자 기준)을 viewer 키에 넣고, 이름·소개·이미지·연락처를 보여 주는 다른 쿼리를 무효화한다:
 * 공개 GH-3(호스트 홈), GH-1(카드 이름·이미지), GE-1(카드의 호스트 이름), GM-1(햄버거 호스트 줄 이름·이미지).
 */
export function applyUpdatedHost(queryClient: QueryClient, hostId: string, host: HostViewer) {
  putFresh(queryClient, hostViewerQuery(hostId).queryKey, host);
  void queryClient.invalidateQueries({ queryKey: hostDetailQuery(hostId).queryKey, exact: true });
  void queryClient.invalidateQueries({ queryKey: MY_HOSTS_KEY });
  void queryClient.invalidateQueries({ queryKey: MY_EVENTS_KEY });
  void queryClient.invalidateQueries({ queryKey: meQuery().queryKey, exact: true });
}

/**
 * 마스터 양도(PH-12) 뒤 — 응답(멤버 전체 목록)의 내 역할을 GH-3 viewer에 바로 넣고(버튼이 새 역할 기준으로), `myRole`을 주는 쿼리를 모두 무효화한다(plan P10b, patterns §22):
 * GH-1(`MY_HOSTS_KEY`), GH-3 viewer, GE-1(`MY_EVENTS_KEY`), GE-3(`['events', id, 'manage']` — 어느 공연이 이 호스트 것인지 몰라 모양 전체),
 * 그리고 GM-1(`hosts[].myRole` — 햄버거 호스트 줄).
 * 다른 멤버의 역할 변경(PH-10)은 내 `myRole`을 바꾸지 않으므로 부르지 않는다.
 */
export function applyTransferredMaster(
  queryClient: QueryClient,
  hostId: string,
  members: HostMember[],
) {
  applyMembers(queryClient, hostId, members);
  const me = queryClient.getQueryData(meQuery().queryKey);
  const mine = members.find((m) => m.userId === me?.userId);
  if (mine) {
    queryClient.setQueryData(hostViewerQuery(hostId).queryKey, (prev) =>
      prev ? { ...prev, myRole: mine.role } : prev,
    );
  }
  void queryClient.invalidateQueries({ queryKey: MY_HOSTS_KEY });
  void queryClient.invalidateQueries({ queryKey: hostViewerQuery(hostId).queryKey, exact: true });
  void queryClient.invalidateQueries({ queryKey: MY_EVENTS_KEY });
  void queryClient.invalidateQueries({ predicate: (q) => isEventManageQueryKey(q.queryKey) });
  void queryClient.invalidateQueries({ queryKey: meQuery().queryKey, exact: true });
}
