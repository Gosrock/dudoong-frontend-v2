import { createVar, fallbackVar, style } from '@vanilla-extract/css';

import { vars } from './tokens.css';

/**
 * 정보 줄(`InfoRow` · `Accordion` 트리거 — Figma `list`)의 좌우 안쪽 여백. 기본은 24(화면 폭 줄).
 * 줄이 카드 · 열 안에 들어가 좌우가 바깥 칸과 맞아야 하면(GUI `[WEB] 공연결제` `1999:2893` — list 좌우 0) 감싸는 요소에서
 * `vars: { [rowInlinePadding]: '0' }`으로 바꾼다
 */
export const rowInlinePadding = createVar();

export const rowInline = fallbackVar(rowInlinePadding, vars.space[5]);

/**
 * 아래 선을 그리는 First 줄 표시(`InfoRow`). 바로 아래 `Accordion`이 이걸 보고 자기 위 선을 비운다 —
 * 컴포넌트끼리 서로의 `.css.ts`를 import하지 않게 theme에 둔다(patterns §7)
 */
export const firstRow = style({});
