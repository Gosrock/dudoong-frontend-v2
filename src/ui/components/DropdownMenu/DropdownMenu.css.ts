import { style } from '@vanilla-extract/css';

import { vars } from '../../theme/tokens.css';
import { typography, typographySpecs } from '../../theme/typography.css';

/**
 * GUI `958:20518` "dropdown open" 116폭(항목 100 + 좌우 8) — 면은 `theme/surface.css` `dropdownSurface`.
 * 안쪽 12 · 8은 테두리 1을 포함한 값(GUI `1422:918` 세 줄 높이 116)
 */
export const content = style({
  minWidth: 116,
  padding: `calc(${vars.space[3]} - 1px) calc(${vars.space[2]} - 1px)`,
});

/**
 * Figma dropdown item `284:1777`(GUI `958:20518` 안) — 28h · 안쪽 4 · 모서리 4 · Label/md(14·500).
 * 28h는 WCAG 2.5.8(24 이상)을 넘는다(2026-11-08 O19 — 옛 36h에서 Figma대로). hover · 키보드 이동 배경은 dropdown item selected의 surface.container.
 */
export const item = style([
  typography.labelMd,
  {
    display: 'flex',
    alignItems: 'center',
    gap: vars.space[2],
    minHeight: 28,
    padding: vars.space[1],
    borderRadius: vars.radius[1],
    color: vars.color.text.primary,
    cursor: 'pointer',
    outline: 'none',
    userSelect: 'none',
    selectors: {
      '&[data-highlighted]': { background: vars.color.surface.container },
      '&[data-selected="true"]': { background: vars.color.surface.container },
      '&[data-disabled]': { color: vars.color.interaction.disabledText, cursor: 'not-allowed' },
      '&[data-danger="true"]:not([data-disabled])': { color: vars.color.text.dangerLabel },
    },
  },
]);

/** `size="larger"` 면 — 안쪽 위아래 12 · 좌우 16, 항목 사이 8(GUI `1880:34018` `dropdown open` 132×234) */
export const contentLarger = style({
  minWidth: 132,
  gap: vars.space[2],
  padding: `${vars.space[3]} ${vars.space[4]}`,
});

/**
 * `size="larger"` 항목 — `Heading/sm`(16 · 500), 높이 29(안쪽 4). 글자 값을 직접 쓴다 — `typography.headingSm` 클래스는 `item`의
 * `typography.labelMd`와 특이도가 같아 typography.css.ts 정의 순서로 labelMd가 이긴다
 */
const larger = typographySpecs.headingSm;
export const itemLarger = style({
  minHeight: 29,
  fontSize: larger.size,
  fontWeight: larger.weight,
  lineHeight: larger.lineHeight,
  letterSpacing: larger.letterSpacing,
});

/** 고른 항목 ✓ 12 — 오른쪽 끝(정렬 SPACE_BETWEEN, design-system §3 I-h3) */
export const selectedMark = style({ display: 'inline-flex', marginLeft: 'auto' });

/**
 * `variant="card"` — GUI 상세정보 탭 메뉴(`1318:385`, #191): 흰 판 200 · 테두리 `surface/default-border` · 모서리 12 ·
 * 그림자 `drop shadow` · 안쪽 6 · 항목 사이 2. FIGMA-CUSTOM: 화면이 직접 그린 메뉴(DS `dropdown`과 다름 — 2단계 후보)
 */
export const cardContent = style({
  zIndex: vars.zIndex.popover,
  display: 'flex',
  flexDirection: 'column',
  gap: 2,
  minWidth: 200,
  padding: 6,
  background: vars.color.background.normal,
  color: vars.color.text.primary,
  border: `1px solid ${vars.color.surface.defaultBorder}`,
  borderRadius: vars.radius[4],
  boxShadow: vars.shadow.drop,
  outline: 'none',
});

/** 항목 37h — 위아래 9 · 좌우 10 · 아이콘 18 ↔ 글자 12 · `Label/lg`. 누름 · 키보드 이동 배경은 `surface.container`(Figma 첫 항목 모양) */
export const cardItem = style([
  typography.labelLg,
  {
    display: 'flex',
    alignItems: 'center',
    gap: vars.space[3],
    padding: '9px 10px',
    borderRadius: vars.radius[1],
    color: vars.color.text.primary,
    cursor: 'pointer',
    outline: 'none',
    userSelect: 'none',
    selectors: {
      '&[data-highlighted]': { background: vars.color.surface.container },
      '&[data-disabled]': { color: vars.color.interaction.disabledText, cursor: 'not-allowed' },
      '&[data-danger="true"]:not([data-disabled])': { color: vars.color.text.dangerLabel },
    },
  },
]);

/** 항목 사이 선 1 — `surface/default-border` */
export const cardSeparator = style({
  height: 1,
  background: vars.color.surface.defaultBorder,
});
