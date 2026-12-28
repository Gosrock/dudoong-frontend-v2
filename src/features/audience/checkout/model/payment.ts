import type { Account, PaymentChannel } from '@/api/order/schema';
import type { PublicTicketItem } from '@/api/ticket-item/schema';

/**
 * 결제 방식과 주문 3분기(api-contract §6 F5, tech-decisions §19).
 *
 * | 분기 | 티켓 | `paymentChannel` | CTA | 주문 생성 직후 |
 * |---|---|---|---|---|
 * | 입금형 | 두둥 | `BANK_TRANSFER` · `TOSS_TRANSFER` | 결제하기 → 주문 확인 모달 [주문 완료하기] | `PENDING_APPROVE`(재고 잡힘) → 입금(B23). 토스는 완료 화면에서 송금, 계좌이체는 확인 창 · 주문상세의 계좌로 |
 * | 무료 승인형 | 무료 + 승인 | `FREE` | 신청하기(모달 없음) | `PENDING_APPROVE` |
 * | 무료 선착순 | 무료 + 승인 없음 | `FREE` | 신청하기(모달 없음) | `APPROVED`(즉시 발급). 확정 실패는 주문이 아니라 에러 |
 */
export type CheckoutKind = 'TRANSFER' | 'FREE_APPROVAL' | 'FREE_FCFS';

/** 주문할 수 없는 결제 방식(PRICE·UNKNOWN·null)이면 `null` */
export function checkoutKind(
  ticket: Pick<PublicTicketItem, 'payType' | 'approvalRequired'>,
): CheckoutKind | null {
  if (ticket.payType === 'DUDOONG') return 'TRANSFER';
  if (ticket.payType === 'FREE') return ticket.approvalRequired ? 'FREE_APPROVAL' : 'FREE_FCFS';
  return null;
}

/** CTA 문구 — GUI의 "저장"을 동작에 맞게 바꾼다(plan P7 ③) */
export const ctaLabel = (kind: CheckoutKind) => (kind === 'TRANSFER' ? '결제하기' : '신청하기');

/**
 * CTA 뒤에 주문 확인 모달(요약 → [입금완료])을 거치는지(V가 모달을 열고, 확인에서 `submit`을 부른다).
 * 입금은 주문을 만든 뒤에 한다(B23 — 예전 "입금하셨나요?" 확인 뒤 생성 순서를 바꿨다, 사용자 결정 2026-11-02)
 */
export const needsOrderConfirm = (kind: CheckoutKind) => kind === 'TRANSFER';

/** 고를 수 있는 결제 방식. 무료는 고르지 않는다(`PaymentChannelSelect`를 그리지 않는다) */
export const selectablePaymentChannels = (kind: CheckoutKind): readonly PaymentChannel[] =>
  kind === 'TRANSFER' ? ['BANK_TRANSFER', 'TOSS_TRANSFER'] : [];

export const PAYMENT_CHANNEL_LABEL: Record<'BANK_TRANSFER' | 'TOSS_TRANSFER', string> = {
  BANK_TRANSFER: '직접 계좌이체',
  TOSS_TRANSFER: '토스로 송금하기',
};

/** 은행·예금주·계좌번호가 모두 있는지(결제 정보 영역을 그릴 수 있는지) */
export const isCompleteAccount = (
  account: Account | null | undefined,
): account is Account & {
  bankName: string;
  accountHolder: string;
  accountNumber: string;
} =>
  Boolean(
    account?.bankName?.trim() && account.accountHolder?.trim() && account.accountNumber?.trim(),
  );
