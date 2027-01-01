import { createVar, fallbackVar, globalStyle, style } from '@vanilla-extract/css';

import { activeMarker } from '../../hooks/activity-marker';
import { media } from '../../theme/breakpoints';
import { vars } from '../../theme/tokens.css';
import { typography } from '../../theme/typography.css';
import { fabClearance } from '../Fab/Fab.css';
import { FAB_ATTR, FAB_HIDDEN_ATTR } from '../Fab/fab-attrs';
import { TOAST_BOTTOM_ATTR, TOAST_BOTTOMS, TOAST_NARROW_ATTR } from './toast-attrs';

/**
 * Figma Toast popup `303:2665` — 358×54, 모서리 12(Space/3 → radius 4), 안쪽 16, 흰 배경,
 * 테두리 1px(Neutral 400 = surface.strongBorder), 그림자 drop, Body/lg 가운데 정렬. 아이콘·액션 없음.
 */
export const toast = style([
  typography.bodyLg,
  {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    minHeight: 54,
    // 안쪽 16은 테두리 1을 포함한 값 — 한 줄일 때 높이 54
    padding: `calc(${vars.space[4]} - 1px)`,
    borderRadius: vars.radius[4],
    border: `1px solid ${vars.color.surface.strongBorder}`,
    background: vars.color.background.normal,
    color: vars.color.text.primary,
    boxShadow: vars.shadow.drop,
    textAlign: 'center',
  },
]);

export const title = style({ width: '100%' });

/**
 * 경고 토스트(GUI 공연 상세 "다른 티켓 선택" `759:22289`): 연한 빨강 `status/warning-subtle` #feedec · 빨강 `status/warning` #e84230 ·
 * 제목 `Heading/sm - emphasized` 16/700 · 설명 `Label/sm` 12/500 · 사이 8 · 안쪽 16 · 모서리 16 · 테두리 없음 · 그림자 drop · 왼쪽 정렬.
 * `toast` 다음에 둬야 이긴다
 */
export const danger = style([
  typography.headingSmEmphasized,
  {
    justifyContent: 'flex-start',
    padding: vars.space[4],
    borderRadius: vars.radius[5],
    border: 'none',
    background: vars.color.status.warningSubtle,
    color: vars.color.status.warning,
    textAlign: 'left',
    // 같은 무게의 `toast`(Body/lg)가 뒤에 정의돼 글자 무게 · 줄 높이를 덮는다 — 제목 값을 직접 둔다
    fontWeight: 700,
    lineHeight: '130%',
    letterSpacing: '-0.04em',
  },
]);

/** 토스트 둘째 줄(`description`) — `Label/sm` */
export const description = style([typography.labelSm, { width: '100%', marginTop: vars.space[2] }]);

/**
 * 토스트 자리(I-h2, GUI `958:20841` · `975:8897`). 화면 쪽이 `:root`에 값을 주면 바뀌고, 없으면 아래 기본값.
 * - `bottom` — 화면 아래에서 토스트까지(sonner `offset`·`mobileOffset`의 bottom에 넣는다)
 * - `shiftX` — PC에서 가운데를 옮기는 양. 호스팅 공연 화면은 사이드바 268의 절반(본문 영역 가운데)
 * - `width` — 토스트 폭(601~ — sonner `--width`), `mobileInset` — 600 이하 좌우 여백(폭 = 화면 − 둘)
 */
export const toastPosition = {
  bottom: createVar(),
  mobileBottom: createVar(),
  shiftX: createVar(),
  width: createVar(),
  mobileInset: createVar(),
};

/** DS `Toast popup` `303:2665` 358 — 모바일 390에서 좌우 16 */
export const toastWidth = fallbackVar(toastPosition.width, '358px');
const mobileInset = fallbackVar(toastPosition.mobileInset, '16px');

/**
 * 위 자리(`position: 'top'`) — GUI `908:21508`에서 토스트가 화면 위 140(상태 바 47 빼면 93 — 머리 64 아래 29). 토큰에 없는 값 그대로
 */
const TOP = '93px';

/**
 * 머리 바로 아래(`position: 'underHeader'`) — 공연을 만든 직후 모바일(GUI `298:2617`, Design Sync #830): 상태 바 아래 56 + 안쪽 10 = 66.
 * 자리(sonner `offset`)는 목록 전체에 하나라 이 토스트만 위로 당긴다
 */
export const underHeader = style({ marginTop: `calc(66px - ${TOP})` });

/** 머리 아래 끝에 걸침(`position: 'onHeader'`) — 호스트 멤버 모바일(GUI `1422:1164` · `1452:56710` 등 6장, 화면 위 103 − 상태 바 47 = 56) */
export const onHeader = style({ marginTop: `calc(56px - ${TOP})` });

/** 기본 자리 — PC 화면 아래에서 48(GUI `1496:10576` · `1029:5720`), 600 이하 16 */
export const toastOffset = { bottom: fallbackVar(toastPosition.bottom, vars.space[7]), top: TOP };
export const toastMobileOffset = {
  bottom: fallbackVar(toastPosition.mobileBottom, '16px'),
  top: TOP,
  left: mobileInset,
  right: mobileInset,
};

/**
 * FIGMA-CUSTOM: 호스트 홈 토스트 342 · 모바일 좌우 24 — Ready(`1522:35609`)가 DS `Toast popup` 358을 342로 덮어씀(R1 화면대로, 2026-12-06).
 * 멤버 화면은 Design Sync #568(2026-12-20, `1422:1164` · `1422:1419` 342 → 358)로 DS 358로 돌렸다 — 표시를 두지 않는다.
 * 다른 Ready(대시보드 `1913:46871` · 상세 정보 `1336:1131` · 티켓 `958:20841` 등)는 DS 358 그대로라 화면이 표시(`TOAST_NARROW_ATTR`)를 단다.
 */
globalStyle(`:root:has(${activeMarker(TOAST_NARROW_ATTR)})`, {
  vars: {
    [toastPosition.width]: '342px',
    [toastPosition.mobileInset]: vars.space[5],
  },
});

/**
 * 모바일(~1023)에 FAB가 떠 있으면 토스트를 FAB 위 16으로(GUI `958:20841` — FAB 위 16).
 * 숨은 Activity 화면의 FAB와 숨겨 둔 FAB(`data-fab-hidden` — 맨 위로 버튼이 스크롤 전)는 빼고 본다(patterns §6).
 * PC는 FAB가 오른쪽 끝이라 겹치지 않는다(GUI `975:8897` — 토스트가 FAB 위로 올라가지 않음).
 */
globalStyle(`:root:has(${activeMarker(FAB_ATTR)}:not([${FAB_HIDDEN_ATTR}]))`, {
  '@media': {
    'screen and (max-width: 1023.98px)': {
      vars: {
        [toastPosition.bottom]: fabClearance.lg,
        [toastPosition.mobileBottom]: fabClearance.lg,
      },
    },
  },
});

/**
 * 모바일(~1023) 토스트 높이를 화면이 정한 경우(`ToastBottomArea`) — FIGMA-CUSTOM: Ready 화면마다 화면 아래에서의 거리가 다르다.
 * FAB 규칙과 특이도가 같아 뒤에 둬야 이긴다
 */
for (const bottom of TOAST_BOTTOMS) {
  globalStyle(`:root:has(${activeMarker(TOAST_BOTTOM_ATTR)}[${TOAST_BOTTOM_ATTR}="${bottom}"])`, {
    '@media': {
      'screen and (max-width: 1023.98px)': {
        vars: {
          [toastPosition.bottom]: `${bottom}px`,
          [toastPosition.mobileBottom]: `${bottom}px`,
        },
      },
    },
  });
}

/**
 * PC 가운데 정렬 — sonner는 `left: 50%; translateX(-50%)`. `shiftX`만큼 옮긴다(기본 0 — 관객 · 사이드바 없는 화면은 그대로).
 * sonner 규칙(속성 선택자 2개)보다 구체적이게 `:root`를 붙인다.
 */
globalStyle(':root [data-sonner-toaster][data-x-position="center"]', {
  '@media': {
    [media.desktop]: { left: `calc(50% + ${fallbackVar(toastPosition.shiftX, '0px')})` },
  },
});
