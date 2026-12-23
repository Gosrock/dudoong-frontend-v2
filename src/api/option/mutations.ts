import { mutationOptions } from '@tanstack/react-query';

import { api } from '../http';
import { TicketItemManageSchema } from '../ticket-item/schema';
import type { AddTicketOptionsRequest, UpdateOptionRequest } from './schema';

/*
 * 티켓 옵션 변경(P12, 티켓 단위 — Api 2.5.28, 백엔드 #1059 · Frontend #579). 응답은 모두 그 티켓(T-1 모양).
 * 권한은 매니저 이상(비멤버 403 `HOST_400_2`, 일반 멤버 403 `HOST_400_1`). 정산중·지난 공연은 `Event_400_17`.
 * 이 티켓의 옵션이 아니면 404 `Option_Group_404_1`. 캐시 반영은 화면(`features/hosting/shared/model/ticket-cache`)이 한다.
 */

const optionsPath = (eventId: string | number, ticketItemId: number) =>
  `events/${encodeURIComponent(eventId)}/ticket-items/${ticketItemId}/options`;

/**
 * P10/O-6 티켓에 옵션 추가(1~10개, 전부 아니면 전무) → 그 티켓. 언제나 새 옵션을 만들어 이 티켓에만 붙인다.
 * - 404 `Ticket_Item_404_1` · `Item_Option_Group_400_2` 잠긴 티켓 · `Item_Option_Group_400_5` 티켓당 10개 초과 ·
 *   `Item_Option_Group_400_4` 무료 티켓에 유료 옵션 · `Option_Group_400_6` 설명 50자 초과 · `Option_Group_400_3` 추가금 ·
 *   `Option_Group_400_4` 객관식
 */
export const addTicketOptionsMutation = (eventId: string | number) =>
  mutationOptions({
    mutationFn: ({ ticketItemId, body }: { ticketItemId: number; body: AddTicketOptionsRequest }) =>
      api.post(optionsPath(eventId, ticketItemId), TicketItemManageSchema, body),
  });

/**
 * P10/O-7 이 티켓의 옵션 부분 수정 → 그 티켓. 응답 형식은 바꿀 수 없다(본문에 `type`이 없다).
 * 여러 티켓이 같이 쓰던 옵션(v1 · 옛 O-5)이면 서버가 나눈다 — **`optionId`가 바뀔 수 있고 다른 티켓의 옵션도 바뀔 수 있어 T-1을 다시 읽는다**.
 * - `Option_Group_400_5` 잠긴 티켓의 추가금 변경 · `Item_Option_Group_400_4` 무료 티켓의 옵션을 유료로 ·
 *   `Option_Group_400_6` 바꾼 설명이 50자 초과 · `Option_Group_400_3` 주관식 추가금
 */
export const updateTicketOptionMutation = (eventId: string | number) =>
  mutationOptions({
    mutationFn: ({
      ticketItemId,
      optionId,
      body,
    }: {
      ticketItemId: number;
      optionId: number;
      body: UpdateOptionRequest;
    }) =>
      api.patch(`${optionsPath(eventId, ticketItemId)}/${optionId}`, TicketItemManageSchema, body),
  });

/**
 * D10/O-8 이 티켓에서 옵션 삭제 → 그 티켓. 다른 티켓도 쓰는 옵션이면 이 티켓에서만 빠진다(잠김도 이 티켓만 본다).
 * - `Option_Group_400_2` 잠긴 티켓
 */
export const deleteTicketOptionMutation = (eventId: string | number) =>
  mutationOptions({
    mutationFn: ({ ticketItemId, optionId }: { ticketItemId: number; optionId: number }) =>
      api.delete(`${optionsPath(eventId, ticketItemId)}/${optionId}`, TicketItemManageSchema),
  });
