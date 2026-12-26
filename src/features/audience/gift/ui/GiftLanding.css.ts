import { style } from '@vanilla-extract/css';

import { CARD_WIDTH } from '@/features/audience/ticket/ui/TicketTab.css';
import { vars } from '@/ui/theme/tokens.css';

/** 선물 받기 화면 — GUI `2301:71853`(390). 포스터 294 + 공연 정보 + 버튼 줄 342. PC는 같은 묶음을 가운데로(디자인 없음) */
export const page = style({
  flex: '1 0 auto',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  width: '100%',
  // 위 56(GUI 헤더 아래 40 + 묶음 패딩 16 → 48 + 8)
  padding: `${vars.space[8]} ${vars.space[5]} ${vars.space[9]}`,
  paddingTop: `calc(${vars.space[8]} + ${vars.space[2]})`,
});

/**
 * 보낸 사람 줄이 있는 받기 화면(`2301:71797` · `2301:71853`, 2026-12-12 Ready) — 글자가 헤더 아래 16(본문 패딩 16),
 * 글자 21 + 간격 24 뒤 포스터(헤더 아래 61)
 */
export const pageWithSender = style([page, { paddingTop: vars.space[4] }]);

export const content = style({
  width: '100%',
  maxWidth: 342,
});

/** 포스터 — `2301:71853` "image 182-1" 294×416 · 모서리 16 · 그림자(티켓탭 카드와 같다). 없거나 깨지면 빈 상자(Q26 기본안) */
export const poster = style({
  position: 'relative',
  width: CARD_WIDTH,
  aspectRatio: '294 / 416',
  borderRadius: vars.radius[5],
  overflow: 'hidden',
  background: vars.color.surface.imageBg,
  boxShadow: vars.shadow.drop,
});

/** 포스터 오른쪽 위 상태 칩(`2301:71807` — 위 · 오른쪽 12) */
export const posterChip = style({
  position: 'absolute',
  top: vars.space[3],
  right: vars.space[3],
  display: 'flex',
});

export const posterImage = style({
  display: 'block',
  width: '100%',
  height: '100%',
  objectFit: 'cover',
});

/** 버튼 두 개 같은 폭, 간격 12(GUI 166 · 164) */
export const actions = style({
  display: 'grid',
  gridAutoFlow: 'column',
  gridAutoColumns: '1fr',
  gap: vars.space[3],
  width: '100%',
});

/** 결과 틀(`GiftResult`)을 감싸는 main — 셸 본문 높이를 채워 묶음이 세로 가운데쯤 오게 */
export const fill = style({
  flex: '1 0 auto',
  display: 'flex',
  flexDirection: 'column',
});
