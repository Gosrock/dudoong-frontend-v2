'use client';

import { hashKey, type QueryClient, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

import { isNotFound, isSessionLost } from '@/api/errors';
import { sentGiftTicketQuery } from '@/api/gift/queries';
import {
  MY_TICKETS_KEY,
  myTicketQuery,
  myTicketsQuery,
  newApprovedTicketsQuery,
} from '@/api/my-ticket/queries';
import type { MyTicketDetail } from '@/api/my-ticket/schema';
import { orderHref } from '@/features/shared/routes';

import {
  type EntryQr,
  entryQr,
  type TicketStateView,
  ticketStateView,
  type TicketTarget,
} from './my-ticket-state';
import { useMarkTicketViewed } from './useMarkTicketViewed';

export type TicketDetailState =
  | { status: 'idle' }
  | { status: 'pending' }
  /** 옛 uuid·선물로 넘어감(T-2 `IssuedTicket_404_1`) 또는 선물 완료가 아님(GG-7a `Gift_404_1`). 목록을 다시 읽었다 — V는 상세를 닫는다 */
  | { status: 'gone' }
  | ({ status: 'ready' } & TicketDetailView);

export type TicketDetailView = {
  detail: MyTicketDetail;
  stateView: TicketStateView;
  /** 입장 QR 또는 사유 안내. QR 값 = `qrValue`(티켓 uuid) 그대로 */
  entryQr: EntryQr;
  /** [선물하기] — T-2 `canGift`로만 */
  canGift: boolean;
  /** [선물 반환] — T-2 `canReturn`으로만 */
  canReturn: boolean;
  /** 대기 중 선물(선물 대기·만료): 링크·메모와 [선물 취소/회수](DG-2) */
  pendingGift: { giftId: number; linkPath: string | null; memo: string | null } | null;
  /** [주문상세]. 받은 티켓은 null */
  orderHref: string | null;
};

const emptyKey = '';

/** 읽음 처리를 한 번만 하려고 상세마다 붙이는 키 */
function detailKey(target: TicketTarget | null): string | null {
  if (target === null) return null;
  if (target.kind === 'ticket') return `t:${target.ticketUuid}`;
  return `g:${target.giftId}`;
}

/**
 * 카드를 눌러 연 티켓 상세(plan P8). `target`이 null이면 아무것도 부르지 않는다 — **열 때만** T-2(또는 선물 완료면 GG-7a)를 부른다.
 *
 * - 처음 받으면 G11/T-3과 알림(GN-2)을 한 번 무효화한다(`useMarkTicketViewed` — 읽음 동기화)
 * - 404(`IssuedTicket_404_1`·`Gift_404_1`)면 옛 상세가 캐시에 있어도 티켓탭 목록을 다시 읽고 `gone` — 선물로 넘어갔거나 uuid가 바뀌었다
 * - `hold` — 이 티켓의 선물 시트가 열려 있는 동안은 404여도 받아 둔 상세를 유지한다. 시트의 안내("이미 처리된 선물이에요")가 층과 함께
 *   사라지지 않게. 시트를 닫으면 `gone`
 * - 404가 아닌 첫 실패는 경계(`<AsyncBoundary>`)로 던진다
 * - QR 갱신: `staleTime` 0이라 상세를 다시 열거나 창에 돌아오면 다시 읽는다. 선물 수락·반환 뒤에는 티켓 쿼리 전체가 무효화된다(`gift-cache.ts`)
 */
export function useTicketDetail(
  target: TicketTarget | null,
  { hold = false }: { hold?: boolean } = {},
): TicketDetailState {
  const queryClient = useQueryClient();
  const throwOnError = (e: Error, q: { state: { data: unknown } }) =>
    q.state.data === undefined && !isNotFound(e) && !isSessionLost(e);
  const ticket = useQuery({
    ...myTicketQuery(target?.kind === 'ticket' ? target.ticketUuid : emptyKey),
    enabled: target?.kind === 'ticket',
    throwOnError,
  });
  const sent = useQuery({
    ...sentGiftTicketQuery(target?.kind === 'sentGift' ? target.giftId : 0),
    enabled: target?.kind === 'sentGift',
    throwOnError,
  });
  const q = target?.kind === 'sentGift' ? sent : ticket;
  const key = detailKey(target);
  const missing = q.error !== null && isNotFound(q.error);
  const gone = missing && !(hold && q.data !== undefined);

  // 처음 받은 상세마다 공지 바·알림 무효화(한 번) — 읽음 동기화
  useMarkTicketViewed(key, q.isSuccess);

  // 404 → 목록 다시 읽기(한 번)
  const reloaded = useRef<string | null>(null);
  useEffect(() => {
    if (!key || !gone || reloaded.current === key) return;
    reloaded.current = key;
    void queryClient.invalidateQueries({ queryKey: myTicketsQuery().queryKey, exact: true });
  }, [key, gone, queryClient]);

  if (target === null) return { status: 'idle' };
  if (gone) return { status: 'gone' };
  if (!q.data) return { status: 'pending' };
  return { status: 'ready', ...toDetailView(q.data) };
}

/**
 * 실패한 채 남은 티켓 상세를 버린다 — 입장 QR 층을 **열 때** 부른다. `throwOnError` 조회는 실패한 뒤 다시 붙어도 읽지 않아(에러 경계의
 * [다시 시도]만 푼다) 층을 닫았다 열어도 오류 그대로였다(코드 전수 리뷰 4-1). 받은 값이 있는 상세는 404만 버린다
 */
export function dropFailedTicketDetails(queryClient: QueryClient) {
  const notDetails = [myTicketsQuery(), newApprovedTicketsQuery()].map((q) => hashKey(q.queryKey));
  queryClient.removeQueries({
    queryKey: MY_TICKETS_KEY,
    type: 'inactive',
    predicate: ({ queryHash, state }) =>
      !notDetails.includes(queryHash) &&
      state.status === 'error' &&
      (state.data === undefined || isNotFound(state.error)),
  });
}

export function toDetailView(detail: MyTicketDetail): TicketDetailView {
  const pending = detail.giftState === 'PENDING' && detail.gift !== null;
  return {
    detail,
    stateView: ticketStateView(detail.state),
    entryQr: entryQr(detail),
    canGift: detail.canGift,
    canReturn: detail.canReturn,
    pendingGift:
      pending && detail.gift
        ? { giftId: detail.gift.giftId, linkPath: detail.gift.linkPath, memo: detail.gift.memo }
        : null,
    orderHref: detail.orderUuid ? orderHref(detail.orderUuid) : null,
  };
}
