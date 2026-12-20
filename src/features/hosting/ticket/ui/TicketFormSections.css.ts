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

/** 라디오 줄(간격 34 → 32) */
export const radios = style({
  selectors: { '&&': { display: 'flex', alignItems: 'center', gap: vars.space[6] } },
});

/** 판매 수량: [무제한] [수량 지정 | 0 장] — 모바일 한 줄 */
export const supplyRow = style({
  selectors: {
    '&&': {
      display: 'flex',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: vars.space[6],
      '@media': { [media.desktopS]: { gap: vars.space[4] } },
    },
  },
});

globalStyle(`${supplyRow} label`, { whiteSpace: 'nowrap' });

export const supplyCount = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[3],
  '@media': { [media.desktopS]: { gap: vars.space[2] } },
});

/** 금액·수량 칸 195(GUI `767:46709`) · 수량 지정 칸 136(`767:46723` 근사) */
export const narrow = style({ selectors: { '&&': { width: 195, maxWidth: '100%' } } });
export const count = style({
  selectors: {
    '&&': {
      width: 136,
      '@media': { [media.desktopS]: { width: 88 } },
    },
  },
});

/** 모바일 가격 · 판매 수량 사이 16(`767:46571`), 1280~ 가격 | 판매 수량 두 칸 한 줄(`821:25116`) */
export const priceSupply = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
  '@media': {
    [media.desktopS]: {
      display: 'grid',
      gridTemplateColumns: 'auto minmax(0, 1fr)',
      columnGap: vars.space[6],
    },
  },
});

/** 계좌: [은행 | 예금주] + 계좌번호(간격 10 → 8 — 묶음은 `Flex gap={2}`) */
export const accountRow = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
  gap: vars.space[2],
});

/** 판매 기간 상자 — 모바일 회색(`767:46768` 모서리 16 · 패딩 12 16 24 · 간격 16), PC는 판 안이라 배경 없음 */
export const period = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
  padding: `${vars.space[3]} ${vars.space[4]} ${vars.space[5]}`,
  borderRadius: vars.radius[5],
  background: vars.color.surface.container,
  '@media': { [media.desktopS]: { padding: 0, background: 'transparent' } },
});

export const periodHead = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[2],
  minHeight: 38,
});

export const dateTime = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
  gap: vars.space[2],
});

/** 환불 의무 동의(GUI `1413:10164` · PC `1414:10209`). 1280~ 두 열이면 왼쪽 열 계좌 아래(`TicketFormView.css.ts` 격자 2행) */
export const agreement = style({
  display: 'flex',
  flexDirection: 'column',
  minWidth: 0,
  '@media': { [media.desktopS]: { gridColumn: '1', gridRow: '2' } },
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

/** 잠긴 환불 의무 칸 — 안내 글 · 동의 문구 40%(GUI `2448:9830` · `2448:9833`), 노란 상자 바탕은 그대로 */
export const dimmedText = style({ opacity: 0.4 });
