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

/** 연다 — 기본은 [입장하기](`start`)까지 누른다(이슈 #106 §6 확인 단계). `start: false`면 연 채로 */
function open(token: string | null, { start = true } = {}) {
  const queryClient = createTestQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <StrictMode>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </StrictMode>
  );
  const rendered = renderHook(() => useSelfCheckIn(token), { wrapper });
  if (start) act(() => rendered.result.current.start());
  return { ...rendered, queryClient };
}

/** 여러 장 공연을 열어 고르는 화면까지 */
async function openSelect() {
  const rendered = open(CHECK_IN_TOKEN.multi);
  await waitFor(() => expect(rendered.result.current.state.status).toBe('select'));
  return rendered;
}

const posts = async (sent: ReturnType<typeof recordRequests>) =>
  (await sent.list()).filter((r) => r.method === 'POST' && r.path === '/api/v2/check-ins/self');

describe('셀프 체크인 — useSelfCheckIn(PQ-5)', () => {
  it('열면 요청 없이 확인 단계(ready) — [입장하기]를 눌러야 보낸다(이슈 #106 §6)', async () => {
    const sent = recordRequests();
    const { result } = open(CHECK_IN_TOKEN.single, { start: false });
    expect(result.current.state.status).toBe('ready');
    await new Promise((r) => setTimeout(r, 50));
    expect(await posts(sent)).toEqual([]);
    expect(result.current.state.status).toBe('ready');
  });

  it('1장이면 [입장하기]에 {token}을 한 번만 보내 입장 완료(두 번 눌러도 · StrictMode에서도 한 번)', async () => {
    const sent = recordRequests();
    const { result } = open(CHECK_IN_TOKEN.single);
    expect(result.current.state.status).toBe('checking');
    act(() => result.current.start());
    await waitFor(() => expect(result.current.state.status).toBe('result'));
    expect(result.current.state).toMatchObject({
      view: { result: 'ENTERED', title: '입장이 완료됐어요', ticket: { ownerName: '두둥이' } },
    });
    const sentPosts = await posts(sent);
    expect(sentPosts.map((r) => r.body)).toEqual([{ token: CHECK_IN_TOKEN.single }]);
    expect(SelfCheckInRequestSchema.safeParse(sentPosts[0]!.body).success).toBe(true);
  });

  it('여러 장이면 후보를 고르고, 고른 티켓으로 {token, ticketUuid}를 다시 보낸다', async () => {
    const sent = recordRequests();
    const { result } = open(CHECK_IN_TOKEN.multi);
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
    const { result } = open(CHECK_IN_TOKEN.multi);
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
    act(() => result.current.reselect());
    expect(result.current.state).toMatchObject({ status: 'select' });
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
    const { result } = open(null);
    expect(result.current.state).toMatchObject({ status: 'error', error: { kind: 'INVALID_QR' } });
    expect(await posts(sent)).toEqual([]);
  });

  it.each([
    ['invalid-token', 'INVALID_QR', '잘못된 체크인 QR이에요'],
    [CHECK_IN_TOKEN.ended, 'EVENT_NOT_OPEN', '지금은 입장할 수 없는 공연이에요'],
  ])('%s → %s "%s"(공용 토스트 없음)', async (token, kind, title) => {
    const { result } = open(token);
    await waitFor(() =>
      expect(result.current.state).toMatchObject({ status: 'error', error: { kind, title } }),
    );
    expect(errorToast).not.toHaveBeenCalled();
  });

  it.each([[CHECK_IN_TOKEN.none, 'OTHER_EVENT', '이 공연 티켓이 없어요']])(
    '%s → %s',
    async (token, resultCode, title) => {
      const { result } = open(token);
      await waitFor(() =>
        expect(result.current.state).toMatchObject({ view: { result: resultCode, title } }),
      );
    },
  );

  it('입장한 뒤 다시 찍으면 ALREADY_ENTERED(입장 시각)', async () => {
    const first = open(CHECK_IN_TOKEN.single);
    await waitFor(() => expect(first.result.current.state.status).toBe('result'));
    first.unmount();
    const { result } = open(CHECK_IN_TOKEN.single);
    await waitFor(() =>
      expect(result.current.state).toMatchObject({
        view: { result: 'ALREADY_ENTERED', description: '2026.10.22 18:40에 입장했어요.' },
      }),
    );
  });

  it('5xx면 FAILED, [다시 시도]로 토큰만 다시 보낸다', async () => {
    server.use(...checkInHandlers.serverError);
    const sent = recordRequests();
    const { result } = open(CHECK_IN_TOKEN.single);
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

describe('여러 장 한 번에 입장(Design Sync #608)', () => {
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
