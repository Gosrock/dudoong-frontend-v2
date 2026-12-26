import { globalStyle, style } from '@vanilla-extract/css';

import { media } from '@/ui/theme/breakpoints';
import { insideBorder } from '@/ui/theme/inset';
import { vars } from '@/ui/theme/tokens.css';

/**
 * 정렬 라벨 줄(gui `1175:20349` — 위아래 10 · 좌우 24) + 구분선 묶음(`1175:21185`)의 위 4(선 1 포함) · 아래 4.
 * FIGMA-CUSTOM: 10은 토큰에 없는 Figma 값 그대로
 */
export const sortBar = style({
  display: 'flex',
  justifyContent: 'flex-end',
  padding: `10px ${vars.space[5]} calc(10px + ${insideBorder(vars.space[1])})`,
  borderBottom: `1px solid ${vars.color.surface.defaultBorder}`,
  marginBottom: vars.space[1],
  // PC(`2407:2359` "정렬" — 선 · 안쪽 여백 없이 오른쪽 끝)
  '@media': { [media.desktop]: { padding: 0, borderBottom: 'none', marginBottom: 0 } },
});

/** 호스트 행(gui `1175:21257` — 위아래 16 · 좌우 24). ♥가 아바타 기준으로 겹치도록 기준 상자 */
export const hostRow = style({
  position: 'relative',
  padding: `${vars.space[4]} ${vars.space[5]}`,
  // PC 카드(`2405:2439` — 안쪽 24, 테두리 · 모서리 16은 공용 `cardBox`)
  '@media': { [media.desktop]: { padding: vars.space[5] } },
});

/** 호스트 영역 링크 — 아바타 · 글자 · 배지(아바타와 글자 사이 16), 행 전체 */
export const hostLink = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[4],
  color: 'inherit',
  textDecoration: 'none',
  borderRadius: vars.radius[2],
  selectors: {
    '&:focus-visible': { outline: `2px solid ${vars.color.brand.primary}`, outlineOffset: 2 },
  },
});

/**
 * 관심 해제 ♥ — 그림은 24(gui `ic_favorite` filled, 채움 `brand/accent` #E84230)를 아바타 오른쪽 아래(왼쪽 44 · 위 36)에 두고,
 * 누르는 칸은 44로 넓힌다(그림 둘레 10씩 — 투명).
 */
export const heart = style({
  position: 'absolute',
  // 행 안쪽(좌 24 · 위 16) + 아바타 기준(44 · 36) − 누르는 칸 여백 10
  left: `calc(${vars.space[5]} + ${44 - 10}px)`,
  top: `calc(${vars.space[4]} + ${36 - 10}px)`,
  '@media': { [media.desktop]: { top: `calc(${vars.space[5]} + ${36 - 10}px)` } },
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 44,
  height: 44,
  padding: 0,
  border: 0,
  borderRadius: vars.radius.full,
  background: 'transparent',
  color: vars.color.brand.accent,
  cursor: 'pointer',
  selectors: {
    '&:disabled': { color: vars.color.interaction.disabled, cursor: 'default' },
    '&:focus-visible': { outline: `2px solid ${vars.color.brand.primary}`, outlineOffset: -8 },
  },
});

globalStyle(`${heart} svg path`, { fill: 'currentColor' });

// FIGMA-CUSTOM: D-n 배지 폭(gui 1175:21264 · 1175:21309 · 1175:21355 `tag_v2` small 62×22 고정 — "D-15" · "D-DAY" · "공연종료"가 같은 폭,
// 글자 가운데) DS tag_v2(글자 폭 + 좌우 8)를 덮어씀 → 화면대로 62. Ready 전수조사 2026-12-06(앱 ~38)
// PC(gui 2405:2452 · 2405:2482 · 2405:2497 large 61×25 고정, #724)는 "공연종료"가 좌우 12로는 61을 넘어 여백을 줄여 같은 폭으로
export const badge = style({
  minWidth: 62,
  justifyContent: 'center',
  flexShrink: 0,
  '@media': { [media.desktop]: { minWidth: 61 } },
  selectors: { 'span&': { '@media': { [media.desktop]: { paddingInline: vars.space[1] } } } },
});
