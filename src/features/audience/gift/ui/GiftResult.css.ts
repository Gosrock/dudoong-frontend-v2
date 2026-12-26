import { style } from '@vanilla-extract/css';

import { media } from '@/ui/theme/breakpoints';
import { vars } from '@/ui/theme/tokens.css';

/**
 * 선물 결과·상태 화면 틀 — GUI 2026-12-12 Ready: 링크 생성 완료 `908:13105` · 취소 완료 `2301:72564` · 반송 완료 `2301:75256` ·
 * 거절 완료 `2301:75335` · 취소된 선물 `2301:86880`(390 — 모두 헤더 아래 111에서 시작). 내용 묶음 342폭.
 * PC(1024~)는 같은 묶음을 상단 바 아래 세로 가운데에, 위아래 80(`2322:90227` 링크 생성 완료 · `2322:90358` 취소 완료 — 1440).
 */
export const page = style({
  flex: '1 0 auto',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  width: '100%',
  // 헤더 아래 111 → 80 + 32
  padding: `calc(${vars.space[10]} + ${vars.space[6]}) ${vars.space[5]} ${vars.space[9]}`,
  '@media': {
    [media.desktop]: { justifyContent: 'center', paddingBlock: 80 },
  },
});

export const content = style({
  width: '100%',
  maxWidth: 342,
});

/** 버튼 줄 — 하나면 꽉 차게, 둘이면 같은 폭 간격 12(GUI 165 · 165) */
export const actions = style({
  display: 'grid',
  gridAutoFlow: 'column',
  gridAutoColumns: '1fr',
  gap: vars.space[3],
  width: '100%',
});
