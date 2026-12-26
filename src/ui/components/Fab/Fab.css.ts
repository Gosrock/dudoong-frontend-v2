import { style, styleVariants } from '@vanilla-extract/css';

import { vars } from '../../theme/tokens.css';

/**
 * Figma Button `Color=Primary, size=round`(`274:1244`) — 56 원형, 아이콘 24.
 * 2026-12-06 판(`2429839032906034019`): 채움이 검정 `text/primary` → **보라 `brand/Primary`**(#633ee7 `33:103`) · Hover #4b36c4(`33:104`) ·
 * Pressed #301891(`36:145`). Button Primary 상태 색과 같은 값이라 같은 토큰을 쓴다. Disabled `interaction/disabled-bg`(`650:1264`).
 * 옅은 판 `Color=Secondary`(`651:321`)는 `secondary` 변형(티켓탭 PC 입장 QR 좌우 넘김 `2322:89440`, 2026-12-13).
 */
export const fab = style({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  width: 56,
  height: 56,
  padding: 0,
  border: 'none',
  borderRadius: vars.radius.full,
  background: vars.color.brand.primary,
  color: vars.color.text.onBrand,
  cursor: 'pointer',
  transition: 'background-color 120ms ease',
  selectors: {
    '&:hover:not(:disabled)': { background: vars.color.brand.primaryHover },
    '&:active:not(:disabled)': { background: vars.color.brand.primaryPressed },
    '&:focus-visible': {
      outline: `2px solid ${vars.color.brand.primary}`,
      outlineOffset: 2,
    },
    '&:disabled': {
      cursor: 'not-allowed',
      background: vars.color.interaction.disabledBg,
      color: vars.color.interaction.disabledText,
    },
  },
});

/**
 * 색 변형. `brand`는 위 기본(DS round Primary — 보라).
 * FIGMA-CUSTOM: `dark` — 호스트 홈 · 호스트 공연 리스트 · 멤버 [+](gui `1452:40792` · `1423:2693` · `1418:39654` · `1418:39658`)가
 * DS round Primary 채움을 검정(#0a0a09 변수)으로 덮어쓴 것을 Figma대로(R1, 2026-12-06 DS가 보라로 바뀐 뒤에도 검정 그대로).
 * Normal은 화면 채움 #0a0a09 = `Background/dark`(전수조사 h10), 누름 색은 DS 12-06 전 round Primary(Hover `surface/inverse-hover` · Pressed `surface/inverse-pressed`).
 */
export const tone = styleVariants({
  brand: {},
  dark: {
    background: vars.color.background.dark,
    color: vars.color.text.inverse,
    selectors: {
      '&:hover:not(:disabled)': { background: vars.color.surface.inverseHover },
      '&:active:not(:disabled)': { background: vars.color.surface.inversePressed },
    },
  },
  /** DS round Secondary(`651:321`) — 옅은 회색 판(#F7F7F6 `surface/container`) · 검정 아이콘. 꺼짐은 위 기본(Disabled) */
  secondary: {
    background: vars.color.surface.container,
    color: vars.color.text.primary,
    selectors: {
      '&:hover:not(:disabled)': { background: vars.color.background.grey },
      '&:active:not(:disabled)': { background: vars.color.interaction.disabled },
    },
  },
});

/**
 * 화면 오른쪽 아래에 떠 있는 버튼(FAB · [+ 새 … 만들기])의 자리 — 아래 24 + 기기 안전 영역.
 * 떠 있는 버튼을 쓰는 화면은 본문 아래 여백을 `fabClearance`로 둔다 — 스크롤 끝에서 마지막 카드·문구를 가리지 않게
 * (스테이징 QA #92-8: 여백 80이 안전 영역(iPhone 34)을 빼고 계산돼 마지막 줄을 가렸다).
 */
export const fabBottom = `calc(${vars.space[5]} + env(safe-area-inset-bottom))`;

/**
 * FIGMA-CUSTOM: 호스트 홈 · 호스트 공연 리스트 · 멤버의 [+] 자리 — 화면 끝에서 오른쪽 21 · 아래 25(gui `1452:40792` · `1423:2693` · `1418:39654`
 * x313 y763). 토큰 스케일(16 · 24)에 없는 Figma 값 그대로
 */
export const fabCorner = { right: 21, bottom: 'calc(25px + env(safe-area-inset-bottom))' } as const;

/** 본문 아래 여백 = 버튼 아래 24 + 버튼 높이 + 틈 16 + 안전 영역. 버튼 높이별(DS Button md 46 · Fab/Button lg 56) */
export const fabClearance = {
  md: `calc(${vars.space[5]} + 46px + ${vars.space[4]} + env(safe-area-inset-bottom))`,
  lg: `calc(${vars.space[5]} + 56px + ${vars.space[4]} + env(safe-area-inset-bottom))`,
} as const;
