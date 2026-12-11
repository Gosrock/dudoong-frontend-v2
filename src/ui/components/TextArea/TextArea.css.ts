import { style } from '@vanilla-extract/css';

import { vars } from '../../theme/tokens.css';
import { typography } from '../../theme/typography.css';

/** Figma에 없는 컴포넌트. Input과 같은 테두리·에러·카운터 규칙에 여러 줄만 다르다 */
export const textarea = style({ width: '100%', minHeight: 0 });

/**
 * 글자 수를 칸 안에 둘 때(`countPlacement="inside"`) — GUI "글자수 포함 input"(`1912:3581`): 안쪽 12 · 입력 글자 ↔ 글자 수 8,
 * 글자 수는 오른쪽 아래
 */
export const boxCountInside = style({
  flexDirection: 'column',
  alignItems: 'stretch',
  gap: vars.space[2],
});

/** 칸 안 글자 수가 있으면 크기 조절 손잡이를 감춘다(Figma에 없음) */
export const textareaFixed = style({ resize: 'none' });

/** GUI "0/100": `Label/sm` 12/500 `text/tertiary` */
export const countInside = style([
  typography.labelSm,
  {
    alignSelf: 'flex-end',
    color: vars.color.text.tertiary,
    fontVariantNumeric: 'tabular-nums',
  },
]);
