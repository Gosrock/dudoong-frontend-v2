import { style } from '@vanilla-extract/css';

import { media } from '@/ui/theme/breakpoints';
import { insideBorder } from '@/ui/theme/inset';
import { sprinkles } from '@/ui/theme/sprinkles.css';
import { vars } from '@/ui/theme/tokens.css';

/**
 * 알림함 — GUI 관객 창 `1047:4070` · 호스트 창 `2025:1471`(2026-11-22 Ready, 모바일 390).
 * 창 줄(`Frame 1707480466` — 위아래 12 · 좌우 24) / 행(`Frame 1707480419` — 위아래 16 · 좌우 24 · 간격 8) 사이 구분선 묶음
 * (`Frame 1707480422` — 위아래 4 + 선 `surface/default-border`)은 행의 아래 테두리 + 위아래 여백 4로 옮긴다.
 * PC는 [WEB] 알림함 - 관객 - 카드 2열 `2394:1999`(1440) · `2404:2142`(1024)(#551 · #556, 2026-12-20 Ready — 옛 `2370:1673` 한 열 640은
 * #550으로 지워졌다): 본문 위 40 · 좌우 40(1024~) → 80(1440~) · 최대 1280, 제목 24 → 24 → 탭 줄 → 24 → 카드 2열(사이 24) + 맨 위로.
 */
export const page = style({
  flex: '1 0 auto',
  display: 'flex',
  flexDirection: 'column',
  width: '100%',
  paddingBottom: vars.space[7],
  '@media': {
    [media.desktop]: {
      maxWidth: 1280 + 80 * 2,
      margin: '0 auto',
      // 그리드 값 그대로(공용 `Container` 40 → 80 — 간격 토큰 `space[7]`은 PC에서 48로 바뀐다)
      padding: 40,
    },
    [media.desktopL]: { paddingInline: 80 },
  },
});

/** 화면 제목(h1). 모바일은 하위 헤더(Top app bar)가 제목을 보이므로 숨기고, PC는 가운데 제목 */
export const title = style({
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
  '@media': {
    [media.desktop]: {
      position: 'static',
      width: 'auto',
      height: 'auto',
      overflow: 'visible',
      clip: 'auto',
      whiteSpace: 'normal',
      textAlign: 'center',
      // 제목 → 탭 줄 24(gui `2394:2002` 사이 24)
      paddingBottom: vars.space[5],
    },
  },
});

/** [관객 | 호스트] … 최신순 ▾ */
export const toolbar = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: vars.space[3],
  padding: `${vars.space[3]} ${vars.space[5]}`,
  // PC(`2394:2173` — 안쪽 여백 없이 본문 폭, 아래 목록까지 24)
  '@media': { [media.desktop]: { padding: `0 0 ${vars.space[5]}` } },
});

/** 빨간 점 자리(탭 글자 오른쪽 위) */
export const tab = style({ position: 'relative' });

/** DS Badge small 8 — GUI는 탭 글자 오른쪽 끝에 위가 겹치게(`2009:35590`) */
export const tabDot = style({
  position: 'absolute',
  top: vars.space[2],
  right: `calc(-1 * ${vars.space[2]})`,
});

/** [모두 읽음] · 정렬(GUI `2371:43607` — 간격 12) */
export const actions = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[3],
  flexShrink: 0,
});

/** 목록 — 모바일 한 열, PC 카드 2열 · 사이 24(gui `2394:2006` "알림 목록 (2열 · 6열씩)") */
export const list = style([
  sprinkles({ listStyle: 'none' }),
  {
    margin: 0,
    padding: 0,
    '@media': {
      [media.desktop]: {
        display: 'grid',
        gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
        gap: vars.space[5],
      },
    },
  },
]);

/** 행 — 모바일은 아래 선, PC는 카드(gui `2394:2187` — 테두리 `surface/default-border` · 모서리 16, #551) */
export const item = style({
  borderBottom: `1px solid ${vars.color.surface.defaultBorder}`,
  '@media': {
    [media.desktop]: {
      border: `1px solid ${vars.color.surface.defaultBorder}`,
      borderRadius: vars.radius[5],
      overflow: 'hidden',
    },
  },
});

/**
 * 행 전체가 눌린다(링크 또는 버튼). 위아래 16 + 구분선 묶음 4(아래는 선 1 포함 — `2371:43481` 높이 8 안에 선). 첫 행은 위에 선이 없어 16.
 * 읽은 행(#535 — "회색 배경, 회색 글자로 읽음 처리"): 글자 · 아이콘 `interaction/inactive`(#B8B7B3), 모바일은 바탕 `surface/container`
 * (gui `2371:43492` #F7F7F6). PC 카드(`2394:2202` "알림 카드 - 읽음")는 바탕 없이 머리 줄(`2394:2203`) · 본문(`2394:2208`)이
 * 불투명도 40%다(아래 `head` · `text`). 테두리 · 포커스 링은 흐려지지 않는다
 */
export const row = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[2],
  width: '100%',
  padding: `calc(${vars.space[4]} + ${vars.space[1]}) ${vars.space[5]} calc(${vars.space[4]} + ${insideBorder(vars.space[1])})`,
  border: 0,
  background: 'none',
  textAlign: 'left',
  color: vars.color.text.primaryLabel,
  textDecoration: 'none',
  cursor: 'pointer',
  selectors: {
    'li:first-child > &': { paddingTop: vars.space[4] },
    '[data-new="false"] > &': {
      color: vars.color.interaction.inactive,
      background: vars.color.surface.container,
    },
    '&:hover': { background: vars.color.surface.container },
  },
  '@media': {
    [media.desktop]: {
      // 카드 안쪽 24 · 머리 ↔ 본문 8(gui `2394:2187`)
      padding: vars.space[5],
      height: '100%',
      selectors: {
        'li:first-child > &': { paddingTop: vars.space[5] },
        '[data-new="false"] > &': { color: vars.color.text.primaryLabel },
        '[data-new="false"] > &:not(:hover)': { background: 'none' },
      },
    },
  },
});

/** FIGMA-CUSTOM: PC 읽은 카드의 글자 · 아이콘 불투명도 40%(`2394:2203` · `2394:2208`) */
const readOnDesktop = {
  '@media': {
    [media.desktop]: { selectors: { '[data-new="false"] &': { opacity: 0.4 } } },
  },
};

/** 아이콘 · 이름 … 시간(GUI `Frame 1707480420` — 간격 11, 높이 24) */
export const head = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: vars.space[3],
  minHeight: 24,
  ...readOnDesktop,
});

/** 아이콘 24 + 간격 8 + 이름 */
export const name = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[2],
  minWidth: 0,
});

export const icon = style({ display: 'flex', flexShrink: 0 });

export const label = style({ overflowWrap: 'anywhere' });

export const time = style({ flexShrink: 0, whiteSpace: 'nowrap' });

export const text = style({ overflowWrap: 'anywhere', ...readOnDesktop });

/**
 * FIGMA-CUSTOM: 빈 창 — 창 줄 아래 153에 묶음(`2370:1632`, 위 안쪽 40)이 온다. PC는 프레임이 없어 토큰 값으로 둔다(🤖)
 */
export const empty = style({
  paddingTop: 153 + 40,
  '@media': { [media.desktop]: { paddingTop: `calc(${vars.space[10]} + ${vars.space[7]})` } },
});

/** 맨 위로 — 모바일 프레임에는 없다(PC `2394:2109` · `2404:2195`에만) */
export const scrollTop = style({
  display: 'none',
  '@media': { [media.desktop]: { display: 'inline-flex' } },
});
