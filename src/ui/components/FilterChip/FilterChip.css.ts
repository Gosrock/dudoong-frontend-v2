import { style } from '@vanilla-extract/css';

import { insideBorder } from '../../theme/inset';
import { vars } from '../../theme/tokens.css';
import { typography } from '../../theme/typography.css';

/**
 * Figma Filter Chip(`121:1420`) — 32h, 패딩 6·12, 모서리 8, 테두리 `surface/default-border`.
 * 선택은 숫자 Badge(오른쪽 위로 10 넘침)가 붙는 것뿐이고, 열림은 chevron이 위로 바뀌는 것뿐이다.
 */
export const root = style([
  typography.labelSm,
  {
    position: 'relative',
    display: 'inline-flex',
    alignItems: 'center',
    gap: vars.space[1],
    height: 32,
    padding: `0 ${insideBorder(vars.space[3])}`,
    border: `1px solid ${vars.color.surface.defaultBorder}`,
    borderRadius: vars.radius[2],
    background: vars.color.background.normal,
    color: vars.color.text.primaryLabel,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    selectors: {
      '&:hover:not(:disabled)': { background: vars.color.surface.container },
      '&:focus-visible': { outline: `2px solid ${vars.color.brand.primary}`, outlineOffset: 2 },
      '&:disabled': { cursor: 'not-allowed', color: vars.color.interaction.disabledText },
    },
  },
]);

export const chevron = style({
  display: 'inline-flex',
  transition: 'transform 120ms ease',
  selectors: {
    [`${root}[aria-expanded="true"] &`]: { transform: 'rotate(180deg)' },
  },
});

export const badge = style({ position: 'absolute', top: -10, right: -10 });

/**
 * 개수 — Figma는 글자 상자 폭을 올림해(숫자 7.1 → 8) 칩이 1 넓다(gui `1026:4519` 80 · `1026:4520` 78). 칩이 이어지면 뒤로 갈수록 쌓여
 * 숫자 뒤에 1을 둔다
 */
export const countNumber = style({ paddingRight: 1 });

/** 개수형(#61) — 고른 칩은 테두리 검정(`text/primary-label`) */
export const count = style({
  selectors: {
    '&[data-selected="true"]': { borderColor: vars.color.text.primaryLabel },
  },
});
