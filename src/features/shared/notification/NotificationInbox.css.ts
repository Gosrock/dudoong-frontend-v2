import { globalStyle, style, styleVariants } from '@vanilla-extract/css';

import { media } from '@/ui/theme/breakpoints';
import { sprinkles } from '@/ui/theme/sprinkles.css';
import { vars } from '@/ui/theme/tokens.css';

/**
 * 알림함 본문 — GUI 관객 `1047:4070` · 호스트 `2025:1471`(모바일 390), PC 팝오버 `2615:12730`(1440) · `2633:7060`(1024) —
 * 2026-12-27 카드형(Design Sync #718 · #719 · #721). `page`는 화면, `popover`는 PC 벨 아래 360×480 안.
 */

/** [관객 | 호스트] … [모두 읽음] 최신순 ▾ */
const toolbarBase = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: vars.space[3],
  flexShrink: 0,
});
export const toolbar = styleVariants({
  page: [
    toolbarBase,
    {
      padding: `${vars.space[3]} ${vars.space[5]}`,
      '@media': { [media.desktop]: { padding: `0 0 ${vars.space[5]}` } },
    },
  ],
  popover: [toolbarBase, { padding: `${vars.space[2]} ${vars.space[4]}` }],
});

/** 빨간 점 자리(탭 글자 오른쪽 위) */
export const tab = style({ position: 'relative' });

/** DS Badge small 8 — GUI는 탭 글자 오른쪽 끝에 위가 겹치게(`2371:43606`) */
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

/** 팝오버 — 탭 줄은 두고 카드 줄만 스크롤한다 */
export const popoverRoot = style({
  display: 'flex',
  flexDirection: 'column',
  height: '100%',
  minHeight: 0,
});
export const popoverPanel = style({
  flex: 1,
  minHeight: 0,
  overflowY: 'auto',
  // 끝까지 내려도 뒤 화면이 따라 움직이지 않게
  overscrollBehavior: 'contain',
});

/** 구역 묶음 — 모바일 `2615:11555`(위 12 · 좌우 24 · 사이 24), 팝오버 `2615:12737`(위 8 · 좌우 · 아래 16 · 사이 16) */
const column = style({ display: 'flex', flexDirection: 'column' });
export const sections = styleVariants({
  page: [
    column,
    {
      gap: vars.space[5],
      padding: `${vars.space[3]} ${vars.space[5]} 0`,
      '@media': { [media.desktop]: { padding: 0 } },
    },
  ],
  popover: [
    column,
    { gap: vars.space[4], padding: `${vars.space[2]} ${vars.space[4]} ${vars.space[4]}` },
  ],
});

/** 구역 제목 ↔ 카드 — 모바일 12, 팝오버 8 */
export const section = styleVariants({
  page: [column, { gap: vars.space[3] }],
  popover: [column, { gap: vars.space[2] }],
});

/** 카드 줄 — 모바일 한 열 사이 12, PC 화면은 2열 사이 24(옛 `2394:2006`, 지금은 그 화면의 시안이 없다 🤖), 팝오버 사이 8 */
const listBase = style([
  sprinkles({ listStyle: 'none' }),
  { display: 'flex', flexDirection: 'column', margin: 0, padding: 0 },
]);
export const list = styleVariants({
  page: [
    listBase,
    {
      gap: vars.space[3],
      '@media': {
        [media.desktop]: {
          display: 'grid',
          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
          gap: vars.space[5],
        },
      },
    },
  ],
  popover: [listBase, { gap: vars.space[2] }],
});

export const item = style({ display: 'flex' });

/**
 * FIGMA-CUSTOM: 알림 카드(gui `2615:11558` "알림 카드 - 안 읽음") 커스텀 → 커스텀 `NotificationInbox.css.ts`. DS 후보
 * 카드 전체가 눌린다(링크 또는 버튼) — 테두리 1 `surface/default-border` · 모서리 16 · 안쪽 16 · 머리 ↔ 본문 8(`2615:11558`).
 * 읽은 카드(`2615:11577`)는 테두리 없이 `surface/container` 바탕 + `interaction/inactive` 글자 · 아이콘. 테두리는 투명하게 남긴다 —
 * 없애면 읽는 순간 카드가 2 줄고 글자가 1 움직인다
 */
export const card = style({
  position: 'relative',
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[2],
  width: '100%',
  minWidth: 0,
  boxSizing: 'border-box',
  padding: vars.space[4],
  border: `1px solid ${vars.color.surface.defaultBorder}`,
  borderRadius: vars.radius[5],
  background: 'none',
  textAlign: 'left',
  color: vars.color.text.primaryLabel,
  textDecoration: 'none',
  cursor: 'pointer',
  selectors: {
    '[data-read="true"] > &': {
      color: vars.color.interaction.inactive,
      background: vars.color.surface.container,
      borderColor: 'transparent',
    },
    '&:hover': { background: vars.color.surface.container },
    '&:focus-visible': { outline: `2px solid ${vars.color.brand.primary}`, outlineOffset: -2 },
  },
});

/** 아이콘 · 이름 … 시간 */
const headBase = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: vars.space[3],
});
export const head = styleVariants({
  page: [headBase, { minHeight: 24 }],
  popover: [headBase, { minHeight: 20 }],
});

/** 아이콘 + 간격 8 + 이름 */
export const name = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[2],
  minWidth: 0,
});

/** 아이콘 — 모바일 24, 팝오버 20(`2615:12743`) */
const iconBase = style({ display: 'flex', flexShrink: 0 });
export const icon = styleVariants({
  page: [iconBase, { width: 24, height: 24 }],
  popover: [iconBase, { width: 20, height: 20 }],
});
globalStyle(`${iconBase} > svg`, { width: '100%', height: '100%' });

export const wrap = style({ overflowWrap: 'anywhere' });

/** 상대 시간 — 안 읽은 카드 `text/secondary`, 읽은 카드는 카드 글자색 */
export const time = style({
  flexShrink: 0,
  whiteSpace: 'nowrap',
  selectors: { '[data-read="false"] &': { color: vars.color.text.secondary } },
});

/** 본문 — 이름과 같은 왼쪽 선(아이콘 + 간격 8) */
export const text = styleVariants({
  page: [wrap, { paddingLeft: `calc(24px + ${vars.space[2]})` }],
  popover: [wrap, { paddingLeft: `calc(20px + ${vars.space[2]})` }],
});

/** 새 알림 점(DS Badge small 8) — 카드 바깥 선에서 오른쪽 11, 위 11(모바일 `2615:11564`) · 9(팝오버 `2615:12746`). 테두리 1을 뺀 값 */
const newDotBase = style({ position: 'absolute', right: 10 });
export const newDot = styleVariants({
  page: [newDotBase, { top: 10 }],
  popover: [newDotBase, { top: 8 }],
});

/** FIGMA-CUSTOM: 빈 창 — 모바일은 창 줄 아래 153에 묶음(`2370:1632`, 위 안쪽 40)이 온다. PC 화면 · 팝오버는 프레임이 없다(🤖 — 팝오버는 가운데) */
export const empty = styleVariants({
  page: {
    paddingTop: 153 + 40,
    '@media': { [media.desktop]: { paddingTop: `calc(${vars.space[10]} + ${vars.space[7]})` } },
  },
  popover: { minHeight: '100%', boxSizing: 'border-box', justifyContent: 'center' },
});
