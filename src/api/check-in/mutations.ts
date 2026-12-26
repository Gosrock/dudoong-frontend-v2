import { mutationOptions } from '@tanstack/react-query';

import { api } from '../http';
import {
  CheckInResponseSchema,
  type HostCheckInByTicketNoRequest,
  type HostCheckInRequest,
  type SelfCheckInPreviewRequest,
  SelfCheckInPreviewSchema,
  type SelfCheckInRequest,
} from './schema';

/**
 * PQ-5 관객 셀프 체크인(로그인). 토큰의 공연이 OPEN이어야 한다(아니면 `Event_400_5`), 잘못된 토큰은 `Event_400_26`,
 * 이 공연의 남의 티켓을 고르면 `IssuedTicket_400_1`. 그 밖의 판정은 200 + `result`.
 */
export const selfCheckInMutation = () =>
  mutationOptions({
    mutationFn: (body: SelfCheckInRequest) =>
      api.post('check-ins/self', CheckInResponseSchema, body),
  });

/** 미리보기를 기다리는 시간 — 못 받으면 공연 정보 없이 이어 가므로 기본(전체 요청)보다 짧게 */
export const SELF_CHECK_IN_PREVIEW_TIMEOUT_MS = 5_000;

/**
 * PQ-5b 셀프 체크인 미리보기(로그인) — 공연 정보와 내 티켓 상태를 **읽기만** 한다. 토큰이 주소(접근 로그)에 남지 않게 POST라
 * 조회지만 mutation으로 둔다 — `queryOptions`면 토큰이 쿼리 키에 들어간다. 오류는 PQ-5와 같다(`Event_400_26` · `Event_400_5`).
 * 바꾸는 것이 없어 응답을 잃어도 다시 읽지 않는다(`rereadOnLost: false`)
 */
export const selfCheckInPreviewMutation = () =>
  mutationOptions({
    mutationFn: (body: SelfCheckInPreviewRequest) =>
      api.post('check-ins/self/preview', SelfCheckInPreviewSchema, body, {
        timeout: SELF_CHECK_IN_PREVIEW_TIMEOUT_MS,
      }),
    meta: { rereadOnLost: false },
  });

/**
 * PQ-2 호스트 QR 스캔 입장(일반 멤버 이상). **실패도 200 + `result`**(ENTERED · ALREADY_ENTERED · OTHER_EVENT · CANCELED).
 * 선물 대기 티켓도 ENTERED — 선물 링크는 서버가 취소한다(Api 2.5.28, #582).
 * 공연이 OPEN·CALCULATING이 아니면 400 `Event_400_27`. 검사 순서(백엔드 cb8d24e): 본문 검증(400 `BAD_REQUEST`) → 권한
 * (`@HostRolesAllowed` — 없는 공연 404 `Event_404_1`, 비멤버 403 `HOST_400_2`) → 공연 상태(`Event_400_27`) → 판정
 */
export const hostCheckInMutation = (eventId: string | number) =>
  mutationOptions({
    mutationFn: (body: HostCheckInRequest) =>
      api.post(`events/${encodeURIComponent(eventId)}/check-ins`, CheckInResponseSchema, body),
  });

/**
 * PQ-2b 티켓 번호 체크인(백엔드 #926 — 2.5.6 스테이징만, 운영은 컷오버 때). 카메라를 쓸 수 없는 현장용.
 * 권한(일반 멤버 이상) · 공연 상태(OPEN·정산중, 아니면 `Event_400_27`) · 응답(항상 200 + `result` 4종)이 PQ-2와 같다.
 * **번호는 QR과 달리 추측할 수 있다** — 화면은 입장 처리 뒤 응답 `ticket.ownerName`을 크게 보여 현장에서 이름을 확인하게 한다
 */
export const hostCheckInByTicketNoMutation = (eventId: string | number) =>
  mutationOptions({
    mutationFn: (body: HostCheckInByTicketNoRequest) =>
      api.post(
        `events/${encodeURIComponent(eventId)}/check-ins/by-ticket-no`,
        CheckInResponseSchema,
        body,
      ),
  });
