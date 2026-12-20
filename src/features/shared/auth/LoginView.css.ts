import { style } from '@vanilla-extract/css';

import { media } from '@/ui/theme/breakpoints';
import { vars } from '@/ui/theme/tokens.css';

/**
 * 로그인·세션 만료(GUI `2386:24635`, 390×844 — 2026-12-19 #544) — 셸 본문 높이를 채우고 묶음(일러스트 · 안내 · 버튼)을 세운다.
 * GUI는 묶음이 가운데보다 위다(헤더 아래 167 · 묶음 288 · 아래 278 ≈ 3:5) — 남는 높이를 위 3 : 아래 5로 나눠 같은 비율을 지킨다.
 * PC(GUI `2402:37557` "[WEB] 로그인 화면", 1440×844 — Design Sync #558 2026-12-20)는 상단 바 아래 본문(`2402:37559`)의
 * 한가운데(위아래 같은 여백, 최소 80 — PC `space[9]`)라 위 1 : 아래 1.
 */
export const main = style({
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  padding: `${vars.space[5]} ${vars.space[5]}`,
  selectors: {
    '&::before': { content: '""', flex: 3 },
    '&::after': { content: '""', flex: 5 },
  },
  '@media': {
    [media.desktop]: {
      paddingTop: vars.space[9],
      paddingBottom: vars.space[9],
      selectors: {
        '&::before': { flex: 1 },
        '&::after': { flex: 1 },
      },
    },
  },
});

/** 묶음(`2386:24638` — 세로, 간격 16, 가운데 정렬). PC `2402:37559`는 간격 24(`space[5]`) */
export const content = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: vars.space[4],
  width: '100%',
  '@media': { [media.desktop]: { gap: vars.space[5] } },
});

/** 버튼 자리(`2386:24810` "본문" — 위아래 16, 안쪽 폭 294: 안내 ↔ 버튼 16 + 16 = 32) */
export const action = style({
  display: 'flex',
  justifyContent: 'center',
  width: '100%',
  maxWidth: 294,
  padding: `${vars.space[4]} 0`,
});
