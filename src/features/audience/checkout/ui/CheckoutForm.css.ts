import { globalStyle, style } from '@vanilla-extract/css';

import { belowBars, TOP_BAR_HEIGHT } from '@/ui/theme/bars';
import { media } from '@/ui/theme/breakpoints';
import { rowInline, rowInlinePadding } from '@/ui/theme/row-inset.css';
import { vars } from '@/ui/theme/tokens.css';

export const form = style({ flex: '1 0 auto', display: 'flex', flexDirection: 'column' });

/** PC 두 열(GUI `1999:2892` — 본문 1280 · 열 사이 24, 왼쪽 8열 845 · 오른쪽 4열 411) */
export const formDesktop = style({
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 845fr) minmax(0, 411fr)',
  alignItems: 'start',
  gap: vars.space[5],
});

/** PC 왼쪽 열 — 묶음 사이 32(GUI `1999:2893`), 줄 좌우 0. 모바일의 회색 띠(`Divider section`)는 PC에 없다 */
export const mainColumn = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[6],
  minWidth: 0,
  vars: { [rowInlinePadding]: '0' },
});

globalStyle(
  `${mainColumn} > [data-variant="section"], ${mainColumn} section > [data-variant="section"]`,
  {
    display: 'none',
  },
);

/** PC 오른쪽 열 — 패널 사이 24, 스크롤해도 상단 바 아래에 붙어 있다(🤖 GUI는 정지 화면) */
export const sideColumn = style({
  position: 'sticky',
  top: belowBars(TOP_BAR_HEIGHT, vars.space[5]),
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[5],
  minWidth: 0,
});

/** 필수 표시 `*`(빨강, 장식) */
export const requiredMark = style({ color: vars.color.text.dangerLabel });

/** 옵션 상자 바깥 여백 — 좌우는 줄과 같게(모바일 24 · PC 0), 아래 24(GUI `2588:4280` · PC `2569:25255`) */
export const optionInset = style({ padding: `0 ${rowInline} ${vars.space[5]}` });

/** 옵션 응답 상자(GUI `567:9738` · PC `1999:2947` — 회색 판 · 안쪽 16 · 모서리 12 · 사이 16, Design Sync #695 · #696)
 * FIGMA-CUSTOM: 옵션 상자(gui 567:9738 · 1999:2947 직접 그린 상자) → Figma대로 커스텀. DS 후보 없음(판매정보 `grayBox`와 같은 판) */
export const optionBox = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
  padding: vars.space[4],
  borderRadius: vars.radius[4],
  background: vars.color.surface.container,
});

/** 펼친 티켓 줄은 위 선만 — 아래는 바로 옵션 상자
 * FIGMA-CUSTOM: 펼친 티켓 줄 아래 선 없음(gui 567:3471 · 1999:2939) → `Accordion` 아래 선을 이 화면만 덮음 */
export const optionTicketRow = style({});
globalStyle(`${optionTicketRow} > button[data-state="open"]`, { borderBottomColor: 'transparent' });

/** 펼칠 것이 없는 티켓 줄 — 앞 줄(접힌 아코디언 · 같은 줄)이 아래 선을 이미 그렸으면 위 선을 비운다(`Accordion`과 같은 규칙) */
export const plainTicketRow = style({});
globalStyle(`[data-state="closed"] + ${plainTicketRow}, ${plainTicketRow} + ${plainTicketRow}`, {
  borderTopColor: 'transparent',
});
// 긴 이름(v1 티켓)이 줄바꿈되고 칩 · 번호는 줄지 않게 — `Accordion` 줄과 같게(`InfoRow`는 반대로 값 쪽이 줄어든다)
globalStyle(`${plainTicketRow} > dt`, { flexShrink: 1 });
globalStyle(`${plainTicketRow} > dd`, { flexShrink: 0 });

export const errorBanner = style({
  margin: `${vars.space[3]} ${vars.space[5]} 0`,
  padding: `${vars.space[3]} ${vars.space[4]}`,
  borderRadius: vars.radius[2],
  background: vars.color.status.warningSubtle,
});

/**
 * 하단 CTA(GUI `1952:48455` — 위아래 16 · 좌우 24). 동의 줄은 #415(2026-12-06)로 판매정보 안으로 옮겼다. 화면 아래에 못박는다(fixed) — 디자이너 답 "고정형으로 적용"
 * (2026-11-22, Figma 코멘트 `564:4156` · design-requests Q62). 모바일만 — PC는 오른쪽 열 패널에 CTA가 있다(#363).
 */
export const bottomBar = style({
  position: 'fixed',
  insetInline: 0,
  bottom: 0,
  zIndex: 1,
  display: 'flex',
  flexDirection: 'column',
  padding: `${vars.space[4]} ${vars.space[5]}`,
  paddingBottom: `calc(${vars.space[4]} + env(safe-area-inset-bottom))`,
  background: vars.color.background.normal,
});

/** 고정 바에 가리지 않게 폼 끝에 바 높이만큼 비운다 — 버튼 56 + 위아래 16 · 16(+ 홈 인디케이터) */
export const bottomBarSpace = style({
  flexShrink: 0,
  height: `calc(${vars.space[4]} * 2 + 56px + env(safe-area-inset-bottom))`,
});

/** 주문 완료하기 확인 창 본문(카드 둘 + 두둥 확인 체크) — 아래 판 덮기의 표식 */
export const depositBody = style({});

/** 입금 확인 창 설명 — 바깥 설명 Txt(`Label/md`)의 줄 높이를 따르지 않게 블록으로 */
export const depositDescription = style({ display: 'block' });

// FIGMA-CUSTOM: 입금 확인 창 판(gui 567:9468 `Modal` 2251:13526 — 흰 판 · 안쪽 24 · 묶음 사이 24, 카드 294)
// 공용 Popup `summary` 판(회색 surface/container · 안쪽 16 · 간격 8 — 옛 567:9756)을 덮어씀 → 이 창만 화면대로.
// PC(gui 1989:32682)는 카드가 판 끝에서 16(310)이라 판 좌우를 16으로 두고 머리 · 버튼 줄만 8 더 들인다. 공용 `Modal` summary 판은 이 창만 쓰므로
// 2단계에서 판 자체를 옮긴다(Ready 전수조사 2026-12-06 #12 — 이 세션은 src/ui를 고치지 않음)
const depositDialog = `[role="alertdialog"]:has(${depositBody})`;
globalStyle(depositDialog, {
  gap: vars.space[5],
  padding: vars.space[5],
  background: vars.color.background.normal,
  '@media': { [media.desktop]: { paddingInline: vars.space[4] } },
});
// PC 머리(제목 · 설명)와 버튼 줄은 판 끝에서 24
globalStyle(`${depositDialog} > :first-child, ${depositDialog} > :last-child`, {
  '@media': { [media.desktop]: { paddingInline: vars.space[2] } },
});
// 버튼 줄(마지막 칸)은 summary 판이 간격 8에 8을 더 띄운다 — 여기서는 묶음 사이 24 하나로
globalStyle(`${depositDialog} > :last-child`, { marginTop: 0 });
