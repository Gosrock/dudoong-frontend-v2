import type { QueryClient } from '@tanstack/react-query';

import { eventChecklistQuery, eventManageQuery } from '@/api/event/queries';
import { eventTicketItemsQuery, ticketItemsManageQuery } from '@/api/ticket-item/queries';
import type { TicketItemManage } from '@/api/ticket-item/schema';

import { invalidateExact, putFresh } from './event-cache';

/**
 * 티켓·옵션 변경 뒤 캐시 반영(plan P12, patterns §11 "변경 응답으로 캐시를 바로 채운다"). 무효화는 모두 정확한 키(`exact`).
 * - 티켓 응답(T-2·T-3·T-5·T-6·O-6·O-7·O-8)은 T-1 목록에 넣고, T-4 응답(남은 목록)은 통째로 넣는다
 * - 관객 GP-5(`['events', id, 'ticket-items']`)는 티켓·옵션이 바뀌면 무효화한다 — 판매 중단 → 재개가 공연 상세에 바로 반영
 * - 체크리스트 ③(유효 티켓)은 만들기·삭제 뒤 GE-7·GE-3(`checklist`)을 무효화한다
 * - **다시 읽기를 기다리지 않는다**(patterns §6 — 확인 창 · 저장 버튼은 변경이 끝나면 풀린다)
 * - 옵션은 티켓에 속한다(T-1 `options`). 옵션 수정(O-7)만 T-1을 다시 읽는다
 */

const ticketsKey = (eventId: string) => ticketItemsManageQuery(eventId).queryKey;

/** 관객 GP-5 */
export const invalidatePublicTickets = (qc: QueryClient, eventId: string) =>
  invalidateExact(qc, eventTicketItemsQuery(eventId).queryKey);

/** 체크리스트 ③ — GE-7과 GE-3(`checklist`) */
const invalidateChecklist = (qc: QueryClient, eventId: string) =>
  Promise.all([
    invalidateExact(qc, eventChecklistQuery(eventId).queryKey),
    invalidateExact(qc, eventManageQuery(eventId).queryKey),
  ]);

export const invalidateTickets = (qc: QueryClient, eventId: string) =>
  invalidateExact(qc, ticketsKey(eventId));

/** 티켓 하나를 목록에 넣는다(있으면 바꾸고 없으면 끝에 — 생성 순) */
function putTicket(qc: QueryClient, eventId: string, ticket: TicketItemManage) {
  putFresh<TicketItemManage[]>(qc, ticketsKey(eventId), (list) => {
    if (!list) return list;
    return list.some((t) => t.ticketItemId === ticket.ticketItemId)
      ? list.map((t) => (t.ticketItemId === ticket.ticketItemId ? ticket : t))
      : [...list, ticket];
  });
}

/** T-2 뒤 — 목록 끝에 넣고 체크리스트 ③·GP-5 */
export function applyCreatedTicket(qc: QueryClient, eventId: string, t: TicketItemManage) {
  putTicket(qc, eventId, t);
  void invalidateChecklist(qc, eventId);
  void invalidatePublicTickets(qc, eventId);
}

/** T-3·T-5·T-6 뒤 — 목록의 그 티켓을 바꾸고 GP-5 */
export function applyUpdatedTicket(qc: QueryClient, eventId: string, t: TicketItemManage) {
  putTicket(qc, eventId, t);
  void invalidatePublicTickets(qc, eventId);
}

/** T-4 뒤 — 남은 목록을 넣고 체크리스트 ③·GP-5 */
export function applyDeletedTicket(
  qc: QueryClient,
  eventId: string,
  remaining: TicketItemManage[],
) {
  putFresh(qc, ticketsKey(eventId), remaining);
  void invalidateChecklist(qc, eventId);
  void invalidatePublicTickets(qc, eventId);
}

/** O-6·O-8 뒤 — 이 티켓만 바뀐다: 목록의 그 티켓을 바꾸고 GP-5 */
export const applyTicketOptions = applyUpdatedTicket;

/**
 * O-7 뒤 — 여러 티켓이 같이 쓰던 옵션이면 서버가 나눠 `optionId`가 바뀌거나 다른 티켓의 옵션도 바뀐다(백엔드 #1059, #579).
 * 응답을 바로 넣고 T-1을 다시 읽는다 + GP-5
 */
export function applyUpdatedOption(qc: QueryClient, eventId: string, t: TicketItemManage) {
  putTicket(qc, eventId, t);
  void invalidateTickets(qc, eventId);
  void invalidatePublicTickets(qc, eventId);
}
