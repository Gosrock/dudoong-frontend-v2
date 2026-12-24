import { useQuery } from '@tanstack/react-query';
import { act, waitFor } from '@testing-library/react';
import { http } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { resetHostMockState } from '@/api/__mocks__/host.handlers';
import { resetHostingStore } from '@/api/__mocks__/hosting.handlers';
import { resetMeStore } from '@/api/__mocks__/me.handlers';
import { ok } from '@/api/__mocks__/respond';
import { server } from '@/api/__mocks__/server';
import { eventManageQuery } from '@/api/event/queries';
import { ticketItemsManageQuery } from '@/api/ticket-item/queries';
import { installLoggedInFetch } from '@/test/login-fetch';
import { open, run } from '@/test/slow-server';

import { useOptionEditor } from './useOptionEditor';
import { useTicketForm } from './useTicketForm';
import { useTicketList } from './useTicketList';
import { useTicketOptions } from './useTicketOptions';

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

const EVENT = '101';

describe('티켓 · 옵션 — 느린 서버(patterns §6)', () => {
  /** 공연 스코프 레이아웃(GE-3) · 티켓 목록(T-1)이 떠 있는 화면 */
  const inScope =
    <T,>(useHook: () => T, eventId = EVENT) =>
    () => {
      useQuery(eventManageQuery(eventId));
      useQuery(ticketItemsManageQuery(eventId));
      return useHook();
    };
  const NOW = () => new Date('2026-10-29T03:00:00Z');

  it('새 티켓(T-2) — 목록으로 이동하고 만든 티켓이 있다', async () => {
    const { result, stall, queryClient } = await open(
      inScope(() => useTicketForm('140', null, { now: NOW }), '140'),
    );
    act(() => {
      result.current.set.payType('FREE');
      result.current.set.name('초대권');
    });
    stall();
    expect(await run(() => result.current.save())).toBe(true);
    expect(nav.router.replace).toHaveBeenCalledWith('/hosting/events/140/tickets');
    expect(queryClient.getQueryData(ticketItemsManageQuery('140').queryKey)).toHaveLength(1);
  });

  it('티켓 수정(T-3) — 목록으로', async () => {
    const { result, stall } = await open(inScope(() => useTicketForm(EVENT, 503, { now: NOW })));
    act(() => result.current.set.name('바꾼 이름'));
    stall();
    expect(await run(() => result.current.save())).toBe(true);
    expect(nav.router.replace).toHaveBeenCalledWith('/hosting/events/101/tickets');
  });

  it('삭제(T-4)', async () => {
    const { result, stall } = await open(inScope(() => useTicketList(EVENT, { now: NOW })));
    const id = result.current.cards.find((c) => c.menu.some((m) => m.action === 'delete'))!.ticket
      .ticketItemId;
    stall();
    expect(await run(() => result.current.remove(id))).toBe(true);
    expect(result.current.pendingId).toBeNull();
    expect(result.current.cards.map((c) => c.ticket.ticketItemId)).not.toContain(id);
  });

  it('옵션 수정(O-7)', async () => {
    const list = await open(inScope(() => useTicketOptions(EVENT, 503)));
    await act(() => list.result.current.addExamples([list.result.current.examples[0]!.name]));
    const { optionId } = list.result.current.attached[0]!;
    list.unmount();
    const { result, stall } = await open(inScope(() => useOptionEditor(EVENT, 503, optionId)));
    act(() => result.current.fields.set.name('바꾼 질문'));
    stall();
    expect(await run(() => result.current.save())).toBe(true);
    expect(result.current.busy).toBe(false);
  });
});

describe('늦게 온 옛 값', () => {
  it('앞선 다시 읽기가 끝나기 전에 저장하면 — 늦게 온 옛 목록이 저장한 값을 덮지 않는다', async () => {
    const { result, queryClient } = await open(() =>
      useTicketList(EVENT, { now: () => new Date('2026-10-29T03:00:00Z') }),
    );
    const { queryKey } = ticketItemsManageQuery(EVENT);
    const before = queryClient.getQueryData(queryKey);
    // 변경 전 목록을 들고 늦게 답하는 조회(한 번)
    let answer = () => {};
    let arrived = false;
    const gate = new Promise<void>((resolve) => (answer = resolve));
    server.use(
      http.get(
        '*/api/v2/events/101/ticket-items/manage',
        async () => {
          arrived = true;
          await gate;
          return ok(before);
        },
        { once: true },
      ),
    );
    void queryClient.invalidateQueries({ queryKey, exact: true });
    await waitFor(() => expect(arrived).toBe(true));
    const id = result.current.cards.find((c) => c.menu.some((m) => m.action === 'suspend'))!.ticket
      .ticketItemId;
    await act(() => result.current.suspend(id));
    await act(async () => answer());
    await waitFor(() => expect(queryClient.isFetching()).toBe(0));
    expect(
      result.current.cards.find((c) => c.ticket.ticketItemId === id)!.menu.map((m) => m.action),
    ).toContain('resume');
  });
});
