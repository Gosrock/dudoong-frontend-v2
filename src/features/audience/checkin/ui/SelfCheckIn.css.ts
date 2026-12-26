import { style } from '@vanilla-extract/css';

import { media } from '@/ui/theme/breakpoints';
import { vars } from '@/ui/theme/tokens.css';

/**
 * 셀프 체크인(GUI `2488:6920`~`2488:7439`, 모바일) — 본문이 남은 높이를 채우고 버튼은 화면 아래.
 * PC 프레임은 없다: 폰으로 QR을 찍어 여는 화면이라 가운데 한 열(최대 480 — 디자이너 답 2026-12-25)에 버튼을 본문 바로 아래 둔다.
 */
export const page = style({
  flex: '1 0 auto',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
});

export const screen = style({
  flex: '1 0 auto',
  display: 'flex',
  flexDirection: 'column',
  width: '100%',
  /** 좌우 여백 24씩 포함 */
  maxWidth: 480,
  '@media': { [media.desktop]: { flex: '0 0 auto' } },
});

/** 본문 — 묶음 사이 24. 위 여백은 결과 56(`2488:7091`) · 포스터가 있는 입장 확인 · 티켓 고르기 24(`2490:17089` · `2488:7021`) */
export const body = style({
  flex: '1 0 auto',
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[5],
  padding: `calc(${vars.space[6]} + ${vars.space[5]}) ${vars.space[5]} ${vars.space[5]}`,
  selectors: { '&[data-top="sm"]': { paddingTop: vars.space[5] } },
  '@media': {
    [media.desktop]: {
      paddingTop: vars.space[7],
      selectors: { '&[data-top="sm"]': { paddingTop: vars.space[7] } },
    },
  },
});

/** 하단 버튼(`2488:6980`) — 위 16 · 좌우 24 · 아래 34(아이폰 홈 표시줄 자리 포함 — 시트 `sheetBottomSpace={34}`와 같은 셈) · 사이 8. 티켓이 많아 본문이 길면 화면 아래에 붙어 있다 */
export const actions = style({
  position: 'sticky',
  bottom: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[2],
  padding: `${vars.space[4]} ${vars.space[5]}`,
  paddingBottom: 'max(34px, env(safe-area-inset-bottom))',
  background: vars.color.background.normal,
  '@media': { [media.desktop]: { position: 'static', paddingBottom: vars.space[7] } },
});

/** 상태 아이콘 48(`2488:7489`) */
export const toneIcon = style({ display: 'block', width: 48, height: 48 });

/**
 * 공연 포스터(DS `example poster` mobile 94×133 · r4) — 티켓 고르기 94(`2490:17091`)
 * FIGMA-CUSTOM: 입장 확인은 120×169.8(gui 2490:17089) — DS 크기 94 · 145에 없는 값이라 화면대로. DS 후보(design-system §3)
 */
export const poster = style({
  display: 'block',
  flexShrink: 0,
  width: 120,
  aspectRatio: '94 / 133',
  overflow: 'hidden',
  borderRadius: vars.radius[1],
  background: vars.color.surface.imageBg,
  selectors: { '&[data-size="sm"]': { width: 94 } },
});
export const posterImage = style({
  display: 'block',
  width: '100%',
  height: '100%',
  objectFit: 'cover',
});

/** 문구에 든 줄바꿈(`\n`)을 그대로 */
export const lines = style({ whiteSpace: 'pre-line' });

/** 티켓 한 장(`2488:7029`) — 테두리 r12 · 위아래 12 · 좌우 16 · 사이 12, 고르면 보라 테두리 */
export const ticketRow = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[3],
  width: '100%',
  padding: `${vars.space[3]} ${vars.space[4]}`,
  border: `1px solid ${vars.color.surface.defaultBorder}`,
  borderRadius: vars.radius[4],
  cursor: 'pointer',
  overflowWrap: 'anywhere',
  selectors: {
    '&[data-selected="true"]': { borderColor: vars.color.brand.primary },
    '&[data-disabled="true"]': { opacity: 0.5, cursor: 'not-allowed' },
  },
});

/** 티켓 줄 사이 8 */
export const ticketRows = style({ display: 'flex', flexDirection: 'column', gap: vars.space[2] });

/** 여러 장 결과(`2497:7323`) — 회색 판 r12 · 16 · 줄 사이 16 */
export const batchList = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
  margin: 0,
  padding: vars.space[4],
  listStyle: 'none',
  borderRadius: vars.radius[4],
  background: vars.color.surface.container,
});

/** 결과 한 줄(`2497:7324`) — 티켓 이름 · 번호 ↔ 결과 사이 12 */
export const batchRow = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[3],
});

export const batchTicket = style({ flex: '1 1 0', minWidth: 0, overflowWrap: 'anywhere' });

/** 아이콘 20 + 글자, 사이 4(`2497:7328`) */
export const batchStatus = style({
  display: 'flex',
  alignItems: 'center',
  flexShrink: 0,
  gap: vars.space[1],
});
export const batchIcon = style({ display: 'block', width: 20, height: 20 });
