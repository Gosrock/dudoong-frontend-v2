import type { MyOrderDetail, RefuseReasonType } from '@/api/order/schema';

/**
 * 주문상세(G11/O-3) 규칙(plan P9, patterns §20). 서버 플래그로만 정한다 — [주문취소 요청하기]를 누를 수 있는지 = `canCancel`,
 * 환불 계좌 입구 = `canEditRefundAccount`, 입력 유도 = `refundAccountRequired`. 여기서는 그 플래그를 화면이 쓸 모양으로 바꾸고,
 * 서버가 주지 않는 판정(선물 때문에 막힌 취소)만 계산한다.
 */

type Order = Pick<
  MyOrderDetail,
  'status' | 'canCancel' | 'event' | 'issuedTickets' | 'payment' | 'ticket'
>;

/** 유료(총액 > 0) 주문 — 취소에 환불 계좌가 필요하다(`V2UserOrderDomainService.isPaid` — `Order_400_25`) */
export const isPaidOrder = (order: Pick<MyOrderDetail, 'payment'>) =>
  (order.payment?.totalAmount ?? 0) > 0;

export const GIFT_BLOCKS_CANCEL_MESSAGE = '선물을 먼저 취소하거나 돌려받아 주세요';

/**
 * 선물 때문에 취소할 수 없는지(patterns §20 조건 그대로). 서버 `cancelBlocker`가 공연 OPEN·시작 전을 먼저 보고 차단 티켓을 나중에
 * 보므로, 공연 시작 뒤·입장 티켓이 있는 주문·호스트가 취소한 주문에는 뜨지 않게 좁힌다.
 * **삭제된 공연(`event: null`)은 판정 전에 거른다**(#789 — `canCancel=false`로 오지만 선물 안내 대상이 아니다).
 */
export function giftBlocksCancel(order: Order): boolean {
  if (order.event === null) return false;
  return (
    !order.canCancel &&
    order.status === 'APPROVED' &&
    order.event.displayStatus === 'UPCOMING' &&
    !order.issuedTickets.some((t) => t.entrance === 'DONE') &&
    order.issuedTickets.some(
      (t) => (t.giftState === 'PENDING' || t.giftState === 'SENT') && t.entrance !== 'CANCELED',
    )
  );
}

/**
 * 주문을 취소할 수 있는지와 그 이유. 버튼 자체는 공연이 남아 있으면 늘 있고, `cancel`일 때만 눌린다.
 * - `cancel` — `canCancel`. `refundAccount`가 true면 유료라 환불 계좌를 받아야 요청된다(무료는 확인만)
 * - `giftNotice` — 비활성 버튼과 함께 선물 안내(위 조건)
 * - `none` — 비활성 버튼만
 */
export type CancelEntry =
  | { kind: 'cancel'; refundAccount: boolean }
  | { kind: 'giftNotice'; message: string }
  | { kind: 'none' };

export function cancelEntry(order: Order): CancelEntry {
  if (order.canCancel && order.event !== null) {
    return { kind: 'cancel', refundAccount: isPaidOrder(order) };
  }
  if (giftBlocksCancel(order)) return { kind: 'giftNotice', message: GIFT_BLOCKS_CANCEL_MESSAGE };
  return { kind: 'none' };
}

/**
 * 예매취소 안내를 보일지 — 취소할 수 있거나 진행 중(승인 대기 · 승인)인 주문만(GUI `2420:5508`, Design Sync #565).
 * 이미 취소 · 거절 · 환불된 주문은 [주문취소 요청하기]가 비활성으로 남아도 취소 기한 안내는 두지 않는다.
 */
export function showsCancelNotice(order: Order): boolean {
  if (cancelEntry(order).kind !== 'none') return true;
  return (
    order.event !== null && (order.status === 'PENDING_APPROVE' || order.status === 'APPROVED')
  );
}

/**
 * 환불 계좌 입구(P11/O-5). `canEditRefundAccount`일 때만 연다.
 * - `mode` — 계좌가 아직 없으면 `input`, 있으면 `edit`(수정은 전체를 다시 입력받는다 — `maskedAccountNumber`만 온다)
 * - `prompt` — 입력 유도(`refundAccountRequired`). 입금 미확인 거절은 서버가 false로 준다(입구는 그대로). 환불 대상으로 되돌린 주문은 true(`isRefundRestored`)
 */
export type RefundAccountEntry =
  { kind: 'none' } | { kind: 'open'; mode: 'input' | 'edit'; prompt: boolean };

export function refundAccountEntry(
  order: Pick<MyOrderDetail, 'canEditRefundAccount' | 'refundAccountRequired' | 'refundAccount'>,
): RefundAccountEntry {
  if (!order.canEditRefundAccount) return { kind: 'none' };
  return {
    kind: 'open',
    mode: order.refundAccount ? 'edit' : 'input',
    prompt: order.refundAccountRequired,
  };
}

/**
 * 입금 미확인으로 거절했다가 입금이 확인돼 운영자가 환불 대상으로 되돌린 주문(백엔드 #1165, 이슈 #789). 거절 사유는 `DEPOSIT_UNCONFIRMED`
 * 그대로라 "입금 내역을 찾을 수 없습니다"를 보이면 안 된다. 전용 필드가 없어 서버와 같은 기준으로 가린다 — 환불 상태가 거절 뒤에 바뀌었다
 * (옛 입금 미확인 거절은 거절과 동시에 환불 요청이 생겨 두 시각이 같다). 시각은 분 단위라, 같은 분에 되돌렸을 때는 입력 유도(`refundAccountRequired`)
 * 나 넣은 계좌로 안다
 */
export function isRefundRestored(
  order: Pick<
    MyOrderDetail,
    | 'status'
    | 'refundStatus'
    | 'refuseReasonType'
    | 'refundStatusChangedAt'
    | 'withdrawnAt'
    | 'refundAccountRequired'
    | 'refundAccount'
  >,
): boolean {
  return (
    order.status === 'REFUSED' &&
    order.refuseReasonType === 'DEPOSIT_UNCONFIRMED' &&
    order.refundStatus !== 'NONE' &&
    (order.refundAccountRequired ||
      order.refundAccount !== null ||
      order.refundStatusChangedAt !== order.withdrawnAt)
  );
}

/**
 * 거절 사유 고정 문구(GUI 승인거절 3종 `331:11330`·`331:11393`·`331:11456`의 사유 박스). `ETC`만 호스트가 쓴 `refuseReason`.
 * 모르는 값·v1 거절(종류 없음)은 서버 문구가 있으면 그것을 쓴다.
 */
export const REFUSE_REASON_LABEL: Record<Exclude<RefuseReasonType, 'ETC' | 'UNKNOWN'>, string> = {
  DEPOSIT_UNCONFIRMED: '입금 미확인',
  AMOUNT_MISMATCH: '결제 금액 오류',
  SOLD_OUT: '티켓 매진',
};

export function refuseReasonText(
  order: Pick<MyOrderDetail, 'status' | 'refuseReasonType' | 'refuseReason'>,
): string | null {
  if (order.status !== 'REFUSED') return null;
  const type = order.refuseReasonType;
  if (type && type !== 'ETC' && type !== 'UNKNOWN') return REFUSE_REASON_LABEL[type];
  return order.refuseReason ?? (type === 'ETC' ? '기타' : null);
}

/** 금액 구성 — 티켓금액·옵션금액·총액. v2에는 할인이 없어 그리지 않는다(Q12). 무료는 null */
export function orderAmounts(order: Pick<MyOrderDetail, 'payment'>) {
  if (!order.payment) return null;
  const { ticketAmount, optionAmount, totalAmount } = order.payment;
  return { ticketAmount, optionAmount, totalAmount };
}

/**
 * 옵션 표시: 줄이 하나면 "모든 티켓에 같은 옵션"(`all`), 여럿이면 티켓별(`perTicket`), 옵션 답이 없으면 `none`.
 * 승인 대기 주문은 발급 티켓이 없어 옵션 답은 `lines`에서만 읽는다(storyboard D).
 */
export function optionMode(order: Pick<MyOrderDetail, 'lines'>): 'none' | 'all' | 'perTicket' {
  if (order.lines.every((l) => l.optionAnswers.length === 0)) return 'none';
  return order.lines.length > 1 ? 'perTicket' : 'all';
}

/**
 * 취소 영역의 약관 안내 종류(legal-copy A-8 — 문구 원문은 V). 두둥 = `payType === 'DUDOONG'`, 무료 = `FREE`.
 * `pendingApproval`은 두둥 ⑤-b(승인 전 취소 안내, 백엔드 #897 확정 문구)를 붙일 조건: `PENDING_APPROVE`(개정 약관 제27조③ —
 * 2026-11-07 시행. 시행일 분기는 시행 뒤 지웠다, legal-copy "B18 확정 문구").
 * "지금 취소할 수 있으며"라고 말하므로 서버 `canCancel`이 true일 때만 붙인다 — 취소 불가 승인 대기 주문(공연 시작 등)에도 안내가 보인다.
 */
export function cancelNotice(
  order: Pick<MyOrderDetail, 'ticket' | 'status' | 'canCancel'>,
): { kind: 'DUDOONG' | 'FREE'; pendingApproval: boolean } | null {
  const payType = order.ticket.payType;
  if (payType === 'DUDOONG') {
    return {
      kind: 'DUDOONG',
      pendingApproval: order.status === 'PENDING_APPROVE' && order.canCancel,
    };
  }
  if (payType === 'FREE') return { kind: 'FREE', pendingApproval: false };
  return null;
}

/** 취소 응답 → 결과. 유료는 환불 요청(`REFUNDED` + `REQUESTED`), 무료는 바로 취소(`CANCELED`) */
export function cancelResult(
  order: Pick<MyOrderDetail, 'status' | 'refundStatus'>,
): 'refundRequested' | 'canceled' | 'unknown' {
  if (order.status === 'REFUNDED' && order.refundStatus === 'REQUESTED') return 'refundRequested';
  if (order.status === 'CANCELED') return 'canceled';
  return 'unknown';
}
