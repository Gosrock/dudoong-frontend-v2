'use client';

import { useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { startTransition, useCallback, useEffect, useState } from 'react';

import { isSessionLost } from '@/api/errors';
import { DELETED_EVENT } from '@/features/shared/event-labels';
import { RECEIVED_GIFT_PARAM, TICKET_QR_PARAM, ticketsTabHref } from '@/features/shared/routes';
import { AsyncBoundary } from '@/ui/components/AsyncBoundary/AsyncBoundary';
import { button } from '@/ui/components/Button/Button.css';
import { Chip } from '@/ui/components/Chip/Chip';
import { useCloseOnBack } from '@/ui/hooks/useCloseOnBack';
import { Illustration } from '@/ui/illustrations/Illustration';
import { Spacing } from '@/ui/primitives/Spacing';
import { Txt } from '@/ui/primitives/Txt';
import { colors } from '@/ui/theme/colors';

import { isCanceledTicketState } from './model/my-ticket-state';
import { cardChip, type TicketNoticeBar } from './model/ticket-groups';
import { dropFailedTicketDetails } from './model/useTicketDetail';
import { useTicketTab } from './model/useTicketTab';
import { EventInfo } from './ui/EventInfo';
import { PosterCard } from './ui/PosterCard';
import type { GiftDone } from './ui/TicketGiftButton';
import { TicketGiftDone } from './ui/TicketGiftDone';
import * as doneCss from './ui/TicketGiftDone.css';
import { TicketQrLayer } from './ui/TicketQrLayer';
import * as s from './ui/TicketTab.css';
import { useSnapCarousel } from './ui/useSnapCarousel';

/**
 * 티켓탭(`/tickets`) — GUI 모바일 `2301:69830` 외(2026-12-12 Ready, 390) · PC `2322:88643` 1종 · `2322:88448` 2종 · `2322:88725` 3종 이상(1440 — 같은 캐러셀을 가운데에,
 * 2026-12-17 페이지 제목 "티켓 페이지" 추가 #537~#539).
 * 공지 바(승인거절 · 승인 · 공연 중 · 기본 — Q55) → "탭하여 입장 QR 보기" → 묶음(주문) 카드 가로 캐러셀 → 지금 카드의 공연명·일시·티켓 이름·[주문상세].
 * 카드를 누르면 입장 QR 층(`TicketQrLayer`)이 뜬다. 정렬 라벨은 두지 않는다(#29 — "티켓 정렬 순서 삭제").
 */
export function TicketTabView() {
  return (
    <main className={s.page}>
      {/* 페이지 제목 — PC만 보인다(GUI `2371:43665` "티켓 페이지" Heading/lg-emphasized, #537~#539). 모바일과 선물 결과 화면에서는 읽기 전용 */}
      <h1 className={s.title}>티켓 페이지</h1>
      <AsyncBoundary holdOn={isSessionLost}>
        <TicketTabContent />
      </AsyncBoundary>
    </main>
  );
}

const NOTICE_TEXT: Record<Exclude<TicketNoticeBar['kind'], 'DEFAULT' | 'PENDING'>, string> = {
  // FIGMA-CUSTOM: 거절 띠 글자(gui 939:25571 "티켓 주문 승인이 거절되었습니다.") — 공연 취소로 거절된 주문도 같은 띠라 두 경우에 맞는 말로(이슈 #784-1). Figma 코멘트 2026-12-31
  REFUSED: '티켓 주문이 거절·취소되었습니다.',
  APPROVED: '티켓 주문이 승인되었습니다!',
  ONGOING: '공연이 시작되었습니다!',
};

/** 포스터 카드 접근 이름 — 옆 카드면 그 카드로 이동, 가운데 카드면 열 수 있고 취소되지 않은 티켓일 때만 "입장 QR 보기" */
function posterLabel(eventName: string, isActive: boolean, showsQrHint: boolean): string {
  if (!isActive) return `${eventName} 카드로`;
  if (showsQrHint) return '입장 QR 보기';
  return `${eventName} 티켓`;
}

/**
 * 공지 바 한 줄(`noticeBar` — 거절 > 승인 > 공연 중 > 승인 대기 > 기본). 새 소식(NEW)만 `role="status"`.
 * GUI `2301:69519`(2026-12-12 Ready — 옅은 보라 바 · `tag_v2` large square violet, NEW는 fill · TIP/Notice는 border · 글자 Label/md · [티켓보기 →] 보라 굵게)
 */
function NoticeBar({ bar, onShowTarget }: { bar: TicketNoticeBar; onShowTarget: () => void }) {
  if (bar.kind === 'DEFAULT' || bar.kind === 'PENDING') {
    return (
      <div className={s.noticeBar} data-testid="notice-default" data-notice={bar.kind}>
        <Chip size="lg" color="violet" theme="border">
          {bar.kind === 'PENDING' ? 'Notice' : 'TIP'}
        </Chip>{' '}
        <span className={s.noticeText}>
          <Txt typography="labelMd" color={colors.textPrimary} lines={1}>
            {bar.kind === 'PENDING'
              ? '티켓 주문이 완료되었습니다!'
              : '두둥에서 다양한 공연을 예매해보세요'}
          </Txt>
        </span>
      </div>
    );
  }
  const text = NOTICE_TEXT[bar.kind];
  return (
    <div role="status" className={s.noticeBar} data-notice={bar.kind}>
      <Chip size="lg" color="violet" theme="fill">
        NEW
      </Chip>{' '}
      <span className={s.noticeText}>
        <Txt typography="labelMd" color={colors.textPrimary} lines={1}>
          {text}
        </Txt>
      </span>
      {bar.kind === 'REFUSED' && (
        // O-3 주문 상세로 — 열어야 서버가 거절 공지를 푼다(백엔드 #905 §2-2)
        <Link href={bar.orderHref} className={s.noticeLink}>
          <Txt typography="labelMdEmphasized">티켓보기 →</Txt>
        </Link>
      )}
      {bar.kind === 'APPROVED' && bar.targetGroupKey && (
        <a
          href={`#group-${bar.targetGroupKey}`}
          className={s.noticeLink}
          onClick={(e) => {
            e.preventDefault();
            onShowTarget();
          }}
        >
          <Txt typography="labelMdEmphasized">티켓보기 →</Txt>
        </a>
      )}
    </div>
  );
}

/** 입장 QR 층의 위 여백 = 카드 위치 − (선물 버튼 줄 46 + 위 여백 10 — `layerCarousel`) */
const LAYER_HEAD = 46 + 10;

function TicketTabContent() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const tab = useTicketTab();
  const {
    ref: carouselRef,
    active: activeIndex,
    scrollTo,
  } = useSnapCarousel({ count: tab.groups.length });
  const [open, setOpen] = useState<{ key: string; top: number | null } | null>(null);
  const close = useCallback(() => setOpen(null), []);
  /** 선물 보내기·취소·반환이 끝난 뒤의 결과 화면(P8b-V) — 층을 닫고 티켓탭 자리에 띄운다 */
  const [giftDone, setGiftDone] = useState<GiftDone | null>(null);
  const onGiftDone = useCallback((done: GiftDone) => {
    setOpen(null);
    setGiftDone(done);
  }, []);
  const closeGiftDone = useCallback(() => setGiftDone(null), []);
  // 링크로 다시 들어오면 앞 방문의 층 · 결과 화면을 버린다(떠난 화면은 숨은 채 state가 남는다 — patterns §6 `bfcacheId`). 뒤로 가기로
  // 돌아오면 이어서. 캐러셀의 지금 카드는 두려고 `key`로 통째로 갈지 않는다
  const { bfcacheId } = router;
  const [visit, setVisit] = useState(bfcacheId);
  if (visit !== bfcacheId) {
    setVisit(bfcacheId);
    setOpen(null);
    setGiftDone(null);
  }
  // 결과 화면을 닫으면 숨어 있던 캐러셀의 지금 칸을 다시 가운데로(숨은 동안 스크롤 위치가 0이 된다)
  const shownDone = giftDone !== null;
  useEffect(() => {
    if (!shownDone) scrollTo(activeIndex, 'instant');
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 결과 화면이 닫힐 때만
  }, [shownDone]);

  // 선물받기에서 왔으면(`?gift=`) 받은 티켓 카드로 — 캐시가 옛 목록이면 다시 읽어 그 카드가 생길 때까지 기다린다. 한 번 옮기면 주소에서 지운다
  const searchParams = useSearchParams();
  const giftParam = searchParams.get(RECEIVED_GIFT_PARAM);
  const { groups, locateGift, locateTicketNo, select } = tab;
  useEffect(() => {
    if (giftParam === null) return;
    const at = locateGift(Number(giftParam));
    if (!at) return;
    select(groups[at.group]!.key, at.ticket);
    scrollTo(at.group, 'instant');
    window.history.replaceState(null, '', ticketsTabHref());
  }, [giftParam, groups, locateGift, select, scrollTo]);

  // 셀프 체크인 [내 티켓 QR 보기]에서 왔으면(`?qr=티켓 번호`) 그 티켓의 입장 QR 층까지 연다. 한 번 열면 주소에서 지운다
  const qrParam = searchParams.get(TICKET_QR_PARAM);
  useEffect(() => {
    if (qrParam === null) return;
    const at = locateTicketNo(qrParam);
    if (!at) return;
    const { key } = groups[at.group]!;
    select(key, at.ticket);
    scrollTo(at.group, 'instant');
    window.history.replaceState(null, '', ticketsTabHref());
    dropFailedTicketDetails(queryClient);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 주소로 들어온 한 번만
    setOpen({ key, top: null });
  }, [qrParam, groups, locateTicketNo, select, scrollTo, queryClient]);

  const active = tab.groups[activeIndex] ?? null;
  const openGroup = open ? (tab.groups.find((g) => g.key === open.key) ?? null) : null;
  // 층과 결과 화면은 열 때만 그리므로 뒤로가기는 여기서 맡는다 — 떼어지는 쪽에 두면 기록이 남아 뒤로가기가 헛돈다(patterns §6)
  useCloseOnBack(openGroup !== null, close);
  const { release: releaseGiftDone } = useCloseOnBack(shownDone, closeGiftDone);
  const leaveGiftDone = (href: string) =>
    void releaseGiftDone().then(() =>
      startTransition(() => {
        setGiftDone(null);
        router.push(href);
      }),
    );
  const canOpen = (i: number) => {
    const g = tab.groups[i];
    if (!g || g.orderOnly) return false;
    const t = tab.selectedTicket(g.key);
    return t !== null && tab.targetOf(t) !== null;
  };
  const isCanceled = (i: number) => {
    const g = tab.groups[i];
    const t = g ? tab.selectedTicket(g.key) : null;
    return t !== null && isCanceledTicketState(t.state);
  };
  /** "탭하여 입장 QR 보기"를 보일지 — 취소된 티켓은 눌러서 볼 수는 있지만 QR이 없다(`2569:28882` — 글자만 없고 자리는 그대로) */
  const showsQrHint = (i: number) => canOpen(i) && !isCanceled(i);

  const showTarget = () => {
    if (tab.notice.kind !== 'APPROVED') return;
    const target = tab.notice.targetGroupKey;
    const i = tab.groups.findIndex((g) => g.key === target);
    if (i >= 0) scrollTo(i);
  };

  return (
    <>
      {giftDone && (
        <TicketGiftDone done={giftDone} onClose={closeGiftDone} onLeave={leaveGiftDone} />
      )}
      <div
        className={doneCss.tabBody}
        hidden={shownDone}
        data-layer-open={openGroup ? '' : undefined}
      >
        <div className={s.noticeWrap}>
          {/* FIGMA-CUSTOM: 공지 바(gui 2301:69519 "Frame 1707480432" — 2026-12-12 Ready) 커스텀 → 커스텀 TicketTab.css.ts. DS 후보(design-system §3) */}
          <NoticeBar bar={tab.notice} onShowTarget={showTarget} />
        </div>

        {tab.empty ? (
          <div className={s.empty}>
            {/* GUI 2301:69913 — 일러스트 170 + 40 + "이용 가능한 티켓이 없어요"(Heading/md2 18 · 회색 #B8B7B3). 다른 빈 화면(EmptyState — Body/lg 보조색)과 글자가 달라 따로 둔다 */}
            <div className={s.emptyArt}>
              <Illustration name="no-ticket" />
              <Spacing size={7} />
              <Txt as="p" typography="headingMd2" color={colors.textTertiary}>
                이용 가능한 티켓이 없어요
              </Txt>
            </div>
            <Link href="/" className={button({ variant: 'primary', size: 'lg', fullWidth: true })}>
              공연 둘러보기
            </Link>
          </div>
        ) : (
          <>
            <div className={s.hint} aria-hidden={!showsQrHint(activeIndex)}>
              {/* 입장 QR 층이 열리면 층의 "바깥을 탭하여 QR 끄기"가 이 자리에 온다 */}
              {showsQrHint(activeIndex) && !openGroup && (
                <Txt typography="labelMd" color={colors.textSecondary}>
                  탭하여 입장 QR 보기
                </Txt>
              )}
            </div>
            <div
              ref={carouselRef}
              className={s.carousel}
              data-qr-open={openGroup && openGroup.total > 1 ? '' : undefined}
              aria-label="내 티켓 묶음"
            >
              {tab.groups.map((g, i) => {
                const isActive = i === activeIndex;
                return (
                  <div
                    key={g.key}
                    id={`group-${g.key}`}
                    className={s.item}
                    data-carousel-item
                    data-active={isActive}
                    data-testid="ticket-group"
                  >
                    <PosterCard
                      group={g}
                      chip={isActive ? cardChip(g.group, tab.selectedTicket(g.key)) : null}
                      stacked={!openGroup}
                      canceled={isCanceled(i)}
                      label={posterLabel(
                        g.group.event?.name ?? DELETED_EVENT,
                        isActive,
                        showsQrHint(i),
                      )}
                      onPress={(el) => {
                        if (!isActive) return scrollTo(i);
                        if (!canOpen(i)) return;
                        dropFailedTicketDetails(queryClient);
                        const top = el.getBoundingClientRect().top - LAYER_HEAD;
                        setOpen({ key: g.key, top: top > 0 ? top : null });
                      }}
                    />
                  </div>
                );
              })}
            </div>
            {active && (
              <div className={s.info} data-testid="ticket-info">
                <EventInfo group={active} />
              </div>
            )}
          </>
        )}

        {openGroup && (
          <TicketQrLayer
            group={openGroup}
            index={tab.selectedIndex(openGroup.key)}
            onIndexChange={(i) => tab.select(openGroup.key, i)}
            onClose={close}
            onGiftDone={onGiftDone}
            top={open?.top ?? null}
          />
        )}
      </div>
    </>
  );
}
