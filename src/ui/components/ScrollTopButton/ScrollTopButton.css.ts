import { style } from '@vanilla-extract/css';

import { media } from '../../theme/breakpoints';
import { vars } from '../../theme/tokens.css';

/**
 * 맨 위로 — Figma 컴포넌트 "맨 위로가기"(모바일 `2571:3936` · PC `2571:3996`, 2026-12-26): 40 원 · 바탕 `text/primary` #141413 ·
 * 아이콘 #f7f7f6 · 그림자 없음. 자리는 화면 오른쪽 아래 24 · PC는 본문 오른쪽 끝. 옛 모양(보라 Primary + `drop shadow`, #205 · #423)을 바꿨다.
 * 스크롤 전에는 숨긴다(`data-visible`이 없을 때 — 이슈 #92-8). `visibility`라 포커스·스크린리더에서도 빠진다.
 */
export const root = style({
  position: 'fixed',
  right: vars.space[5],
  bottom: `calc(${vars.space[5]} + env(safe-area-inset-bottom))`,
  zIndex: 10,
  width: 40,
  height: 40,
  background: vars.color.text.primary,
  opacity: 0,
  visibility: 'hidden',
  transition: 'opacity 0.2s, visibility 0.2s',
  selectors: {
    '&[data-visible]': { opacity: 1, visibility: 'visible' },
  },
  '@media': {
    // PC — 본문(최대 1280) 오른쪽 끝에 맞춘다: 1024에서 40 · 1440에서 80(GUI `1979:2281` · `1970:2153` · `1989:28156`, 2026-11-22).
    // 40 = 32 + 8(`space[7]`은 PC 48 — 작업 #8)
    [media.desktop]: {
      right: `max(calc(${vars.space[6]} + ${vars.space[2]}), calc((100vw - 1280px) / 2))`,
    },
    '(prefers-reduced-motion: reduce)': { transition: 'none' },
  },
});
