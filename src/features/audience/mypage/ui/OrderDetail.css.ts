import { globalStyle, style } from '@vanilla-extract/css';

import { optionBox } from '@/features/audience/checkout/ui/CheckoutForm.css';
import { belowBars, TOP_BAR_HEIGHT } from '@/ui/theme/bars';
import { media } from '@/ui/theme/breakpoints';
import { rowInline, rowInlinePadding } from '@/ui/theme/row-inset.css';
import { vars } from '@/ui/theme/tokens.css';
import { typography } from '@/ui/theme/typography.css';

/** 주문상세(`OrderDetailView`) 조각 모양 — GUI `1175:19046` · `1175:19358` · `1175:19628` */

/** 모바일 주문 요약(gui `2360:8340` — 위아래 16 · 좌우 24, 포스터 ↔ 글자 24) */
export const summary = style({
  display: 'flex',
  gap: vars.space[5],
  padding: `${vars.space[4]} ${vars.space[5]}`,
});

/** 모바일 요약 포스터 107×151(gui `2360:8341`). 글자 칸이 더 높아도 늘어나지 않고 위에 붙는다. 공용 포스터 폭(94)을 이기도록 `span&` */
export const summaryPoster = style({
  selectors: { 'span&': { width: 107, aspectRatio: '107 / 151', alignSelf: 'flex-start' } },
});

/**
 * 모바일 공연 이름(gui `2615:3425` · 두 줄 `2615:3203`) — 자르지 않는다. 표까지 간격이 한 줄이면 16, 두 줄이면 8이라
 * 간격은 8로 두고 한 줄일 때만 8을 더 차지하게 한다(줄 높이 21.6 + 8)
 */
export const summaryTitle = style({
  display: 'block',
  minHeight: `calc(21.6px + ${vars.space[2]})`,
});

/** 펼친 티켓 바깥 여백 — 위 4 · 아래 24 · 좌우는 줄과 같게(모바일 24 · PC 0. gui `2602:2952` · PC `2597:2688`) */
export const ticketInset = style({
  padding: `${vars.space[1]} ${rowInline} ${vars.space[5]}`,
});

/**
 * 티켓 정보 상자(gui `2602:2954` · PC `2604:2687`) — 결제 화면 옵션 상자와 같은 판(안쪽 16 · 모서리 12), 줄 사이만 12.
 * FIGMA-CUSTOM: 직접 그린 상자 → 커스텀. 안의 `list`는 안쪽 여백 0 · 높이 17로 덮여 있다
 */
export const ticketInfoBox = style([optionBox, { gap: vars.space[3] }]);
globalStyle(`${ticketInfoBox} > dl`, { minHeight: 0, padding: 0 });

/**
 * 티켓의 옵션 상자(gui `2602:2960` · PC `2390:33039`). 위에 티켓 정보 상자가 있으면 맞닿은 자리에 절취선을 긋는다.
 * FIGMA-CUSTOM: 절취선(gui `2602:2959` Line 61 · PC `2604:2691`) — `surface/default-border` 지름 2 둥근 점, 4 간격(첫 점 가운데가 상자 끝에서 10).
 * `border: dotted` 2px는 점이 네모로 그려져 점 무늬 배경으로 둔다
 */
export const ticketOptionBox = style([
  optionBox,
  {
    selectors: {
      [`${ticketInfoBox} + &`]: { position: 'relative' },
      [`${ticketInfoBox} + &::before`]: {
        content: '""',
        position: 'absolute',
        top: -1,
        insetInline: vars.space[2],
        height: 2,
        backgroundImage: `radial-gradient(circle, ${vars.color.surface.defaultBorder} 1px, transparent 1px)`,
        backgroundSize: '4px 2px',
        backgroundRepeat: 'repeat-x',
      },
    },
  },
]);

/**
 * FIGMA-CUSTOM: 주관식 답 글자 — DS `input Field`에 채워진 값은 검정인데 이 화면만 연회색 `text/tertiary-label`(gui `2602:2910` · PC `2390:33053`, 디자이너 답 2026-12-26). 결제 화면 입력칸은 그대로 검정.
 * 공용 `control`의 `color: inherit`를 이기도록 `input&`
 */
export const answerText = style({
  selectors: { 'input&': { color: vars.color.text.tertiaryLabel } },
});

/** 승인거절 사유 설명 줄(gui `2360:20991` — 위아래 12 · 좌우는 줄과 같게: 모바일 24 · PC 0) */
export const refuseBody = style({
  padding: `${vars.space[3]} ${rowInline}`,
  borderBottom: `1px solid ${vars.color.surface.defaultBorder}`,
});

/** 주문상세 결제정보 아래 토스 송금(휴대폰 버튼 · PC QR, B23) — 행 좌우 여백에 맞춘다 */
export const tossTransfer = style({
  padding: `${vars.space[2]} ${rowInline} ${vars.space[3]}`,
});

/**
 * 하단 고정 바(GUI `2360:8752` — Design Sync #529, 스크롤 FIXED): 흰 바탕 · 위 테두리 `surface/default-border` · 위아래 16 · 좌우 24,
 * [문의](DS Button Secondary Large 아이콘만 56) + [주문취소 요청하기](Secondary Large, 남은 폭) 간격 8. PC 프레임이 없어 PC는 바를 화면 폭에 두고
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
  width: '100%',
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

/*
 * PC(1024~) — GUI `[WEB] 주문내역 - 상세내역` `2390:33002`(1440) · `2404:2427`(1024)(Design Sync #553 · #554, 2026-12-20 Ready).
 * 결제 화면 PC(`CheckoutForm.css` — `1999:2892`)와 같은 두 열: 왼쪽 8열 845 | 24 | 오른쪽 4열 411(1024: 621 | 299).
 */
export const detailDesktop = style({
  display: 'grid',
  // 12칸 그리드(사이 24)의 8칸 = (100% − 11×24) × 8/12 + 7×24. 비율(845:411)로 나누면 1024에서 2px 어긋난다(#727)
  gridTemplateColumns: 'calc(200% / 3 - 8px) minmax(0, 1fr)',
  alignItems: 'start',
  gap: vars.space[5],
});

/** 왼쪽 열 — 묶음 사이 32(`2390:33006`), 줄 좌우 0. 모바일의 회색 띠(`Divider section`)는 PC에 없다 */
export const mainColumn = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[6],
  minWidth: 0,
  vars: { [rowInlinePadding]: '0' },
});

globalStyle(`${mainColumn} [data-variant="section"]`, { display: 'none' });

/** 오른쪽 열 — 패널 사이 24(`2390:33068`), 스크롤해도 상단 바 아래에 붙는다(결제 화면과 같게 🤖 — GUI는 정지 화면) */
export const sideColumn = style({
  position: 'sticky',
  top: belowBars(TOP_BAR_HEIGHT, vars.space[5]),
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[5],
  minWidth: 0,
});

/** 최종 결제정보 패널(`2390:33069` — 테두리 · 모서리 16 · 안쪽 24 · 사이 24, 금액 줄 좌우 0) */
export const amountPanel = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[5],
  padding: vars.space[5],
  border: `1px solid ${vars.color.surface.defaultBorder}`,
  borderRadius: vars.radius[5],
  vars: { [rowInlinePadding]: '0' },
});

/** 패널 제목 "최종 결제정보"(`2390:33071` Heading/md-emphasized) ↔ 금액 줄 8 */
export const panelTitle = style({ margin: 0, marginBottom: vars.space[2] });

/** 예매취소 안내 패널(`2390:33078` — 회색 판 `surface/container` · 모서리 16 · 안쪽 24, 줄 좌우 0) */
export const cancelPanel = style({
  padding: vars.space[5],
  borderRadius: vars.radius[5],
  background: vars.color.surface.container,
  vars: { [rowInlinePadding]: '0' },
});

/** 패널 제목 "예매취소 안내"(`2569:29488` Heading/md-emphasized, 아래 선 없음) → 줄 16 */
export const cancelPanelTitle = style({ margin: 0, marginBottom: vars.space[4] });

/**
 * 패널 안 "취소 기한" · "공연 시작" 줄. FIGMA-CUSTOM: DS `list` third(48h · 위아래 12)를 줄여 두 줄이 63(`2390:33250` · 1024 `2404:2505`) →
 * 한 줄 31.5. 공용 줄 높이를 이기도록 `dl&`
 */
export const cancelPanelRow = style({
  selectors: { 'dl&': { minHeight: 31.5, paddingBlock: 0 } },
});

/**
 * 예매취소 안내 글 묶음 — 줄 좌우 여백(모바일 24 · PC 패널 0)을 따른다. 모바일은 글 부분만 회색 판(`2360:20618` 그림 — `surface/container`),
 * PC는 패널이 이미 회색이라 줄 → 글 16(`2390:33078` 간격)
 */
export const cancelNoticeBody = style({
  padding: `${vars.space[4]} ${rowInline}`,
  background: vars.color.surface.container,
  '@media': { [media.desktop]: { paddingBottom: 0, background: 'none' } },
});

/** 번호 목록(`2390:33249` — `Body/sm` 13 · 줄 18.2 · 항목 사이 0). 들여쓰기 1.5em = Figma 목록 한 단계(글자 시작 19.5) */
export const cancelNoticeList = style([
  typography.bodySm,
  { margin: 0, paddingLeft: '1.5em', color: vars.color.text.secondaryLabel },
]);

/** 취소·환불 기준(#848) — PC 패널 제목. 글 묶음이 위 16을 가져 아래 여백은 없다 */
export const policyPanelTitle = style({ margin: 0 });

/** "주문할 때의 기준이에요." ↔ 기준 8 */
export const policyNote = style({
  margin: 0,
  marginBottom: vars.space[2],
  color: vars.color.text.secondaryLabel,
});

/** 취소 창 안 기준 상자 — 회색 판 · 모서리 12 · 안쪽 16 */
export const policyBox = style({
  padding: vars.space[4],
  borderRadius: vars.radius[4],
  background: vars.color.surface.container,
});

/** PC 주문 요약(`2390:33008` — 포스터 ↔ 글자 24) */
export const summaryWide = style({ display: 'flex', gap: vars.space[5] });

/** PC 요약 포스터 193×273 · 모서리 8(`2390:33009`). 공용 포스터의 PC 폭(120 — 다른 파일의 미디어 규칙)을 이기도록 `span&` */
export const summaryWidePoster = style({
  selectors: {
    'span&': {
      width: 193,
      aspectRatio: '193 / 273',
      alignSelf: 'flex-start',
      borderRadius: vars.radius[2],
    },
  },
});

/** 글자 칸 — 포스터 옆 세로 가운데(`2390:33011` · 모바일 `2360:8343`) */
export const summaryText = style({ flex: 1, minWidth: 0, alignSelf: 'center' });

/** 이름 · 값 표(`2390:33014` — 열 사이 12 · 줄 사이 4) */
export const summaryTable = style({
  display: 'grid',
  gridTemplateColumns: 'auto minmax(0, 1fr)',
  columnGap: vars.space[3],
  rowGap: vars.space[1],
  margin: 0,
});

/** PC 표 — 공연 이름과 16(`2390:33011`). 글자 칸 간격 8에 8을 더한다 */
export const summaryTableWide = style([summaryTable, { marginTop: vars.space[2] }]);

export const summaryRow = style({ display: 'contents' });
globalStyle(`${summaryTable} dd`, { margin: 0 });

/** FIGMA-CUSTOM: 값 글자만 불투명도 80%(`2360:8352` · PC `2390:33023`~) — 흰 바탕에서 #434342, 맞는 색 토큰이 없다. 옆 링크는 이미 흐린 회색이라 그대로 */
export const summaryValue = style({ opacity: 0.8 });

/** 값 + 옆 링크(사이 12 — `2390:33022` · `2390:33027`) */
export const valueWithLink = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'baseline',
  columnGap: vars.space[3],
});

/** [호스트홈으로] · [지도보기] — 회색 밑줄(공연 상세 · 체크아웃 `subLink`와 같게) */
export const subLink = style({
  color: vars.color.text.tertiary,
  textDecoration: 'underline',
  selectors: { '&:hover': { color: vars.color.text.secondary } },
});
