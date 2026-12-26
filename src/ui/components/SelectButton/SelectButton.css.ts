import { style, styleVariants } from '@vanilla-extract/css';

import { insideBorder } from '../../theme/inset';
import { vars } from '../../theme/tokens.css';
import { typography } from '../../theme/typography.css';

export const group = style({ display: 'flex', width: '100%' });

/** 버튼 사이 — `sm` 8(옵션 답 `567:9745`) · `md` 16(결제방식 `1952:48501`) */
export const gap = styleVariants({ sm: { gap: vars.space[2] }, md: { gap: vars.space[4] } });

/**
 * GUI 로컬 `Check Button`(`567:7982`): 40h, 모서리 10, 여백 10·16, 14 Medium.
 * Default는 테두리 `surface/default-border` + 글자 `text/primary`, selected는 테두리 `brand/primary` + 글자 `text/brand-label`.
 * disabled는 Figma에 없어 Button disabled와 같은 색.
 */
export const item = style([
  typography.labelMd,
  {
    flex: '1 1 0',
    minWidth: 0,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: 40,
    padding: `0 ${insideBorder(vars.space[4])}`,
    border: `1px solid ${vars.color.surface.defaultBorder}`,
    borderRadius: vars.radius[3],
    background: vars.color.background.normal,
    color: vars.color.text.primary,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    transition: 'border-color 120ms ease, color 120ms ease',
    selectors: {
      '&:hover:not(:disabled)': { background: vars.color.surface.container },
      '&[data-state="checked"]': {
        borderColor: vars.color.brand.primary,
        color: vars.color.text.brandLabel,
      },
      '&:focus-visible': { outline: `2px solid ${vars.color.brand.primary}`, outlineOffset: 2 },
      '&:disabled': {
        cursor: 'not-allowed',
        background: vars.color.interaction.disabledBg,
        borderColor: vars.color.interaction.disabled,
        color: vars.color.interaction.disabledText,
      },
      // 읽기 전용(`readOnly`) — 고른 버튼은 selected(보라), 나머지는 Default 모양 그대로(GUI 주문상세 `2360:8369` · `2360:8370`).
      // 누를 것이 없으니 손가락 모양 · hover만 푼다
      [`${group}[data-readonly] &`]: { cursor: 'default' },
      [`${group}[data-readonly] &:disabled`]: {
        background: vars.color.background.normal,
        borderColor: vars.color.surface.defaultBorder,
        color: vars.color.text.primary,
      },
      [`${group}[data-readonly] &:hover:not(:disabled)`]: {
        background: vars.color.background.normal,
      },
    },
  },
]);
