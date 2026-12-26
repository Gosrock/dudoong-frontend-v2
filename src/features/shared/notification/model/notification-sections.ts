import { isKstDateTime, kstDayDiff } from '@/api/shared/date';

/**
 * 알림함 구역(GUI `1047:4070` · `2025:1471` — Design Sync #718 · #719): 오늘 · 지난 7일 · 이전.
 * KST 달력 날짜로 나눈다 — 오늘 자정부터 "오늘", 1~7일 전 날짜는 "지난 7일", 그 앞은 "이전"(7일째를 넣는 것은 🤖).
 */
export type NotificationSectionKey = 'today' | 'week' | 'older';

const LABEL: Record<NotificationSectionKey, string> = {
  today: '오늘',
  week: '지난 7일',
  older: '이전',
};

/** 알림 날짜 → 구역. 날짜가 없거나 형식이 틀리면 null(앞 알림의 구역을 따른다). `now`보다 뒤(시계 차이)는 오늘 */
export function notificationSectionOf(
  createdAt: string | null,
  now: Date,
): NotificationSectionKey | null {
  if (createdAt === null || !isKstDateTime(createdAt)) return null;
  const days = kstDayDiff(createdAt, now);
  if (days >= 0) return 'today';
  return days >= -7 ? 'week' : 'older';
}

export type NotificationSection<T> = { key: NotificationSectionKey; label: string; items: T[] };

/**
 * 서버 순서의 알림 → 구역. 구역도 나온 순서대로라 오래된순이면 이전 → 지난 7일 → 오늘이 된다. 빈 구역은 없고, 다음 페이지가 붙어도
 * (모은 목록 전체를 다시 나눈다) 같은 구역이 두 번 나오지 않는다. 날짜 없는 알림은 바로 앞 알림의 구역에, 맨 앞이면 처음 나오는 구역에 둔다
 */
export function groupNotifications<T extends { createdAt: string | null }>(
  items: readonly T[],
  now: Date,
): NotificationSection<T>[] {
  const keys = items.map((i) => notificationSectionOf(i.createdAt, now));
  const sections = new Map<NotificationSectionKey, T[]>();
  let current = keys.find((k) => k !== null) ?? 'older';
  items.forEach((item, i) => {
    current = keys[i] ?? current;
    const list = sections.get(current);
    if (list) list.push(item);
    else sections.set(current, [item]);
  });
  return [...sections].map(([key, list]) => ({ key, label: LABEL[key], items: list }));
}
