import { style } from '@vanilla-extract/css';

import { fabBottom, fabClearance } from '@/ui/components/Fab/Fab.css';
import { media } from '@/ui/theme/breakpoints';
import { vars } from '@/ui/theme/tokens.css';

/**
 * PC 제목 "{닉네임}님의 공연 준비 홈"(plan P10a) — 모바일은 로고 헤더가 대신해 눈에서는 감추고,
 * 화면 읽기 도구에는 h1로 남긴다(P14 접근성 — 흐름 밖이라 `page`의 gap도 먹지 않는다)
 */
export const desktopTitle = style({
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
      display: 'block',
      paddingTop: vars.space[8],
    },
  },
});

export const page = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
  // 모바일은 [+ 새 …]가 떠 있다 — 마지막 카드를 가리지 않게(#92-8). PC는 탭 줄 안이라 기존 80
  paddingBottom: fabClearance.md,
  '@media': { [media.desktop]: { paddingBottom: vars.space[10] } },
});

/**
 * 탭 줄 — DS `tab` 342 + 아래 1px 선(GUI `2257:51621` · `298:2540` — 프레임마다 선 색을 덮어써 #EEEEED · #DDDCDA가 섞여 있다,
 * `surface/default-border` #DDDCDA로). 🔍 · PC [+ 새 … 만들기]도 이 줄 안이다
 */
export const tabRow = style({ borderBottom: `1px solid ${vars.color.surface.defaultBorder}` });

export const tabList = style({ flex: 1, minWidth: 0 });

export const iconButton = style({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  width: 40,
  height: 40,
  padding: 0,
  border: 'none',
  borderRadius: vars.radius.full,
  background: 'transparent',
  color: vars.color.text.primaryLabel,
  cursor: 'pointer',
  selectors: {
    '&:hover': { background: vars.color.surface.container },
  },
});

export const searchRow = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[2],
});

export const searchField = style({ flex: 1, minWidth: 0 });

/** PC 탭 줄 [+ 새 … 만들기](와이어 — Ready PC 없음). 모바일은 오른쪽 아래 [+](`fab`)가 대신한다 */
export const createAction = style({
  display: 'none',
  textDecoration: 'none',
  '@media': { [media.desktop]: { display: 'inline-flex' } },
});

/** 모바일 [+] 자리 — 화면 오른쪽 아래 24(GUI `2257:51616` 오른쪽 21 · 아래 25 → 다른 호스팅 화면 [+]와 같은 24). PC는 숨김 */
export const fab = style({
  position: 'fixed',
  right: vars.space[5],
  bottom: fabBottom,
  zIndex: vars.zIndex.header,
  textDecoration: 'none',
  '@media': { [media.desktop]: { display: 'none' } },
});

/** 빈 상태 버튼 — DS Button Primary Large를 높이 48로(`2257:51569` 위아래 10). 그 밖(좌우 20 · 간격 6 · 모서리 12 · 16/700)은 Large 그대로 */
export const emptyAction = style({ height: 48, textDecoration: 'none' });

/**
 * 빈 상태 그림 회색(GUI `2257:51566` — DS `img_검색 결과 없음`의 검정 #141413 선 · 채움을 `surface/default-border` #DDDCDA로 덮어씀).
 * 그림은 `<img>`라 색을 못 바꾼다 — 흰 바탕 위 투명도 0.145로 #141413 → #DDDCDA 근사
 */
export const emptyIllustration = style({ opacity: 0.145 });

/** 빈 상태 버튼 아이콘 20(`I2257:51569;36:79`) */
export const emptyActionIcon = style({ width: 20, height: 20 });

/**
 * 탭 선 → 빈 상태 그림 128(GUI `37:758` 탭 묶음 아래 8 + 간격 80 + 빈 상태 틀 위 40). 패널 위 16 + 이것 72 + EmptyState 위 40
 */
export const centered = style({ paddingTop: `calc(${vars.space[9]} + ${vars.space[2]})` });

/** 탭 줄과 목록 사이 */
export const panel = style({ paddingTop: vars.space[4] });
