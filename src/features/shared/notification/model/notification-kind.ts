import type {
  Notification,
  NotificationBox,
  NotificationTarget,
  NotificationType,
  ReadNotificationsRequest,
  UnreadCount,
} from '@/api/notification/schema';
import { eventHref, hostHref, orderHref } from '@/features/shared/routes';

/**
 * 알림 타입 → 창(관객 / 호스트)·이름·아이콘·이동 경로(plan P9b, patterns §21). 문구(`body`)는 서버 값 그대로 — 여기서 만들지 않는다.
 *
 * GUI 알림함(2026-11-22 Ready — 관객 `1047:4070` · 호스트 `2025:1471`, #375 · #376)은 한 줄 머리에 **알림 이름**(굵게)을 두고
 * 아래에 본문을 둔다. 이름도 서버 `title` 그대로다 — "알림종류, 이름, 내용 등은 서버 내용따르기"(디자이너 답 2026-12-17, Figma 코멘트
 * 2018351486 · Q264). Figma 프레임의 이름(주문 승인 · 공연 알림 등)은 예시로 본다 🤖. 아래 `label`은 서버 `title`이 비었을 때만 쓴다.
 *
 * 창은 서버 `box`가 정한다(Api 2.5.28 — 이슈 #578, B75 답). 프론트는 `type`으로 창을 나누지 않는다.
 * 아이콘은 GUI대로 두 창 모두 filled.
 */

/** 알림함의 창(GUI 탭 "관객" · "호스트") */
export type NotificationTab = 'audience' | 'host';

export const NOTIFICATION_TABS: readonly { key: NotificationTab; label: string }[] = [
  { key: 'audience', label: '관객' },
  { key: 'host', label: '호스트' },
];

/** 아이콘 자리(V가 `ic_*`에 잇는다). 두 창 모두 filled */
export type NotificationIcon =
  'gift' | 'ticket' | 'clock' | 'favorite' | 'order-detail' | 'people' | 'default';

/**
 * 받는 사람. `host`는 호스트 활성 마스터·매니저가 받는 주문 알림 — 이동은 호스팅 센터 예매자 관리(Q1 기본안).
 * 백엔드 `NotificationType.kt`의 "수신자" 주석 기준. 멤버 추가(`HOST_MEMBER_ADDED`)는 추가된 사용자 본인이 받고 호스트 홈으로 간다
 * (받는 사람은 `user`지만 창은 호스트 — GUI `2025:1471`)
 */
export type NotificationAudience = 'user' | 'host';

const KINDS: Record<
  NotificationType,
  { label: string; icon: NotificationIcon; audience: NotificationAudience }
> = {
  HOST_MEMBER_ADDED: { label: '호스트 멤버 추가', icon: 'people', audience: 'user' },
  ORDER_PENDING_APPROVE: {
    label: '신규 주문 알림',
    icon: 'order-detail',
    audience: 'host',
  },
  ORDER_APPROVED: { label: '주문 승인', icon: 'ticket', audience: 'user' },
  ORDER_REFUSED: { label: '주문 거절', icon: 'ticket', audience: 'user' },
  ORDER_REFUND_REQUESTED: {
    label: '주문 취소 요청',
    icon: 'order-detail',
    audience: 'host',
  },
  ORDER_CANCELED_BY_USER: {
    label: '주문 취소 알림',
    icon: 'order-detail',
    audience: 'host',
  },
  ORDER_CANCELED_BY_HOST: { label: '주문 취소', icon: 'ticket', audience: 'user' },
  ORDER_REFUND_COMPLETED: { label: '환불 완료', icon: 'ticket', audience: 'user' },
  ORDER_REFUND_RESTORED: { label: '환불 예정', icon: 'ticket', audience: 'user' },
  REFUND_ACCOUNT_CHANGED: {
    label: '환불 계좌 변경',
    icon: 'order-detail',
    audience: 'host',
  },
  GIFT_SENT: { label: '선물 발송 알림', icon: 'gift', audience: 'user' },
  GIFT_ACCEPTED: { label: '선물 수령 알림', icon: 'gift', audience: 'user' },
  GIFT_RECEIVED: { label: '선물 도착 알림', icon: 'gift', audience: 'user' },
  GIFT_REJECTED: { label: '선물 반송 알림', icon: 'gift', audience: 'user' },
  GIFT_RETURNED: { label: '선물 반환 알림', icon: 'gift', audience: 'user' },
  GIFT_TICKET_CANCELED: {
    label: '선물 취소 알림',
    icon: 'gift',
    audience: 'user',
  },
  EVENT_REMINDER_D1: { label: '공연 알림', icon: 'clock', audience: 'user' },
  EVENT_STARTING_SOON: { label: '공연 알림', icon: 'clock', audience: 'user' },
  // GUI `1047:4070` "관심 호스트" ♡ filled(이슈 #578)
  FOLLOWED_HOST_EVENT_OPENED: { label: '관심 호스트', icon: 'favorite', audience: 'user' },
  UNKNOWN: { label: '알림', icon: 'default', audience: 'user' },
};

/** 서버 `title`이 비었을 때의 이름 */
export const notificationLabel = (type: NotificationType): string => KINDS[type].label;

export const notificationIcon = (type: NotificationType): NotificationIcon => KINDS[type].icon;

/** 창 → GN-1 · PN-3 `box` */
export const boxOfTab = (tab: NotificationTab): NotificationBox =>
  tab === 'host' ? 'HOST' : 'AUDIENCE';

/** 서버 `box` → 창. 모르는 값은 관객 창 */
export const notificationTab = (box: Notification['box']): NotificationTab =>
  box === 'HOST' ? 'host' : 'audience';

export const notificationAudience = (type: NotificationType): NotificationAudience =>
  KINDS[type].audience;

/**
 * 티켓탭 공지 바(G11/T-3)를 푸는 알림인지 — 읽으면 T-3을 다시 읽는다(api-contract §6 F10).
 * 승인 알림(`ORDER_APPROVED`)은 승인 띠(`orderUuids`), 거절 알림(`ORDER_REFUSED`)은 거절 띠(`refusedOrderUuids`)를 푼다(#208).
 */
export const affectsTicketNotice = (type: NotificationType) =>
  type === 'ORDER_APPROVED' || type === 'ORDER_REFUSED';

/**
 * 알림을 누르면 갈 곳(Q1 기본안 + #810). 갈 곳을 정할 수 없으면 null(읽음 처리만 한다).
 *
 * | target.type | 이동 |
 * |---|---|
 * | `HOST` | 호스트 홈 `/hosts/{hostId}` |
 * | `ORDER` | 관객이 받은 알림 → 주문상세 `/orders/{orderUuid}`, 호스트가 받은 알림 → 예매자 관리 주문 상세 `/hosting/events/{eventId}/guests?order={orderUuid}` |
 * | `GIFT` | 티켓탭 `/tickets` |
 * | `EVENT` | 공연 상세 `/events/{eventId}` |
 *
 * 모르는 타입의 `ORDER`는 받는 사람을 알 수 없어 null — 호스트가 받은 알림을 관객 주문상세로 보내면 404다.
 * 모르는 `target.type`도 null.
 */
export function notificationHref(n: Pick<Notification, 'type' | 'target'>): string | null {
  const t: NotificationTarget = n.target;
  const id = encodeURIComponent(t.targetId);
  switch (t.type) {
    case 'HOST':
      return t.targetId ? hostHref(t.targetId) : null;
    case 'ORDER': {
      if (!t.targetId || n.type === 'UNKNOWN') return null;
      if (notificationAudience(n.type) === 'host') {
        return t.eventId === null ? null : `/hosting/events/${t.eventId}/guests?order=${id}`;
      }
      return orderHref(t.targetId);
    }
    case 'GIFT':
      return '/tickets';
    case 'EVENT': {
      const eventId = t.eventId ?? (/^\d+$/.test(t.targetId) ? Number(t.targetId) : null);
      return eventId === null ? null : eventHref(eventId);
    }
    case 'UNKNOWN':
      return null;
  }
}

/** 알림함 한 줄에 필요한 값(UI 무관). 본문은 서버 값 그대로 */
export type NotificationView = {
  id: number;
  type: NotificationType;
  tab: NotificationTab;
  /** 알림 이름(GUI 행 머리 굵은 글자) — 서버 `title` */
  label: string;
  icon: NotificationIcon;
  /** 서버 `body`. 비었으면 빈 글자(이름만 보인다) */
  text: string;
  /** `yyyy.MM.dd HH:mm`(상대 시간 표시는 V) */
  createdAt: string | null;
  isRead: boolean;
  href: string | null;
};

export function toNotificationView(n: Notification): NotificationView {
  return {
    id: n.notificationId,
    type: n.type,
    tab: notificationTab(n.box),
    label: n.title.trim() || notificationLabel(n.type),
    icon: notificationIcon(n.type),
    text: n.body.trim() ? n.body : '',
    createdAt: n.createdAt,
    isRead: n.isRead,
    href: notificationHref(n),
  };
}

const TAB_PARAM = 'tab';

/** 주소 쿼리 → 창. 모르는 값 · 없음은 관객 창 */
export function parseNotificationTab(search: URLSearchParams): NotificationTab {
  return search.get(TAB_PARAM) === 'host' ? 'host' : 'audience';
}

/** 창을 바꾼 주소 쿼리(`?…` 또는 ''). 관객 창(기본)은 주소에 쓰지 않는다. 다른 쿼리는 그대로 */
export function notificationTabSearch(tab: NotificationTab, currentSearch: string): string {
  const params = new URLSearchParams(currentSearch);
  if (tab === 'audience') params.delete(TAB_PARAM);
  else params.set(TAB_PARAM, tab);
  const next = params.toString();
  return next ? `?${next}` : '';
}

/** 읽음 대상 — 목록에서 누른 한 건, 또는 창 전체([모두 읽음]) */
export type ReadTarget = number | { box: NotificationBox };

/** PN-3 본문. 한 건은 `{notificationIds: [id]}`, 창 전체는 `{readAll: true, box}`(아직 안 불러온 알림까지) */
export function readRequestOf(target: ReadTarget): ReadNotificationsRequest {
  return typeof target === 'number'
    ? { notificationIds: [target] }
    : { readAll: true, box: target.box };
}

/** 이 대상이 그 알림을 읽음으로 바꾸는지 */
export function readTargetIncludes(
  target: ReadTarget,
  n: Pick<Notification, 'notificationId' | 'box'>,
): boolean {
  return typeof target === 'number' ? target === n.notificationId : target.box === n.box;
}

const COUNT_KEY = { AUDIENCE: 'audience', HOST: 'host' } as const;
/** GN-2에서 그 창의 새 알림 여부(붉은 점) */
export const HAS_NEW_KEY = { AUDIENCE: 'hasNewAudience', HOST: 'hasNewHost' } as const;

/** 그 창을 모두 읽은 뒤의 안 읽은 수(낙관 표시). 안 읽은 것이 없으니 새 알림도 없다 */
export function countsWithoutBox(counts: UnreadCount, box: NotificationBox): UnreadCount {
  const key = COUNT_KEY[box];
  return { ...counts, count: counts.count - counts[key], [key]: 0, [HAS_NEW_KEY[box]]: false };
}

/**
 * PN-3 응답 `unreadCount`(창 구분 없는 전체 수) → 창별 수. 한 요청은 한 창의 알림만 읽으므로 다른 창의 수는 그대로다 —
 * 창 전체를 읽었으면 남은 전체 수가 곧 다른 창의 수, 한 건이면 전체 수에서 다른 창의 수를 뺀다.
 * 새 알림 여부는 응답에 없다 — 그 창에 안 읽은 것이 없으면 꺼지고, 남았으면 앞선 값 그대로(봤음은 PN-4가 바꾼다).
 * 창을 알 수 없거나 앞선 GN-2가 없으면 null(GN-2를 다시 읽는다)
 */
export function countsAfterRead(
  target: ReadTarget,
  readBox: Notification['box'] | null,
  total: number,
  before: UnreadCount | undefined,
): UnreadCount | null {
  if (!before) return null;
  const withNew = (audience: number, host: number): UnreadCount => ({
    count: total,
    audience,
    host,
    hasNewAudience: before.hasNewAudience && audience > 0,
    hasNewHost: before.hasNewHost && host > 0,
  });
  if (typeof target !== 'number') {
    return target.box === 'HOST' ? withNew(total, 0) : withNew(0, total);
  }
  if (readBox === null || readBox === 'UNKNOWN') return null;
  const other = Math.min(total, readBox === 'HOST' ? before.audience : before.host);
  return readBox === 'HOST' ? withNew(other, total - other) : withNew(total - other, other);
}
