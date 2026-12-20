import { style } from '@vanilla-extract/css';

import { media } from '@/ui/theme/breakpoints';
import { sprinkles } from '@/ui/theme/sprinkles.css';
import { vars } from '@/ui/theme/tokens.css';
import { typographySpecs } from '@/ui/theme/typography.css';

/**
 * 마이페이지 · 주문내역 · 주문상세 · 관심 호스트 · 아카이빙 공용 배치(P9-V — 와이어 근거, DS 토큰만).
 * 모바일 와이어는 390 한 열(`128:2772` 등), PC 와이어(`668:5085`·`668:5805`·`667:4078`·`671:6692`)는 가운데 열 + 위 제목.
 * PC 폭은 와이어 주문내역(1440 프레임 안 좌우 약 115)에서 잰 값 대신 체크아웃과 같은 가운데 열로 둔다(🤖 — 와이어 수준).
 */
export const page = style({
  flex: '1 0 auto',
  display: 'flex',
  flexDirection: 'column',
  width: '100%',
  paddingBottom: vars.space[7],
  '@media': {
    [media.desktop]: {
      maxWidth: 960,
      margin: '0 auto',
      paddingTop: vars.space[7],
    },
  },
});

/**
 * PC 카드 2열 화면(주문내역 · 관심 호스트 · 주문상세 — GUI `[WEB] 주문내역` `2390:5365` · `[WEB] 관심호스트` `2405:2157` ·
 * `[WEB] 주문내역 - 상세내역` `2390:33002`, 1024판 `2404:*` — Design Sync #552~#555 · #557, 2026-12-20 Ready).
 * "본문(좌우 여백 최소 80)" 위 40 · 좌우 40(1024~) → 80(1440~) · 최대 1280(공용 `Container`와 같은 그리드), 제목 · 정렬 · 목록 사이 24
 */
export const widePage = style([
  page,
  {
    '@media': {
      [media.desktop]: {
        maxWidth: 1280 + 80 * 2,
        // 그리드 값 그대로(공용 `Container` — 간격 토큰 `space[7]`은 PC에서 48로 바뀐다)
        paddingTop: 40,
        paddingInline: 40,
        gap: vars.space[5],
      },
      [media.desktopL]: { paddingInline: 80 },
    },
  },
]);

/** PC 제목 `Heading/lg-emphasized` 24(GUI `2390:33001` 등 — 모바일은 하위 헤더가 제목이라 숨김), 아래 간격은 `widePage` gap 24 */
export const wideTitle = style({
  '@media': {
    [media.desktop]: {
      // 같은 파일의 `title` PC 아래 여백(24)을 이기도록 `h1&`
      selectors: {
        'h1&': {
          fontSize: typographySpecs.headingLgEmphasized.size,
          fontWeight: typographySpecs.headingLgEmphasized.weight,
          lineHeight: typographySpecs.headingLgEmphasized.lineHeight,
          paddingBottom: 0,
        },
      },
    },
  },
});

/** PC 카드 목록 — 2열 · 사이 24(GUI "목록 (2열 · 6열씩)") */
export const cardGrid = style({
  '@media': {
    [media.desktop]: {
      display: 'grid',
      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
      gap: vars.space[5],
    },
  },
});

/** PC 카드 한 장 — 테두리 `surface/default-border` · 모서리 16(GUI `2405:2439`). 모바일은 그대로(선 없음) */
export const cardBox = style({
  '@media': {
    [media.desktop]: {
      border: `1px solid ${vars.color.surface.defaultBorder}`,
      borderRadius: vars.radius[5],
      overflow: 'hidden',
    },
  },
});

/** PC 카드 한 장(GUI "… 카드" `2390:5492` · `2394:2187`). 모바일은 아래 선 */
export const cardRow = style({
  borderBottom: `1px solid ${vars.color.surface.defaultBorder}`,
  '@media': {
    [media.desktop]: {
      border: `1px solid ${vars.color.surface.defaultBorder}`,
      borderRadius: vars.radius[5],
      overflow: 'hidden',
    },
  },
});

/**
 * 주문상세 — 모바일 한 열, PC는 두 열 틀(`widePage`와 같은 여백 · 최대 1280 — `[WEB] 주문내역 - 상세내역` `2390:33004`).
 * PC 프레임에는 화면 제목이 없다 — h1은 `srOnly`로 화면 읽기에만
 */
export const detailPage = style([
  page,
  {
    '@media': {
      [media.desktop]: { maxWidth: 1280 + 80 * 2, paddingTop: 40, paddingInline: 40 },
      [media.desktopL]: { paddingInline: 80 },
    },
  },
]);

/** 화면 읽기 전용 제목(모든 폭에서 숨김) */
export const srOnly = style({
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
});

/** 좁은 한 열(마이페이지) — PC에서도 640 */
export const narrowPage = style([page, { '@media': { [media.desktop]: { maxWidth: 640 } } }]);

/** 화면 제목(h1). 모바일은 하위 헤더가 제목을 보이므로 숨기고(읽기 전용), PC는 가운데 제목(와이어 PC `668:5085`) */
export const title = style({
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
      textAlign: 'center',
      paddingBottom: vars.space[5],
    },
  },
});

export const list = style([sprinkles({ listStyle: 'none' }), { margin: 0, padding: 0 }]);

/** 목록 행 사이 선(와이어 주문 카드 구분선) */
export const row = style({
  borderBottom: `1px solid ${vars.color.surface.defaultBorder}`,
});

/** 안내 상자(거절 사유 · 환불 계좌 유도 · 취소 안내) */
export const notice = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[2],
  margin: `${vars.space[4]} ${vars.space[5]}`,
  padding: `${vars.space[3]} ${vars.space[4]}`,
  borderRadius: vars.radius[2],
  background: vars.color.surface.container,
});

/** 시트 · 모달 안 안내 상자(좌우 여백은 시트가 준다) */
export const warningNotice = style([notice, { background: vars.color.status.warningSubtle }]);

export const noticeList = style({
  margin: 0,
  paddingLeft: vars.space[4],
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[1],
});

export const posterImage = style({
  position: 'absolute',
  inset: 0,
  width: '100%',
  height: '100%',
  objectFit: 'cover',
});

export const grow = style({ flex: 1, minWidth: 0 });

export const stateBox = style({ padding: `${vars.space[7]} ${vars.space[5]}` });

export const plainLink = style({ color: 'inherit', textDecoration: 'none' });

export const preLine = style({ whiteSpace: 'pre-line' });
