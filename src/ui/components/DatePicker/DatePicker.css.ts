import { globalStyle, style } from '@vanilla-extract/css';

import { IOS_INPUT_FONT_SIZE, IOS_ONLY } from '../../theme/ios';
import { vars } from '../../theme/tokens.css';
import { typography } from '../../theme/typography.css';

/**
 * 네이티브 date/time 입력을 icon input 모양으로 감싼다(GUI `311:1633` 공연 일정 칸).
 * 브라우저 달력 아이콘은 숨기고 칸 어디를 눌러도 피커가 열리게 한다(`showPicker`).
 * 비어 있을 때 브라우저가 그리는 "연도. 월. 일." 대신 placeholder를 겹쳐 보인다.
 */
export const control = style({
  position: 'relative',
  cursor: 'pointer',
  selectors: {
    '&::-webkit-calendar-picker-indicator': { display: 'none' },
    '&[data-empty="true"]:not(:focus)::-webkit-datetime-edit': { color: 'transparent' },
    '&[data-empty="true"]:not(:focus)': { color: 'transparent' },
    '&:disabled': { cursor: 'not-allowed' },
  },
});

/**
 * 앞 아이콘 16(달력 · 시계) — 기본은 그림을 줄인 만큼 선도 가늘다(1.33 — 기본 정보 `748:33480` · 티켓 `821:25649`).
 * `bold`는 줄여도 선 굵기 2(새 공연 만들기 `I55:3185;721:1998` · `I60:3336;721:1998`)
 */
export const boldIcon = style({});
globalStyle(`${boldIcon} > svg > path`, { vectorEffect: 'non-scaling-stroke' });

export const placeholder = style([
  typography.labelMd,
  {
    position: 'absolute',
    // 아이콘(20) + 간격(8) 뒤 — box의 왼쪽 여백 12에서 시작
    left: `calc(${vars.space[3]} + 20px + ${vars.space[2]})`,
    right: vars.space[3],
    pointerEvents: 'none',
    color: vars.color.text.tertiary,
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    '@supports': { [IOS_ONLY]: { fontSize: IOS_INPUT_FONT_SIZE } },
    selectors: {
      '*:focus-within > &': { display: 'none' },
      '[data-disabled="true"] > &': { color: vars.color.interaction.disabledText },
    },
  },
]);
