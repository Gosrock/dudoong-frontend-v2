import { globalStyle, style } from '@vanilla-extract/css';

import { vars } from '@/ui/theme/tokens.css';

/** 이름 · 티켓 · 티켓 번호 — 회색 판 r12 · 16 · 사이 8, 라벨 칸 80 · 사이 12(호스트 `1362:1206` · 관객 `2488:7100`, 로컬 `정보 줄`) */
export const list = style({
  display: 'grid',
  gridTemplateColumns: '80px minmax(0, 1fr)',
  columnGap: vars.space[3],
  rowGap: vars.space[2],
  margin: 0,
  padding: vars.space[4],
  borderRadius: vars.radius[4],
  background: vars.color.surface.container,
});
globalStyle(`${list} dt, ${list} dd`, { margin: 0, minWidth: 0 });
globalStyle(`${list} dd`, { overflowWrap: 'anywhere' });
