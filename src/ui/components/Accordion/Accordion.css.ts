import { style } from '@vanilla-extract/css';

import { insideBorder } from '../../theme/inset';
import { rowInline } from '../../theme/row-inset.css';
import { vars } from '../../theme/tokens.css';
import { typography } from '../../theme/typography.css';
import { hierarchy } from '../InfoRow/InfoRow.css';

export const root = style({});

const firstRow = hierarchy.first;

/** Figma list `second-closed`·`second-open` 행을 트리거로 쓴다(InfoRow second와 같은 치수) */
export const trigger = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: vars.space[4],
  width: '100%',
  minHeight: 48,
  padding: `${insideBorder(vars.space[3])} ${rowInline}`,
  border: 'none',
  borderTop: `1px solid ${vars.color.surface.defaultBorder}`,
  borderBottom: `1px solid ${vars.color.surface.defaultBorder}`,
  background: vars.color.background.normal,
  color: vars.color.text.secondaryLabel,
  textAlign: 'left',
  cursor: 'pointer',
  selectors: {
    '&:focus-visible': { outline: `2px solid ${vars.color.brand.primary}`, outlineOffset: -2 },
    '&:disabled': { cursor: 'not-allowed', color: vars.color.interaction.disabledText },
    // 맞닿은 줄은 선 하나를 나눠 쓴다 — 위 줄(First 제목 줄 · 접힌 아코디언)이 아래 선을 이미 그렸으면 위 선을 비운다.
    // 줄 간격은 Figma 그대로 48(`567:3469` → `567:3471` → `567:4670` → `567:5159`)
    [`${root}[data-state="closed"] + ${root} > &, ${firstRow} + ${root} > &`]: {
      borderTopColor: 'transparent',
    },
  },
});

export const label = style([typography.labelMd, { minWidth: 0 }]);

export const end = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[2],
  flexShrink: 0,
});

export const meta = style([typography.labelMd]);

export const chevron = style({
  display: 'inline-flex',
  transition: 'transform 150ms ease',
  selectors: {
    [`${trigger}[data-state="open"] &`]: { transform: 'rotate(180deg)' },
  },
});

export const content = style({ overflow: 'hidden' });
