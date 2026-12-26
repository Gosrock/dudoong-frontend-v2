'use client';

import { VisuallyHidden } from '@radix-ui/react-visually-hidden';

import type { OrderEvent } from '@/api/order/schema';
import { formatKstDotDateWeekday, isKstDateTime } from '@/api/shared/date';
import { STATE_TONE_COLOR } from '@/features/audience/ticket/ui/state-tone';
import { DELETED_EVENT, UNNAMED_EVENT } from '@/features/shared/event-labels';
import { Chip } from '@/ui/components/Chip/Chip';
import { UploadedImage } from '@/ui/components/UploadedImage/UploadedImage';
import { Flex } from '@/ui/primitives/Flex';
import { Txt } from '@/ui/primitives/Txt';
import { colors } from '@/ui/theme/colors';
import { formatPrice } from '@/utils/money';

import type { OrderStatusView } from '../model/order-status';
import * as s from './mypage.css';
import * as p from './OrderParts.css';

/**
 * 상태 칩(GUI `1047:32381` — `tag_v2` small(PC large — `2390:5495` · `2626:2983`, #722 · #723) · round · weak: 승인대기 cyan · 승인완료 green · 승인거절 red) + (거절·호스트 취소된 유료
 * 주문의) 환불 진행 보조 칩. 보조 칩은 주문 상세(O-3)만 — 주문 카드는 `orderCardChip`이 `refund: null`을 준다(#381)
 */
export function OrderStatusChips({ view }: { view: OrderStatusView }) {
  return (
    <span data-testid="order-status" data-tone={view.tone} className={p.chipRow}>
      <Chip size="responsive" shape="round" color={STATE_TONE_COLOR[view.tone]} theme="weak">
        {view.label}
      </Chip>
      {view.refund && (
        <Chip size="responsive" shape="round" color="grey" theme="weak">
          <VisuallyHidden> · </VisuallyHidden>
          {view.refund}
        </Chip>
      )}
    </span>
  );
}

/**
 * 포스터 상자(DS `example poster` mobile 94×133). 포스터가 없거나 못 읽으면 빈 상자(Q26 기본안).
 * GUI에는 포스터 위 D-n · 공연종료 배지가 없다(와이어에만 있던 것 — GUI가 이긴다).
 */
export function OrderPoster({
  src,
  className,
  sizes = '(min-width: 1024px) 120px, 94px',
}: {
  src: string | null;
  className?: string;
  /** 이미지 후보 폭 힌트 — PC에서 더 크게 그리는 곳(목록 133 · 상세 요약 193)은 그 폭을 넘긴다 */
  sizes?: string;
}) {
  return (
    <span className={className ? `${p.poster} ${className}` : p.poster}>
      {src && (
        // 서버 이미지(업로드 출처면 `/_next/image` 최적화 — P15). 폭 94 · PC 120(`OrderParts.css` `poster`) — 더 크게 그리는 곳은 `sizes`로 넘긴다
        <UploadedImage
          src={src}
          alt=""
          width={120}
          height={170}
          sizes={sizes}
          className={s.posterImage}
        />
      )}
    </span>
  );
}

/**
 * 주문내역 카드 본문(GUI `1047:32381` `Card list` — Design Sync #532, 2026-12-17): 포스터 94×133 + 공연 이름(Kartrider 20 · 한 줄) +
 * 이름 · 값 표(`Label/sm` — 이름 `text/primary` · 값 `text/secondary-label`, 열 사이 12 · 줄 사이 4).
 * 표 줄은 GUI대로 호스트 · 일자(공연 시작 · 요일) · 장소 · 티켓(이름 / 수량) · 금액(호스트 · 장소는 Api 2.5.28 — 이슈 #575). 값이 없는
 * 줄(장소 미정 · 삭제된 공연)은 뺀다. 상태 칩 · 주문 날짜는 카드 머리 줄(`OrdersView`)에 있다.
 * PC(`[WEB] 주문내역` `2390:5500` — #552 · #555): 포스터 133×188 · 사이 24 · 글자 세로 가운데 · 이름 → 표 16 · 표 글자 16(이름 700 · 값 500 진한 글자).
 */
export function OrderListSummary({
  event,
  ticketName,
  quantity,
  amount,
}: {
  event: OrderEvent | null;
  ticketName: string | null;
  quantity: number;
  amount: number;
}) {
  // [이름, 값, PC 이름] — PC 프레임(`2390:32994`)은 "금액"을 "결제금액"으로 쓴다
  const rows: [string, string, string?][] = [];
  if (event?.hostName) rows.push(['호스트', event.hostName]);
  if (event?.startAt && isKstDateTime(event.startAt)) {
    rows.push(['일자', formatKstDotDateWeekday(event.startAt)]);
  }
  if (event?.place?.name) rows.push(['장소', event.place.name]);
  rows.push(['티켓', `${ticketName ?? '—'} / ${quantity}매`]);
  rows.push(['금액', formatPrice(amount), '결제금액']);
  return (
    <Flex gap={4} className={p.listSummary}>
      <OrderPoster
        src={event?.posterImageUrl ?? null}
        className={p.listPoster}
        sizes="(min-width: 1024px) 133px, 94px"
      />
      <Flex direction="column" gap={2} className={p.listSummaryText}>
        {event ? (
          <Txt typography="headingMdEmphasized" lines={1} className={p.listTitle}>
            {event.name ?? UNNAMED_EVENT}
          </Txt>
        ) : (
          <span data-testid="event-removed">
            <Txt
              typography="headingMdEmphasized"
              color={colors.textTertiaryLabel}
              lines={1}
              className={p.listTitle}
            >
              {DELETED_EVENT}
            </Txt>
          </span>
        )}
        <dl className={p.infoTable}>
          {rows.map(([label, value, desktopLabel]) => (
            <div key={label} className={p.infoRow}>
              <Txt as="dt" typography="labelSm" color={colors.textPrimary} className={p.infoLabel}>
                {desktopLabel ? (
                  <>
                    <span className={p.mobileOnly}>{label}</span>
                    <span className={p.desktopOnly}>{desktopLabel}</span>
                  </>
                ) : (
                  label
                )}
              </Txt>
              <Txt as="dd" typography="labelSm" lines={1} className={p.infoValue}>
                {value}
              </Txt>
            </div>
          ))}
        </dl>
      </Flex>
    </Flex>
  );
}
