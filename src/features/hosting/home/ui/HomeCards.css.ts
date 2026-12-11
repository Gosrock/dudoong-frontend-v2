import { style } from '@vanilla-extract/css';

import { sprinkles } from '@/ui/theme/sprinkles.css';
import { vars } from '@/ui/theme/tokens.css';

/**
 * 공연준비 홈 카드 — DS `Card list`(공연, GUI `2257:51624`) · `List`(호스트 행, `300:3065`). 둘 다 바탕 없이 위아래 8 · 모서리 16,
 * 카드 사이 12(`2257:51623` · `300:3173` 간격 12).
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

/** Card list — 포스터 + 16 + 오른쪽 열(⋮ 포함) */
export const eventCard = style([card, { alignItems: 'stretch', gap: vars.space[4] }]);

/** List 호스트 행 — 아바타 60 + 12 + 이름 묶음 + 12 + 역할 칩(가운데 맞춤) */
export const hostCard = style([card, { alignItems: 'center', gap: vars.space[3] }]);

/** DS `example poster` mobile 94×133 */
export const poster = style({
  flexShrink: 0,
  width: 94,
  height: 133,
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
});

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
  color: vars.color.text.primaryLabel,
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
