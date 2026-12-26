import { globalStyle, style, styleVariants } from '@vanilla-extract/css';

import { media } from '@/ui/theme/breakpoints';
import { vars } from '@/ui/theme/tokens.css';

import { textOf } from './text-style';

/** PC 목록 머리의 "티켓 옵션이란?"은 내용 폭(오른쪽 12) · 높이 45(GUI `821:23557` — RF2-B1 2026-12-13) */
export const noticeInline = style({
  '@media': {
    [media.desktop]: {
      width: 'auto',
      minHeight: 45,
      alignSelf: 'flex-start',
      paddingRight: vars.space[3],
    },
  },
});

/** PC "티켓 옵션이란?" 글자는 `Heading/sm`(GUI `767:46943` · `821:26240`, Figma 전수조사 2026-11-07) */
globalStyle(`${noticeInline} > span`, { '@media': { [media.desktop]: textOf('headingSm') } });
/** 상자가 글자보다 높은 45라 아이콘도 가운데(`NoticeBox`의 첫 줄 맞춤을 푼다) */
globalStyle(`${noticeInline}${noticeInline} > svg`, {
  '@media': { [media.desktop]: { alignSelf: 'center' } },
});

/**
 * 옵션 행 — GUI 로컬 컴포넌트 `티켓 옵션 행`(`915:*`, 상태 기본 = ✕ · 판매 발생 = ›): 흰 배경 · 테두리 `surface/default-border` ·
 * 모서리 8 · 패딩 8 8 8 12 · 간격 8. 이름 `Body/md` + 칩(응답 형식 grey weak round · 추가금 violet fill round)
 */
export const optionRow = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[2],
  width: '100%',
  minHeight: 64,
  padding: `${vars.space[2]} ${vars.space[2]} ${vars.space[2]} ${vars.space[3]}`,
  border: `1px solid ${vars.color.surface.defaultBorder}`,
  borderRadius: vars.radius[2],
  background: vars.color.background.normal,
  color: vars.color.text.primaryLabel,
  textAlign: 'left',
});

/** 행 전체가 버튼(상세 열기) */
export const optionRowButton = style([
  optionRow,
  {
    cursor: 'pointer',
    selectors: {
      '&:hover': { background: vars.color.surface.container },
    },
  },
]);

export const optionRowBody = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[1],
  flex: '1 1 auto',
  minWidth: 0,
  border: 'none',
  padding: 0,
  background: 'transparent',
  color: 'inherit',
  textAlign: 'left',
  cursor: 'pointer',
});

export const optionName = style({ overflowWrap: 'anywhere' });

/** 오른쪽 24 자리(› · ✕), 아이콘은 가운데 16 — 줄 오른쪽 끝에서 13(GUI `956:6587` · `913:949`, #634) */
export const optionTrail = style({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  width: 24,
  height: 24,
  padding: 0,
  border: 'none',
  borderRadius: vars.radius[1],
  background: 'transparent',
  color: vars.color.text.primaryLabel,
  cursor: 'pointer',
  selectors: {
    '&:hover': { background: vars.color.surface.container },
    '&:focus-visible': { outline: `2px solid ${vars.color.brand.primary}`, outlineOffset: 1 },
    '&:disabled': { cursor: 'not-allowed', color: vars.color.interaction.disabledText },
  },
});

/**
 * ✕ — DS `close` 24를 16으로 줄이되 선 굵기는 2 그대로(GUI `913:947`: 선 6.6×6.6 · 굵기 2, #634).
 * viewBox가 24라 굵기 3이 화면에서 2가 된다.
 * FIGMA-CUSTOM: 옵션 줄 ✕(gui 913:947 "ic") DS close 24를 16으로 덮어씀 — DS에 close 16이 없음. 화면대로, 2단계 후보
 */
export const detachIcon = style({ width: 16, height: 16 });
globalStyle(`${detachIcon} > path`, { strokeWidth: 3 });

export const chips = style({ display: 'flex', flexWrap: 'wrap', gap: vars.space[1] });

/** 칸 묶음 사이(옵션 시트·가이드) */
export const stack = style({ display: 'flex', flexDirection: 'column', gap: vars.space[2] });

/** 옵션 가이드 본문 — 설명 · 예시 · 안내 사이 24(GUI `924:1304` · `956:3264`) */
export const guideBody = style({ display: 'flex', flexDirection: 'column', gap: vars.space[5] });

/** PC에서만 줄을 바꾸는 `<br>`(가이드 첫 문단 — GUI `956:3269`) */
export const desktopBreak = style({
  display: 'none',
  '@media': { [media.desktop]: { display: 'inline' } },
});

export const preLine = style({ whiteSpace: 'pre-line' });

/** 가이드 본문 목록(• 세 줄) — 점은 글자 크기(14)를 따르고 들여쓰기 21(GUI `924:1281` 글자 목록 — 토큰에 없는 값 그대로) */
export const bullets = style({
  margin: 0,
  paddingLeft: 21,
  // 글자 가운뎃점(글꼴의 • + 반각 빈칸) — 브라우저 기본 `disc`는 시안보다 크다
  listStyleType: '"•\\2002"',
  ...textOf('bodyMd'),
});

/**
 * 토글 칸 — 제목·안내(왼쪽, 간격 4) | 토글(오른쪽 끝에서 16 안쪽), 위 16 · 간격 16(GUI `767:46736`).
 * 아래 여백은 놓이는 화면이 정한다 — 티켓 폼은 꺼진 칸만 16(`TicketFormView.css.ts` right), 옵션 시트는 없다(`932:1621`)
 */
export const toggleSection = style({
  display: 'flex',
  flexDirection: 'column',
  paddingTop: vars.space[4],
});

/** 머리 → 켜서 나온 칸. 기본 10(매수 제한 — `767:46664` · `821:25649`), `wide`는 가격 추가 22(`932:1621`), `period`는 모바일 20 · PC 16 */
export const toggleContent = styleVariants({
  default: { marginTop: 10 },
  wide: { marginTop: 22 },
  period: { marginTop: 20, '@media': { [media.desktopS]: { marginTop: vars.space[4] } } },
});

export const toggleHead = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: vars.space[4],
  paddingRight: vars.space[4],
});

export const toggleText = style({ display: 'flex', flexDirection: 'column', gap: vars.space[1] });

/** 제목 ↔ ⓘ 그림 4(`767:46664`) = 누르는 자리 24 안에서 그림(16)이 가운데라 생기는 여백 — 따로 띄우지 않는다 */
export const toggleTitle = style({
  display: 'inline-flex',
  alignItems: 'center',
  margin: 0,
});

export const infoButton = style({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 24,
  height: 24,
  padding: 0,
  border: 'none',
  borderRadius: vars.radius.full,
  background: 'transparent',
  color: vars.color.text.primaryLabel,
  cursor: 'pointer',
  selectors: {
    '&:focus-visible': { outline: `2px solid ${vars.color.brand.primary}`, outlineOffset: 1 },
  },
});

/** 잠긴 칸의 제목 · 안내 글(GUI `933:2015` · `2448:9708` — 글자만 40%, ⓘ · 토글 · 칸은 제 색) */
export const dimmed = style({ opacity: 0.4 });
/** 판매된 티켓의 승인 토글은 비활성 색 위에 30%가 더 걸린다(GUI `2448:9783` · PC `2448:10525`). 옵션 가격 토글(`933:2073` 옆)은 비활성 색 그대로 */
export const dimmedToggle = style({ opacity: 0.3 });
