import { z } from 'zod';

import { openEnum } from '../shared/open-enum';
import { pageSchema } from '../shared/page';

/**
 * 알림센터(GN-1 · GN-2 · PN-3 · PN-4) 스키마. 기준: 백엔드 dev 432cce4
 * `v2/notification/dto/V2NotificationDtos.kt`, `domains/notification/domain/NotificationType.kt`·`NotificationTargetType.kt`.
 * 문구(`title`·`body`)는 서버가 완성해서 준다 — FE는 그대로 그리고 `type`으로 카테고리·아이콘·이동만 정한다(api-contract §10).
 */

/**
 * 알림 19종(api-contract §3). `FOLLOWED_HOST_EVENT_OPENED`(관심 호스트의 새 공연)는 Api 2.5.28(이슈 #578),
 * `ORDER_REFUND_RESTORED`(입금 미확인 거절을 운영자가 환불 대상으로 되돌림)는 2.5.40(이슈 #789)
 */
export const NOTIFICATION_TYPES = [
  'HOST_MEMBER_ADDED',
  'ORDER_PENDING_APPROVE',
  'ORDER_APPROVED',
  'ORDER_REFUSED',
  'ORDER_REFUND_REQUESTED',
  'ORDER_CANCELED_BY_USER',
  'ORDER_CANCELED_BY_HOST',
  'ORDER_REFUND_COMPLETED',
  'ORDER_REFUND_RESTORED',
  'REFUND_ACCOUNT_CHANGED',
  'GIFT_SENT',
  'GIFT_ACCEPTED',
  'GIFT_RECEIVED',
  'GIFT_REJECTED',
  'GIFT_RETURNED',
  'GIFT_TICKET_CANCELED',
  'EVENT_REMINDER_D1',
  'EVENT_STARTING_SOON',
  'FOLLOWED_HOST_EVENT_OPENED',
] as const;
export const NotificationTypeSchema = openEnum('NotificationType', NOTIFICATION_TYPES);
export type NotificationType = z.infer<typeof NotificationTypeSchema>;

/** 알림함 창(`NotificationBox`, Api 2.5.28 — 이슈 #578). 알림 종류마다 하나로 서버가 정한다 */
export const NOTIFICATION_BOXES = ['AUDIENCE', 'HOST'] as const;
export type NotificationBox = (typeof NOTIFICATION_BOXES)[number];
export const NotificationBoxSchema = openEnum('NotificationBox', NOTIFICATION_BOXES);

/** GN-1 `sort`(Api 2.5.28). 기본 LATEST */
export const NOTIFICATION_SORTS = ['LATEST', 'OLDEST'] as const;
export type NotificationSort = (typeof NOTIFICATION_SORTS)[number];

/** 알림 이동 대상(`NotificationTargetType`). EVENT는 #810(공연 리마인더) */
export const NOTIFICATION_TARGET_TYPES = ['HOST', 'ORDER', 'GIFT', 'EVENT'] as const;
export const NotificationTargetTypeSchema = openEnum(
  'NotificationTargetType',
  NOTIFICATION_TARGET_TYPES,
);
export type NotificationTargetType = z.infer<typeof NotificationTargetTypeSchema>;

/**
 * `V2NotificationTarget`. `targetId`는 문자열 — HOST = hostId, ORDER = orderUuid, GIFT = giftId, EVENT = eventId.
 * `eventId`는 ORDER · GIFT · EVENT에 함께 온다(HOST는 null).
 */
export const NotificationTargetSchema = z.object({
  type: NotificationTargetTypeSchema,
  targetId: z.string(),
  eventId: z.number().int().nullable(),
});
export type NotificationTarget = z.infer<typeof NotificationTargetSchema>;

/** GN-1 항목(`V2NotificationResponse`) */
export const NotificationSchema = z.object({
  /** PN-3 `notificationIds`에 넣는 값 */
  notificationId: z.number().int(),
  type: NotificationTypeSchema,
  /** 이 알림이 드는 창 */
  box: NotificationBoxSchema,
  title: z.string(),
  /** 서버 문자열. HTML로 넣지 않는다(patterns §21) */
  body: z.string(),
  target: NotificationTargetSchema,
  /**
   * 종류별 부가 정보(hostName, role, eventName, orderNo, startAt …). 깨진 값이면 서버가 빈 맵으로 준다.
   * 값이 null일 수 있다 — 서버가 `mapOf("cancelReason" to reason)`처럼 null을 그대로 직렬화한다(`V2NotificationDomainService`)
   */
  extra: z.record(z.string(), z.string().nullable()),
  isRead: z.boolean(),
  /** `yyyy.MM.dd HH:mm` */
  createdAt: z.string().nullable(),
});
export type Notification = z.infer<typeof NotificationSchema>;

/** GN-1. Slice라 `totalElements`·`totalPages`가 null — 다음 페이지는 `hasNext`로만 */
export const NotificationPageSchema = pageSchema(NotificationSchema);
export type NotificationPage = z.infer<typeof NotificationPageSchema>;

/**
 * GN-2 · PN-4 `V2UnreadCountResponse` — 안 읽은 수(`count = audience + host`)와 창별 새 알림 여부(붉은 점 — 벨 · 알림함 탭).
 * 새 알림 = 안 읽었고 그 창에서 마지막으로 본 알림(PN-4)보다 뒤에 왔다(Backend #1110).
 * `hasNew*`가 없는 응답(#1110 전 서버)은 점 없음으로 읽는다 — 점 때문에 안 읽은 수까지 잃지 않게
 */
export const UnreadCountSchema = z.object({
  count: z.number().int(),
  audience: z.number().int(),
  host: z.number().int(),
  hasNewAudience: z.boolean().default(false),
  hasNewHost: z.boolean().default(false),
});
export type UnreadCount = z.infer<typeof UnreadCountSchema>;

/**
 * PN-3 본문. 단건(목록에서 누름)은 `{notificationIds: [id]}`(상한 100), 전체는 `{readAll: true}`(ids는 무시된다) —
 * `box`를 같이 보내면 그 창만(Api 2.5.28)
 */
export type ReadNotificationsRequest =
  { notificationIds: number[] } | { readAll: true; box?: NotificationBox };

/** PN-3 응답(`V2ReadNotificationsResponse`). `unreadCount`로 벨을 바로 갱신한다(patterns §21) */
export const ReadNotificationsResultSchema = z.object({
  /** 이번 요청으로 읽음 처리된 건수(이미 읽은 것·남의 것 제외) */
  updatedCount: z.number().int(),
  /** 처리 후 안 읽음 수 — `box`로 읽어도 창 구분 없는 전체 수다 */
  unreadCount: z.number().int(),
});
export type ReadNotificationsResult = z.infer<typeof ReadNotificationsResultSchema>;

/** PN-4 본문 — 그 창에서 본 가장 최근 알림 id(1 이상). 이미 저장된 값 이하는 무시된다. 응답은 GN-2와 같다 */
export type SeenNotificationsRequest = { box: NotificationBox; lastNotificationId: number };
