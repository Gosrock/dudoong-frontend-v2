import { globalStyle, style } from '@vanilla-extract/css';

import { belowBars, HEADER_HEIGHT, NOTICE_BANNER_HEIGHT, TOP_BAR_HEIGHT } from '@/ui/theme/bars';
import { breakpoints, media } from '@/ui/theme/breakpoints';
import { colors } from '@/ui/theme/colors';
import { sprinkles } from '@/ui/theme/sprinkles.css';
import { vars } from '@/ui/theme/tokens.css';
import { typographySpecs } from '@/ui/theme/typography.css';

/**
 * 공연 상세 — 모바일 GUI `759:12772` · `1948:25129`, PC GUI `1989:28064` · `1989:28341`(모두 Ready 2026-11-22).
 * 서버 · 클라이언트가 같은 DOM을 그리고 모바일/PC에서 보일 것은 CSS가 정한다(patterns §1).
 *
 * 모바일 구조: 포스터가 머리 아래에 붙어 있고(sticky) 그 위로 흰 판이 스크롤해 올라온다. 흰 판은 한 덩어리가 아니라
 * 정보(`sheetTop`) · 티켓 · 섹션들(탭 줄 + 섹션 + 판매정보, `sheetPart`)가 각자 흰 바탕 + 화면 폭이라 사이로 포스터가 비치지 않는다
 * (PC 두 열 배치와 DOM을 같이 쓰려고). 포스터가 붙어 있는 범위는 흰 판에 다 덮일 때까지(`posterTrack`)다.
 */

const mobileOnlyMedia = `screen and (max-width: ${breakpoints.desktop - 1}px)`;
const MOBILE_GUTTER = 24; // Container 모바일 좌우 여백(Figma Mobile 그리드) — 화면 폭 요소가 이만큼 밖으로 나간다

export const mobileOnly = style({ '@media': { [media.desktop]: { display: 'none' } } });
export const desktopOnly = style({
  display: 'none',
  '@media': { [media.desktop]: { display: 'block' } },
});

/** PC 위 40 · 아래 80(Ready `1989:28066` 본문 안쪽 40 · 80). `space[7]`은 PC 48이라 위는 32 + 8, `space[9]`는 PC 80(작업 #8) */
export const page = style({
  '@media': {
    [media.desktop]: {
      paddingTop: `calc(${vars.space[6]} + ${vars.space[2]})`,
      paddingBottom: vars.space[9],
    },
  },
});

const GUTTER = vars.space[5]; // PC 12열 격자 간격 24

/**
 * PC 두 열 — 본문 1280을 12열(간격 24)로 보고 왼쪽 8열 · 오른쪽 예매 패널 4열(GUI `1989:28067` — 1440에서 845 · 411).
 * 4열 = (100% − 11 × 24) / 12 × 4 + 3 × 24
 */
export const grid = style({
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr)',
  '@media': {
    [media.desktop]: {
      gridTemplateColumns: `minmax(0, 1fr) calc((100% - ${GUTTER} * 11) / 12 * 4 + ${GUTTER} * 3)`,
      columnGap: GUTTER,
      alignItems: 'start',
    },
  },
});

/**
 * 왼쪽 열. PC는 두 칸 격자 — 포스터(8열 중 2열, 1440에서 193 · GUI `1989:28318`)가 위 두 줄(요약 표 · 예매 안내 문구)에 걸치고
 * 탭 · 판매정보는 아래에 폭 가득(GUI `1989:28068` — 사이 24). 2열 = (100% − 7 × 24) / 4 + 24
 */
export const mainCol = style({
  display: 'flex',
  flexDirection: 'column',
  minWidth: 0,
  // `posterTrack`의 기준
  position: 'relative',
  '@media': {
    [media.desktop]: {
      display: 'grid',
      gridTemplateColumns: `calc((100% - ${GUTTER} * 7) / 4 + ${GUTTER}) minmax(0, 1fr)`,
      columnGap: GUTTER,
      rowGap: GUTTER,
      alignItems: 'start',
    },
  },
});

/** 포스터 + 요약. 풀어서(`contents`) 모바일은 포스터 자리(`posterTrack`)의 기준이, PC는 격자가 `mainCol`이 되게 한다 */
export const summary = style({ display: 'contents' });

/** 모바일 포스터 높이 — 화면 폭 × 400/282. `mainCol`의 자식에서 쓴다(`100%` = 본문 폭, 좌우 여백을 더하면 화면 폭) */
const MOBILE_POSTER_HEIGHT = `(100% + ${MOBILE_GUTTER * 2}px) * 400 / 282`;

/**
 * 모바일 포스터가 붙어 있는 범위 — 포스터 높이의 두 배(282:800). 흰 판이 포스터를 다 덮은 뒤에는 포스터도 같이 올라가 화면에서 빠진다.
 * 글 전체 범위로 붙여 두면, 빠르게 스크롤할 때 iOS가 흰 판을 아직 그리지 못한 동안 뒤의 포스터가 비쳤다가 글이 튀어나온다(사용자 제보 2027-01-02).
 * 글이 더 짧으면(넓은 태블릿) 글 끝까지만 — 페이지가 늘어나지 않게. 흐름 밖이라 포스터 자리는 `sheetTop`의 위 여백이 비운다
 */
export const posterTrack = style({
  position: 'absolute',
  top: 0,
  left: -MOBILE_GUTTER,
  zIndex: 0,
  width: `calc(100% + ${MOBILE_GUTTER * 2}px)`,
  maxHeight: '100%',
  aspectRatio: '282 / 800',
  '@media': { [media.desktop]: { display: 'contents' } },
});

/**
 * 포스터 — 모바일은 화면 폭 390 × 551(GUI `759:13002`, 비율 282:400과 같다) · 모서리 없음 · 머리(64) 아래 고정
 * (디자이너 메모 `759:12772` "포스터는 고정"). PC는 왼쪽 격자 첫 칸(1440에서 193 × 273) · 모서리 8(GUI `1989:28318`)
 */
export const posterWrap = style({
  position: 'sticky',
  // 머리 + 공지 배너(있으면, 사용자 요청 2026-12-20) 아래
  top: belowBars(HEADER_HEIGHT),
  aspectRatio: '282 / 400',
  overflow: 'hidden',
  background: vars.color.surface.imageBg,
  '@media': {
    [media.desktop]: {
      position: 'relative',
      top: 'auto',
      gridColumn: 1,
      gridRow: '1 / span 2',
      borderRadius: vars.radius[2],
    },
  },
});

/**
 * 모바일은 화면 폭을 채우고 위에 맞춘다(사용자 요청 2027-01-02) — 높이는 원본 비율대로라 좌우가 잘리지 않고, 칸보다 길면 아래가,
 * 짧으면 아래에 이미지 바탕색(Q65)이 남는다. PC는 칸(282:400)에 맞춰 줄이고 자르지 않는다(`contain` — `cover`면 3:4 포스터의 좌우
 * 글자가 잘렸다, 이슈 #93 §1 'GOSROCK' → 'OSROCK')
 */
export const poster = style({
  display: 'block',
  width: '100%',
  height: 'auto',
  '@media': { [media.desktop]: { height: '100%', objectFit: 'contain' } },
});

/**
 * 포스터 위 공유 버튼 — DS Button Secondary 아이콘형(Design Sync #688).
 * 모바일은 medium 46을 포스터 오른쪽 위에서 24(GUI `2251:13693`), PC는 small 32를 왼쪽 위에서 8(GUI `2569:22894` · `2301:45566`)
 */
export const posterShare = style({
  position: 'absolute',
  top: vars.space[5],
  right: vars.space[5],
  '@media': {
    [media.desktop]: {
      top: vars.space[2],
      right: 'auto',
      left: vars.space[2],
      // FIGMA-CUSTOM: PC 공유(gui 2569:22894 "Button" Secondary small 아이콘형)에 이펙트 `drop shadow`를 더함
      boxShadow: vars.shadow.drop,
      // 같은 DOM이라 크기 변형(md)을 CSS로 small(32 · 모서리 8)로 바꾼다
      selectors: { '&&': { width: 32, height: 32, borderRadius: vars.radius[2] } },
    },
  },
});
/** small 아이콘 16 — 그림은 24 틀이라 줄여 그린다 */
globalStyle(`${posterShare} > svg`, {
  '@media': { [media.desktop]: { width: 16, height: 16 } },
});

/** 흰 판 조각(모바일) — 화면 폭 · 흰 바탕 · 위 20(GUI 판 안 간격 20). PC는 아무것도 하지 않는다 */
export const sheetPart = style({
  position: 'relative',
  zIndex: 1,
  marginInline: -MOBILE_GUTTER,
  paddingInline: MOBILE_GUTTER,
  paddingTop: 20,
  background: vars.color.background.normal,
  // 조각 사이 소수점 반올림으로 생기는 1px 틈에 포스터가 비치지 않게 위로 1px 덮는다
  boxShadow: `0 -1px 0 ${vars.color.background.normal}`,
  '@media': {
    [media.desktop]: {
      position: 'static',
      marginInline: 0,
      paddingInline: 0,
      paddingTop: 0,
      boxShadow: 'none',
    },
  },
});

/** 마지막 조각 — 하단 바 위 여백 */
export const sheetEnd = style({
  paddingBottom: vars.space[6],
  '@media': { [media.desktop]: { paddingBottom: 0 } },
});

/**
 * 흰 판 맨 위(정보) — 포스터에 20 겹쳐 올라온다 · 위 모서리 20 · 위로 그림자 y −4 blur 6 15% · 안쪽 위 32(GUI `759:13003`)
 */
export const sheetTop = style({
  position: 'relative',
  zIndex: 1,
  marginTop: `calc(${MOBILE_POSTER_HEIGHT} - 20px)`,
  marginInline: -MOBILE_GUTTER,
  padding: `${vars.space[6]} ${MOBILE_GUTTER}px 0`,
  borderTopLeftRadius: vars.radius[6],
  borderTopRightRadius: vars.radius[6],
  background: vars.color.background.normal,
  boxShadow: `0 -4px 6px ${vars.color.overlay.shadow}`,
  '@media': {
    [media.desktop]: {
      marginTop: 0,
      marginInline: 0,
      padding: 0,
      borderRadius: 0,
      boxShadow: 'none',
    },
  },
});

/**
 * 제목 — 모바일 가운데(GUI `759:13005`), PC 왼쪽 · `text/primary-label`(GUI `1989:28262`)
 * FIGMA-CUSTOM: 모바일 제목 색(gui 759:13005 · 759:22619 — 변수 없는 직접 값 #181818) → Figma대로
 */
export const title = style({
  margin: 0,
  color: '#181818',
  textAlign: 'center',
  '@media': { [media.desktop]: { color: vars.color.text.primaryLabel, textAlign: 'left' } },
});

/** 정보 — 모바일 덩어리 사이 20(제목 · 칩 · 아이콘 행), PC 제목 ↔ 표 16(GUI `1989:28261`).
 * PC는 요약(제목 · 표) + 고지 묶음이 포스터 세로 가운데다(GUI `1989:28259`). 포스터가 걸친 두 줄에 남는 높이가 똑같이 나뉘므로
 * 요약은 첫 줄 아래에, 고지(`noticePart`)는 둘째 줄 위에 붙이면 묶음 위아래가 같아지고 둘 사이도 벌어지지 않는다 */
export const info = style({
  display: 'flex',
  flexDirection: 'column',
  gap: 20,
  flex: 1,
  minWidth: 0,
  '@media': {
    [media.desktop]: { gridColumn: 2, gridRow: 1, alignSelf: 'end', gap: vars.space[4] },
  },
});

/** PC 탭 · 판매정보는 왼쪽 열 폭 가득 */
globalStyle(`${mainCol} > :not(${summary})`, {
  '@media': { [media.desktop]: { gridColumn: '1 / -1' } },
});

/** 아이콘 행 사이 8(GUI `759:13011`) */
export const infoRows = style({ display: 'flex', flexDirection: 'column', gap: vars.space[2] });

export const chips = style([sprinkles({ listStyle: 'none' }), { margin: 0, padding: 0 }]);

/** 아이콘 24 + 글자(16 · `text/primary`) 사이 8, 오른쪽 끝 › 24 */
export const iconRow = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[2],
  minHeight: 24,
  color: vars.color.text.primary,
  textDecoration: 'none',
  minWidth: 0,
  selectors: {
    '&:focus-visible': { outline: `2px solid ${vars.color.brand.primary}`, outlineOffset: 2 },
  },
});

export const iconRowText = style({ flex: 1, minWidth: 0 });

/** 장소 줄 — 이름 링크([지도보기])의 누르는 칸이 줄 전체(`placeMapLink::after`) */
export const placeRow = style({ position: 'relative' });

export const placeMapLink = style({
  minWidth: 0,
  color: 'inherit',
  textDecoration: 'none',
  '::after': { content: '""', position: 'absolute', inset: 0 },
  selectors: {
    '&:focus-visible': { outline: 'none' },
    '&:focus-visible::after': {
      outline: `2px solid ${vars.color.brand.primary}`,
      outlineOffset: 2,
    },
  },
});

export const placeChevron = style({ display: 'inline-flex', marginLeft: 'auto' });

/**
 * PC 요약 표(GUI `1989:28263`) — 이름 열(`Heading/sm - emphasized`) · 값 열(`Heading/sm`), 줄 사이 4 · 열 사이 12, `text/primary-label`
 */
export const desktopTable = style({
  display: 'none',
  margin: 0,
  color: vars.color.text.primaryLabel,
  '@media': {
    [media.desktop]: {
      display: 'grid',
      gridTemplateColumns: 'max-content minmax(0, 1fr)',
      columnGap: vars.space[3],
      rowGap: vars.space[1],
    },
  },
});

globalStyle(`${desktopTable} > dt`, {
  fontSize: typographySpecs.headingSmEmphasized.size,
  fontWeight: typographySpecs.headingSmEmphasized.weight,
  lineHeight: typographySpecs.headingSmEmphasized.lineHeight,
  letterSpacing: typographySpecs.headingSmEmphasized.letterSpacing,
});

globalStyle(`${desktopTable} > dd`, {
  margin: 0,
  minWidth: 0,
  overflowWrap: 'anywhere',
  fontSize: typographySpecs.headingSm.size,
  fontWeight: typographySpecs.headingSm.weight,
  lineHeight: typographySpecs.headingSm.lineHeight,
  letterSpacing: typographySpecs.headingSm.letterSpacing,
});

/**
 * 중개자 고지 묶음(PC만 — 모바일은 판매정보 상자 안) — 요약 표 아래 구분선(1 `#f7f7f6` = `surface/container`) + 12 뒤 문구(GUI `1989:28332` · `1989:28333`).
 * 격자 줄 사이 24에서 표 ↔ 구분선 12로 당긴다
 */
export const noticePart = style({
  display: 'none',
  '@media': {
    [media.desktop]: {
      display: 'block',
      gridColumn: '2 !important',
      gridRow: 2,
      alignSelf: 'start',
      marginTop: `calc(${vars.space[3]} - ${GUTTER})`,
      paddingTop: vars.space[3],
      borderTop: `1px solid ${vars.color.surface.container}`,
    },
  },
});

/** PC 요약 표 값 + 옆 회색 밑줄 링크(GUI `2301:45267` [호스트홈으로] · `2301:45266` [지도보기] — 사이 12 · `text/tertiary`, #461) */
export const valueWithLink = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'baseline',
  columnGap: vars.space[3],
});

export const subLink = style({
  color: vars.color.text.tertiary,
  textDecoration: 'underline',
  selectors: { '&:hover': { color: vars.color.text.secondary } },
});

/**
 * 달력 머리 "년" · "월" — Kartrider ExtraBold(GUI `2301:34444` 글자별 글꼴). 적재한 Kartrider는 800 한 벌이다(`theme/fonts.ts`).
 * 숫자는 Figma가 Saira Condensed지만 쓰지 않기로 한 글꼴이라(Q14 디자이너 답 2026-10-25) Pretendard 그대로
 */
export const weekUnit = style({ fontFamily: vars.font.display, fontWeight: 800 });

/** 모바일 티켓 카드 · PC 오른쪽 카드 — 테두리 상자(와이어). 그림자는 짓지 않는다 */
export const card = style({
  border: `1px solid ${vars.color.surface.defaultBorder}`,
  borderRadius: vars.radius[4],
  padding: vars.space[4],
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[2],
});

/** PC 예매 패널(GUI `1989:28118` — 테두리 `#dddcda` · 모서리 16 · 안쪽 24 · 사이 24) */
export const aside = style([
  card,
  {
    display: 'none',
    '@media': {
      [media.desktop]: {
        display: 'flex',
        gap: GUTTER,
        padding: GUTTER,
        borderRadius: vars.radius[5],
        position: 'sticky',
        // 고정 상단 바(58) 아래 + space[5](fix-qa-1101)
        top: belowBars(TOP_BAR_HEIGHT, vars.space[5]),
        // 낮은 PC 화면(1024×600 등)에서 카드가 화면보다 길면 아래 [티켓 구매하기]가 페이지 끝까지 안 보였다 — 화면 안에 묶고
        // 넘치면 카드 안에서 스크롤(이슈 #95, EventScopeNav 사이드바와 같은 방식)
        maxHeight: `calc(100dvh - ${TOP_BAR_HEIGHT}px - ${NOTICE_BANNER_HEIGHT} - ${vars.space[5]} * 2)`,
        overflowY: 'auto',
        overscrollBehavior: 'contain',
      },
    },
  },
]);

/** 탭 줄이 붙었을 때 머리와 탭 사이(GUI `1948:25135` 안쪽 위 12) — 모바일만. PC는 스크롤된 프레임이 없어 0 */
const TAB_TOP = 12;
const TAB_HEIGHT = 44;

/** 섹션 묶음(사용자 요청 2026-12-20) — 탭 줄이 이 묶음 끝까지 붙어 있다 */
export const sections = style({
  display: 'flex',
  flexDirection: 'column',
  // 탭 줄이 안쪽 위 12를 갖는다(`tabList`) — 티켓 카드와 탭은 그대로 20
  '@media': { [mobileOnlyMedia]: { paddingTop: 20 - TAB_TOP } },
});

/**
 * 섹션 하나 — 탭 줄 ↔ 머리 20, 머리 ↔ 본문 16, 앞 본문 끝 ↔ 다음 머리 32(GUI `1948:25129`, #674).
 * PC는 탭 줄 ↔ 첫 머리만 24(GUI `1989:28369`) — 섹션 사이는 시안이 없어 모바일과 같다(🤖). 모두 24로 하면 탭이 넘어가는 자리도 밀린다.
 * 32 = 앞 섹션 아래 12 + 다음 섹션 위 20. 틈(margin)이 아니라 안쪽 여백이라 섹션끼리 맞닿아, 머리가 탭 줄 아래 20(GUI `2543:3784`)에
 * 오는 순간 탭이 넘어간다(`useScrollSpy`). 탭을 눌러 옮긴 자리도 같다 — `scroll-margin-top` = 탭 줄 높이(셸 머리 높이는
 * 문서의 `scroll-padding-top`(global.css)이 더한다). 포커스(탭으로 옮긴 뒤)는 테두리를 그리지 않는다(섹션 전체라 시끄럽다)
 */
export const section = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
  paddingTop: 20,
  scrollMarginTop: TAB_HEIGHT,
  outline: 'none',
  selectors: { '&:not(:last-child)': { paddingBottom: vars.space[3] } },
  '@media': {
    [mobileOnlyMedia]: { scrollMarginTop: TAB_HEIGHT + TAB_TOP },
    [media.desktop]: {
      selectors: { '&:first-of-type': { paddingTop: GUTTER } },
    },
  },
});

/**
 * 모바일 아래 고정 묶음 — 고른 티켓 줄 + [문의][티켓 구매하기] + 맨 위로. 흐름 안 sticky라 본문 끝이 가리지 않는다(자리를 따로 두지 않음).
 * PC에서는 숨긴다(같은 DOM)
 */
export const dock = style({
  position: 'sticky',
  bottom: 0,
  zIndex: 10,
  marginInline: -MOBILE_GUTTER,
  // PC는 묶음을 풀어 맨 위로만 남는다(자기 화면 고정 자리 — 본문 오른쪽 끝). 바는 아래에서 숨긴다
  '@media': { [media.desktop]: { display: 'contents' } },
});

/** 맨 위로(↑) — 묶음 위 29 · 오른쪽 24(GUI `2571:3936` · `2571:3944` · `2571:3952`). 공연홈 버튼의 화면 고정 자리를 이 묶음 기준으로 바꾼다 */
export const scrollTop = style({
  '@media': {
    [mobileOnlyMedia]: {
      selectors: {
        [`${dock} &`]: {
          position: 'absolute',
          right: MOBILE_GUTTER,
          bottom: 'calc(100% + 29px)',
        },
      },
    },
  },
});

/** 고른 티켓 줄 — 흰 바탕 · 위 테두리 · 안쪽 16/24(GUI `759:22112`) */
export const pickedBar = style({
  padding: `${vars.space[4]} ${MOBILE_GUTTER}px`,
  borderTop: `1px solid ${vars.color.surface.defaultBorder}`,
  background: vars.color.background.normal,
  '@media': { [media.desktop]: { display: 'none' } },
});

/** 하단 바 [문의][티켓 구매하기] — 흰 바탕 · 위 테두리 · 안쪽 16/24(GUI `759:14901`) + 안전 영역 */
export const bottomBar = style({
  padding: `${vars.space[4]} ${MOBILE_GUTTER}px`,
  paddingBottom: `calc(${vars.space[4]} + env(safe-area-inset-bottom))`,
  borderTop: `1px solid ${vars.color.surface.defaultBorder}`,
  background: vars.color.background.normal,
  '@media': { [media.desktop]: { display: 'none' } },
});

/** [문의 56][티켓 구매하기] — 화면 하단 바 사이 8(`759:14902`). 시트 버튼 줄(`1948:25358`)은 #386으로 없어졌다 */
export const buyButtons = style({ display: 'flex', gap: vars.space[2], width: '100%' });
/** [문의] 56 정사각 — 옆 [티켓 구매하기](폭 가득)에 밀려 줄지 않게(GUI `1989:28154` · `759:14902` 56×56) */
export const contactButton = style({ flexShrink: 0 });

/** 주간 달력 묶음(GUI `1989:28119` — 머리 · 요일 줄 사이 16, 아래 구분선 `1989:28146` #dddcda — Ready 전수조사 2026-12-06에서 연회색으로) */
export const weekBox = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
  paddingBottom: vars.space[4],
  // 선이 높이를 차지하지 않는다(GUI `1989:28146` 높이 0 — 묶음 121)
  boxShadow: `inset 0 -1px 0 ${vars.color.surface.defaultBorder}`,
});

/** 요일 7칸(GUI `1989:28123` — 위아래 9, 칸 36 · 첫 칸과 끝 칸이 양 끝에 붙고 사이를 고르게). 1024는 폭이 249라 칸이 조금 줄어든다 */
export const week = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(7, minmax(0, 36px))',
  justifyContent: 'space-between',
  paddingBlock: 9,
  textAlign: 'center',
});

/** 한 칸 — 요일 ↔ 날짜 8(GUI `1989:28124`) */
export const weekCell = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: vars.space[2],
});

export const weekdayLabel = style({
  color: vars.color.text.tertiary,
  selectors: { [`${weekCell}[data-event-day] &`]: { color: vars.color.brand.primary } },
});

/** 날짜 — 공연일은 보라 원 24 안 흰 글자. 원은 글자 뒤에 겹쳐 줄 높이에 들어가지 않는다(GUI `1989:28143` · 칸 `1989:28142` 높이 42) */
export const weekDay = style({
  position: 'relative',
  isolation: 'isolate',
  display: 'inline-flex',
  color: vars.color.text.primaryLabel,
  selectors: {
    [`${weekCell}[data-event-day] &`]: { color: vars.color.text.onBrand },
    [`${weekCell}[data-event-day] &::before`]: {
      content: '""',
      position: 'absolute',
      zIndex: -1,
      top: '50%',
      left: '50%',
      width: 24,
      height: 24,
      transform: 'translate(-50%, -50%)',
      borderRadius: vars.radius.full,
      background: vars.color.brand.primary,
    },
  },
});

/** 섹션이 많으면(서버 상한 10 + 판매정보) 탭 줄만 가로로 스크롤한다(`TabNav` 목록) — 페이지가 옆으로 밀리지 않게. 스크롤하면 위에 붙는다 */
export const tabList = style({
  // 스크롤하면 머리 아래 붙는다(GUI `1948:25129` "공연상세(스크롤)", #340) — 본문은 그 아래에서 스크롤
  position: 'sticky',
  // 공지 배너가 있으면 그 아래(사용자 요청 2026-12-20 — `belowBars`)
  top: belowBars(HEADER_HEIGHT),
  zIndex: 2,
  background: vars.color.background.normal,
  // 모바일 탭 줄 아래 회색 선(GUI `759:13060` 342 — 아래 1 안쪽 #dddcda). 고른 탭 밑줄 2가 그 위에 겹친다. PC(`1989:28064`)는 선 없음
  boxShadow: `inset 0 -1px 0 ${vars.color.surface.defaultBorder}`,
  '@media': {
    [mobileOnlyMedia]: { paddingTop: TAB_TOP },
    [media.desktop]: { top: belowBars(TOP_BAR_HEIGHT), boxShadow: 'none' },
  },
});

/**
 * 취소된 공연 안내(E-11 — 이슈 #136 §7). 디자인 · 와이어 없음(design-requests Q125) — 회색 상자 + 빨간 제목 한 줄 + 사유.
 * 제목 아래, 모바일 · PC 같은 DOM
 */
export const canceledNotice = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[1],
  padding: vars.space[4],
  borderRadius: vars.radius[2],
  background: colors.surfaceContainer,
});
