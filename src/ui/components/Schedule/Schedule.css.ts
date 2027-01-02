import { style, styleVariants } from '@vanilla-extract/css';

import { media } from '../../theme/breakpoints';
import { sprinkles } from '../../theme/sprinkles.css';
import { vars } from '../../theme/tokens.css';

/** 상자 단계는 점이 상자 안쪽 여백만큼 내려간다(17 = 5 + 12) */
const DOT_TOP = 5;
const BOX_PADDING = vars.space[3];

/**
 * GUI `일정 패널_v2`(`712:1646` 인스턴스, Design Sync #893 — 2027-01-02에 글자가 한 단계씩 커졌다). 패딩 24 · 오른쪽 40(Figma 값 그대로 — `space[7]`은 PC에서 48, 1440부터 64) ·
 * 간격 24(머리 → 타임라인). 머리: "공연 일정" `Heading/md2 - emphasized` + 간격 4 + "오늘 · M월 D일" `Body/md` 회색.
 * 타임라인: 단계 아래 8. 단계 = 레일 20(위 5 · 점 + 간격 4 + 선 2, 가운데) + 간격 12 + 글자(제목 `Label/lg-emphasized` · 간격 4 · 날짜 `Label/md`).
 * 지금 · 취소 단계는 간격 4 + 회색 상자(#F7F7F6 · 모서리 12 · 패딩 12 · 간격 8), "진행 중" 칩은 large.
 * 점: 지남 12 #B8B7B3 / 지금 16 #F7F7F6 + 보라 테두리 3 / 앞으로 12 흰 + #DDDCDA 테두리 2 / 취소 12 #B8B7B3.
 * 선: 지남 #B8B7B3 / 그 밖 #DDDCDA. 마지막 단계는 선이 없다.
 */
export const panel = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[5],
  padding: `${vars.space[5]} 40px ${vars.space[5]} ${vars.space[5]}`,
  '@media': { [media.desktopL]: { paddingRight: vars.space[8] } },
});

export const head = style({ display: 'flex', flexDirection: 'column', gap: vars.space[1] });

export const timeline = style([
  sprinkles({ listStyle: 'none' }),
  { display: 'flex', flexDirection: 'column', margin: 0, padding: 0 },
]);

export const step = style({ display: 'flex', gap: vars.space[3], minWidth: 0 });

export const stepBoxed = style({ gap: vars.space[1] });

/** 단계 사이 8 — 글자 쪽에 두어 레일의 선이 다음 점 가까이까지 닿는다 */
const stepGap = {
  selectors: { [`${step}:not(:last-child) > &`]: { marginBottom: vars.space[2] } },
};

export const rail = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: vars.space[1],
  flexShrink: 0,
  width: 20,
  paddingTop: DOT_TOP,
  selectors: { [`${stepBoxed} > &`]: { paddingTop: `calc(${DOT_TOP}px + ${BOX_PADDING})` } },
});

export const dot = style({
  flexShrink: 0,
  boxSizing: 'border-box',
  width: 12,
  height: 12,
  borderRadius: vars.radius.full,
});

export const dotState = styleVariants({
  past: { background: vars.color.interaction.inactive },
  current: {
    width: 16,
    height: 16,
    background: vars.color.surface.container,
    border: `3px solid ${vars.color.brand.primary}`,
  },
  upcoming: {
    background: vars.color.background.normal,
    border: `2px solid ${vars.color.surface.defaultBorder}`,
  },
  canceled: { background: vars.color.interaction.inactive },
});

export const line = style({ flex: '1 1 auto', width: 2, minHeight: vars.space[3] });

/** 다음이 상자 단계면 그 점이 12 더 아래라 선도 그만큼 내려간다 */
export const lineToBox = style({ marginBottom: `calc(-1 * ${BOX_PADDING})` });

export const lineState = styleVariants({
  past: { background: vars.color.interaction.inactive },
  current: { background: vars.color.surface.defaultBorder },
  upcoming: { background: vars.color.surface.defaultBorder },
  canceled: { background: vars.color.surface.defaultBorder },
});

export const content = style([stepGap, { display: 'flex', flexDirection: 'column', minWidth: 0 }]);

export const box = style([
  stepGap,
  {
    flex: '1 1 auto',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: vars.space[2],
    minWidth: 0,
    padding: BOX_PADDING,
    borderRadius: vars.radius[4],
    background: vars.color.surface.container,
  },
]);

export const texts = style({ display: 'flex', flexDirection: 'column', gap: vars.space[1] });
