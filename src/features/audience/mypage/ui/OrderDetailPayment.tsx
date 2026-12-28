'use client';

import type { MyOrderDetail } from '@/api/order/schema';
import { orderTossLink } from '@/features/audience/checkout/model/toss-transfer';
import {
  AmountRows,
  DepositAccountRows,
  DEPOSITOR_NOTICE,
} from '@/features/audience/checkout/ui/PaymentBlocks';
import { TossTransfer } from '@/features/audience/checkout/ui/TossTransfer';
import { InfoRow } from '@/ui/components/InfoRow/InfoRow';
import { formatPrice, formatWon } from '@/utils/money';

import { PAYMENT_CHANNEL_LABEL } from '../model/order-card';
import type { OrderDetailState } from '../model/useOrderDetail';
import * as p from './OrderDetail.css';

/**
 * 결제정보(gui `2360:8414`~`2360:8650` — 입금자명 · 결제계좌[복사] · 입금은행 · 예금주 · 결제방식). 입금 계좌는 두둥티켓만 온다.
 * 머리 줄 오른쪽 "아래 입금자명으로 입금해주세요"(`2360:8414` · PC `2390:33002` 같은 줄)는 입금할 계좌가 있고 주문이 진행 중(승인 대기 ·
 * 승인)일 때만 — GUI는 승인거절(`2360:20804`)에도 있지만 거절 · 취소 · 환불된 주문에 입금하라고 하면 안 된다(🤖 2026-12-26).
 */
export function OrderPaymentInfo({ order }: { order: MyOrderDetail }) {
  const account = order.payment?.account ?? null;
  const askDeposit =
    account !== null && (order.status === 'PENDING_APPROVE' || order.status === 'APPROVED');
  const tossLink = orderTossLink(order);
  return (
    <section aria-label="결제정보">
      <InfoRow
        hierarchy="first"
        label="결제정보"
        value={askDeposit ? DEPOSITOR_NOTICE : undefined}
        valueEmphasized
      />
      <InfoRow label="입금자명" value={order.depositorName ?? '—'} />
      {account && <DepositAccountRows account={account} toastId="order:copy" bankAfterAccount />}
      <InfoRow
        label="결제방식"
        value={order.paymentChannel ? (PAYMENT_CHANNEL_LABEL[order.paymentChannel] ?? '—') : '—'}
      />
      {/* B23 — 주문을 입금 전에 만들므로 앱이 꺼진 뒤에도 여기서 송금을 이어 간다(승인 대기 + 토스 송금만, `orderTossLink`) */}
      {tossLink && (
        <div className={p.tossTransfer}>
          <TossTransfer link={tossLink} />
        </div>
      )}
    </section>
  );
}

/** 금액 — 무료는 "무료"(티켓 · 총액), 옵션금액은 0이어도 "0원" */
const ORDER_AMOUNT_FORMAT = { ticket: formatPrice, option: formatWon, total: formatPrice };

/** `divider` — 총액 위 선. PC 최종 결제정보 패널(`2390:33072`)에는 없다 */
export function OrderAmountInfo({
  detail,
  divider = true,
}: {
  detail: OrderDetailState;
  divider?: boolean;
}) {
  if (!detail.amounts) return null;
  return (
    <AmountRows
      ticketAmount={detail.amounts.ticketAmount}
      optionAmount={detail.amounts.optionAmount}
      total={detail.amounts.totalAmount}
      format={ORDER_AMOUNT_FORMAT}
      totalTestId="order-amount"
      divider={divider}
    />
  );
}
