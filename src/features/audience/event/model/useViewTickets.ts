'use client';

import { useEffect, useEffectEvent } from 'react';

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
 * 티켓 목록이 온 때의 판매 상태(`view_tickets`) — `view_item`은 기다리지 않고 먼저 나간다. 화면마다 한 번, 서버에서 새로 받은 값으로만
 * (앞서 본 캐시가 아니라). 지난 · 취소된 · 티켓 없는 공연은 `view_item`의 값으로 충분해 보내지 않는다
 */
export function useViewTickets(
  event: EventDetail,
  { listState, fresh }: Pick<TicketSelection, 'listState' | 'fresh'>,
) {
  const status =
    fresh && listState && listState !== 'EVENT_ENDED' && event.hasTicket && !isEventCanceled(event)
      ? SALE_STATUS[listState]
      : null;
  const arrived = status !== null;
  const track = useEffectEvent(() => {
    if (status === null) return;
    trackOncePerScreen('view_tickets', { items: eventItem(event.eventId), sale_status: status });
  });
  useEffect(() => {
    if (arrived) track();
  }, [arrived]);
}
