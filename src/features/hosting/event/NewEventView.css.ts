import { globalStyle, style } from '@vanilla-extract/css';

import { media } from '@/ui/theme/breakpoints';
import { vars } from '@/ui/theme/tokens.css';
import { typographySpecs } from '@/ui/theme/typography.css';

/**
 * 간편 공연 만들기(GUI `41:1996` · `55:3164` · `82:2978`, 새 호스트는 `shared/ui/CreateHostForm.css.ts`). 모바일 한 장씩이다 —
 * PC는 Ready가 없어 공연 밖 화면(셸 `Container`) 안에서 폼이 600에서 멈춘다(호스트 만들기와 같은 값 🤖).
 */
export const page = style({
  display: 'flex',
  flexDirection: 'column',
  width: '100%',
  maxWidth: 600,
  flex: '1 0 auto',
});

/** ← 줄 — 모바일은 셸 본문 좌우 24를 되돌려 화면 폭(DS Top app bar 그대로). PC는 셸 상단 바 아래 20(호스트 만들기와 같다) */
export const headerRow = style({
  marginLeft: -24,
  marginRight: -24,
  '@media': { [media.desktop]: { marginLeft: -8, marginRight: 0, marginTop: 20 } },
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

/** Step1 — 막대 ↔ 제목 ↔ 목록 36(`41:2143` 간격 36) */
export const step = style({
  display: 'flex',
  flexDirection: 'column',
  gap: 36,
  paddingTop: 36,
  paddingBottom: vars.space[6],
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
  selectors: {
    '&:focus-visible': { outline: `2px solid ${vars.color.text.primaryLabel}`, outlineOffset: 2 },
    '&[aria-disabled="true"]': { cursor: 'not-allowed', opacity: 0.5 },
  },
});

/** 이름 + "등록된 공연 N" — 줄 남은 폭, 칩은 오른쪽 끝 */
export const hostText = style({
  display: 'flex',
  flexDirection: 'column',
  flex: '1 1 auto',
  minWidth: 0,
});

/** "새 호스트 추가" 원 60 — 점선 neutral 200 + ＋ 24(`I2252:35650;1055:803`) */
export const addCircle = style({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  width: 60,
  height: 60,
  borderRadius: vars.radius.full,
  border: `1.5px dashed ${vars.color.text.disabledLabel}`,
  color: vars.color.text.disabledLabel,
});

/** Step1 안 새 호스트 만들기 — 막대 ↔ 제목 36(폼 머리 위 12를 빼고 24) */
export const createHost = style({
  display: 'flex',
  flexDirection: 'column',
  flex: '1 0 auto',
  paddingTop: vars.space[5],
});

/** Step2 — 아래 고정 바가 화면 아래에 붙도록 남은 높이를 채운다 */
export const eventStep = style({ display: 'flex', flexDirection: 'column', flex: '1 0 auto' });

/** 제목 + 안내 — 위 36 · 아래 24 · 사이 4(`55:3174`) */
export const intro = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[1],
  paddingTop: 36,
  paddingBottom: vars.space[5],
});

/** 묶음 셋이 사이 없이 이어진다(각 묶음 위아래 16 — `55:3178` · `55:3183` · `55:3186`) */
export const form = style({
  display: 'flex',
  flexDirection: 'column',
  width: '100%',
  paddingBottom: vars.space[4],
});

/** 공연 이름 묶음 — 위아래 16. 라벨 ↔ 칸은 DS Input 머리 */
export const field = style({ padding: `${vars.space[4]} 0` });

/** 시작 ~ 종료 — 사이 10(`60:3340`) */
export const times = style({ display: 'flex', alignItems: 'center', gap: 10 });
export const time = style({ flex: '1 1 0', minWidth: 0 });

/** 티켓 있음 ↔ 없음 34(`61:3394`). DS 컴포넌트에 붙는 클래스는 `'&&'`로 세기를 올린다 */
export const radios = style({ selectors: { '&&': { display: 'flex', gap: 34 } } });

/** 아래 고정 바(`55:3171` — 위아래 36 · 좌우 24, Large 342×56). 모바일은 셸 본문 좌우 24를 되돌려 화면 폭 가득 */
export const bottom = style({
  position: 'sticky',
  bottom: 0,
  marginTop: 'auto',
  marginLeft: -24,
  marginRight: -24,
  '@media': { [media.desktop]: { marginLeft: 0, marginRight: 0 } },
});

const LABEL = typographySpecs.labelLgEmphasized;
/** 버튼 글자 16/700(`I55:3172;206:4962`) — 바 기본(Button md 14)보다 크다 */
globalStyle(`${bottom} button[type='submit']`, {
  fontSize: LABEL.size,
  fontWeight: LABEL.weight,
  lineHeight: LABEL.lineHeight,
  letterSpacing: LABEL.letterSpacing,
});
