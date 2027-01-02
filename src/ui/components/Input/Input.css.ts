import { globalStyle, style } from '@vanilla-extract/css';

import { media } from '../../theme/breakpoints';
import { textOf } from '../../theme/text-style';
import { vars } from '../../theme/tokens.css';
import { typography } from '../../theme/typography.css';

/**
 * 입력 칸 공용 모양 — Input · SearchField · TextArea · Dropdown 트리거 · DatePicker · TimePicker가 같이 쓴다.
 * Figma Input 3종(input field · text input · icon input, `282:1692`·`512:2050`·`295:1810`):
 * 44h, 모서리 8, 안쪽 여백 12, 요소 간격 8, 테두리 `surface/default-border` → 포커스 `brand/primary`.
 * 에러·라벨·도움말·카운터는 Figma에 없는 상태다(design-system §3 "없는 상태").
 */

/** 라벨 + 도움말 + 칸 + (에러·카운터) 묶음 */
export const field = style({
  display: 'flex',
  flexDirection: 'column',
  width: '100%',
  minWidth: 0,
});

/** 라벨·도움말과 칸 사이. GUI는 10 — 토큰에 없어 8 */
export const header = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[1],
  marginBottom: vars.space[2],
});

/** GUI `584:4775` 필드 제목: 18 Bold `text/primary` */
export const label = style([typography.headingMd2Emphasized, { color: vars.color.text.primary }]);

/** 필수 표시 `*` — GUI는 `brand/accent` */
export const requiredMark = style({ color: vars.color.brand.accent });

/** GUI 도움말: 14 Regular `text/primary` */
export const helper = style([typography.bodyMd, { color: vars.color.text.primary }]);

/** 칸 테두리 상자. 포커스·에러·disabled는 data 속성과 :focus-within으로 받는다 */
export const box = style({
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[2],
  width: '100%',
  minHeight: 44,
  padding: `0 ${vars.space[3]}`,
  border: `1px solid ${vars.color.surface.defaultBorder}`,
  borderRadius: vars.radius[2],
  background: vars.color.background.normal,
  color: vars.color.text.primary,
  transition: 'border-color 120ms ease',
  selectors: {
    '&:focus-within': { borderColor: vars.color.brand.primary },
    '&[data-invalid="true"]': { borderColor: vars.color.status.error },
    '&[data-disabled="true"]': {
      background: vars.color.interaction.disabledBg,
      borderColor: vars.color.interaction.disabled,
      color: vars.color.interaction.disabledText,
      cursor: 'not-allowed',
    },
  },
});

/** 여러 줄(TextArea) — 위쪽 정렬, 위아래 여백 */
export const boxMultiline = style({
  alignItems: 'flex-start',
  padding: vars.space[3],
});

/**
 * 네이티브 input/textarea. 쓴 글자는 `Label/lg/medium` 16/500, 안내 글자는 `Label/lg` 16/400(DS `State=Filled` `282:1700` · `295:1816` ·
 * `73:15`, Default `282:1694` — 2027-01-03 확인). **16보다 작게 두지 않는다** — iOS는 글자가 16px보다
 * 작은 칸을 누르면 화면을 확대한다(실기기 2026-12-31, `e2e/input-font.spec.ts`)
 */
export const control = style([
  typography.labelLgMedium,
  {
    flex: 1,
    minWidth: 0,
    height: 42,
    padding: 0,
    border: 'none',
    outline: 'none',
    background: 'transparent',
    color: 'inherit',
    // 좁은 폭(360)에서 안내 글자 · 긴 값이 글자 중간에서 끊기지 않게
    textOverflow: 'ellipsis',
    selectors: {
      '&::placeholder': {
        color: vars.color.text.tertiary,
        opacity: 1,
        fontWeight: 400,
        letterSpacing: '-0.01em',
      },
      '&:disabled': { cursor: 'not-allowed', color: vars.color.interaction.disabledText },
      '&:disabled::placeholder': { color: vars.color.interaction.disabledText },
    },
  },
]);

export const controlMultiline = style({ height: 'auto', resize: 'vertical' });

/** 앞 아이콘·뒤 단위("원" — 입력 글자와 같은 `Label/lg`, DS `512:2050`). icon input의 아이콘은 24 아이콘을 20으로 줄여 쓴다(Figma `295:1811`) */
export const adornment = style([
  typography.labelLg,
  {
    display: 'inline-flex',
    alignItems: 'center',
    flexShrink: 0,
    color: 'inherit',
    whiteSpace: 'nowrap',
  },
]);
// Figma icon input(2026-10-31): 앞 아이콘 16을 20×20 자리(패딩 2) 가운데에
globalStyle(`${adornment} > svg`, { width: 16, height: 16, margin: 2 });

/** 칸 아래 — 에러 문구(왼쪽) · 글자 수(오른쪽). GUI 카운터는 칸 아래 4 */
export const footer = style({
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'flex-start',
  gap: vars.space[2],
  marginTop: vars.space[1],
});

export const errorText = style([typography.bodySm, { color: vars.color.status.error }]);

/** GUI `584:5343` "0/12": 12 Medium `text/tertiary` */
export const counter = style([
  typography.labelSm,
  { marginLeft: 'auto', color: vars.color.text.tertiary, fontVariantNumeric: 'tabular-nums' },
]);

/**
 * 밑줄 모양(`look`) — 새 호스트 · 새 공연 만들기(모바일 #825, PC #841). 폭과 상관없이 높이 42 · 아래 선 1.5 · 글자 20.
 * - `line`: DS `input field 2`(모바일 `1253:1993` — 라벨 14 · 글자 수 12 · PC `1264:1919` — 라벨 16 · `*` 18 · 글자 수 14). 쓰는 중 라벨은 보라
 * - `lineMobile` · `lineCompactMobile`: 위 둘을 1024 아래에서만, PC는 `box` 그대로(호스트 홈 설정 `1452:40541` — PC `1496:12683`은 네모)
 * - `lineCompact`: 라벨 없는 줄 안 칸 — DS `input Field 3`(`1253:2048`), 드롭다운은 `dropdown2`(`1253:2028` — 선 1은 `Dropdown.css`)
 */
export const line = style({});
export const lineCompact = style({});
export const lineMobile = style({});
export const lineCompactMobile = style({});

type Rule = Parameters<typeof globalStyle>[1];
const always = (rule: Rule): Rule => rule;
const mobileOnly = (rule: Rule): Rule => ({ '@media': { [media.belowDesktop]: rule } });

for (const [look, at] of [
  [line, always],
  [lineCompact, always],
  [lineMobile, mobileOnly],
  [lineCompactMobile, mobileOnly],
] as const) {
  globalStyle(
    `${look} > ${box}`,
    at({
      minHeight: 42,
      borderWidth: '0 0 1.5px',
      borderRadius: 0,
      paddingLeft: 0,
      paddingRight: 0,
    }),
  );
  globalStyle(
    `${look} ${control}`,
    at({ ...textOf('headingMd'), height: 40, fontWeight: 500, letterSpacing: 0 }),
  );
  globalStyle(`${look} ${control}::placeholder`, at({ fontWeight: 400, letterSpacing: '-0.01em' }));
}
// 줄 안 칸은 좁다 — 견본이 길면 끝을 …으로
globalStyle(`${lineCompact} ${control}:placeholder-shown`, { textOverflow: 'ellipsis' });
for (const [look, at] of [
  [line, always],
  [lineMobile, mobileOnly],
] as const) {
  globalStyle(`${look} > ${header}`, at({ marginBottom: 0 }));
  globalStyle(`${look} ${label}`, at(textOf('labelMd')));
  globalStyle(`${look} ${requiredMark}`, at(textOf('headingSmEmphasized')));
  globalStyle(`${look}:focus-within ${label}`, at({ color: vars.color.brand.primary }));
}
globalStyle(`${line} ${label}`, { '@media': { [media.desktop]: textOf('labelLgMedium') } });
globalStyle(`${line} ${requiredMark}`, {
  '@media': { [media.desktop]: textOf('headingMd2Emphasized') },
});
globalStyle(`${line} ${counter}`, { '@media': { [media.desktop]: textOf('labelMd') } });
