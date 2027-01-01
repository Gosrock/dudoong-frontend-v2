import { QueryClientProvider, useQuery } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  GIFT_TOKEN,
  PENDING_GIFT_ID,
  resetTicketStore,
  TICKET_UUID,
} from '@/api/__mocks__/fixtures/my-ticket';
import { GIFT_ERROR_REASONS, giftHandlers } from '@/api/__mocks__/gift.handlers';
import { server } from '@/api/__mocks__/server';
import { GiftMemoRequestSchema } from '@/api/gift/schema';
import { myTicketQuery, myTicketsQuery } from '@/api/my-ticket/queries';
import { sentEvents } from '@/test/analytics';
import { errorToast, expectErrorToast } from '@/test/error-toast';
import { installLoggedInFetch } from '@/test/login-fetch';
import { settled, stallGets } from '@/test/lost-response';
import { createTestQueryClient } from '@/test/render';
import { recordRequests } from '@/test/requests';

import type { GiftActionResult } from './useGiftActions';
import { useCancelGift, useGiftLink, useReturnGift, useSendGift } from './useGiftActions';

vi.mock('@/utils/analytics/gtag', { spy: true });

let restore: () => void;
beforeEach(() => {
  resetTicketStore();
  restore = installLoggedInFetch();
});
afterEach(() => {
  vi.restoreAllMocks();
  restore();
});

function setup() {
  const queryClient = createTestQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return { queryClient, wrapper };
}

const expectReasonToast = (code: keyof typeof GIFT_ERROR_REASONS) =>
  expectErrorToast(code, GIFT_ERROR_REASONS[code][1]);

const writes = async (sent: ReturnType<typeof recordRequests>) =>
  (await sent.list()).filter((r) => r.method !== 'GET');

describe('선물 보내기 — useSendGift(PG-1)', () => {
  it('메모와 함께 보내면 링크를 받고, 이 티켓의 T-2와 목록이 다시 와 선물 대기로 바뀐다', async () => {
    const sent = recordRequests();
    const { wrapper, queryClient } = setup();
    await queryClient.fetchQuery(myTicketQuery(TICKET_UUID.approved));
    const { result } = renderHook(() => useSendGift(TICKET_UUID.approved), { wrapper });
    await act(() => result.current.send(' 친구 '));

    const posts = await writes(sent);
    expect(posts).toMatchObject([
      {
        method: 'POST',
        path: `/api/v2/me/tickets/${TICKET_UUID.approved}/gift`,
        body: { memo: '친구' },
      },
    ]);
    expect(GiftMemoRequestSchema.safeParse(posts[0]!.body).success).toBe(true);
    expect(result.current.link).toMatchObject({
      linkPath: expect.stringMatching(/^\/gifts\//),
      memo: '친구',
      existing: false,
    });
    expect(
      queryClient.getQueryState(myTicketQuery(TICKET_UUID.approved).queryKey)?.isInvalidated,
    ).toBe(true);
    const fresh = await queryClient.fetchQuery(myTicketQuery(TICKET_UUID.approved));
    expect(fresh).toMatchObject({ state: 'GIFT_PENDING', qrValue: null, canGift: false });
  });

  it('메모 없이 보내면 본문은 {}', async () => {
    const sent = recordRequests();
    const { wrapper } = setup();
    const { result } = renderHook(() => useSendGift(TICKET_UUID.approved), { wrapper });
    await act(() => result.current.send(''));
    expect((await writes(sent))[0]?.body).toEqual({});
  });

  it('메모가 50자를 넘으면 요청 없이 메모 칸 오류', async () => {
    const sent = recordRequests();
    const { wrapper } = setup();
    const { result } = renderHook(() => useSendGift(TICKET_UUID.approved), { wrapper });
    await act(() => result.current.send('가'.repeat(51)));
    expect(result.current.memoError).toBe('메모는 50자까지 쓸 수 있어요');
    expect(await writes(sent)).toEqual([]);
  });

  it('Gift_400_2(이미 선물 중) → T-2를 다시 읽어 기존 링크 화면 + 서버 문구 토스트, 그때까지 시트는 열린 채(false)', async () => {
    const sent = recordRequests();
    const { wrapper } = setup();
    const { result } = renderHook(() => useSendGift(TICKET_UUID.giftPending), { wrapper });
    let outcome: GiftActionResult = true;
    await act(async () => {
      outcome = await result.current.send();
    });
    expect(outcome).toBe(false);
    await waitFor(() => expect(result.current.link).not.toBeNull());
    expect(result.current.link).toEqual({
      giftId: PENDING_GIFT_ID,
      linkPath: `/gifts/${GIFT_TOKEN.mine}`,
      memo: '동생',
      existing: true,
    });
    expect(await sent.lines()).toContain(`GET /api/v2/me/tickets/${TICKET_UUID.giftPending}`);
    expectReasonToast('Gift_400_2');
  });

  it.each([
    ['Gift_400_1', `GET /api/v2/me/tickets/${TICKET_UUID.approved}`],
    ['IssuedTicket_404_1', null],
  ] as const)('%s → 서버 문구 토스트 + %s, 시트는 닫는다(reread)', async (code, reread) => {
    server.use(...giftHandlers.fails('create', code));
    const sent = recordRequests();
    const { wrapper, queryClient } = setup();
    const { result } = renderHook(() => useSendGift(TICKET_UUID.approved), { wrapper });
    let outcome: GiftActionResult = true;
    await act(async () => {
      outcome = await result.current.send();
    });
    expect(outcome).toBe('reread');
    expectReasonToast(code);
    expect(result.current.memoError).toBeNull();
    if (reread) expect(await sent.lines()).toContain(reread);
    // 목록 무효화는 보고 있는 쿼리만 다시 읽는다 — 목록 쿼리가 없으면 stale 표시만 남는다
    else expect(queryClient.getQueryState(myTicketsQuery().queryKey)).toBeUndefined();
  });

  it('보내기가 Gift_400_9면 메모 칸 오류 — 토스트 없음, 시트는 열린 채(false)', async () => {
    server.use(...giftHandlers.fails('create', 'Gift_400_9'));
    const { wrapper } = setup();
    const { result } = renderHook(() => useSendGift(TICKET_UUID.approved), { wrapper });
    let outcome: GiftActionResult = true;
    await act(async () => {
      outcome = await result.current.send();
    });
    expect(outcome).toBe(false);
    await waitFor(() => expect(result.current.memoError).toBe('메모는 50자까지 쓸 수 있어요'));
    expect(errorToast).not.toHaveBeenCalled();
  });
});

describe('링크 공유·메모 — useGiftLink(PG-8)', () => {
  const input = {
    giftId: PENDING_GIFT_ID,
    linkPath: `/gifts/${GIFT_TOKEN.mine}`,
    memo: '동생',
    eventName: '고스락 제37회 정기공연',
    posterImageUrl: null,
    ticketName: '일반 예매',
    ticketUuid: TICKET_UUID.giftPending,
  };

  it('공유 내용은 현재 origin + linkPath', () => {
    const { wrapper } = setup();
    const { result } = renderHook(() => useGiftLink(input), { wrapper });
    expect(result.current.share.url).toBe(`${window.location.origin}/gifts/${GIFT_TOKEN.mine}`);
    expect(result.current.share.smsHref).toMatch(/^sms:\?body=/);
  });

  it('빈 값으로 저장하면 PATCH {memo: ""}(삭제)', async () => {
    const sent = recordRequests();
    const { wrapper } = setup();
    const { result } = renderHook(() => useGiftLink(input), { wrapper });
    let ok = false;
    await act(async () => {
      ok = await result.current.saveMemo('  ');
    });
    expect(ok).toBe(true);
    expect(await writes(sent)).toMatchObject([
      { method: 'PATCH', path: `/api/v2/me/gifts/${PENDING_GIFT_ID}`, body: { memo: '' } },
    ]);
    expect(result.current.memo).toBeNull();
  });

  it('Gift_400_3(이미 처리됨) → T-2 다시 읽고 메모 칸을 잠근다', async () => {
    server.use(...giftHandlers.fails('memo', 'Gift_400_3'));
    const sent = recordRequests();
    const { wrapper } = setup();
    const { result } = renderHook(() => useGiftLink(input), { wrapper });
    await act(() => result.current.saveMemo('친구'));
    await waitFor(() => expect(result.current.closed).toBe(true));
    expect(await sent.lines()).toContain(`GET /api/v2/me/tickets/${TICKET_UUID.giftPending}`);
  });

  it('Gift_400_9 → 메모 칸 오류(잠그지 않음)', async () => {
    server.use(...giftHandlers.fails('memo', 'Gift_400_9'));
    const { wrapper } = setup();
    const { result } = renderHook(() => useGiftLink(input), { wrapper });
    await act(() => result.current.saveMemo('친구'));
    await waitFor(() => expect(result.current.memoError).toBe('메모는 50자까지 쓸 수 있어요'));
    expect(result.current.closed).toBe(false);
  });
});

describe('선물 취소·회수 — useCancelGift(DG-2)', () => {
  it('DELETE 뒤 티켓 쿼리가 다시 와 승인 완료로 돌아온다', async () => {
    const sent = recordRequests();
    const { wrapper, queryClient } = setup();
    await queryClient.fetchQuery(myTicketQuery(TICKET_UUID.giftPending));
    const { result } = renderHook(
      () => useCancelGift(PENDING_GIFT_ID, { ticketUuid: TICKET_UUID.giftPending }),
      {
        wrapper,
      },
    );
    await act(() => result.current.cancel());
    // `done`은 mutation `isSuccess` — 알림이 다음 틱이라 기다린다(가끔 실패하던 것, 2026-12-19)
    await waitFor(() => expect(result.current.done).toBe(true));
    expect(await writes(sent)).toMatchObject([
      { method: 'DELETE', path: `/api/v2/me/gifts/${PENDING_GIFT_ID}` },
    ]);
    // 무효화돼 다음 조회에서 새 값
    expect(
      queryClient.getQueryState(myTicketQuery(TICKET_UUID.giftPending).queryKey)?.isInvalidated,
    ).toBe(true);
    const fresh = await queryClient.fetchQuery(myTicketQuery(TICKET_UUID.giftPending));
    expect(fresh).toMatchObject({ state: 'APPROVED', canGift: true });
  });

  it('두 번째 회수(Gift_400_3)는 서버 문구 토스트 + 연 곳을 다시 읽는다', async () => {
    const { wrapper } = setup();
    const first = renderHook(() => useCancelGift(PENDING_GIFT_ID), { wrapper });
    await act(() => first.result.current.cancel());
    const sent = recordRequests();
    const second = renderHook(
      () =>
        useCancelGift(PENDING_GIFT_ID, {
          ticketUuid: TICKET_UUID.giftPending,
          giftToken: GIFT_TOKEN.mine,
        }),
      { wrapper },
    );
    await act(() => second.result.current.cancel());
    expectReasonToast('Gift_400_3');
    expect(await sent.lines()).toContain(`GET /api/v2/me/tickets/${TICKET_UUID.giftPending}`);
  });

  it('남의 선물(Gift_404_1) → 티켓탭 다시 읽기', async () => {
    const { wrapper } = setup();
    const { result } = renderHook(() => useCancelGift(304), { wrapper });
    await act(() => result.current.cancel());
    expectReasonToast('Gift_404_1');
  });

  it('giftId가 없으면 아무것도 보내지 않는다', async () => {
    const sent = recordRequests();
    const { wrapper } = setup();
    const { result } = renderHook(() => useCancelGift(null), { wrapper });
    await act(() => result.current.cancel());
    expect(await sent.lines()).toEqual([]);
  });
});

describe('선물 반환 — useReturnGift(PG-6)', () => {
  it('반환 뒤 옛 uuid의 T-2를 지우고 티켓 쿼리 전체를 무효화한다(uuid가 바뀐다)', async () => {
    const sent = recordRequests();
    const { wrapper, queryClient } = setup();
    await queryClient.fetchQuery(myTicketQuery(TICKET_UUID.received));
    await queryClient.fetchQuery(myTicketsQuery());
    const { result } = renderHook(() => useReturnGift(TICKET_UUID.received), { wrapper });
    await act(() => result.current.giveBack());
    expect(result.current.done).toBe(true);
    expect(await writes(sent)).toMatchObject([
      { method: 'POST', path: `/api/v2/me/tickets/${TICKET_UUID.received}/return` },
    ]);
    expect(queryClient.getQueryState(myTicketQuery(TICKET_UUID.received).queryKey)).toBeUndefined();
    expect(queryClient.getQueryState(myTicketsQuery().queryKey)?.isInvalidated).toBe(true);
    const { groups } = await queryClient.fetchQuery(myTicketsQuery());
    expect(groups.some((g) => !g.isMyOrder)).toBe(false);
  });

  it.each([
    ['Gift_400_8', true],
    ['Gift_400_7', false],
    ['IssuedTicket_404_1', true],
  ] as const)('%s → 서버 문구 토스트, gone=%s', async (code, gone) => {
    server.use(...giftHandlers.fails('return', code));
    const { wrapper } = setup();
    const { result } = renderHook(() => useReturnGift(TICKET_UUID.received), { wrapper });
    await act(() => result.current.giveBack());
    await waitFor(() => expect(result.current.gone).toBe(gone));
    expectReasonToast(code);
    expect(result.current.done).toBe(false);
  });

  it('표에 없는 코드(반환에 없는 Gift_400_1)는 공용 토스트로 간다', async () => {
    server.use(...giftHandlers.fails('return', 'Gift_400_1'));
    const { wrapper } = setup();
    const { result } = renderHook(() => useReturnGift(TICKET_UUID.approved), { wrapper });
    await act(() => result.current.giveBack());
    expect(errorToast).toHaveBeenCalledWith(expect.any(String), 'mutation:Gift_400_1');
  });
});

describe('두 번 빨리 누르기(같은 틱 — 다시 그리기 전) — 요청은 한 번(직접 써 보기 2026-12-19)', () => {
  const memoInput = {
    giftId: PENDING_GIFT_ID,
    linkPath: `/gifts/${GIFT_TOKEN.mine}`,
    memo: '동생',
    eventName: '고스락 제37회 정기공연',
    posterImageUrl: null,
    ticketName: '일반 예매',
    ticketUuid: TICKET_UUID.giftPending,
  };

  it('[선물하기] — 선물 링크 POST 한 번', async () => {
    const sent = recordRequests();
    const { wrapper } = setup();
    const { result } = renderHook(() => useSendGift(TICKET_UUID.approved), { wrapper });
    const send = result.current.send;
    await act(async () => {
      await Promise.all([send('동생'), send('동생')]);
    });
    expect(await writes(sent)).toHaveLength(1);
    expect(sentEvents()).toEqual([['send_gift', {}]]);
  });

  it('선물 메모 [저장] — PATCH 한 번, 둘째는 false', async () => {
    const sent = recordRequests();
    const { wrapper } = setup();
    const { result } = renderHook(() => useGiftLink(memoInput), { wrapper });
    const save = result.current.saveMemo;
    let oks: boolean[] = [];
    await act(async () => {
      oks = await Promise.all([save('언니'), save('언니')]);
    });
    expect(await writes(sent)).toHaveLength(1);
    expect(oks).toEqual([true, false]);
  });

  it('[선물 취소] — DELETE 한 번, 둘째는 false(확인 창은 첫 결과로 닫힌다)', async () => {
    const sent = recordRequests();
    const { wrapper } = setup();
    const { result } = renderHook(() => useCancelGift(PENDING_GIFT_ID), { wrapper });
    const cancel = result.current.cancel;
    let oks: GiftActionResult[] = [];
    await act(async () => {
      oks = await Promise.all([cancel(), cancel()]);
    });
    expect(await writes(sent)).toHaveLength(1);
    expect(oks).toEqual([true, false]);
    expect(sentEvents()).toEqual([['cancel_gift', {}]]);
  });

  it('[선물 반환] — POST 한 번', async () => {
    const sent = recordRequests();
    const { wrapper } = setup();
    const { result } = renderHook(() => useReturnGift(TICKET_UUID.received), { wrapper });
    const giveBack = result.current.giveBack;
    await act(async () => {
      await Promise.all([giveBack(), giveBack()]);
    });
    expect(await writes(sent)).toHaveLength(1);
    expect(sentEvents()).toEqual([['return_gift', {}]]);
  });
});

describe('느린 서버 — 변경 뒤 다시 읽기가 멈춰도 버튼 · 시트가 풀린다(patterns §6)', () => {
  /** 티켓탭처럼 T-1 · T-2가 떠 있는 화면 */
  async function open<T>(ticketUuid: string, useHook: () => T) {
    const { wrapper } = setup();
    const hook = renderHook(
      () => ({
        hook: useHook(),
        ticket: useQuery(myTicketQuery(ticketUuid)),
        tickets: useQuery(myTicketsQuery()),
      }),
      { wrapper },
    );
    await waitFor(() => {
      expect(hook.result.current.ticket.isSuccess).toBe(true);
      expect(hook.result.current.tickets.isSuccess).toBe(true);
    });
    stallGets('*/api/v2/*');
    return hook.result;
  }
  const run = <T,>(call: () => Promise<T>) => act(() => settled(call));

  it('선물 보내기(PG-1) — 링크가 바로 나오고 티켓은 선물 대기로', async () => {
    const uuid = TICKET_UUID.approved;
    const result = await open(uuid, () => useSendGift(uuid));
    expect(await run(() => result.current.hook.send('친구'))).not.toBe('waiting');
    expect(result.current.hook.pending).toBe(false);
    expect(result.current.hook.link).toMatchObject({ memo: '친구' });
    expect(result.current.ticket.data).toMatchObject({
      canGift: false,
      qrValue: null,
      giftState: 'PENDING',
      gift: { memo: '친구', linkPath: result.current.hook.link!.linkPath },
    });
  });

  it('메모 저장(PG-8)', async () => {
    const uuid = TICKET_UUID.giftPending;
    const result = await open(uuid, () =>
      useGiftLink({
        giftId: PENDING_GIFT_ID,
        linkPath: `/gifts/${GIFT_TOKEN.mine}`,
        memo: '동생',
        eventName: null,
        posterImageUrl: null,
        ticketName: null,
        ticketUuid: uuid,
      }),
    );
    expect(await run(() => result.current.hook.saveMemo('언니'))).toBe(true);
    expect(result.current.hook.savingMemo).toBe(false);
    expect(result.current.ticket.data?.gift?.memo).toBe('언니');
  });

  it('선물 취소(DG-2)', async () => {
    const uuid = TICKET_UUID.giftPending;
    const result = await open(uuid, () => useCancelGift(PENDING_GIFT_ID, { ticketUuid: uuid }));
    expect(await run(() => result.current.hook.cancel())).toBe(true);
    await waitFor(() => expect(result.current.hook.done).toBe(true));
  });

  it('선물 취소(DG-2) — 티켓에 "선물중인 티켓"이 남지 않는다', async () => {
    const uuid = TICKET_UUID.giftPending;
    const result = await open(uuid, () => useCancelGift(PENDING_GIFT_ID, { ticketUuid: uuid }));
    expect(result.current.ticket.data?.state).toBe('GIFT_PENDING');
    expect(await run(() => result.current.hook.cancel())).toBe(true);
    await waitFor(() =>
      expect(result.current.ticket.data).toMatchObject({
        state: 'APPROVED',
        giftState: 'NONE',
        gift: null,
      }),
    );
  });

  it('선물 반환(PG-6)', async () => {
    const uuid = TICKET_UUID.received;
    const result = await open(uuid, () => useReturnGift(uuid));
    expect(await run(() => result.current.hook.giveBack())).not.toBe('waiting');
    expect(result.current.hook.pending).toBe(false);
  });
});
