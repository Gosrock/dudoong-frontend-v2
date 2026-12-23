import { describe, expect, it } from 'vitest';

import { events, toOrderEvent } from '@/api/__mocks__/fixtures/event';
import type { OrderEvent } from '@/api/order/schema';

import { orderFacts } from './order-facts';

const base = toOrderEvent(events.find((e) => e.eventId === 101)!);
const ticket = { ticketItemId: 1, name: '얼리버드 티켓', payType: null, unitPrice: 0 };
const facts = (patch: Partial<OrderEvent> | null) =>
  orderFacts({ event: patch && { ...base, ...patch }, ticket, quantity: 3 });
const pairs = (patch: Partial<OrderEvent> | null) => facts(patch).map((f) => [f.label, f.value]);

describe('주문상세 요약 표(이슈 #575 · GUI 2390:33014)', () => {
  it('호스트 · 일자 · 시간(끝 · 진행 시간) · 장소 · 티켓', () => {
    expect(pairs({ startAt: '2026.01.15 18:00', endAt: '2026.01.15 21:00', runTime: 180 })).toEqual(
      [
        ['호스트', '고스락'],
        ['일자', '2026.01.15 (목)'],
        ['시간', '18:00 ~ 21:00 (180분)'],
        ['장소', '홍대 롤링홀'],
        ['티켓', '얼리버드 티켓 / 3매'],
      ],
    );
  });

  it('호스트홈으로 · 지도보기(카카오맵 새 탭)', () => {
    const list = facts({});
    expect(list.find((f) => f.label === '호스트')?.link).toMatchObject({ href: '/hosts/11' });
    expect(list.find((f) => f.label === '장소')?.link).toMatchObject({
      label: '지도보기',
      external: true,
      href: expect.stringMatching(/^https:\/\/map\.kakao\.com\/link\/map\//),
    });
  });

  it('다른 날 끝나면 끝 날짜도, 끝 시각이 없으면 시작만', () => {
    const time = (p: Partial<OrderEvent>) => facts(p).find((f) => f.label === '시간')?.value;
    expect(time({ startAt: '2026.12.31 22:00', endAt: '2027.01.01 01:00' })).toBe(
      '22:00 ~ 2027.01.01 (금) 01:00 (180분)',
    );
    expect(time({ startAt: '2026.12.31 22:00', endAt: null, runTime: null })).toBe('22:00');
  });

  it('값이 없는 줄(장소 미정 · 일시 없음 · 형식 틀림)은 빼고, 삭제된 공연은 티켓만', () => {
    expect(pairs({ place: null, startAt: null }).map(([l]) => l)).toEqual(['호스트', '티켓']);
    expect(pairs({ startAt: '2026-01-15' }).map(([l]) => l)).not.toContain('일자');
    expect(facts({ hostId: null })[0]!.link).toBeUndefined();
    expect(pairs(null)).toEqual([['티켓', '얼리버드 티켓 / 3매']]);
  });
});
