'use client';

import Link from 'next/link';

import { isNotFound, isSessionLost } from '@/api/errors';
import {
  AsyncBoundary,
  type ErrorFallbackProps,
} from '@/ui/components/AsyncBoundary/AsyncBoundary';
import { Button } from '@/ui/components/Button/Button';
import { button } from '@/ui/components/Button/Button.css';
import { InlineError } from '@/ui/components/InlineError/InlineError';
import { NotFoundView } from '@/ui/components/NotFoundView/NotFoundView';
import { ScrollTopButton } from '@/ui/components/ScrollTopButton/ScrollTopButton';
import { Icon } from '@/ui/icons/Icon';
import { Divider } from '@/ui/primitives/Divider';
import { Flex } from '@/ui/primitives/Flex';
import { Spacing } from '@/ui/primitives/Spacing';
import { Txt } from '@/ui/primitives/Txt';

import { useOrderDetail } from './model/useOrderDetail';
import * as s from './ui/mypage.css';
import { OrderCancelNotice } from './ui/OrderCancelNotice';
import * as d from './ui/OrderDetail.css';
import { OrderSummary, OrderTopLine } from './ui/OrderDetailHeader';
import { CancelReason, RefundAccount, RefuseReason } from './ui/OrderDetailNotices';
import { OrderAmountInfo, OrderPaymentInfo } from './ui/OrderDetailPayment';
import { OrderOptionMode, OrderTickets } from './ui/OrderDetailTickets';
import { openCancelOrder, openHostInquiry } from './ui/OrderOverlays';

/**
 * `/orders/[orderUuid]` 주문상세 — GUI(2026-11-07 Ready, 모바일 390) `1175:19046` 상세내역(승인대기) · `1175:19358` 상세내역(선물) ·
 * `1175:19628` 승인거절 → 2026-12-17 판 `2360:8336` · `2360:20625` · `2360:20804`(Design Sync #529 · #530 · #531 — 하단 바 · 선물메모 "-"). PC 프레임은 없어 PC는 와이어 때 가운데 좁은 열 그대로.
 * 순서(GUI): 주문상세 + 주문 일시 / 주문 요약 / 승인거절사유 / 옵션 적용 / 예매정보(첫 아코디언만 펼침) / 결제정보 / 결제금액 / ↑.
 * GUI에 없는 지금 동작은 그대로 둔다(디자인 Q176): 선물 안내 · 취소 사유 · 환불 계좌 · 예매취소 안내(약관 A-8 — legal-copy 원문) ·
 * [목록]. [주문취소 요청하기] · [호스트 문의]는 하단 고정 바(#529, 2026-12-17 Ready `2360:8336` · `2360:20625` · `2360:20804`).
 * - 승인 대기 주문은 발급 티켓이 없어 옵션 답(`lines`)만 그리고 티켓번호 · 티켓상태 줄이 없다(서버와 일치, Q15)
 * - 금액은 티켓금액 · 옵션금액 · 총액(v2에 할인 없음 — Q12). 결제방식은 `paymentChannel` 하나
 * 남의 주문·없는 주문(404)은 공용 404 안내.
 */
export function OrderDetailView({ orderUuid }: { orderUuid: string }) {
  return (
    <main className={s.narrowPage}>
      <Txt as="h1" typography="headingMdEmphasized" className={s.title}>
        주문상세
      </Txt>
      <AsyncBoundary holdOn={isSessionLost} rejected={Rejected}>
        <OrderDetail orderUuid={orderUuid} />
      </AsyncBoundary>
    </main>
  );
}

function OrderDetail({ orderUuid }: { orderUuid: string }) {
  const detail = useOrderDetail(orderUuid);
  const { order, cancel, contactsEventId } = detail;
  return (
    <>
      <OrderTopLine detail={detail} />
      <OrderSummary detail={detail} />
      {cancel.kind === 'giftNotice' && (
        <div className={s.warningNotice} role="status" data-testid="gift-blocks-cancel">
          <Txt typography="labelMd">{cancel.message}</Txt>
        </div>
      )}
      {detail.refuseReason && <RefuseReason detail={detail} />}
      {order.cancelReason && <CancelReason reason={order.cancelReason} />}
      <RefundAccount detail={detail} orderUuid={orderUuid} />
      <Divider variant="section" />
      <OrderOptionMode detail={detail} />
      <OrderTickets detail={detail} />
      {order.payment && (
        <>
          <Divider variant="section" />
          <OrderPaymentInfo order={order} />
          <Divider variant="section" />
          <OrderAmountInfo detail={detail} />
        </>
      )}
      {cancel.kind !== 'none' && <OrderCancelNotice detail={detail} />}
      <Spacing size={5} />
      {/* [목록]은 GUI에 없는 지금 동작이라 그대로 둔다(Q176). [주문취소] · [호스트 문의]는 #529 하단 고정 바로 옮겼다 */}
      <Flex direction="column" paddingX={5}>
        <Link href="/orders" className={button({ variant: 'dark', size: 'lg', fullWidth: true })}>
          목록
        </Link>
      </Flex>
      <OrderDetailBar
        onCancel={
          cancel.kind === 'cancel' && contactsEventId !== null
            ? () => openCancelOrder(orderUuid, contactsEventId, cancel.refundAccount)
            : null
        }
        onInquiry={contactsEventId !== null ? () => openHostInquiry(contactsEventId) : null}
      />
    </>
  );
}

/**
 * 하단 고정 바(GUI `2360:8752` · `2360:20693` · `2360:20873` — Design Sync #529): [💬 호스트 문의](아이콘만) + [주문취소 요청하기].
 * 세 프레임(승인완료 · 선물 · 승인거절) 모두 두 버튼이지만 취소는 서버 `canCancel`(+ 선물 조건, patterns §20)일 때만 그린다 —
 * 취소할 수 없는 주문은 [호스트 문의]를 아이콘 + 글자로 바 전체 폭에(🤖 — 아이콘 버튼 하나만 남으면 무엇인지 알기 어렵다. 되돌리려면
 * `iconOnly` 조건만 바꾼다). 문의할 공연이 없으면(삭제된 공연) 바를 그리지 않고 맨 위로만 화면 오른쪽 아래.
 */
function OrderDetailBar({
  onCancel,
  onInquiry,
}: {
  onCancel: (() => void) | null;
  onInquiry: (() => void) | null;
}) {
  if (!onCancel && !onInquiry) {
    // 맨 위로(gui `2360:20614` DS Button primary · round · 아이콘) — 공연 리스트와 같은 버튼
    return <ScrollTopButton />;
  }
  return (
    <>
      <div className={d.bottomBarSpace} />
      <div className={d.bottomBar}>
        <ScrollTopButton className={d.scrollTop} />
        <div className={d.bottomBarRow}>
          {onInquiry &&
            (onCancel ? (
              <Button
                variant="secondary"
                size="lg"
                icon={<Icon name="chat" />}
                aria-label="호스트 문의"
                onClick={onInquiry}
              />
            ) : (
              <Button
                variant="secondary"
                size="lg"
                fullWidth
                icon={<Icon name="chat" />}
                onClick={onInquiry}
              >
                호스트 문의
              </Button>
            ))}
          {onCancel && (
            <Button variant="secondary" size="lg" className={d.bottomBarGrow} onClick={onCancel}>
              주문취소 요청하기
            </Button>
          )}
        </div>
      </div>
    </>
  );
}

function Rejected({ error, reset }: ErrorFallbackProps) {
  if (isNotFound(error)) {
    return <NotFoundView title="주문을 찾을 수 없어요" href="/orders" actionLabel="주문내역" />;
  }
  return (
    <InlineError
      className={s.stateBox}
      message="불러오지 못했어요. 잠시 후 다시 시도해 주세요."
      onRetry={reset}
    />
  );
}
