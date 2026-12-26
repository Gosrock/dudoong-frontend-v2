import { style } from '@vanilla-extract/css';

import { vars } from '@/ui/theme/tokens.css';

/**
 * 알림함 팝오버 상자(GUI `2615:12730` · `2633:7060`) — 360×480 · 모서리 20 · 그림자 `drop shadow2`, 테두리 없음. 프로필 메뉴(`AccountMenu`)와 같은 면.
 * FIGMA-CUSTOM: 직접 그린 상자 → DS `Popover`에 없는 크기 · 모서리라 커스텀. 낮은 화면에서는 남은 높이까지 줄고 안에서 스크롤한다(🤖)
 */
export const content = style({
  zIndex: vars.zIndex.popover,
  width: 360,
  height: 'min(480px, var(--radix-popover-content-available-height))',
  boxSizing: 'border-box',
  overflow: 'hidden',
  background: vars.color.background.normal,
  color: vars.color.text.primaryLabel,
  borderRadius: vars.radius[6],
  boxShadow: vars.shadow.drop2,
  outline: 'none',
});
