'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { VisuallyHidden } from '@radix-ui/react-visually-hidden';
import { assignInlineVars } from '@vanilla-extract/dynamic';
import { type MouseEvent, useEffect, useState } from 'react';

import { isSessionLost } from '@/api/errors';
import type { MyTicketElement, MyTicketState } from '@/api/my-ticket/schema';
import { AsyncBoundary } from '@/ui/components/AsyncBoundary/AsyncBoundary';
import { DefaultErrorFallback } from '@/ui/components/ErrorBoundary/ErrorBoundary';
import { Fab } from '@/ui/components/Fab/Fab';
import { Spinner } from '@/ui/components/Loader/Loader';
import { QrCode } from '@/ui/components/QrCode/QrCode';
import { Icon } from '@/ui/icons/Icon';
import { Illustration } from '@/ui/illustrations/Illustration';
import { Txt } from '@/ui/primitives/Txt';
import { colors } from '@/ui/theme/colors';

import { cardTarget, isCanceledTicketState } from '../model/my-ticket-state';
import { pagerLabel, type TicketGroupView } from '../model/ticket-groups';
import { type TicketDetailView, useTicketDetail } from '../model/useTicketDetail';
import { EventInfo } from './EventInfo';
import { type GiftDone, TicketGiftButton } from './TicketGiftButton';
import * as s from './TicketTab.css';
import { useSnapCarousel } from './useSnapCarousel';

/**
 * 입장 QR 층(QR 전체화면) — GUI `2301:70415`(모바일) · `2322:89142` · `2322:89404`(PC 1440 — 여러 장이면 좌우 넘김 버튼). 카드를 누르면 화면 전체를 어둡게 덮고, 그 자리에 카드 뒷면(QR)을 띄운다.
 * 묶음 안 티켓은 좌우로 넘긴다(`(1/3)` 페이저). **지금 칸의 티켓만** T-2를 부른다(plan P8 — 열 때만).
 * 바깥(카드·버튼이 아닌 곳)을 누르거나 Esc·뒤로가기로 닫는다(patterns §6 — 뒤로가기는 이 층을 열 때만 그리는 티켓탭이 맡는다).
 */
export function TicketQrLayer({
  group,
  index,
  onIndexChange,
  onClose,
  onGiftDone,
  top,
}: {
  group: TicketGroupView;
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
  /** 선물 동작이 끝남 — 연 쪽이 층을 닫고 결과 화면을 띄운다 */
  onGiftDone: (done: GiftDone) => void;
  /** 카드가 티켓탭의 같은 자리에 오게 하는 위 여백(px). 모르면 기본 */
  top: number | null;
}) {
  const onLayerClick = (e: MouseEvent<HTMLDivElement>) => {
    const target = e.target as Element;
    // 포털로 뜬 시트 안의 클릭은 DOM으로는 바깥이다 — 이 층 안의 클릭만 본다
    if (!e.currentTarget.contains(target)) return;
    if (!target.closest('[data-keep-open]')) onClose();
  };

  return (
    <Dialog.Root open onOpenChange={(next) => !next && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className={s.layerOverlay} />
        <Dialog.Content
          className={s.layer}
          aria-describedby={undefined}
          style={top !== null ? assignInlineVars({ [s.layerTop]: `${top}px` }) : undefined}
          onClick={onLayerClick}
          onPointerDownOutside={(e) => e.preventDefault()}
          data-testid="qr-layer"
        >
          <VisuallyHidden asChild>
            <Dialog.Title>입장 QR</Dialog.Title>
          </VisuallyHidden>
          {/* 실패 화면도 층 안쪽이다 — [다시 시도]가 "바깥 누름"으로 층을 닫지 않게 */}
          <AsyncBoundary
            holdOn={isSessionLost}
            rejected={(props) => (
              <div data-keep-open>
                <DefaultErrorFallback {...props} />
              </div>
            )}
          >
            <QrLayerBody
              group={group}
              index={index}
              onIndexChange={onIndexChange}
              onClose={onClose}
              onGiftDone={onGiftDone}
            />
          </AsyncBoundary>
          <div className={s.layerInfo}>
            <EventInfo group={group} inverse />
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** 선물 버튼 줄 + 티켓 캐러셀. 지금 칸의 티켓 상세(T-2 또는 선물 완료 GG-7a)만 부른다. 옛 uuid 404(`gone`)면 층을 닫는다 */
function QrLayerBody({
  group,
  index,
  onIndexChange,
  onClose,
  onGiftDone,
}: {
  group: TicketGroupView;
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
  onGiftDone: (done: GiftDone) => void;
}) {
  const tickets = group.group.tickets;
  const {
    ref: carouselRef,
    active: activeIndex,
    scrollTo,
  } = useSnapCarousel({ count: tickets.length, initial: index, onChange: onIndexChange });
  const current = tickets[activeIndex] ?? null;
  /** 선물 시트가 열려 있음 — 안내를 읽을 때까지 층을 닫지 않는다 */
  const [sheetOpen, setSheetOpen] = useState(false);
  const state = useTicketDetail(current ? cardTarget(current) : null, { hold: sheetOpen });
  const view = state.status === 'ready' ? state : null;
  const gone = state.status === 'gone';
  useEffect(() => {
    if (gone) onClose();
  }, [gone, onClose]);

  return (
    <>
      <div className={s.layerTopRow}>
        <span className={s.layerGift}>
          <TicketGiftButton
            key={current?.ticketUuid ?? `i${activeIndex}`}
            view={view}
            onSheetOpenChange={setSheetOpen}
            onGone={onClose}
            onDone={onGiftDone}
          />
        </span>
        <Txt typography="labelMd" color={colors.textTertiary}>
          바깥을 탭하여 QR 끄기
        </Txt>
      </div>
      <div className={s.layerCarouselWrap}>
        {tickets.length > 1 && activeIndex === 0 && (
          <span className={s.layerSide} data-side="prev" aria-hidden />
        )}
        {tickets.length > 1 && activeIndex === tickets.length - 1 && (
          <span className={s.layerSide} data-side="next" aria-hidden />
        )}
        <div ref={carouselRef} className={s.layerCarousel} aria-label="티켓">
          {tickets.map((t, i) => {
            const active = i === activeIndex;
            return (
              <div
                key={t.ticketUuid ?? `${t.issuedTicketNo}-${i}`}
                className={s.layerItem}
                data-carousel-item
                data-active={active}
              >
                {active ? (
                  <BackFace view={view} ticket={t} pager={pagerLabel(i, tickets.length)} />
                ) : (
                  <button
                    type="button"
                    className={s.back}
                    data-active="false"
                    data-keep-open
                    aria-label={`${i + 1}번째 티켓으로`}
                    onClick={() => scrollTo(i)}
                  />
                )}
              </div>
            );
          })}
        </div>
        {tickets.length > 1 && (
          // PC(1024~) 카드 양옆 넘김 — GUI `2322:89404`(DS Button round: 이전 Disabled `2322:89431` · 다음 Secondary `2322:89440`).
          // 이웃 카드는 PC에서 보이지 않는다(같은 프레임). 모바일은 밀어서 넘긴다
          <>
            <Fab
              tone="secondary"
              floating={false}
              className={`${s.layerArrow} ${s.layerArrowPrev}`}
              aria-label="이전 티켓"
              icon={<Icon name="chevron-left" />}
              disabled={activeIndex <= 0}
              data-keep-open
              onClick={() => scrollTo(activeIndex - 1)}
            />
            <Fab
              tone="secondary"
              floating={false}
              className={`${s.layerArrow} ${s.layerArrowNext}`}
              aria-label="다음 티켓"
              icon={<Icon name="chevron-right" />}
              disabled={activeIndex >= tickets.length - 1}
              data-keep-open
              onClick={() => scrollTo(activeIndex + 1)}
            />
          </>
        )}
      </div>
    </>
  );
}

/** 티켓 번호 대신 검은 칩에 쓰는 글자 — 선물중(`2301:72371`, #474) · 선물완료(`2569:20225`, #685) */
const GIFT_CHIP: Partial<Record<MyTicketState, string>> = {
  GIFT_PENDING: 'GIFT SENT',
  GIFT_SENT: 'GIFT ACCEPTED',
};

/** 굵은 제목으로 쓰는 안내 — 선물중(`2301:72372`) · 선물완료(`2569:20226`) · 취소된 티켓(`2569:28966`). 나머지는 안내 문장 */
function noticeTitle({ detail, entryQr }: TicketDetailView): string | null {
  if (detail.state === 'GIFT_PENDING') return '선물중인 티켓';
  if (detail.state === 'GIFT_SENT') return '선물완료 티켓';
  if (entryQr.kind === 'notice' && entryQr.reason === 'CANCELED') return entryQr.message;
  return null;
}

/** 카드 뒷면 — QR(`2313:1689`) · 선물중(`2301:72366`) · 선물완료(`2569:20220`) · 입장 완료(`2301:72700`) · 취소된 티켓(`2569:28961`) · 그 밖 안내(2026-12-12 Ready) */
function BackFace({
  view,
  ticket,
  pager,
}: {
  view: TicketDetailView | null;
  ticket: MyTicketElement;
  pager: string | null;
}) {
  const ticketNo = view?.detail.issuedTicketNo ?? ticket.issuedTicketNo;
  const state = view?.detail.state ?? ticket.state;
  const chipText = GIFT_CHIP[state] ?? ticketNo;
  // FIGMA-CUSTOM: 카드 뒷면(gui 2301:70415 "Frame 1707480443") · 티켓 번호(gui 2301:70415 "Frame 1707480444") 커스텀 → 커스텀 TicketTab.css.ts. DS 후보(design-system §3)
  return (
    <div
      className={s.back}
      data-active="true"
      data-keep-open
      data-testid="ticket-back"
      data-state={state}
      aria-busy={!view}
    >
      {!view ? (
        <Spinner size="md" />
      ) : (
        <div className={s.backBody}>
          {pager && (
            <Txt typography="labelMd" color={colors.textPrimary}>
              ({pager})
            </Txt>
          )}
          <BackArt view={view} />
          {chipText && (
            <span
              className={s.ticketNo}
              data-dim={state === 'ENTERED' || isCanceledTicketState(state)}
            >
              <Txt typography="labelMd" color={colors.white}>
                {chipText}
              </Txt>
            </span>
          )}
          <BackMessage view={view} />
        </div>
      )}
    </div>
  );
}

function BackArt({ view }: { view: TicketDetailView }) {
  const { detail, entryQr } = view;
  // 입장 완료는 QR 값이 와도 Figma(`2301:72670`)대로 회색 티켓 그림
  if (detail.state !== 'ENTERED' && entryQr.kind === 'qr')
    return <QrCode value={entryQr.value} size={440} label="입장 QR" data-testid="qr-value" />;
  const gift =
    detail.state === 'GIFT_PENDING' ||
    detail.state === 'GIFT_EXPIRED' ||
    detail.state === 'GIFT_SENT';
  // 그림은 170(GUI 선물중 `2301:72417` · 입장완료 `2301:72703` · 취소 `2569:28963`) — QR 220보다 작다
  return (
    <span className={s.backArt} data-art="illustration">
      <Illustration name={gift ? 'gift' : 'no-ticket'} />
    </span>
  );
}

function BackMessage({ view }: { view: TicketDetailView }) {
  const { detail, entryQr } = view;
  if (detail.state === 'ENTERED' || entryQr.kind === 'qr')
    return (
      <Txt as="p" typography="headingMd2Emphasized" color={colors.textPrimary}>
        {detail.state === 'ENTERED' ? '입장 완료 티켓' : '입장 QR을 찍어주세요'}
      </Txt>
    );
  const title = noticeTitle(view);
  // 그 밖(선물 만료 · 삭제된 공연)은 GUI가 없어 P8-L 안내 문구
  return (
    <p data-testid="qr-notice" data-reason={entryQr.reason}>
      {title ? (
        <Txt typography="headingMd2Emphasized" color={colors.textPrimary}>
          {title}
        </Txt>
      ) : (
        <Txt typography="bodyMd" color={colors.textSecondary}>
          {entryQr.message}
        </Txt>
      )}
    </p>
  );
}
