import { style } from '@vanilla-extract/css';

import { vars } from '../../theme/tokens.css';

/** DS SortButton — 라벨 + chevron 12, 간격 4. 글자 버튼이라 바탕 · 테두리 없음 */
export const button = style({
  display: 'inline-flex',
  alignItems: 'center',
  gap: vars.space[1],
  flexShrink: 0,
  padding: 0,
  border: 0,
  background: 'transparent',
  color: vars.color.text.primaryLabel,
  cursor: 'pointer',
  borderRadius: vars.radius[1],
  selectors: {
    '&:focus-visible': { outline: `2px solid ${vars.color.brand.primary}`, outlineOffset: 2 },
  },
});
