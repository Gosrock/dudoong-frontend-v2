import { style } from '@vanilla-extract/css';

import { media } from '@/ui/theme/breakpoints';
import { vars } from '@/ui/theme/tokens.css';

/** 모바일 줄 삭제 — 회색 동그라미 ✕ 20(GUI `2769:100893` ic_circle-reject filled 20, #837). 코드 그림은 24라 줄여 그린다 */
export const removeMobile = style({
  width: 20,
  height: 20,
  color: vars.color.text.tertiary,
  '@media': { [media.desktop]: { display: 'none' } },
});
/** PC는 검은 ✕ 24 그대로(새 시안은 모바일뿐) */
export const removeDesktop = style({ '@media': { [media.belowDesktop]: { display: 'none' } } });
