import { style } from '@vanilla-extract/css';

import { rowInline, rowInlinePadding } from '@/ui/theme/row-inset.css';
import { vars } from '@/ui/theme/tokens.css';

/** 결제정보 첫 줄 아래 닉네임 안내(이슈 #106 §4) — InfoRow와 같은 좌우 24 */
export const depositorHint = style({
  padding: `${vars.space[2]} ${rowInline} ${vars.space[3]}`,
});

/**
 * 입금 확인 창 카드 안 안내 — 12 / 600
 * FIGMA-CUSTOM: 굵기(gui I2251:13535;217:1279 · I1989:32688;217:1279 — `Label/sm`에 없는 600) → Figma대로
 */
export const cardHint = style({ fontWeight: 600 });

/** 결제방식 버튼 줄 — 위아래 16 · 좌우는 줄과 같게(모바일 24 · PC 왼쪽 열 0 — GUI `1999:3009`) */
export const channelRow = style({
  padding: `${vars.space[4]} ${rowInline}`,
});

/** 입금 확인 창 카드 묶음 — 카드 사이 16(GUI `567:9756` 묶음 간격 16) */
export const summaryCards = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
});

/**
 * 흰 카드 — 흰 판 · 테두리 `surface/default-border` · 모서리 12 · 안쪽 없음(줄이 좌우 16 · 위아래 12를 가진다 — Ready `567:9468`
 * 카드 안 `list` 좌우 16 `2251:13535` 등. 옛 판 24에서 Ready 전수조사 2026-12-06에 고침)
 */
export const summaryCard = style({
  vars: { [rowInlinePadding]: vars.space[4] },
  overflow: 'hidden',
  border: `1px solid ${vars.color.surface.defaultBorder}`,
  borderRadius: vars.radius[4],
  background: vars.color.background.normal,
});
