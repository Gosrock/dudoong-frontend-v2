import { globalStyle, style } from '@vanilla-extract/css';

import { media } from '../../theme/breakpoints';
import { vars } from '../../theme/tokens.css';
import { typography } from '../../theme/typography.css';
import { lineCompact, lineCompactMobile } from '../Input/Input.css';

/**
 * Figma Dropdown(`284:1737`): 44h, 모서리 8, 여백 위아래 12 · 왼쪽 12 · 오른쪽 8, 간격 4, 아이콘 `up-down` 24(회색 — 아래 `icon`).
 * 글자는 트리거 · 항목 모두 `Heading/sm` 16 · 500(DS 2027-01-01 판, Design Sync #806 — 옛 14).
 * 테두리 상자는 Input과 같은 `box`를 쓰고, 여기서는 트리거 차이만 덧붙인다.
 */
export const trigger = style([
  typography.headingSm,
  {
    justifyContent: 'space-between',
    gap: vars.space[1],
    paddingRight: vars.space[2],
    height: 44,
    textAlign: 'left',
    cursor: 'pointer',
    outline: 'none',
    selectors: {
      // Figma는 고르는 칸을 열거나 골라도 테두리가 그대로다(`1029:6056` · `1422:1160` · `2314:47440`) — 입력 칸(`box`)의 포커스 보라를
      // 되돌린다(에러 빨강은 그대로). 키보드 포커스는 테두리 대신 바깥 선으로 보인다
      '&:focus-within:not([data-invalid="true"])': {
        borderColor: vars.color.surface.defaultBorder,
      },
      '&:focus-visible': { outline: `2px solid ${vars.color.brand.primary}`, outlineOffset: 2 },
      // 마우스 · 터치로 고르면 Radix가 코드로 포커스를 돌려줘 `:focus-visible`이 붙는다 — 키보드로 왔을 때만 보인다(GUI `1029:4569` 회색 테두리만)
      '&[data-quiet-focus]:focus-visible': { outline: 'none' },
      '&:disabled': {
        cursor: 'not-allowed',
        background: vars.color.interaction.disabledBg,
        borderColor: vars.color.interaction.disabled,
        color: vars.color.interaction.disabledText,
      },
    },
  },
]);

export const value = style({
  flex: 1,
  minWidth: 0,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
  selectors: {
    // Radix가 placeholder를 보일 때 트리거에 data-placeholder를 단다
    [`[data-placeholder] > &[data-placeholder-tone="tertiary"]`]: {
      color: vars.color.text.tertiary,
    },
    [`[data-placeholder]:disabled > &`]: { color: vars.color.interaction.disabledText },
  },
});

/**
 * 아이콘 `ic_up-down` — 두 꺾쇠(DS 2026-12-06 판, Design Sync #421). 색은 DS가 원시 색 Neutral/400(#8e8d89, `VariableID:36:90`)에 직접 묶었다 —
 * 같은 값의 의미 색 `surface/strong-border`를 쓴다(🤖 2026-12-06). 비활성이면 글자와 같은 비활성 색
 */
export const icon = style({
  display: 'inline-flex',
  flexShrink: 0,
  color: vars.color.surface.strongBorder,
  selectors: { [`:disabled > &`]: { color: vars.color.interaction.disabledText } },
});

/**
 * 열린 목록. 면은 `theme/surface.css` `dropdownSurface`(DS `dropdown` — 안쪽 12/8 · 항목 사이 4 · 그림자 없음, GUI `1029:6014` ·
 * `1030:8703`, 2026-11-08 O20). 시트·모달 안에서도 위에 떠야 해서 modal보다 한 단계 위(popover).
 */
export const content = style({
  minWidth: 'var(--radix-select-trigger-width)',
  maxHeight: 'var(--radix-select-content-available-height)',
  overflow: 'hidden',
});

/** 항목 사이 4(Radix Viewport가 항목을 감싼다) */
export const viewport = style({ display: 'flex', flexDirection: 'column', gap: vars.space[1] });

/**
 * Figma dropdown item(`284:1777`): 36h(2026-10-31, 옛 28), 여백 4, 선택은 배경 `surface/container` + 모서리 4 + check 12.
 * 고른 항목은 글자 · ✓를 양 끝으로(`selected=true` 정렬 SPACE_BETWEEN — GUI `1029:6014` · `1007:4083`도 ✓가 오른쪽 끝, I-h3).
 * hover(키보드 이동 포함)와 disabled는 Figma에 없는 상태다(design-system §3).
 */
export const item = style([
  typography.headingSm,
  {
    display: 'flex',
    alignItems: 'center',
    gap: vars.space[1],
    minHeight: 36,
    padding: vars.space[1],
    borderRadius: vars.radius[1],
    color: vars.color.text.primary,
    cursor: 'pointer',
    outline: 'none',
    userSelect: 'none',
    selectors: {
      '&[data-state="checked"]': { background: vars.color.surface.container },
      '&[data-highlighted]': { background: vars.color.background.grey },
      // 열면 Radix가 고른 줄을 바로 가리킨다 — 고른 줄은 가리켜도 Figma 선택 색 그대로(`284:1777` · `318:5793`)
      '&[data-state="checked"][data-highlighted]': { background: vars.color.surface.container },
      '&[data-disabled]': {
        color: vars.color.interaction.disabledText,
        cursor: 'not-allowed',
        background: 'transparent',
      },
    },
  },
]);

/** ✓를 항목 오른쪽 끝으로(DS `selected=true` SPACE_BETWEEN) */
export const itemIndicator = style({ display: 'inline-flex', flexShrink: 0, marginLeft: 'auto' });

/**
 * 밑줄 모양(`look="lineCompact"`, DS `dropdown2` `1253:2028`) — 높이 42(#834) · 아래 선 1 · 오른쪽 8 · `ic_chevron-down` 20(보조색)
 */
const lineTrigger = { height: 42, borderBottomWidth: 1, paddingRight: vars.space[2] };
const lineChevron = { width: 20, height: 20, color: vars.color.text.secondary };
globalStyle(`${lineCompact} > ${trigger}${trigger}`, lineTrigger);
globalStyle(`${icon}[data-look="lineCompact"] > svg`, lineChevron);

/** `lineCompactMobile` — 1024 아래만 위 모양. 읽기 전용(Disabled)은 회색 채움 없이 글자만 흐리게(🤖 시안 없음) */
globalStyle(`${lineCompactMobile} > ${trigger}${trigger}`, {
  '@media': { [media.belowDesktop]: lineTrigger },
});
globalStyle(`${lineCompactMobile} > ${trigger}${trigger}:disabled`, {
  '@media': { [media.belowDesktop]: { background: vars.color.background.normal } },
});
export const mobileIcon = style({
  ...lineChevron,
  '@media': { [media.desktop]: { display: 'none' } },
});
/** `mobileChevron` — 네모 칸의 모바일 ⌄ 24(회색은 `icon` 그대로) */
export const boxMobileIcon = style({ '@media': { [media.desktop]: { display: 'none' } } });
export const desktopIcon = style({
  '@media': { [media.belowDesktop]: { display: 'none' } },
});
