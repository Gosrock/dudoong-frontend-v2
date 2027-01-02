import { createVar, style } from '@vanilla-extract/css';

import { insideBorder } from '../../theme/inset';
import { vars } from '../../theme/tokens.css';
import { typography } from '../../theme/typography.css';

/**
 * GUI 태그 버튼(기본 정보 `748:33451` · `748:34006` 태그 칸): 33h, 최소 폭 78, 모서리 8, 여백 8·16, 14 Medium, 테두리 `surface/default-border`
 * (Design Sync #894 · #895 — 옛 40h · 모서리 4).
 * 선택은 배경 `Background/dark` + 글자 `text/inverse`(검정 채움). 디자인 시스템 컴포넌트는 아니다.
 */
export const chip = style([
  typography.labelMd,
  {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    // 짧은 이름(세 글자 이하)은 78로 맞춘다(gui `748:33351` 외 기본 정보 6개 프레임)
    minWidth: 78,
    height: 33,
    padding: `0 ${insideBorder(vars.space[4])}`,
    border: `1px solid ${vars.color.surface.defaultBorder}`,
    borderRadius: vars.radius[2],
    background: vars.color.background.normal,
    color: vars.color.text.primary,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    transition: 'background-color 120ms ease, color 120ms ease',
    selectors: {
      '&:hover:not(:disabled):not([aria-disabled="true"]):not([aria-pressed="true"])': {
        background: vars.color.surface.container,
      },
      '&[aria-pressed="true"]': {
        background: vars.color.background.dark,
        borderColor: vars.color.background.dark,
        color: vars.color.text.inverse,
      },
      '&:focus-visible': { outline: `2px solid ${vars.color.brand.primary}`, outlineOffset: 2 },
      '&:disabled, &[aria-disabled="true"]': {
        cursor: 'not-allowed',
        color: vars.color.interaction.disabledText,
      },
      '&:disabled': { background: vars.color.interaction.disabledBg },
    },
  },
]);

export const columns = createVar();

/** GUI는 4열 고정 폭 78, 칸 · 줄 사이 10(`748:33526` · `748:33535` 값 그대로 — M-2 2026-11-08) → 열 수만 받고 칸을 똑같이 나눈다 */
export const grid = style({
  display: 'grid',
  gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
  gap: 10,
  width: '100%',
});

export const wrap = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: vars.space[2],
});
