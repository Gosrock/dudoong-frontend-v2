import { style } from '@vanilla-extract/css';

import { vars } from '@/ui/theme/tokens.css';

/**
 * 패널 안(GUI `759:12049` · Ready `2170:3574` 306 − 패딩 16×2 = 274, 묶음 간격 12). Figma 테두리는 안쪽(폭에 안 더함)이고
 * Popover 테두리 1은 바깥에 더해지므로 272로 두어 판 전체가 306이 되게 한다.
 * 폭을 못 박는다 — `min(274px, 100%)`는 Popover가 내용 폭을 잴 때 100%가 auto로 풀려 4열 격자의 max-content만큼
 * 늘어나 Popover 최대 320까지 넓어졌다(Ready 전수조사 2026-12-06 — 앱 319 ↔ Figma 306). 긴 태그가 있는 분류만
 * `min-content`로 그만큼 넓어진다(태그 글자를 두 줄로 꺾지 않는다 — 스테이징 QA #106 §3)
 */
export const root = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
  width: 272,
  minWidth: 'min-content',
});

/** 분류 하나(GUI `759:12050` — 머리 줄 + 칩, 간격 8) */
export const group = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[2],
  margin: 0,
  padding: 0,
  border: 0,
  minWidth: 0,
});

/** 고른 태그 줄(GUI `2168:5701` — 칩 묶음 + [초기화], 간격 8) */
export const selectedRow = style({
  display: 'flex',
  alignItems: 'flex-start',
  justifyContent: 'space-between',
  gap: vars.space[2],
});

/** 칩 묶음(GUI `2168:5702` — 줄바꿈, 간격 8 · 줄 간격 8) */
export const selectedList = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: vars.space[2],
  minWidth: 0,
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

// FIGMA-CUSTOM: 태그 글자 칸(gui 759:12054 "Frame 1707480345" 4열 격자) 커스텀 → 커스텀 TagPanel.css.ts. DS 후보(design-system §3)
export const tags = style({
  display: 'grid',
  // 칸은 4등분이되 태그 글자보다 좁아지지 않는다 — '어쿠스틱·포크'(68px)가 57px 칸에서 '·' 뒤로 두 줄이 됐다(스테이징 QA #106 §3).
  // 긴 태그가 있는 분류만 그 칸이 넓어지고 나머지 칸이 나눠 줄어든다(4열 · 간격 그대로)
  gridTemplateColumns: 'repeat(4, minmax(max-content, 1fr))',
  columnGap: vars.space[4],
  rowGap: vars.space[2],
});

/**
 * 글자 줄 높이 14 — `Label/sm`은 14.4지만 Figma 글자 칸은 14로 떨어져 줄 간격이 22다(GUI `2170:3602` → `2170:3606`).
 * 14.4면 열 줄이 쌓여 판이 4 길어진다(298 ↔ 294)
 */
const LINE = '14px';

/** 분류 이름 — 12 Bold(GUI `2170:3599` · `2168:5660` — `Label/sm`에 굵기만 700을 건 글자) */
export const groupLabel = style({ selectors: { '&&': { fontWeight: 700, lineHeight: LINE } } });

/** 태그 글자 */
export const tagText = style({ selectors: { '&&': { lineHeight: LINE } } });

/** 분류 사이 구분선 — `surface/container` · 높이를 차지하지 않는다(GUI `2170:3609` 높이 0 · #f7f7f6) */
export const rule = style({
  selectors: {
    '&&&': {
      height: 0,
      background: 'none',
      boxShadow: `0 0 0 0.5px ${vars.color.surface.container}`,
    },
  },
});

/** 누르는 자리 24를 글자 줄(14) 위아래로 나눠 넓힌 몫 — 줄 간격 22(GUI `2170:3601`)에는 들어가지 않는다 */
const TAG_HIT = `calc((24px - ${LINE}) / 2)`;

/** 태그 하나 — 글자만(고른 것 primary, 아니면 tertiary) */
export const tag = style({
  // 글자(span)를 블록으로 — 인라인이면 버튼의 줄 높이가 더해져 줄 간격이 27로 벌어진다
  display: 'grid',
  minWidth: 0,
  margin: `calc(${TAG_HIT} * -1) 0`,
  padding: `${TAG_HIT} 0`,
  border: 0,
  background: 'none',
  textAlign: 'left',
  wordBreak: 'keep-all',
  color: vars.color.text.tertiary,
  cursor: 'pointer',
  selectors: {
    '&[aria-pressed="true"]': { color: vars.color.text.primary },
    '&:hover': { color: vars.color.text.secondary },
    '&[aria-pressed="true"]:hover': { color: vars.color.text.primary },
    '&:focus-visible': {
      outline: `2px solid ${vars.color.brand.primary}`,
      outlineOffset: 2,
      borderRadius: vars.radius[1],
    },
  },
});

/** [초기화](GUI `2168:5717` · `2168:5612` — 11 Regular tertiary, 밑줄, 좌우 8). 높이는 칩과 같은 22(Figma 21) */
export const reset = style({
  display: 'inline-flex',
  alignItems: 'center',
  flexShrink: 0,
  height: 22,
  padding: `0 ${vars.space[2]}`,
  border: 0,
  background: 'none',
  color: vars.color.text.tertiary,
  textDecoration: 'underline',
  textUnderlineOffset: 2,
  whiteSpace: 'nowrap',
  cursor: 'pointer',
  selectors: {
    '&:hover': { color: vars.color.text.secondary },
    '&:focus-visible': { outline: `2px solid ${vars.color.brand.primary}`, outlineOffset: 2 },
  },
});
