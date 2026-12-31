import { style } from '@vanilla-extract/css';

import { MOBILE_SCREEN_CENTER_OFFSET } from '@/ui/theme/bars';
import { media } from '@/ui/theme/breakpoints';
import { vars } from '@/ui/theme/tokens.css';

/**
 * 로그인·세션 만료(GUI `2386:24635`, 390×844 — 2026-12-19 #544) — 셸 본문 높이를 채우고 묶음(일러스트 · 안내 · 버튼)을 세운다.
 * GUI는 묶음이 화면 전체(상태 바 · 헤더 포함)의 세로 가운데라 아래를 헤더 몫만큼 더 비운다(`MOBILE_SCREEN_CENTER_OFFSET`).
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
    '&::before': { content: '""', flex: '1 1 0px' },
    '&::after': { content: '""', flex: `1 1 ${MOBILE_SCREEN_CENTER_OFFSET}px` },
  },
  '@media': {
    [media.desktop]: {
      paddingTop: vars.space[9],
      paddingBottom: vars.space[9],
      selectors: {
        '&::after': { flex: '1 1 0px' },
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

/** 주문 안내(#783) — 버튼과 같은 폭에서 어절 단위로 줄을 바꾼다 */
export const notice = style({ maxWidth: 294, wordBreak: 'keep-all' });
