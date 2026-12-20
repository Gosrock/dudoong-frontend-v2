'use client';

import Link from 'next/link';
import { useLayoutEffect, useRef } from 'react';

import type { NoticeAudience } from '@/api/notice/schema';
import { HeaderIconButton } from '@/ui/components/Header/Header';
import { useIsClient } from '@/ui/hooks/useIsClient';
import { Icon } from '@/ui/icons/Icon';
import { Container } from '@/ui/primitives/Container';
import { Txt } from '@/ui/primitives/Txt';
import { NOTICE_BANNER_ATTR, NOTICE_BANNER_MEASURED_VAR } from '@/ui/theme/bars';

import { type NoticeBannerView as BannerData, useNoticeBanner } from './model/useNoticeBanner';
import * as s from './NoticeBannerView.css';

/**
 * 셸 상단 배너 한 줄(P9c-V — 관객 셸 · 호스팅 셸이 헤더 바로 아래에 둔다). **디자인 없음**(design-requests Q44 기본안
 * "상단 배너 한 줄 + 닫기"). DS 토큰·컴포넌트로만: 회색 띠 / `update` 아이콘 · 제목 한 줄 말줄임(누르면 상세) · [닫기 ×].
 * 배너가 없거나(조회 중·실패 포함) 모두 닫았으면 아무것도 그리지 않는다.
 * 마운트 뒤에만 그린다 — 훅이 지금 시각(`new Date()`)과 이 브라우저의 닫기 기록을 읽어서, 셸(모든 화면)의 프리렌더에서 부르면
 * Cache Components가 막는다. 서버 HTML에는 빈 자리(높이 0)만 있다(배너는 조회 뒤에 끼어드는 것과 같다).
 *
 * 헤더 바로 아래 고정(사용자 요청 2026-12-20) — 배너가 그려지는 동안 잰 높이를 문서(`html`)의 `--notice-banner-measured`에 걸고
 * 닫히거나 사라지면 뗀다(→ 0). 셸 전체가 이 값을 `--notice-banner-h`로 읽어 자리 · `scroll-padding-top` · sticky `top`에 더한다(`belowBars`).
 */
export function NoticeBannerView({ audience }: { audience: NoticeAudience }) {
  const isClient = useIsClient();
  return <div className={s.slot}>{isClient ? <NoticeBanner audience={audience} /> : null}</div>;
}

function NoticeBanner({ audience }: { audience: NoticeAudience }) {
  const { banner, dismiss } = useNoticeBanner(audience);
  if (!banner) return null;
  return <Banner banner={banner} dismiss={dismiss} />;
}

function Banner({ banner, dismiss }: { banner: BannerData; dismiss: () => void }) {
  const ref = useBannerHeightVar();
  return (
    <aside
      ref={ref}
      aria-label="공지 배너"
      data-testid="notice-banner"
      {...{ [NOTICE_BANNER_ATTR]: '' }}
      className={s.bar}
    >
      <Container className={s.inner}>
        <Link href={banner.href} className={s.link}>
          <span className={s.icon} aria-hidden>
            <Icon name="update" />
          </span>
          <Txt typography="labelMd" lines={1} className={s.text}>
            {banner.title}
          </Txt>
        </Link>
        <HeaderIconButton
          aria-label="배너 닫기"
          icon={<Icon name="close" />}
          onClick={dismiss}
          className={s.close}
        />
      </Container>
    </aside>
  );
}

/**
 * 배너 높이를 문서에 알린다 — 그려지는 동안 `--notice-banner-measured`(px), 사라지면 뗀다. 글자 줄바꿈 · 폭 변화는 ResizeObserver로.
 * 페인트 전에 건다(`useLayoutEffect`) — effect면 배너가 끼어드는 첫 프레임에 자리가 0이라 fixed 배너가 본문 첫 줄을 덮었다가
 * 다음 프레임에 밀린다(tap-review #583). 마운트 뒤에만 그리는 컴포넌트라 서버 경고는 없다
 */
function useBannerHeightVar() {
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const root = document.documentElement.style;
    const measure = () => root.setProperty(NOTICE_BANNER_MEASURED_VAR, `${el.offsetHeight}px`);
    measure();
    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    resize?.observe(el);
    return () => {
      resize?.disconnect();
      root.removeProperty(NOTICE_BANNER_MEASURED_VAR);
    };
  }, []);
  return ref;
}
