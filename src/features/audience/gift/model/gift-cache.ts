import type { QueryClient } from '@tanstack/react-query';

import { GIFTS_KEY } from '@/api/gift/queries';
import type { GiftLanding } from '@/api/gift/schema';
import { MY_TICKETS_KEY, myTicketsQuery } from '@/api/my-ticket/queries';
import type { MyTickets } from '@/api/my-ticket/schema';
import { NOTIFICATIONS_KEY } from '@/api/notification/queries';
import { readNow } from '@/api/uncertain';

/**
 * 선물 수락·반환·회수·거절 뒤 캐시 정리(tech-decisions §20). 소유권 이전은 낙관적으로 그리지 않는다 — 서버 성공 뒤에만 부른다.
 *
 * - 티켓 쿼리 전부(`['me', 'tickets', …]` — 목록·상세·공지 바·선물 완료 상세): uuid가 바뀐다
 * - 선물 랜딩 전부(`['gifts', …]` — 공개·viewer)
 * - 알림(`['me', 'notifications', …]`) — 선물 알림이 생긴다
 * - 다시 읽기는 기다리지 않는다(patterns §6)
 * - 옛 uuid의 T-2는 지운다(다시 읽으면 404라 무효화가 아니라 제거)
 * 키는 api의 상수만 쓴다(`GIFTS_KEY` · `MY_TICKETS_KEY` · `NOTIFICATIONS_KEY` — 코드 패턴 점검 A12)
 */

export function refreshAfterGiftChange(
  queryClient: QueryClient,
  { staleTicketUuid }: { staleTicketUuid?: string | null } = {},
) {
  if (staleTicketUuid) {
    queryClient.removeQueries({ queryKey: [...MY_TICKETS_KEY, staleTicketUuid], exact: true });
  }
  void queryClient.invalidateQueries({ queryKey: [...MY_TICKETS_KEY] });
  void queryClient.invalidateQueries({ queryKey: [...GIFTS_KEY] });
  void queryClient.invalidateQueries({ queryKey: [...NOTIFICATIONS_KEY] });
}

/**
 * 수락 응답을 잃었을 때 받은 선물의 id를 T-1에서 찾는다(랜딩은 받은 사람에게 선물 id를 주지 않는다). 같은 공연 · 같은 티켓 이름의 받은 티켓 중
 * 가장 나중 선물. 못 찾거나 못 읽으면 null — 티켓탭만 연다
 */
export async function findReceivedGiftId(
  queryClient: QueryClient,
  gift: Pick<GiftLanding, 'event' | 'ticket'>,
): Promise<number | null> {
  try {
    const { groups } = await readNow<MyTickets>(queryClient, myTicketsQuery());
    const ids = groups
      .filter((g) => g.event !== null && g.event.eventId === gift.event?.eventId)
      .flatMap((g) => g.tickets)
      .filter((t) => t.isReceived && t.ticketName === (gift.ticket?.ticketName ?? null))
      .flatMap((t) => (t.giftId === null ? [] : [t.giftId]));
    return ids.length > 0 ? Math.max(...ids) : null;
  } catch {
    return null;
  }
}
