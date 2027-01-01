import { style } from '@vanilla-extract/css';

import { vars } from '@/ui/theme/tokens.css';

/** 연락처 팝업 값 칸 — 채움 `surface/container` · 모서리 10 · 안쪽 12/16 · 값–복사 12(GUI `1530:16510` "값") */
export const popupValue = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[3],
  minHeight: 56,
  padding: `${vars.space[3]} ${vars.space[4]}`,
  borderRadius: vars.radius[3],
  background: vars.color.surface.container,
});

export const popupText = style({
  flex: 1,
  minWidth: 0,
  overflowWrap: 'anywhere',
  whiteSpace: 'pre-wrap',
});

/** 복사 버튼 안 ic_link 16 · #8E8D89(GUI `I1530:16511;734:94`) — 같은 값의 의미 색 `surface/strong-border`(DS Dropdown 아이콘과 같은 방식) */
export const copyIcon = style({
  width: 16,
  height: 16,
  color: vars.color.surface.strongBorder,
});

/** [전화 걸기] · [메일 쓰기] — `tel:` · `mailto:` 링크에 버튼 모양 */
export const actionLink = style({ textDecoration: 'none' });
