import { globalStyle, style } from '@vanilla-extract/css';

import { insideBorder } from '@/ui/theme/inset';
import { sprinkles } from '@/ui/theme/sprinkles.css';
import { vars } from '@/ui/theme/tokens.css';

import { bellDot } from './ShellParts.css';

/**
 * 햄버거 드로어 — 로그인 `2834:10476`(Design Sync #911) · 비로그인 `2386:24102`. 드로어 본문의 좌우 24(`Drawer` `menu`)는 비로그인 값이라
 * 로그인 줄은 8을 더해 32에서 시작하고, 바로가기 칸은 그 24를 되돌려 화면 폭을 다 쓴다.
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

/** 새 호스트 · 새 공연 만들기(`1047:32204` — 두 칸 사이 43. 토큰에 없는 GUI 값 그대로, 좁으면 줄바꿈) */
export const create = style({ columnGap: 43, rowGap: vars.space[4] });

globalStyle(`${row} > svg, ${shortcut} > svg`, { flexShrink: 0 });

// ─── 로그인(`2834:10476`) ───

export const drawerBell = style({ display: 'inline-flex' });
/** FIGMA-CUSTOM: 새 알림 점 자리 — 종 어깨에 겹친다: 24 아이콘의 왼쪽 위에서 (14, 1)(`2975:41564`). PC 상단 바는 그대로 */
globalStyle(`${drawerBell} ${bellDot}`, { top: 1, left: 14 });

/** 프로필 줄 — 머리 아래 18 · 좌우 32 · 아바타 60 ↔ 글자 12, 아래 28 */
export const sessionProfile = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[3],
  padding: `18px ${vars.space[2]} 28px`,
});

/** FIGMA-CUSTOM: DS Avatar에 테두리 1 #141413을 덮어씀(`2975:41499`) */
export const sessionAvatar = style({
  boxSizing: 'border-box',
  border: `1px solid ${vars.color.text.primaryLabel}`,
});

globalStyle(`${sessionProfile} > ${profileText}`, { flex: 1 });

/** FIGMA-CUSTOM: 바로가기 칸(`2834:10489`, DS에 없는 묶음 — 화면 폭 · 높이 105 · 테두리 1 · 모서리 12). 세 칸은 106씩 가운데 */
export const quick = style([
  sprinkles({ listStyle: 'none' }),
  {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, minmax(0, 106px))',
    justifyContent: 'center',
    margin: `0 calc(-1 * ${vars.space[5]})`,
    padding: `${insideBorder(vars.space[4])} 0`,
    border: `1px solid ${vars.color.surface.container}`,
    borderRadius: vars.radius[4],
  },
]);

export const quickLink = style({
  ...reset,
  flexDirection: 'column',
  gap: vars.space[2],
  whiteSpace: 'nowrap',
});

/** FIGMA-CUSTOM: 메뉴 줄 목록(DS에 없는 묶음) — 첫 아이콘이 칸 아래 24. 줄마다 위아래 10을 넣어 누르는 높이 44(시안의 24 + 사이 20) */
export const sessionList = style([list, { paddingTop: 14 }]);

export const sessionRow = style({
  ...reset,
  gap: vars.space[2],
  width: '100%',
  padding: `10px ${vars.space[2]}`,
  textAlign: 'left',
});

export const sessionRowText = style({ flex: 1, minWidth: 0 });

export const sessionChevron = style({ flexShrink: 0, color: vars.color.text.tertiaryLabel });
