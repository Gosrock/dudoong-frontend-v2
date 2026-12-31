import { globalStyle, style, styleVariants } from '@vanilla-extract/css';

import {
  SHEET_BOTTOM_VAR,
  SHEET_KEYBOARD_ATTR,
  SHEET_VISIBLE_VAR,
} from '../../hooks/sheet-keyboard';
import { vars } from '../../theme/tokens.css';

const reduced = '(prefers-reduced-motion: reduce)';

/** 딤 — Modal과 같은 값(`Background/dimmed` 85%). 등장·퇴장 애니메이션은 vaul 기본 css가 준다 */
export const overlay = style({
  position: 'fixed',
  inset: 0,
  zIndex: vars.zIndex.sheet,
  background: vars.color.overlay.dim,
  '@media': { [reduced]: { animation: 'none !important' } },
});

/**
 * 시트 판 — 390폭(최대 600), 흰 배경. 높이는 내용에 맞춘다(v1 `snapPoints minHeight` 대응 — snapPoints 없음).
 * 테두리 · 그림자 · 모서리는 `contentVariant`.
 */
export const content = style({
  position: 'fixed',
  left: 0,
  right: 0,
  // vaul이 키보드에 맞춰 인라인으로 넣는 bottom · height를 덮는다 — 자리는 `useSheetKeyboard`가 정한다
  bottom: `var(${SHEET_BOTTOM_VAR}, 0px) !important`,
  height: 'auto !important',
  zIndex: vars.zIndex.sheet,
  display: 'flex',
  flexDirection: 'column',
  width: '100%',
  maxWidth: 600,
  marginLeft: 'auto',
  marginRight: 'auto',
  maxHeight: `calc(100dvh - ${vars.space[5]} * 2)`,
  background: vars.color.background.normal,
  color: vars.color.text.primary,
  outline: 'none',
  '@media': { [reduced]: { animation: 'none !important', transition: 'none !important' } },
});

const raisedSurface = {
  borderTop: `1px solid ${vars.color.surface.defaultBorder}`,
  boxShadow: `0 -4px 6px ${vars.color.overlay.shadow}`,
};

/**
 * - default — 옛 GUI `331:5853`·`324:4503`(지금은 파일에서 지워짐): 위 테두리 + 위로 그림자, 모서리 0
 * - flat — 호스팅 시트(`994:1154` · `931:1314` · `1023:4560` 등): 위 두 모서리 16(`Radius/5`), 테두리 · 그림자 없음
 * - raised — DS `surface=raised`(`835:2779` 등, 2026-11-28 판): 위 두 모서리 16, 테두리 · 그림자 없음(옛 판은 위 테두리 1 + 그림자 ·
 *   모서리 0). 쓰는 곳은 선물 확인 시트(GUI `908:12096` — Ready 프레임 밖이라 DS가 근거)
 */
export const contentVariant = styleVariants({
  default: raisedSurface,
  flat: {
    borderTopLeftRadius: vars.radius[5],
    borderTopRightRadius: vars.radius[5],
  },
  raised: {
    borderTopLeftRadius: vars.radius[5],
    borderTopRightRadius: vars.radius[5],
  },
  // FIGMA-CUSTOM: 공연 상세 시트(gui 1948:39697 "Bottom sheet" · 1383:40495 "Bottom sheet") — raised(위 테두리 + 위로 그림자)에 위 모서리 16. 개발 공용 시트 변형(2단계 후보)
  rounded: {
    ...raisedSurface,
    borderTopLeftRadius: vars.radius[5],
    borderTopRightRadius: vars.radius[5],
  },
});

/** 막대 손잡이 줄 — flat · raised 위 12(DS `835:2755` · `835:2779` 안쪽 위 12 — raised는 2026-11-28 판에 묶음 안쪽이 없어져 16 → 12) */
export const barRow = styleVariants({
  default: {},
  flat: { display: 'flex', justifyContent: 'center', flexShrink: 0, paddingTop: vars.space[3] },
  raised: { display: 'flex', justifyContent: 'center', flexShrink: 0, paddingTop: vars.space[3] },
  rounded: { display: 'flex', justifyContent: 'center', flexShrink: 0, paddingTop: vars.space[4] },
});

/** 막대 손잡이(장식) — 40×4 · 모서리 2 · `surface/default-border`(GUI `Handle`) */
export const bar = style({
  display: 'block',
  width: 40,
  height: 4,
  borderRadius: 2,
  background: vars.color.surface.defaultBorder,
});

export const handleRow = style({
  display: 'flex',
  justifyContent: 'center',
  flexShrink: 0,
  paddingTop: vars.space[1],
});

/** 손잡이 — GUI는 회색 chevron-down 24. 누르면 닫힌다(끌어내리기는 시트 어디서나 된다) */
export const handle = style({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 44,
  height: 24,
  padding: 0,
  border: 0,
  background: 'transparent',
  color: vars.color.text.tertiary,
  cursor: 'pointer',
  borderRadius: vars.radius[1],
});

export const header = style({
  flexShrink: 0,
  paddingLeft: vars.space[5],
  paddingRight: vars.space[5],
  paddingTop: vars.space[2],
});

/**
 * 제목 칸은 grid — 안쪽 `Txt`(span)만 줄 높이를 정한다. 블록이면 h2의 기본 글자(24px)가 줄 상자를 키워 머리 줄이 24가 아니라 29였다
 * (탭 메뉴 시트 `1336:957` 제목 행 24 — Ready 전수조사 2026-12-06). grid라 `raised`의 가운데 정렬(text-align)은 그대로 먹는다
 */
export const title = style({ display: 'grid', margin: 0 });

/** 위 간격은 설명 글자 종류가 정한다(`theme/overlay-text`) */
export const description = style({
  // 안쪽 `Txt`만 줄 높이를 정한다(`title`과 같은 이유) — 블록이면 제목과의 사이가 2~4 벌어졌다
  display: 'grid',
  marginBottom: 0,
  marginLeft: 0,
  marginRight: 0,
  whiteSpace: 'pre-line',
});

/** 막대 손잡이 시트의 머리 — 손잡이 아래 24, 좌우 24 */
export const headerVariant = styleVariants({
  default: {},
  flat: { flexShrink: 0, padding: `0 ${vars.space[5]}`, marginTop: vars.space[5] },
  raised: { flexShrink: 0, padding: `0 ${vars.space[5]}`, marginTop: vars.space[5] },
  rounded: { flexShrink: 0, padding: `0 ${vars.space[5]}`, marginTop: vars.space[5] },
});

/** 손잡이 → 머리 12(주소 검색 `1592:16407`). 기본은 24 */
export const headGapNarrow = style({ marginTop: vars.space[3] });

/** raised(선물 확인 시트)는 제목 · 설명 가운데(`908:12096`) */
export const headerAlign = styleVariants({
  default: {},
  flat: {},
  raised: { textAlign: 'center' },
  rounded: { textAlign: 'center' },
});

/** 제목 행 — 앞 슬롯 · 제목 · ✕, 간격 8, 세로 가운데(`994:1162` · `943:2221`) */
export const headRow = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: vars.space[2],
});

export const headTitle = style({ flex: '1 1 auto', minWidth: 0 });

/** ✕ — `ic/close` 24. 제목을 숨기고 앞 슬롯도 없으면 ✕ 혼자라 `space-between`이 왼쪽에 둔다 — 늘 오른쪽 끝(리뷰 #172) */
export const closeButton = style({
  marginLeft: 'auto',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  width: 24,
  height: 24,
  padding: 0,
  border: 0,
  background: 'transparent',
  color: vars.color.text.primary,
  cursor: 'pointer',
  borderRadius: vars.radius[1],
  selectors: { '&:disabled': { cursor: 'not-allowed', opacity: 0.4 } },
});

export const body = style({
  flex: '1 1 auto',
  minHeight: 0,
  overflowY: 'auto',
  overscrollBehavior: 'contain',
  padding: `${vars.space[2]} ${vars.space[5]} ${vars.space[4]}`,
});

/** 막대 손잡이 시트의 본문 — 위 묶음과 24, 좌우 24(위아래 안쪽 없음) */
export const bodyVariant = styleVariants({
  default: {},
  flat: { padding: `0 ${vars.space[5]}`, marginTop: vars.space[5] },
  raised: { padding: `0 ${vars.space[5]}`, marginTop: vars.space[5] },
  rounded: { padding: `0 ${vars.space[5]}`, marginTop: vars.space[5] },
});

/** 하단 고정 버튼 영역. 본문만 스크롤되고 이 줄은 남는다. iOS 홈 인디케이터 영역만큼 띄운다 */
export const footer = style({
  flexShrink: 0,
  display: 'flex',
  gap: vars.space[2],
  padding: `${vars.space[2]} ${vars.space[5]} calc(${vars.space[4]} + env(safe-area-inset-bottom))`,
  borderTop: `1px solid ${vars.color.surface.defaultBorder}`,
  background: vars.color.background.normal,
});

/** 버튼은 같은 폭으로 나뉜다 */
globalStyle(`${footer} > *`, { flex: 1 });

/**
 * 막대 손잡이 시트의 버튼 줄 — 위 구분선 없음(`994:1154` · DS `835:2811`), 아래는 `bottomSpace`.
 * flat · raised 모두 위 묶음과 24 · 버튼 사이 8(DS 2026-11-28 판 — raised 옛 값 20 · 12)
 */
export const footerVariant = styleVariants({
  default: {},
  flat: {
    marginTop: vars.space[5],
    paddingTop: 0,
    borderTop: 'none',
  },
  raised: {
    marginTop: vars.space[5],
    paddingTop: 0,
    borderTop: 'none',
  },
  /** 공연 상세 시트(`1948:39697`) — 목록 묶음 아래 12 + 간격 8 = 20, 버튼 줄 [문의 56][티켓 구매하기]는 화면 하단 바와 같은 모양 */
  rounded: {
    marginTop: `calc(${vars.space[3]} + ${vars.space[2]})`,
    paddingTop: 0,
    borderTop: 'none',
    gap: vars.space[3],
  },
});

/** 버튼 영역이 없을 때 본문 아래 안전 영역 */
export const bodyLast = style({
  paddingBottom: `calc(${vars.space[4]} + env(safe-area-inset-bottom))`,
});

/**
 * 막대 손잡이 시트의 아래 여백 — Ready 화면마다 32(기본) · 34 · 28로 다르다(`BottomSheet` `bottomSpace`).
 * 844 프레임의 이 여백은 홈 막대 자리(34)를 포함한 값이라 안전 영역에 더하지 않고 둘 중 큰 쪽을 쓴다(🤖 2026-12-26).
 * 버튼 줄 · 마지막 본문의 기본 아래 여백 다음에 둬야 이긴다
 */
export const bottomSpace = styleVariants({
  28: { paddingBottom: 'max(28px, env(safe-area-inset-bottom))' },
  32: { paddingBottom: `max(${vars.space[6]}, env(safe-area-inset-bottom))` },
  34: { paddingBottom: 'max(34px, env(safe-area-inset-bottom))' },
});

/** 누르거나 탭해서 연 시트는 첫 포커스 테두리를 키를 누를 때까지 감춘다(`useQuietOpenFocus` — `1336:957`) */
globalStyle(`${content}[data-quiet-focus] :focus-visible`, { outline: 'none' });

/**
 * 키보드가 올라온 동안(`useSheetKeyboard`) — 보이는 높이 안에서 시트 전체가 스크롤되고 버튼 줄은 아래에 남는다.
 * 본문만 스크롤하면 긴 제목 · 설명과 버튼이 자리를 다 차지해 입력칸이 0이 된다(환불 계좌 시트).
 */
const withKeyboard = `${content}[${SHEET_KEYBOARD_ATTR}]`;
globalStyle(withKeyboard, {
  maxHeight: `calc(var(${SHEET_VISIBLE_VAR}) - ${vars.space[2]})`,
  overflowY: 'auto',
  overscrollBehavior: 'contain',
  // vaul은 시트에 `touch-action: none`을 준다 — 스크롤하는 칸이 시트 자신이라 풀어야 손가락으로 밀린다
  touchAction: 'pan-y !important',
});
// vaul이 시트 아래로 잇는 흰 판(높이 200%)이 스크롤 길이에 들어가지 않게
globalStyle(`${withKeyboard}::after`, { display: 'none !important' });
globalStyle(`${withKeyboard} > ${body}`, { flex: 'none', overflow: 'visible' });
globalStyle(`${withKeyboard} > ${footer}`, {
  position: 'sticky',
  bottom: 0,
  zIndex: 1,
  paddingTop: vars.space[2],
  paddingBottom: vars.space[3],
});
