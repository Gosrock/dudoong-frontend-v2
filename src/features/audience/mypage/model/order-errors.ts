/**
 * 주문 취소(P11/O-4)·환불 계좌(P11/O-5) 에러 뒤의 동작(patterns §24 P9 행). 문구는 서버 `reason` 그대로 토스트(`toastError`, 사용자 결정
 * 2026-12-27) — 동작이 없는 코드는 적지 않는다.
 */

/** 주문이 그사이 바뀌었다 — G11/O-3을 다시 읽고 창을 닫는다(409가 없어 "이미 처리됨"은 400 — patterns §11) */
export const CANCEL_STALE_CODES = {
  /** 이미 취소·거절됨 */
  Order_400_5: true,
  /** 입장 완료·다른 사람 소유·선물 대기 티켓 */
  Order_400_24: true,
  /** 공연이 OPEN이 아님(`canCancel`로 미리 숨는다) */
  Event_400_5: true,
  /** 공연 시작 후(`canCancel`로 미리 숨는다) */
  Order_400_9: true,
} as const;

export const REFUND_ACCOUNT_STALE_CODES = {
  /** 입력할 수 없는 주문(환불 요청 상태가 아님 등) */
  Order_400_27: true,
  /** 이미 환불 완료 */
  Order_400_28: true,
} as const;
