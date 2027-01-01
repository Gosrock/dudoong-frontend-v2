import { style, styleVariants } from '@vanilla-extract/css';

import { palette } from '../../theme/palette';
import { vars } from '../../theme/tokens.css';

/**
 * Figma ConcertCard(디자인 시스템, GUI 공연홈 `759:22415`) — 포스터 163×231 모서리 8, 간격 10, 날짜·제목 묶음 간격 4.
 * 폭은 놓이는 칸이 정한다(목록 2·3·4열, 캐러셀 고정 폭). 포스터는 Figma 비율(163:231)을 지킨다.
 */
export const root = style({
  display: 'flex',
  flexDirection: 'column',
  gap: 10,
  minWidth: 0,
  color: vars.color.text.primary,
  textDecoration: 'none',
  outline: 'none',
  selectors: {
    '&:focus-visible': {
      outline: `2px solid ${vars.color.brand.primary}`,
      outlineOffset: 2,
      borderRadius: vars.radius[2],
    },
  },
});

export const poster = style({
  position: 'relative',
  display: 'block',
  width: '100%',
  // 포스터 163×230(DS `121:1008` 230.6 — 분류표 A27 값 그대로 230, M-2 2026-11-08)
  aspectRatio: '163 / 230',
  overflow: 'hidden',
  borderRadius: vars.radius[2],
  background: vars.color.surface.imageBg,
});

/** 포스터 + 얹는 표시(`badge`)의 기준 상자 */
export const posterWrap = style({ position: 'relative', display: 'block' });

const badgeBase = style({ position: 'absolute', top: vars.space[2], display: 'flex' });

/**
 * 포스터 위 표시 — 왼쪽 위(기본, 가장자리에서 8) · 오른쪽 위(`badgePlacement="end"`, GUI `1478:15867` 가장자리에서 15)
 */
export const badge = styleVariants({
  start: [badgeBase, { left: vars.space[2] }],
  // FIGMA-CUSTOM: 15는 토큰(12 · 16)에 없는 Figma 값 그대로(gui `1478:15867` — 포스터 24,119 · 칩 121,134)
  end: [badgeBase, { top: 15, right: 15 }],
});

export const posterImage = style({
  display: 'block',
  width: '100%',
  height: '100%',
  objectFit: 'cover',
});

/**
 * 지난 공연 포스터(GUI `939:34059` 채움 — 아래 이미지 80%, 그 위에 검정 40% 막). 막이 이미지 위에 있어야 어두워진다.
 * 의미 색 변수가 없어 원시 색(Common black) 그대로 — design-system §5 요청 거리
 */
export const posterEnded = style({
  '::after': {
    content: '',
    position: 'absolute',
    inset: 0,
    background: `color-mix(in srgb, ${palette.common.black} 40%, transparent)`,
  },
});

export const posterImageEnded = style({ opacity: 0.8 });

export const meta = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[1],
  minWidth: 0,
});

/**
 * 날짜 줄 — Label/md 14 × 1.2 = 16.8(DS `121:1013`, Design Sync #850). 날짜가 없어도 한 줄을 지키고, 시안(163)보다 좁은 칸(360 · 320의
 * 2열)에서는 두 줄로 접힌다
 */
export const dateRow = style({ position: 'relative', display: 'block', minHeight: 16.8 });

export const date = style({ display: 'block' });

/**
 * 이동 표시 — 자리를 차지하면 163 칸에서 날짜(156~160)가 두 줄이 된다. 날짜 끝에 겹쳐 띄우고, 도는 동안만 바탕색으로 글자를 가린다
 * (대기 중이 아니면 `LinkProgress`가 투명하다)
 */
export const progress = style({
  position: 'absolute',
  top: 0,
  right: 0,
  background: vars.color.background.normal,
});

/**
 * 제목은 Kartrider Kor ExtraBold 18(Title 스타일 미연결 — design-system §1·§5 `titleSm` 요청). 크기·줄높이는
 * headingMd2Emphasized(18/130%), 굵기는 Figma ExtraBold(800) — 적재한 Kartrider가 800 한 벌이다(`theme/fonts.ts`)
 */
export const title = style({
  fontFamily: vars.font.display,
  fontWeight: 800,
  wordBreak: 'keep-all',
});
