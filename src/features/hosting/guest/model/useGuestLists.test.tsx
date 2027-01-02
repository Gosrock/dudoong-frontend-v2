import { MutationObserver, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { type ReactNode, Suspense } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  addPendingOrders,
  GUEST_ORDER,
  setBuyerInfoExpiredScenario,
} from '@/api/__mocks__/guest-store';
import { resetHostMockState } from '@/api/__mocks__/host.handlers';
import { actAsRole } from '@/api/__mocks__/host-store';
import { resetHostingStore } from '@/api/__mocks__/hosting.handlers';
import { GUEST_ERROR_REASONS, hostingGuestHandlers } from '@/api/__mocks__/hosting-guest.handlers';
import { server } from '@/api/__mocks__/server';
import { completeRefundMutation } from '@/api/order/mutations';
import type { ActorRole } from '@/features/shared/permission/model/can';
import { sentEvents } from '@/test/analytics';
import { errorToast, expectErrorToast } from '@/test/error-toast';
import { installLoggedInFetch } from '@/test/login-fetch';
import { loseResponse } from '@/test/lost-response';
import { createTestQueryClient } from '@/test/render';
import { recordRequests } from '@/test/requests';
import { saveBlob } from '@/utils/download';

import { applyChangedOrder } from './guest-cache';
import {
  EXACT_MATCH_HINT,
  MASKED_EXACT_MATCH_HINT,
  PHONE_SEARCH_HINT,
  SEARCH_EMPTY_MASKED_EXACT_MESSAGE,
  TICKET_MISSING_MESSAGE,
} from './guest-rules';
import { useBulkOrderActions } from './useBulkOrderActions';
import { useBuyerInfoMasked } from './useBuyerInfoMasked';
import { useIssuedTicketList } from './useIssuedTicketList';
import { useOrderList } from './useOrderList';
import { useRefundList } from './useRefundList';

vi.mock('@/utils/download', () => ({ saveBlob: vi.fn() }));

let restore: () => void;
beforeEach(() => {
  resetHostMockState();
  resetHostingStore();
  restore = installLoggedInFetch();
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.mocked(saveBlob).mockReset();
  restore();
  resetHostMockState();
  resetHostingStore();
});

function setup<T>(use: () => T) {
  const queryClient = createTestQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <Suspense fallback="불러오는 중">{children}</Suspense>
    </QueryClientProvider>
  );
  return { ...renderHook(use, { wrapper }), queryClient };
}

describe('주문 탭(GR-1)', () => {
  it('상태 탭 5개(주문 실패 없음) — 탭을 바꾸면 첫 페이지부터, 건수는 그대로', async () => {
    addPendingOrders(101, 25);
    const { result } = setup(() => useOrderList('101'));
    await waitFor(() => expect(result.current?.status).toBe('success'));
    expect(result.current.statusTabs.map((t) => t.key)).toEqual([
      'ALL',
      'PENDING_APPROVE',
      'APPROVED',
      'REFUSED',
      'CANCELED',
    ]);
    expect([result.current.rows.length, result.current.pagination.totalPages]).toEqual([20, 2]);
    act(() => result.current.pagination.setPage(1));
    await waitFor(() => expect(result.current.rows).toHaveLength(15));
    const sent = recordRequests();
    act(() => result.current.setStatus('REFUSED'));
    await waitFor(() => expect(result.current.rows).toHaveLength(3));
    expect(result.current.pagination.page).toBe(0);
    expect((await sent.list()).map((r) => r.query)).toEqual([{ status: 'REFUSED' }]);
    expect(result.current.statusTabs[0]!.count).toBe(35);
  });

  it('[승인](행 · 일괄)을 두 번 빨리 눌러도(다시 그리기 전) 한 번만 보낸다(직접 써 보기 2026-12-19)', async () => {
    const { result } = setup(() => ({
      list: useOrderList('101'),
      bulk: useBulkOrderActions('101'),
    }));
    await waitFor(() => expect(result.current?.list.status).toBe('success'));
    const sent = recordRequests();
    const approveMany = result.current.bulk.approveMany;
    let outs: unknown[] = [];
    await act(async () => {
      outs = await Promise.all([
        approveMany([GUEST_ORDER.pendingTransfer]),
        approveMany([GUEST_ORDER.pendingTransfer]),
      ]);
    });
    expect((await sent.list()).filter((r) => r.method === 'POST')).toHaveLength(1);
    expect(outs[1]).toBeNull();
    expect(sentEvents()).toEqual([
      ['approve_order', { event_id: '101', count: 1, method: 'list' }],
    ]);
  });

  it('[승인](행) 응답이 끊겨도 승인됐으면 성공 — GR-2로 확인하고 R-7은 한 번만', async () => {
    const { result } = setup(() => ({
      list: useOrderList('101'),
      bulk: useBulkOrderActions('101'),
    }));
    await waitFor(() => expect(result.current?.list.status).toBe('success'));
    loseResponse('post', '*/api/v2/events/:eventId/orders/approve', { applied: true });
    const sent = recordRequests();
    const out = await act(() => result.current.bulk.approveMany([GUEST_ORDER.pendingTransfer]));
    expect(out).toEqual({ kind: 'approve', succeeded: 1, failed: [] });
    expect((await sent.list()).filter((r) => r.method === 'POST')).toHaveLength(1);
  });

  it('검색: 적용해야 보내고, 기준·검색어가 요청에 실린다', async () => {
    const { result } = setup(() => useOrderList('101'));
    await waitFor(() => expect(result.current?.status).toBe('success'));
    act(() => {
      result.current.search.setType('DEPOSITOR_NAME');
      result.current.search.setInput(' 엄마 ');
    });
    const sent = recordRequests();
    act(() => result.current.search.submit());
    await waitFor(() => expect(result.current.rows).toHaveLength(1));
    expect((await sent.list())[0]!.query).toEqual({
      keyword: '엄마',
      searchType: 'DEPOSITOR_NAME',
    });
    expect(result.current.search.hint).toBeNull();
  });

  it('일반 멤버: 엑셀 없음, 연락처·입금자명 검색에 완전 일치 안내, 가린 값 그대로', async () => {
    actAsRole(11, 'GUEST');
    const onMasked = vi.fn();
    const { result } = setup(() => useOrderList('101', { masked: false, onMasked }));
    await waitFor(() => expect(result.current?.status).toBe('success'));
    expect(result.current.excel.can).toBe(false);
    expect(result.current.search.hint).toBeNull();
    act(() => result.current.search.setType('PHONE'));
    expect(result.current.search.hint).toBe(EXACT_MATCH_HINT);
    expect(result.current.search.placeholder).toBe('휴대전화 전체 번호');
    expect(onMasked).not.toHaveBeenCalled();
    expect(result.current.rows.find((o) => o.orderUuid === GUEST_ORDER.pendingToss)).toMatchObject({
      buyerPhone: '010-****-7890',
      depositorName: '이***마',
    });
    const sent = recordRequests();
    await act(async () => {
      await result.current.excel.download();
    });
    expect(await sent.list()).toEqual([]);
  });

  it('엑셀(매니저): 지금 필터로 xlsx를 받아 저장, 1만 행 초과는 서버 문구 토스트', async () => {
    const { result } = setup(() => useOrderList('101'));
    await waitFor(() => expect(result.current?.status).toBe('success'));
    act(() => result.current.setStatus('APPROVED'));
    const sent = recordRequests();
    let ok = false;
    await act(async () => {
      ok = await result.current.excel.download();
    });
    expect(ok).toBe(true);
    expect((await sent.list()).find((r) => r.path.endsWith('/export'))?.query).toEqual({
      status: 'APPROVED',
    });
    expect(vi.mocked(saveBlob).mock.calls[0]?.slice(1)).toEqual([
      'orders-101.xlsx',
      'orders-101.xlsx',
    ]);
    server.use(...hostingGuestHandlers.exportTooMany);
    await act(async () => {
      ok = await result.current.excel.download();
    });
    expect(ok).toBe(false);
    expectErrorToast('Order_400_19', GUEST_ERROR_REASONS.Order_400_19[1]);
  });
  it('엑셀을 두 번 빨리 눌러도(다시 그리기 전) 한 번만 받는다(직접 써 보기 2026-12-19)', async () => {
    const { result } = setup(() => useOrderList('101'));
    await waitFor(() => expect(result.current?.status).toBe('success'));
    const sent = recordRequests();
    const download = result.current.excel.download;
    await act(async () => {
      await Promise.all([download(), download()]);
    });
    expect((await sent.list()).filter((r) => r.path.endsWith('/export'))).toHaveLength(1);
    expect(vi.mocked(saveBlob)).toHaveBeenCalledTimes(1);
  });

  it('엑셀 403 HOST_400_1(화면을 연 뒤 일반 멤버가 됨) → GE-3 다시 읽기 → 엑셀 버튼이 사라진다(403은 공용 토스트)', async () => {
    const { result } = setup(() => useOrderList('101'));
    await waitFor(() => expect(result.current?.status).toBe('success'));
    expect(result.current.excel.can).toBe(true);
    actAsRole(11, 'GUEST');
    const sent = recordRequests();
    let ok = true;
    await act(async () => {
      ok = await result.current.excel.download();
    });
    expect(ok).toBe(false);
    expect(errorToast).toHaveBeenCalledWith(expect.any(String), 'mutation:HOST_400_1');
    await waitFor(() => expect(result.current.excel.can).toBe(false));
    expect(await sent.lines()).toContain('GET /api/v2/events/101/manage');
  });
});

describe('발급된 티켓 탭(GI-1 · GI-2 · GI-3)', () => {
  it('입장 필터별 건수 + 필터를 바꾸면 그 행만, 검색은 현재 소유자', async () => {
    const { result } = setup(() => useIssuedTicketList('101'));
    await waitFor(() => expect(result.current?.status).toBe('success'));
    expect(result.current.entranceFilters.map((f) => [f.key, f.count])).toEqual([
      ['ALL', 3],
      ['BEFORE', 2],
      ['DONE', 1],
    ]);
    act(() => result.current.setEntrance('DONE'));
    await waitFor(() => expect(result.current.rows).toHaveLength(1));
    act(() => {
      result.current.setEntrance('ALL');
      result.current.search.setInput('최유진');
    });
    act(() => result.current.search.submit());
    await waitFor(() => expect(result.current.rows.map((t) => t.ownerName)).toEqual(['최유진']));
  });

  it('상세: 열면 GI-2, 없는 티켓(404)은 닫고 목록을 다시 읽는다', async () => {
    const { result } = setup(() => useIssuedTicketList('101'));
    await waitFor(() => expect(result.current?.status).toBe('success'));
    act(() => result.current.openTicket(`${GUEST_ORDER.approved}-t1`));
    await waitFor(() => expect(result.current.detail?.ticket.entrance).toBe('DONE'));
    const sent = recordRequests();
    act(() => result.current.openTicket('no-such-ticket'));
    await waitFor(() => expect(result.current.missingNotice).toBe(TICKET_MISSING_MESSAGE));
    expect(result.current.selectedTicketUuid).toBeNull();
    await waitFor(async () =>
      expect(await sent.lines()).toContain('GET /api/v2/events/101/issued-tickets'),
    );
  });

  it('수동 입장 처리(#106 §5): 입장 전 티켓을 PQ-2로 입장시키고 목록·상세를 다시 읽는다', async () => {
    const { result } = setup(() => useIssuedTicketList('101'));
    await waitFor(() => expect(result.current?.status).toBe('success'));
    expect(result.current.checkIn.can).toBe(true);
    expect(result.current.checkIn.blockMessage).toBeNull();
    const before = result.current.rows.find((t) => t.entrance === 'BEFORE')!;
    act(() => result.current.openTicket(before.ticketUuid!));
    await waitFor(() => expect(result.current.detail?.ticket.entrance).toBe('BEFORE'));
    const sent = recordRequests();
    let view: Awaited<ReturnType<typeof result.current.checkIn.run>> = null;
    await act(async () => {
      view = await result.current.checkIn.run(before.ticketUuid!);
    });
    expect(view).toMatchObject({ kind: 'result', result: 'ENTERED', title: '입장 완료' });
    expect((await sent.list())[0]).toMatchObject({
      method: 'POST',
      path: '/api/v2/events/101/check-ins',
    });
    await waitFor(() => expect(result.current.detail?.ticket.entrance).toBe('DONE'));
    // 같은 티켓을 또 누르면 서버 판정(이미 입장)을 그대로 보여 준다
    await act(async () => {
      view = await result.current.checkIn.run(before.ticketUuid!);
    });
    expect(view).toMatchObject({ result: 'ALREADY_ENTERED' });
    expect(sentEvents('check_in_fail')).toEqual([
      ['check_in_fail', { event_id: '101', method: 'guest_list', reason: 'already_entered' }],
    ]);
  });

  it('수동 입장 처리를 두 번 빨리 눌러도(다시 그리기 전) PQ-2는 한 번만 — 둘째는 null(직접 써 보기 2026-12-19)', async () => {
    const { result } = setup(() => useIssuedTicketList('101'));
    await waitFor(() => expect(result.current?.status).toBe('success'));
    const before = result.current.rows.find((t) => t.entrance === 'BEFORE')!;
    const sent = recordRequests();
    const run = result.current.checkIn.run;
    let views: Awaited<ReturnType<typeof run>>[] = [];
    await act(async () => {
      views = await Promise.all([run(before.ticketUuid!), run(before.ticketUuid!)]);
    });
    const posts = (await sent.list()).filter((r) => r.method === 'POST');
    expect(posts).toHaveLength(1);
    expect(views[0]).toMatchObject({ result: 'ENTERED' });
    expect(views[1]).toBeNull();
    expect(sentEvents()).toEqual([['check_in', { event_id: '101', method: 'guest_list' }]]);
  });

  it('입장 취소(Q-3): 성공 true, 이미 입장 전(IssuedTicket_400_9)이면 안내 + 다시 읽고 확인 창을 닫는 reread(patterns §6)', async () => {
    const { result } = setup(() => useIssuedTicketList('101'));
    await waitFor(() => expect(result.current?.status).toBe('success'));
    const uuid = `${GUEST_ORDER.approved}-t1`;
    act(() => result.current.openTicket(uuid));
    await waitFor(() => expect(result.current.detail?.ticket.entrance).toBe('DONE'));
    let r: Awaited<ReturnType<typeof result.current.entranceCancel.run>> = false;
    await act(async () => {
      r = await result.current.entranceCancel.run(uuid);
    });
    expect(r).toBe(true);
    await waitFor(() => expect(result.current.detail?.ticket.entrance).toBe('BEFORE'));
    // 다른 매니저가 먼저 취소한 것처럼 같은 티켓을 또 — 서버 400_9는 실패가 아니라 다시 읽은 화면이 답
    await act(async () => {
      r = await result.current.entranceCancel.run(uuid);
    });
    expect(r).toBe('reread');
    expect(result.current.missingNotice).toBeNull();
    expectErrorToast('IssuedTicket_400_9', GUEST_ERROR_REASONS.IssuedTicket_400_9[1]);
  });

  it('일반 멤버: 엑셀 없음, 연락처 검색 안내', async () => {
    actAsRole(11, 'GUEST');
    const { result } = setup(() => useIssuedTicketList('101'));
    await waitFor(() => expect(result.current?.status).toBe('success'));
    expect(result.current.excel.can).toBe(false);
    act(() => result.current.search.setType('PHONE'));
    expect(result.current.search.hint).toBe(EXACT_MATCH_HINT);
  });

  it('엑셀 1만 행 초과 안내(IssuedTicket_400_7)', async () => {
    server.use(...hostingGuestHandlers.exportTooMany);
    const { result } = setup(() => useIssuedTicketList('101'));
    await waitFor(() => expect(result.current?.status).toBe('success'));
    await act(async () => {
      await result.current.excel.download();
    });
    expectErrorToast('IssuedTicket_400_7', GUEST_ERROR_REASONS.IssuedTicket_400_7[1]);
  });
});

describe('환불 탭(GF-1)', () => {
  it('주문 상세에서 환불 완료하면 다시 읽기 전에 행이 응답 값으로 바뀐다, 필터는 요청에 실린다', async () => {
    const { result, queryClient } = setup(() => useRefundList('101'));
    await waitFor(() => expect(result.current?.status).toBe('success'));
    expect(result.current.rows.map((r) => r.refund.orderUuid)).toEqual([
      GUEST_ORDER.refusedNoAccount,
      GUEST_ORDER.userRefunded,
      GUEST_ORDER.hostCanceled,
      GUEST_ORDER.refusedEtc,
    ]);
    // 상세의 [환불 완료]가 하는 일(`useOrderDetail`) — PF-2 응답을 캐시에 넣는다
    const done = await new MutationObserver(queryClient, completeRefundMutation('101')).mutate(
      GUEST_ORDER.userRefunded,
    );
    act(() => applyChangedOrder(queryClient, '101', done, { ticketAvailabilityChanged: false }));
    // 다시 읽기를 기다리지 않아도 행은 응답으로 바로 바뀐다(#106 §5 — 누른 뒤 목록이 그대로이던 것)
    await waitFor(() => expect(result.current.rows[1]!.refund.refundStatus).toBe('COMPLETED'));
    const sent = recordRequests();
    act(() => result.current.setStatus('REQUESTED'));
    await waitFor(() => expect(result.current.rows).toHaveLength(2));
    expect((await sent.list())[0]!.query).toEqual({ status: 'REQUESTED' });
  });

  it('상태 칩 건수는 칩마다 맞는 건수(전체 · 요청 · 완료)', async () => {
    const { result } = setup(() => useRefundList('101'));
    await waitFor(() =>
      expect(result.current?.filters.map((f) => [f.key, f.count])).toEqual([
        ['ALL', 4],
        ['REQUESTED', 3],
        ['COMPLETED', 1],
      ]),
    );
  });

  it('환불 계좌는 매니저 이상에게만 — 일반 멤버는 null', async () => {
    actAsRole(11, 'GUEST');
    const { result } = setup(() => useRefundList('101'));
    await waitFor(() => expect(result.current?.status).toBe('success'));
    expect(result.current.canSeeRefundAccount).toBe(false);
    expect(result.current.rows.every((r) => r.refund.refundAccount === null)).toBe(true);
  });

  it('목록 5xx는 error 상태 + 다시 시도', async () => {
    server.use(...hostingGuestHandlers.listServerError);
    const { result } = setup(() => useRefundList('101'));
    await waitFor(() => expect(result.current?.status).toBe('error'));
  });
});

describe('연락처 검색(#485 — 백엔드 #1047): 매니저 이상은 숫자 4개 = 뒤 4자리, 그 밖은 전체 번호', () => {
  it('뒤 4자리로 찾고, 번호 가운데 일부로는 찾지 않는다', async () => {
    const { result } = setup(() => useOrderList('101'));
    await waitFor(() => expect(result.current?.status).toBe('success'));
    act(() => result.current.search.setType('PHONE'));
    expect(result.current.search.hint).toBe(PHONE_SEARCH_HINT);
    expect(result.current.search.placeholder).toBe('휴대전화 뒤 4자리 또는 전체');
    // 2345: 오세훈(010-8901-2345)의 뒤 4자리 · 김민수(010-2345-6789)의 가운데 — 뒤 4자리만 걸린다
    act(() => result.current.search.setInput('2345'));
    act(() => result.current.search.submit());
    await waitFor(() => expect(result.current.rows.map((o) => o.buyerName)).toEqual(['오세훈']));
    // 가운데 8자리는 전체 번호가 아니라 0건
    act(() => result.current.search.setInput('23456789'));
    act(() => result.current.search.submit());
    await waitFor(() => expect(result.current.empty).toBe(true));
    expect(result.current.search.emptyMessage).toBe(
      '검색 결과가 없어요. 휴대전화번호는 뒤 4자리 또는 전체 번호로 찾아 주세요.',
    );
  });
});

describe('가림 기간이 지난 공연(#447 — 공연 종료 1주 뒤, 백엔드 #1013 · #1029 · #1028)', () => {
  beforeEach(() => setBuyerInfoExpiredScenario([101]));

  it('주문 탭(매니저 이상): 가린 이름 · 안내 한 줄, 환불 요청 중 유료 주문만 원본, 이름도 완전 일치', async () => {
    const onMasked = vi.fn();
    const { result } = setup(() => useOrderList('101', { masked: false, onMasked }));
    await waitFor(() => expect(result.current?.status).toBe('success'));
    expect(onMasked).toHaveBeenCalled();
    const byUuid = (uuid: string) => result.current.rows.find((o) => o.orderUuid === uuid);
    expect(byUuid(GUEST_ORDER.pendingTransfer)).toMatchObject({
      buyerName: '김*수',
      buyerPhone: '010-****-6789',
    });
    // 환불 요청 중 유료 주문(오세훈 · 승인 후 취소)은 이름 · 연락처 원본
    expect(byUuid(GUEST_ORDER.hostCanceled)).toMatchObject({
      buyerName: '오세훈',
      buyerPhone: '010-8901-2345',
    });
    // 기본 기준(이름)부터 완전 일치 안내
    expect(result.current.search.hint).toBe(MASKED_EXACT_MATCH_HINT);
    act(() => result.current.search.setInput('김'));
    act(() => result.current.search.submit());
    await waitFor(() => expect(result.current.empty).toBe(true));
    // 0건이어도 완전 일치 안내는 남는다
    expect(result.current.search.emptyMessage).toBe(SEARCH_EMPTY_MASKED_EXACT_MESSAGE);
    act(() => result.current.search.setType('PHONE'));
    expect(result.current.search.hint).toBe(MASKED_EXACT_MATCH_HINT);
    expect(result.current.search.placeholder).toBe('휴대전화 전체 번호');
  });

  it('발급 티켓 탭: 이름이 가려지면 안내(환불 요청 중 예외 없음)', async () => {
    const onMasked = vi.fn();
    const { result } = setup(() => useIssuedTicketList('101', { masked: false, onMasked }));
    await waitFor(() => expect(result.current?.status).toBe('success'));
    expect(result.current.rows.every((t) => t.ownerName?.includes('*'))).toBe(true);
    expect(onMasked).toHaveBeenCalled();
  });

  it('일반 멤버도 이름이 가려지면 안내', async () => {
    actAsRole(11, 'GUEST');
    const onMasked = vi.fn();
    const { result } = setup(() => useRefundList('101', { masked: false, onMasked }));
    await waitFor(() => expect(result.current?.status).toBe('success'));
    expect(onMasked).toHaveBeenCalled();
  });

  it('다른 탭에서 가림을 봤으면 이 탭에 원본만 있어도 전체 번호 안내', async () => {
    setBuyerInfoExpiredScenario([]);
    const mask = { masked: true, onMasked: () => {} };
    const { result } = setup(() => useRefundList('101', mask));
    await waitFor(() => expect(result.current?.status).toBe('success'));
    act(() => result.current.search.setType('PHONE'));
    expect(result.current.search.hint).toBe(MASKED_EXACT_MATCH_HINT);
    expect(result.current.search.placeholder).toBe('휴대전화 전체 번호');
  });

  it('가림 전 공연은 안내 없음', async () => {
    setBuyerInfoExpiredScenario([]);
    const onMasked = vi.fn();
    const { result } = setup(() => useRefundList('101', { masked: false, onMasked }));
    await waitFor(() => expect(result.current?.status).toBe('success'));
    expect(onMasked).not.toHaveBeenCalled();
  });
});

describe('가림 판정은 공연 · 역할마다(tap-review 2026-12-14)', () => {
  const masked = [{ names: ['김*수'] }];
  const plain = [{ names: ['김민수'] }];

  it('같은 공연에서는 0건이 돼도 유지, 다른 공연 · 역할로 바뀌면 버린다', () => {
    const { result, rerender } = renderHook(
      ({ scope, role, rows }) => useBuyerInfoMasked(scope, role, rows),
      {
        initialProps: {
          scope: '101',
          role: 'MANAGER' as ActorRole,
          rows: masked as readonly { names: string[] }[],
        },
      },
    );
    expect(result.current).toBe(true);
    rerender({ scope: '101', role: 'MANAGER', rows: [] });
    expect(result.current).toBe(true);
    rerender({ scope: '102', role: 'MANAGER', rows: plain });
    expect(result.current).toBe(false);
    rerender({ scope: '102', role: 'MANAGER', rows: masked });
    rerender({ scope: '102', role: 'GUEST', rows: [] });
    expect(result.current).toBe(false);
  });
});
