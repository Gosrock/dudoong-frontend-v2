import { style } from '@vanilla-extract/css';

import { vars } from '@/ui/theme/tokens.css';

/** 필수 표시 `*` — GUI 글자의 빨간 별표. 장식이라 읽지 않는다 */
export const requiredMark = style({ color: vars.color.text.dangerLabel });
