import { globalStyle } from '@vanilla-extract/css';

import { activeMarker } from '../hooks/activity-marker';
import {
  belowBars,
  HEADER_HEIGHT,
  NOTICE_BANNER_ATTR,
  NOTICE_BANNER_MEASURED_VAR,
  NOTICE_BANNER_VAR,
  SHELL_IMMERSIVE_ATTR,
  TOP_BAR_HEIGHT,
} from './bars';
import { breakpoints, media } from './breakpoints';
import { IOS_INPUT_FONT_SIZE, IOS_ONLY } from './ios';
import { vars } from './tokens.css';

globalStyle('*, *::before, *::after', { boxSizing: 'border-box' });
globalStyle('html, body', { margin: 0, padding: 0 });
/** 상단 바가 고정이라(fix-qa-1101) 포커스 이동·앵커 스크롤이 바 아래로 오게 한다(가려지지 않게 — WCAG 2.4.11) */
globalStyle('html', {
  // 공지 배너도 헤더 아래 고정이라(사용자 요청 2026-12-20) 그 높이까지 — `belowBars`
  scrollPaddingTop: belowBars(HEADER_HEIGHT),
  '@media': { [media.desktop]: { scrollPaddingTop: belowBars(TOP_BAR_HEIGHT) } },
  vars: { [NOTICE_BANNER_VAR]: `var(${NOTICE_BANNER_MEASURED_VAR}, 0px)` },
});
/**
 * 모바일에서 셸 로고 헤더 없이 맨 위부터 그리는 화면(`SHELL_IMMERSIVE_ATTR` — 호스트 홈 · 호스트 설정 등)은 화면이 자기 머리를 그린다 —
 * 배너를 고정하면 그 머리를 가려서, 전처럼 흐름 안 맨 위에 두고 스크롤과 같이 올라간다. 고정이 아니니 배너 높이 변수도 0(🤖)
 */
globalStyle(`html:has(${activeMarker(SHELL_IMMERSIVE_ATTR)})`, {
  '@media': {
    [`screen and (max-width: ${breakpoints.desktop - 1}px)`]: {
      vars: { [NOTICE_BANNER_VAR]: '0px' },
    },
  },
});
globalStyle('body', {
  fontFamily: vars.font.body,
  color: vars.color.text.primary,
  background: vars.color.background.normal,
  WebkitFontSmoothing: 'antialiased',
  wordBreak: 'keep-all',
  overflowWrap: 'anywhere',
});
globalStyle('h1, h2, h3, h4, h5, h6, p', { margin: 0 });
globalStyle('button', { font: 'inherit', color: 'inherit' });
/**
 * iOS에서 입력칸을 누르면 화면이 확대되지 않게(`ios.ts`). `:root`로 컴포넌트의 글자 스타일 클래스 하나보다 앞선다 —
 * 글자가 16보다 큰 입력칸은 `&&`로 제 크기를 지킨다(`SectionTabMenu.css.ts` `fieldInput`)
 */
globalStyle(':root input, :root textarea, :root select', {
  '@supports': { [IOS_ONLY]: { fontSize: IOS_INPUT_FONT_SIZE } },
});
globalStyle('a', { color: 'inherit', textDecoration: 'none' });
globalStyle('img, svg', { display: 'block', maxWidth: '100%' });
/**
 * 축소 모션(P14 접근성): 전환(transition — 토글 손잡이 · 아코디언 화살표 · 진행 막대 등)을 끈다.
 * 애니메이션(keyframes)은 컴포넌트가 각자 정한다 — 오버레이는 즉시, 로더는 느리게 돌고(멈추면 로딩이 안 보인다) 스켈레톤은 멈춘다.
 */
globalStyle('*, *::before, *::after', {
  '@media': {
    '(prefers-reduced-motion: reduce)': {
      transitionDuration: '0.01ms !important',
      transitionDelay: '0s !important',
    },
  },
});
globalStyle(':focus-visible', {
  outline: `2px solid ${vars.color.brand.primary}`,
  outlineOffset: 2,
});

globalStyle(`html:has(${activeMarker(SHELL_IMMERSIVE_ATTR)}) [${NOTICE_BANNER_ATTR}]`, {
  '@media': {
    [`screen and (max-width: ${breakpoints.desktop - 1}px)`]: { position: 'static' },
  },
});
