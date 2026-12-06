import { style } from '@vanilla-extract/css';

import { media } from '@/ui/theme/breakpoints';
import { vars } from '@/ui/theme/tokens.css';

/**
 * 주문 완료 — GUI `939:27829`(390) · PC `1989:32727`(1440). 두 프레임 모두 묶음(그림 · 문구 · 버튼)이 화면 세로 가운데라
 * 머리 아래 남은 높이의 가운데에 둔다(작업 #8 — 옛 판은 위 여백 80으로 위쪽에 붙음).
 */
export const page = style({
  flex: '1 0 auto',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  padding: `${vars.space[6]} ${vars.space[5]}`,
});

/** 묶음 폭 — 모바일 342(화면 390 − 좌우 24), PC 384(GUI `1989:32943` — 버튼 180 × 2 + 24). 그림 · 문구 · 버튼 사이 24 */
export const content = style({
  maxWidth: 390,
  '@media': { [media.desktop]: { maxWidth: 384 } },
});

/** 완료 그림 — 모바일 170(GUI `939:28050`), PC 200(GUI `1989:32729` `img_예매완료` 200 — 그림 190) */
export const illustration = style({
  '@media': { [media.desktop]: { width: 200, height: 'auto' } },
});

/** 두 버튼 같은 폭, 간격 모바일 12(GUI 버튼 166 · 164 — 반올림) · PC 24(GUI `1989:32938`) */
export const actions = style({
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gap: vars.space[3],
  width: '100%',
  '@media': { [media.desktop]: { gap: vars.space[5] } },
});
