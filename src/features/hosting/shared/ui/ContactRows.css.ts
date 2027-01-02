import { style } from '@vanilla-extract/css';

import { media } from '@/ui/theme/breakpoints';
import { vars } from '@/ui/theme/tokens.css';

/** 밑줄 줄 삭제 — 회색 동그라미 ✕ 20(GUI `2769:100893` · PC `2791:3451` ic_circle-reject filled 20). 코드 그림은 24라 줄여 그린다 */
export const removeLine = style({ width: 20, height: 20, color: vars.color.text.tertiary });

/** ✕ 그림을 폭마다 바꾼다(`line="mobile"`) — 같은 DOM, CSS로 하나만 보인다 */
export const mobileOnly = style({ '@media': { [media.desktop]: { display: 'none' } } });
export const desktopOnly = style({ '@media': { [media.belowDesktop]: { display: 'none' } } });
