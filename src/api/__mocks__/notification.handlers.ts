import { http, type HttpHandler } from 'msw';

import {
  NOTIFICATION_BOXES,
  NOTIFICATION_SORTS,
  type NotificationBox,
} from '../notification/schema';
import {
  listNotifications,
  readNotifications,
  seeNotifications,
  unreadNotificationCounts,
} from './fixtures/notification';
import { errors, ok, paginate, readPageParams, requireAuth } from './respond';

/**
 * 알림센터 — GN-1 목록(Slice, 기본 20 · 상한 100, `box` · `sort`), GN-2 안 읽은 수(전체 · 창별), PN-3 읽음(멱등, `readAll` + `box`),
 * PN-4 봤음(창별 마지막으로 본 id — 응답은 GN-2와 같다). 모두 로그인.
 * 상태는 `fixtures/notification.ts` 저장소(승인 알림을 읽으면 티켓탭 T-3에서 빠진다).
 */

const READ_IDS_MAX = 100;
const isBox = (v: unknown): v is NotificationBox => NOTIFICATION_BOXES.some((b) => b === v);

const list = http.get('*/api/v2/me/notifications', ({ request, cookies }) => {
  const denied = requireAuth(request, cookies);
  if (denied) return denied;
  const url = new URL(request.url);
  const params = readPageParams(url, 20, 100);
  const box = url.searchParams.get('box');
  const sort = url.searchParams.get('sort') ?? 'LATEST';
  if (!params || (box !== null && !isBox(box)) || !NOTIFICATION_SORTS.some((s) => s === sort)) {
    return errors.badRequest(request);
  }
  const rows = listNotifications().filter((n) => box === null || n.box === box);
  if (sort === 'OLDEST') rows.reverse();
  return ok(paginate(rows, params.page, params.size, true));
});

const count = http.get('*/api/v2/me/notifications/unread-count', ({ request, cookies }) => {
  return requireAuth(request, cookies) ?? ok(unreadNotificationCounts());
});

const read = http.post('*/api/v2/me/notifications/read', async ({ request, cookies }) => {
  const denied = requireAuth(request, cookies);
  if (denied) return denied;
  const body = (await request.json().catch(() => null)) as {
    notificationIds?: unknown;
    readAll?: unknown;
    box?: unknown;
  } | null;
  if (body === null || typeof body !== 'object') return errors.badRequest(request);
  const box = body.box ?? null;
  if (box !== null && !isBox(box)) return errors.badRequest(request);
  if (body.readAll === true) return ok(readNotifications('all', box));
  const ids = body.notificationIds ?? [];
  if (!Array.isArray(ids) || ids.length > READ_IDS_MAX || !ids.every(Number.isInteger)) {
    return errors.badRequest(request);
  }
  return ok(readNotifications(ids as number[]));
});

const seen = http.post('*/api/v2/me/notifications/seen', async ({ request, cookies }) => {
  const denied = requireAuth(request, cookies);
  if (denied) return denied;
  const body = (await request.json().catch(() => null)) as {
    box?: unknown;
    lastNotificationId?: unknown;
  } | null;
  const id = body?.lastNotificationId;
  if (!isBox(body?.box) || !Number.isInteger(id) || (id as number) < 1) {
    return errors.badRequest(request);
  }
  seeNotifications(body.box, id as number);
  return ok(unreadNotificationCounts());
});

const NO_UNREAD = { count: 0, audience: 0, host: 0, hasNewAudience: false, hasNewHost: false };

/**
 * 이름 붙인 세트(plan §0).
 * - `default` — 기본 목록에 들어 있는 GN-1 · GN-2 · PN-3 · PN-4(순서: 고정 경로 `unread-count`는 GN-1과 경로가 달라 겹치지 않는다)
 * - `empty` — 알림이 하나도 없음(벨 0)
 * - `listServerError` — GN-1 5xx
 * - `countServerError` — GN-2 5xx
 * - `readServerError` — PN-3 5xx(행 읽음 표시를 되돌린다)
 * - `seenServerError` — PN-4 5xx(붉은 점이 그대로 남는다)
 */
export const notificationHandlers = {
  default: [list, count, read, seen],
  empty: [
    http.get('*/api/v2/me/notifications', ({ request }) => {
      const params = readPageParams(new URL(request.url), 20, 100) ?? { page: 0, size: 20 };
      return ok(paginate([], params.page, params.size, true));
    }),
    http.get('*/api/v2/me/notifications/unread-count', () => ok(NO_UNREAD)),
    http.post('*/api/v2/me/notifications/seen', () => ok(NO_UNREAD)),
    http.post('*/api/v2/me/notifications/read', () => ok({ updatedCount: 0, unreadCount: 0 })),
  ] satisfies HttpHandler[],
  listServerError: [
    http.get('*/api/v2/me/notifications', ({ request }) => errors.serverError(request)),
  ] satisfies HttpHandler[],
  countServerError: [
    http.get('*/api/v2/me/notifications/unread-count', ({ request }) =>
      errors.serverError(request),
    ),
  ] satisfies HttpHandler[],
  readServerError: [
    http.post('*/api/v2/me/notifications/read', ({ request }) => errors.serverError(request)),
  ] satisfies HttpHandler[],
  seenServerError: [
    http.post('*/api/v2/me/notifications/seen', ({ request }) => errors.serverError(request)),
  ] satisfies HttpHandler[],
};
