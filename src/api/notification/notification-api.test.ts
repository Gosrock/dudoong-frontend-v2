import { QueryClient } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { resetTicketStore } from '@/api/__mocks__/fixtures/my-ticket';
import { NOTIFICATION_ID, resetNotificationStore } from '@/api/__mocks__/fixtures/notification';
import { installLoggedInFetch } from '@/test/login-fetch';

import { flattenPages } from '../shared/page';
import { readNotificationsMutation, seenNotificationsMutation } from './mutations';
import { notificationsQuery, unreadNotificationCountQuery } from './queries';
import {
  NOTIFICATION_TARGET_TYPES,
  NOTIFICATION_TYPES,
  NotificationSchema,
  NotificationTargetTypeSchema,
  NotificationTypeSchema,
  UnreadCountSchema,
} from './schema';

/**
 * 스키마 — 백엔드 `V2NotificationDtos.kt`·`NotificationType.kt`·`NotificationTargetType.kt`(dev 432cce4) 기준(plan §0 테스트 2).
 * 알림은 로그인 API라 `pnpm check:contract`(공개 GET) 대상이 아니다.
 */
let restore: () => void;
beforeEach(() => {
  resetTicketStore();
  resetNotificationStore();
  restore = installLoggedInFetch();
});
afterEach(() => restore());

const client = () => new QueryClient({ defaultOptions: { queries: { retry: false } } });

describe('알림 타입·대상 enum', () => {
  it('백엔드 알림 19종을 모두 안다(#810 리마인더 2종 · #578 관심 호스트 새 공연 · #789 환불 예정 포함)', () => {
    expect(NOTIFICATION_TYPES).toHaveLength(19);
    expect(NOTIFICATION_TYPES).toEqual(
      expect.arrayContaining([
        'EVENT_REMINDER_D1',
        'EVENT_STARTING_SOON',
        'FOLLOWED_HOST_EVENT_OPENED',
        'ORDER_REFUND_RESTORED',
      ]),
    );
  });

  it('대상은 HOST · ORDER · GIFT · EVENT 4종', () => {
    expect(NOTIFICATION_TARGET_TYPES).toEqual(['HOST', 'ORDER', 'GIFT', 'EVENT']);
  });

  it.each([
    ['아는 타입은 그대로', NotificationTypeSchema, 'GIFT_RECEIVED', 'GIFT_RECEIVED'],
    ['모르는 타입은 UNKNOWN', NotificationTypeSchema, 'SOMETHING_NEW', 'UNKNOWN'],
    ['아는 대상은 그대로', NotificationTargetTypeSchema, 'EVENT', 'EVENT'],
    ['모르는 대상은 UNKNOWN', NotificationTargetTypeSchema, 'SEAT', 'UNKNOWN'],
  ])('%s', (_, schema, raw, expected) => {
    expect(schema.parse(raw)).toBe(expected);
  });

  it('extra 값이 null이어도(서버가 null 사유를 그대로 직렬화) 읽는다', () => {
    const parsed = NotificationSchema.parse({
      notificationId: 1,
      type: 'ORDER_CANCELED_BY_HOST',
      box: 'AUDIENCE',
      title: '티켓 주문이 취소되었습니다',
      body: '…',
      target: { type: 'ORDER', targetId: 'uuid', eventId: 3 },
      extra: { eventName: '공연', orderNo: 'R1', cancelReason: null },
      isRead: false,
      createdAt: '2026.10.25 21:00',
    });
    expect(parsed.extra.cancelReason).toBeNull();
  });
});

describe('mock 응답이 조회 정의의 스키마를 통과한다', () => {
  it('GN-1은 Slice라 건수가 null이고 hasNext로 끝까지 읽는다(29건 = 20 + 9)', async () => {
    const qc = client();
    const options = notificationsQuery();
    await qc.fetchInfiniteQuery(options);
    const first = qc.getQueryData(options.queryKey)!;
    expect(first.pages[0]).toMatchObject({ totalElements: null, totalPages: null, hasNext: true });
    await qc.fetchInfiniteQuery({ ...options, pages: 2 });
    const all = flattenPages(qc.getQueryData(options.queryKey), (n) => n.notificationId);
    expect(all).toHaveLength(29);
    expect(all.find((n) => n.notificationId === NOTIFICATION_ID.unknownType)?.type).toBe('UNKNOWN');
    expect(all.find((n) => n.notificationId === NOTIFICATION_ID.unknownTarget)?.target.type).toBe(
      'UNKNOWN',
    );
  });

  it('GN-2 안 읽은 수와 PN-3 응답 {updatedCount, unreadCount}', async () => {
    const qc = client();
    const before = await qc.fetchQuery(unreadNotificationCountQuery());
    expect(before).toEqual({
      count: 5,
      audience: 4,
      host: 1,
      hasNewAudience: true,
      hasNewHost: true,
    });
    const result = await readNotificationsMutation().mutationFn!(
      { notificationIds: [NOTIFICATION_ID.approved] },
      {} as never,
    );
    expect(result).toEqual({ updatedCount: 1, unreadCount: 4 });
    const again = await readNotificationsMutation().mutationFn!(
      { notificationIds: [NOTIFICATION_ID.approved] },
      {} as never,
    );
    expect(again).toEqual({ updatedCount: 0, unreadCount: 4 });
  });
  it('GN-1 box · sort, PN-3 readAll + box(#578) — 그 창만 읽고 응답 수는 전체', async () => {
    const qc = client();
    const ids = async (params: Parameters<typeof notificationsQuery>[0]) => {
      const { pages } = await qc.fetchInfiniteQuery(notificationsQuery(params));
      return pages[0]!.content.map((n) => ({ id: n.notificationId, box: n.box }));
    };
    const host = await ids({ box: 'HOST' });
    expect(host).toHaveLength(5);
    expect(host.every((n) => n.box === 'HOST')).toBe(true);
    expect(await ids({ box: 'HOST', sort: 'OLDEST' })).toEqual([...host].reverse());
    const read = await readNotificationsMutation().mutationFn!(
      { readAll: true, box: 'HOST' },
      {} as never,
    );
    expect(read).toEqual({ updatedCount: 1, unreadCount: 4 });
    expect(await qc.fetchQuery(unreadNotificationCountQuery())).toEqual({
      count: 4,
      audience: 4,
      host: 0,
      hasNewAudience: true,
      hasNewHost: false,
    });
  });

  it('GN-2에 hasNew*가 없는 응답(#1110 전 서버)도 읽는다 — 수는 그대로, 점은 없음', () => {
    expect(UnreadCountSchema.parse({ count: 3, audience: 2, host: 1 })).toEqual({
      count: 3,
      audience: 2,
      host: 1,
      hasNewAudience: false,
      hasNewHost: false,
    });
  });

  it('PN-4 봤음 — 그 창의 점만 끄고 읽음은 그대로. 더 작은 id는 무시, 최신보다 큰 id는 최신으로, 0은 400', async () => {
    const see = (box: 'AUDIENCE' | 'HOST', lastNotificationId: number) =>
      seenNotificationsMutation().mutationFn!({ box, lastNotificationId }, {} as never);
    const counts = { count: 5, audience: 4, host: 1 };
    // 최신(125)보다 앞까지만 봤다 — 아직 새 알림이 있다
    expect(await see('AUDIENCE', NOTIFICATION_ID.startingSoon)).toEqual({
      ...counts,
      hasNewAudience: true,
      hasNewHost: true,
    });
    const seen = { ...counts, hasNewAudience: false, hasNewHost: true };
    expect(await see('AUDIENCE', 9999)).toEqual(seen);
    expect(await see('AUDIENCE', 1)).toEqual(seen);
    expect(await client().fetchQuery(unreadNotificationCountQuery())).toEqual(seen);
    await expect(see('HOST', 0)).rejects.toMatchObject({ status: 400 });
  });
});
