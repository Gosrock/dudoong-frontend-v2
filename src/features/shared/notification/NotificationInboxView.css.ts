import { style } from '@vanilla-extract/css';

import { media } from '@/ui/theme/breakpoints';
import { vars } from '@/ui/theme/tokens.css';

/**
 * 알림함 화면 틀. 카드 · 구역은 `NotificationInbox.css.ts`.
 * PC는 옛 카드 2열 화면(#551 · #556, 2026-12-20) 틀 그대로: 본문 위 40 · 좌우 40(1024~) → 80(1440~) · 최대 1280, 제목 24 → 24 → 탭 줄 →
 * 24 → 카드. 그 프레임(`2394:1999` · `2404:2142`)은 2026-12-27에 벨 팝오버로 바뀌었다(#721)
 */
export const page = style({
  flex: '1 0 auto',
  display: 'flex',
  flexDirection: 'column',
  width: '100%',
  paddingBottom: vars.space[7],
  '@media': {
    [media.desktop]: {
      maxWidth: 1280 + 80 * 2,
      margin: '0 auto',
      // 그리드 값 그대로(공용 `Container` 40 → 80 — 간격 토큰 `space[7]`은 PC에서 48로 바뀐다)
      padding: 40,
    },
    [media.desktopL]: { paddingInline: 80 },
  },
});

/** 화면 제목(h1). 모바일은 하위 헤더(Top app bar)가 제목을 보이므로 숨기고, PC는 가운데 제목 */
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
      // 제목 → 탭 줄 24(gui `2394:2002` 사이 24)
      paddingBottom: vars.space[5],
    },
  },
});

/** 맨 위로 — PC에만(모바일 프레임에는 없다) */
export const scrollTop = style({
  display: 'none',
  '@media': { [media.desktop]: { display: 'inline-flex' } },
});
