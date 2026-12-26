import { style, styleVariants } from '@vanilla-extract/css';

import { firstRow, rowInline } from '../../theme/row-inset.css';
import { vars } from '../../theme/tokens.css';
import { typography } from '../../theme/typography.css';

/**
 * Figma list(`202:2034`) — 390×48, 패딩 12·24, 양끝 정렬.
 * 선: First는 아래, second-*는 위·아래, third는 없음.
 */
export const row = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: vars.space[4],
  width: '100%',
  minHeight: 48,
  margin: 0,
  padding: `${vars.space[3]} ${rowInline}`,
  boxSizing: 'border-box',
});

export const hierarchy = styleVariants({
  first: [firstRow, { borderBottom: `1px solid ${vars.color.surface.defaultBorder}` }],
  second: {
    borderTop: `1px solid ${vars.color.surface.defaultBorder}`,
    borderBottom: `1px solid ${vars.color.surface.defaultBorder}`,
  },
  third: {},
});

/**
 * 라벨. third는 `Label/md` 500 — DS `list` third 라벨이 `Label/md-emphasized` 700 → `Label/md` 500으로 바뀜
 * (GUI `[WEB] 공연결제` `1999:2832` · 모바일 `564:4156` 인스턴스가 덮어쓰지 않은 값, Design Sync #559 2026-12-20)
 */
export const label = styleVariants({
  first: [typography.labelLgEmphasized, { color: vars.color.text.primaryLabel }],
  second: [typography.labelMd, { color: vars.color.text.secondaryLabel }],
  third: [typography.labelMd, { color: vars.color.text.secondaryLabel }],
});

/** 값이 글자일 때. First는 보라(`text/brand-label`), 나머지는 회색 */
export const valueText = styleVariants({
  first: [typography.labelMd, { color: vars.color.text.brandLabel }],
  second: [typography.labelMd, { color: vars.color.text.secondaryLabel }],
  third: [typography.labelMd, { color: vars.color.text.secondary }],
});

/** 총액 줄(`total`) — 라벨 진한색 · 값 보라, 둘 다 `Label/lg-emphasized` 16/700(GUI `567:7913`) */
export const totalLabel = style([
  typography.labelLgEmphasized,
  { color: vars.color.text.primaryLabel },
]);
export const totalValue = style([
  typography.labelLgEmphasized,
  { color: vars.color.text.brandLabel },
]);

/** `valueEmphasized` — 같은 색, 글자만 `Label/md-emphasized` */
export const valueTextEmphasized = styleVariants({
  first: [typography.labelMdEmphasized, { color: vars.color.text.brandLabel }],
  second: [typography.labelMdEmphasized, { color: vars.color.text.secondaryLabel }],
  third: [typography.labelMdEmphasized, { color: vars.color.text.secondary }],
});

export const labelCell = style({ minWidth: 0, flexShrink: 0, margin: 0 });

export const value = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'flex-end',
  gap: vars.space[2],
  minWidth: 0,
  margin: 0,
  textAlign: 'right',
  overflowWrap: 'anywhere',
});

/** account의 "복사" 버튼 — Figma는 컴포넌트가 아닌 38×20, 모서리 6, 글자 10 */
export const copyButton = style([
  typography.labelXs,
  {
    // FIGMA-CUSTOM: 글자 10/600 · 모서리 6 · 좌우 10(테두리 1 포함)은 토큰에 없는 Figma 값 그대로(gui `I567:5653;202:2143`)
    fontSize: 10,
    fontWeight: 600,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    height: 20,
    padding: '0 9px',
    border: `1px solid ${vars.color.surface.defaultBorder}`,
    borderRadius: 6,
    background: vars.color.background.normal,
    color: vars.color.text.secondary,
    cursor: 'pointer',
    selectors: {
      '&:hover': { background: vars.color.surface.container },
      '&:focus-visible': { outline: `2px solid ${vars.color.brand.primary}`, outlineOffset: 2 },
    },
  },
]);
