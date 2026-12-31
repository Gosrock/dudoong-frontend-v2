import { describe, expect, it } from 'vitest';

import type { Notification, NotificationType } from '@/api/notification/schema';
import { NOTIFICATION_TYPES } from '@/api/notification/schema';

import {
  affectsTicketNotice,
  boxOfTab,
  countsAfterRead,
  countsWithoutBox,
  notificationAudience,
  notificationHref,
  notificationIcon,
  notificationLabel,
  notificationTab,
  notificationTabSearch,
  parseNotificationTab,
  readRequestOf,
  readTargetIncludes,
  toNotificationView,
} from './notification-kind';

describe('알림 19종 → 폴백 이름(서버 title이 비었을 때) · 아이콘(GUI 알림함 #375 관객 `1047:4070` · #376 호스트 `2025:1471`)', () => {
  it.each<[NotificationType, string, string]>([
    ['HOST_MEMBER_ADDED', '호스트 멤버 추가', 'people'],
    ['ORDER_PENDING_APPROVE', '신규 주문 알림', 'order-detail'],
    ['ORDER_APPROVED', '주문 승인', 'ticket'],
    ['ORDER_REFUSED', '주문 거절', 'ticket'],
    ['ORDER_REFUND_REQUESTED', '주문 취소 요청', 'order-detail'],
    ['ORDER_CANCELED_BY_USER', '주문 취소 알림', 'order-detail'],
    ['ORDER_CANCELED_BY_HOST', '주문 취소', 'ticket'],
    ['ORDER_REFUND_COMPLETED', '환불 완료', 'ticket'],
    ['ORDER_REFUND_RESTORED', '환불 예정', 'ticket'],
    ['REFUND_ACCOUNT_CHANGED', '환불 계좌 변경', 'order-detail'],
    ['GIFT_SENT', '선물 발송 알림', 'gift'],
    ['GIFT_ACCEPTED', '선물 수령 알림', 'gift'],
    ['GIFT_RECEIVED', '선물 도착 알림', 'gift'],
    ['GIFT_REJECTED', '선물 반송 알림', 'gift'],
    ['GIFT_RETURNED', '선물 반환 알림', 'gift'],
    ['GIFT_TICKET_CANCELED', '선물 취소 알림', 'gift'],
    ['EVENT_REMINDER_D1', '공연 알림', 'clock'],
    ['EVENT_STARTING_SOON', '공연 알림', 'clock'],
    ['FOLLOWED_HOST_EVENT_OPENED', '관심 호스트', 'favorite'],
    ['UNKNOWN', '알림', 'default'],
  ])('%s → %s(%s)', (type, label, icon) => {
    expect(notificationLabel(type)).toBe(label);
    expect(notificationIcon(type)).toBe(icon);
  });

  it('호스트가 받는 알림(예매자 관리로 이동)은 주문 알림 4종 — 멤버 추가는 받는 사람이 본인', () => {
    expect(NOTIFICATION_TYPES.filter((t) => notificationAudience(t) === 'host')).toEqual([
      'ORDER_PENDING_APPROVE',
      'ORDER_REFUND_REQUESTED',
      'ORDER_CANCELED_BY_USER',
      'REFUND_ACCOUNT_CHANGED',
    ]);
  });

  it('창은 서버 box가 정한다(#578) — 모르는 값은 관객 창', () => {
    expect(notificationTab('HOST')).toBe('host');
    expect(notificationTab('AUDIENCE')).toBe('audience');
    expect(notificationTab('UNKNOWN')).toBe('audience');
    expect(boxOfTab('host')).toBe('HOST');
    expect(boxOfTab('audience')).toBe('AUDIENCE');
  });

  it('승인·거절 알림(ORDER_APPROVED·ORDER_REFUSED)만 티켓탭 공지 바를 푸는 알림이다(#208)', () => {
    expect(NOTIFICATION_TYPES.filter(affectsTicketNotice)).toEqual([
      'ORDER_APPROVED',
      'ORDER_REFUSED',
    ]);
    expect(affectsTicketNotice('UNKNOWN')).toBe(false);
  });
});

describe('창 주소(?tab=)', () => {
  it.each([
    ['', 'audience'],
    ['?tab=host', 'host'],
    ['?tab=audience', 'audience'],
    ['?tab=x', 'audience'],
  ])('%s → %s', (search, tab) => {
    expect(parseNotificationTab(new URLSearchParams(search))).toBe(tab);
  });

  it('관객 창(기본)은 주소에 쓰지 않고, 다른 쿼리는 남긴다', () => {
    expect(notificationTabSearch('host', '')).toBe('?tab=host');
    expect(notificationTabSearch('audience', '?tab=host')).toBe('');
    expect(notificationTabSearch('host', '?a=1')).toBe('?a=1&tab=host');
  });
});

const n = (
  type: Notification['type'],
  target: Notification['target'],
): Pick<Notification, 'type' | 'target'> => ({ type, target });

describe('알림을 누르면 갈 곳 — target.type별(Q1 기본안 + #810)', () => {
  it.each<[string, Pick<Notification, 'type' | 'target'>, string | null]>([
    [
      'HOST → 호스트 홈',
      n('HOST_MEMBER_ADDED', { type: 'HOST', targetId: '11', eventId: null }),
      '/hosts/11',
    ],
    [
      'ORDER(관객이 받은 승인) → 주문상세',
      n('ORDER_APPROVED', { type: 'ORDER', targetId: 'uuid-a', eventId: 101 }),
      '/orders/uuid-a',
    ],
    [
      'ORDER(관객이 받은 환불 완료) → 주문상세',
      n('ORDER_REFUND_COMPLETED', { type: 'ORDER', targetId: 'uuid-e', eventId: 102 }),
      '/orders/uuid-e',
    ],
    [
      'ORDER(관객이 받은 환불 예정 #789) → 주문상세',
      n('ORDER_REFUND_RESTORED', { type: 'ORDER', targetId: 'uuid-r', eventId: 101 }),
      '/orders/uuid-r',
    ],
    [
      'ORDER(호스트가 받은 새 주문) → 예매자 관리 ?order=',
      n('ORDER_PENDING_APPROVE', { type: 'ORDER', targetId: 'uuid-h', eventId: 101 }),
      '/hosting/events/101/guests?order=uuid-h',
    ],
    [
      'ORDER(호스트가 받은 환불 계좌 변경) → 예매자 관리 ?order=',
      n('REFUND_ACCOUNT_CHANGED', { type: 'ORDER', targetId: 'uuid-h', eventId: 101 }),
      '/hosting/events/101/guests?order=uuid-h',
    ],
    [
      'ORDER(호스트가 받은 알림인데 eventId 없음) → 이동 없음',
      n('ORDER_CANCELED_BY_USER', { type: 'ORDER', targetId: 'uuid-h', eventId: null }),
      null,
    ],
    [
      'ORDER(모르는 타입) → 받는 사람을 몰라 이동 없음',
      n('UNKNOWN', { type: 'ORDER', targetId: 'uuid-x', eventId: 1 }),
      null,
    ],
    [
      'GIFT → 티켓탭',
      n('GIFT_RECEIVED', { type: 'GIFT', targetId: '303', eventId: 101 }),
      '/tickets',
    ],
    [
      'EVENT → 공연 상세',
      n('EVENT_STARTING_SOON', { type: 'EVENT', targetId: '101', eventId: 101 }),
      '/events/101',
    ],
    [
      'EVENT(관심 호스트의 새 공연 #578) → 공연 상세',
      n('FOLLOWED_HOST_EVENT_OPENED', { type: 'EVENT', targetId: '102', eventId: 102 }),
      '/events/102',
    ],
    [
      'EVENT(eventId 없음) → targetId로 공연 상세',
      n('EVENT_REMINDER_D1', { type: 'EVENT', targetId: '90', eventId: null }),
      '/events/90',
    ],
    [
      'EVENT(모르는 타입이어도 대상이 공연이면) → 공연 상세',
      n('UNKNOWN', { type: 'EVENT', targetId: '101', eventId: 101 }),
      '/events/101',
    ],
    [
      '모르는 대상 → 이동 없음',
      n('ORDER_APPROVED', { type: 'UNKNOWN', targetId: 'x', eventId: null }),
      null,
    ],
    [
      '경로 값은 인코딩한다',
      n('ORDER_APPROVED', { type: 'ORDER', targetId: 'a/b', eventId: 1 }),
      '/orders/a%2Fb',
    ],
  ])('%s', (_, notification, href) => {
    expect(notificationHref(notification)).toBe(href);
  });
});

describe('행 값·PN-3 본문', () => {
  it('본문은 서버 body 그대로(HTML로 넣지 않는다), 비었으면 title — 모르는 타입도 깨지지 않는다', () => {
    const base = {
      notificationId: 9,
      type: 'UNKNOWN' as const,
      box: 'AUDIENCE' as const,
      title: '새 알림',
      body: '<b>본문</b>',
      target: { type: 'HOST' as const, targetId: '11', eventId: null },
      extra: {},
      isRead: false,
      createdAt: null,
    };
    expect(toNotificationView(base)).toEqual({
      id: 9,
      type: 'UNKNOWN',
      tab: 'audience',
      label: '새 알림',
      icon: 'default',
      text: '<b>본문</b>',
      createdAt: null,
      isRead: false,
      href: '/hosts/11',
    });
    // 이름은 서버 `title`(디자이너 답 2026-12-17, Figma 2018351486). 본문이 비면 이름만 — 같은 말을 두 번 적지 않는다
    expect(toNotificationView({ ...base, body: '  ' })).toMatchObject({
      label: '새 알림',
      text: '',
    });
    // 서버 이름이 비었을 때만 종류 이름
    expect(toNotificationView({ ...base, type: 'ORDER_APPROVED', title: ' ' }).label).toBe(
      '주문 승인',
    );
    // 모르는 타입도 서버가 준 창에 보인다
    expect(toNotificationView({ ...base, box: 'HOST' }).tab).toBe('host');
  });

  it.each([
    ['단건', 7, { notificationIds: [7] }],
    ['관객 창 전체', { box: 'AUDIENCE' } as const, { readAll: true, box: 'AUDIENCE' }],
    ['호스트 창 전체', { box: 'HOST' } as const, { readAll: true, box: 'HOST' }],
  ])('%s 읽음 본문', (_, target, body) => {
    expect(readRequestOf(target)).toEqual(body);
  });

  it('읽음 대상에 그 알림이 드는지 — 한 건은 id, 창 전체는 box', () => {
    const row = { notificationId: 7, box: 'HOST' as const };
    expect(readTargetIncludes(7, row)).toBe(true);
    expect(readTargetIncludes(8, row)).toBe(false);
    expect(readTargetIncludes({ box: 'HOST' }, row)).toBe(true);
    expect(readTargetIncludes({ box: 'AUDIENCE' }, row)).toBe(false);
  });
});

describe('안 읽은 수 — PN-3 응답은 창 구분 없는 전체 수(#578)', () => {
  const before = { count: 5, audience: 4, host: 1, hasNewAudience: true, hasNewHost: true };
  it.each([
    ['관객 창 전체 → 남은 수는 모두 호스트', { box: 'AUDIENCE' }, null, 1, [1, 0, 1]],
    ['호스트 창 전체 → 남은 수는 모두 관객', { box: 'HOST' }, null, 4, [4, 4, 0]],
    ['관객 알림 한 건', 7, 'AUDIENCE', 4, [4, 3, 1]],
    ['호스트 알림 한 건', 7, 'HOST', 4, [4, 4, 0]],
    ['다른 기기에서 다 읽음 — 음수가 되지 않는다', 7, 'HOST', 0, [0, 0, 0]],
  ] as const)('%s', (_, target, box, total, [count, audience, host]) => {
    expect(countsAfterRead(target, box, total, before)).toMatchObject({ count, audience, host });
  });

  it('앞선 GN-2나 창을 모르면 null(다시 읽는다)', () => {
    expect(countsAfterRead({ box: 'HOST' }, null, 3, undefined)).toBeNull();
    expect(countsAfterRead(7, 'HOST', 3, undefined)).toBeNull();
    expect(countsAfterRead(7, null, 3, before)).toBeNull();
    expect(countsAfterRead(7, 'UNKNOWN', 3, before)).toBeNull();
  });

  it('붉은 점 — 안 읽은 것이 없어진 창만 꺼지고, 남았거나 다른 창이면 그대로', () => {
    expect(countsAfterRead({ box: 'AUDIENCE' }, null, 1, before)).toMatchObject({
      hasNewAudience: false,
      hasNewHost: true,
    });
    expect(countsAfterRead(7, 'HOST', 4, before)).toMatchObject({
      hasNewAudience: true,
      hasNewHost: false,
    });
    expect(countsAfterRead(7, 'AUDIENCE', 4, before)).toMatchObject({ hasNewAudience: true });
    // 이미 본 창의 점을 다시 켜지 않는다
    expect(countsAfterRead(7, 'AUDIENCE', 4, { ...before, hasNewAudience: false })).toMatchObject({
      hasNewAudience: false,
    });
  });

  it('낙관 표시는 그 창만 0 · 점 없음', () => {
    expect(countsWithoutBox(before, 'AUDIENCE')).toEqual({
      count: 1,
      audience: 0,
      host: 1,
      hasNewAudience: false,
      hasNewHost: true,
    });
    expect(countsWithoutBox(before, 'HOST')).toEqual({
      count: 4,
      audience: 4,
      host: 0,
      hasNewAudience: true,
      hasNewHost: false,
    });
  });
});
