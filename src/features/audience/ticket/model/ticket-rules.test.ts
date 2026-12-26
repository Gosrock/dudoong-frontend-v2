import { describe, expect, it } from 'vitest';

import {
  MY_TICKET_STATES,
  type MyTicketDetail,
  type MyTicketGroup,
  type MyTicketState,
  MyTicketStateSchema,
} from '@/api/my-ticket/schema';

import {
  cardTarget,
  ENTRY_QR_NOTICE,
  entryQr,
  TICKET_STATE_VIEW,
  ticketStateView,
} from './my-ticket-state';
import {
  cardChip,
  clampIndex,
  headState,
  noticeBar,
  noticeWithoutHidden,
  pagerLabel,
  toTicketGroupView,
  visibleTicketGroups,
} from './ticket-groups';

describe('티켓 state 11값 → 표시', () => {
  it.each([
    ['PENDING_APPROVE', '승인대기', 'waiting'],
    ['REFUSED', '승인거절', 'negative'],
    ['APPROVED', '승인완료', 'positive'],
    ['GIFT_PENDING', '선물 대기중', 'gift'],
    ['GIFT_EXPIRED', '선물 만료', 'negative'],
    ['GIFT_SENT', '선물완료', 'muted'],
    ['RECEIVED', '선물티켓', 'gift'],
    ['ENTERED', '입장 완료', 'muted'],
    ['CANCELED', '취소티켓', 'negative'],
    ['REFUND_REQUESTED', '환불 요청', 'waiting'],
    ['REFUNDED', '환불 완료', 'muted'],
    ['UNKNOWN', '상태 확인 필요', 'muted'],
  ] as const)('%s → %s', (state, label, tone) => {
    expect(ticketStateView(state)).toEqual({ label, tone });
  });

  it('서버 enum 11값이 모두 매핑에 있다(+UNKNOWN)', () => {
    expect(Object.keys(TICKET_STATE_VIEW).sort()).toEqual([...MY_TICKET_STATES, 'UNKNOWN'].sort());
  });

  it('모르는 state 문자열은 UNKNOWN으로 파싱되어 "상태 확인 필요"로 그린다', () => {
    const state = MyTicketStateSchema.parse('GIFT_FROZEN');
    expect(state).toBe('UNKNOWN');
    expect(ticketStateView(state).label).toBe('상태 확인 필요');
  });
});

describe('입장 QR — qrValue가 있으면 그대로, 없으면 사유 안내', () => {
  const event = {
    eventId: 101,
    name: '공연',
    posterImageUrl: null,
    startAt: null,
    displayStatus: 'UPCOMING' as const,
    hostId: 11,
    hostName: '고스락',
    endAt: null,
    runTime: null,
    place: null,
    canceledAt: null,
  };
  const d = (patch: Partial<MyTicketDetail>) =>
    ({ qrValue: null, state: 'APPROVED', event, ...patch }) as Pick<
      MyTicketDetail,
      'qrValue' | 'state' | 'event'
    >;

  it('QR 값은 티켓 uuid를 가공하지 않는다', () => {
    expect(entryQr(d({ qrValue: 'mock-ticket-a1' }))).toEqual({
      kind: 'qr',
      value: 'mock-ticket-a1',
    });
  });

  it('입장 완료 티켓도 qrValue가 오면 QR(다시 찍으면 서버가 ALREADY_ENTERED)', () => {
    expect(entryQr(d({ state: 'ENTERED', qrValue: 'u' })).kind).toBe('qr');
  });

  it.each([
    ['GIFT_PENDING', 'GIFT_PENDING'],
    ['GIFT_EXPIRED', 'GIFT_EXPIRED'],
    ['GIFT_SENT', 'GIFT_SENT'],
    ['CANCELED', 'CANCELED'],
    ['REFUND_REQUESTED', 'CANCELED'],
    ['REFUNDED', 'CANCELED'],
    ['APPROVED', 'UNAVAILABLE'],
    ['UNKNOWN', 'UNAVAILABLE'],
  ] as const)('qrValue null + %s → 안내 %s', (state, reason) => {
    expect(entryQr(d({ state }))).toEqual({
      kind: 'notice',
      reason,
      message: ENTRY_QR_NOTICE[reason],
    });
  });

  it('삭제된 공연(event null)은 "공연 정보를 찾을 수 없어" 안내', () => {
    expect(entryQr(d({ event: null }))).toMatchObject({ kind: 'notice', reason: 'EVENT_REMOVED' });
  });
});

describe('카드를 누르면 열 상세', () => {
  it.each([
    [
      { ticketUuid: 'u1', giftId: null, giftState: 'NONE' },
      { kind: 'ticket', ticketUuid: 'u1' },
    ],
    [
      { ticketUuid: 'u2', giftId: 301, giftState: 'PENDING' },
      { kind: 'ticket', ticketUuid: 'u2' },
    ],
    [
      { ticketUuid: null, giftId: 302, giftState: 'SENT' },
      { kind: 'sentGift', giftId: 302 },
    ],
    [{ ticketUuid: null, giftId: null, giftState: 'SENT' }, null],
    [{ ticketUuid: null, giftId: 9, giftState: 'UNKNOWN' }, null],
  ] as const)('%o → %o', (el, target) => {
    expect(cardTarget(el)).toEqual(target);
  });
});

describe('묶음 카드', () => {
  const chipText = (c: ReturnType<typeof cardChip>) =>
    c === null ? null : c.kind === 'ON_AIR' ? '공연중 ON AIR' : c.label;

  it('티켓 없는 묶음의 상태는 counts에서 정해진 순서 첫 번째 — 0개는 빼고 모르는 키는 UNKNOWN', () => {
    expect(headState({ GIFT_PENDING: 1, APPROVED: 2, ENTERED: 0 })).toBe('APPROVED');
    expect(headState({ ENTERED: 0, MYSTERY: 1 })).toBe('UNKNOWN');
    expect(headState({})).toBeNull();
  });

  it('섞인 주문도 칩은 하나 · 개수 없음 — 지금 보는 티켓의 상태를 따른다(GUI 2301:69515, 사용자 결정 2026-11-08)', () => {
    const mixed = { counts: { APPROVED: 1, GIFT_PENDING: 1, GIFT_SENT: 1 }, event: null };
    expect(chipText(cardChip(mixed, { state: 'APPROVED' }))).toBe('승인완료');
    expect(chipText(cardChip(mixed, { state: 'GIFT_PENDING' }))).toBe('선물 대기중');
    expect(chipText(cardChip(mixed, { state: 'GIFT_SENT' }))).toBe('선물완료');
  });

  it('티켓 없는 승인 대기 주문은 counts의 상태 하나(개수를 붙이지 않는다)', () => {
    expect(chipText(cardChip({ counts: { PENDING_APPROVE: 2 }, event: null }, null))).toBe(
      '승인대기',
    );
    expect(cardChip({ counts: {}, event: null }, null)).toBeNull();
  });

  it('공연 진행 중이면 승인완료 대신 "공연중 ON AIR", 다른 상태 티켓은 그 상태', () => {
    const event = { displayStatus: 'ONGOING' } as MyTicketGroup['event'];
    const g = { counts: { APPROVED: 1, ENTERED: 1 }, event };
    expect(cardChip(g, { state: 'APPROVED' })).toEqual({ kind: 'ON_AIR' });
    expect(chipText(cardChip(g, { state: 'ENTERED' }))).toBe('입장 완료');
  });

  it('즉시 발급 묶음(approvalRequired=false)도 승인완료(Q74 — 디자이너 답 2026-12-26)', () => {
    const instant = { counts: { APPROVED: 1 }, approvalRequired: false, event: null };
    expect(chipText(cardChip(instant, { state: 'APPROVED' }))).toBe('승인완료');
  });

  const group = {
    groupKey: 'ticket:T1000011',
    orderUuid: null,
    orderNo: null,
    isMyOrder: false,
    orderStatus: null,
    refuseReasonType: null,
    refuseReason: null,
    event: null,
    ticketName: '일반 예매',
    counts: { RECEIVED: 1 },
    tickets: [],
  };

  it('받은 티켓 묶음(orderUuid=null)에는 [주문상세]가 없다', () => {
    expect(toTicketGroupView(group).orderHref).toBeNull();
    expect(toTicketGroupView({ ...group, orderUuid: 'o-1' }).orderHref).toBe('/orders/o-1');
  });

  it('티켓 없는 승인 대기·거절 주문은 주문만 있는 묶음', () => {
    expect(toTicketGroupView(group)).toMatchObject({ orderOnly: true, total: 0 });
  });

  it.each([
    [0, 3, '1/3'],
    [2, 3, '3/3'],
    [5, 3, '3/3'],
    [-1, 3, '1/3'],
    [0, 0, null],
  ])('페이저 인덱스 %i / %i장 → %s', (i, total, label) => {
    expect(pagerLabel(i, total)).toBe(label);
  });

  it('인덱스는 장수가 줄어도 범위 안', () => {
    expect(clampIndex(4, 2)).toBe(1);
    expect(clampIndex(Number.NaN, 2)).toBe(0);
  });
});

describe('티켓 페이지에 보이는 묶음 — 공연 당일 자정까지(Q64)', () => {
  const group = (
    key: string,
    displayStatus: 'UPCOMING' | 'ONGOING' | 'PAST' | 'UNKNOWN',
    startAt: string | null,
    states: readonly MyTicketState[] = [],
  ) => ({
    key,
    event: { displayStatus, startAt } as MyTicketGroup['event'],
    tickets: states.map((state) => ({ state })) as MyTicketGroup['tickets'],
  });
  const keys = (groups: Parameters<typeof visibleTicketGroups>[0], now: string) =>
    visibleTicketGroups(groups as ReturnType<typeof group>[], new Date(now)).map((g) => g.key);

  it.each([
    ['끝났지만 공연 당일 23:59', 'PAST', '2026.12.26 18:00', '2026-12-26T23:59:59+09:00', true],
    ['끝났고 다음 날 0시', 'PAST', '2026.12.26 18:00', '2026-12-27T00:00:00+09:00', false],
    ['자정을 넘겨 진행 중', 'ONGOING', '2026.12.26 23:00', '2026-12-27T01:00:00+09:00', true],
    ['자정을 넘겨 끝남', 'PAST', '2026.12.26 23:00', '2026-12-27T02:00:00+09:00', false],
    ['다가오는 공연', 'UPCOMING', '2026.12.30 18:00', '2026-12-26T12:00:00+09:00', true],
    ['끝났는데 시작 시각이 없음', 'PAST', null, '2026-12-27T12:00:00+09:00', true],
    ['상태를 모름', 'UNKNOWN', '2026.12.01 18:00', '2026-12-27T12:00:00+09:00', true],
  ] as const)('%s → 보임 %#', (_, status, startAt, now, shown) => {
    expect(keys([group('g', status, startAt)], now)).toEqual(shown ? ['g'] : []);
  });

  it('삭제된 공연은 빼고, 오늘 끝난 공연은 다가오는 공연 뒤로 — 같은 무리 안은 서버 순서', () => {
    const groups = [
      { key: 'del', event: null, tickets: [] },
      group('ended-today', 'PAST', '2026.12.26 10:00'),
      group('old', 'PAST', '2026.12.25 10:00'),
      group('on', 'ONGOING', '2026.12.26 18:00'),
      group('up', 'UPCOMING', '2026.12.28 18:00'),
    ];
    expect(keys(groups, '2026-12-26T20:00:00+09:00')).toEqual(['on', 'up', 'ended-today']);
    // 원본 배열은 바꾸지 않는다
    expect(groups[0]!.key).toBe('del');
  });

  it('티켓이 모두 취소된 묶음은 맨 뒤 — 정상 티켓이 섞이거나 티켓 없는 주문은 그대로(#697)', () => {
    const soon = '2026.12.27 18:00';
    const today = '2026.12.26 10:00';
    const groups = [
      group('canceled', 'UPCOMING', soon, ['CANCELED', 'CANCELED']),
      group('refund-requested', 'UPCOMING', soon, ['REFUND_REQUESTED']),
      group('mixed', 'UPCOMING', soon, ['CANCELED', 'APPROVED']),
      group('ended-canceled', 'PAST', today, ['REFUNDED']),
      group('ended', 'PAST', today, ['ENTERED']),
      group('pending', 'UPCOMING', soon),
      group('ok', 'UPCOMING', soon, ['APPROVED']),
      group('old-canceled', 'PAST', '2026.12.25 10:00', ['CANCELED']),
    ];
    expect(keys(groups, '2026-12-26T20:00:00+09:00')).toEqual([
      'mixed',
      'pending',
      'ok',
      'ended',
      'canceled',
      'refund-requested',
      'ended-canceled',
    ]);
  });
});

describe('공지 바(T-3 · Q55)', () => {
  const ev = (displayStatus: 'UPCOMING' | 'ONGOING' | 'PAST') => ({
    eventId: 1,
    name: '공연',
    posterImageUrl: null,
    startAt: null,
    displayStatus,
    hostId: 11,
    hostName: '고스락',
    endAt: null,
    runTime: null,
    place: null,
    canceledAt: null,
  });
  const ticket = {} as MyTicketGroup['tickets'][number];
  const groups = [
    { groupKey: 'g-a', orderUuid: 'o-a', event: ev('UPCOMING'), tickets: [ticket] },
    { groupKey: 'ticket:T1', orderUuid: null, event: null, tickets: [ticket] },
  ];
  const ongoing = [
    ...groups,
    { groupKey: 'g-on', orderUuid: 'o-on', event: ev('ONGOING'), tickets: [ticket] },
  ];

  it.each([
    ['T-3 아직', undefined, groups, { kind: 'DEFAULT' }],
    ['새 소식 없음', { hasNew: false, orderUuids: [] }, groups, { kind: 'DEFAULT' }],
    [
      '운영 2.5.3(refusedOrderUuids 없음) — 승인',
      { hasNew: true, orderUuids: ['o-a', 'o-b'] },
      groups,
      { kind: 'APPROVED', targetGroupKey: 'g-a' },
    ],
    [
      '승인 주문이 목록에 없으면 버튼 없이',
      { hasNew: true, orderUuids: ['o-x'], refusedOrderUuids: [] },
      groups,
      { kind: 'APPROVED', targetGroupKey: null },
    ],
    [
      '거절이 승인보다 먼저 — [티켓보기]는 O-3 주문 상세로',
      { hasNew: true, orderUuids: ['o-a'], refusedOrderUuids: ['o-r1', 'o-r2'] },
      ongoing,
      { kind: 'REFUSED', orderHref: '/orders/o-r1' },
    ],
    [
      '승인이 공연 중보다 먼저',
      { hasNew: true, orderUuids: ['o-a'], refusedOrderUuids: [] },
      ongoing,
      { kind: 'APPROVED', targetGroupKey: 'g-a' },
    ],
    ['새 소식 없고 공연 중', { hasNew: false, orderUuids: [] }, ongoing, { kind: 'ONGOING' }],
    ['T-3 실패해도 공연 중', undefined, ongoing, { kind: 'ONGOING' }],
    [
      '티켓 없는 주문 묶음(승인 대기 · 거절)은 공연 중으로 치지 않는다',
      { hasNew: false, orderUuids: [] },
      [{ groupKey: 'g-p', orderUuid: 'o-p', event: ev('ONGOING'), tickets: [] }],
      { kind: 'DEFAULT' },
    ],
    [
      '승인 대기 주문이 있으면 PENDING(GUI 2301:70290)',
      { hasNew: false, orderUuids: [] },
      [
        ...groups,
        {
          groupKey: 'g-w',
          orderUuid: 'o-w',
          event: ev('UPCOMING'),
          tickets: [],
          counts: { PENDING_APPROVE: 1 },
        },
      ],
      { kind: 'PENDING' },
    ],
    [
      '공연 중이 승인 대기보다 먼저',
      undefined,
      [
        ...ongoing,
        {
          groupKey: 'g-w',
          orderUuid: 'o-w',
          event: ev('UPCOMING'),
          tickets: [],
          counts: { PENDING_APPROVE: 1 },
        },
      ],
      { kind: 'ONGOING' },
    ],
    [
      '지난 공연은 공연 중이 아니다',
      { hasNew: false, orderUuids: [] },
      [{ groupKey: 'g-p', orderUuid: 'o-p', event: ev('PAST'), tickets: [ticket] }],
      { kind: 'DEFAULT' },
    ],
  ] as const)('%s', (_, notice, list, expected) => {
    expect(noticeBar(notice, list as unknown as Parameters<typeof noticeBar>[1])).toEqual(expected);
  });

  it('숨긴 묶음의 주문은 승인 공지에서 빠지고, 보이는 주문 · 아직 목록에 없는 주문 · 거절은 남는다', () => {
    const past = { groupKey: 'g-p', orderUuid: 'o-p' };
    const next = { groupKey: 'g-n', orderUuid: 'o-n' };
    const all = [past, next];
    const notice = (orderUuids: string[]) => ({
      hasNew: true,
      orderUuids,
      refusedOrderUuids: ['o-r'],
    });
    expect(noticeWithoutHidden(notice(['o-p', 'o-n']), all, [next])).toEqual(notice(['o-n']));
    expect(noticeWithoutHidden(notice(['o-new']), all, [next])).toEqual(notice(['o-new']));
    expect(noticeWithoutHidden(notice(['o-p']), all, [next])).toEqual({
      hasNew: false,
      orderUuids: [],
      refusedOrderUuids: ['o-r'],
    });
    expect(noticeWithoutHidden(undefined, all, [next])).toBeUndefined();
  });
});
