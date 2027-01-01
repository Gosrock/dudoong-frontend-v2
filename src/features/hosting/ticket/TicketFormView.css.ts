import { globalStyle, style } from '@vanilla-extract/css';

import { fixedBar } from '@/features/shared/shell/shell.css';
import { media } from '@/ui/theme/breakpoints';
import { vars } from '@/ui/theme/tokens.css';

import { textOf } from './ui/text-style';

/**
 * 새 티켓 만들기 · 티켓 수정 — 모바일(GUI `767:46560`·`767:46664`·`821:23712`): 좌우 24 · 위 12, 칸 묶음 위아래 16 · 묶음 사이 16
 * (`767:46571` 간격 16 — 왼쪽 칸 · 토글 · 환불 동의 모두, RF2-B1 2026-12-13).
 * PC(`821:25116`·`821:25649`): 위 28(토큰에 없는 값 그대로) · 좌우 24, "< 티켓 관리" + 제목 `Heading/lg-emphasized`, 1280~ 두 열 — 왼쪽 칸(사이 0) | 48 |
 * 오른쪽 회색 판 557(토글 넷 + 판매 기간, 패딩 12 20 · 토글 사이 8 · 모서리 20 · 채움 `surface/container`, 토글 사이 선).
 * 1024~1279는 한 열(최대 600 — 기본 정보와 같음, 묶음 사이는 모바일과 같은 16)
 */
export const page = style({ display: 'flex', flexDirection: 'column', flex: '1 0 auto' });

export const mobileOnly = style({ '@media': { [media.desktop]: { display: 'none' } } });

/** ← 제목 헤더 — 공연 헤더 대신이라 그것처럼 위에 고정(fix-qa-1101) */
export const mobileHeaderBar = style([fixedBar, mobileOnly]);

/**
 * 모바일 아래 여백 — 마지막 내용(환불 동의) ↔ 버튼 48 = 12 + 바 위 여백 36(`767:46560` · `1413:10171`). 토글을 켠 화면 54(`767:46664`) ·
 * 판매된 티켓 38(`2448:9708`)로 시안끼리 달라 기본 화면에 맞춘다 🤖. 무료는 마지막 토글 아래 16이 더해져 64(`821:23712` 65)
 */
export const body = style({
  flex: '1 0 auto',
  padding: `${vars.space[3]} ${vars.space[5]}`,
  // 읽기 전용은 하단 바가 없어 화면 끝까지 48을 비운다
  selectors: { '&:last-child': { paddingBottom: 48 } },
  '@media': {
    [media.desktop]: {
      padding: `28px ${vars.space[5]} ${vars.space[7]}`,
      selectors: { '&:last-child': { paddingBottom: vars.space[7] } },
    },
  },
});

/**
 * PC 머리 — "< 티켓 관리". 바로 아래 제목(`title`)과 간격 0, 제목 아래 24(GUI `821:25145` 세로 간격 0 · 아래 24 —
 * Figma 전수조사 2026-11-07에 여기 아래 24를 뺐다). 모바일은 헤더가 제목을 맡는다
 */
export const desktopHead = style({
  display: 'none',
  '@media': { [media.desktop]: { display: 'flex' } },
});

export const crumb = style({
  display: 'inline-flex',
  alignItems: 'center',
  gap: vars.space[1],
  alignSelf: 'flex-start',
  color: vars.color.text.secondaryLabel,
  textDecoration: 'none',
  selectors: { '&:hover': { color: vars.color.text.primaryLabel } },
});

/** 제목 h1 — PC는 머리 안에 보이고, 모바일은 헤더(`p`)가 글자를 맡아 화면 읽기 도구에만 남긴다(P14 접근성) */
export const title = style({
  margin: 0,
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
  '@media': {
    [media.desktop]: {
      position: 'static',
      width: 'auto',
      height: 'auto',
      overflow: 'visible',
      clip: 'auto',
      whiteSpace: 'normal',
      display: 'flex',
      flexDirection: 'column',
      gap: vars.space[1],
      paddingBottom: vars.space[5],
    },
  },
});

/** 안내 줄 — 모바일은 첫 칸 묶음(위 16)까지 32(`2448:9708`), PC는 바로 아래 판과 0(`2448:10424`). 안내가 없으면 자리도 없다 */
export const notices = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[2],
  paddingBottom: vars.space[4],
  '@media': { [media.desktop]: { paddingBottom: 0 } },
  selectors: { '&:empty': { paddingBottom: 0 } },
});

export const columns = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
  '@media': {
    [media.desktop]: { maxWidth: 600 },
    [media.desktopS]: {
      maxWidth: 'none',
      display: 'grid',
      gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 557px)',
      // 2행은 환불 의무 동의(왼쪽 열 계좌 아래 — GUI `821:25116`). 남는 높이는 2행이 받아 1행(왼쪽 칸)이 늘지 않는다
      gridTemplateRows: 'auto 1fr',
      rowGap: 0,
      columnGap: vars.space[7],
      alignItems: 'start',
    },
  },
});

export const left = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
  minWidth: 0,
  '@media': { [media.desktopS]: { gap: 0 } },
});

/**
 * 오른쪽 판 — 모바일은 배경 없이 칸 묶음(사이 16), 1280~ 회색 판(`821:25148` 패딩 12 20 · 토글 사이 8 · 모서리 20).
 * 좌우 20은 간격 토큰에 없는 값 그대로(Figma 값)
 */
export const right = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
  minWidth: 0,
  '@media': {
    [media.desktopS]: {
      gridColumn: '2',
      gridRow: '1 / span 2',
      alignSelf: 'start',
      gap: vars.space[2],
      padding: `${vars.space[3]} 20px`,
      borderRadius: vars.radius[6],
      background: vars.color.surface.container,
    },
  },
});

/** 토글 칸 아래 16 — 켜서 나온 칸(매수 · 판매 기간) 아래에는 없다(`767:46664`) */
globalStyle(`${right} > * > :only-child`, { paddingBottom: vars.space[4] });

/** PC 판 안 토글 사이 선(`821:25747` 테두리 `surface/default-border`). 켜서 나온 칸(매수) 아래도 선까지 16(`821:25649`) */
globalStyle(`${right} > *:not(:last-child)`, {
  '@media': {
    [media.desktopS]: { borderBottom: `1px solid ${vars.color.surface.defaultBorder}` },
  },
});
globalStyle(`${right} > *:not(:last-child) > :last-child`, {
  '@media': { [media.desktopS]: { paddingBottom: vars.space[4] } },
});

/** 하단 바 — 모바일 위아래 36(`767:46664` — 토큰에 없는 값 그대로) · 좌우 24 Large 꽉, PC 위 선 + 오른쪽 Primary medium 342×48 · 글자 16/500(`821:25779`, #813) */
export const bottomBar = style({
  position: 'sticky',
  bottom: 0,
  zIndex: 1,
  marginTop: 'auto',
  background: vars.color.background.normal,
  padding: `36px ${vars.space[5]}`,
  paddingBottom: 'calc(36px + env(safe-area-inset-bottom))',
  '@media': {
    [media.desktop]: {
      display: 'flex',
      justifyContent: 'flex-end',
      padding: vars.space[5],
      borderTop: `1px solid ${vars.color.surface.defaultBorder}`,
    },
  },
});

export const saveButton = style({
  '@media': {
    [media.desktop]: {
      selectors: {
        '&&': {
          width: 342,
          height: 48,
          borderRadius: vars.radius[3],
          ...textOf('labelLgMedium'),
        },
      },
    },
  },
});
