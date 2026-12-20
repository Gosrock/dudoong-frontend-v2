import { style } from '@vanilla-extract/css';

import { vars } from '@/ui/theme/tokens.css';

/** 소제목 · 문단 사이 12. 좌우 안쪽은 부르는 쪽 섹션이 정한다(접이식이던 때의 안쪽 24는 없앴다 — 2026-12-20) */
export const body = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
});

export const list = style({
  margin: 0,
  paddingLeft: vars.space[5],
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[2],
});

/** 본문 안 글자 링크("티켓탭") — 중개자 고지 링크(`EventDetailView.css` `textLink`)와 같게 밑줄 */
export const textLink = style({ color: 'inherit', textDecoration: 'underline' });
