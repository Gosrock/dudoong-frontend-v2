import { style, styleVariants } from '@vanilla-extract/css';

import { vars } from '@/ui/theme/tokens.css';
import { typography } from '@/ui/theme/typography.css';

/** 묶음(호스트 · 두둥) 사이 12 */
export const root = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
  minWidth: 0,
});

/** `note` — 규정 글(GUI `1999:3045` · `2390:33249` Body/sm 13 · secondary-label). `body` — 판매정보 · 호스트 주문상세 본문(Body/md 14) */
export const tone = styleVariants({
  note: [typography.bodySm, { color: vars.color.text.secondaryLabel }],
  body: [typography.bodyMd, { color: vars.color.text.primary }],
});

/** 묶음 이름 ↔ 글 4 */
export const block = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[1],
  minWidth: 0,
});

export const title = style({ margin: 0, color: vars.color.text.primary });

/** 호스트가 쓴 글 — 줄바꿈을 그대로, 띄어쓰기 없는 긴 글 · 주소도 칸 안에서 끊는다 */
export const hostText = style({ margin: 0, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' });

/** 번호 목록 — 글자 시작은 Figma 번호 목록 들여쓰기 1.5em(체크아웃 `bodyList`와 같다) */
export const numbered = style({ margin: 0, paddingInlineStart: '1.5em', overflowWrap: 'anywhere' });

/** 번호 없이 문단처럼(판매정보 · 호스트 주문상세) — 문단 사이 8 */
export const plain = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[2],
  margin: 0,
  padding: 0,
  listStyle: 'none',
  overflowWrap: 'anywhere',
});
