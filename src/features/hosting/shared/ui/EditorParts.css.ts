import { style } from '@vanilla-extract/css';

import { media } from '@/ui/theme/breakpoints';
import { insideBorder } from '@/ui/theme/inset';
import { textOf } from '@/ui/theme/text-style';
import { vars } from '@/ui/theme/tokens.css';

/**
 * 칸 묶음 — 위아래 16, 제목 ↔ 칸 10(입력 칸 — GUI 기본 정보 `748:34476` · `748:35283`, 새 티켓 `767:46584`) ·
 * `loose`면 16(라디오 줄 · 포스터 — `748:34539` · `748:34424` · `767:46572`). 10은 토큰에 없는 값 그대로(분류표 H2, M-4 2026-11-08)
 */
export const section = style({
  display: 'flex',
  flexDirection: 'column',
  gap: 10,
  padding: `${vars.space[4]} 0`,
  selectors: { '&[data-loose]': { gap: vars.space[4] } },
});

/** `line` — 제목을 밑줄 칸 라벨처럼(모바일 14 · `*` 16 `61:3484`, PC 16 · `*` 18 `2331:55316`) */
export const sectionTitle = style({
  selectors: {
    [`${section}[data-line] &`]: {
      ...textOf('labelMd'),
      '@media': { [media.desktop]: textOf('labelLgMedium') },
    },
  },
});
/** `responsive` — 모바일 제목만 `Label/lg-emphasized` 16/700(`*`는 18 그대로), PC는 18(기본 정보 `748:33466` · `748:34427`) */
export const sectionTitleResponsive = style({
  '@media': { [media.belowDesktop]: { selectors: { '&&': textOf('labelLgEmphasized') } } },
});
export const sectionRequired = style({
  selectors: {
    [`${section}[data-line] &`]: {
      '@media': { [media.belowDesktop]: textOf('headingSmEmphasized') },
    },
  },
});

export const preLine = style({ whiteSpace: 'pre-line' });

/** 잠긴 칸의 제목 · 안내(GUI 티켓 수정 판매 발생 `2448:9708` — 글자 opacity 0.4) */
export const dimmedHead = style({ opacity: 0.4 });

export const fieldError = style({ margin: 0 });

/**
 * 하단 고정 바 — 화면(가운데 영역) 아래에 붙는다. 모바일 위아래 36 · 좌우 24(GUI 기본 정보 `748:33447` · `748:33553`, 상세 정보
 * `767:39603` — 36은 토큰에 없는 값 그대로, 분류표 H25 M-5 2026-11-08), PC 24 · 위 테두리(`748:34686` · `767:40055`)
 */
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
      padding: vars.space[5],
      borderTop: `1px solid ${vars.color.surface.defaultBorder}`,
    },
  },
});

/**
 * 모바일 바 바탕을 위에서 아래로 흰색으로 — 내용이 바 밑으로 흐려지며 들어간다(기본 정보 `2959:55538` 투명 → 34에서 흰색, #894).
 * FIGMA-CUSTOM: 아래 바 바탕(gui 2959:55538)을 화면에 직접 그림 → 커스텀 EditorParts.css.ts. DS 후보(design-system §3)
 * 바 전체가 눌림을 받는다 — [저장하기]를 살짝 빗나가게 눌렀을 때 밑에 깔린 칸이 바뀌지 않게
 */
export const bottomBarFade = style({
  '@media': {
    [media.belowDesktop]: {
      background: `linear-gradient(to bottom, transparent, ${vars.color.background.normal} 34px)`,
    },
  },
});

/** 두 버튼 사이 10(`767:39585` · `767:39645` · `748:34006`) — 토큰에 없는 값 그대로 */
export const bottomInner = style({
  display: 'flex',
  gap: 10,
  '@media': { [media.desktop]: { justifyContent: 'flex-end' } },
});

/** 모바일 글자는 Large 18/500(`767:39585` · `748:33451`), PC는 medium 16/500(#813) */
const barLabel = style({
  selectors: { '&&': textOf('headingMd2Medium') },
  '@media': { [media.desktop]: { selectors: { '&&': textOf('labelLgMedium') } } },
});

/** 모바일 Large 56 · PC medium 48 — 같은 DOM, 높이·모서리·글자만 CSS로(DS Button lg ↔ md) */
export const previewButton = style([
  barLabel,
  {
    flexShrink: 0,
    height: 56,
    borderRadius: vars.radius[4],
    '@media': { [media.desktop]: { height: 48, borderRadius: vars.radius[3] } },
    // FIGMA-CUSTOM: DS Button md를 덮는다 — 모바일은 Large 안쪽 20 · 아이콘 ↔ 글자 6 → 폭 129(`748:33448` · `767:39604`). Button 레시피 md(16 · 5)를 이기게 `&&`
    selectors: { '&&': { padding: `0 ${insideBorder('20px')}`, gap: 6 } },
  },
  {
    '@media': {
      [media.desktop]: {
        selectors: { '&&': { padding: `0 ${insideBorder(vars.space[4])}`, gap: 5 } },
      },
    },
  },
]);

export const saveButton = style([
  barLabel,
  {
    flex: '1 1 auto',
    height: 56,
    borderRadius: vars.radius[4],
    '@media': {
      [media.desktop]: { flex: '0 0 auto', width: 221, height: 48, borderRadius: vars.radius[3] },
    },
    selectors: {
      // PC도 Large 342×56(호스트 홈 설정 `1584:19831`, Design Sync #311) — `large`
      '&[data-large]': {
        '@media': { [media.desktop]: { width: 342, height: 56, borderRadius: vars.radius[4] } },
      },
    },
  },
]);

/** 모바일에서만 · PC에서만 보이는 글자(같은 DOM — 저장 버튼 문구가 폭마다 다를 때) */
export const mobileOnly = style({ '@media': { [media.desktop]: { display: 'none' } } });
export const desktopOnly = style({
  display: 'none',
  '@media': { [media.desktop]: { display: 'inline' } },
});
