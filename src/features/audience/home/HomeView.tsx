'use client';

import { VisuallyHidden } from '@radix-ui/react-visually-hidden';
import { useSuspenseQuery } from '@tanstack/react-query';
import Link from 'next/link';

import { homeRecentEventsQuery } from '@/api/event/queries';
import { PLAIN_NAV_ATTR } from '@/features/audience/shell/AudienceShell.css';
import { UNNAMED_EVENT } from '@/features/shared/event-labels';
import { eventHref } from '@/features/shared/routes';
import { ConcertCard } from '@/ui/components/ConcertCard/ConcertCard';
import { useActivityMarker } from '@/ui/hooks/useActivityMarker';
import { Icon } from '@/ui/icons/Icon';
import { assetSrc } from '@/ui/illustrations/assetSrc';
import { Txt } from '@/ui/primitives/Txt';
import { colors } from '@/ui/theme/colors';

import heroSmall from './assets/home-hero-780.jpg';
import heroLarge from './assets/home-hero-1170.jpg';
import * as s from './HomeView.css';
import { concertCardDate } from './model/card-date';
import { LegalFooter } from './ui/LegalFooter';
import { ScrollTopButton } from './ui/ScrollTopButton';

/**
 * 공연홈(GUI `759:22391` · PC `1974:63985` 로그인 전 · `1960:2475` 로그인 후). 라우트가 `<Prefetch>`로 넘긴 캐시를 읽는다(`(public)`이라 Suspense 없음).
 * 히어로 → "더 많은 공연 둘러보기 ↗" 근래 공연 6개(GP-2 지난 공연 포함 — Design Sync #356 · #357) → ↑.
 * 모바일은 가로 캐러셀(GUI `759:22414`), PC는 본문 1280에 고정 격자(가로 스크롤 없음) — 1440~ 6칸(`1974:63993`) · 1024~1439 4칸에 앞 4개(`1989:33304`, #367). 끝난 공연 카드는 흐리게.
 * 맨 아래 푸터(GUI `1383:3429` — 저작권 · 사업자 정보 · 중개자 한 줄(약관 제3조③ · 제4조①) · 약관 링크 · SNS, Design Sync #205)는 `LegalFooter`.
 * 그 아래 "두둥 소개"(GUI `759:22549`)는 내용·목적지가 아직 없어 제목 + ↗ + 빈 파란 카드만 그린다(사용자 결정 2026-11-09).
 * 누를 곳이 없으니 링크·버튼이 아니다 — ↗와 카드는 장식(`aria-hidden`).
 */
export function HomeView() {
  const { data } = useSuspenseQuery(homeRecentEventsQuery());
  const events = data.content;
  // PC 상단 바 메뉴 둘 다 검정(`PLAIN_NAV_ATTR` — Ready `1960:2475`)
  const markerRef = useActivityMarker<HTMLElement>();
  return (
    <>
      <main ref={markerRef} className={s.main} {...{ [PLAIN_NAV_ATTR]: '' }}>
        <VisuallyHidden asChild>
          <h1>두둥</h1>
        </VisuallyHidden>
        <div className={s.hero}>
          {/* GUI `759:22590` 그룹을 Figma에서 그대로 내보낸 그림(2x 780 · 3x 1170). 첫 화면이라 바로 읽는다 */}
          {/* eslint-disable-next-line @next/next/no-img-element -- 정적 자산, /_next/image는 nginx가 막는다(v1 #378) */}
          <img
            className={s.heroImage}
            src={assetSrc(heroSmall)}
            srcSet={`${assetSrc(heroSmall)} 780w, ${assetSrc(heroLarge)} 1170w`}
            sizes="(min-width: 1024px) 752px, (min-width: 600px) 600px, 100vw"
            width={390}
            height={390}
            alt=""
            fetchPriority="high"
          />
        </div>

        <section className={s.section} aria-label="다가오는 공연">
          <div className={s.sectionHead}>
            <Link href="/events" className={s.moreLink}>
              <Txt as="h2" typography="headingMdEmphasized" className={s.sectionTitle}>
                더 많은 공연 둘러보기
              </Txt>
              {/* 바로가기 ↗ — DS ic_diagonal outline 24(GUI `1383:7786`, `text/primary-label`, Design Sync #205 — 옛 원형 → 버튼 대신) */}
              <Icon name="diagonal" size={24} />
            </Link>
          </div>
          {events.length === 0 ? (
            <Txt as="p" typography="bodyMd" color={colors.textSecondary} className={s.empty}>
              예정된 공연이 없어요.
            </Txt>
          ) : (
            <ul className={s.carousel}>
              {events.map((e) => (
                // 진행 중 · 시작 전이 아닌(끝난) 공연은 흐리게(#356 — 누를 수는 있다)
                <li
                  key={e.eventId}
                  className={`${s.carouselItem} ${e.displayStatus === 'PAST' ? s.pastItem : ''}`}
                  data-past={e.displayStatus === 'PAST' || undefined}
                >
                  <ConcertCard
                    href={eventHref(e.eventId)}
                    title={e.name ?? UNNAMED_EVENT}
                    date={concertCardDate(e.startAt)}
                    posterUrl={e.posterImageUrl}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* 두둥 소개(GUI `759:22549`) — 빈 카드(사용자 결정 2026-11-09). 내용·목적지가 정해지면 링크로 바꾼다 */}
        <section className={s.intro} aria-label="두둥 소개">
          <div className={s.introHead}>
            {/* PC 24/700(Ready `1974:64001` — `Heading/lg - emphasized`), 모바일 20 */}
            <Txt as="h2" typography="headingMdEmphasized" className={s.sectionTitle}>
              두둥 소개
            </Txt>
            {/* ↗ DS ic_diagonal outline 24(GUI `1383:7790`) — 🤖 Figma대로 그리되 누를 수 없음(목적지 없음) */}
            <Icon name="diagonal" size={24} />
          </div>
          <div className={s.introCard} aria-hidden />
        </section>

        <ScrollTopButton />
      </main>
      <LegalFooter />
    </>
  );
}
