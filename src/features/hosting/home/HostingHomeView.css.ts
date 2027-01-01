import { globalStyle, style } from '@vanilla-extract/css';

import { fabBottom, fabClearance } from '@/ui/components/Fab/Fab.css';
import { media } from '@/ui/theme/breakpoints';
import { insideBorder } from '@/ui/theme/inset';
import { desktopText, textOf } from '@/ui/theme/text-style';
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
      // 셸 상단 바 → 제목 글자 108(GUI `2332:2729` 위 96 + 제목 줄 위 12 — 토큰 스케일에 없는 Figma 값)
      paddingTop: 108,
      // 제목 줄 아래 12(`2332:2730`) — 여기에 묶음 간격 24가 더해져 탭 줄까지 36
      paddingBottom: vars.space[3],
    },
  },
});

/** PC는 가운데 960(GUI `2332:2729` 좌우 240 · 1440), 제목 → 탭 줄 24(`2332:2729` 간격 24) */
export const page = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
  // 모바일은 [+ 새 …]가 떠 있다 — 마지막 카드를 가리지 않게(#92-8). PC는 탭 줄 안이라 기존 80
  paddingBottom: fabClearance.md,
  '@media': {
    [media.desktop]: {
      gap: vars.space[5],
      width: '100%',
      maxWidth: 960,
      marginLeft: 'auto',
      marginRight: 'auto',
      paddingBottom: vars.space[10],
    },
  },
});

/**
 * 탭 + 🔍(DS `tab` 342) — 선 색은 GUI 프레임마다 #EEEEED · #DDDCDA가 섞여 있어(`2257:51621` · `298:2540`) `surface/default-border`로.
 * PC [+ 새 … 만들기]는 선 밖 오른쪽이다. 높이 44(PC 48 — `2332:3985`) 안쪽 아래에 선(탭의 선택 밑줄이 그 위에 겹친다). PC는 오른쪽 24를 비우고(만들기 버튼과의 사이, 빈 화면도 936 —
 * `2332:3216`) 아래 8(`2332:2733` 틀 56)
 */
export const tabLine = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[2],
  flex: 1,
  minWidth: 0,
  height: 44,
  boxShadow: `inset 0 -1px 0 ${vars.color.surface.defaultBorder}`,
  '@media': {
    [media.desktop]: { height: 48, marginRight: vars.space[5], marginBottom: vars.space[2] },
  },
});

export const tabList = style({ flex: 1, minWidth: 0 });

/** FIGMA-CUSTOM: PC 탭 높이 48(gui `2332:3985`) — 공용 `responsive`는 44 */
export const tab = style({
  '@media': { [media.desktop]: { selectors: { '&&': { height: 48 } } } },
});

/**
 * 🔍 · ✕ — 44 칸 · 그림 24. 칸이 줄 끝을 10 넘어 그림의 오른쪽 끝이 줄 끝에 맞는다(`39:1503` 칸 332~376 · 본문 끝 366 · PC `2332:2881`)
 */
export const iconButton = style({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  // PC 탭 줄은 48 — 🔍는 위에 붙는다(`2332:2881`)
  alignSelf: 'flex-start',
  width: 44,
  height: 44,
  marginRight: -10,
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

/**
 * 검색 바(GUI `2318:2564` — 칸 300 + 8 + ✕ 44, 모바일 오른쪽 14로 ✕ 그림이 24 끝에 맞음 · PC `2332:3044` 칸 306 + ✕ 44 사이 없이).
 * 모바일은 칸이 남은 폭을 채우고, PC는 306 고정
 */
export const searchRow = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[2],
  // 모바일 셸 헤더 → 칸 8(`2318:2564` 위 8). PC는 위아래 8(`2332:3043`)
  paddingTop: vars.space[2],
  '@media': { [media.desktop]: { gap: 0, paddingBottom: vars.space[2] } },
});

export const searchField = style({
  flex: 1,
  minWidth: 0,
  '@media': { [media.desktop]: { flex: '0 0 306px' } },
});
/** 검색 닫기 ✕ — 모바일 검은 ✕(`2318:2568`), PC 회색 동그라미 ✕(`2332:3047`, #841). 둘 다 그리고 CSS로 하나만 보인다 */
export const closeMobile = style({ '@media': { [media.desktop]: { display: 'none' } } });
export const closeDesktop = style({
  color: vars.color.text.tertiary,
  '@media': { [media.belowDesktop]: { display: 'none' } },
});
// DS `input Field`에는 지우기 ×가 없다 — 브라우저 기본 검색 × 를 감춘다(닫기는 오른쪽 ✕)
globalStyle(`${searchField} input::-webkit-search-cancel-button`, { appearance: 'none' });

/**
 * PC 탭 줄 [+ 새 … 만들기](GUI `2332:2735` — DS Button Primary md 아이콘 + 글자 160×48(공연 · 호스트 같은 폭, #841), 탭 선과 사이 24는 `tabLine`). 모바일은 오른쪽 아래 [+](`fab`)가 대신한다
 */
export const createAction = style({
  display: 'none',
  flexShrink: 0,
  textDecoration: 'none',
  '@media': { [media.desktop]: { display: 'inline-flex', width: 160 } },
});
/** 글자는 아이콘을 뺀 나머지 폭 가운데(`I2332:2735;36:70`) */
export const createActionLabel = style({ flex: 1, textAlign: 'center' });

/** PC 탭 줄 만들기 아이콘 18(`I2332:2735;36:69`) */
export const createActionIcon = style({ width: 18, height: 18 });

/** 빈 상태 문구 — 모바일 16, PC 18/500(`2332:3365`, #841) */
export const emptyText = style(desktopText('headingMd2Medium'));

/** 빈 상태 버튼 아이콘 — 모바일 18 · PC 20(`2332:3366`) */
export const emptyActionIcon = style({
  selectors: { '&&': { width: 18, height: 18 } },
  '@media': { [media.desktop]: { selectors: { '&&': { width: 20, height: 20 } } } },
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

/**
 * 빈 상태 버튼 — 모바일은 DS Button Primary medium 그대로(`2257:51569`, Design Sync #817), PC는 Large를 높이 48로(`2332:3366` 184×48).
 * FIGMA-CUSTOM: PC 높이 48(DS Large 56) → 이 화면 css. 레시피 md를 이기게 `&&`
 */
export const emptyAction = style({
  textDecoration: 'none',
  '@media': {
    [media.desktop]: {
      // 문구 → 버튼 PC 20(`2332:3366`) — 모바일 18(`actionGap="sm"`)보다 2 넓다
      marginTop: 2,
      selectors: {
        '&&': {
          height: 48,
          padding: `0 ${insideBorder('20px')}`,
          gap: 6,
          borderRadius: vars.radius[4],
          ...textOf('headingMd2Medium'),
        },
      },
    },
  },
});

/**
 * 빈 상태 그림 회색(GUI `2257:51566` — DS `img_검색 결과 없음`의 검정 #141413 선 · 채움을 `surface/default-border` #DDDCDA로 덮어씀).
 * 그림은 `<img>`라 색을 못 바꾼다 — 흰 바탕 위 투명도 0.145로 #141413 → #DDDCDA 근사
 */
export const emptyIllustration = style({ opacity: 0.145 });

/**
 * 탭 선 → 빈 상태 그림 128(GUI `37:758` 탭 묶음 아래 8 + 간격 80 + 빈 상태 틀 위 40). 패널 위 16 + 이것 72 + EmptyState 위 40.
 * PC는 목록 자리 위 → 그림 80(`2332:3209`) = 이것 32 + EmptyState 위 48
 */
export const centered = style({
  paddingTop: `calc(${vars.space[9]} + ${vars.space[2]})`,
  '@media': { [media.desktop]: { paddingTop: vars.space[6] } },
});

/** 탭 줄과 목록 사이 — 모바일 16 · PC 24(`2332:2726` 탭 줄 틀 290 → 카드 314) */
export const panel = style({
  paddingTop: vars.space[4],
  '@media': { [media.desktop]: { paddingTop: vars.space[5] } },
});
