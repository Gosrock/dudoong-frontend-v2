import { globalStyle, style, styleVariants } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';

import { insideBorder } from '../../theme/inset';
import { vars } from '../../theme/tokens.css';
import { typography, typographySpecs } from '../../theme/typography.css';
import { hiddenLabel } from '../Loader/Loader.css';

/** 카카오 로그인 버튼 레이블 — GUI `1516:55992` Pretendard Bold 14 / 120% / -1%(= `labelMdEmphasized`) */
const KAKAO_LABEL = typographySpecs.labelMdEmphasized;

/**
 * 글자 옆 아이콘 크기 — small 16 · medium 18 · Large 20(DS `36:24` `Icon=True, Text=true`, Ready 전 프레임이 같다). 아이콘 그림은 24 틀이라
 * 줄여 그린다. 진행 중에는 라벨이 `hiddenLabel` 안으로 들어가므로 그 안도 같이 잡는다(폭이 바뀌지 않게). 아이콘만 있는 버튼은 24 그대로
 */
const labelIcon = styleVariants({ sm: {}, md: {}, lg: {} });
for (const [size, px] of [
  ['sm', 16],
  ['md', 18],
  ['lg', 20],
] as const) {
  globalStyle(`${labelIcon[size]} > svg, ${labelIcon[size]} ${hiddenLabel} > svg`, {
    width: px,
    height: px,
    flexShrink: 0,
  });
}

/** 원형 32(`small-round`) 아이콘은 16 — `1201:168` */
const roundIcon = style({});
globalStyle(`${roundIcon} > svg, ${roundIcon} ${hiddenLabel} > svg`, {
  width: 16,
  height: 16,
  flexShrink: 0,
});

/** 카카오 심볼은 `size`와 상관없이 18(`1516:55992`) — 위 크기 규칙보다 앞서게 특이도를 올린다 */
const kakaoIcon = style({});
globalStyle(`${kakaoIcon}${kakaoIcon} > svg, ${kakaoIcon}${kakaoIcon} ${hiddenLabel} > svg`, {
  width: 18,
  height: 18,
});

/**
 * Figma Button(`36:24`, design-system §3). 크기 small 32 · medium 48(아이콘만 46) · Large 56, 모서리 8 · 10 · 12.
 * 상태 색은 2026-10-25 판(68개 변형, design-system §3 "Button 상태 색"). 빈 조합(Selected는 Secondary medium에만,
 * primary 2는 medium 아이콘형·Large에만 — 2026-11-29 판에 small 8변형이 생겨 tonal sm과 같은 값)은 같은 규칙으로 채운다.
 * Disabled는 모든 색에서 배경 `interaction/disabled-bg` + 글자 `interaction/disabled-text`, 테두리 없음.
 * 2026-11-01: primary 2 글자만(`Icon=False`) medium·Large × 4상태가 생겼다 — 색은 아래 tonal과 같다.
 * 2026-11-08 판(#185 · #186): `Color=Warning` 28변형(채움 `brand/accent` 계열) · 글자 있는 변형마다 **min width**
 * (글자만 small 55 · medium 69 · Large 82 / 아이콘 + 글자 75 · 92 · 108, 아이콘만 · round는 없음) ·
 * medium 아이콘 + 글자 간격은 5(`36:68` — 글자만 `36:47`의 6은 자식이 하나라 화면에 안 보인다).
 * 아이콘 자리는 Figma에서 인스턴스 스왑(`ic_blank`)으로 바뀌었다 — 코드는 원래 `icon` prop이라 바뀌는 것 없음.
 * Secondary 글자색은 크기마다 다르다 — small `text/primary`(#141413), medium · Large `text/secondary-label`(#5F5E5A).
 * 옛 코드는 `text.secondaryLabel` 하나로 통일했는데 Ready 화면(티켓 옵션 추가 · 예매자 엑셀 · 입장 처리 · QR 입장 취소)이 모두
 * small #141413이라 DS대로 되돌렸다(아래 compound, Ready 전수조사 B 2026-12-06).
 */
export const button = recipe({
  base: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    border: '1px solid transparent',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    transition: 'background-color 120ms ease, border-color 120ms ease',
    selectors: {
      // 진행 중(aria-busy)에는 비활성이지만 변형 색을 유지한다
      '&:disabled:not([aria-busy="true"])': {
        cursor: 'not-allowed',
        background: vars.color.interaction.disabledBg,
        borderColor: 'transparent',
        color: vars.color.interaction.disabledText,
      },
    },
  },
  variants: {
    variant: {
      primary: {
        background: vars.color.brand.primary,
        color: vars.color.text.onBrand,
        selectors: {
          '&:hover:not(:disabled)': { background: vars.color.brand.primaryHover },
          '&:active:not(:disabled)': { background: vars.color.brand.primaryPressed },
        },
      },
      /** Hover #F7F7F6(`120:982` — 650:1200 등) · Pressed #EEEEED(`197:4875` — 438:1793 등), 테두리는 그대로 `surface/default-border` */
      secondary: {
        background: vars.color.background.normal,
        borderColor: vars.color.surface.defaultBorder,
        color: vars.color.text.secondaryLabel,
        selectors: {
          '&:hover:not(:disabled)': { background: vars.color.surface.container },
          '&:active:not(:disabled)': { background: vars.color.background.grey },
          '&[data-selected="true"]:not(:disabled)': {
            background: vars.color.background.grey,
            borderColor: vars.color.surface.strongBorder,
            color: vars.color.text.primaryLabel,
          },
        },
      },
      /**
       * Figma "primary 2"(토큰 primarySubtle과 다른 색이라 subtle로 부르지 않는다).
       * 2026-11-29 판(Design Sync #409): 배경이 한 단계씩 밝아졌다 — Normal Violet 50(`671:760`) · Hover Violet 100(`671:762`) ·
       * Pressed Violet 200(`671:761`). 코드 토큰 `brand.secondary` 계열과 같은 값이라 그것을 쓴다(아이콘만 변형과 같아짐).
       * 글자·아이콘은 그대로 — Normal·Hover `brand/on Primary container`(Violet 400), Pressed `text/on-brand fixed`(Neutral 50).
       * Normal 대비 5.47:1(전 Violet 100 위 4.04:1 — Q270 풀림).
       */
      tonal: {
        background: vars.color.brand.secondary,
        color: vars.color.brand.onPrimaryContainer,
        selectors: {
          '&:hover:not(:disabled)': {
            background: vars.color.brand.secondaryHover,
            color: vars.color.brand.onPrimaryContainerHover,
          },
          '&:active:not(:disabled)': {
            background: vars.color.brand.secondaryPressed,
            color: vars.color.text.onBrandFixed,
          },
        },
      },
      /**
       * Figma `Color=Warning`(`844:1274` 등, #185) — 위험 동작(삭제 · 취소) 확인. Normal `brand/accent`(Coral-red 400) ·
       * Hover `brand/accent-hover`(500) · Pressed `brand/accent-pressed`(600), 글자 · 아이콘 `text/on-brand fixed`(Neutral 50).
       * Disabled는 다른 색과 같다(base)
       */
      warning: {
        background: vars.color.brand.accent,
        color: vars.color.text.onBrandFixed,
        selectors: {
          '&:hover:not(:disabled)': { background: vars.color.brand.accentHover },
          '&:active:not(:disabled)': { background: vars.color.brand.accentPressed },
        },
      },
      /**
       * 카카오 로그인 버튼 — 근거는 카카오 공식 디자인 가이드 Figma(`V17DxZkTnrhtUnUvAceCAP` 노드 `124:973`, 사용자 결정 2026-11-16).
       * 컨테이너 #FEE500 · 레이블 #000000 85% · 심볼 #000000(`KakaoSymbol` 18). 크기 · 모서리 · 간격 · 글자는 아래 compound(크기와
       * 상관없이 한 벌 — 모서리 · 글자는 디자이너가 GUI 컴포넌트에서 바꾼 값, 2026-11-16). "색상 규정에 벗어난 색상을 적용해서는 안 된다"라 Hover · Pressed 색은 바꾸지 않는다 🤖.
       * 디자이너 요청(GUI 코멘트 `2008666517`, 2026-11-15) — 외부 브랜드 가이드라 `FIGMA-CUSTOM`이 아니다. 브랜드 고정색이라 토큰이 아니다
       */
      kakao: {
        background: '#FEE500',
        color: 'rgba(0, 0, 0, 0.85)',
      },
      /** 검정 채움 — GUI 빈 화면·주문 완료 버튼이 Primary 채움을 text/primary-label로 덮어쓴 것(P2) */
      dark: {
        background: vars.color.text.primaryLabel,
        color: vars.color.background.normal,
        selectors: {
          '&:hover:not(:disabled), &:active:not(:disabled)': { opacity: 0.85 },
        },
      },
    },
    /** min width는 글자만 판(`Icon=False`, #186) — 아이콘 + 글자는 아래 compound, 아이콘만 · round는 풀어 둔다 */
    size: {
      // 글자 small 14 · medium 16 · Large 18, 모두 500(DS 2027-01-01 판, Design Sync #813 — 옛 12/500 · 14/700 · 16/700)
      sm: [
        typography.labelMd,
        {
          height: 32,
          minWidth: 55,
          padding: `0 ${insideBorder(vars.space[3])}`,
          gap: vars.space[1],
          borderRadius: vars.radius[2],
        },
      ],
      md: [
        typography.labelLgMedium,
        // medium 48h — 글자만 · 아이콘 + 글자 같음(아이콘만은 46, 아래 compound).
        // FIGMA-CUSTOM: DS는 47(`36:24`) — 화면이 48로 둔 버튼과 1px씩 달라 48로 통일(사용자 결정 2027-01-01). 아이콘 + 글자 간격 5(`36:68`, 토큰에 없는 값 그대로)
        {
          height: 48,
          minWidth: 69,
          padding: `0 ${insideBorder(vars.space[4])}`,
          gap: 5,
          borderRadius: vars.radius[3],
        },
      ],
      lg: [
        typography.headingMd2Medium,
        {
          height: 56,
          minWidth: 82,
          padding: `0 ${insideBorder('20px')}`,
          gap: 6,
          borderRadius: vars.radius[4],
        },
      ],
    },
    iconOnly: {
      true: { paddingLeft: 0, paddingRight: 0, minWidth: 0 },
    },
    /** 아이콘 + 글자 — min width가 글자만 판과 다르다(아래 compound) */
    iconText: {
      true: {},
    },
    /**
     * 원형 32 아이콘 버튼 — DS `size=small-round`(`1201:167`, Secondary만 있다): 원 32 · 아이콘 16. 호스트 설정 이미지 칸의
     * 연필(#754)이 쓴다. 크기 변형보다 뒤에 두어 높이 · 패딩을 덮는다 — `iconOnly`와 같이 주지 않는다.
     */
    round: {
      true: [
        roundIcon,
        { width: 32, height: 32, minWidth: 0, padding: 0, borderRadius: vars.radius.full },
      ],
    },
    /**
     * FIGMA-CUSTOM: 높이 30 — 티켓탭 [주문상세](gui `2301:69537`, Ready 19곳 모두 66×30)가 DS small(32)의 위아래 여백을 10 → 8로 줄임.
     * 크기 변형보다 뒤에 두어 높이만 덮는다. DS 후보(2단계)
     */
    compact: {
      true: { height: 30 },
    },
    fullWidth: {
      true: { width: '100%' },
    },
    loading: {
      true: { cursor: 'progress' },
    },
  },
  compoundVariants: [
    // Secondary small 글자 `text/primary`(DS `36:24` small 전 변형 — Ready `767:50048` · `980:24267` · `1372:18814` 등)
    { variants: { variant: 'secondary', size: 'sm' }, style: { color: vars.color.text.primary } },
    // 원형 아이콘도 `text/primary`(DS `small-round` `1201:167`)
    { variants: { variant: 'secondary', round: true }, style: { color: vars.color.text.primary } },
    // Secondary 아이콘만은 크기와 상관없이 `text/primary`(gui 선물 `2313:1683` · 문의 `2360:18357` — 글자 있는 판의 아이콘은 글자색 그대로)
    {
      variants: { variant: 'secondary', iconOnly: true },
      style: { color: vars.color.text.primary },
    },
    { variants: { size: 'sm', iconOnly: true }, style: { width: 32 } },
    { variants: { size: 'md', iconOnly: true }, style: { width: 46, height: 46 } },
    { variants: { size: 'lg', iconOnly: true }, style: { width: 56 } },
    // 아이콘 + 글자(`Icon=True, Text=true`) — min width small 75 · medium 92 · Large 108(#186)
    { variants: { size: 'sm', iconText: true }, style: [labelIcon.sm, { minWidth: 75 }] },
    {
      variants: { size: 'md', iconText: true },
      style: [labelIcon.md, { minWidth: 92 }],
    },
    { variants: { size: 'lg', iconText: true }, style: [labelIcon.lg, { minWidth: 108 }] },
    // primary 2 아이콘만(Figma Large `Text=false`)은 2026-10-31부터 Violet 50 · 100 · 200 — 2026-11-29 판에 글자 있는 판도
    // 같은 색이 되어 따로 덮지 않는다(위 tonal).
    /**
     * 카카오 로그인 버튼 — GUI 컴포넌트 `카카오 로그인 버튼`(`1516:55992`, 디자이너가 2026-11-16 바꾼 값 — 코멘트 `2008666517`, Q238):
     * 높이 45 · 모서리 10 · 좌우 38 · 심볼 18 · 간격 8 · 레이블 Pretendard Bold 14 / 120% / -1%(= `labelMdEmphasized`).
     * 처음엔 카카오 가이드(`122:101`) 값(모서리 6 · 시스템 서체 15 / 600)이었다 — 색 · 심볼은 가이드 그대로.
     * 크기 변형(`size`)의 높이 · 패딩 · 모서리 · 글자를 덮는다 — 글자도 속성으로 직접 쓴다. `typography.labelMdEmphasized` 클래스를
     * 얹으면 `size` 쪽 타이포 클래스와 특이도가 같아 typography.css.ts 정의 순서로 그쪽이 이길 수 있다
     */
    {
      variants: { variant: 'kakao' },
      style: [
        kakaoIcon,
        {
          height: 45,
          minWidth: 0,
          padding: `0 ${insideBorder('38px')}`,
          gap: vars.space[2],
          borderRadius: vars.radius[3],
          fontFamily: vars.font[KAKAO_LABEL.font],
          fontSize: KAKAO_LABEL.size,
          fontWeight: KAKAO_LABEL.weight,
          lineHeight: KAKAO_LABEL.lineHeight,
          letterSpacing: KAKAO_LABEL.letterSpacing,
        },
      ],
    },
  ],
  defaultVariants: { variant: 'primary', size: 'md' },
});
