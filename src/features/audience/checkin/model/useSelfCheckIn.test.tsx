import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { type ReactNode, StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { checkInHandlers } from '@/api/__mocks__/check-in.handlers';
import {
  CHECK_IN_TOKEN,
  hostCheckIn,
  resetTicketStore,
  TICKET_UUID,
} from '@/api/__mocks__/fixtures/my-ticket';
import { server } from '@/api/__mocks__/server';
import { SelfCheckInRequestSchema } from '@/api/check-in/schema';
import { sentEvents } from '@/test/analytics';
import { errorToast } from '@/test/error-toast';
import { installLoggedInFetch } from '@/test/login-fetch';
import { createTestQueryClient } from '@/test/render';
import { recordRequests } from '@/test/requests';

import { useSelfCheckIn } from './useSelfCheckIn';

let restore: () => void;
beforeEach(() => {
  resetTicketStore();
  restore = installLoggedInFetch();
});
afterEach(() => {
  vi.restoreAllMocks();
  restore();
});

/**
 * 연다 — 미리보기(PQ-5b)가 끝나기를 기다렸다가 기본은 [입장하기](`start`)까지 누른다(이슈 #106 §6 확인 단계). `start: false`면 연 채로
 */
async function open(token: string | null, { start = true } = {}) {
  const queryClient = createTestQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <StrictMode>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </StrictMode>
  );
  const rendered = renderHook(() => useSelfCheckIn(token), { wrapper });
  await waitFor(() => expect(rendered.result.current.state.status).not.toBe('previewing'));
  if (start) act(() => rendered.result.current.start());
  return { ...rendered, queryClient };
}

/** 여러 장 공연을 열어 고르는 화면까지 */
async function openSelect() {
  const rendered = await open(CHECK_IN_TOKEN.multi);
  await waitFor(() => expect(rendered.result.current.state.status).toBe('select'));
  return rendered;
}

const posts = async (sent: ReturnType<typeof recordRequests>) =>
  (await sent.list()).filter((r) => r.method === 'POST' && r.path === '/api/v2/check-ins/self');

describe('셀프 체크인 — 미리보기 없이(옛 서버 404) useSelfCheckIn(PQ-5)', () => {
  beforeEach(() => server.use(...checkInHandlers.previewMissing));

  it('열면 요청 없이 확인 단계(ready) — [입장하기]를 눌러야 보낸다(이슈 #106 §6)', async () => {
    const sent = recordRequests();
    const { result } = await open(CHECK_IN_TOKEN.single, { start: false });
    expect(result.current.state.status).toBe('ready');
    await new Promise((r) => setTimeout(r, 50));
    expect(await posts(sent)).toEqual([]);
    expect(result.current.state.status).toBe('ready');
  });

  it('1장이면 [입장하기]에 {token}을 한 번만 보내 입장 완료(두 번 눌러도 · StrictMode에서도 한 번)', async () => {
    const sent = recordRequests();
    const { result } = await open(CHECK_IN_TOKEN.single);
    expect(result.current.state.status).toBe('checking');
    act(() => result.current.start());
    await waitFor(() => expect(result.current.state.status).toBe('result'));
    expect(result.current.state).toMatchObject({
      view: { result: 'ENTERED', title: '입장이 완료됐어요', ticket: { ownerName: '두둥이' } },
    });
    const sentPosts = await posts(sent);
    expect(sentPosts.map((r) => r.body)).toEqual([{ token: CHECK_IN_TOKEN.single }]);
    expect(SelfCheckInRequestSchema.safeParse(sentPosts[0]!.body).success).toBe(true);
    expect(sentEvents()).toEqual([['check_in', { method: 'self_qr' }]]);
  });

  it('여러 장이면 후보를 고르고, 고른 티켓으로 {token, ticketUuid}를 다시 보낸다', async () => {
    const sent = recordRequests();
    const { result } = await open(CHECK_IN_TOKEN.multi);
    await waitFor(() => expect(result.current.state.status).toBe('select'));
    if (result.current.state.status !== 'select') throw new Error();
    expect(result.current.state.candidates.map((c) => c.ticketUuid)).toEqual([
      TICKET_UUID.approved,
      TICKET_UUID.received,
    ]);
    act(() => result.current.enter([TICKET_UUID.received]));
    await waitFor(() => expect(result.current.state.status).toBe('result'));
    expect(result.current.state).toMatchObject({ view: { result: 'ENTERED' } });
    expect((await posts(sent)).map((r) => r.body)).toEqual([
      { token: CHECK_IN_TOKEN.multi },
      { token: CHECK_IN_TOKEN.multi, ticketUuid: TICKET_UUID.received },
    ]);
  });

  it('후보에 없는 uuid는 보내지 않는다', async () => {
    const sent = recordRequests();
    const { result } = await open(CHECK_IN_TOKEN.multi);
    await waitFor(() => expect(result.current.state.status).toBe('select'));
    act(() => result.current.enter([TICKET_UUID.othersInSameEvent]));
    expect(result.current.state.status).toBe('select');
    expect(await posts(sent)).toHaveLength(1);
  });

  it('고른 티켓이 남의 것(IssuedTicket_400_1)이면 "내 티켓이 아니에요" → [티켓 다시 고르기]로 고르는 화면', async () => {
    const sent = recordRequests();
    const { result } = await openSelect();
    server.use(...checkInHandlers.fails('IssuedTicket_400_1'));
    act(() => result.current.enter([TICKET_UUID.approved]));
    await waitFor(() =>
      expect(result.current.state).toMatchObject({
        status: 'error',
        error: { kind: 'NOT_MY_TICKET', title: '내 티켓이 아니에요', canRetry: false },
      }),
    );
    expect(sentEvents()).toEqual([
      ['error_shown', { error_code: 'IssuedTicket_400_1' }],
      ['check_in_fail', { method: 'self_qr', reason: 'not_my_ticket' }],
    ]);
    act(() => result.current.reselect());
    // 미리보기를 다시 못 읽으면 전 목록 그대로
    await waitFor(() => expect(result.current.state).toMatchObject({ status: 'select' }));
    if (result.current.state.status !== 'select') throw new Error();
    expect(result.current.state.candidates).toHaveLength(2);
    expect(await posts(sent)).toHaveLength(2);
  });

  it('고른 한 장이 실패하면 [다시 시도]는 그 티켓을 다시 보낸다(토큰만 보내면 다른 티켓이 입장될 수 있다)', async () => {
    const sent = recordRequests();
    const { result } = await openSelect();
    server.use(...checkInHandlers.serverError);
    act(() => result.current.enter([TICKET_UUID.received]));
    await waitFor(() =>
      expect(result.current.state).toMatchObject({ status: 'error', error: { kind: 'FAILED' } }),
    );
    server.resetHandlers();
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.state.status).toBe('result'));
    expect((await posts(sent)).slice(1).map((r) => r.body)).toEqual([
      { token: CHECK_IN_TOKEN.multi, ticketUuid: TICKET_UUID.received },
      { token: CHECK_IN_TOKEN.multi, ticketUuid: TICKET_UUID.received },
    ]);
  });

  it('토큰이 없거나 틀린 모양이면 요청 없이 "잘못된 체크인 QR"', async () => {
    const sent = recordRequests();
    const { result } = await open(null);
    expect(result.current.state).toMatchObject({ status: 'error', error: { kind: 'INVALID_QR' } });
    expect(await posts(sent)).toEqual([]);
  });

  it.each([
    ['invalid-token', 'INVALID_QR', '잘못된 체크인 QR이에요'],
    [CHECK_IN_TOKEN.ended, 'EVENT_NOT_OPEN', '지금은 입장할 수 없는 공연이에요'],
  ])('%s → %s "%s"(공용 토스트 없음)', async (token, kind, title) => {
    const { result } = await open(token);
    await waitFor(() =>
      expect(result.current.state).toMatchObject({ status: 'error', error: { kind, title } }),
    );
    expect(errorToast).not.toHaveBeenCalled();
  });

  it.each([[CHECK_IN_TOKEN.none, 'OTHER_EVENT', '이 공연 티켓이 없어요']])(
    '%s → %s',
    async (token, resultCode, title) => {
      const { result } = await open(token);
      await waitFor(() =>
        expect(result.current.state).toMatchObject({ view: { result: resultCode, title } }),
      );
    },
  );

  it('입장한 뒤 다시 찍으면 ALREADY_ENTERED(입장 시각)', async () => {
    const first = await open(CHECK_IN_TOKEN.single);
    await waitFor(() => expect(first.result.current.state.status).toBe('result'));
    first.unmount();
    const { result } = await open(CHECK_IN_TOKEN.single);
    await waitFor(() =>
      expect(result.current.state).toMatchObject({
        view: { result: 'ALREADY_ENTERED', description: '2026.10.22 18:40에 입장했어요.' },
      }),
    );
  });

  it('5xx면 FAILED, [다시 시도]로 토큰만 다시 보낸다', async () => {
    server.use(...checkInHandlers.serverError);
    const sent = recordRequests();
    const { result } = await open(CHECK_IN_TOKEN.single);
    await waitFor(() =>
      expect(result.current.state).toMatchObject({
        status: 'error',
        error: { kind: 'FAILED', canRetry: true },
      }),
    );
    server.resetHandlers();
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.state.status).toBe('result'));
    expect((await posts(sent)).map((r) => r.body)).toEqual([
      { token: CHECK_IN_TOKEN.single },
      { token: CHECK_IN_TOKEN.single },
    ]);
  });
});

describe('여러 장 한 번에 입장(Design Sync #608) — 미리보기 없이', () => {
  beforeEach(() => server.use(...checkInHandlers.previewMissing));

  const both = [TICKET_UUID.approved, TICKET_UUID.received];
  const picks = async (sent: ReturnType<typeof recordRequests>) =>
    (await posts(sent)).map((r) => (r.body as { ticketUuid?: string }).ticketUuid).slice(1);
  /** 이 티켓만 `answer`로 답한다. 나머지는 기본 동작 */
  const answerFor = (ticketUuid: string, answer: () => Response) =>
    http.post('*/api/v2/check-ins/self', async ({ request }) => {
      const body = (await request.clone().json()) as { ticketUuid?: string };
      return body.ticketUuid === ticketUuid ? answer() : undefined;
    });
  const serverError = () => HttpResponse.json({}, { status: 500 });

  it('고른 티켓을 한 장씩 차례로 보내고 모두 입장', async () => {
    const sent = recordRequests();
    const { result } = await openSelect();
    act(() => result.current.enter(both));
    expect(result.current.submitting).toBe(true);
    await waitFor(() => expect(result.current.state.status).toBe('batch'));
    expect(result.current.state).toMatchObject({ rows: [{ entered: true }, { entered: true }] });
    expect(await picks(sent)).toEqual(both);
  });

  it('일부만 입장하면 [다시 시도]는 실패한 티켓만 보내고, 들어가면 모두 입장으로 바뀐다', async () => {
    const sent = recordRequests();
    const { result } = await openSelect();
    server.use(answerFor(TICKET_UUID.approved, serverError));
    act(() => result.current.enter(both));
    await waitFor(() =>
      expect(result.current.state).toMatchObject({
        status: 'batch',
        rows: [{ entered: false }, { entered: true }],
      }),
    );
    server.resetHandlers();
    act(() => result.current.retry());
    await waitFor(() =>
      expect(result.current.state).toMatchObject({ rows: [{ entered: true }, { entered: true }] }),
    );
    expect(await picks(sent)).toEqual([...both, TICKET_UUID.approved]);
  });

  it('이미 입장한 티켓은 입장으로 센다', async () => {
    const { result } = await openSelect();
    hostCheckIn(101, TICKET_UUID.approved);
    act(() => result.current.enter(both));
    await waitFor(() =>
      expect(result.current.state).toMatchObject({ rows: [{ entered: true }, { entered: true }] }),
    );
  });

  it('공연이 닫히면 남은 티켓은 보내지 않고, 한 장도 못 들어갔으면 그 이유 화면', async () => {
    const sent = recordRequests();
    const { result } = await openSelect();
    server.use(...checkInHandlers.fails('Event_400_5'));
    act(() => result.current.enter(both));
    await waitFor(() =>
      expect(result.current.state).toMatchObject({
        status: 'error',
        error: { kind: 'EVENT_NOT_OPEN' },
      }),
    );
    expect(await picks(sent)).toEqual([TICKET_UUID.approved]);
  });

  it('모두 실패하면 "입장 처리를 하지 못했어요" → [다시 시도]는 고른 티켓을 다시', async () => {
    const sent = recordRequests();
    const { result } = await openSelect();
    server.use(...checkInHandlers.serverError);
    act(() => result.current.enter(both));
    await waitFor(() =>
      expect(result.current.state).toMatchObject({ status: 'error', error: { kind: 'FAILED' } }),
    );
    server.resetHandlers();
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.state.status).toBe('batch'));
    expect(await picks(sent)).toEqual([...both, ...both]);
  });

  it('응답이 끊겨도 서버에 반영됐으면 다시 보내지 않고 입장으로 본다(confirmLost)', async () => {
    const sent = recordRequests();
    const { result } = await openSelect();
    server.use(
      answerFor(TICKET_UUID.approved, () => {
        hostCheckIn(101, TICKET_UUID.approved);
        return HttpResponse.error();
      }),
    );
    act(() => result.current.enter(both));
    await waitFor(() =>
      expect(result.current.state).toMatchObject({ rows: [{ entered: true }, { entered: true }] }),
    );
    expect(await picks(sent)).toEqual(both);
  });

  it('끊긴 뒤 확인하지 못하면 거기서 멈춘다 — 남은 티켓을 보내지 않는다', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const sent = recordRequests();
      const { result } = await openSelect();
      server.use(answerFor(TICKET_UUID.approved, () => HttpResponse.error()));
      act(() => result.current.enter(both));
      // 확인 조회 사이 쉬는 시간(0 · 2 · 4 · 8초)
      await act(() => vi.advanceTimersByTimeAsync(15_000));
      await waitFor(() =>
        expect(result.current.state).toMatchObject({ status: 'error', error: { kind: 'FAILED' } }),
      );
      expect(await picks(sent)).toEqual([TICKET_UUID.approved]);
    } finally {
      vi.useRealTimers();
    }
  });

  it('같은 틱에 두 번 눌러도 티켓마다 한 번', async () => {
    const sent = recordRequests();
    const { result } = await openSelect();
    act(() => {
      result.current.enter(both);
      result.current.enter(both);
    });
    await waitFor(() => expect(result.current.state.status).toBe('batch'));
    expect(await picks(sent)).toEqual(both);
  });
});

describe('미리보기(PQ-5b — B105 · Q326)', () => {
  const previews = async (sent: ReturnType<typeof recordRequests>) =>
    (await sent.list()).filter((r) => r.path === '/api/v2/check-ins/self/preview');

  it('1장 — 공연과 그 티켓을 보이고, [입장하기] 전에는 입장 요청이 없다. 누르면 보인 티켓으로 보낸다', async () => {
    const sent = recordRequests();
    const { result, queryClient } = await open(CHECK_IN_TOKEN.single, { start: false });
    expect(result.current.state).toMatchObject({
      status: 'ready',
      ticket: { ticketUuid: TICKET_UUID.single, ownerName: '두둥이' },
    });
    expect(result.current.event).toMatchObject({ eventId: 103 });
    expect(await posts(sent)).toEqual([]);
    // StrictMode에서도 한 번. 토큰은 주소 · 쿼리 키에 없다
    expect((await previews(sent)).map((r) => r.body)).toEqual([{ token: CHECK_IN_TOKEN.single }]);
    const keys = queryClient
      .getQueryCache()
      .getAll()
      .map((q) => q.queryHash);
    expect(keys.join()).not.toContain(CHECK_IN_TOKEN.single);

    act(() => result.current.start());
    await waitFor(() =>
      expect(result.current.state).toMatchObject({ view: { result: 'ENTERED' } }),
    );
    expect((await posts(sent)).map((r) => r.body)).toEqual([
      { token: CHECK_IN_TOKEN.single, ticketUuid: TICKET_UUID.single },
    ]);
  });

  it('여러 장 — 입장 요청 없이 바로 고르기(선물 대기 티켓은 빠진다)', async () => {
    const sent = recordRequests();
    const { result } = await open(CHECK_IN_TOKEN.multi, { start: false });
    if (result.current.state.status !== 'select') throw new Error(result.current.state.status);
    expect(result.current.state.candidates.map((c) => c.ticketUuid)).toEqual([
      TICKET_UUID.approved,
      TICKET_UUID.received,
    ]);
    expect(await posts(sent)).toEqual([]);
  });

  it('입장할 티켓이 하나도 없으면 입장 요청 없이 그 결과 화면 — 티켓 없음 · 선물 대기', async () => {
    const sent = recordRequests();
    const none = await open(CHECK_IN_TOKEN.none, { start: false });
    expect(none.result.current.state).toMatchObject({ view: { result: 'OTHER_EVENT' } });
    none.unmount();

    hostCheckIn(101, TICKET_UUID.approved);
    hostCheckIn(101, TICKET_UUID.received);
    const pending = await open(CHECK_IN_TOKEN.multi, { start: false });
    expect(pending.result.current.state).toMatchObject({
      view: { result: 'GIFT_PENDING', ticket: { ownerName: '두둥이' } },
    });
    expect(await posts(sent)).toEqual([]);
    expect(sentEvents()).toEqual([
      ['check_in_fail', { method: 'self_qr', reason: 'other_event' }],
      ['check_in_fail', { method: 'self_qr', reason: 'gift_pending' }],
    ]);
  });

  it('미리보기 뒤 상태가 바뀌면 PQ-5의 결과를 따른다', async () => {
    const { result } = await open(CHECK_IN_TOKEN.single, { start: false });
    hostCheckIn(103, TICKET_UUID.single);
    act(() => result.current.start());
    await waitFor(() =>
      expect(result.current.state).toMatchObject({ view: { result: 'ALREADY_ENTERED' } }),
    );
  });

  it('보인 티켓이 그사이 남의 것이 되면 [티켓 다시 고르기]가 미리보기를 다시 읽고, 다시 입장할 수 있다', async () => {
    const sent = recordRequests();
    const { result } = await open(CHECK_IN_TOKEN.single, { start: false });
    server.use(...checkInHandlers.fails('IssuedTicket_400_1'));
    act(() => result.current.start());
    await waitFor(() =>
      expect(result.current.state).toMatchObject({ error: { kind: 'NOT_MY_TICKET' } }),
    );
    server.resetHandlers();
    act(() => result.current.reselect());
    await waitFor(() => expect(result.current.state.status).toBe('ready'));
    expect(await previews(sent)).toHaveLength(2);
    await waitFor(() => expect(result.current.submitting).toBe(false));
    act(() => result.current.start());
    await waitFor(() =>
      expect(result.current.state).toMatchObject({ view: { result: 'ENTERED' } }),
    );
  });

  it.each([
    ['invalid-token', 'INVALID_QR', 'invalid_code'],
    [CHECK_IN_TOKEN.ended, 'EVENT_NOT_OPEN', 'event_not_open'],
  ])('%s → 입장 요청 없이 %s', async (token, kind, reason) => {
    const sent = recordRequests();
    const { result } = await open(token, { start: false });
    expect(result.current.state).toMatchObject({ status: 'error', error: { kind } });
    expect(await posts(sent)).toEqual([]);
    expect(sentEvents('check_in_fail')).toEqual([['check_in_fail', { method: 'self_qr', reason }]]);
    expect(errorToast).not.toHaveBeenCalled();
  });

  it.each([
    ['옛 서버 404', checkInHandlers.previewMissing],
    ['5xx', checkInHandlers.previewServerError],
    ['망 끊김', checkInHandlers.previewNetworkError],
  ])('%s면 공연 정보 없는 확인 단계로 이어지고, 토큰만 보내 입장한다', async (_, handlers) => {
    server.use(...handlers);
    const sent = recordRequests();
    const { result } = await open(CHECK_IN_TOKEN.single, { start: false });
    expect(result.current.state).toEqual({ status: 'ready', ticket: null });
    expect(result.current.event).toBeNull();
    expect(await previews(sent)).toHaveLength(1);
    expect(errorToast).not.toHaveBeenCalled();
    act(() => result.current.start());
    await waitFor(() =>
      expect(result.current.state).toMatchObject({ view: { result: 'ENTERED' } }),
    );
    expect((await posts(sent)).map((r) => r.body)).toEqual([{ token: CHECK_IN_TOKEN.single }]);
  });
});
