import { globalStyle, style } from '@vanilla-extract/css';

import { TOP_BAR_HEIGHT } from '../../theme/bars';
import { vars } from '../../theme/tokens.css';
import { typography } from '../../theme/typography.css';

/**
 * 디자인 시스템 `Top bar_Host`(`538:4262`) — 1440×58, 좌우 24, 양끝 정렬, 흰 배경(`606:1921`),
 * 아래 선 1px #F7F7F6(`120:982` — Neutral 50 = `surface.container`).
 */
export const root = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: vars.space[5],
  width: '100%',
  height: TOP_BAR_HEIGHT,
  padding: `0 ${vars.space[5]}`,
  boxSizing: 'border-box',
  background: vars.color.background.normal,
  // 선이 안쪽 높이를 줄이지 않게 그림자로 — 로고 · 글자가 58의 가운데(29)에 온다
  boxShadow: `inset 0 -1px 0 ${vars.color.surface.container}`,
  color: vars.color.text.primaryLabel,
});

/** 로고 칸 + 글자 메뉴, 간격 24 */
export const start = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[5],
  height: '100%',
  minWidth: 0,
});

/** 로고 칸 — Figma 86×50 안에 폭 75 로고(GUI `1989:28341` — 메뉴 시작 134 = 24 + 86 + 24). 누르는 영역을 칸 크기로 둔다 */
export const logo = style({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 86,
  height: 50,
  color: vars.color.text.primaryLabel,
  borderRadius: vars.radius[2],
  selectors: {
    '&:focus-visible': { outline: `2px solid ${vars.color.brand.primary}`, outlineOffset: 2 },
  },
});

export const nav = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[5],
  height: '100%',
});

/** 메뉴 칸 높이 58(바 전체), 글자 Heading/sm-emphasized. 지금 있는 곳은 `text/primary-label`, 나머지는 `text/tertiary-label` */
export const navLink = style([
  typography.headingSmEmphasized,
  {
    display: 'inline-flex',
    alignItems: 'center',
    height: '100%',
    whiteSpace: 'nowrap',
    color: vars.color.text.tertiaryLabel,
    textDecoration: 'none',
    selectors: {
      '&[aria-current="page"]': { color: vars.color.text.primaryLabel },
      '&:hover': { color: vars.color.text.primaryLabel },
      '&:focus-visible': { outline: `2px solid ${vars.color.brand.primary}`, outlineOffset: -2 },
    },
  },
]);

/** 오른쪽 — 벨(40) + 간격 20 + 아바타 ▾(`538:4220` 간격 20 — 토큰에 없는 값 그대로, M-2 2026-11-08) */
export const end = style({
  display: 'flex',
  alignItems: 'center',
  gap: 20,
  flexShrink: 0,
});

export const iconButton = style({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  position: 'relative',
  width: 40,
  height: 40,
  padding: 0,
  border: 0,
  borderRadius: vars.radius.full,
  background: 'transparent',
  color: vars.color.text.primaryLabel,
  cursor: 'pointer',
  selectors: {
    '&:hover': { background: vars.color.surface.container },
    '&:focus-visible': { outline: `2px solid ${vars.color.brand.primary}`, outlineOffset: -2 },
  },
});

/** `plainNav` — 지금 있는 곳 표시 없이 모두 검정 */
globalStyle(`${nav}[data-plain] ${navLink}`, { color: vars.color.text.primaryLabel });
