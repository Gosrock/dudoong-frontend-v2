import { style } from '@vanilla-extract/css';

import { vars } from '../../theme/tokens.css';

/** 면 모양은 `floatingSurface`(`theme/surface.css.ts`) — 여기는 Popover 고유 크기·여백만 */
export const content = style({
  maxWidth: `min(320px, calc(100vw - ${vars.space[4]} * 2))`,
  padding: vars.space[4],
  // 낮은 화면(가로로 눕힌 휴대폰)에서 판이 화면보다 길면 안에서 스크롤한다 — `modal`이면 바탕이 멈춰 아래를 볼 수 없다
  maxHeight: 'var(--radix-popover-content-available-height)',
  overflowY: 'auto',
  overscrollBehavior: 'contain',
});

export const arrow = style({ fill: vars.color.background.normal });
