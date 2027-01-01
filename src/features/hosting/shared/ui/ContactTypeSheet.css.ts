import { style } from '@vanilla-extract/css';

import { vars } from '@/ui/theme/tokens.css';

/** 줄 24 + 사이 24(`2783:110000`)를 누르는 높이 48로 — 제목 → 첫 줄 32는 위 12를 뺀 20(본문 기본 24에서 −4) */
export const list = style({ display: 'flex', flexDirection: 'column', marginTop: -4 });

export const option = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  width: '100%',
  height: 48,
  padding: 0,
  border: 'none',
  background: 'transparent',
  color: vars.color.text.primary,
  fontFamily: 'inherit',
  textAlign: 'left',
  cursor: 'pointer',
  selectors: {
    '&:focus-visible': { outline: `2px solid ${vars.color.brand.primary}`, outlineOffset: -2 },
  },
});

/** 고른 줄 ✓ 24 보라 */
export const check = style({ display: 'inline-flex', color: vars.color.brand.primary });
