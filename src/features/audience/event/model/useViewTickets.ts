'use client';

import { useEffect, useEffectEvent, useRef } from 'react';

import { type EventDetail, isEventCanceled } from '@/api/event/schema';
import { eventItem, type SaleStatus } from '@/utils/analytics/events';
import { trackOncePerScreen } from '@/utils/analytics/gtag';

import type { TicketListState } from './ticket-state';
import type { TicketSelection } from './useTicketSelection';

const SALE_STATUS: Record<Exclude<TicketListState, 'EVENT_ENDED'>, SaleStatus> = {
  AVAILABLE: 'on_sale',
  ALL_SOLD_OUT: 'sold_out',
  NOT_ON_SALE: 'not_on_sale',
  NO_TICKETS: 'no_tickets',
};

/**
 * 티켓 목록이 온 때의 판매 상태(`view_tickets`) — `view_item`은 기다리지 않고 먼저 나간다. 화면이 보일 때마다 한 번, 보인 뒤에 받은
 * 값으로만 — 뒤로가기로 돌아온 화면은 Next가 상태째 남겨 둔 것이라(Activity) 앞서 본 값이 먼저 그려진다. 지난 · 취소된 · 티켓 없는 공연은 `view_item`의 값으로 충분해 보내지 않는다
 */
export function useViewTickets(
  event: EventDetail,
  { listState, updatedAt }: Pick<TicketSelection, 'listState' | 'updatedAt'>,
) {
  const status =
    listState && listState !== 'EVENT_ENDED' && event.hasTicket && !isEventCanceled(event)
      ? SALE_STATUS[listState]
      : null;
  /** 이때부터 받은 값을 기다린다. 보냈거나 숨어 있으면 `Infinity` */
  const waitingSince = useRef(Infinity);
  const track = useEffectEvent(() => {
    if (status === null || updatedAt < waitingSince.current) return;
    waitingSince.current = Infinity;
    trackOncePerScreen('view_tickets', { items: eventItem(event.eventId), sale_status: status });
  });
  useEffect(() => {
    waitingSince.current = Date.now();
    return () => {
      waitingSince.current = Infinity;
    };
  }, []);
  useEffect(() => track(), [updatedAt]);
}
