import { type QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { getResponse, http } from 'msw';
import { type ReactNode, Suspense } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { setEventCancelScenario } from '@/api/__mocks__/event-store';
import { guestOrdersOf } from '@/api/__mocks__/guest-store';
import { handlers } from '@/api/__mocks__/handlers';
import { resetHostMockState } from '@/api/__mocks__/host.handlers';
import { actAsRole } from '@/api/__mocks__/host-store';
import { resetHostingStore } from '@/api/__mocks__/hosting.handlers';
import { EVENT_ERROR_REASONS, hostingEventSets } from '@/api/__mocks__/hosting-event.handlers';
import { server } from '@/api/__mocks__/server';
import { eventManageQuery, MY_EVENTS_KEY } from '@/api/event/queries';
import { sentEvents } from '@/test/analytics';
import { errorToast, expectErrorToast } from '@/test/error-toast';
import { installLoggedInFetch } from '@/test/login-fetch';
import { fastForward, loseResponse, stallGets } from '@/test/lost-response';
import { createTestQueryClient } from '@/test/render';
import { recordRequests } from '@/test/requests';

import {
  CANCEL_EVENT_UNCERTAIN_MESSAGE,
  CANCEL_EVENT_UNSUPPORTED_MESSAGE,
  CANCEL_REASON_INVALID_MESSAGE,
} from './event-cancel';
import { useEventCancel } from './useEventCancel';

vi.mock('@/utils/analytics/gtag', { spy: true });

/** 고스락(11, mock 사용자 마스터)의 등록된 시작 전 공연 — 예매자 주문이 있다 */
const EVENT = '101';

let restore: () => void;
beforeEach(() => {
  resetHostMockState();
  resetHostingStore();
  restore = installLoggedInFetch();
});
afterEach(() => {
  vi.restoreAllMocks();
  restore();
  resetHostMockState();
  resetHostingStore();
});

const wrapperOf = (queryClient: QueryClient) =>
  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <Suspense fallback="불러오는 중">{children}</Suspense>
      </QueryClientProvider>
    );
  };
function setup(queryClient = createTestQueryClient()) {
  return {
    ...renderHook(() => useEventCancel(EVENT), { wrapper: wrapperOf(queryClient) }),
    queryClient,
  };
}
type Hook = ReturnType<typeof setup>['result'];
const queryOf = (qc: QueryClient) => qc.getQueryData(eventManageQuery(EVENT).queryKey);
const loaded = (result: Hook) => waitFor(() => expect(result.current).not.toBeNull());
const targets = () =>
  guestOrdersOf(Number(EVENT)).filter(
    (o) => o.status === 'PENDING_APPROVE' || o.status === 'APPROVED',
  );

describe('공연 취소 E-11 — useEventCancel', () => {
  it('마스터: 사유를 넣고 취소 → POST {reason}(앞뒤 공백 제거) · GE-3에 canceledAt · 결과 · 목록 무효화', async () => {
    const left = targets().length;
    const { result, queryClient } = setup();
    await loaded(result);
    expect(result.current.canCancel).toBe(true);
    expect(result.current.canceled).toBe(false);
    expect(result.current.canRetry).toBe(false);
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    const sent = recordRequests();
    act(() => result.current.setReason('  공연장 사정  '));
    let outcome: unknown;
    await act(async () => {
      outcome = await result.current.cancel();
    });
    expect(outcome).toBe(true);
    expect((await sent.list()).filter((r) => r.method === 'POST')).toMatchObject([
      { path: `/api/v2/events/${EVENT}/cancel`, body: { reason: '공연장 사정' } },
    ]);
    await waitFor(() => expect(result.current.canceled).toBe(true));
    expect(result.current.cancelReason).toBe('공연장 사정');
    expect(result.current.canCancel).toBe(false);
    expect(result.current.reason).toBe('');
    expect(result.current.result).toMatchObject({ remaining: 0, failed: 0 });
    expect(result.current.result!.refused + result.current.result!.canceled).toBe(left);
    // 처리 결과 줄은 다시 읽은 GE-3 `cancelResult`로(재조회를 기다리지 않고 창을 닫는다)
    await waitFor(() =>
      expect(result.current.processed).toMatch(new RegExp(`^주문 ${left}건을 거절·취소했`)),
    );
    // 남은 주문이 없으면 [다시 처리]를 숨긴다
    expect(result.current.canRetry).toBe(false);
    const keys = invalidate.mock.calls.map(([f]) => f?.queryKey);
    expect(keys).toEqual(
      expect.arrayContaining([['events', EVENT], ['events', 'infinite'], ['home'], MY_EVENTS_KEY]),
    );
    expect(queryClient.getQueryData(eventManageQuery(EVENT).queryKey)).toMatchObject({
      status: 'OPEN',
      cancelReason: '공연장 사정',
    });
  });

  it('남은 주문이 없으면 GE-3을 다시 읽는 동안에도 [주문 처리하기]가 보이지 않는다', async () => {
    const seen: boolean[] = [];
    const { result } = renderHook(
      () => {
        const c = useEventCancel(EVENT);
        if (c.canceled) seen.push(c.canRetry);
        return c;
      },
      { wrapper: wrapperOf(createTestQueryClient()) },
    );
    await loaded(result);
    act(() => result.current.setReason('사유'));
    await act(async () => void (await result.current.cancel()));
    expect(seen.length).toBeGreaterThan(0);
    expect(seen).not.toContain(true);
  });

  it('[취소하기] 더블클릭(다시 그리기 전 두 번) → POST는 한 번만, 실패 안내 없음(#808)', async () => {
    const { result } = setup();
    await loaded(result);
    act(() => result.current.setReason('공연장 사정'));
    const sent = recordRequests();
    const { cancel } = result.current;
    let oks: unknown[] = [];
    await act(async () => {
      oks = await Promise.all([cancel(), cancel()]);
    });
    expect(oks).toEqual([true, false]);
    expect((await sent.lines()).filter((l) => l.startsWith('POST'))).toHaveLength(1);
    expect(errorToast).not.toHaveBeenCalled();
    expect(sentEvents()).toEqual([['cancel_event', { event_id: EVENT }]]);
  });

  it('사유가 비면 요청하지 않고 칸 오류, 입력하면 지운다', async () => {
    const { result } = setup();
    await loaded(result);
    const sent = recordRequests();
    let outcome: unknown;
    await act(async () => {
      outcome = await result.current.cancel();
    });
    expect(outcome).toBe(false);
    expect(result.current.reasonError).toBe('취소 사유를 입력해 주세요.');
    expect(await sent.list()).toEqual([]);
    act(() => result.current.setReason('사'));
    expect(result.current.reasonError).toBeNull();
  });

  it('남은 주문(상한 · 실패)이 있으면 [다시 처리] — 같은 API, 처음 사유로, 다 끝나면 숨김', async () => {
    const first = targets()
      .sort((a, b) => a.seq - b.seq)
      .map((o) => o.orderUuid)[0]!;
    setEventCancelScenario({ limit: 1, failOnce: [first] });
    const { result } = setup();
    await loaded(result);
    act(() => result.current.setReason('사유'));
    await act(async () => void (await result.current.cancel()));
    await waitFor(() => expect(result.current.canRetry).toBe(true));
    setEventCancelScenario({ limit: 100 });
    const sent = recordRequests();
    let ok: unknown;
    await act(async () => {
      ok = await result.current.retry();
    });
    expect(ok).toBe(true);
    expect((await sent.list()).filter((r) => r.method === 'POST')).toMatchObject([
      { body: { reason: '사유' } },
    ]);
    expect(result.current.canRetry).toBe(false);
    expect(sentEvents()).toEqual([['cancel_event', { event_id: EVENT }]]);
  });

  it('운영 2.5.3(GE-3에 남은 수 없음): 취소된 공연을 새로 열면 마스터는 [다시 처리]를 본다 — 일반 멤버는 안내만', async () => {
    const { result: first } = setup();
    await loaded(first);
    act(() => first.current.setReason('사유'));
    await act(async () => void (await first.current.cancel()));

    server.use(...hostingEventSets.manageWithoutCancelRemaining(Number(EVENT)));
    const fresh = setup();
    await waitFor(() => expect(fresh.result.current.canceled).toBe(true));
    expect(fresh.result.current.canRetry).toBe(true);
    expect(fresh.result.current.contactCount).toBeNull();

    actAsRole(11, 'GUEST');
    const guest = setup();
    await waitFor(() => expect(guest.result.current.canceled).toBe(true));
    expect(guest.result.current.canRetry).toBe(false);
    expect(guest.result.current.canCancel).toBe(false);
  });

  it('2.5.9: 취소된 공연을 새로 열면 GE-3 남은 수로 — 남은 주문이 있으면 [다시 처리], 0이면 숨김', async () => {
    setEventCancelScenario({ limit: 1 });
    const { result: first } = setup();
    await loaded(first);
    act(() => first.current.setReason('사유'));
    await act(async () => void (await first.current.cancel()));
    const left = targets().length;
    expect(left).toBeGreaterThan(0);
    await waitFor(() => expect(first.current.processed).not.toBeNull());
    const processed = first.current.processed;
    expect(processed).toMatch(/^주문 1건을/);

    const fresh = setup();
    await waitFor(() => expect(fresh.result.current.canceled).toBe(true));
    expect(queryOf(fresh.queryClient)).toMatchObject({
      cancelRemainingCount: left,
      cancelRetryable: true,
    });
    expect(fresh.result.current.canRetry).toBe(true);
    expect(fresh.result.current.contactCount).toBeNull();

    // 처리 결과 수는 새로 열어도 같다(GE-3 `cancelResult` — 2.5.28)
    expect(fresh.result.current.processed).toBe(processed);

    // 다 처리하면 E-11 뒤 GE-3을 다시 읽어 0 → 숨김
    setEventCancelScenario({ limit: 100 });
    await act(async () => void (await fresh.result.current.retry()));
    await waitFor(() =>
      expect(queryOf(fresh.queryClient)).toMatchObject({ cancelRemainingCount: 0 }),
    );
    expect(fresh.result.current.canRetry).toBe(false);
    // 여러 번 처리한 합
    expect(fresh.result.current.processed).toMatch(new RegExp(`^주문 ${left + 1}건을`));

    const reopened = setup();
    await waitFor(() => expect(reopened.result.current.canceled).toBe(true));
    expect(reopened.result.current.canRetry).toBe(false);
    expect(reopened.result.current.contactCount).toBeNull();
    expect(reopened.result.current.processed).toBe(fresh.result.current.processed);
  });

  it('2.5.9: 다시 처리할 수 없는 공연(cancelRetryable false)이면 버튼 대신 고객센터 안내 — 마스터만', async () => {
    setEventCancelScenario({ limit: 1 });
    const { result: first } = setup();
    await loaded(first);
    act(() => first.current.setReason('사유'));
    await act(async () => void (await first.current.cancel()));
    const left = targets().length;
    setEventCancelScenario({ settled: [Number(EVENT)] });

    const fresh = setup();
    await waitFor(() => expect(fresh.result.current.canceled).toBe(true));
    expect(fresh.result.current.canRetry).toBe(false);
    expect(fresh.result.current.contactCount).toBe(left);

    actAsRole(11, 'MANAGER');
    const manager = setup();
    await waitFor(() => expect(manager.result.current.canceled).toBe(true));
    expect(manager.result.current.contactCount).toBeNull();
    expect(manager.result.current.canRetry).toBe(false);
  });

  it.each(['Event_400_28', 'Event_400_29'] as const)(
    '%s → 서버 문구 토스트 + GE-3 다시 읽기, 창은 닫는다(reread)',
    async (code) => {
      server.use(...hostingEventSets.cancelFails(Number(EVENT), code));
      const { result, queryClient } = setup();
      await loaded(result);
      const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
      act(() => result.current.setReason('사유'));
      let outcome: unknown;
      await act(async () => {
        outcome = await result.current.cancel();
      });
      expect(outcome).toBe('reread');
      expectErrorToast(code, EVENT_ERROR_REASONS[code]);
      expect(invalidate).toHaveBeenCalledWith({
        queryKey: eventManageQuery(EVENT).queryKey,
        exact: true,
      });
    },
  );

  it('Event_400_31 → 사유 칸 오류', async () => {
    server.use(...hostingEventSets.cancelFails(Number(EVENT), 'Event_400_31'));
    const { result } = setup();
    await loaded(result);
    act(() => result.current.setReason('사유'));
    await act(async () => void (await result.current.cancel()));
    expect(result.current.reasonError).toBe(CANCEL_REASON_INVALID_MESSAGE);
    expect(errorToast).not.toHaveBeenCalled();
  });

  it('운영 2.5.3(E-11 없음 — 404) → 안내, 화면은 그대로', async () => {
    server.use(...hostingEventSets.cancelUnsupported(Number(EVENT)));
    const { result } = setup();
    await loaded(result);
    act(() => result.current.setReason('사유'));
    await act(async () => void (await result.current.cancel()));
    expect(errorToast).toHaveBeenLastCalledWith(
      CANCEL_EVENT_UNSUPPORTED_MESSAGE,
      'event-cancel:unsupported',
    );
    expect(result.current.canceled).toBe(false);
  });

  it('매니저는 [공연 취소]를 보지 않고 요청하지 않는다', async () => {
    actAsRole(11, 'MANAGER');
    const { result } = setup();
    await loaded(result);
    expect(result.current.canCancel).toBe(false);
    const sent = recordRequests();
    act(() => result.current.setReason('사유'));
    await act(async () => void (await result.current.cancel()));
    expect(await sent.list()).toEqual([]);
  });
});

describe('느린 서버 · 끊긴 취소(스테이징 테스트 버그 4)', () => {
  const CANCEL = '*/api/v2/events/:eventId/cancel';
  async function start() {
    const hook = setup();
    await loaded(hook.result);
    act(() => hook.result.current.setReason('사유'));
    return hook;
  }

  it('취소 응답 뒤 다시 읽는 조회가 멈춰도 창은 닫힌다 — 재조회를 기다리지 않는다', async () => {
    const { result } = await start();
    stallGets('*/api/v2/*');
    let outcome: unknown = 'waiting';
    await act(async () => {
      outcome = await Promise.race([
        result.current.cancel(),
        new Promise((resolve) => setTimeout(() => resolve('waiting'), 1000)),
      ]);
    });
    expect(outcome).toBe(true);
    expect(result.current.pending).toBe(false);
    expect(result.current.canceled).toBe(true);
  });

  it('응답 전에 공연을 다시 읽어 취소된 것이 먼저 보여도 cancel_event는 한 번', async () => {
    const { result, queryClient } = await start();
    let respond = () => {};
    const held = new Promise<void>((resolve) => (respond = resolve));
    server.use(
      http.post(CANCEL, async ({ request }) => {
        const response = await getResponse(handlers, request.clone());
        await held;
        return response;
      }),
    );
    let done: Promise<unknown> = Promise.resolve();
    act(() => void (done = result.current.cancel()));
    await waitFor(async () => {
      await act(() => queryClient.refetchQueries({ queryKey: eventManageQuery(EVENT).queryKey }));
      expect(result.current.canceled).toBe(true);
    });
    expect(sentEvents()).toEqual([]);
    respond();
    await act(async () => void (await done));
    expect(sentEvents()).toEqual([['cancel_event', { event_id: EVENT }]]);
  });

  it('응답이 끊겼지만 이미 취소됨 → GE-3으로 확인하고 true(닫고 결과), E-11은 한 번', async () => {
    const { result } = await start();
    loseResponse('post', CANCEL, { applied: true });
    const sent = recordRequests();
    let outcome: unknown;
    await act(async () => {
      outcome = await result.current.cancel();
    });
    expect(outcome).toBe(true);
    expect(result.current.canceled).toBe(true);
    // 확인하는 동안의 안내만 — 결과를 모른다고 하지 않는다
    expect(errorToast.mock.calls.map(([, id]) => id)).toEqual(['mutation:CHECKING']);
    await waitFor(() => expect(result.current.processed).toMatch(/^주문 \d+건을 거절·취소했/));
    expect((await sent.list()).filter((r) => r.method === 'POST')).toHaveLength(1);
    expect(sentEvents()).toEqual([['cancel_event', { event_id: EVENT }]]);
  });

  it('취소되지 않았으면 → 창은 열린 채(false) 안내, 사유는 남는다', async () => {
    const { result } = await start();
    loseResponse('post', CANCEL, { applied: false });
    let outcome: unknown;
    await act(async () => {
      outcome = await fastForward(() => result.current.cancel());
    });
    expect(outcome).toBe(false);
    expect(errorToast).toHaveBeenLastCalledWith(
      CANCEL_EVENT_UNCERTAIN_MESSAGE,
      'event-cancel:uncertain',
    );
    expect(result.current.reason).toBe('사유');
    expect(result.current.canceled).toBe(false);
  });
});
