import { style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import { media } from '../../theme/breakpoints';
import { insideBorder } from '../../theme/inset';
import { vars } from '../../theme/tokens.css';
import { typography, typographySpecs } from '../../theme/typography.css';

/**
 * Figma `tag_v2`(`693:668`, 페이지 ┗ Chip, 2026-10-31) — 범용 칩 하나. 옛 Tag 5종(Ticket state chip·tag·role chip·
 * Concert state chip·money option chip)은 2026-10-31 사용자 결정으로 이걸로 바꿨다(design-system §3 대응표).
 * - size: sm 22h `Label/sm`(12) · lg 25h `Label/md`(14). 좌우 패딩 sm 8(`Space/2` — 2026-11-07 판에서 Figma도 10 → 8) · lg 12(`Space/3`).
 *   responsive는 모바일 sm · PC(1024~) lg — GUI가 "데스크탑의 상태칩은 size 옵션 large"(Design Sync #722~#724)인 화면에.
 * - shape(Figma `variant`): square 모서리 8(`Radius/2`) · round 알약.
 * - theme: weak 옅은 배경 + 진한 글자 · fill 진한 배경 + 옅은 글자 · border 배경 없음 + 진한 테두리·글자.
 *   DS 메인(`693:761` 등)은 테두리 stroke opacity 0.4지만 Ready 화면 인스턴스(`767:50048` · `975:10756` · `1182:10899` ·
 *   `1029:7706`)는 모두 100%라 화면대로 100%를 둔다(M-2 2026-11-08, 분류표 A1 — 디자이너 확인).
 */
const palette = {
  violet: { strong: vars.color.brand.primary, subtle: vars.color.brand.primarySubtle },
  red: { strong: vars.color.brand.accent, subtle: vars.color.brand.accentSubtle },
  green: { strong: vars.color.status.success, subtle: vars.color.status.successSubtle },
  grey: { strong: vars.color.surface.strongBorder, subtle: vars.color.interaction.disabledBg },
  cyan: { strong: vars.color.chip.cyan, subtle: vars.color.chip.cyanSubtle },
  purple: { strong: vars.color.chip.purple, subtle: vars.color.chip.purpleSubtle },
} as const;

export type ChipColor = keyof typeof palette;
export type ChipTheme = 'weak' | 'fill' | 'border';

const colorNames = Object.keys(palette) as ChipColor[];
const themes: ChipTheme[] = ['weak', 'fill', 'border'];

const themeStyle = (c: (typeof palette)[ChipColor], t: ChipTheme) =>
  t === 'weak'
    ? { background: c.subtle, color: c.strong }
    : t === 'fill'
      ? { background: c.strong, color: c.subtle }
      : { background: 'transparent', borderColor: c.strong, color: c.strong };

const lgText = typographySpecs.labelMd;

export const chip = recipe({
  base: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    boxSizing: 'border-box',
    border: '1px solid transparent',
    whiteSpace: 'nowrap',
  },
  variants: {
    size: {
      sm: [typography.labelSm, { height: 22, padding: `0 ${insideBorder(vars.space[2])}` }],
      lg: [typography.labelMd, { height: 25, padding: `0 ${insideBorder(vars.space[3])}` }],
      responsive: [
        typography.labelSm,
        {
          height: 22,
          padding: `0 ${insideBorder(vars.space[2])}`,
          '@media': {
            [media.desktop]: {
              fontSize: lgText.size,
              fontWeight: lgText.weight,
              lineHeight: lgText.lineHeight,
              letterSpacing: lgText.letterSpacing,
              height: 25,
              padding: `0 ${insideBorder(vars.space[3])}`,
            },
          },
        },
      ],
    },
    shape: {
      square: { borderRadius: vars.radius[2] },
      round: { borderRadius: vars.radius.full },
    },
    color: Object.fromEntries(colorNames.map((c) => [c, {}])) as Record<ChipColor, object>,
    theme: { weak: {}, fill: {}, border: {} },
    /**
     * FIGMA-CUSTOM: 좌우 10은 토큰(8 · 12)에 없는 Figma 값 그대로 — 화면이 아직 옛 `Concert state chip` small을 쓰는 곳
     * (호스트 공연 리스트 "준비중" `1478:15867` · PC `1496:12596`)
     */
    wide: { true: { paddingLeft: insideBorder('10px'), paddingRight: insideBorder('10px') } },
  },
  compoundVariants: colorNames.flatMap((c) =>
    themes.map((t) => ({ variants: { color: c, theme: t }, style: themeStyle(palette[c], t) })),
  ),
  defaultVariants: { size: 'sm', shape: 'square', color: 'grey', theme: 'weak' },
});

/**
 * ✕가 붙은 칩(`RemovableChip`, GUI `2168:5599` — `tag_v2` small을 떼어 `ic_close` 12를 붙임).
 * FIGMA-CUSTOM: 고른 태그 칩(gui 2168:5599 "tag_v2 / 정기공연") DS tag_v2 + ✕ — 왼쪽 8 · 오른쪽 4 · 간격 1. DS에 ✕ 변형이 없어 더함(2단계에서 디자인 시스템 Figma로). Figma 코멘트 2026-11-29
 */
export const removable = style({
  gap: 1,
  paddingRight: insideBorder(vars.space[1]),
  cursor: 'pointer',
  fontFamily: 'inherit',
  selectors: {
    '&:focus-visible': { outline: `2px solid ${vars.color.brand.primary}`, outlineOffset: 2 },
  },
});

export const removeIcon = style({ display: 'inline-flex', flexShrink: 0 });
