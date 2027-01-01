import { globalStyle, style } from '@vanilla-extract/css';

import { media } from '../../theme/breakpoints';
import { vars } from '../../theme/tokens.css';
import { typography, typographySpecs } from '../../theme/typography.css';
import { adornment, box } from '../Input/Input.css';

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
    // 아이폰 사파리는 값을 가운데로 그린다 — placeholder · 시안처럼 왼쪽
    '&::-webkit-date-and-time-value': { textAlign: 'left' },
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
  typography.labelLg,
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
    selectors: {
      '*:focus-within > &': { display: 'none' },
      '[data-disabled="true"] > &': { color: vars.color.interaction.disabledText },
    },
  },
]);

/**
 * 밑줄 모양(`look="line"`, DS `date` · `time` — GUI `2787:17263` · `2787:17290`, #831) — 1024 아래에서 높이 44 · 아래 선 1 · 아이콘 20 · 글자 20
 */
export const line = style({});
globalStyle(`${line}${line} > ${box}`, {
  '@media': { [media.belowDesktop]: { minHeight: 44, borderBottomWidth: 1 } },
});
globalStyle(`${line} ${adornment}${adornment} > svg`, {
  '@media': { [media.belowDesktop]: { width: 20, height: 20, margin: 0 } },
});
globalStyle(`${line} ${placeholder}`, {
  '@media': {
    [media.belowDesktop]: {
      left: `calc(20px + ${vars.space[2]})`,
      right: 0,
      fontSize: typographySpecs.headingMd.size,
      lineHeight: typographySpecs.headingMd.lineHeight,
    },
  },
});
