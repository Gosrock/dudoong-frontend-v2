import { globalStyle, style } from '@vanilla-extract/css';

import { media } from '@/ui/theme/breakpoints';
import { vars } from '@/ui/theme/tokens.css';
import { typographySpecs } from '@/ui/theme/typography.css';

const desktopText = (spec: {
  size: number;
  weight: number;
  lineHeight: string;
  letterSpacing: string;
}) => ({
  fontSize: spec.size,
  fontWeight: spec.weight,
  lineHeight: spec.lineHeight,
  letterSpacing: spec.letterSpacing,
});

/**
 * 포스터 상자 — DS `example poster` mobile 94×133(GUI `1047:32364`). 서버 포스터가 없으면 `surface.imageBg`(Q26 기본안).
 * PC 프레임이 없어 PC는 와이어 때 폭 120을 그대로 둔다.
 */
export const poster = style({
  position: 'relative',
  flexShrink: 0,
  width: 94,
  aspectRatio: '94 / 133',
  overflow: 'hidden',
  borderRadius: vars.radius[1],
  background: vars.color.surface.imageBg,
  '@media': { [media.desktop]: { width: 120 } },
});

/** 요약 글자 칸 — GUI `Frame 16468`(위아래 12) */
export const summaryText = style({
  flex: 1,
  minWidth: 0,
  paddingTop: vars.space[3],
  paddingBottom: vars.space[3],
});

export const chipRow = style({ display: 'inline-flex', flexWrap: 'wrap', gap: vars.space[1] });

/** 주문내역 카드 글자 칸(GUI `Frame 16468` — 이름 → 표 8) */
export const listSummaryText = style({
  flex: 1,
  minWidth: 0,
  paddingTop: vars.space[1],
  // PC(`2390:5503` — 포스터 옆 세로 가운데 · 이름 → 표 16)
  '@media': { [media.desktop]: { alignSelf: 'center', gap: vars.space[4], paddingTop: 0 } },
});

/** 주문내역 카드 본문 줄 — 포스터 ↔ 글자 16, PC 24(`2390:5500`) */
export const listSummary = style({ '@media': { [media.desktop]: { gap: vars.space[5] } } });

/** 주문내역 카드 포스터 — 모바일 94×133, PC 133×188(`2390:5501` DS `example poster`) */
export const listPoster = style({ '@media': { [media.desktop]: { width: 133 } } });

/** 표 이름 — 모바일 `Label/sm`, PC `Heading/sm - emphasized` 16 · 700(`2390:5609`) */
export const infoLabel = style({
  '@media': { [media.desktop]: desktopText(typographySpecs.headingSmEmphasized) },
});

/** 표 값 — 모바일 `Label/sm` 회색, PC `Heading/sm` 16 · 500 진한 글자(`2390:5614` — `text/primary`) */
export const infoValue = style({
  color: vars.color.text.secondaryLabel,
  '@media': {
    [media.desktop]: { ...desktopText(typographySpecs.headingSm), color: vars.color.text.primary },
  },
});

/** 모바일 · PC 글자가 다른 칸(금액 → 결제금액, `2390:32994`) */
export const mobileOnly = style({ '@media': { [media.desktop]: { display: 'none' } } });
export const desktopOnly = style({
  display: 'none',
  '@media': { [media.desktop]: { display: 'inline' } },
});

/**
 * FIGMA-CUSTOM: 주문내역 카드 공연 이름(gui `2367:21581` — 글자 스타일 없는 Kartrider Kor ExtraBold 20 / 130% / -1%, 한 줄 말줄임).
 * 맞는 프리셋이 없어(`Title`은 28 · 24) 화면대로 — `headingMdEmphasized` 크기(20 · 130%) 위에 표시 글꼴만 바꾼다. 2단계 후보(design-system §1 — ConcertCard 18과 같은 문제)
 */
export const listTitle = style({ fontFamily: vars.font.display, fontWeight: 800 });

/** 이름 · 값 표(GUI `Frame 1707480320` — 이름 열 ↔ 값 열 12, 줄 사이 4) */
export const infoTable = style({
  display: 'grid',
  gridTemplateColumns: 'auto minmax(0, 1fr)',
  columnGap: vars.space[3],
  rowGap: vars.space[1],
  margin: 0,
  '@media': { [media.desktop]: { alignSelf: 'flex-start' } },
});

/** 한 줄 — 표의 두 칸에 그대로 놓인다(`display: contents`) */
export const infoRow = style({ display: 'contents' });
globalStyle(`${infoTable} dd`, { margin: 0 });
