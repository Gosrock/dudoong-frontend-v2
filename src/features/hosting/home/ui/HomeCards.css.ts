import { style } from '@vanilla-extract/css';

import { media } from '@/ui/theme/breakpoints';
import { sprinkles } from '@/ui/theme/sprinkles.css';
import { vars } from '@/ui/theme/tokens.css';
import { typographySpecs } from '@/ui/theme/typography.css';

const PC_TITLE = typographySpecs.headingMdEmphasized;
const PC_LINE = typographySpecs.bodyLg;

/**
 * 공연준비 홈 카드 — DS `Card list`(공연, GUI `2257:51624`) · `List`(호스트 행, `300:3065`). 둘 다 바탕 없이 위아래 8 · 모서리 16,
 * 사이 — 호스트 12(`300:3173`) · 공연 모바일 8(`2257:51614` 카드 171~320 → 328).
 * 카드 전체를 누르면 이동한다 — 제목 링크의 `::after`가 카드를 덮는다(⋮ 버튼은 그 위). 누를 때 바탕은 Figma에 없어 두지 않는다.
 */
export const list = style([
  sprinkles({ listStyle: 'none' }),
  {
    display: 'flex',
    flexDirection: 'column',
    gap: vars.space[3],
    margin: 0,
    padding: 0,
    // PC 공연 카드는 사이 0 + 카드 위아래 24 · 아래 선(GUI `2332:2737` 960×253, 선 #F7F7F6 — 화면에서는 `surface/container`)
    selectors: { '&[data-kind="events"]': { gap: vars.space[2] } },
    '@media': {
      [media.desktop]: {
        // 호스트 목록은 틀 위 여백 24(`2332:3378`). 공연은 카드 안쪽 24가 대신한다
        paddingTop: vars.space[5],
        selectors: { '&[data-kind="events"]': { gap: 0, paddingTop: 0 } },
      },
    },
  },
]);

const card = style({
  position: 'relative',
  display: 'flex',
  padding: `${vars.space[2]} 0`,
  borderRadius: vars.radius[5],
  selectors: {
    '&:has(a:focus-visible)': {
      outline: `2px solid ${vars.color.brand.primary}`,
      outlineOffset: 2,
    },
  },
});

/** Card list — 포스터 + 16 + 오른쪽 열(⋮ 포함). PC(`2332:2737`)는 위아래 24 · 포스터 ↔ 글자 24 · 아래 선, 모서리 없음 */
export const eventCard = style([
  card,
  {
    alignItems: 'stretch',
    gap: vars.space[4],
    '@media': {
      [media.desktop]: {
        gap: vars.space[5],
        padding: `${vars.space[5]} 0`,
        borderRadius: 0,
        selectors: {
          '&:not(:last-child)': { borderBottom: `1px solid ${vars.color.surface.container}` },
        },
      },
    },
  },
]);

/** List 호스트 행 — 아바타 60 + 12 + 이름 묶음 + 12 + 역할 칩(가운데 맞춤) */
export const hostCard = style([card, { alignItems: 'center', gap: vars.space[3] }]);

/** DS `example poster` mobile 94×133 · PC 145×205(GUI `2332:2739`) */
export const poster = style({
  flexShrink: 0,
  width: 94,
  height: 133,
  '@media': { [media.desktop]: { width: 145, height: 205, borderRadius: vars.radius[2] } },
  borderRadius: vars.radius[1],
  objectFit: 'cover',
  background: vars.color.surface.imageBg,
});

/** 호스트 행 이름 · "등록된 공연 n"(사이 0) */
export const body = style({
  display: 'flex',
  flexDirection: 'column',
  flex: 1,
  minWidth: 0,
});

/**
 * 공연 카드 오른쪽 열 — 위 칩 줄, 아래 제목 · 정보 묶음(`303:2471` — 칩과 제목 묶음이 포스터 높이 133의 위아래 끝에 붙는다).
 * 정보 줄이 적으면(준비중 공연) 제목이 아래로 내려가지 않게 칩 아래 최소 14를 둔다
 */
export const eventBody = style({
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'space-between',
  gap: 14,
  flex: 1,
  minWidth: 0,
  minHeight: 133,
  '@media': { [media.desktop]: { minHeight: 205 } },
});

/** PC 공연명 20/700(`2332:2743`) — 모바일 16/700(`headingSmEmphasized`) */
export const eventTitle = style({
  '@media': { [media.desktop]: { fontSize: PC_TITLE.size, lineHeight: PC_TITLE.lineHeight } },
});

/** PC 정보 줄 16/400(`2332:2745`) — 모바일 13 */
export const eventLine = style({
  '@media': { [media.desktop]: { fontSize: PC_LINE.size, lineHeight: PC_LINE.lineHeight } },
});

/** 검색어 강조 — 바탕 없이 글자만 `text/brand-label`(#509) */
export const match = style({ background: 'none', color: vars.color.text.brandLabel });

/** 제목 ↔ 정보 줄 4(`303:2473` 간격 4), 정보 줄 사이 0 */
export const texts = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[1],
});

export const titleLink = style({
  color: 'inherit',
  textDecoration: 'none',
  outline: 'none',
  '::after': { content: '""', position: 'absolute', inset: 0, borderRadius: 'inherit' },
});

/** ⋮ 20(`303:2479` — 오른쪽 끝 위). 누르는 칸 32를 두고 그림이 카드 오른쪽 끝에 붙게 −6 — 카드 링크(`::after`) 위에 */
export const menuButton = style({
  position: 'relative',
  zIndex: 1,
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  width: 32,
  height: 32,
  marginTop: -6,
  marginRight: -6,
  padding: 0,
  border: 'none',
  borderRadius: vars.radius.full,
  background: 'transparent',
  // `text/secondary`(`2332:2749` · 모바일 `303:2479`)
  color: vars.color.text.secondary,
  cursor: 'pointer',
  selectors: {
    '&:hover': { background: vars.color.background.grey },
  },
});

export const chipRow = style({
  display: 'flex',
  alignItems: 'flex-start',
  justifyContent: 'space-between',
  gap: vars.space[2],
  minHeight: 22,
});

export const role = style({ flexShrink: 0 });
