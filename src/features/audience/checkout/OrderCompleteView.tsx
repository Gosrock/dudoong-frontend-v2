'use client';

import { useSuspenseQuery } from '@tanstack/react-query';
import Link from 'next/link';

import { isNotFound, isSessionLost } from '@/api/errors';
import { myOrderQuery } from '@/api/order/queries';
import type { MyOrderDetail } from '@/api/order/schema';
import {
  AsyncBoundary,
  type ErrorFallbackProps,
} from '@/ui/components/AsyncBoundary/AsyncBoundary';
import { button } from '@/ui/components/Button/Button.css';
import { InfoRow } from '@/ui/components/InfoRow/InfoRow';
import { InlineError } from '@/ui/components/InlineError/InlineError';
import { NotFoundView } from '@/ui/components/NotFoundView/NotFoundView';
import { Illustration } from '@/ui/illustrations/Illustration';
import { Divider } from '@/ui/primitives/Divider';
import { Flex } from '@/ui/primitives/Flex';
import { Txt } from '@/ui/primitives/Txt';
import { colors } from '@/ui/theme/colors';
import { formatWon } from '@/utils/money';

import { ORDER_RESULT_MESSAGE, ORDER_RESULT_TITLE, orderResultKind } from './model/order-result';
import { orderTossLink } from './model/toss-transfer';
import * as s from './OrderCompleteView.css';
import { cardHint, summaryCard } from './ui/CheckoutPayment.css';
import { DepositAccountRows, DEPOSITOR_NOTICE } from './ui/PaymentBlocks';
import { TossTransfer } from './ui/TossTransfer';

/**
 * `/orders/[orderUuid]?created=1` 주문 완료 — GUI `939:27829`(일러스트 + "주문 접수 완료!"(승인 대기) · "주문 완료!"(즉시 발급) + [주문내역] [티켓 페이지로], #354).
 * 셸 로고 헤더 아래에 그린다(GUI도 로고 헤더). 계좌이체 · 무료 주문에는 입금 안내를 두지 않는다 — GUI대로(사용자 결정 2026-11-22 Q252).
 * **토스간편송금 주문만** 여기서 송금을 이어 간다(`TossOrderComplete` — 사용자 결정 2026-12-29, Q341). 나중에 다시 송금하는 곳은 주문상세(`OrderPaymentInfo`).
 * 생성 직후에는 `useCheckout`이 넣어 둔 G11/O-3 캐시로 그리고, 새로고침·하드 리로드에서는 G11/O-3을 다시 읽는다.
 */
export function OrderCompleteView({ orderUuid }: { orderUuid: string; created?: boolean }) {
  return (
    <main className={s.page}>
      <AsyncBoundary holdOn={isSessionLost} rejected={Rejected}>
        <OrderComplete orderUuid={orderUuid} />
      </AsyncBoundary>
    </main>
  );
}

function OrderComplete({ orderUuid }: { orderUuid: string }) {
  const { data: order } = useSuspenseQuery(myOrderQuery(orderUuid));
  const kind = orderResultKind(order);
  const tossLink = orderTossLink(order);
  if (tossLink) return <TossOrderComplete order={order} link={tossLink} />;
  return (
    <Flex direction="column" align="center" gap={5} fullWidth className={s.content}>
      <Illustration name="booking-complete" className={s.illustration} />
      <Flex direction="column" align="center" gap={2}>
        <Txt as="h1" typography="headingLgEmphasized" color={colors.textPrimaryLabel}>
          {ORDER_RESULT_TITLE[kind]}
        </Txt>
        <Txt as="p" typography="labelMd" color={colors.textSecondaryLabel} align="center">
          <span data-testid="order-result" data-kind={kind}>
            {ORDER_RESULT_MESSAGE[kind]}
          </span>
        </Txt>
      </Flex>
      <div className={s.actions}>
        <Link
          href="/orders"
          className={button({ variant: 'secondary', size: 'lg', fullWidth: true })}
        >
          주문내역
        </Link>
        <Link
          href="/tickets"
          className={button({ variant: 'primary', size: 'lg', fullWidth: true })}
        >
          티켓 페이지로
        </Link>
      </div>
    </Flex>
  );
}

/**
 * 토스간편송금 주문의 완료 화면(승인 대기 동안) — GUI 없음(🤖 Q341). 할 일(송금)이 남은 화면이라 축하 그림 대신 송금 버튼 · QR을 위에 둔다.
 * 문구는 송금 전에도, 토스에 다녀온 뒤에도 맞아야 한다 — 서버는 입금 여부를 모른다.
 */
function TossOrderComplete({ order, link }: { order: MyOrderDetail; link: string }) {
  return (
    <Flex direction="column" align="center" gap={5} fullWidth className={s.content}>
      <Flex direction="column" align="center" gap={2}>
        <Txt as="h1" typography="headingLgEmphasized" color={colors.textPrimaryLabel}>
          {ORDER_RESULT_TITLE.AWAITING_DEPOSIT_APPROVAL}
        </Txt>
        <Txt as="p" typography="labelMd" color={colors.textSecondaryLabel} align="center">
          <span data-testid="order-result" data-kind="AWAITING_DEPOSIT_APPROVAL">
            토스로 송금해 주세요.
            <br />
            호스트가 입금을 확인하면 티켓이 발급돼요.
          </span>
        </Txt>
      </Flex>
      <TossTransfer link={link} autoOpenOrderUuid={order.orderUuid} />
      <section aria-label="입금정보" className={`${summaryCard} ${s.deposit}`}>
        <InfoRow
          hierarchy="first"
          label="입금정보"
          value={
            <Txt typography="labelSm" color={colors.textBrandLabel} className={cardHint}>
              {DEPOSITOR_NOTICE}
            </Txt>
          }
        />
        <InfoRow label="입금자명" value={order.depositorName ?? '—'} />
        <DepositAccountRows
          account={order.payment?.account ?? null}
          toastId="order:copy"
          bankAfterAccount
        />
        <Divider />
        <InfoRow
          total
          label="입금할 금액"
          value={
            <span data-testid="deposit-amount">{formatWon(order.payment?.totalAmount ?? 0)}</span>
          }
        />
      </section>
      <div className={s.actions}>
        <Link
          href="/orders"
          className={button({ variant: 'secondary', size: 'lg', fullWidth: true })}
        >
          주문내역
        </Link>
        <Link
          href="/tickets"
          className={button({ variant: 'secondary', size: 'lg', fullWidth: true })}
        >
          티켓 페이지로
        </Link>
      </div>
    </Flex>
  );
}

function Rejected({ error, reset }: ErrorFallbackProps) {
  if (isNotFound(error)) {
    return <NotFoundView title="주문을 찾을 수 없어요" href="/orders" actionLabel="주문내역" />;
  }
  return (
    <Flex paddingX={5} paddingY={2} justify="center">
      <InlineError message="불러오지 못했어요. 잠시 후 다시 시도해 주세요." onRetry={reset} />
    </Flex>
  );
}
