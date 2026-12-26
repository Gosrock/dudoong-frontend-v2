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
import { useMediaQueries } from '@/ui/hooks/useMediaQueries';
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
 * `1175:19628` 승인거절 → 2026-12-17 판 `2360:8336` · `2360:20625` · `2360:20804`(Design Sync #529 · #530 · #531 — 하단 바 · 선물메모 "-").
 * PC는 `[WEB] 주문내역 - 상세내역` `2390:33002`(1440) · `2404:2427`(1024)(#553 · #554, 2026-12-20 Ready): 제목 없이 두 열(결제 화면 PC와 같은 틀 —
 * 마운트 뒤 `useMediaQueries`로 고른다. 데이터는 게이트 뒤 브라우저에서만 읽으므로 서버 DOM과 어긋나지 않는다).
 * 순서(GUI): 주문상세 + 주문 일시 / 주문 요약 / 승인거절사유 / 옵션 적용 / 예매정보(첫 아코디언만 펼침) / 결제정보 / 결제금액 / ↑.
 * GUI에 없는 지금 동작은 그대로 둔다(디자인 Q176): 선물 안내 · 취소 사유 · 환불 계좌 · 예매취소 안내(약관 A-8 — legal-copy 원문) ·
 * [목록]. [주문취소 요청하기] · [호스트 문의]는 하단 고정 바(#529, 2026-12-17 Ready `2360:8336` · `2360:20625` · `2360:20804`).
 * - 승인 대기 주문은 발급 티켓이 없어 옵션 답(`lines`)만 그리고 티켓번호 · 티켓상태 줄이 없다(서버와 일치, Q15)
 * - 금액은 티켓금액 · 옵션금액 · 총액(v2에 할인 없음 — Q12). 결제방식은 `paymentChannel` 하나
 * 남의 주문·없는 주문(404)은 공용 404 안내.
 */
export function OrderDetailView({ orderUuid }: { orderUuid: string }) {
  return (
    <main className={s.detailPage}>
      <Txt as="h1" typography="headingMdEmphasized" className={s.srOnly}>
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
  const viewport = useMediaQueries();
  const desktop = viewport === 'desktop';
  const { order, cancel, contactsEventId } = detail;
  const onCancel =
    cancel.kind === 'cancel' && contactsEventId !== null
      ? () => openCancelOrder(orderUuid, contactsEventId, cancel.refundAccount)
      : null;
  // 예매취소 안내는 취소를 누를 수 없는 진행 중 주문에도 보인다(GUI `2420:5508` — 비활성 [주문취소 요청하기]와 같이)
  const showCancelNotice = cancel.kind !== 'none' || detail.cancelDisabled;
  const onInquiry = contactsEventId !== null ? () => openHostInquiry(contactsEventId) : null;
  const top = (
    <>
      <OrderTopLine detail={detail} />
      <OrderSummary detail={detail} desktop={desktop} />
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
    </>
  );
  // [목록]은 GUI에 없는 지금 동작이라 그대로 둔다(Q176 — PC 프레임에도 없어 왼쪽 열 맨 아래 🤖)
  const listLink = (
    <Flex direction="column" paddingX={desktop ? 0 : 5}>
      <Link href="/orders" className={button({ variant: 'dark', size: 'lg', fullWidth: true })}>
        목록
      </Link>
    </Flex>
  );

  // 폭을 알기 전(마운트 직후 한 번)에는 그리지 않는다 — PC에서 모바일 트리가 한 프레임 보였다 바뀌지 않게(tap-review)
  if (viewport === null) return null;

  if (desktop) {
    // PC 두 열(GUI `2390:33005` — #553 · #554): 왼쪽 주문 · 예매 · 결제정보 | 오른쪽 최종 결제정보(+ 문의 · 주문취소) · 예매취소 안내
    return (
      <div className={d.detailDesktop}>
        <div className={d.mainColumn}>
          {top}
          {order.payment && <OrderPaymentInfo order={order} />}
          {listLink}
        </div>
        <div className={d.sideColumn}>
          <section className={d.amountPanel} aria-label="최종 결제정보">
            {detail.amounts && (
              <div>
                <Txt as="h2" typography="headingMdEmphasized" className={d.panelTitle}>
                  최종 결제정보
                </Txt>
                <OrderAmountInfo detail={detail} divider={false} />
              </div>
            )}
            {(onCancel || detail.cancelDisabled || onInquiry) && (
              <OrderActions
                onCancel={onCancel}
                cancelDisabled={detail.cancelDisabled}
                onInquiry={onInquiry}
              />
            )}
          </section>
          {showCancelNotice && detail.cancelNotice && (
            <div className={d.cancelPanel}>
              <OrderCancelNotice detail={detail} />
            </div>
          )}
        </div>
        <ScrollTopButton />
      </div>
    );
  }

  return (
    <>
      {top}
      {order.payment && (
        <>
          <Divider variant="section" />
          <OrderPaymentInfo order={order} />
          <Divider variant="section" />
          <OrderAmountInfo detail={detail} />
        </>
      )}
      {showCancelNotice && <OrderCancelNotice detail={detail} />}
      <Spacing size={5} />
      {listLink}
      <OrderDetailBar
        onCancel={onCancel}
        cancelDisabled={detail.cancelDisabled}
        onInquiry={onInquiry}
      />
    </>
  );
}

/**
 * [💬 호스트 문의](아이콘만) + [주문취소 요청하기](DS Button Secondary Large) — 모바일 하단 고정 바(`2360:8752`) · PC 최종 결제정보 패널
 * (`2390:33233`) 같은 줄. 취소는 서버 `canCancel`(+ 선물 조건, patterns §20)일 때만 누를 수 있다. 취소할 수 없는 진행 중 주문은
 * 같은 줄에 [주문취소 요청하기]를 DS Button Disabled로(GUI `2420:5508` — Design Sync #565). 그 밖의 주문(취소 · 거절 · 환불)은
 * [호스트 문의]를 아이콘 + 글자로 줄 전체 폭에(🤖 — 아이콘 버튼 하나만 남으면 무엇인지 알기 어렵다)
 */
function OrderActions({
  onCancel,
  cancelDisabled,
  onInquiry,
}: {
  onCancel: (() => void) | null;
  cancelDisabled: boolean;
  onInquiry: (() => void) | null;
}) {
  const showCancel = onCancel !== null || cancelDisabled;
  return (
    <div className={d.bottomBarRow}>
      {onInquiry &&
        (showCancel ? (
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
      {showCancel && (
        <Button
          variant="secondary"
          size="lg"
          className={d.bottomBarGrow}
          disabled={onCancel === null}
          onClick={onCancel ?? undefined}
        >
          주문취소 요청하기
        </Button>
      )}
    </div>
  );
}

/**
 * 모바일 하단 고정 바(GUI `2360:8752` · `2360:20693` · `2360:20873` — Design Sync #529). 문의할 공연이 없으면(삭제된 공연) 바를 그리지
 * 않고 맨 위로만 화면 오른쪽 아래. PC는 바 대신 최종 결제정보 패널 안에 같은 줄(#553)
 */
function OrderDetailBar({
  onCancel,
  cancelDisabled,
  onInquiry,
}: {
  onCancel: (() => void) | null;
  cancelDisabled: boolean;
  onInquiry: (() => void) | null;
}) {
  if (!onCancel && !cancelDisabled && !onInquiry) {
    // 맨 위로(gui `2360:20614` DS Button primary · round · 아이콘) — 공연 리스트와 같은 버튼
    return <ScrollTopButton />;
  }
  return (
    <>
      <div className={d.bottomBarSpace} />
      <div className={d.bottomBar}>
        <ScrollTopButton className={d.scrollTop} />
        <OrderActions onCancel={onCancel} cancelDisabled={cancelDisabled} onInquiry={onInquiry} />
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
