import { globalStyle, style } from '@vanilla-extract/css';

import { helper } from '@/ui/components/Input/Input.css';
import { media } from '@/ui/theme/breakpoints';
import { textOf } from '@/ui/theme/text-style';
import { vars } from '@/ui/theme/tokens.css';

/** 마이페이지 메뉴 행(와이어 햄버거 `128:2875` 아이콘 + 글자) */
export const menuRow = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[3],
  width: '100%',
  padding: `${vars.space[3]} ${vars.space[5]}`,
  border: 0,
  background: 'none',
  color: vars.color.text.primaryLabel,
  textAlign: 'left',
  textDecoration: 'none',
  cursor: 'pointer',
  selectors: { '&:hover': { background: vars.color.surface.container } },
});

/** 폭마다 다른 글자 · 그림(같은 DOM) */
export const mobileOnly = style({
  selectors: { '&&': { '@media': { [media.desktop]: { display: 'none' } } } },
});
export const desktopOnly = style({
  selectors: { '&&': { '@media': { [media.belowDesktop]: { display: 'none' } } } },
});

/** 모바일은 아래 고정 바가 화면 끝까지 간다 */
export const page = style({
  selectors: { '&&': { '@media': { [media.belowDesktop]: { paddingBottom: 0 } } } },
});

/** 프로필 — PC 한 줄(아바타 ↔ 글자 16 · 둘레 24), 모바일 가운데 세로(머리 아래 28 · 아바타 ↔ 닉네임 36 `3002:3529`) */
export const profile = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: vars.space[4],
  padding: `28px ${vars.space[5]} 36px`,
  '@media': {
    [media.desktop]: { flexDirection: 'row', padding: vars.space[5] },
  },
});

export const profileText = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[1],
  // 모바일에서 [기본 이미지로]가 없으면 빈 묶음 — 아바타 아래 간격을 만들지 않는다
  selectors: { '&:not(:has(button))': { '@media': { [media.belowDesktop]: { display: 'none' } } } },
  '@media': { [media.desktop]: { flex: 1, minWidth: 0 } },
});

export const avatarWrap = style({ position: 'relative', flexShrink: 0 });

/** FIGMA-CUSTOM: DS Avatar에 크기 · 테두리를 덮어씀 — 모바일 96 · 테두리 2 #141413(`3002:3565`), PC 80 */
export const avatar = style({
  '@media': {
    [media.belowDesktop]: {
      boxSizing: 'border-box',
      width: 96,
      height: 96,
      border: `2px solid ${vars.color.text.primaryLabel}`,
    },
  },
});

/** 사진을 올리는 중 덮개 — 흰 60% + 가운데 스피너(호스트 이미지 칸과 같은 값) */
export const avatarLoading = style({
  position: 'absolute',
  inset: 0,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  borderRadius: vars.radius.full,
  background: `color-mix(in srgb, ${vars.color.background.normal} 60%, transparent)`,
  color: vars.color.brand.primary,
});

/**
 * 사진 고르기 단추 — 모바일은 검정 원 32 · 카메라 16, 아바타 오른쪽 · 아래 4 밖(`3002:3566`).
 * FIGMA-CUSTOM: DS Button `small-round`의 색을 덮어쓴 모양(파일 칸을 여는 `label`이라 Button이 아니다). PC는 와이어 `128:2904` 24 원 + 흰 테두리 2
 */
export const editBadge = style({
  position: 'absolute',
  right: -4,
  bottom: -4,
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 32,
  height: 32,
  borderRadius: vars.radius.full,
  background: vars.color.background.darkFixed,
  color: vars.color.text.inverse,
  cursor: 'pointer',
  '@media': {
    [media.desktop]: {
      right: -2,
      bottom: -2,
      width: 28,
      height: 28,
      border: `2px solid ${vars.color.background.normal}`,
      background: vars.color.text.secondaryLabel,
    },
  },
});

export const editIcon = style({ width: 16, height: 16 });

export const nameForm = style({
  padding: `0 ${vars.space[5]} ${vars.space[6]}`,
  '@media': { [media.desktop]: { padding: `${vars.space[4]} ${vars.space[5]} 0` } },
});

/** FIGMA-CUSTOM: 모바일은 라벨과 칸 사이를 비우고(`3002:3570`) 안내를 칸 아래 `nameHelp`로 보인다(DS Input 도움말은 라벨 밑) */
globalStyle(`${nameForm} ${helper}`, {
  '@media': { [media.belowDesktop]: { display: 'none' } },
});

export const nameHelp = style({ margin: `${vars.space[2]} 0 0` });

/** [저장] — 모바일은 화면 아래 고정(위아래 36 · 좌우 24, Large 56), PC는 닉네임 칸 아래 12 */
export const saveBar = style({
  position: 'sticky',
  bottom: 0,
  zIndex: 1,
  // 본문 끝으로 — DOM은 닉네임 칸 다음(탭 순서가 칸 → 저장)
  order: 1,
  marginTop: 'auto',
  padding: `36px ${vars.space[5]}`,
  paddingBottom: 'calc(36px + env(safe-area-inset-bottom))',
  background: vars.color.background.normal,
  '@media': {
    [media.desktop]: {
      position: 'static',
      order: 0,
      marginTop: 0,
      padding: `${vars.space[3]} ${vars.space[5]} ${vars.space[4]}`,
    },
  },
});

/** 탭으로 옮긴 곳이 고정 [저장](128) 뒤에 숨지 않게 — 그만큼 더 스크롤한다 */
globalStyle(`${page} > :not(${saveBar}) :is(a, button, input)`, {
  '@media': {
    [media.belowDesktop]: { scrollMarginBottom: 'calc(136px + env(safe-area-inset-bottom))' },
  },
});

/** 모바일 Large(56 · 모서리 12 · 18/500) — 같은 버튼, 값만 CSS로 */
export const saveButton = style({
  selectors: {
    '&&': {
      '@media': {
        [media.belowDesktop]: {
          ...textOf('headingMd2Medium'),
          height: 56,
          borderRadius: vars.radius[4],
        },
      },
    },
  },
});
