import type { RefundPolicy } from '../../shared/common-schema';

/** 서버 기본 문구(백엔드 `RefundPolicy.DEFAULT_TEXT`, Api 2.5.44) — 네 줄을 줄바꿈으로 잇는다 */
export const MOCK_DEFAULT_REFUND_POLICY = [
  '취소 기한: 공연 시작 전까지 티켓 예매 상세 > 예매 취소에서 직접 취소할 수 있습니다. 입장 확인된 티켓, 선물 중이거나 선물한 티켓이 있으면 취소할 수 없습니다.',
  '두둥티켓(계좌이체): 대금은 호스트 계좌로 직접 입금되며 두둥에서 자동으로 환불되지 않습니다. 취소할 때 환불받을 계좌를 입력하면 호스트가 확인 후 지체 없이 송금합니다.',
  '호스트가 예매 전에 공연 상세에 게시한 취소·환불 기준이 있으면 그 기준이 우선합니다. 단, 승인 거절·공연 취소 등 호스트 사유로 인한 취소는 전액 환불됩니다.',
  '무료 티켓은 취소하면 바로 반영됩니다. 환불 문의는 호스트 연락처 또는 두둥 카카오톡 채널로 해 주세요.',
].join('\n');

/** 주문 시나리오가 쓰는 "주문할 때의" 호스트 기준 — 공연의 지금 기준(없음)과 다르다 */
export const MOCK_ORDERED_HOST_POLICY =
  '공연 7일 전까지: 전액 환불\n공연 3일 전까지: 50% 환불\n그 뒤로는 환불되지 않아요.';

/** `RefundPolicy.of` */
export const refundPolicyOf = (hostPolicy: string | null | undefined): RefundPolicy => ({
  hostPolicy: hostPolicy ?? null,
  defaultPolicy: MOCK_DEFAULT_REFUND_POLICY,
});

/** 저장할 값으로 정리(`RefundPolicy.normalize`) — 줄바꿈은 \n, 탭은 공백, 제어 문자 제거, 앞뒤 공백 제거. 비면 null */
export const normalizeRefundPolicy = (raw: string): string | null =>
  raw
    .replace(/\r\n?/g, '\n')
    .replace(/\t/g, ' ')
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, '')
    .trim() || null;
