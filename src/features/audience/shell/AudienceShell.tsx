'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';

import { LoginRequiredLink } from '@/features/shared/auth/LoginRequiredLink';
import { NoticeBannerView } from '@/features/shared/notice/NoticeBannerView';
import { useShellMenu } from '@/features/shared/shell/model/useShellMenu';
import { barSpace } from '@/features/shared/shell/shell.css';
import { ShellMenuButton } from '@/features/shared/shell/ShellMenuButton';
import { ShellAccountMenu, ShellBell, ShellRetry } from '@/features/shared/shell/ShellParts';
import { button } from '@/ui/components/Button/Button.css';
import { Header } from '@/ui/components/Header/Header';
import { TopBar, TopBarIconLink } from '@/ui/components/TopBar/TopBar';
import { Icon } from '@/ui/icons/Icon';

import * as s from './AudienceShell.css';

/**
 * PC 상단 바 글자 메뉴 — Ready `1970:1939` · `1989:28064` 등: 관객 화면은 "공연 둘러보기"가 지금 섹션(검정), "공연 준비하기"는 회색
 * (`text/tertiary-label`). 공연홈만 둘 다 검정(`1960:2475` — 홈이 `PLAIN_NAV_ATTR`를 둔다). 경로를 읽지 않는다(아래 셸 설명).
 * 검정은 CSS로만 칠한다(`AudienceShell.css`의 `a[href="/events"]` 규칙) — `active`(`aria-current="page"`)를 주면 `/events`가 아닌
 * 주문내역 · 공지 등에서도 "현재 페이지"로 읽힌다(tap-review #430).
 * 공개 호스트 홈 · 초대 수락도 관객 화면이라 같은 상단 바(Q272 기본안 🤖 — Figma는 `Top bar_Host` "공연 준비하기" 활성으로 그림).
 * 익명이 "공연 준비하기"를 누르면 호스팅 게이트가 로그인으로 보낸다
 */
const NAV = [
  { key: 'browse', label: '공연 둘러보기', href: '/events' },
  { key: 'hosting', label: '공연 준비하기', href: '/hosting' },
];

/**
 * 관객 셸(plan P4s V — 와이어 근거, design-workflow §3). 서버와 브라우저가 같은 DOM을 그리고 CSS가 하나만 보인다(patterns §1):
 * - 1024 미만: 로고 헤더(와이어 `128:738` — ☰ · 로고 · 검색 · 티켓) + 햄버거 드로어
 * - 1024 이상: PC 상단 바(GUI Ready `1960:2475` 로그인 후 · `1974:63985` 로그인 전 — 로고 · 글자 메뉴 · 검색 · 🔔 + 아바타 ▾ / [로그인]).
 *   🔔는 Ready대로(Q54 닫음 — 모바일 `ShellBell`과 같은 값 · 빨간 점). 🔍는 Ready에 없지만 공연 리스트로 가는 길이라 남긴다(Q272 기본안 🤖)
 *
 * 하위 화면(주문내역 등)은 페이지가 `AudienceSubHeader`(뒤로가기 + 제목)를 두면 로고 헤더가 숨는다(CSS `:has`).
 * 공연 리스트는 `NO_SEARCH_ATTR`를 두어 검색 아이콘을 숨긴다 — 선택자가 아이콘의 `href`·`aria-label`("공연 검색")을 쓴다.
 * 경로를 읽지 않고, children 위에 Suspense를 두지 않는다 — `(public)` 404 상태 코드 유지(tech-decisions §2).
 */
export function AudienceShell({ children }: { children: ReactNode }) {
  return (
    <div className={s.root}>
      {/* 고정 상단 바(로고 헤더 · 하위 화면 헤더 · PC 상단 바 — 모두 fixed)의 자리. 이슈 #95 */}
      <div className={barSpace} aria-hidden />
      <div className={s.mobileHeader}>
        <Header
          logo="audience"
          // 로고를 누르면 홈 — PC 상단 바와 같은 "/"(사용자 요청 2026-11-08)
          logoHref="/"
          linkAs={Link}
          // 로고는 화면 제목이 아니다 — 글자 없는 h1이 되어 페이지마다 h1이 둘이 된다(P14 접근성)
          titleAs="div"
          leading={<ShellMenuButton noticesHref="/notices" />}
          trailing={
            <>
              <TopBarIconLink
                linkAs={Link}
                href="/events"
                aria-label="공연 검색"
                icon={<Icon name="search" />}
              />
              <TopBarIconLink
                linkAs={Link}
                href="/tickets"
                aria-label="티켓"
                icon={<Icon name="ticket" />}
              />
            </>
          }
        />
      </div>
      <TopBar
        className={s.desktopOnly}
        linkAs={Link}
        logoHref="/"
        nav={NAV}
        trailing={
          <>
            <TopBarIconLink
              linkAs={Link}
              href="/events"
              aria-label="공연 검색"
              icon={<Icon name="search" />}
            />
            <AudienceAccount />
          </>
        }
      />
      {/* 서비스 공지 상단 배너 한 줄(P9c-V) — 고정 바 아래 흐름 안. 스크롤하면 바 밑으로 사라진다(이슈 #95 — 바가 fixed라 위에 두면 가려진다) */}
      <NoticeBannerView audience="USER" />
      <div className={s.body}>{children}</div>
    </div>
  );
}

/** PC 오른쪽 끝 — 세션이면 🔔 + 아바타 ▾(간격 20 — `TopBar` 오른쪽 슬롯), 익명이면 [로그인]만(`1974:63985` — 벨 없음), 확인 중이면 같은 높이의 빈 자리 */
function AudienceAccount() {
  const state = useShellMenu();
  if (state.status === 'error') return <ShellRetry state={state} />;
  if (state.status === 'pending') return <span className={s.accountPending} aria-hidden />;
  if (state.menu.kind === 'anonymous') {
    // 셸은 레이아웃이라 이동해도 다시 그려지지 않는다 — `menu.login.href`는 처음 그린 주소로 굳으므로
    // 누를 때 주소를 다시 읽는 `LoginRequiredLink`로 간다(라우트 tap-review 2026-12-12)
    return (
      <LoginRequiredLink className={button({ variant: 'secondary', size: 'sm' })}>
        로그인
      </LoginRequiredLink>
    );
  }
  return (
    <>
      <ShellBell state={state} />
      <ShellAccountMenu menu={state.menu} state={state} noticesHref="/notices" />
    </>
  );
}
