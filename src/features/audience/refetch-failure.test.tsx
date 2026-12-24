import { useQuery } from '@tanstack/react-query';
import { act, screen, waitFor, within } from '@testing-library/react';
import { getResponse, http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { GIFT_TOKEN, resetTicketStore, TICKET_UUID } from '@/api/__mocks__/fixtures/my-ticket';
import { handlers } from '@/api/__mocks__/handlers';
import { resetHostMockState } from '@/api/__mocks__/host.handlers';
import { MOCK_INVITE_TOKEN } from '@/api/__mocks__/host-store';
import { errors, fail } from '@/api/__mocks__/respond';
import { server } from '@/api/__mocks__/server';
import { banksQuery } from '@/api/bank/queries';
import { giftLandingQuery } from '@/api/gift/queries';
import { myTicketQuery, myTicketsQuery } from '@/api/my-ticket/queries';
import { installLoggedInFetch } from '@/test/login-fetch';
import { failGets, refetchFails, renderQueryHook } from '@/test/refetch-failure';
import { createTestQueryClient, renderWithProviders } from '@/test/render';
import { recordRequests } from '@/test/requests';

import { canListTickets } from './event/model/ticket-list';
import { useTicketSelection } from './event/model/useTicketSelection';
import { useGiftLanding } from './gift/model/useGiftLanding';
import { useEventList } from './home/model/useEventList';
import { useHostInvitation } from './host-invitation/model/useHostInvitation';
import { ArchiveView } from './mypage/ArchiveView';
import { FollowingHostsView } from './mypage/FollowingHostsView';
import { RefundAccountFields } from './mypage/ui/OrderOverlays';
import { useTicketDetail } from './ticket/model/useTicketDetail';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), bfcacheId: '0' }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => '/',
}));

let restore: () => void;
beforeEach(() => {
  resetTicketStore();
  resetHostMockState();
  localStorage.clear();
  sessionStorage.clear();
  restore = installLoggedInFetch();
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(private readonly cb: (entries: { isIntersecting: boolean }[]) => void) {}
      /** 목록 끝이 늘 보이는 화면 */
      observe() {
        queueMicrotask(() => this.cb([{ isIntersecting: true }]));
      }
      disconnect() {}
    },
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
  restore();
});

describe('보이는 채로 다시 읽기가 실패해도 받아 둔 값을 유지한다(전수 리뷰 B)', () => {
  it('F1 공연 상세: 티켓 목록과 고른 티켓이 남는다', async () => {
    const { result, queryClient } = renderQueryHook(() => useTicketSelection('101', 'UPCOMING'));
    await waitFor(() => expect(result.current.status).toBe('success'));
    act(() => void result.current.select(501));
    await refetchFails(queryClient, '*/api/v2/events/101/ticket-items');
    await waitFor(() =>
      expect(queryClient.getQueryCache().getAll()[0]!.state.status).toBe('error'),
    );
    expect(result.current.status).toBe('success');
    expect(canListTickets(result.current)).toBe(true);
    expect(result.current.selected?.ticket.ticketItemId).toBe(501);
  });

  it('4-2 선물 랜딩: [선물받기]가 남고 스켈레톤에 갇히지 않는다', async () => {
    const queryClient = createTestQueryClient();
    await queryClient.prefetchQuery(giftLandingQuery(GIFT_TOKEN.forMe));
    const { result } = renderQueryHook(() => useGiftLanding(GIFT_TOKEN.forMe), queryClient);
    await waitFor(() => expect(result.current?.receiveMode).toBe('enabled'));
    await refetchFails(queryClient, '*/api/v2/gifts/:giftToken');
    await waitFor(() => expect(result.current.state.status).toBe('ready'));
    expect(result.current.receiveMode).toBe('enabled');
  });

  it('4-2 선물 랜딩: 보던 링크가 404가 되면 옛 화면 대신 없는 링크', async () => {
    const queryClient = createTestQueryClient();
    await queryClient.prefetchQuery(giftLandingQuery(GIFT_TOKEN.forMe));
    const { result } = renderQueryHook(() => useGiftLanding(GIFT_TOKEN.forMe), queryClient);
    await waitFor(() => expect(result.current?.receiveMode).toBe('enabled'));
    server.use(
      http.get('*/api/v2/gifts/:giftToken', ({ request }) =>
        fail(request, 404, 'Gift_404_1', '없음'),
      ),
    );
    await act(() => queryClient.refetchQueries({ type: 'active' }));
    await waitFor(() => expect(result.current.state.status).toBe('notFound'));
    expect(result.current.receiveMode).toBe('disabled');
  });

  it('같은 꼴 — 태그 패널: 받은 태그가 남는다', async () => {
    const { result, queryClient } = renderQueryHook(() => useEventList());
    await waitFor(() => expect(result.current.tags.status).toBe('success'));
    await refetchFails(queryClient, '*/api/v2/tags');
    await waitFor(() => expect(result.current.tags.status).toBe('success'));
    expect(result.current.tags.groups.length).toBeGreaterThan(0);
  });

  it('같은 꼴 — 호스트 초대: 다시 읽기 5xx에도 초대가 남고, 쓰인 초대면 무효로 바뀐다', async () => {
    const { result, queryClient } = renderQueryHook(() =>
      useHostInvitation(MOCK_INVITE_TOKEN.valid),
    );
    await waitFor(() => expect(result.current.state.status).toBe('ready'));
    await refetchFails(queryClient, '*/api/v2/host-invitations/:token');
    expect(result.current.state.status).toBe('ready');
    server.use(
      http.get('*/api/v2/host-invitations/:token', ({ request }) =>
        fail(request, 400, 'HOST_400_20', '이미 사용됨'),
      ),
    );
    await act(() => queryClient.refetchQueries({ type: 'active' }));
    await waitFor(() => expect(result.current.state.status).toBe('invalid'));
  });

  it('같은 꼴 — 환불 계좌 폼: 은행 목록을 받아 뒀으면 오류를 띄우지 않는다', async () => {
    const { queryClient } = renderWithProviders(
      <RefundAccountFields
        formId="f"
        defaults={{ bankCode: '', accountHolder: '', accountNumber: '' }}
        errors={{}}
        onSubmit={() => {}}
      />,
    );
    await waitFor(() => expect(queryClient.getQueryData(banksQuery().queryKey)).toBeDefined());
    await refetchFails(queryClient, '*/api/v2/banks');
    expect(queryClient.getQueryState(banksQuery().queryKey)?.status).toBe('error');
    expect(screen.queryByText('은행 목록을 불러오지 못했어요')).toBeNull();
  });
});

describe('4-3 관심 호스트 · 아카이빙 — 다음 페이지 실패', () => {
  /** 첫 페이지 뒤에 한 페이지가 더 있고, 그 페이지는 5xx */
  const nextPageFails = (path: string) =>
    server.use(
      http.get(path, async ({ request }) => {
        if (new URL(request.url).searchParams.get('page') === '1')
          return errors.serverError(request);
        const res = await getResponse(handlers, request.clone());
        const body = (await res!.json()) as {
          data: { hasNext?: boolean; events?: { hasNext: boolean } };
        };
        if (body.data.events) body.data.events.hasNext = true;
        else body.data.hasNext = true;
        return HttpResponse.json(body);
      }),
    );

  it.each([
    [
      '관심 호스트',
      '*/api/v2/me/following-hosts',
      <FollowingHostsView key="f" />,
      'following-host',
    ],
    ['아카이빙', '*/api/v2/me/archive', <ArchiveView key="a" />, 'archive-event'],
  ])('%s: 목록은 남고 목록 아래에 재시도가 하나 나온다', async (_, path, view, row) => {
    nextPageFails(path);
    renderWithProviders(view);
    const alert = await screen.findByRole('alert');
    expect(within(alert).getByText('더 불러오지 못했어요.')).toBeInTheDocument();
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    const last = screen.getAllByTestId(row).at(-1)!;
    expect(last.compareDocumentPosition(alert) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('4-7 아카이빙: 연도 조회가 실패해도 연도 탭이 남아 다른 연도로 갈 수 있다', async () => {
    const { user } = renderWithProviders(<ArchiveView />);
    const tabs = await screen.findByRole('tablist', { name: '연도' });
    const names = within(tabs)
      .getAllByRole('tab')
      .map((t) => t.textContent);
    failGets('*/api/v2/me/archive');
    await user.click(within(tabs).getAllByRole('tab')[1]!);
    await screen.findByText('불러오지 못했어요.');
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual(names);
    server.resetHandlers();
    await user.click(screen.getByRole('tab', { name: '전체' }));
    await waitFor(() => expect(screen.getAllByTestId('archive-event').length).toBeGreaterThan(0));
  });
});

describe('티켓 상세', () => {
  it('4-4 캐시에 옛 상세가 있어도 404면 gone + 목록을 다시 읽는다', async () => {
    const target = { kind: 'ticket', ticketUuid: TICKET_UUID.giftPending } as const;
    const queryClient = createTestQueryClient();
    await queryClient.prefetchQuery(myTicketQuery(target.ticketUuid));
    renderQueryHook(() => useQuery(myTicketsQuery()), queryClient);
    await waitFor(() => expect(queryClient.isFetching()).toBe(0));
    server.use(
      http.get(`*/api/v2/me/tickets/${target.ticketUuid}`, ({ request }) =>
        fail(request, 404, 'IssuedTicket_404_1', '없음'),
      ),
    );
    const sent = recordRequests();
    const { result } = renderQueryHook(() => useTicketDetail(target), queryClient);
    await waitFor(() => expect(result.current.status).toBe('gone'));
    await waitFor(async () => expect(await sent.lines()).toContain('GET /api/v2/me/tickets'));
  });
});
