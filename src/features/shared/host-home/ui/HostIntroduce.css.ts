import { style } from '@vanilla-extract/css';

import { vars } from '@/ui/theme/tokens.css';

/** 소개글 + [더보기] — 사이 4(GUI `1452:41511`) */
export const root = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: vars.space[1],
  width: '100%',
});

/**
 * 줄바꿈은 살리고 공백은 접는다(`pre-line`) — `pre-wrap`이면 셋째 줄 끝 공백이 남아 말줄임이 "기대해 ."처럼 떨어진다
 * (Ready 전수조사 2026-12-06 `1464:4953` · `1495:9120`, Figma "유…")
 */
export const text = style({ whiteSpace: 'pre-line', overflowWrap: 'anywhere' });

/**
 * 3줄 클램프(GUI "소개글_3줄" `1464:5016`). 가운데 정렬에서 Chrome은 말줄임(…)을 줄 끝 바깥에 그려 `overflow: hidden`에 반쯤 잘린다 —
 * 좌우 0.5em 여백을 주고 같은 만큼 바깥으로 넓혀(글줄 폭은 그대로) 말줄임이 그 여백 안에 보이게 한다
 */
export const clampBox = style({
  display: '-webkit-box',
  WebkitBoxOrient: 'vertical',
  WebkitLineClamp: 3,
  overflow: 'hidden',
  paddingInline: '0.5em',
  marginInline: '-0.5em',
});

/** [더보기 ⌄] · [접기 ⌃] — Label/md `text/tertiary` + 16 아이콘, 사이 2(GUI `1464:5029`) */
export const toggle = style({
  display: 'inline-flex',
  alignItems: 'center',
  gap: 2,
  padding: 0,
  border: 0,
  background: 'none',
  color: vars.color.text.tertiary,
  cursor: 'pointer',
  selectors: {
    '&:focus-visible': { outline: `2px solid ${vars.color.brand.primary}`, outlineOffset: 2 },
  },
});

export const toggleIcon = style({ width: 16, height: 16, flexShrink: 0 });
