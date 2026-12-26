import { globalStyle, style } from '@vanilla-extract/css';

import { fabBottom, fabClearance } from '@/ui/components/Fab/Fab.css';
import { media } from '@/ui/theme/breakpoints';
import { insideBorder } from '@/ui/theme/inset';
import { vars } from '@/ui/theme/tokens.css';

import { textOf } from './ui/text-style';

/**
 * 티켓 관리 목록 — 모바일(GUI `767:50048`): 좌우 24 · 위아래 12, 안내 + "티켓 옵션이란?" 아래 16, 카드 사이 12.
 * PC(`767:46943`): 위 28(토큰에 없는 값 그대로) · 좌우 24, 제목 `Heading/lg-emphasized` + 안내(간격 4, 두 줄은 한 글자 상자라 줄 사이 0) +
 * "티켓 옵션이란?"(간격 12 — RF2-B1 2026-12-13) + 아래 24,
 * 카드 두 열(554 | 16 | 554 — 1440 기준, 좁으면 같은 비율로 준다). 두 열은 따로 쌓인다(아래 `columnsOn`)
 */
export const page = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
  flex: '1 0 auto',
  padding: `${vars.space[3]} ${vars.space[5]} ${fabClearance.lg}`,
  '@media': {
    [media.desktop]: { gap: vars.space[5], padding: `28px ${vars.space[5]} 120px` },
  },
});

export const head = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
  '@media': { [media.desktop]: { gap: vars.space[3] } },
});

/** 안내 두 줄은 한 글자 상자라 사이 0(모바일 `767:50048` 80 = 20 × 4 · PC `821:23556` 44 = 22 × 2) — PC 제목 아래 4는 `desktopTitle`이 맡는다 */
export const intro = style({ display: 'flex', flexDirection: 'column' });

/** PC 안내 두 줄은 `Body/lg`(GUI `767:46943` · `821:26240`), 모바일은 `Body/md`(Figma 전수조사 2026-11-07) */
globalStyle(`${intro} > p`, { '@media': { [media.desktop]: textOf('bodyLg') } });

/**
 * PC만 — 모바일은 공연 헤더 제목("티켓 관리 ▾")이 대신한다. PC는 flex로 글자 상자 높이(31, `821:23533`)만 차지하게 한다 —
 * 블록이면 h1 기본 글자 크기의 줄 상자(38)가 잡혀 카드가 7 내려간다(RF2-B1 2026-12-13)
 */
export const desktopTitle = style({
  margin: 0,
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  '@media': {
    [media.desktop]: {
      position: 'static',
      width: 'auto',
      height: 'auto',
      overflow: 'visible',
      clip: 'auto',
      display: 'flex',
      marginBottom: vars.space[1],
    },
  },
});

export const cards = style({
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr)',
  gap: vars.space[3],
  alignItems: 'start',
  margin: 0,
  padding: 0,
  '@media': {
    [media.desktop]: { gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: vars.space[4] },
  },
});

/**
 * PC 두 열 따로 쌓기(`ui/useCardColumns` — GUI `767:46943`): 카드 높이를 잰 뒤(`data-columns="on"`) 1px 줄 + 카드마다
 * `--rows`줄, 홀수 카드는 왼쪽 · 짝수는 오른쪽 열에 고정한다. 열이 고정된 카드는 그 열에서 앞 카드 바로 아래에 놓인다(grid 자동 배치).
 * 세로 간격 16은 `--rows`에 들어 있어 줄 간격은 0
 */
const columnsOn = `${cards}[data-columns='on']`;
globalStyle(columnsOn, {
  // dense — 열이 고정된 카드도 배치 커서가 앞 카드 행 뒤로 밀리지 않고 그 열의 가장 위 빈자리로(sparse면 4번째 카드가 3번째 행 뒤에 놓인다)
  '@media': { [media.desktop]: { gridAutoRows: '1px', rowGap: 0, gridAutoFlow: 'row dense' } },
});
globalStyle(`${columnsOn} > li`, {
  '@media': { [media.desktop]: { gridRowEnd: 'span var(--rows, 1)' } },
});
globalStyle(`${columnsOn} > li:nth-child(odd)`, {
  '@media': { [media.desktop]: { gridColumnStart: 1 } },
});
globalStyle(`${columnsOn} > li:nth-child(even)`, {
  '@media': { [media.desktop]: { gridColumnStart: 2 } },
});

/** 빈 상태 — 위아래 40, 일러스트 170 + 문구(간격 4) + 버튼(위 10 + 10). PC는 안내 상자 → 그림 64(`821:26240`) = 화면 간격 24 + 40(PC의 `space[7]`은 48이라 값 그대로) */
export const empty = style({
  padding: `${vars.space[7]} 0`,
  '@media': { [media.desktop]: { selectors: { '&&': { paddingTop: 40 } } } },
});

/**
 * [+ 새 티켓 만들기] — DS Button Primary Large(170×48 · 좌우 20 · + 20, `793:20845`): +는 왼쪽 안쪽 20에 붙고 글자가 남은 칸 가운데
 * FIGMA-CUSTOM: DS Large의 56 · 가운데 묶음을 화면이 덮어씀(gui 793:20845 "Button") → 이 화면 css. DS 후보(2단계)
 */
export const emptyAction = style({
  selectors: { '&&': { height: 48, minWidth: 170, paddingInline: insideBorder('20px') } },
});
export const emptyActionIcon = style({ width: 20, height: 20, flexShrink: 0 });
export const emptyActionText = style({ flex: '1 1 auto', textAlign: 'center' });

/** FAB — 모바일 오른쪽 21(`793:2469`), PC 오른쪽 24 · 아래 43(`821:23597`). 21 · 43은 토큰에 없는 Figma 값 그대로 */
export const fab = style({
  position: 'fixed',
  right: 21,
  bottom: fabBottom,
  zIndex: 10,
  '@media': { [media.desktop]: { right: vars.space[5], bottom: 43 } },
});

/** 일러스트 — 모바일 170(`793:20842`) · PC 300(`821:26485`) */
export const emptyIllustration = style({
  width: 170,
  height: 'auto',
  '@media': { [media.desktop]: { width: 300 } },
});
