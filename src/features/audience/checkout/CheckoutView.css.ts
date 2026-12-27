import { globalStyle, style } from '@vanilla-extract/css';

import { media } from '@/ui/theme/breakpoints';
import { vars } from '@/ui/theme/tokens.css';

/**
 * 체크아웃 — 모바일 390(GUI `567:9159` 등) 한 열, PC(1024~)는 본문 1280 · 좌우 40(1440부터 80) · 위 40 · 아래 80에 두 열
 * (GUI `[WEB] 공연결제` `1999:2891` — Design Sync #363. 열은 `CheckoutForm` PC 트리).
 */
export const CHECKOUT_MAX_WIDTH = 1280;

export const page = style({
  flex: '1 0 auto',
  display: 'flex',
  flexDirection: 'column',
  width: '100%',
  '@media': {
    [media.desktop]: {
      maxWidth: `calc(${CHECKOUT_MAX_WIDTH}px + ${vars.space[9]} * 2)`,
      margin: '0 auto',
      // 위 40(space[7]은 PC 48이라 32 + 8) · 아래 80(space[9]는 PC 80). 좌우는 공연 상세(`Container`)와 같이 40, 1440부터 80
      padding: `calc(${vars.space[6]} + ${vars.space[2]}) 40px ${vars.space[9]}`,
    },
    [media.desktopL]: { paddingInline: vars.space[9] },
  },
});

/**
 * 공연 요약 + 폼. PC는 공연 상세(`EventDetailView` `grid`)와 같은 두 열 — 본문 1280을 12열(간격 24)로 보고 왼쪽 8열 · 오른쪽 4열
 * (GUI `1999:2892` — 1440에서 845 · 411). 요약을 폼(조회를 기다린다) 밖에 두어 상세에서 넘어올 때 사라졌다 다시 나오지 않는다
 * (사용자 보고 2026-12-27 "레이아웃 시프팅"). 폼은 PC에서 `display: contents`라 두 열이 이 격자에 바로 놓인다.
 */
export const layout = style({
  flex: '1 0 auto',
  display: 'flex',
  flexDirection: 'column',
  '@media': {
    [media.desktop]: {
      flex: '0 0 auto',
      display: 'grid',
      gridTemplateColumns: `minmax(0, 1fr) calc((100% - ${vars.space[5]} * 11) / 12 * 4 + ${vars.space[5]} * 3)`,
      // 오른쪽 열이 두 줄에 걸친다 — 남는 높이는 둘째 줄이 받아 요약 아래가 벌어지지 않게
      gridTemplateRows: 'auto 1fr',
      columnGap: vars.space[5],
      alignItems: 'start',
    },
  },
});

/** 로딩 · 실패 안내도 왼쪽 열, 요약 아래 */
globalStyle(`${layout} > *`, {
  '@media': { [media.desktop]: { gridColumn: 1, gridRow: 2, minWidth: 0 } },
});

/** 요약과 다음 묶음 사이 32(GUI `1999:2893`). 모바일은 회색 띠가 나눈다 */
export const summary = style({
  selectors: {
    [`${layout} > &`]: {
      '@media': { [media.desktop]: { gridRow: 1, paddingBottom: vars.space[6] } },
    },
  },
});

globalStyle(`${summary} > [data-variant="section"]`, {
  '@media': { [media.desktop]: { display: 'none' } },
});

/** 화면 제목(h1) "주문/결제" — 모바일은 하위 헤더가, PC는 그림에 제목이 없어(`1999:2832`) 글자를 숨긴다(읽기 전용) */
export const title = style({
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
});
