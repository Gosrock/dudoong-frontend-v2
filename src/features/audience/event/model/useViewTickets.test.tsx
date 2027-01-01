import { renderHook } from '@testing-library/react';
import { expect, it } from 'vitest';

import type { EventDetail } from '@/api/event/schema';
import { sentEvents } from '@/test/analytics';

import type { TicketListState } from './ticket-state';
import { useViewTickets } from './useViewTickets';

const event = { eventId: 7, hasTicket: true, canceledAt: null } as unknown as EventDetail;

it.each([
  ['AVAILABLE', 'on_sale'],
  ['ALL_SOLD_OUT', 'sold_out'],
  ['NOT_ON_SALE', 'not_on_sale'],
  ['NO_TICKETS', 'no_tickets'],
] as const)('%s → %s', (listState, sale_status) => {
  renderHook(() => useViewTickets(event, { listState, fresh: true }));
  expect(sentEvents()).toEqual([['view_tickets', { items: [{ item_id: '7' }], sale_status }]]);
});

it('새로 받은 목록이 올 때까지 기다리고, 그 뒤 바뀌어도 다시 보내지 않는다', () => {
  const view = renderHook(
    (p: { listState: TicketListState | null; fresh: boolean }) => useViewTickets(event, p),
    {
      initialProps: { listState: 'AVAILABLE', fresh: false },
    },
  );
  expect(sentEvents()).toEqual([]);
  view.rerender({ listState: 'ALL_SOLD_OUT', fresh: true });
  view.rerender({ listState: 'AVAILABLE', fresh: true });
  expect(sentEvents()).toEqual([
    ['view_tickets', { items: [{ item_id: '7' }], sale_status: 'sold_out' }],
  ]);
});

it('지난 · 취소된 · 티켓 없는 공연은 보내지 않는다', () => {
  const run = (patch: Partial<EventDetail>, listState: TicketListState) =>
    renderHook(() => useViewTickets({ ...event, ...patch }, { listState, fresh: true }));
  run({}, 'EVENT_ENDED');
  run({ canceledAt: '2026.11.01 10:00' }, 'NO_TICKETS');
  run({ hasTicket: false }, 'NO_TICKETS');
  expect(sentEvents()).toEqual([]);
});
