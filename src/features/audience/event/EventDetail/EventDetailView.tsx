'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

import { isEventCanceled } from '@/api/event/schema';
import { eventWeek } from '@/features/audience/event/model/week-calendar';
import { hostHref } from '@/features/shared/routes';
import { SaleInfoCard } from '@/features/shared/sale-info/SaleInfo';
import { SectionViewer } from '@/features/shared/section-viewer/ui/SectionViewer';
import { Button } from '@/ui/components/Button/Button';
import { Chip } from '@/ui/components/Chip/Chip';
import { ScrollTopButton } from '@/ui/components/ScrollTopButton/ScrollTopButton';
import { TabNav } from '@/ui/components/Tabs/TabNav';
import { toast, ToastBottomArea } from '@/ui/components/Toast/Toast';
import { UploadedImage } from '@/ui/components/UploadedImage/UploadedImage';
import { useScrollSpy, useStickyOffset } from '@/ui/hooks/useScrollSpy';
import { Icon } from '@/ui/icons/Icon';
import { Container } from '@/ui/primitives/Container';
import { Flex } from '@/ui/primitives/Flex';
import { Txt } from '@/ui/primitives/Txt';
import { colors } from '@/ui/theme/colors';
import { eventItem } from '@/utils/analytics/events';
import { trackOncePerScreen } from '@/utils/analytics/gtag';
import { kakaoMapLink } from '@/utils/kakao-map';

import { scheduleTimeRange } from '../model/event-schedule';
import { useEventDetail } from '../model/useEventDetail';
import {
  ONE_TICKET_KIND_WARNING,
  PICK_TICKET_FIRST,
  useTicketSelection,
} from '../model/useTicketSelection';
import { useViewTickets } from '../model/useViewTickets';
import { IntermediaryNotice } from '../ui/IntermediaryNotice';
import { openEventContacts } from './EventContactsOverlay';
import * as s from './EventDetailView.css';
import { SectionHeading } from './SectionHeading';
import { shareEvent } from './shareEvent';
import { EVENT_ENDED_TEXT, TicketOptionList } from './TicketOptionList';
import { PickedTicket, TicketSelector } from './TicketSelector';
import { BuyButtons, TicketSheet } from './TicketSheet';

/**
 * 공연 상세(P5b-V → GUI 2026-11-22). 모바일 근거는 GUI Ready `759:12772` "공연상세"(#346) · `1948:25129` "공연상세(스크롤)"(#340) ·
 * 티켓 `759:21725` · `759:21918` · `759:22015` · `759:22129`(#343~#345 · #347) · 연락처 `759:22611`(#337 · #338).
 * PC(1024~)는 GUI Ready `1989:28064` "[WEB] 공연상세"(#361) · `1989:28341` 티켓 선택(#362) · `1989:28614` 문의하기(#366, 2026-11-22):
 * 본문 1280을 12열로 나눠 왼쪽 8열(포스터 2열 + 요약 표 · 그 아래 예매 안내 문구) · 오른쪽 4열 예매 패널(주간 달력 · 티켓 옵션 · [문의][티켓 구매하기]).
 *
 * 모바일(`759:12772`): 포스터(화면 폭, 머리 아래 고정 — 디자이너 메모 "포스터는 고정") 위로 흰 판(위 모서리 20 · 위로 그림자)이 올라온다.
 * 판 안: 제목(`Title`, 가운데) → 해시태그 칩 → 일시 · 장소 › · 호스트 › → 티켓 카드(누르면 고름) → 탭(스크롤하면 머리 아래 붙음, #340) →
 * 섹션들(이어서) → 판매정보(고정 마지막 섹션).
 *
 * 섹션 탭(사용자 요청 2026-12-20): 탭마다 바꿔 그리던 것을 **모든 섹션을 차례로 이어 그리고**, 탭 줄은 섹션 이동 내비게이션
 * (`TabNav` — `nav` + 링크, 지금 섹션 `aria-current`)으로 바꿨다. 스크롤하면 지금 보이는 섹션의 탭이 골라지고(`useScrollSpy`),
 * 탭을 누르면 그 섹션 머리로 부드럽게 옮긴다. 판매정보(legal-copy A-2)는 접이식이 아니라 **항상 마지막 탭 · 섹션**(호스트가 고칠 수 없음). 아래 고정: [고른 티켓 줄(`759:22015`)] + [문의][티켓 구매하기] + 맨 위로(↑).
 * 모바일 하단 바와 PC 카드는 같은 DOM에 있고 CSS가 보일 것을 정한다(patterns §1).
 *
 * 재고(GP-5)는 브라우저에서만 읽는다(`useTicketSelection` — 응답 HTML에 재고 값이 없다).
 * 티켓 고르기: 선택 상태는 이 화면의 `useTicketSelection` 하나 — 모바일은 티켓 카드 · [티켓 구매하기] 시트(`TicketSheet`, 열 때 마운트 —
 * 줄을 누르면 바로 닫히고 하단 바 위 고른 티켓 줄 — #386), PC는 오른쪽 카드의 `TicketSelector`. 고른 뒤 하단 [티켓 구매하기]는
 * 결제로 간다(#347 — 시트가 닫힌 뒤라 기록은 [상세, 체크아웃]). 1주문 1종류 경고는 토스트(`759:22129`).
 */
export function EventDetailView({ eventId }: { eventId: string }) {
  const { event, title, schedule, hashtags, tabs } = useEventDetail(eventId);
  const tickets = useTicketSelection(eventId, event.displayStatus);
  useViewTickets(event, tickets);
  const hasContacts = event.contacts.length > 0;
  // 호스트가 취소한 공연(E-11 `canceledAt`)은 티켓 옵션 · [티켓 구매하기]를 그리지 않는다(이슈 #136 §7 — 상세는 열린다)
  const canceled = isEventCanceled(event);
  const sellsTickets = event.hasTicket && !canceled;
  const openContacts = () => openEventContacts(eventId, event.host);
  const share = () => shareEvent(event);
  const router = useRouter();
  // 살 수 있는 티켓이 있을 때만 모바일 [티켓 구매하기]가 시트를 연다
  const canBuy = tickets.listState === 'AVAILABLE';
  const [sheet, setSheet] = useState<'closed' | 'open' | 'closing'>('closed');
  const setSheetOpen = useCallback(
    (open: boolean) => setSheet((cur) => (open ? 'open' : cur === 'closed' ? 'closed' : 'closing')),
    [],
  );
  // 이 화면이 숨겨지면(다른 화면으로 이동 — Next가 이전 화면을 Activity로 숨겨 DOM에 남긴다, patterns §10-4) 시트를 바로 뗀다.
  // 시트를 닫으며 이동하면 닫힘 타이머(`useOnExited`)가 숨김과 함께 정리돼 'closing'에 멈추고, 숨은 화면 안에
  // role=dialog가 남는다(이슈 #92-9). 숨김·언마운트 때만 도는 정리라 처음 그릴 때(닫힌 상태)는 바뀌는 것이 없다
  useLayoutEffect(() => () => setSheet('closed'), []);

  // 1주문 1종류 경고(훅의 `warning`)를 토스트로(GUI `759:22129` — 화면 위 연한 빨강 판 두 줄, #347). 띄우고 바로 끈다 —
  // 같은 경고를 다시 누르면 다시 뜬다. 토스트 id가 같아 쌓이지 않는다
  const { warning, dismissWarning } = tickets;
  useEffect(() => {
    if (!warning) return;
    toast(ONE_TICKET_KIND_WARNING[0], {
      id: 'one-ticket-kind',
      tone: 'danger',
      description: ONE_TICKET_KIND_WARNING[1],
      position: 'top',
    });
    dismissWarning();
  }, [warning, dismissWarning]);

  const { checkoutHref } = tickets;
  // 티켓을 고르면 결제 화면의 뼈대(공연 요약)를 미리 받아 둔다 — 안 받으면 누른 뒤 본문이 300ms쯤 비었다 나타난다
  // (받아 둔 것은 5분 뒤 만료된다 — 고르고 오래 읽어도 남게 만료되면 다시 받는다)
  useEffect(() => {
    if (!checkoutHref) return;
    let active = true;
    const prefetch = () => {
      if (!active) return;
      // 타입은 `kind`가 필수라 하지만 문서(`prefetching.md`)대로 생략한다 — 값은 next 안쪽 경로에만 있다
      const options = { onInvalidate: prefetch } as Parameters<typeof router.prefetch>[1];
      router.prefetch(checkoutHref, options);
    };
    prefetch();
    return () => {
      active = false;
    };
  }, [checkoutHref, router]);
  const goCheckout = () => checkoutHref && router.push(checkoutHref);
  // 모바일 하단 [티켓 구매하기] — 고른 티켓이 있으면 결제로(#347), 없으면 시트를 연다(#343)
  const buyFromBar = () => {
    if (checkoutHref) {
      goCheckout();
      return;
    }
    trackOncePerScreen('open_ticket_list', { items: eventItem(eventId) });
    setSheetOpen(true);
  };
  // PC 예매 패널 [티켓 구매하기] — 고르기 전에도 활성(GUI `1989:28064` 보라 Primary). 고른 티켓이 없으면 안내 토스트
  // (Ready 전수조사 2026-12-06 · Q66 제안 — 🤖 문구). 살 수 있는 티켓이 없으면(매진 · 판매 전 등) 모바일과 같이 비활성
  const buyFromPanel = () =>
    checkoutHref ? goCheckout() : toast(PICK_TICKET_FIRST, { id: 'pick-ticket-first' });
  const placeMap = kakaoMapLink(event.place?.name ? event.place : null);

  // 섹션 이동 탭 — 내용이 있는 호스트 섹션들 + 고정 마지막 "판매정보"
  const navItems = useMemo(
    () => [
      ...tabs.map((t) => ({ id: sectionAnchor(t.key), label: t.title })),
      { id: SALE_INFO_ANCHOR, label: SALE_INFO_TITLE },
    ],
    [tabs],
  );
  const navIds = useMemo(() => navItems.map((i) => i.id), [navItems]);
  const navRef = useRef<HTMLElement>(null);
  const navOffset = useStickyOffset(navRef, tabs.length > 0);
  const spy = useScrollSpy(navIds, { offset: navOffset });

  return (
    <Container as="main" className={s.page}>
      <div className={s.grid}>
        <article className={s.mainCol}>
          <section className={s.summary} aria-label="공연 정보">
            <div className={s.posterTrack}>
              <div className={s.posterWrap}>
                <EventPoster src={event.posterImageUrl} alt={`${title} 포스터`} />
                {/* 공유 — 모바일은 포스터 오른쪽 위(GUI `2251:13693`),
                  PC는 포스터 왼쪽 위(GUI `2569:22894`, Design Sync #461 · #462 · #688) */}
                <Button
                  className={s.posterShare}
                  variant="secondary"
                  size="md"
                  icon={<Icon name="link" />}
                  aria-label="공유하기"
                  onClick={share}
                />
              </div>
            </div>

            <div className={`${s.info} ${s.sheetTop}`}>
              <Txt as="h1" typography="title" className={s.title}>
                {title}
              </Txt>

              {canceled && <CanceledNotice reason={event.cancelReason ?? null} />}

              {/* 모바일 — 해시태그 칩(DS tag_v2 large · round · grey weak, 가운데) + 아이콘 행(일시 · 장소 › · 호스트 ›, GUI `759:13011`) */}
              {hashtags.length > 0 && (
                <Flex
                  as="ul"
                  wrap
                  gap={2}
                  justify="center"
                  className={`${s.chips} ${s.mobileOnly}`}
                >
                  {hashtags.map((tag) => (
                    <li key={tag.tagId}>
                      <Chip size="lg" shape="round">
                        {tag.label}
                      </Chip>
                    </li>
                  ))}
                </Flex>
              )}
              <div className={`${s.infoRows} ${s.mobileOnly}`}>
                {schedule && (
                  <div className={s.iconRow}>
                    <Icon name="clock" />
                    <Txt typography="bodyLg" color={colors.textPrimary} className={s.iconRowText}>
                      {schedule.label}
                    </Txt>
                  </div>
                )}
                {event.place?.name &&
                  (placeMap ? (
                    // 장소 › — 줄 전체가 카카오맵 [지도보기](새 탭). [길찾기]는 없다(Design Sync #673)
                    <div className={`${s.iconRow} ${s.placeRow}`}>
                      <Icon name="location-concept" />
                      <a
                        href={placeMap}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={s.placeMapLink}
                        aria-label={`${event.place.name} 지도보기`}
                      >
                        <Txt typography="bodyLg" color={colors.textPrimary} lines={1}>
                          {event.place.name}
                        </Txt>
                      </a>
                      <span className={s.placeChevron}>
                        <Icon name="chevron-right" />
                      </span>
                    </div>
                  ) : null)}
                <Link href={hostHref(event.host.hostId)} className={s.iconRow}>
                  <Icon name="music-concept" />
                  <Txt
                    typography="bodyLg"
                    color={colors.textPrimary}
                    className={s.iconRowText}
                    lines={1}
                  >
                    {event.host.name ?? '호스트'}
                  </Txt>
                  <Icon name="chevron-right" />
                </Link>
              </div>

              {/* PC — 요약 표(GUI `1989:28263` — 이름 열 `Heading/sm - emphasized` · 값 `Heading/sm`, 줄 사이 4 · 열 사이 12).
                  장소는 이름만(주소 줄 없음 — GUI대로), 호스트는 호스트 홈 링크. 문의 입구는 오른쪽 예매 패널 [문의](GUI `1989:28154`) */}
              <dl className={s.desktopTable}>
                <dt>호스트</dt>
                <dd className={s.valueWithLink}>
                  <span>{event.host.name ?? '호스트'}</span>
                  {/* [호스트홈으로](GUI `2301:45269`, #461) */}
                  <Link href={hostHref(event.host.hostId)} className={s.subLink}>
                    호스트홈으로
                  </Link>
                </dd>
                {schedule && (
                  <>
                    <dt>일자</dt>
                    <dd>{schedule.date}</dd>
                    <dt>시간</dt>
                    <dd>{scheduleTimeRange(schedule)}</dd>
                  </>
                )}
                {event.place?.name && (
                  <>
                    <dt>장소</dt>
                    <dd className={s.valueWithLink}>
                      <span>{event.place.name}</span>
                      {/* [지도보기](GUI `2301:45260`, #461 · #673) — 카카오맵 새 탭. PC는 이것만 */}
                      {placeMap && (
                        <a
                          href={placeMap}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={s.subLink}
                          aria-label={`${event.place.name} 지도보기`}
                        >
                          지도보기
                        </a>
                      )}
                    </dd>
                  </>
                )}
                {hashtags.length > 0 && (
                  <>
                    <dt>태그</dt>
                    <dd>{hashtags.map((t) => t.label).join(' ')}</dd>
                  </>
                )}
              </dl>
            </div>
          </section>

          {sellsTickets && (
            <section className={`${s.sheetPart} ${s.mobileOnly}`} aria-label="티켓">
              <TicketOptionList selection={tickets} label="티켓 옵션" onPick={tickets.select} />
            </section>
          )}

          {/* 섹션들(사용자 요청 2026-12-20) — 탭 줄은 이 묶음 안에서 머리 아래 붙고(#340), 섹션은 모두 이어서 그린다.
              마지막은 판매정보(legal-copy A-2 — 약관 제19조③ 굵은 문단 · 청약철회 제한, 늘 펼쳐 보임 · 호스트가 고칠 수 없음) */}
          <div className={`${s.sheetPart} ${s.sheetEnd} ${s.sections}`}>
            {/* 내용이 있는 섹션이 없으면 판매정보뿐이라 탭 줄도 없다(#782-2) */}
            {tabs.length > 0 && (
              <TabNav
                ref={navRef}
                aria-label="공연 안내"
                items={navItems}
                active={spy.active}
                onSelect={spy.scrollTo}
                size="responsive"
                className={s.tabList}
              />
            )}
            {tabs.map((t) => (
              <section
                key={t.key}
                id={sectionAnchor(t.key)}
                aria-label={t.title}
                tabIndex={-1}
                className={s.section}
              >
                {/* 섹션 머리(GUI `1948:25129`, #674). 이어 그리므로 PC에도 둔다(🤖 — PC GUI `1989:28100`에는 없음) */}
                <SectionHeading>{t.title}</SectionHeading>
                <SectionViewer html={t.html} />
              </section>
            ))}
            <section
              id={SALE_INFO_ANCHOR}
              aria-label={SALE_INFO_TITLE}
              tabIndex={-1}
              className={s.section}
            >
              <SectionHeading>{SALE_INFO_TITLE}</SectionHeading>
              {/* 중개자 고지(legal-copy A-1) — 모바일은 상자 안 마지막 묶음(GUI `2556:3912`, #676), PC는 요약 표 아래(`noticePart`) */}
              <SaleInfoCard refundPolicy={event.refundPolicy}>
                <div className={s.mobileOnly}>
                  <IntermediaryNotice typography="bodyMd" color={colors.textPrimary} />
                </div>
              </SaleInfoCard>
            </section>
          </div>
          {/* 중개자 고지(legal-copy A-1), PC — 요약 표 아래 구분선 밑 "예매 안내 문구" 자리(GUI `1989:28333`). 문구는 Figma 견본이
              아니라 legal-copy A-1 원문. 모바일은 판매정보 상자 안에 있다 */}
          <div className={s.noticePart}>
            <IntermediaryNotice typography="bodySm" color={colors.textTertiary} />
          </div>
        </article>

        {/* PC 오른쪽 예매 패널(GUI `1989:28118` — 테두리 · 모서리 16 · 안쪽 24 · 사이 24) */}
        <aside className={s.aside} aria-label="예매">
          <WeekCalendar startAt={event.startAt} />
          {sellsTickets && (
            <>
              <Txt as="h2" typography="headingMdEmphasized" color={colors.textPrimaryLabel}>
                티켓 옵션
              </Txt>
              <TicketSelector selection={tickets} label="티켓 옵션" showPicked framed={false} />
            </>
          )}
          {/* [문의 56][티켓 구매하기](GUI `1989:28153` — 모바일 하단 바와 같은 버튼 줄, 문의 그림만 말풍선). 공유는 포스터 왼쪽 위(#461) */}
          {(hasContacts || sellsTickets) && (
            <BuyButtons
              onContact={hasContacts ? openContacts : undefined}
              onBuy={sellsTickets ? buyFromPanel : undefined}
              buyDisabled={!canBuy}
            />
          )}
        </aside>
      </div>

      {/* 모바일 하단 고정 — 고른 티켓 줄(`759:22112`) + [문의][티켓 구매하기](`759:14901`) + 맨 위로. PC에서는 바를 CSS로 숨기고
          맨 위로(GUI `1989:28156`)만 화면 오른쪽 아래 고정으로 남긴다 — 버튼을 하나만 두어 가려 둔 FAB가 토스트 자리(`data-fab`)를 잡지 않게 */}
      <div className={s.dock}>
        <ScrollTopButton className={s.scrollTop} />
        {sellsTickets && tickets.selected && (
          <div className={s.pickedBar} aria-label="고른 티켓" role="group">
            {/* 고른 티켓 줄(185)이 있으면 그 위 16 — 링크 복사 알림이 수량 · ✕를 덮지 않게 */}
            <ToastBottomArea bottom={290} />
            <PickedTicket selection={tickets} />
          </div>
        )}
        {(hasContacts || sellsTickets) && (
          <div className={s.bottomBar}>
            {/* 모바일 알림은 이 바(89) 위 16(#803) */}
            <ToastBottomArea bottom={105} />
            <BuyButtons
              onContact={hasContacts ? openContacts : undefined}
              contactIcon="filled"
              onBuy={sellsTickets ? buyFromBar : undefined}
              buyDisabled={!canBuy}
              buyHasPopup={!checkoutHref}
              // 모바일 첫 화면에는 티켓 카드가 안 보여 회색 버튼의 이유를 버튼에 적는다(이슈 #782-1). PC는 바로 위 옵션 칸에 같은 말이 있어 그대로.
              // 재고 조회를 기다리지 않게 공연 상태로 판정한다(서버 HTML부터 맞는 글자)
              buyLabel={event.displayStatus === 'PAST' ? EVENT_ENDED_TEXT : undefined}
            />
          </div>
        )}
      </div>

      {sheet !== 'closed' && sellsTickets && (
        <TicketSheet
          open={sheet === 'open'}
          onOpenChange={setSheetOpen}
          onExited={() => setSheet('closed')}
          selection={tickets}
        />
      )}
    </Container>
  );
}

/** 섹션 앵커 id — 탭 링크(`#…`)와 scroll-spy가 같이 쓴다 */
const sectionAnchor = (key: string) => `event-${key}`;
const SALE_INFO_ANCHOR = 'event-sale-info';
const SALE_INFO_TITLE = '판매정보';

/** 취소된 공연 안내 — 디자인 없음(Q125). 사유는 호스트가 입력한 값(1~100자) */
function CanceledNotice({ reason }: { reason: string | null }) {
  return (
    <div className={s.canceledNotice} role="status" data-testid="event-canceled">
      <Txt as="p" typography="headingSmEmphasized" color={colors.textDangerLabel}>
        호스트가 취소한 공연이에요
      </Txt>
      {reason && (
        <Txt as="p" typography="bodyMd">
          취소 사유: {reason}
        </Txt>
      )}
      <Txt as="p" typography="bodyMd" color={colors.textSecondary}>
        티켓을 판매하지 않아요. 예매한 주문은 모두 거절·취소돼요.
      </Txt>
    </div>
  );
}

/** 포스터. 없거나 못 불러오면 빈 상자(기본 이미지 자산 없음 — design-requests Q26) */
function EventPoster({ src, alt }: { src: string | null; alt: string }) {
  if (!src) return null;
  return (
    // 서버 이미지(업로드 출처면 `/_next/image` 최적화 — P15). 모바일은 화면 폭, PC는 282
    <UploadedImage
      className={s.poster}
      src={src}
      alt={alt}
      width={282}
      height={400}
      sizes="(min-width: 1024px) 282px, 100vw"
      // 첫 화면의 가장 큰 그림(LCP 후보) — 지연 로드하지 않고 먼저 받게 한다(P14 성능). `preload`(옛 `priority`)는 쓰지 않는다 —
      // 설치본 image.md가 `loading="eager"`·`fetchPriority="high"`를 권한다
      loading="eager"
      fetchPriority="high"
    />
  );
}

/**
 * 주간 달력 — 표시용(누를 수 없음, Q21 기본안). GUI `1989:28119`: "2026년 1월"(20) → 요일(`Label/md` 회색) 아래 날짜(`Label/md - emphasized`),
 * 공연일은 요일 보라 · 날짜 보라 원 24 안 흰 글자 → 아래 구분선
 */
function WeekCalendar({ startAt }: { startAt: string | null }) {
  const week = eventWeek(startAt);
  if (!week) return null;
  return (
    <div className={s.weekBox}>
      {/* 달력 머리(GUI `2301:34444` "2026년 1월") — DS 글자 스타일 `Title_number` 24(Design Sync #461 "달력 날짜 표기 디자인 시스템 적용").
          "년" · "월"은 Kartrider. FIGMA-CUSTOM: 글자 색(gui 2301:34444 — 변수 없는 직접 값 #000000) → Figma대로 */}
      <Txt typography="titleNumber24" color={colors.black}>
        {week.year}
        <span className={s.weekUnit}>년</span> {week.month}
        <span className={s.weekUnit}>월</span>
      </Txt>
      <div className={s.week} aria-hidden>
        {week.days.map((d) => (
          <span key={d.weekday} className={s.weekCell} data-event-day={d.isEventDay || undefined}>
            <Txt
              typography={d.isEventDay ? 'labelMdEmphasized' : 'labelMd'}
              className={s.weekdayLabel}
            >
              {d.weekday}
            </Txt>
            <span className={s.weekDay}>
              <Txt typography="labelMdEmphasized">{d.day}</Txt>
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}
