import { style } from '@vanilla-extract/css';

import { media } from '@/ui/theme/breakpoints';
import { sprinkles } from '@/ui/theme/sprinkles.css';
import { vars } from '@/ui/theme/tokens.css';

/**
 * 알림함 — GUI 관객 창 `1047:4070` · 호스트 창 `2025:1471`(2026-11-22 Ready, 모바일 390).
 * 창 줄(`Frame 1707480466` — 위아래 12 · 좌우 24) / 행(`Frame 1707480419` — 위아래 16 · 좌우 24 · 간격 8) 사이 구분선 묶음
 * (`Frame 1707480422` — 위아래 4 + 선 `surface/default-border`)은 행의 아래 테두리 + 위아래 여백 4로 옮긴다.
 * PC는 [WEB] 알림함 `2370:1673`(#541, 2026-12-17 Ready) — 가운데 열 640(Figma 628) + 위 제목 24 + 맨 위로.
 */
export const page = style({
  flex: '1 0 auto',
  display: 'flex',
  flexDirection: 'column',
  width: '100%',
  paddingBottom: vars.space[7],
  '@media': {
    [media.desktop]: { maxWidth: 640, margin: '0 auto', paddingTop: vars.space[7] },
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
      // 제목 줄 39(글자 31 + 8) 뒤 창 줄(gui `2370:1760`)
      paddingBottom: vars.space[2],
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

export const list = style([sprinkles({ listStyle: 'none' }), { margin: 0, padding: 0 }]);

export const item = style({
  borderBottom: `1px solid ${vars.color.surface.defaultBorder}`,
});

/**
 * 행 전체가 눌린다(링크 또는 버튼). 위아래 16 + 구분선 묶음 4.
 * 읽은 행(#535 — "회색 배경, 회색 글자로 읽음 처리"): 글자 · 아이콘 `interaction/inactive`(#B8B7B3), 모바일은 바탕 `surface/container`
 * (gui `2371:43492` #F7F7F6). PC 프레임(`2370:1673`)은 읽은 행에 바탕이 없어 글자만 회색 — 화면대로
 */
export const row = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[2],
  width: '100%',
  padding: `calc(${vars.space[4]} + ${vars.space[1]}) ${vars.space[5]}`,
  border: 0,
  background: 'none',
  textAlign: 'left',
  color: vars.color.text.primaryLabel,
  textDecoration: 'none',
  cursor: 'pointer',
  selectors: {
    '[data-new="false"] > &': {
      color: vars.color.interaction.inactive,
      background: vars.color.surface.container,
    },
    '&:hover': { background: vars.color.surface.container },
  },
  '@media': {
    [media.desktop]: {
      selectors: { '[data-new="false"] > &:not(:hover)': { background: 'none' } },
    },
  },
});

/** 아이콘 · 이름 … 시간(GUI `Frame 1707480420` — 간격 11, 높이 24) */
export const head = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: vars.space[3],
  minHeight: 24,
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

export const text = style({ overflowWrap: 'anywhere' });

/** 빈 창 — GUI `2370:1544`는 창 줄 아래 약 165에 묶음(위 안쪽 40 포함)이 온다 → 위 여백 80 + 40(토큰 반올림) */
export const empty = style({ paddingTop: `calc(${vars.space[10]} + ${vars.space[7]})` });

/** 맨 위로 — 모바일 프레임에는 없다(PC `2370:1673`에만) */
export const scrollTop = style({
  display: 'none',
  '@media': { [media.desktop]: { display: 'inline-flex' } },
});
