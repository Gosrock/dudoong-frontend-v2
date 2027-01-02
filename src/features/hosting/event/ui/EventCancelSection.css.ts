import { globalStyle, style } from '@vanilla-extract/css';

import { media } from '@/ui/theme/breakpoints';
import { desktopText } from '@/ui/theme/text-style';
import { vars } from '@/ui/theme/tokens.css';
import { typographySpecs } from '@/ui/theme/typography.css';

/**
 * 취소된 공연 안내(GUI `취소 안내` `1912:3661` · 모바일 `1912:4466`, Design Sync #326 · #332) — #FEEDEC(`brand/accent-subtle`) ·
 * 모서리 20 · 패딩 16(모바일 위만 24) · 간격 8. 자리 · 좌우 여백은 대시보드가 정한다(머리 묶음 안)
 */
// FIGMA-CUSTOM: 취소된 공연 안내(gui 1913:36515 "취소 안내") 화면이 직접 그린 분홍 상자 → 커스텀 EventCancelSection.css.ts. DS 후보(안내 상자)
export const canceledBox = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: vars.space[2],
  padding: `${vars.space[5]} ${vars.space[4]} ${vars.space[4]}`,
  borderRadius: vars.radius[6],
  background: vars.color.brand.accentSubtle,
  '@media': { [media.desktop]: { paddingTop: vars.space[4] } },
});

/** 날짜 · 사유 — 모바일 `Body/md`(`1912:4466`) / PC `Label/md`(`1912:3661`) */
export const canceledFacts = style(desktopText('labelMd'));

/** 상자 안 버튼 줄 — 결과 ↔ 버튼 모바일 12(간격 8 + 4) · PC 8 */
export const boxAction = style({
  paddingTop: vars.space[1],
  '@media': { [media.desktop]: { paddingTop: 0 } },
});

export const lines = style({ whiteSpace: 'pre-line', margin: 0 });
export const line = style({ display: 'inline' });

/** 상자 안 흰 버튼 — DS Button medium 그대로(높이 · 글자), 면만 흰색 + 회색 글자(`1912:4037` · `1912:3661`) */
export const boxButton = style({
  selectors: {
    '&&': {
      padding: `0 ${vars.space[4]}`,
      borderRadius: vars.radius[3],
      background: vars.color.background.normal,
      color: vars.color.text.secondaryLabel,
      textDecoration: 'none',
    },
  },
});

/**
 * 맨 아래 `공연 취소` 자리(칸 안은 `DashboardNotice`) — PC(`712:1646` · `1912:3126`) 위 24 · 좌우 24 · 아래 40, 위 선 #F7F7F6 /
 * 모바일(`669:2787` · `1913:37061`) 위 4 · 아래 24 · 본문 묶음 안 좌우 4(→ 화면 36), 선 없음
 */
export const section = style({
  padding: `${vars.space[1]} ${vars.space[1]} ${vars.space[5]}`,
  '@media': {
    [media.desktop]: {
      // 아래 40은 Figma 값 그대로 — `space[7]`은 PC에서 48로 커진다
      padding: `${vars.space[5]} ${vars.space[5]} 40px`,
      borderTop: `1px solid ${vars.color.surface.container}`,
    },
  },
});

/** 확인 체크 줄 — 모바일만 좌우 8(`1912:4413`) */
export const checkRow = style({
  paddingInline: vars.space[2],
  '@media': { [media.desktop]: { paddingInline: 0 } },
});

/** 확인 체크 글자 — 모바일 `Label/lg/medium`(`1912:4413`) / PC `Label/md`(`1912:3581`) */
export const checkLabel = style(desktopText('labelMd'));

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
