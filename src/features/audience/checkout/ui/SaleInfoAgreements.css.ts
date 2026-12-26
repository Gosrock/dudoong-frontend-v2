import { style } from '@vanilla-extract/css';

import { rowInline } from '@/ui/theme/row-inset.css';
import { vars } from '@/ui/theme/tokens.css';
import { typography } from '@/ui/theme/typography.css';

/**
 * 동의 줄 — DS list `second-radio`(`2251:12608` 등): 390×48 · 안쪽 12 · 24 · 위아래 선, 왼쪽 체크 + 글자, 오른쪽 ⌄ 24.
 * FIGMA-CUSTOM: 체크 왼쪽 + 펼침 ⌄ 조합이 코드 `InfoRow`·`Accordion`에 없어 화면 css(#415)
 */
export const row = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: vars.space[4],
  minHeight: 48,
  padding: `${vars.space[3]} ${rowInline}`,
  borderTop: `1px solid ${vars.color.surface.defaultBorder}`,
  borderBottom: `1px solid ${vars.color.surface.defaultBorder}`,
  background: vars.color.background.normal,
});

/** 줄 글자 — `Label/md` 14 · `text/secondary-label`(GUI `1054:237`) */
export const label = style([typography.labelMd, { color: vars.color.text.secondaryLabel }]);

/** 필수 표시 `*` — 글자 뒤 빨강(GUI). 장식이라 읽지 않는다 */
export const requiredMark = style({ color: vars.color.text.dangerLabel });

/** 펼침 단추 — ⌄ 24, 펴면 ⌃(GUI `drop down` · `drop up`) */
export const toggle = style({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  padding: 0,
  border: 'none',
  background: 'transparent',
  color: vars.color.text.secondaryLabel,
  cursor: 'pointer',
  transition: 'transform 150ms ease',
  selectors: {
    '&[data-state="open"]': { transform: 'rotate(180deg)' },
    '&:focus-visible': { outline: `2px solid ${vars.color.brand.primary}`, outlineOffset: 2 },
  },
});

/** 체크하지 않고 낼 때의 오류 — 줄과 같은 좌우 */
export const errorRow = style({ padding: `${vars.space[2]} ${rowInline}` });

/** 펼친 규정 상자 — 아래 상자(두둥티켓 고지 · 중개자 문장)와 한 판으로 보이게 아래 안쪽 없음 */
export const boxHead = style({ paddingBottom: 0 });

/** 늘 보이는 상자(두둥티켓 고지 · 중개자 문장) — 규정을 펴면 목록 아래 16(GUI 빈 줄)으로 이어진다 */
export const boxTail = style({ paddingTop: vars.space[4] });
