import { style } from '@vanilla-extract/css';

import { vars } from '@/ui/theme/tokens.css';

/** 묶음(티켓 종류 · 수령 · 환불) 사이 24(GUI `2556:3886`). 좌우 안쪽은 부르는 쪽이 정한다 */
export const body = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[5],
});

/** 묶음 하나 — 제목 · 문단 사이 8(GUI `2556:3898`) */
export const group = style({ display: 'flex', flexDirection: 'column', gap: vars.space[2] });

// FIGMA-CUSTOM: 옅은 회색 상자(gui 2555:3886 "판매정보 카드") 커스텀 → 커스텀 SaleInfo.css.ts. DS 후보(design-system §3)
/** 바탕 neutral 50(#f7f7f6, #761) · 모서리 16 · 안쪽 16 · 묶음 사이 24 */
export const card = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[5],
  padding: vars.space[4],
  borderRadius: vars.radius[5],
  background: vars.color.surface.container,
});

export const list = style({
  margin: 0,
  padding: 0,
  listStyle: 'none',
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[2],
});

/** 본문 안 글자 링크("티켓탭") — 중개자 고지 링크(`EventDetailView.css` `textLink`)와 같게 밑줄 */
export const textLink = style({ color: 'inherit', textDecoration: 'underline' });
