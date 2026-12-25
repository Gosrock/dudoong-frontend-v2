import { globalStyle, style } from '@vanilla-extract/css';

import { media } from '../../theme/breakpoints';
import { cardHover } from '../../theme/card-hover.css';
import { desktopText } from '../../theme/text-style';
import { vars } from '../../theme/tokens.css';

/**
 * 디자인 시스템 `입장 현황`(`652:1902`) — GUI 인스턴스(`712:1646` · `669:2787`, Design Sync #321 · #327 — 2026-11-21) 값:
 * 배경 #F7F7F6 · 모서리 20 · 패딩 위 24 · 좌우 24 · 아래 8(#403 2026-11-29 — DS `type=데스크탑`과 모바일 `669:2787` 같은 값, 옛 16 · 24 · 4). 제목 `Heading/md2 - emphasized` → 숫자 `Heading/lg-emphasized` **왼쪽**(Ready 화면 그대로 — 2026-12-06 전수조사 #10 · #15, Q278 기본안.
 * #327 "숫자 오른쪽"으로 오른쪽에 두었으나 Ready 렌더는 글자 상자가 왼쪽에 붙어 왼쪽으로 보인다)
 * + 막대(높이 10, 바탕 Neutral 200 · 채움 `brand/primary`, 모서리 24) 위아래 8 · 간격 8 → "QR 체크인 열기" `Label/lg-emphasized`
 * `brand/primary` + `ic/forward` 16(위아래 16). 호버는 #000000 5% 겹침(`cardHover` — `1887:1876` · `1880:33697`).
 * 위 글자는 `type=default`(모바일). PC(1024~)는 `type=tablet`(2026-11-29 — GUI PC 인스턴스 `727:17817` 등, Design Sync #408)으로
 * 제목 `Heading/sm - emphasized` · 숫자 `Heading/md2 - emphasized` · "QR 체크인 열기" `Label/md-emphasized`.
 */
export const card = style([
  cardHover,
  {
    display: 'flex',
    flexDirection: 'column',
    minWidth: 0,
    padding: `${vars.space[5]} ${vars.space[5]} ${vars.space[2]}`,
    boxSizing: 'border-box',
    borderRadius: vars.radius[6],
    background: vars.color.surface.container,
  },
]);

export const figure = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: vars.space[2],
  padding: `${vars.space[2]} 0`,
});

export const track = style({
  position: 'relative',
  alignSelf: 'stretch',
  height: 10,
  overflow: 'hidden',
  borderRadius: vars.radius[7],
  background: vars.color.surface.defaultBorder,
});

/** 채움 — Figma는 끝이 각진 막대(바탕만 둥글다). 바탕이 잘라 준다 */
export const fill = style({
  position: 'absolute',
  insetBlock: 0,
  left: 0,
  background: vars.color.brand.primary,
});

export const action = style({
  display: 'inline-flex',
  alignItems: 'center',
  alignSelf: 'flex-start',
  padding: `${vars.space[4]} 0`,
  color: vars.color.brand.primary,
  textDecoration: 'none',
  borderRadius: vars.radius[2],
  selectors: {
    // hover는 Figma에 없다 — 밑줄
    '&:hover': { textDecoration: 'underline' },
    '&:focus-visible': { outline: `2px solid ${vars.color.brand.primary}`, outlineOffset: 2 },
  },
});

/** `ic/forward` 16 — 코드에는 24만 있어 줄여 그린다 */
export const actionIcon = style({ display: 'inline-flex', width: 16, height: 16 });
globalStyle(`${actionIcon} > svg`, { width: 16, height: 16 });

/** 제목 — 모바일 `Heading/md2 - emphasized`(18) / PC `Heading/sm - emphasized`(16, #408) */
export const title = style(desktopText('headingSmEmphasized'));

/** "입장/발급" — 모바일 `Heading/lg-emphasized`(24) / PC `Heading/md2 - emphasized`(18, #408) */
export const count = style(desktopText('headingMd2Emphasized'));

/** "QR 체크인 열기" — 모바일 `Label/lg-emphasized`(16) / PC `Label/md-emphasized`(14, #408) */
export const actionLabel = style(desktopText('labelMdEmphasized'));

/** 불러오는 중(GUI `2523:7387`) — 막대 색 #DDDCDA(통계 카드 스켈레톤과 같음) */
export const loading = style({ display: 'flex', flexDirection: 'column' });
globalStyle(`${loading} span[aria-hidden]`, { backgroundColor: vars.color.surface.defaultBorder });

/** 숫자 자리 — 숫자 줄 높이(모바일 31 · PC 23)에 맞춰 불러온 뒤 카드 높이가 튀지 않게 */
export const countSkeleton = style({
  display: 'flex',
  alignItems: 'center',
  height: 31,
  '@media': { [media.desktop]: { height: 23 } },
});

/** 링크 자리 — 링크 줄 높이(모바일 22 · PC 17) + 위아래 16 */
export const actionSkeleton = style({
  display: 'flex',
  alignItems: 'center',
  height: 54,
  '@media': { [media.desktop]: { height: 49 } },
});
