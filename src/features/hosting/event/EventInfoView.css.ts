import { globalStyle, style } from '@vanilla-extract/css';

import { previewButton } from '@/features/hosting/shared/ui/EditorParts.css';
import { media } from '@/ui/theme/breakpoints';
import { vars } from '@/ui/theme/tokens.css';

/**
 * 기본 정보 — 모바일(GUI `748:33451`): 좌우 24, 칸 묶음 사이 12 · 묶음 안 위아래 16(#894).
 * PC(`748:34006`): 본문 위아래 28 · 좌우 24, 제목 `Heading/lg-emphasized` + 아래 24, 칸 묶음 사이 24(#895 — 묶음 위아래 16은 따로),
 * 1280~ 두 열 342 | 50 | 오른쪽(칸 최대 600). 28 · 50은 토큰에 없는 값 그대로(분류표 H2, M-4 2026-11-08)
 */
export const page = style({ display: 'flex', flexDirection: 'column', flex: '1 0 auto' });

/** 모바일 아래 바 [미리보기]는 Large라 아이콘 20(`748:33553`) — 바 버튼은 PC 크기(medium 18)로 그려지고 모바일 치수만 CSS로 바꾼다 */
globalStyle(`${page} ${previewButton} > svg`, {
  width: 20,
  height: 20,
  '@media': { [media.desktop]: { width: 18, height: 18 } },
});

export const body = style({
  flex: '1 0 auto',
  padding: `${vars.space[3]} ${vars.space[5]} ${vars.space[6]}`,
  '@media': { [media.desktop]: { padding: `28px ${vars.space[5]}` } },
});

/** PC만 — 모바일은 헤더 제목("기본 정보 ▾")이 대신한다 */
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
      // 글자 줄 상자만(h1 기본 줄 높이가 31을 62로 키웠다 — 예매자 관리 `desktopTitle`과 같은 처리, GUI `748:34683` 55)
      display: 'flex',
      margin: 0,
      paddingBottom: vars.space[5],
    },
  },
});

/** 읽기 전용 안내 — 칸 묶음까지 모바일 4(묶음 위 16과 합쳐 20) · PC 제목 아래와 같은 24 */
export const readOnly = style({
  marginBottom: vars.space[1],
  '@media': { [media.desktop]: { marginBottom: vars.space[5] } },
});

export const columns = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
  '@media': {
    [media.desktop]: { maxWidth: 600, gap: vars.space[5] },
    [media.desktopS]: {
      maxWidth: 'none',
      display: 'grid',
      gridTemplateColumns: '342px minmax(0, 1fr)',
      columnGap: 50,
      alignItems: 'start',
    },
  },
});

export const fields = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
  minWidth: 0,
  '@media': { [media.desktop]: { gap: vars.space[5] }, [media.desktopS]: { maxWidth: 600 } },
});
