import { mutationOptions } from '@tanstack/react-query';

import { api } from '../http';
import {
  type ReadNotificationsRequest,
  ReadNotificationsResultSchema,
  type SeenNotificationsRequest,
  UnreadCountSchema,
} from './schema';

/**
 * PN-3 읽음 처리(멱등 — 이미 읽은 것·남의 것·없는 id는 무시하고 200). `notificationIds`는 100개 이하.
 * 캐시 반영(행 읽음 표시·벨·티켓탭 공지 바)은 화면 훅(`useReadNotifications`)이 한다.
 */
export const readNotificationsMutation = () =>
  mutationOptions({
    mutationFn: (body: ReadNotificationsRequest) =>
      api.post('me/notifications/read', ReadNotificationsResultSchema, body),
  });

/**
 * PN-4 봤음 저장(Backend #1110) — 붉은 점만 끄고 읽음(`isRead`)은 바꾸지 않는다. 더 작은 id는 무시, 최신보다 큰 id는 최신으로 낮춘다.
 * 응답이 GN-2와 같아 벨 캐시를 바로 채운다(`useMarkSeen`).
 */
export const seenNotificationsMutation = () =>
  mutationOptions({
    mutationFn: (body: SeenNotificationsRequest) =>
      api.post('me/notifications/seen', UnreadCountSchema, body),
  });
