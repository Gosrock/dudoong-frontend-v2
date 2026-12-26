import { globalStyle, style } from '@vanilla-extract/css';

import { media } from '@/ui/theme/breakpoints';
import { vars } from '@/ui/theme/tokens.css';
import { typographySpecs } from '@/ui/theme/typography.css';

/**
 * 취소된 공연 안내(GUI `취소 안내` `1912:3661` · 모바일 `1912:4466`, Design Sync #326 · #332) — #FEEDEC(`brand/accent-subtle`) ·
 * 모서리 20 · 패딩 16 · 간격 8. 자리 · 좌우 여백은 대시보드가 정한다(머리 묶음 안)
 */
// FIGMA-CUSTOM: 취소된 공연 안내(gui 1913:36515 "취소 안내") 화면이 직접 그린 분홍 상자 → 커스텀 EventCancelSection.css.ts. DS 후보(안내 상자)
export const canceledBox = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: vars.space[2],
  padding: vars.space[4],
  borderRadius: vars.radius[6],
  background: vars.color.brand.accentSubtle,
});

export const lines = style({ whiteSpace: 'pre-line', margin: 0 });
export const line = style({ display: 'inline' });

/** 상자 안 흰 버튼 — 높이 45 · 모서리 10 · 좌우 16, `Label/md - emphasized` 회색 글자(GUI `Button` 107×45) */
export const boxButton = style({
  selectors: {
    '&&': {
      height: 45,
      padding: `0 ${vars.space[4]}`,
      borderRadius: vars.radius[3],
      background: vars.color.background.normal,
      color: vars.color.text.secondaryLabel,
      textDecoration: 'none',
    },
  },
});

/**
 * 맨 아래 `공연 취소`(GUI `1912:3126` · `712:1646` PC 784 — 위 24 · 오른쪽 24 · 아래 40 · 왼쪽 24, 간격 8 / 모바일 `1913:37061` 위아래 24,
 * 간격 12). 위 선 #F7F7F6. 아이콘 칸 20(아이콘 16) + 글자 묶음(간격 4 — #404 2026-11-29, 옛 8)
 */
export const section = style({
  display: 'flex',
  gap: vars.space[3],
  padding: `${vars.space[5]} 0`,
  borderTop: `1px solid ${vars.color.surface.container}`,
  '@media': {
    [media.desktop]: {
      gap: vars.space[2],
      // 아래 40은 Figma 값 그대로 — `space[7]`은 PC에서 48로 커진다
      padding: `${vars.space[5]} ${vars.space[5]} 40px`,
    },
  },
});

export const sectionIcon = style({
  display: 'inline-flex',
  flexShrink: 0,
  width: 20,
  height: 20,
  alignItems: 'center',
  justifyContent: 'center',
});
globalStyle(`${sectionIcon} > svg`, { width: 16, height: 16 });

/** [공연 취소하기] 줄 — 위 8(GUI `공연 취소하기` 패딩 위 8) */
export const textButtonRow = style({ paddingTop: vars.space[2] });

export const textButton = style({
  padding: 0,
  border: 0,
  background: 'none',
  cursor: 'pointer',
  borderRadius: vars.radius[1],
  selectors: {
    '&:hover': { textDecoration: 'underline', textDecorationColor: vars.color.text.dangerLabel },
    '&:focus-visible': { outline: `2px solid ${vars.color.brand.primary}`, outlineOffset: 2 },
  },
});

/**
 * 확인 창 분홍 안내(GUI `안내` 432×64 — #FEEDEC · 모서리 12 · 패딩 12, `Body/md` 빨강). 제목과 같은 머리 묶음이라 창의 설명 자리에 넣는다 —
 * 제목 ↔ 안내 PC 4(`1912:3581` 헤더 간격 4 = 설명 `body` 간격) · 모바일 16(`1912:4413` 헤더 간격 16 = 설명 위 4 + 이 상자 위 12)
 */
// FIGMA-CUSTOM: 취소 확인 안내(gui 1913:36824 "안내") 화면이 직접 그린 분홍 상자 → 커스텀 EventCancelSection.css.ts. DS 후보(안내 상자)
export const warnBox = style({
  display: 'block',
  width: '100%',
  marginTop: vars.space[3],
  padding: vars.space[3],
  borderRadius: vars.radius[4],
  background: vars.color.brand.accentSubtle,
  textAlign: 'start',
  '@media': { [media.desktop]: { marginTop: 0 } },
});

/**
 * 취소 사유 칸 — 라벨 `Label/lg - emphasized` 16/700/140%(`1912:3581` · `1912:4413` "취소 사유" 16 · 줄 22.4, Q280 기본안 16 —
 * Field 라벨 기본은 18). 칸 높이는 글자에 맞춘다(Figma 한 줄 65 · 두 줄이면 늘어남 `1913:37303`) — `field-sizing`을 모르는 브라우저는 `rows` 2
 */
// FIGMA-CUSTOM: 취소 사유 라벨(gui 1912:3581 "취소 사유" 16) — Field 라벨(18)보다 작다. 화면 css로 덮음
export const reasonField = style({});
const reasonLabel = typographySpecs.labelLgEmphasized;
globalStyle(`${reasonField} label`, {
  fontSize: reasonLabel.size,
  lineHeight: reasonLabel.lineHeight,
  letterSpacing: reasonLabel.letterSpacing,
});
/** 라벨 ↔ `*` 2(`1913:36827` 간격 2) */
globalStyle(`${reasonField} label > span`, { marginInlineStart: 2 });
globalStyle(`${reasonField} textarea`, { fieldSizing: 'content' });
