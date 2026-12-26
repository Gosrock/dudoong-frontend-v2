import { globalStyle, style } from '@vanilla-extract/css';

import { vars } from '../../theme/tokens.css';

/** 브라우저 기본 지우기(×)를 숨기고 우리 버튼을 쓴다 */
export const control = style({
  selectors: {
    '&::-webkit-search-cancel-button': { appearance: 'none' },
    '&::-webkit-search-decoration': { appearance: 'none' },
  },
});

export const clear = style({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  width: 20,
  height: 20,
  padding: 0,
  border: 'none',
  borderRadius: vars.radius.full,
  background: 'transparent',
  color: vars.color.text.tertiary,
  cursor: 'pointer',
  selectors: {
    '&:hover': { color: vars.color.text.secondary },
    '&:focus-visible': { outline: `2px solid ${vars.color.brand.primary}`, outlineOffset: 2 },
  },
});
globalStyle(`${clear} > svg`, { width: 20, height: 20 });

/**
 * 오른쪽 검색 아이콘 — Figma `73:6`(gui `I1184:33834;73:6`)은 20 틀에 따로 그린 돋보기(선 2)라 아이콘 `search` 20을 쓴다. icon input의
 * 앞 아이콘 16 규칙(`Input.css.ts` adornment)보다 앞서야 해서 선택자를 한 단계 높인다(M-2 2026-11-08).
 * FIGMA-CUSTOM: 색 #AAAAAA는 토큰에 없는 Figma 직접 값 그대로(Ready 검색칸 전부)
 */
export const searchIcon = style({ selectors: { '&&': { color: '#AAAAAA' } } });
globalStyle(`span${searchIcon} > svg`, { width: 20, height: 20, margin: 0 });
