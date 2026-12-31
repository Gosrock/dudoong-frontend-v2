import { globalStyle, style } from '@vanilla-extract/css';

import * as field from '@/ui/components/Input/Input.css';
import { media } from '@/ui/theme/breakpoints';
import { colors } from '@/ui/theme/colors';
import { vars } from '@/ui/theme/tokens.css';

/**
 * 티켓 폼 칸 묶음(`TicketFormFields` · `TicketFormToggles` · `RefundObligationField`) — 화면 틀은 `TicketFormView.css.ts`.
 * DS 컴포넌트(`Input` · `RadioGroup`)에 붙이는 클래스는 `'&&'`로 세기를 올린다 — 화면을 나누면 이 CSS와 DS CSS가 다른 청크가 되고
 * 페이지의 `<link>` 순서가 import 순서를 따르지 않아, 같은 세기면 DS 기본값이 이긴다(320 리플로가 그래서 깨졌었다).
 */

/** 라디오 줄 간격 34(`767:46664` · `821:25649`) — 토큰에 없는 값 그대로 */
const RADIO_GAP = 34;
export const radios = style({
  selectors: { '&&': { display: 'flex', alignItems: 'center', gap: RADIO_GAP } },
});

/** 판매 수량: [무제한] [수량 지정 | 0 장] — 모바일 한 줄 */
export const supplyRow = style({
  selectors: {
    '&&': {
      display: 'flex',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: RADIO_GAP,
      '@media': { [media.desktopS]: { gap: vars.space[4] } },
    },
  },
});

globalStyle(`${supplyRow} label`, { whiteSpace: 'nowrap' });

/** [수량 지정 | 칸] 사이 12. 줄에서 남는 폭을 받아 칸이 오른쪽 끝까지 간다(모바일 135 · PC 101) */
export const supplyCount = style({
  display: 'flex',
  alignItems: 'center',
  flex: '1 1 0',
  minWidth: 'min-content',
  gap: vars.space[3],
});

/** 금액 칸 195(GUI `767:46709`) · 수량 칸은 남는 폭(모바일 `767:46664` 135 · PC `821:25649` 101) — 88보다 좁아지면 줄을 바꾼다 */
export const narrow = style({ selectors: { '&&': { width: 195, maxWidth: '100%' } } });
export const count = style({
  selectors: {
    '&&': {
      flex: '1 1 88px',
      width: 88,
      minWidth: 88,
      maxWidth: 135,
    },
  },
});

/** 모바일 가격 · 판매 수량 사이 16(`767:46571`), 넓은 PC는 가격 | 판매 수량 두 칸 한 줄(`821:25116`) */
export const priceSupply = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
  '@media': {
    [media.desktopS]: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: `0 ${vars.space[6]}`,
    },
  },
});
/** 판매 수량은 남는 폭(1440 기준 290) — [무제한 | 수량 지정 | 칸]이 들어가지 않으면 가격 아래로 내려간다(1280은 오른쪽 판을 침범했다) */
globalStyle(`${priceSupply} > *:last-child`, {
  '@media': { [media.desktopS]: { flex: '1 1 282px', minWidth: 0 } },
});

/** 나란한 칸 사이 10(계좌 · 날짜/시각 — `767:46664` · `821:25649`) — 토큰에 없는 값 그대로 */
const FIELD_GAP = 10;

/** 계좌: [은행 | 예금주] + 계좌번호 */
export const account = style({
  display: 'flex',
  flexDirection: 'column',
  gap: FIELD_GAP,
  width: '100%',
});
export const accountRow = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
  gap: FIELD_GAP,
});

/** 판매 기간 상자 — 모바일 회색(`767:46768` 모서리 16 · 패딩 12 16 24 · 간격 16), PC는 판 안이라 배경 없음 · 아래 12 · 간격 0(`821:25649`) */
export const period = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
  padding: `${vars.space[3]} ${vars.space[4]} ${vars.space[5]}`,
  borderRadius: vars.radius[5],
  background: vars.color.surface.container,
  '@media': {
    [media.desktopS]: { gap: 0, padding: `0 0 ${vars.space[3]}`, background: 'transparent' },
  },
});

/** 판매 시작 · 종료 묶음 — 위 8 · 제목 ↔ 칸 8 */
export const periodGroup = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[2],
  width: '100%',
  paddingTop: vars.space[2],
});

export const periodHead = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[2],
});

/** 즉시 판매 체크 — 상자 16 · 글자 사이 4. 줄 높이(17)보다 넓게 위아래로 눌리는 자리 25 */
export const startNow = style({
  position: 'relative',
  display: 'inline-flex',
  alignItems: 'center',
  gap: vars.space[1],
  color: vars.color.text.primaryLabel,
  cursor: 'pointer',
  '::before': { content: '""', position: 'absolute', inset: '-4px 0' },
  selectors: {
    '&[data-disabled]': { color: vars.color.interaction.disabledText, cursor: 'not-allowed' },
  },
});
export const startNowBox = style({ selectors: { '&&': { width: 16, height: 16 } } });
globalStyle(`${startNowBox} svg`, { width: 16, height: 16 });

/**
 * FIGMA-CUSTOM: 날짜 · 시간 두 칸이 한 칸 150보다 좁아지면(폭 390 미만) 위아래로 쌓는다 — 글자 16에서 "2026. 10. 17."의 끝
 * 숫자가 잘려 17일이 1일로 보인다(2027-01-01). 390부터는 시안대로 나란히
 */
export const dateTime = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 150px), 1fr))',
  gap: FIELD_GAP,
});

/** 환불 의무 동의(GUI `1413:10164` · PC `1414:10209`). 1280~ 두 열이면 왼쪽 열 계좌 아래(`TicketFormView.css.ts` 격자 2행) */
export const agreement = style({
  display: 'flex',
  flexDirection: 'column',
  minWidth: 0,
  '@media': { [media.desktopS]: { gridColumn: '1', gridRow: '2' } },
});
/** 모바일은 체크 줄 아래 여백이 없다(`1413:10164` 위 16 · 아래 0) — 바와의 사이는 본문이 맡는다. PC는 묶음 기본 16 */
export const agreementSection = style({
  selectors: { '&&': { paddingBottom: 0 } },
  '@media': { [media.desktop]: { selectors: { '&&': { paddingBottom: vars.space[4] } } } },
});

/** 안내 상자(`1413:10166`) — 패딩 16 · 모서리 12 · 채움 Yellow/50(의미 변수 없음 — 원시 색, NoticeBox와 같다) */
export const refundNotice = style({
  padding: vars.space[4],
  borderRadius: vars.radius[4],
  background: colors.yellow50,
  color: vars.color.text.primaryLabel,
});

globalStyle(`${refundNotice} > p`, { margin: 0 });

/**
 * 잠긴 칸(판매된 티켓의 이름 · 가격 · 예금주 · 계좌번호) — 읽기 전용(`readOnly`, 값은 읽힌다)이지만 모양은 DS `input Field` 비활성
 * (GUI 티켓 수정 판매 발생 `2448:9735` · `2448:9749` · `2448:9774` — 채움 #EEEEED · 글자 Neutral 300), 글자 수는 40%(`2448:9736`).
 * DS Input에 읽기 전용 변형이 없어 이 화면만 덮는다(Design Sync #570)
 */
export const lockedInput = style({});

globalStyle(`${lockedInput} ${field.box}`, {
  background: vars.color.interaction.disabledBg,
  borderColor: vars.color.interaction.disabled,
  color: vars.color.interaction.disabledText,
});

globalStyle(`${lockedInput} ${field.counter}`, { opacity: 0.4 });
