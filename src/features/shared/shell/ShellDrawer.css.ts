import { globalStyle, style } from '@vanilla-extract/css';

import { sprinkles } from '@/ui/theme/sprinkles.css';
import { vars } from '@/ui/theme/tokens.css';

/**
 * 햄버거 드로어 — GUI `1047:19428`(로그인) · `2386:24102`(비로그인), Ready 2026-12-19(#542 · #543). 본문은 세로 한 줄(간격 16)이고
 * 줄마다 아이콘 24 + 간격 8 + 글자.
 */
const reset = {
  display: 'flex',
  alignItems: 'center',
  padding: 0,
  border: 0,
  background: 'transparent',
  color: vars.color.text.primaryLabel,
  textDecoration: 'none',
  font: 'inherit',
  cursor: 'pointer',
  borderRadius: vars.radius[2],
  selectors: {
    '&:focus-visible': { outline: `2px solid ${vars.color.brand.primary}`, outlineOffset: 2 },
    '&:disabled': { color: vars.color.interaction.disabledText, cursor: 'not-allowed' },
  },
} as const;

/** 아이콘 24 + 간격 8 + 글자(`1047:31792` — 높이 24) */
export const row = style({ ...reset, gap: vars.space[2], minHeight: 24, alignSelf: 'flex-start' });

/** "공연 둘러보기 ↗" · "공연 준비 ↗"(`1047:32312` — 20 굵게 + 아이콘, 간격 8) */
export const shortcut = style({ ...reset, gap: vars.space[2], alignSelf: 'flex-start' });

/** 프로필 줄(`1047:31889` — 위아래 12, 아바타 60 ↔ 글자 22) */
export const profile = style({
  ...reset,
  gap: 22,
  width: '100%',
  padding: `${vars.space[3]} 0`,
});

/** 비로그인 "로그인 ›"(`2386:24108` — 간격 4, 화살표 DS `ic_chevron-right` 20) */
export const loginLabel = style({
  display: 'inline-flex',
  alignItems: 'center',
  gap: vars.space[1],
});

export const profileAvatar = style({ position: 'relative', display: 'inline-flex', flexShrink: 0 });

/**
 * 아바타(60) 오른쪽 아래 연필 배지 20(`1047:31894` — 20 원 · 연필 14, 아바타 오른쪽 끝에서 4 밖). PC 아바타 메뉴(DS `My` — 45에 20)
 * · 마이페이지(80에 24 + 흰 테두리)와는 근거가 달라 묶지 않는다(코드 패턴 점검 A31)
 */
export const editBadge = style({
  position: 'absolute',
  right: -4,
  bottom: 0,
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 20,
  height: 20,
  borderRadius: vars.radius.full,
  background: vars.color.background.darkFixed,
  color: vars.color.text.inverse,
});

export const editIcon = style({ width: 14, height: 14 });

export const profileText = style({ display: 'flex', flexDirection: 'column', minWidth: 0 });

export const list = style([sprinkles({ listStyle: 'none' }), { margin: 0, padding: 0 }]);

/** 구분선 묶음(`1047:32317` — 선까지 높이 8, 선은 위에서 4) */
export const dividerBox = style({ height: 8, paddingTop: vars.space[1], boxSizing: 'border-box' });

/** 호스트가 없을 때 회색 칸(`1175:15425` — 높이 60, 모서리 12, `#EEEEED`) */
export const empty = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  minHeight: 60,
  margin: 0,
  borderRadius: vars.radius[4],
  background: vars.color.background.grey,
});

/**
 * 호스트 아바타 줄(`1989:37165` — 위아래 8, 간격 16, 네 칸 74). 네 칸이 344라 본문 342(390 화면)보다 넓어 칸은 최대 74로
 * 줄어들게 둔다(좁은 화면에서 드로어가 옆으로 넘치지 않게)
 */
export const hostRow = style([
  sprinkles({ listStyle: 'none' }),
  {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, minmax(0, 74px))',
    // FIGMA-CUSTOM: 칸 높이 83 고정(`1047:31734`) — 이름이 두 줄이면 아래로 넘쳐 만들기 줄과의 간격은 그대로다
    gridAutoRows: 83,
    gap: vars.space[4],
    margin: 0,
    padding: `${vars.space[2]} 0`,
  },
]);

/** 호스트 한 칸(`1047:31734` — 폭 최대 74, 아바타 60 가운데, 아바타 ↔ 이름 4) */
export const host = style({
  ...reset,
  flexDirection: 'column',
  alignItems: 'center',
  gap: vars.space[1],
  width: '100%',
});

/** 긴 이름은 칸 폭을 채우고 글자 중간에서 줄을 바꾼다(GUI `1047:19428`) */
export const hostName = style({ maxWidth: '100%', textAlign: 'center', wordBreak: 'break-all' });

/** 새 호스트 · 새 공연 만들기(`1047:32204` — 두 칸 사이 43. 토큰에 없는 GUI 값 그대로, 좁으면 줄바꿈) */
export const create = style({ columnGap: 43, rowGap: vars.space[4] });

globalStyle(`${row} > svg, ${shortcut} > svg`, { flexShrink: 0 });
