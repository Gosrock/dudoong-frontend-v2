import { style } from '@vanilla-extract/css';

import { media } from '@/ui/theme/breakpoints';
import { vars } from '@/ui/theme/tokens.css';
import { typography, typographySpecs } from '@/ui/theme/typography.css';

/** 공연 요약 줄(GUI `1952:50087` — 위아래 16 · 좌우 24 · 포스터 ↔ 글자 24) */
export const summary = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[5],
  padding: `${vars.space[4]} ${vars.space[5]}`,
  // PC(GUI `1989:31669`) — 왼쪽 열 안이라 바깥 여백 없음. 글자 묶음은 포스터의 세로 가운데(`text`)
  '@media': { [media.desktop]: { padding: 0, alignItems: 'flex-start' } },
});

/** 포스터(DS `example poster` 인스턴스를 107×151로 키운 것 — 모서리 4.79 → 토큰 4). 없거나 못 읽으면 빈 상자 */
export const poster = style({
  position: 'relative',
  flexShrink: 0,
  width: 107,
  aspectRatio: '107 / 151',
  overflow: 'hidden',
  borderRadius: vars.radius[1],
  background: vars.color.surface.imageBg,
  // PC는 공연 상세 포스터와 같은 칸 — 왼쪽 8열 중 2열(1440에서 193) · 282:400 · 모서리 8(GUI `1989:31670` 193×273).
  // 폭을 193으로 고정하면 좁은 PC에서 상세와 자리가 달라 넘어올 때 튄다(2026-12-27)
  '@media': {
    [media.desktop]: {
      width: `calc((100% - ${vars.space[5]} * 7) / 4 + ${vars.space[5]})`,
      aspectRatio: '282 / 400',
      borderRadius: vars.radius[2],
    },
  },
});

export const posterImage = style({
  display: 'block',
  width: '100%',
  height: '100%',
  objectFit: 'cover',
  // PC는 상세와 같이 자르지 않는다(이슈 #93 §1) — 넘어올 때 포스터가 확대돼 보이지 않게
  '@media': { [media.desktop]: { objectFit: 'contain' } },
});

export const text = style({
  flex: 1,
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
  // PC는 포스터의 세로 가운데(GUI `1999:2832` — 포스터 98~371 · 글자 148~321). 글자가 더 길면 줄이 늘고 포스터는 위에 남는다
  '@media': { [media.desktop]: { alignSelf: 'center' } },
});

/**
 * 공연 이름(GUI `1952:50092` — Kartrider Kor 20 · 줄 26, 글자 스타일 없음). 굵기는 `ConcertCard` 제목과 같이 800 —
 * 적재한 Kartrider가 800 한 벌이다(`theme/fonts.ts`)
 */
export const title = style([
  typography.headingMd,
  {
    margin: 0,
    fontFamily: vars.font.display,
    fontWeight: 800,
    color: vars.color.text.primary,
    wordBreak: 'keep-all',
    overflowWrap: 'anywhere',
    // PC 28 · 줄 130%(GUI `1989:31673` Title 스타일)
    '@media': {
      [media.desktop]: {
        fontSize: typographySpecs.title.size,
        lineHeight: typographySpecs.title.lineHeight,
      },
    },
  },
]);

/** 호스트 · 일자 · 시간 · 장소 — 이름 칸과 값 칸 사이 12, 줄 사이 4(GUI `1952:50093`) */
export const facts = style({
  display: 'grid',
  gridTemplateColumns: 'auto 1fr',
  columnGap: vars.space[3],
  rowGap: vars.space[1],
  margin: 0,
});

/** PC는 16 — 이름 700 · 값 500, 줄 130%(GUI `1989:31677` · `1989:31683`) */
const desktopFact = (weight: number) => ({
  '@media': {
    [media.desktop]: {
      fontSize: typographySpecs.headingSm.size,
      lineHeight: typographySpecs.headingSm.lineHeight,
      letterSpacing: typographySpecs.headingSm.letterSpacing,
      fontWeight: weight,
    },
  },
});

export const factLabel = style([
  typography.labelSm,
  { margin: 0, color: vars.color.text.primary, whiteSpace: 'nowrap', ...desktopFact(700) },
]);

export const mobileOnly = style({ '@media': { [media.desktop]: { display: 'none' } } });

/** 태그 줄 — PC에만 있다(GUI `1989:31681` · 모바일 `1952:50093`에는 없음) */
export const desktopOnly = style({
  display: 'none',
  '@media': { [media.desktop]: { display: 'block' } },
});

export const factValue = style([
  typography.labelSm,
  { margin: 0, minWidth: 0, color: vars.color.text.primary, ...desktopFact(500) },
]);

/** 값 글자는 불투명도 0.8(GUI `1952:50099` 등 — 레이어 불투명도). 옆 링크는 받지 않는다(`subLink` — `text/tertiary` 그대로) */
export const factText = style({ opacity: 0.8 });

/** 값 + 옆 링크(사이 12). 링크는 PC에만(모바일 GUI `1952:50093`에는 없음) */
export const valueWithLink = style({
  display: 'inline-flex',
  flexWrap: 'wrap',
  alignItems: 'baseline',
  columnGap: vars.space[3],
});

/** [호스트홈으로] · [지도보기] — `text/tertiary` 밑줄(GUI `2301:45961` #b8b7b3) */
export const subLink = style({
  display: 'none',
  color: vars.color.text.tertiary,
  textDecoration: 'underline',
  '@media': { [media.desktop]: { display: 'inline' } },
  selectors: { '&:hover': { color: vars.color.text.secondary } },
});

/** 예매 안내 문구(PC만) — 요약 표 아래 12 · 구분선 1 · 12(GUI `2657:21133`). 글자 묶음의 줄 사이 16에서 12로 당긴다 */
export const notice = style({
  display: 'none',
  '@media': {
    [media.desktop]: {
      display: 'block',
      marginTop: `calc(${vars.space[3]} - ${vars.space[4]})`,
      paddingTop: vars.space[3],
      borderTop: `1px solid ${vars.color.surface.container}`,
    },
  },
});
