import { z } from 'zod';

import { EntranceStateSchema } from '../order/schema';
import { kstDateTime } from '../shared/date';
import { openEnum } from '../shared/open-enum';

/**
 * 체크인 스키마 — 관객 셀프 체크인(PQ-5)과 호스트 스캔(PQ-2, P13b)이 같은 응답을 쓴다. P13b가 통계(GQ-1)·셀프 체크인 QR(GQ-4)을 더했다.
 * 기준: 백엔드 dev 24aa595 `v2/operation/dto/response/V2CheckInResponses.kt`, 요청 `V2OperationRequests.kt`(`V2CheckInRequest`·
 * `V2SelfCheckInRequest`), 통계 `V2IssuedTicketResponses.kt`(`V2EntranceStatsResponse`), 판정 `V2CheckInDomainService`,
 * 예시 `e2e-tests/test_42_v2_operations.py`(test_08_self_check_in). P13b-L에서 432cce4 → cb8d24e 사이 체크인 변경 없음을 확인했다.
 */

/** 체크인 결과(api-contract §3). `SELECT_TICKET`·`GIFT_PENDING`은 셀프(PQ-5) 전용 — 호스트(PQ-2 · PQ-2b)는 선물 대기
 * 티켓도 `ENTERED`로 입장시키고 그 선물을 취소한다(Api 2.5.28 — 백엔드 #1064, #582). PQ-2·PQ-5는 실패도 200 + 이 값이다 */
export const CHECK_IN_RESULTS = [
  'ENTERED',
  'ALREADY_ENTERED',
  'OTHER_EVENT',
  'CANCELED',
  'SELECT_TICKET',
  'GIFT_PENDING',
] as const;
export const CheckInResultSchema = openEnum('CheckInResult', CHECK_IN_RESULTS);
export type CheckInResult = z.infer<typeof CheckInResultSchema>;

export const CheckInTicketSchema = z.object({
  ticketUuid: z.string().nullable(),
  issuedTicketNo: z.string().nullable(),
  ticketName: z.string().nullable(),
  /** 주문자. 현장 확인에는 쓰지 않는다 */
  buyerName: z.string().nullable(),
  /** 현재 소유자(선물 수락이면 받은 사람). 현장 확인은 이 이름으로 */
  ownerName: z.string().nullable(),
  entrance: EntranceStateSchema,
  enteredAt: z.string().nullable(),
});
export type CheckInTicket = z.infer<typeof CheckInTicketSchema>;

/** PQ-2 · PQ-5 결과. `ticket`은 OTHER_EVENT·SELECT_TICKET이면 null, `candidates`는 SELECT_TICKET일 때만 채워진다 */
export const CheckInResponseSchema = z.object({
  result: CheckInResultSchema,
  ticket: CheckInTicketSchema.nullable(),
  candidates: z.array(CheckInTicketSchema),
  /** 호스트 입장(PQ-2 · PQ-2b)이 이번 요청으로 대기 선물을 취소했으면 true, 셀프는 늘 false(백엔드 #1087 — 2.5.30). 옛 서버는 없다 */
  giftCanceled: z.boolean().optional(),
});
export type CheckInResponse = z.infer<typeof CheckInResponseSchema>;

/** 셀프 체크인 토큰 최대 길이(`V2CheckInDomainService.TOKEN_MAX_LENGTH`). 실제 값은 base64url 43자 */
export const CHECK_IN_TOKEN_MAX = 64;

/** PQ-5 본문(엄격). 여러 장이면 `SELECT_TICKET`의 후보 중 하나를 `ticketUuid`로 다시 보낸다 */
export const SelfCheckInRequestSchema = z.strictObject({
  token: z.string().trim().min(1).max(CHECK_IN_TOKEN_MAX),
  ticketUuid: z.string().min(1).max(64).optional(),
});
export type SelfCheckInRequest = z.infer<typeof SelfCheckInRequestSchema>;

/** PQ-5b 본문(엄격) */
export const SelfCheckInPreviewRequestSchema = SelfCheckInRequestSchema.pick({ token: true });
export type SelfCheckInPreviewRequest = z.infer<typeof SelfCheckInPreviewRequestSchema>;

/** 미리보기 티켓 상태(`V2SelfCheckInTicketState`) — 입장 가능 · 이미 입장 · 취소 · 선물 대기 */
export const SelfCheckInTicketStateSchema = openEnum('SelfCheckInTicketState', [
  'ENTERABLE',
  'ALREADY_ENTERED',
  'CANCELED',
  'GIFT_PENDING',
]);

/**
 * PQ-5b 셀프 체크인 미리보기(`V2SelfCheckInPreviewResponse`, 백엔드 #1089 — 2.5.30). `tickets`는 이 공연의 내 티켓 전부(발급 순),
 * 없으면 빈 목록. 조회 뒤 상태가 바뀔 수 있다 — 결과는 PQ-5 `result`로 판단한다
 */
export const SelfCheckInPreviewSchema = z.object({
  event: z.object({
    eventId: z.number().int(),
    name: z.string().nullable(),
    posterImageUrl: z.string().nullable(),
    startAt: kstDateTime.nullable(),
  }),
  tickets: z.array(
    z.object({
      ticketUuid: z.string().nullable(),
      issuedTicketNo: z.string().nullable(),
      ticketName: z.string().nullable(),
      ownerName: z.string().nullable(),
      state: SelfCheckInTicketStateSchema,
      enteredAt: z.string().nullable(),
    }),
  ),
});
export type SelfCheckInPreview = z.infer<typeof SelfCheckInPreviewSchema>;

/** 티켓 uuid 최대 길이(`V2OperationRequests.kt` `UUID_MAX`). PQ-2 `ticketUuid`·PQ-5 `ticketUuid` 공통 */
export const CHECK_IN_TICKET_UUID_MAX = 64;

/**
 * PQ-2 호스트 스캔 본문(엄격). QR 값 = 티켓 uuid(api-contract 체크인 F8). `@NotBlank @Size(max = 64)` — 밖이면 400 `BAD_REQUEST`.
 * 없는 uuid·다른 공연 티켓은 400이 아니라 200 + `OTHER_EVENT`다
 */
export const HostCheckInRequestSchema = z.strictObject({
  ticketUuid: z.string().trim().min(1).max(CHECK_IN_TICKET_UUID_MAX),
});
export type HostCheckInRequest = z.infer<typeof HostCheckInRequestSchema>;

/** 티켓 번호 최대 길이(`V2CheckInByNoRequest` `TICKET_NO_MAX` — 백엔드 #926) */
export const CHECK_IN_TICKET_NO_MAX = 20;

/**
 * PQ-2b 티켓 번호 체크인 본문(엄격, 백엔드 #926 — 2.5.6 스테이징만). `@NotBlank @Size(max = 20)` — 밖이면 400 `BAD_REQUEST`.
 * 서버가 대소문자 · 앞뒤 공백을 무시하고, 숫자만 오면 `T`를 붙인다(`T1000118`). 없는 번호 · 다른 공연 번호는 200 + `OTHER_EVENT`
 */
export const HostCheckInByTicketNoRequestSchema = z.strictObject({
  ticketNo: z.string().trim().min(1).max(CHECK_IN_TICKET_NO_MAX),
});
export type HostCheckInByTicketNoRequest = z.infer<typeof HostCheckInByTicketNoRequestSchema>;

/**
 * GQ-1 체크인 통계(`V2EntranceStatsResponse`). `issuedCount` = 유효 발급 티켓(입장 전 + 입장 완료, 취소 제외 — 탈퇴 회원 티켓 포함),
 * `notEnteredCount` = 발급 − 입장, `entranceRate` = 입장률(%) 소수 첫째 자리 반올림, 발급 0이면 0.0(`V2EntranceStats`)
 */
export const CheckInStatsSchema = z.object({
  issuedCount: z.number().int(),
  enteredCount: z.number().int(),
  notEnteredCount: z.number().int(),
  entranceRate: z.number(),
});
export type CheckInStats = z.infer<typeof CheckInStatsSchema>;

/**
 * GQ-4 셀프 체크인 QR(`V2CheckInQrResponse`). 공연별 고정 토큰(base64url 43자, 처음 읽을 때 만든다).
 * `qrPath` = `/check-in?token={URL 인코딩한 토큰}` — origin은 프론트가 붙인다. 토큰이 새면 현장 밖 체크인이 되므로 호스트 화면에만(DEC-011)
 */
export const CheckInQrSchema = z.object({
  token: z.string(),
  qrPath: z.string(),
});
export type CheckInQr = z.infer<typeof CheckInQrSchema>;
