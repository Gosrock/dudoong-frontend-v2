import { createVar, globalStyle, style } from '@vanilla-extract/css';

import { media } from '@/ui/theme/breakpoints';
import { vars } from '@/ui/theme/tokens.css';
import { typography } from '@/ui/theme/typography.css';

import { tabBody } from './TicketGiftDone.css';

/**
 * 티켓탭 — GUI 섹션 `908:3276`(모바일 390). 수치는 `2301:69515`(티켓 카드) · `2301:70415`(입장 QR)에서 읽었다.
 * 카드 294×416 · 이웃 카드 200×284(= 0.68배) · 카드 사이 24 · 모서리 16.
 */

/** 가운데 카드 폭 — 390 이상 294(Figma), 더 좁은 폰에서는 같은 비율(294/390)로 줄인다. 선물 받기 포스터(`GiftLanding.css`)도 같다 */
const cardWidth = createVar();
export const CARD_WIDTH = `min(294px, ${(294 / 390) * 100}vw)`;
/** 이웃 카드 배율(Figma 200/294) */
const NEIGHBOR_SCALE = 200 / 294;
/** 레이아웃 칸 사이(겹침) — 줄어든 이웃과 가운데 카드 사이가 눈에 24가 되게: 24 − 294×(1−0.68)/2 */
const overlap = `calc(${vars.space[5]} - ${cardWidth} * ${(1 - NEIGHBOR_SCALE) / 2})`;

export const page = style({
  vars: { [cardWidth]: CARD_WIDTH },
  flex: '1 0 auto',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  width: '100%',
  paddingBottom: vars.space[9],
  // PC 위 여백은 페이지 제목이 준다(40)
});

/** 화면에서 숨기되 읽기 프로그램에는 남긴다(Radix VisuallyHidden과 같은 값) */
const visuallyHidden = {
  position: 'absolute',
  width: 1,
  height: 1,
  padding: 0,
  margin: -1,
  overflow: 'hidden',
  clip: 'rect(0, 0, 0, 0)',
  whiteSpace: 'nowrap',
  border: 0,
} as const;

/**
 * 페이지 제목 "티켓 페이지" — PC만(`2371:43664` "제목": 가운데 열 628 · 좌우 24 · 아래 8, Body 위 40 — #537~#539).
 * 모바일 Ready(`2301:69830` 외)에는 제목이 없어 숨긴다. 선물 결과 화면(`2322:90227` 외)에도 없어 그때도 숨긴다.
 * PC 위 40은 토큰이 없다(space[7]은 PC에서 48) — 값으로.
 */
export const title = style([
  typography.headingLgEmphasized,
  {
    ...visuallyHidden,
    color: vars.color.text.primary,
    '@media': {
      [media.desktop]: {
        position: 'static',
        width: '100%',
        height: 'auto',
        margin: 0,
        overflow: 'visible',
        clip: 'auto',
        whiteSpace: 'normal',
        maxWidth: `calc(580px + ${vars.space[5]} * 2)`,
        padding: `40px ${vars.space[5]} ${vars.space[2]}`,
        textAlign: 'center',
      },
    },
  },
]);

globalStyle(`${page}:has(${tabBody}[hidden]) ${title}`, visuallyHidden);
// PC 입장 QR 층이 열리면 제목은 안 보이고 자리만 남는다(`2322:89142` · `2322:89404` · 메모 `2594:3111`) — 어둡게 비치지 않게
globalStyle(`${page}:has(${tabBody}[data-layer-open]) ${title}`, { visibility: 'hidden' });
// 선물 결과 화면은 아래 여백까지 스스로 둔다 — 겹치면 PC에서 세로 가운데보다 위로 간다(`2322:90227` · `2322:90358`)
globalStyle(`${page}:has(${tabBody}[hidden])`, { paddingBottom: 0 });

// ─── 공지 바(`2301:69519` "Frame 1707480432" — 2026-12-12 Ready) ─────

export const noticeWrap = style({
  width: '100%',
  // 모바일 342 + 좌우 24. PC는 가운데 410(`2371:43667`)
  maxWidth: 390,
  padding: `${vars.space[2]} ${vars.space[5]}`,
  '@media': {
    // PC 위 8 — 제목 아래 8과 합쳐 16(`2371:43666` 공지 바 영역, 2026-12-17 제목이 생기며 48 → 8)
    [media.desktop]: { maxWidth: `calc(410px + ${vars.space[5]} * 2)` },
  },
});

export const noticeBar = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[2],
  padding: vars.space[3],
  borderRadius: vars.radius[5],
  // 옅은 보라(Figma 변수 — Violet 50 #F2EEFF)
  background: vars.color.brand.primarySubtle,
  minWidth: 0,
});

/** 자리가 모자라면(360 이하) 말줄임 — 넘친 글자가 [티켓보기]를 덮지 않게 */
export const noticeText = style({
  flex: '1 1 auto',
  minWidth: 0,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
});

export const noticeLink = style({
  flexShrink: 0,
  color: vars.color.brand.primary,
  textDecoration: 'none',
  selectors: { '&:hover': { textDecoration: 'underline' } },
});

// ─── 카드 캐러셀(`2301:69515` "Frame 1707480434") ──────────────────

/** 안내 글자 줄 — 위 16 + 글자 17(`2301:69525`). 글자를 감춰도(QR 층이 열림) 카드 자리가 같다 */
export const hint = style({ display: 'flex', paddingTop: vars.space[4], minHeight: 17 + 16 });

export const carousel = style({
  // 칸 위치(offsetLeft)를 캐러셀 기준으로 재려고
  position: 'relative',
  display: 'flex',
  width: '100%',
  overflowX: 'auto',
  overflowY: 'hidden',
  scrollSnapType: 'x mandatory',
  scrollbarWidth: 'none',
  overscrollBehaviorX: 'contain',
  paddingInline: `calc(50% - ${cardWidth} / 2)`,
  // 그림자 · 겹친 카드(회전)가 잘리지 않게
  paddingBlock: vars.space[5],
  selectors: { '&::-webkit-scrollbar': { display: 'none' } },
});

export const item = style({
  flex: `0 0 ${cardWidth}`,
  scrollSnapAlign: 'center',
  marginRight: overlap,
  transform: `scale(${NEIGHBOR_SCALE})`,
  transition: 'transform 0.2s ease',
  selectors: {
    '&:last-child': { marginRight: 0 },
    '&[data-active="true"]': { transform: 'scale(1)' },
    // 입장 QR 층이 열리면 옆 묶음의 포스터를 감춘다 — 층의 딤(85%) 뒤로 비친다(GUI `2301:70415` · `2322:89404`에는 없음)
    // 티켓이 한 장뿐인 묶음은 감추지 않는다 — 옆 포스터가 어둡게 비친다(`2569:28930` `(1/1)`)
    [`${carousel}[data-qr-open] > &[data-active="false"]`]: { visibility: 'hidden' },
  },
  '@media': { '(prefers-reduced-motion: reduce)': { transition: 'none' } },
});

/** 카드 + 겹친 카드(한 주문 2장 이상 — `2301:69515` 같은 크기를 4.7° 회전, 포스터 위 검정 40%) */
export const cardFrame = style({
  position: 'relative',
  display: 'block',
  width: '100%',
  aspectRatio: '294 / 416',
  padding: 0,
  border: 'none',
  background: 'none',
  cursor: 'pointer',
  textAlign: 'left',
  selectors: { '&:focus-visible': { outline: 'none' } },
});

export const stack = style({
  position: 'absolute',
  inset: 0,
  borderRadius: vars.radius[5],
  overflow: 'hidden',
  transform: 'rotate(4.7deg)',
  background: vars.color.surface.imageBg,
  boxShadow: vars.shadow.drop,
  selectors: {
    '&::after': {
      content: '""',
      position: 'absolute',
      inset: 0,
      background: `color-mix(in srgb, ${vars.color.background.dark} 40%, transparent)`,
    },
  },
});

export const card = style({
  position: 'absolute',
  inset: 0,
  borderRadius: vars.radius[5],
  overflow: 'hidden',
  background: vars.color.surface.imageBg,
  boxShadow: vars.shadow.drop,
  selectors: {
    // 취소된 티켓 — 포스터 위 검정 30%(`2569:28886`). 칩보다 앞선 요소라 칩은 어두워지지 않는다
    '&[data-canceled="true"]::before': {
      content: '""',
      position: 'absolute',
      inset: 0,
      background: `color-mix(in srgb, ${vars.color.background.dark} 30%, transparent)`,
    },
    [`${cardFrame}:focus-visible > &`]: {
      outline: `2px solid ${vars.color.brand.primary}`,
      outlineOffset: 2,
    },
  },
});

export const posterImage = style({
  display: 'block',
  width: '100%',
  height: '100%',
  objectFit: 'cover',
});

/** 카드 오른쪽 위 상태 칩 자리(`2301:69515` — 칩 하나) */
export const chipSlot = style({
  position: 'absolute',
  top: vars.space[3],
  right: vars.space[3],
  display: 'flex',
});

/** 카드 아래 공연명 · 일시 · 티켓 이름 · [주문상세](`2301:69515`) */
export const info = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: vars.space[3],
  width: '100%',
  maxWidth: 390,
  paddingInline: vars.space[5],
  textAlign: 'center',
});

// ─── 입장 QR 층(`2301:70415`) ────────────────────────────────────

export const layerOverlay = style({
  position: 'fixed',
  inset: 0,
  // 선물 시트(바텀시트)가 이 층 위에 떠야 해서 시트와 같은 단 — 나중에 붙은 포털이 위
  zIndex: vars.zIndex.sheet,
  background: vars.color.overlay.dim,
});

/** 카드가 티켓탭의 같은 자리에 오도록 위 여백을 연 쪽이 준다(`--layer-top`) */
export const layerTop = createVar();

export const layer = style({
  vars: { [cardWidth]: CARD_WIDTH, [layerTop]: vars.space[10] },
  position: 'fixed',
  inset: 0,
  // 선물 시트(바텀시트)가 이 층 위에 떠야 해서 시트와 같은 단 — 나중에 붙은 포털이 위
  zIndex: vars.zIndex.sheet,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  overflowY: 'auto',
  paddingTop: layerTop,
  paddingBottom: vars.space[9],
  outline: 'none',
});

/** [선물] 버튼(왼쪽, 카드 왼쪽 끝) + "바깥을 탭하여 QR 끄기"(가운데) */
export const layerTopRow = style({
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: cardWidth,
  minHeight: 46,
});

export const layerGift = style({ position: 'absolute', left: 0, top: 0 });

/** 선물완료 티켓의 꺼진 선물 취소 버튼(`2569:20217`) — 회색 아이콘은 DS Disabled 그대로, 바탕 · 테두리만 Normal */
export const giftSentButton = style({
  selectors: {
    '&&:disabled:not([aria-busy="true"])': {
      background: vars.color.background.normal,
      borderColor: vars.color.surface.defaultBorder,
    },
  },
});

/** FIGMA-CUSTOM: 선물 버튼 줄(46) → 카드 10(`2313:1683` 끝 223 · 카드 233) — 토큰에 없는 Figma 값. 바꾸면 `LAYER_HEAD`(TicketTabView)도 */
export const layerCarousel = style([carousel, { paddingBlock: `10px ${vars.space[3]}` }]);

/** 층 캐러셀 + PC 좌우 넘김 버튼 자리 */
export const layerCarouselWrap = style({ position: 'relative', width: '100%' });

/** 층 안 칸 — PC는 이웃 카드를 감추고 좌우 버튼으로만 넘긴다(GUI `2322:89404` · `2322:89973` — 이웃 자리는 채움이 없다) */
export const layerItem = style([
  item,
  {
    '@media': {
      [media.desktop]: { selectors: { '&[data-active="false"]': { visibility: 'hidden' } } },
    },
  },
]);

/**
 * FIGMA-CUSTOM: 넘길 티켓이 없는 쪽 회색 카드(gui 2313:1688 "이전 티켓") 커스텀 → 커스텀 TicketTab.css.ts. DS 후보(design-system §3)
 * 모바일 첫 티켓의 왼쪽 · 마지막 티켓의 오른쪽 회색 카드(GUI `2301:70415` — `(1/3)`인데 양옆 모두 #DDDCDA). 넘길 티켓이 없는 자리라
 * 그림만 있고 누를 수 없다. 화면 밖으로 나간 몫은 이 칸이 잘라 가로 스크롤이 생기지 않는다. PC는 옆 카드가 없다
 */
export const layerSide = style({
  position: 'absolute',
  inset: 0,
  overflow: 'hidden',
  pointerEvents: 'none',
  '@media': { [media.desktop]: { display: 'none' } },
  '::before': {
    content: '""',
    position: 'absolute',
    // 카드 세로 가운데 — 위 여백 10(`layerCarousel`) + 카드 높이의 반
    top: `calc(10px + ${cardWidth} * ${416 / 294 / 2})`,
    width: `calc(${cardWidth} * ${NEIGHBOR_SCALE})`,
    aspectRatio: '294 / 416',
    transform: 'translateY(-50%)',
    borderRadius: vars.radius[5],
    background: vars.color.interaction.disabled,
  },
  selectors: {
    '&[data-side="prev"]::before': { right: `calc(50% + ${cardWidth} / 2 + ${vars.space[5]})` },
    '&[data-side="next"]::before': { left: `calc(50% + ${cardWidth} / 2 + ${vars.space[5]})` },
  },
});

/** PC 좌우 넘김(56 원형) — 카드에서 24 떨어져 카드 세로 가운데(`2322:89431` · `2322:89440`). 모바일은 숨김 */
export const layerArrow = style({
  position: 'absolute',
  top: '50%',
  transform: 'translateY(-50%)',
  display: 'none',
  '@media': { [media.desktop]: { display: 'inline-flex' } },
});

export const layerArrowPrev = style({
  right: `calc(50% + ${cardWidth} / 2 + ${vars.space[5]})`,
});

export const layerArrowNext = style({
  left: `calc(50% + ${cardWidth} / 2 + ${vars.space[5]})`,
});

/** 카드 뒷면(`2301:70415` "Frame 1707480443" — #F7F7F6 · 모서리 16) */
export const back = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '100%',
  aspectRatio: '294 / 416',
  borderRadius: vars.radius[5],
  background: vars.color.surface.container,
  boxShadow: vars.shadow.drop,
  border: 'none',
  padding: 0,
  cursor: 'default',
  selectors: {
    // 이웃 티켓(`2301:70415` — #DDDCDA, Figma도 변수에 묶임 = interaction/disabled-bg)
    '&[data-active="false"]': { background: vars.color.interaction.disabled, cursor: 'pointer' },
  },
});

/** 줄어든 옆 카드도 눈에 보이는 모서리는 16(`2301:69830` · `2301:70415` "이전 티켓") — 칸을 배율로 줄이므로 그만큼 키워 둔다 */
globalStyle(`${item}[data-active="false"] :is(${card}, ${stack}, ${back})`, {
  borderRadius: `calc(${vars.radius[5]} / ${NEIGHBOR_SCALE})`,
});
globalStyle(`${item} :is(${card}, ${stack}, ${back})`, {
  transition: 'border-radius 0.2s ease',
  '@media': { '(prefers-reduced-motion: reduce)': { transition: 'none' } },
});

/** 뒷면 내용(`2301:70415` — 폭 220, 간격 24) */
export const backBody = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: vars.space[5],
  width: '75%',
  textAlign: 'center',
});

export const backArt = style({
  width: '100%',
  aspectRatio: '1 / 1',
  // 그림(선물중 · 입장 완료 · 취소)은 170 = QR 220의 170/220
  selectors: { '&[data-art="illustration"]': { width: `${(170 / 220) * 100}%` } },
});

globalStyle(`${backArt} > img`, { width: '100%', height: '100%' });

/** 티켓 번호(`2301:70415` — 120×30 · 모서리 8 검정, 입장 완료 `2301:72670` · 취소된 티켓 `2569:28964`은 #DDDCDA) */
export const ticketNo = style({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  minWidth: 120,
  minHeight: 30,
  padding: `${vars.space[1]} ${vars.space[2]}`,
  borderRadius: vars.radius[2],
  background: vars.color.background.dark,
  selectors: { '&[data-dim="true"]': { background: vars.color.interaction.disabled } },
});

export const layerInfo = style([info, { paddingTop: vars.space[3] }]);

/**
 * 빈 상태(`2301:69913`) — 티켓이 있을 때와 같은 자리: 안내 글자 줄(16 + 17) + 24 아래에 카드 높이 칸(`emptyArt`), 24 아래 [공연 둘러보기](Primary Large)
 */
export const empty = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[5],
  width: '100%',
  maxWidth: 390,
  padding: `calc(${16 + 17}px + ${vars.space[5]}) ${vars.space[5]} 0`,
});

/** 그림 · 문구 — 카드 높이(416) 칸의 가운데(`2301:69924`) */
export const emptyArt = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  minHeight: 416,
});
