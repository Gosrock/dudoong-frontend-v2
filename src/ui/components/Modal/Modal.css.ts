import { globalStyle, keyframes, style, styleVariants } from '@vanilla-extract/css';

import { media } from '../../theme/breakpoints';
import { vars } from '../../theme/tokens.css';

const fadeIn = keyframes({ from: { opacity: 0 } });
const fadeOut = keyframes({ to: { opacity: 0 } });
const popIn = keyframes({ from: { opacity: 0, transform: 'translate(-50%, -48%) scale(0.97)' } });
const popOut = keyframes({ to: { opacity: 0, transform: 'translate(-50%, -48%) scale(0.97)' } });

const reduced = '(prefers-reduced-motion: reduce)';

/**
 * 딤. 옛 GUI는 확인 모달 80%·티켓 시트 70%로 달랐다 — 2026-10-31 디자인 시스템에 딤 변수가 생겨 85% 하나로.
 * 색 토큰 `overlay.dim`(Figma `Background/dimmed` — Neutral 900 85%)을 쓴다.
 */
export const overlay = style({
  position: 'fixed',
  inset: 0,
  zIndex: vars.zIndex.modal,
  background: vars.color.overlay.dim,
  selectors: {
    '&[data-state="open"]': { animation: `${fadeIn} 200ms ease-out` },
    '&[data-state="closed"]': { animation: `${fadeOut} 150ms ease-in` },
  },
  '@media': { [reduced]: { animation: 'none !important' } },
});

/** 판 공통 — 가운데, 좌우 24 남김, 모서리 16. 배경 · 안쪽 · 묶음 간격 · 폭은 아래 변형 */
export const content = style({
  position: 'fixed',
  top: '50%',
  left: '50%',
  transform: 'translate(-50%, -50%)',
  zIndex: vars.zIndex.modal,
  display: 'flex',
  flexDirection: 'column',
  width: `calc(100% - ${vars.space[5]} * 2)`,
  maxHeight: `calc(100dvh - ${vars.space[5]} * 2)`,
  borderRadius: vars.radius[5],
  color: vars.color.text.primary,
  outline: 'none',
  selectors: {
    '&[data-state="open"]': { animation: `${popIn} 200ms ease-out` },
    '&[data-state="closed"]': { animation: `${popOut} 150ms ease-in` },
  },
  '@media': { [reduced]: { animation: 'none !important' } },
});

/** 흰 판 · 안쪽 24 · 묶음(머리 · 본문 · 버튼) 사이 24 — GUI `1029:6888` · `956:3281` */
const sheetPanel = {
  gap: vars.space[5],
  padding: vars.space[5],
  background: vars.color.background.normal,
};

/** `sm` — 최대 310(GUI 공연 상세 PC 문의하기 `1989:28800` — 흰 판 · 안쪽 24 · 사이 24 · 모서리 16, 2026-11-22) */
export const contentSmall = style({ ...sheetPanel, maxWidth: 310 });

/** `md` — 최대 480(GUI 예매자 주문 상세 `1029:6888`, 2026-11-08) */
export const contentMedium = style({ ...sheetPanel, maxWidth: 480 });

/** `lg` — 520(GUI 호스팅 PC 티켓 옵션 모달 `956:3157` · `956:3281` · `956:5804` 등 13장) */
export const contentLarge = style({ ...sheetPanel, maxWidth: 520 });

/**
 * 입금 확인 창(R1e — GUI `567:9756`, Ready `567:9468`): 342, 회색 판 `surface/container`, 안쪽 16, 간격 8, ✕,
 * 흰 카드 둘(본문) → 버튼 16. FIGMA-CUSTOM: DS `다이얼로그 - 결제 요약` 대신 화면이 직접 그린 판(2단계 후보)
 */
export const contentSummary = style({
  gap: vars.space[2],
  maxWidth: 342,
  padding: vars.space[4],
  background: vars.color.surface.container,
});

/**
 * 확인 팝업 · 작은 팝업(`compact`) — 342 · 흰 판 · 안쪽 24 · 모서리 16, 글자 묶음(제목 → 본문 8) → 버튼 24, 버튼 둘은 같은 폭으로 꽉 차게.
 * 모바일 · PC 같은 폭(모바일은 좌우 24 남김 — 390에서 342), ✕는 PC(1024~)만(`closeCompact`). 글자는 PC도 모바일 DS `다이얼로그`
 * (제목 `Heading/sm - emphasized` 16/700 · 본문 `Label/md` 14/500 — 2026-12-28 #770) 그대로.
 * 근거: GUI Ready 확인 창 모바일 `1422:1395` · `1422:1695` · `1476:7882` · `1470:5877` · `1549:15221` · `1551:104649`(DS `다이얼로그` 342),
 * PC `1496:10812` · `1496:11055` · `1496:12298` · `1556:15836` "다이얼로그 + 닫기"(같은 판 + ✕), 연락처 팝업 `1529:13695`, 로그인 필요 PC `1539:15046`.
 * 옛 판(모바일 DS 310 · PC DS `다이얼로그_데스크탑` 420 · 버튼 오른쪽 글자 폭)은 Ready 다수에 맞춰 바꿨다(Q275 🤖 기본안, 2026-12-06 `ready-fix-confirm-dialog`).
 * 묶음 간격 8 + footer 위 16 = 24. FIGMA-CUSTOM: DS `다이얼로그`는 310이고 ✕가 없다 — Ready 화면이 342 + PC ✕로 덮어썼다(2단계 후보)
 */
export const contentCompact = style({
  gap: vars.space[2],
  maxWidth: 342,
  padding: vars.space[5],
  background: vars.color.background.normal,
});

export const headGroup = style({ display: 'flex', flexDirection: 'column', flexShrink: 0 });

/** 제목 행 — 앞 슬롯 · 제목 · ✕, 간격 8, 세로 가운데(`1029:6892` 제목 행 · `956:5913` 머리) */
export const header = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: vars.space[2],
});

export const headTitle = style({ flex: '1 1 auto', minWidth: 0 });

/**
 * 제목 · 설명 칸은 flex — 안쪽 `Txt`(span)만 줄 높이를 정한다. 블록이면 h2(24px) · p(16px)의 기본 글자가 줄 상자를 키워
 * 확인 팝업이 Figma보다 커졌다(모바일 172 ↔ `758:1714` 160, 데스크탑 175.5 ↔ `843:440` 170 — 2026-11-08 #187)
 */
export const title = style({ display: 'flex', margin: 0 });

/** 제목 가운데(연락처 팝업 `1529:13695`). FIGMA-CUSTOM: DS 다이얼로그는 왼쪽 정렬(2단계 후보) */
export const titleCenter = style({ justifyContent: 'center', textAlign: 'center' });

/** 위 간격은 설명 글자 종류가 정한다(`theme/overlay-text`) */
export const description = style({
  display: 'flex',
  marginBottom: 0,
  marginLeft: 0,
  marginRight: 0,
  whiteSpace: 'pre-line',
});

export const body = style({
  display: 'flex',
  flexDirection: 'column',
  minHeight: 0,
  overflowY: 'auto',
});

export const footer = style({
  display: 'flex',
  flexShrink: 0,
  gap: vars.space[2],
});

/** 버튼은 같은 폭으로 나뉜다 */
globalStyle(`${footer} > *`, { flex: 1 });

/**
 * 확인 팝업(`Popup` — alertdialog) — 글자 묶음 → 본문 24 = 간격 8 + 16(GUI 권한 변경 `1496:10331` · `1422:1121` 묶음 간격 24).
 * 연락처 팝업(dialog)은 제목 → 값 8 그대로
 */
globalStyle(`${contentCompact}[role="alertdialog"] > ${body}`, { marginTop: vars.space[4] });

/** 본문이 입력칸 하나인 확인 창(`tightBody` — 탭 이름 바꾸기 `1336:1015`) — 글자 묶음 → 본문 8(간격 8만) */
export const bodyTight = style({});
globalStyle(`${contentCompact}[role="alertdialog"] > ${body}${bodyTight}`, { marginTop: 0 });

/** 확인 · 작은 팝업 — 글자(또는 본문) → 버튼 24 = 간격 8 + 16 */
globalStyle(`${contentCompact} > ${footer}`, { marginTop: vars.space[4] });

/**
 * PC ✕(흐름 밖, 오른쪽 20 + 24)가 긴 제목을 덮지 않게 제목 칸 오른쪽을 비운다. 가운데 제목은 양쪽을 같이 비워 가운데를 지킨다.
 * 비우는 폭 = ✕ 24(`Space/5`) + 4(`Space/1`) — ✕가 판 안쪽(24)보다 4 더 들어와 있어(오른쪽 20) 제목 끝과 붙지 않게.
 * Figma `1496:10812` 제목은 HUG라 겹칠 일이 없다 — 겹침 방지만(🤖 2026-12-06)
 */
const closeClearance = `calc(${vars.space[5]} + ${vars.space[1]})`;
globalStyle(`${contentCompact} ${title}`, {
  '@media': { [media.desktop]: { paddingRight: closeClearance } },
});
globalStyle(`${contentCompact} ${titleCenter}`, {
  '@media': { [media.desktop]: { paddingLeft: closeClearance } },
});

/** 입금 확인 창 — 카드 → 버튼 16 = 간격 8 + 8(`567:9756` 카드 · 버튼 묶음 간격 16) */
globalStyle(`${contentSummary} > ${footer}`, { marginTop: vars.space[2] });

export const closeButton = style({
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
});

export const headerEnd = style({ display: 'flex', justifyContent: 'flex-end' });

/**
 * 작은 팝업의 ✕ — PC(1024~)에서만, 판 오른쪽 위(✕ 24가 위 23 · 오른쪽 20 — GUI `1537:15088` · `1539:15047`).
 * 글자 흐름 밖에 떠서 가운데 제목을 밀지 않는다. 모바일은 ✕ 없이 버튼 · 바깥 · 뒤로가기로 닫는다(`1529:13696`)
 */
export const closeCompact = style({
  position: 'absolute',
  top: 23,
  right: 20,
  display: 'none',
  '@media': { [media.desktop]: { display: 'inline-flex' } },
});

/** 판 아래 여백 — Ready 화면이 24보다 넓게 둔 창(`Modal` `bottomSpace`) */
export const bottomSpace = styleVariants({
  24: {},
  32: { paddingBottom: vars.space[6] },
  34: { paddingBottom: 34 },
});

/** 누르거나 탭해서 연 창은 첫 포커스 테두리를 키를 누를 때까지 감춘다(`useQuietOpenFocus` — `1325:14881`) */
globalStyle(`${content}[data-quiet-focus] :focus-visible`, { outline: 'none' });
