import { globalStyle, style } from '@vanilla-extract/css';

import { pcFieldWidth } from '@/features/hosting/shared/ui/CreatePageFrame.css';
import { media } from '@/ui/theme/breakpoints';
import { textOf } from '@/ui/theme/text-style';
import { vars } from '@/ui/theme/tokens.css';
import { typographySpecs } from '@/ui/theme/typography.css';

/**
 * 간편 공연 만들기(GUI `41:1996` · `55:3164` · `82:2978`, 새 호스트는 `shared/ui/CreateHostForm.css.ts`). 모바일 한 장씩이다.
 * PC는 GUI 데스크탑1440(Design Sync #514 `2332:4231` · `2332:4586` …) — 가운데 960 틀은 `CreatePageFrame.css` `page`, 칸 520 · 일정 342
 */
export const page = style({
  display: 'flex',
  flexDirection: 'column',
  width: '100%',
  flex: '1 0 auto',
});

/** ← 줄 — 모바일은 셸 본문 좌우 24를 되돌려 화면 폭(DS Top app bar 그대로). PC는 셸 상단 바에 붙은 Top app bar 64(`2332:4292` — ← 아이콘 틀 x264) */
export const headerRow = style({
  marginLeft: -24,
  marginRight: -24,
  '@media': { [media.desktop]: { marginRight: 0 } },
});

/** 진행 막대 아래 본문 — 위 12(`41:2143` · `55:3173` 위 12) */
export const body = style({
  display: 'flex',
  flexDirection: 'column',
  flex: '1 0 auto',
  paddingTop: vars.space[3],
});

/** 진행 막대 72×7(`2252:36173` — 바탕 neutral 200 · 채움 neutral 500, 끝 둥글게). 1단계 35 · 2단계 끝까지 */
export const progress = style({
  width: 72,
  height: 7,
  flexShrink: 0,
  borderRadius: vars.radius.full,
  background: vars.color.text.disabledLabel,
  overflow: 'hidden',
});

export const progressFill = style({
  display: 'block',
  height: '100%',
  width: 35,
  borderRadius: vars.radius.full,
  background: vars.color.text.secondaryLabel,
  transition: 'width 200ms ease',
  selectors: { '&[data-step="2"]': { width: '100%' } },
});

/** Step1 — 막대 ↔ 제목 ↔ 목록 36(`41:2143` 간격 36), PC 32(`2332:4293`) */
export const step = style({
  display: 'flex',
  flexDirection: 'column',
  gap: 36,
  paddingTop: 36,
  paddingBottom: vars.space[6],
  '@media': { [media.desktop]: { gap: vars.space[6], paddingTop: vars.space[6] } },
});

export const plain = style({ margin: 0 });
export const preLine = style({ whiteSpace: 'pre-line' });

/** 호스트 줄들 · [더 보기] · 새 호스트 추가 — 사이 12(`2245:33251`) */
export const hostList = style({ display: 'flex', flexDirection: 'column', gap: vars.space[3] });

export const list = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
  margin: 0,
  padding: 0,
  listStyle: 'none',
});

/**
 * DS `List`(`274:1669` 호스트 행 — 코드 컴포넌트 없음, design-system §3 "도메인"): 위아래 8, 아바타 60 ↔ 글자 12, 모서리 16. 바탕 없음.
 * 누를 수 있어 hover · focus만 더한다(🤖 — Figma에 상태 없음). 고를 수 없으면 흐리게
 */
export const hostRow = style({
  position: 'relative',
  isolation: 'isolate',
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[3],
  width: '100%',
  padding: `${vars.space[2]} 0`,
  border: 'none',
  borderRadius: vars.radius[5],
  background: 'transparent',
  color: vars.color.text.primaryLabel,
  textAlign: 'left',
  cursor: 'pointer',
  // 누를 때 바탕(GUI `2320:2674` "눌림 배경" — 줄 바깥 좌우 12 · 위아래 8, #F7F7F6 r12, Design Sync #497). 마우스 올림도 같은 모양
  '::before': {
    content: '""',
    position: 'absolute',
    inset: `calc(-1 * ${vars.space[2]}) calc(-1 * ${vars.space[3]})`,
    zIndex: -1,
    borderRadius: vars.radius[4],
    background: 'transparent',
  },
  selectors: {
    '&:focus-visible': { outline: `2px solid ${vars.color.text.primaryLabel}`, outlineOffset: 2 },
    '&:not([aria-disabled="true"]):active::before': { background: vars.color.surface.container },
    // 일반 멤버 줄은 누름 효과 없음(#497) — 커서만 기본
    '&[aria-disabled="true"]': { cursor: 'default' },
  },
  '@media': {
    '(hover: hover)': {
      selectors: {
        '&:not([aria-disabled="true"]):hover::before': { background: vars.color.surface.container },
      },
    },
  },
});

/** 일반 멤버 호스트의 아바타 · 글자 30%(칩은 100% — GUI `41:1996` · PC `2332:4302` op 0.30, Design Sync #496) */
export const dimmable = style({
  selectors: { [`${hostRow}[aria-disabled="true"] &`]: { opacity: 0.3 } },
});

/** 이름 + "등록된 공연 N" — 줄 남은 폭, 칩은 오른쪽 끝 */
export const hostText = style({
  display: 'flex',
  flexDirection: 'column',
  flex: '1 1 auto',
  minWidth: 0,
});

/** "새 호스트 추가" 원 60 — 보라 점선 + 보라 ＋ 24(GUI `I2320:2616;1055:803` stroke #633EE7 · Ready 2026-12-12 — 옛 neutral 200) */
export const addCircle = style({
  position: 'relative',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  width: 60,
  height: 60,
  borderRadius: vars.radius.full,
  color: vars.color.brand.primary,
});
/** 점선(`I2320:2616;1055:803` 굵기 2 · 점선 4 · 4) — CSS `dashed`는 선 길이를 정할 수 없어 SVG로 그린다 */
export const addCircleLine = style({ position: 'absolute', inset: 0 });

/** Step1 안 새 호스트 만들기 — 막대 ↔ 제목 24(폼 머리 위 12를 빼고 12 — `2787:13266` #831), PC 32(`2332:4554` 위 32 — 12를 빼고 20) */
export const createHost = style({
  display: 'flex',
  flexDirection: 'column',
  flex: '1 0 auto',
  paddingTop: vars.space[3],
  '@media': { [media.desktop]: { paddingTop: 20 } },
});

/** Step2 — 아래 고정 바가 화면 아래에 붙도록 남은 높이를 채운다 */
export const eventStep = style({ display: 'flex', flexDirection: 'column', flex: '1 0 auto' });

/** 제목 + 안내 — 모바일 위 24 · 아래 24 · 사이 12(`55:3174` #831), PC 위 32 · 사이 4(`2332:4652`) */
export const intro = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
  paddingTop: vars.space[5],
  paddingBottom: vars.space[5],
  '@media': { [media.desktop]: { gap: vars.space[1], paddingTop: vars.space[6] } },
});
/** 모바일 제목 24/700(#831) — PC 20 */
globalStyle(`${intro} > h1`, {
  '@media': { [media.belowDesktop]: textOf('headingLgEmphasized') },
});
/** 안내 — 모바일 보조색(#831), PC 진한색 */
export const introNote = style({
  whiteSpace: 'pre-line',
  color: vars.color.text.secondary,
  '@media': { [media.desktop]: { color: vars.color.text.primary } },
});

/** 묶음 셋이 사이 없이 이어진다(각 묶음 위아래 16 — `55:3178` · `55:3183` · `55:3186`) */
export const form = style({
  display: 'flex',
  flexDirection: 'column',
  width: '100%',
  paddingBottom: vars.space[4],
});

/** 공연 이름 묶음 — 위아래 16(모바일 아래 8 — #831). 라벨 ↔ 칸은 DS Input 머리. PC 칸 520(`2331:55991`) */
export const field = style({
  padding: `${vars.space[4]} 0 ${vars.space[2]}`,
  '@media': { [media.desktop]: { maxWidth: pcFieldWidth, paddingBottom: vars.space[4] } },
});

/** PC 공연 일정 칸 342(`2332:4765` 날짜 · `2332:4766` 시각 묶음) */
export const schedule = style({
  '@media': { [media.desktop]: { selectors: { '&&': { maxWidth: 342 } } } },
});

/**
 * 시작 ~ 종료 — 사이 10(`60:3340`). 모바일은 `~` 자리 48이라 칸이 137씩(`2787:17312` #831).
 * 네이티브 칸은 "오후 06:30"으로 길어(시안은 "18:30") 좁은 폰(360 · 320)에서는 칸 대신 `~` 자리 · 사이가 먼저 줄어든다
 */
export const times = style({
  display: 'flex',
  alignItems: 'center',
  gap: 10,
  '@media': { [media.belowDesktop]: { gap: 'clamp(4px, calc((100vw - 320px) / 4), 10px)' } },
});
export const time = style({
  flex: '1 1 0',
  minWidth: 0,
  '@media': { [media.belowDesktop]: { flexBasis: 130 } },
});
export const tilde = style({
  '@media': { [media.belowDesktop]: { flex: '0 1000 48px', minWidth: 11, textAlign: 'center' } },
});

/** 티켓 여부 — 모바일 위아래 24 · 제목 ↔ 안내 8 · 안내 보조색(`55:3186` #831) */
export const ticketSection = style({
  '@media': {
    [media.belowDesktop]: {
      selectors: { '&&': { paddingTop: vars.space[5], paddingBottom: vars.space[5] } },
    },
  },
});
globalStyle(`${ticketSection} > :first-child`, {
  '@media': { [media.belowDesktop]: { gap: `${vars.space[2]} !important` } },
});
globalStyle(`${ticketSection} > :first-child > p`, {
  '@media': { [media.belowDesktop]: { color: vars.color.text.secondary } },
});

/** 티켓 있음 ↔ 없음 34(`61:3394`). DS 컴포넌트에 붙는 클래스는 `'&&'`로 세기를 올린다 */
export const radios = style({ selectors: { '&&': { display: 'flex', gap: 34 } } });
/** 모바일 라디오 글자 16/500(`61:3378` #831) — PC 14 */
globalStyle(`${radios} > label`, {
  '@media': {
    [media.belowDesktop]: textOf('labelLgMedium'),
  },
});

/** 아래 고정 바(`55:3171` — 위아래 36 · 좌우 24, Large 342×56). 모바일은 셸 본문 좌우 24를 되돌려 화면 폭 가득 */
export const bottom = style({
  position: 'sticky',
  bottom: 0,
  marginTop: 'auto',
  marginLeft: -24,
  marginRight: -24,
  '@media': { [media.desktop]: { marginLeft: 0, marginRight: 0 } },
});

const LABEL = typographySpecs.headingMd2Medium;
/** 버튼 글자 18/500(`55:3172` — Button Large, #813). PC도 Large */
globalStyle(`${bottom} button[type='submit']`, {
  fontSize: LABEL.size,
  fontWeight: LABEL.weight,
  lineHeight: LABEL.lineHeight,
  letterSpacing: LABEL.letterSpacing,
});
