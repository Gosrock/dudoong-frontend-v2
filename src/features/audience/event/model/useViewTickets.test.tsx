import { render, renderHook } from '@testing-library/react';
import { Activity } from 'react';
import { expect, it, vi } from 'vitest';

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
  renderHook(() => useViewTickets(event, { listState, updatedAt: Date.now() + 1000 }));
  expect(sentEvents()).toEqual([['view_tickets', { items: [{ item_id: '7' }], sale_status }]]);
});

const sold = ['view_tickets', { items: [{ item_id: '7' }], sale_status: 'sold_out' }];
const later = () => Date.now() + 1000;

it('앞서 본 값은 보내지 않고 새로 받은 값을 한 번만 보낸다', () => {
  const view = renderHook(
    (p: { listState: TicketListState | null; updatedAt: number }) => useViewTickets(event, p),
    { initialProps: { listState: 'AVAILABLE', updatedAt: Date.now() - 1000 } },
  );
  expect(sentEvents()).toEqual([]);
  view.rerender({ listState: 'ALL_SOLD_OUT', updatedAt: later() });
  view.rerender({ listState: 'AVAILABLE', updatedAt: later() + 1 });
  expect(sentEvents()).toEqual([sold]);
});

it('숨었다가 돌아온 화면(Activity)은 새로 받은 값을 기다린다', () => {
  function Tickets(p: { listState: TicketListState; updatedAt: number }) {
    useViewTickets(event, p);
    return null;
  }
  const screen = (mode: 'visible' | 'hidden', listState: TicketListState, updatedAt: number) => (
    <Activity mode={mode}>
      <Tickets listState={listState} updatedAt={updatedAt} />
    </Activity>
  );
  const first = Date.now();
  const view = render(screen('visible', 'AVAILABLE', first + 1000));
  expect(sentEvents()).toHaveLength(1);
  view.rerender(screen('hidden', 'AVAILABLE', first + 1000));
  vi.setSystemTime(first + 60_000);
  view.rerender(screen('visible', 'AVAILABLE', first + 1000));
  expect(sentEvents()).toHaveLength(1);
  view.rerender(screen('visible', 'ALL_SOLD_OUT', first + 61_000));
  expect(sentEvents()[1]).toEqual(sold);
});

it('지난 · 취소된 · 티켓 없는 공연은 보내지 않는다', () => {
  const run = (patch: Partial<EventDetail>, listState: TicketListState) =>
    renderHook(() =>
      useViewTickets({ ...event, ...patch }, { listState, updatedAt: Date.now() + 1000 }),
    );
  run({}, 'EVENT_ENDED');
  run({ canceledAt: '2026.11.01 10:00' }, 'NO_TICKETS');
  run({ hasTicket: false }, 'NO_TICKETS');
  expect(sentEvents()).toEqual([]);
});
