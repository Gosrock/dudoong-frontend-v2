import { style } from '@vanilla-extract/css';

import { media } from '@/ui/theme/breakpoints';
import { vars } from '@/ui/theme/tokens.css';

/**
 * 셀프 체크인(GUI `2488:6920`~`2488:7439`, 모바일) — 본문이 남은 높이를 채우고 버튼은 화면 아래.
 * PC 프레임은 없다: 폰으로 QR을 찍어 여는 화면이라 가운데 390폭 한 열에 버튼을 본문 바로 아래 둔다.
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
  /** 내용 390 + 좌우 여백 24씩 */
  maxWidth: 438,
  '@media': { [media.desktop]: { flex: '0 0 auto' } },
});

/** 본문 — 묶음 사이 24. 위 여백은 결과 56(`2488:7091`) · 티켓 고르기 24(`2488:7021`) */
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

/** 하단 버튼(`2488:6980`) — 위 16 · 좌우 24 · 사이 8. 티켓이 많아 본문이 길면 화면 아래에 붙어 있다 */
export const actions = style({
  position: 'sticky',
  bottom: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[2],
  padding: `${vars.space[4]} ${vars.space[5]}`,
  paddingBottom: `calc(${vars.space[4]} + env(safe-area-inset-bottom))`,
  background: vars.color.background.normal,
  '@media': { [media.desktop]: { position: 'static', paddingBottom: vars.space[7] } },
});

/** 상태 아이콘 48(`2488:7489`) */
export const toneIcon = style({ display: 'block', width: 48, height: 48 });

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

/** 티켓 줄 사이 8 — `RadioGroup` 기본(12) 대신 */
export const ticketRows = style({ display: 'flex', flexDirection: 'column', gap: vars.space[2] });
