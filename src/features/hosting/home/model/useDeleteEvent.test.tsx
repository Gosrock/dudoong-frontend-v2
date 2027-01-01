import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { resetHostMockState } from '@/api/__mocks__/host.handlers';
import { resetHostingStore } from '@/api/__mocks__/hosting.handlers';
import { EVENT_ERROR_REASONS, hostingEventSets } from '@/api/__mocks__/hosting-event.handlers';
import { server } from '@/api/__mocks__/server';
import { MY_EVENTS_KEY } from '@/api/event/queries';
import { MY_HOSTS_KEY } from '@/api/host/queries';
import { errorToast, expectErrorToast } from '@/test/error-toast';
import { installLoggedInFetch } from '@/test/login-fetch';
import { createTestQueryClient } from '@/test/render';
import { recordRequests } from '@/test/requests';

import { useDeleteEvent } from './useDeleteEvent';

let restore: () => void;
beforeEach(() => {
  resetHostMockState();
  resetHostingStore();
  restore = installLoggedInFetch();
});
afterEach(() => {
  vi.restoreAllMocks();
  restore();
  resetHostingStore();
});

function setup() {
  const queryClient = createTestQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return { ...renderHook(() => useDeleteEvent(), { wrapper }), queryClient };
}

const preparing = { eventId: 140, status: 'PREPARING' as const, myRole: 'MASTER' as const };

describe('공연 삭제(DE-9) — 준비중 공연 카드 ⋮', () => {
  it('준비중 + 매니저 이상: DELETE → GE-1·GH-1 무효화', async () => {
    const { result, queryClient } = setup();
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    const sent = recordRequests();
    let ok: unknown = false;
    await act(async () => {
      ok = await result.current.deleteEvent(preparing);
    });
    expect(ok).toBe(true);
    expect(await sent.lines()).toEqual(['DELETE /api/v2/events/140']);
    expect(invalidate.mock.calls.map(([f]) => f?.queryKey)).toEqual([MY_EVENTS_KEY, MY_HOSTS_KEY]);
  });

  it.each([
    ['일반 멤버', { ...preparing, myRole: 'GUEST' as const }],
    ['등록된 공연', { ...preparing, eventId: 101, status: 'OPEN' as const }],
  ])('%s는 요청하지 않는다', async (_, event) => {
    const { result } = setup();
    const sent = recordRequests();
    await act(() => result.current.deleteEvent(event));
    expect(await sent.list()).toEqual([]);
  });

  it('더블클릭(다시 그리기 전 두 번) → DELETE는 한 번만(#808)', async () => {
    const { result } = setup();
    const sent = recordRequests();
    const { deleteEvent } = result.current;
    let oks: unknown[] = [];
    await act(async () => {
      oks = await Promise.all([deleteEvent(preparing), deleteEvent(preparing)]);
    });
    expect(oks).toEqual([true, false]);
    expect(await sent.lines()).toEqual(['DELETE /api/v2/events/140']);
  });

  it('에러 분기 Event_404_1(먼저 지워짐) → 서버 문구 토스트 + 목록에서 빼고 missing(확인 창 닫음, #809)', async () => {
    const reason = '공연을 찾을 수 없어요.';
    server.use(
      http.delete('*/api/v2/events/140', () =>
        HttpResponse.json(
          { success: false, status: 404, code: 'Event_404_1', reason },
          { status: 404 },
        ),
      ),
    );
    const { result, queryClient } = setup();
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    let outcome: unknown;
    await act(async () => {
      outcome = await result.current.deleteEvent(preparing);
    });
    expect(outcome).toBe('missing');
    expectErrorToast('Event_404_1', reason);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: MY_EVENTS_KEY });
  });

  it('403(그새 일반 멤버가 됨) → 서버 문구 토스트 + 목록 다시 읽기, reread(확인 창 닫음, #809)', async () => {
    server.use(
      http.delete('*/api/v2/events/140', () =>
        HttpResponse.json(
          { success: false, status: 403, code: 'HOST_403_2', reason: '권한이 없어요.' },
          { status: 403 },
        ),
      ),
    );
    const { result, queryClient } = setup();
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    let outcome: unknown;
    await act(async () => {
      outcome = await result.current.deleteEvent(preparing);
    });
    expect(outcome).toBe('reread');
    expect(errorToast).toHaveBeenCalledTimes(1);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: MY_EVENTS_KEY });
  });

  it('에러 분기 Event_400_19(그사이 등록됨) → GE-1 다시 읽기 + 서버 문구 토스트 + blocked(확인 창 닫음)', async () => {
    server.use(...hostingEventSets.deleteFails(140, 'Event_400_19'));
    const { result, queryClient } = setup();
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    let outcome: unknown;
    await act(async () => {
      outcome = await result.current.deleteEvent(preparing);
    });
    // false가 아니어야 openConfirm이 닫힌다(patterns §6) — 다시 읽은 목록 · 안내가 답
    expect(outcome).toBe('blocked');
    expectErrorToast('Event_400_19', EVENT_ERROR_REASONS.Event_400_19);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: MY_EVENTS_KEY });
  });
});
