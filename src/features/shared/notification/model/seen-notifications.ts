import type { Notification, NotificationBox } from '@/api/notification/schema';

/**
 * 알림함에서 **본** 알림 기록 — 붉은 점(새 알림)은 "안 읽음 + 아직 알림함에서 본 적 없음"이다(Design Sync #718, 2026-12-27).
 * 서버에는 "봤음" 값이 없어(GN-1 `isRead` · GN-2 안 읽은 수뿐) 이 브라우저의 `localStorage`에 **회원별 · 창별로 본 알림 중 가장 큰
 * `notificationId`**만 남긴다(🤖). 서버 목록이 id 순이라 그보다 작은 알림은 모두 본 것으로 친다. 알림 내용은 저장하지 않는다.
 *
 * - 기록이 없으면 안 읽은 알림은 모두 새 알림이다. 다른 기기 · 다른 브라우저에서는 점이 다시 보일 수 있다(backend-questions B107)
 * - 저장소를 쓸 수 없으면(비공개 모드 · 막힌 저장소) 이 탭 메모리에만 남는다. 다른 탭은 `storage` 이벤트로 따라온다
 */

export const SEEN_NOTIFICATIONS_KEY = 'dd:seenNotifications';

/** 남길 회원 수 — 한 브라우저에서 계정을 여럿 써도 끝없이 쌓이지 않게 오래 안 쓴 회원부터 버린다 */
export const SEEN_USERS_MAX = 5;

/** 창별로 본 알림 중 가장 큰 id. 없으면 본 적 없음 */
export type SeenIds = Partial<Record<NotificationBox, number>>;
type SeenByUser = readonly (readonly [userId: number, seen: SeenIds])[];

const NONE: SeenIds = {};
const EMPTY: SeenByUser = [];

const listeners = new Set<() => void>();
/** 저장소를 쓸 수 없을 때(없음 · 쓰기 실패)의 기록. 한 번 실패하면 이 탭은 메모리만 본다 */
let memoryOnly = false;
let memory: SeenByUser = EMPTY;
let cachedRaw: string | null = null;
let cached: SeenByUser = EMPTY;

function storage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

function readRaw(): string | null {
  try {
    return storage()?.getItem(SEEN_NOTIFICATIONS_KEY) ?? null;
  } catch {
    return null;
  }
}

function parse(raw: string | null): SeenByUser {
  if (raw === null) return EMPTY;
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return EMPTY;
    return value.flatMap((row: unknown): SeenByUser => {
      if (!Array.isArray(row) || !Number.isSafeInteger(row[0])) return [];
      const ids = (row[1] ?? {}) as Record<string, unknown>;
      const seen: SeenIds = {};
      if (Number.isSafeInteger(ids.AUDIENCE)) seen.AUDIENCE = ids.AUDIENCE as number;
      if (Number.isSafeInteger(ids.HOST)) seen.HOST = ids.HOST as number;
      return [[row[0] as number, seen]];
    });
  } catch {
    return EMPTY;
  }
}

function readAll(): SeenByUser {
  if (memoryOnly || storage() === null) return memory;
  const raw = readRaw();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cached = parse(raw);
  }
  return cached;
}

/** 그 회원이 본 기록. 저장 값이 그대로면 같은 객체다(`useSyncExternalStore` 스냅샷) */
export function readSeenIds(userId: number | undefined): SeenIds {
  if (userId === undefined) return NONE;
  return readAll().find(([id]) => id === userId)?.[1] ?? NONE;
}

/** 서버 · 하이드레이션 스냅샷 — 저장소를 읽지 않는다 */
export const serverSeenIds = () => NONE;

/** 그 창에서 `notificationId`까지 봤다고 남긴다. 이미 더 뒤까지 봤으면 그대로 */
export function markSeen(userId: number, box: NotificationBox, notificationId: number) {
  const seen = readSeenIds(userId);
  if ((seen[box] ?? 0) >= notificationId) return;
  const others = readAll().filter(([id]) => id !== userId);
  const next: SeenByUser = [...others, [userId, { ...seen, [box]: notificationId }] as const].slice(
    -SEEN_USERS_MAX,
  );
  memory = next;
  try {
    const s = storage();
    if (s) s.setItem(SEEN_NOTIFICATIONS_KEY, JSON.stringify(next));
    else memoryOnly = true;
  } catch {
    // 저장소가 막혀 있으면 이 탭 메모리에만 남는다
    memoryOnly = true;
  }
  listeners.forEach((l) => l());
}

export function subscribeSeenIds(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === SEEN_NOTIFICATIONS_KEY) listener();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

/** 새 알림(붉은 점) — 안 읽었고, `seenId`(그 창에서 본 가장 큰 id)보다 뒤에 왔다 */
export const isNewNotification = (
  n: Pick<Notification, 'notificationId' | 'isRead'>,
  seenId: number | undefined,
) => !n.isRead && n.notificationId > (seenId ?? 0);

/** 테스트용 — 메모리 기록을 비운다(저장소는 테스트가 따로 지운다) */
export function resetSeenNotificationsMemory() {
  memoryOnly = false;
  memory = EMPTY;
  cachedRaw = null;
  cached = EMPTY;
}
