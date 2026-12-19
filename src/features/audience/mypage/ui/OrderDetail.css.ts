import { style } from '@vanilla-extract/css';

import { vars } from '@/ui/theme/tokens.css';

/** 주문상세(`OrderDetailView`) 조각 모양 — GUI `1175:19046` · `1175:19358` · `1175:19628` */

/** 주문 요약(gui `1175:19365` — 위아래 12 · 좌우 24) */
export const summary = style({
  padding: `${vars.space[3]} ${vars.space[5]}`,
});

/** 옵션 응답 판(gui `1175:19385` — 채움 `surface/container` · 위아래 12 · 좌우 24 · 간격 16) */
export const optionBox = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
  padding: `${vars.space[3]} ${vars.space[5]}`,
  background: vars.color.surface.container,
});

/** 승인거절 사유 설명 줄(gui `1175:19927` — 아래 선 · 위아래 12 · 좌우 24, 설명 + 문의 버튼 56) */
export const refuseBody = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[3],
  padding: `${vars.space[3]} ${vars.space[5]}`,
  borderBottom: `1px solid ${vars.color.surface.defaultBorder}`,
});

/** 주문상세 결제정보 아래 [토스 앱에서 송금하기](B23) — 행 좌우 여백에 맞춘다 */
export const tossTransfer = style({
  padding: `${vars.space[2]} ${vars.space[5]} ${vars.space[3]}`,
});

/**
 * 하단 고정 바(GUI `2360:8752` — Design Sync #529, 스크롤 FIXED): 흰 바탕 · 위 테두리 `surface/default-border` · 위아래 16 · 좌우 24,
 * [💬](DS Button Secondary Large 아이콘만 56) + [주문취소 요청하기](Secondary Large, 남은 폭) 간격 8. PC 프레임이 없어 PC는 바를 화면 폭에 두고
 * 버튼 줄만 본문 열(640) 폭으로(🤖 — 체크아웃 하단 바와 같은 방식)
 */
export const bottomBar = style({
  position: 'fixed',
  insetInline: 0,
  bottom: 0,
  zIndex: 1,
  padding: `${vars.space[4]} ${vars.space[5]}`,
  paddingBottom: `calc(${vars.space[4]} + env(safe-area-inset-bottom))`,
  borderTop: `1px solid ${vars.color.surface.defaultBorder}`,
  background: vars.color.background.normal,
});

export const bottomBarRow = style({
  display: 'flex',
  gap: vars.space[2],
  maxWidth: 640,
  margin: '0 auto',
});

/** 고정 바에 본문 끝이 가리지 않게 바 높이만큼 비운다 — 버튼 56 + 위아래 16 · 16 + 테두리 1(+ 홈 인디케이터) */
export const bottomBarSpace = style({
  flexShrink: 0,
  height: `calc(${vars.space[4]} * 2 + 57px + env(safe-area-inset-bottom))`,
});

/** [주문취소 요청하기] — 남은 폭(gui `2360:8755` 278) */
export const bottomBarGrow = style({ flex: 1, minWidth: 0 });

/** 맨 위로 — 바가 있으면 바 위로(gui `2360:20614`, 바 위 오른쪽). 오른쪽 자리는 공용 버튼 값 그대로 */
export const scrollTop = style({
  selectors: {
    [`${bottomBar} &`]: {
      position: 'absolute',
      bottom: `calc(100% + ${vars.space[5]})`,
    },
  },
});
