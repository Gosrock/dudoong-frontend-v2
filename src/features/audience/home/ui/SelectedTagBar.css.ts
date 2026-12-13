import { style } from '@vanilla-extract/css';

import { vars } from '@/ui/theme/tokens.css';

/** GUI `2168:5596` — 칩 스크롤 영역 + [초기화], 간격 16(칩 끝 1004 → 초기화 1020) */
export const root = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[4],
  minWidth: 0,
});

/**
 * 칩 묶음(GUI `2168:5597` — 간격 8). 넘치면 가로 스크롤(스크롤바 숨김), 오른쪽 16px은 흰색으로 흐려진다(`2168:5622`).
 * 🤖 흐림은 늘 둔다(Figma도 칩이 다 보일 때 그려져 있다). 칩 포커스 테두리가 잘리지 않게 위아래 여유 4.
 * PC(1024~)도 [초기화]는 줄 오른쪽 끝(GUI `2301:32176` "[WEB] 공연 둘러보기 - 태그선택된 상태", Design Sync #460 —
 * 12-06의 🤖 "칩 바로 뒤"를 걷음)
 */
export const scroller = style({
  display: 'flex',
  flex: 1,
  gap: vars.space[2],
  minWidth: 0,
  margin: `calc(${vars.space[1]} * -1) 0`,
  padding: `${vars.space[1]} ${vars.space[4]} ${vars.space[1]} 0`,
  listStyle: 'none',
  overflowX: 'auto',
  overscrollBehaviorX: 'contain',
  scrollbarWidth: 'none',
  maskImage: `linear-gradient(to right, #000 calc(100% - ${vars.space[4]}), transparent)`,
  selectors: { '&::-webkit-scrollbar': { display: 'none' } },
});

export const item = style({ flexShrink: 0 });
