import { globalStyle, style } from '@vanilla-extract/css';

import { previewButton } from '@/features/hosting/shared/ui/EditorParts.css';
import { media } from '@/ui/theme/breakpoints';
import { vars } from '@/ui/theme/tokens.css';
import { typographySpecs } from '@/ui/theme/typography.css';

import { TAB_FADE_WIDTH } from './ui/tab-fade';

/**
 * 상세 정보 — 모바일(GUI `767:39585`, #190): 위 16 · 좌우 24 · 아래 18, 안내 2줄(`Body/md`) → 16 → 탭(44h) → 16 → 에디터 카드.
 * PC(`767:39645`): 위 28 · 좌우 24, 제목 `Heading/lg-emphasized` + 4 + 안내 한 줄(`Body/lg`) → 24 → 탭(45h · 메뉴가 열린 탭 48h, 아래 선 #F7F7F6) → 16 → 카드.
 */
export const page = style({ display: 'flex', flexDirection: 'column', flex: '1 0 auto' });

/** 모바일 아래 바 [미리보기]는 Large라 아이콘 20(`767:39604`) — 바 버튼은 PC 크기(medium 18)로 그려지고 모바일 치수만 CSS로 바꾼다 */
globalStyle(`${page} ${previewButton} > svg`, {
  width: 20,
  height: 20,
  '@media': { [media.desktop]: { width: 18, height: 18 } },
});

export const body = style({
  flex: '1 0 auto',
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
  // FIGMA-CUSTOM: 모바일 아래 18 — 카드 끝 ↔ 아래 버튼 54 = 18 + 바 위 여백 36(gui 767:39585 — 본문 28과 바가 10 겹쳐 있다)
  padding: `${vars.space[4]} ${vars.space[5]} 18px`,
  '@media': {
    [media.desktop]: { gap: vars.space[5], padding: `28px ${vars.space[5]}` },
  },
});

/** PC만 보인다. 모바일은 헤더 제목("상세 정보 ▾")이 대신하고 h1은 화면 읽기 도구에만 남긴다(P14 접근성 — 기본 정보와 같다) */
export const desktopTitle = style({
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
      // 글자 줄 상자만(h1 기본 줄 높이가 31을 키운다 — 기본 정보 `desktopTitle`과 같은 처리)
      display: 'flex',
    },
  },
});

/** 모바일 두 줄 `Body/md` · PC 한 줄 `Body/lg`(16) */
export const description = style({
  whiteSpace: 'pre-line',
  '@media': {
    [media.desktop]: {
      whiteSpace: 'normal',
      fontSize: typographySpecs.bodyLg.size,
      lineHeight: typographySpecs.bodyLg.lineHeight,
    },
  },
});

/**
 * 탭 줄 + 추가(+), 아래 선 #F7F7F6(GUI `탭 줄` 테두리 = `surface.container`). 탭이 많으면 탭만 가로 스크롤하고 (+)는 그대로 있다.
 * 모바일(`2652:16989`, #758) (+)는 줄 오른쪽 끝 · 탭 영역과 8. PC(`767:40044`) (+)는 마지막 탭 뒤 24.
 */
export const tabRow = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[2],
  borderBottom: `1px solid ${vars.color.surface.container}`,
  '@media': { [media.desktop]: { gap: vars.space[5] } },
});

export const tabList = style({ minWidth: 0, overflowX: 'auto', scrollbarWidth: 'none' });

/**
 * 스크롤 페이드(GUI `2653:1609` — 폭 68, 흰색 0 → 100%). 68 가운데 28은 (+)와 그 앞 간격 위라 탭 영역 끝에서는 40만 보인다.
 * 흰 판을 덮지 않고 탭을 가려(mask) 흐리게 해 흐린 탭도 눌린다. 언제 켤지는 `useTabScroll`.
 */
const FADE_OUTSIDE = 28;
const fadeStart = `transparent -${FADE_OUTSIDE}px, #000 ${TAB_FADE_WIDTH}px`;
const fadeEnd = `#000 calc(100% - ${TAB_FADE_WIDTH}px), transparent calc(100% + ${FADE_OUTSIDE}px)`;

export const editTabList = style([
  tabList,
  {
    flex: 1,
    selectors: {
      '&::-webkit-scrollbar': { display: 'none' },
      '&[data-fade-start]': { maskImage: `linear-gradient(to right, ${fadeStart})` },
      '&[data-fade-end]': { maskImage: `linear-gradient(to right, ${fadeEnd})` },
      '&[data-fade-start][data-fade-end]': {
        maskImage: `linear-gradient(to right, ${fadeStart}, ${fadeEnd})`,
      },
    },
    '@media': { [media.desktop]: { flex: '0 1 auto' } },
  },
]);

export const panel = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
  paddingTop: vars.space[4],
  // Radix가 고르지 않은 탭에 `hidden`을 단다 — display를 덮어쓰지 않게
  selectors: { '&[hidden]': { display: 'none' } },
});

/**
 * 탭 — PC 글자는 화면대로 `Heading/md2`(18 — DS `type=데스크탑` 20을 화면이 덮어씀, `767:40045`).
 * 메뉴가 열린 탭(`1316:497` · `1336:1013` "tab item (선택·이름 편집)"): 배경 `surface/container` · 좌우 10 · 위 모서리 8.
 * FIGMA-CUSTOM: tab item 열린 상태(gui 1316:497) — DS `tab item`에 없는 상태 → 이 파일. DS 후보(design-system §3)
 */
export const tab = style({
  '@media': {
    [media.desktop]: {
      // `&&` — Tabs 레시피의 데스크탑 글자 크기(같은 특이도)를 CSS 순서와 상관없이 이긴다
      selectors: {
        '&&': {
          fontSize: typographySpecs.headingMd2.size,
          lineHeight: typographySpecs.headingMd2.lineHeight,
          // FIGMA-CUSTOM: PC 탭 45(`767:39645`) · 메뉴가 열린 탭 48(`1316:383`) — DS `tab item`과 다른 높이
          height: 45,
        },
        '&&[data-menu-open="true"]': { height: 48 },
      },
    },
  },
  selectors: {
    '&[data-menu-open="true"]': {
      padding: '0 10px',
      background: vars.color.surface.container,
      borderRadius: `${vars.radius[2]} ${vars.radius[2]} 0 0`,
    },
  },
});

/** 고른 탭 + PC 탭 메뉴 자리. 메뉴는 탭 아래 왼쪽(`1318:385` — 탭 왼쪽 −15 · 아래 +6)에 붙는다 */
export const tabAnchor = style({ position: 'relative', display: 'inline-flex', flexShrink: 0 });

/** 드롭다운 트리거 자리(크기 0) — 여는 것은 탭 누르기가 맡는다 */
export const menuTrigger = style({
  position: 'absolute',
  left: 0,
  bottom: 0,
  width: 0,
  height: 0,
  pointerEvents: 'none',
});

export const preview = style({ minHeight: 240 });

// FIGMA-CUSTOM: 고정 탭 + 자물쇠(gui 2517:1039 "Frame 1707480464" · 2517:1387 "판매정보 탭") 커스텀 → 커스텀 EventDetailView.css.ts. DS 후보(design-system §3)
/** 고정 "판매정보" 탭 — 자물쇠(간격 4 + 16)가 들어갈 자리를 오른쪽 바깥에 둔다 */
export const fixedTab = style({
  position: 'relative',
  marginRight: `calc(${vars.space[1]} + 16px)`,
});

/**
 * 자물쇠(GUI `2517:1042` · `2517:1388`) 16. 탭 상자 밖에 놓아 밑줄(탭의 아래 테두리)은 글자 폭까지만이고, 버튼 안이라 눌러도 탭이 골라진다.
 * 색은 탭 글자를 따른다(고르지 않으면 회색 — `2518:1564`)
 */
export const lock = style({
  position: 'absolute',
  left: `calc(100% + ${vars.space[1]})`,
  top: 0,
  // 밑줄 2px까지 넣은 탭 높이의 가운데
  bottom: -2,
  width: 16,
  height: 16,
  marginBlock: 'auto',
});

/** 탭 줄 → 안내 → 상자 사이 16 */
export const fixedPanel = style({ gap: vars.space[4] });

// FIGMA-CUSTOM: 읽기 전용 회색 상자(gui 2517:1044 · 2517:1319 "에디터 카드") 커스텀 → 커스텀 EventDetailView.css.ts. DS 후보(design-system §3)
/** 고정 "판매정보" 탭 본문(읽기 전용) — GUI `2517:1044` · `2517:1319`: 회색 판 · 테두리 · 모서리 12 · 안쪽 24 · 최소 높이 402(테두리 포함) */
export const fixedPreview = style({
  boxSizing: 'border-box',
  minHeight: 402,
  padding: vars.space[5],
  border: `1px solid ${vars.color.surface.defaultBorder}`,
  borderRadius: vars.radius[4],
  background: vars.color.surface.container,
});
