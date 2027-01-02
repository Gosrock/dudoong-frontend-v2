import { formatKstDotDateTimeWeekday } from '@/api/shared/date';

/**
 * 체크아웃 환불 규정의 취소 기한 · 두둥티켓 고지. 규정 글(legal-copy **A-7 "BE-274 확정 문구"** 네 줄)은 서버 O-0 `refundPolicy.defaultPolicy`를
 * 그대로 그린다(Api 2.5.44, 이슈 #848) — 문구를 바꾸려면 백엔드 `RefundPolicy.DEFAULT_TEXT`에서 바꾼다.
 */

export const REFUND_DEADLINE_LABEL = '취소 기한';

/**
 * 취소 기한 값 — "{공연 시작 일시} 이전까지"(운영 답 B76-1, Backend #969: 서버 취소 마감이 공연 시작 시각 전이라 `startAt` 그대로).
 * 시작 시각을 모르면 원래 공통 행 문구
 */
export function refundDeadlineText(startAt: string | null): string {
  return startAt ? `${formatKstDotDateTimeWeekday(startAt)} 이전까지` : '공연 시작 전 까지';
}

/**
 * 두둥티켓 고지 세 가지 — 판매정보 동의 문구(legal-copy "판매정보 동의 문구 · 2026-12", 백엔드 답 #584 3번 원문 · 약관 제29조②).
 * 빼거나 바꾸지 않는다(바꾸면 `AGREEMENT_VERSION`을 올린다). 환불/취소 규정 동의를 체크하면 `dudoongTicketNoticeConfirmed: true`로 기록하므로
 * 접히는 영역 안에 두지 않는다. 무료 티켓에는 없다
 */
export const DUDOONG_NOTICE_ITEMS = [
  '티켓 대금은 호스트에게 직접 지급되고, 두둥은 대금을 보관하거나 수수료를 받지 않아요.',
  '주문을 취소해도 자동으로 환불되지 않아요.',
  '환불은 호스트가 직접 해요.',
] as const;
