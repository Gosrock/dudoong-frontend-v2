import { globalStyle, style } from '@vanilla-extract/css';

import { media } from '@/ui/theme/breakpoints';
import { vars } from '@/ui/theme/tokens.css';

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
export const listSummaryText = style({ flex: 1, minWidth: 0, paddingTop: vars.space[1] });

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
});

/** 한 줄 — 표의 두 칸에 그대로 놓인다(`display: contents`) */
export const infoRow = style({ display: 'contents' });
globalStyle(`${infoTable} dd`, { margin: 0 });
