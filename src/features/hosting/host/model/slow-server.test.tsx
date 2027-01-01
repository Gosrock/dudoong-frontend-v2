import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { act } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { saveStoredEvent, storedEvent } from '@/api/__mocks__/event-store';
import { resetHostMockState } from '@/api/__mocks__/host.handlers';
import { resetHostingStore } from '@/api/__mocks__/hosting.handlers';
import { resetMeStore } from '@/api/__mocks__/me.handlers';
import { server } from '@/api/__mocks__/server';
import { myHostsQuery } from '@/api/host/queries';
import { meQuery } from '@/api/me/queries';
import { flattenPages } from '@/api/shared/page';
import { typeInto } from '@/features/hosting/shared/model/rhf-test';
import { installLoggedInFetch } from '@/test/login-fetch';
import { recordRequests } from '@/test/requests';
import { open, run } from '@/test/slow-server';

import { useDeleteHost } from './useDeleteHost';
import { useHostInvitations } from './useHostInvitations';
import { useHostMembers } from './useHostMembers';
import { useHostSettings } from './useHostSettings';
import { useInviteMembers } from './useInviteMembers';

const nav = vi.hoisted(() => ({
  router: { replace: vi.fn(), push: vi.fn() },
  search: { value: '' },
}));
vi.mock('next/navigation', () => ({
  useRouter: () => nav.router,
  useSearchParams: () => new URLSearchParams(nav.search.value),
}));

let restore: () => void;
const resetStores = () => {
  resetHostMockState();
  resetHostingStore();
  resetMeStore();
};
beforeEach(() => {
  resetStores();
  nav.search.value = '';
  restore = installLoggedInFetch();
});
afterEach(() => {
  vi.restoreAllMocks();
  nav.router.replace.mockReset();
  nav.router.push.mockReset();
  restore();
  resetStores();
});

describe('멤버 · 호스트 — 느린 서버(patterns §6)', () => {
  const useMembersScreen = () => ({
    members: useHostMembers('11'),
    invite: useInviteMembers('11', 'MASTER'),
    invitations: useHostInvitations('11', 'MASTER'),
  });
  type Members = ReturnType<typeof useMembersScreen>['members'];
  const removable = (m: Members) => m.members.find((x) => x.actions.remove)!;

  it('내보내기(DH-11)', async () => {
    const { result, stall } = await open(useMembersScreen);
    const { userId } = removable(result.current.members);
    stall();
    expect(await run(() => result.current.members.remove(userId))).toBe(true);
    expect(result.current.members.pendingUserId).toBeNull();
    expect(result.current.members.members.map((m) => m.userId)).not.toContain(userId);
  });

  it('역할 변경(PH-10)', async () => {
    const { result, stall } = await open(useMembersScreen);
    const target = result.current.members.members.find((m) => m.actions.changeRoleTo)!;
    const role = target.actions.changeRoleTo!;
    stall();
    expect(await run(() => result.current.members.changeRole(target.userId, role))).toBe(true);
    expect(result.current.members.members.find((m) => m.userId === target.userId)?.role).toBe(role);
  });

  it('마스터 양도(PH-12) — 내 버튼이 바로 새 역할 기준으로', async () => {
    const { result, stall } = await open(useMembersScreen);
    const target = result.current.members.members.find((m) => m.actions.transfer)!;
    stall();
    expect(await run(() => result.current.members.transferMaster(target.userId))).toBe(true);
    expect(result.current.members.pendingUserId).toBeNull();
    const mine = result.current.members.members.find((m) => m.isMe)!;
    expect(result.current.members.myRole).toBe(mine.role);
    expect(result.current.members.members.some((m) => m.actions.transfer)).toBe(false);
  });

  it('초대(H-16)', async () => {
    const { result, stall } = await open(useMembersScreen);
    act(() =>
      result.current.invite.form.setValue('rows.0.email', 'slow@example.com', {
        shouldDirty: true,
      }),
    );
    stall();
    expect(await run(() => result.current.invite.submit())).toBe(true);
    expect(result.current.invite.submitting).toBe(false);
  });

  it('호스트 설정 저장(PH-4)', async () => {
    const { result, stall } = await open(() => {
      useQuery(meQuery());
      return useHostSettings('11');
    });
    typeInto(result.current.form, 'name', '고스락 밴드');
    stall();
    expect(await run(() => result.current.save())).toBe(true);
    expect(result.current.host.name).toBe('고스락 밴드');
    expect(result.current.dirty).toBe(false);
  });

  it('호스트 삭제(H-22) — 내 호스트 목록에서 바로 빠진다', async () => {
    for (const id of [...Array(200).keys()].map((i) => i + 1)) {
      const e = storedEvent(id);
      if (e?.host.hostId === 11) saveStoredEvent({ ...e, status: 'PREPARING' });
    }
    const { result, stall } = await open(() => ({
      del: useDeleteHost('11'),
      me: useQuery(meQuery()),
      hosts: useInfiniteQuery(myHostsQuery()),
    }));
    expect(result.current.del.deletion.kind).toBe('ready');
    stall();
    expect(await run(() => result.current.del.remove())).toBe(true);
    expect(result.current.del.deleting).toBe(false);
    expect(
      flattenPages(result.current.hosts.data, (h) => h.hostId).map((h) => h.hostId),
    ).not.toContain(11);
  });

  it('이미 지워진 호스트(404) → missing(확인 창 닫고 공연준비 홈으로), 목록에서 뺀다(#809)', async () => {
    for (let id = 1; id < 200; id += 1) {
      const e = storedEvent(id);
      if (e?.host.hostId === 11) saveStoredEvent({ ...e, status: 'PREPARING' });
    }
    server.use(
      http.delete('*/api/v2/hosts/11', () =>
        HttpResponse.json(
          { success: false, status: 404, code: 'Host_404_1', reason: '호스트를 찾을 수 없어요.' },
          { status: 404 },
        ),
      ),
    );
    const { result } = await open(() => ({
      del: useDeleteHost('11'),
      hosts: useInfiniteQuery(myHostsQuery()),
    }));
    const sent = recordRequests();
    const { remove } = result.current.del;
    // 더블클릭해도 한 번만(#808)
    expect(await run(() => Promise.all([remove(), remove()]))).toEqual(['missing', false]);
    expect((await sent.lines()).filter((l) => l.startsWith('DELETE'))).toHaveLength(1);
  });
});
