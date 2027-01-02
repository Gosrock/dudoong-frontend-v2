import { createGlobalTheme, globalStyle } from '@vanilla-extract/css';

import { media } from './breakpoints';
import { palette } from './palette';

/**
 * 디자인 토큰(design-system.md §1). 색은 Figma `Sementic` 컬렉션의 Light 값을 옮겼다.
 * 다크 모드는 지원하지 않는다(사용자 결정 2026-10-25) — 토큰은 라이트 한 벌을 `:root`에 둔다.
 * `avatar`·`chip`은 Figma가 원시 색을 직접 쓰는 곳을 묶은 컴포넌트 전용 토큰이다.
 */
export const vars = createGlobalTheme(':root', {
  color: {
    brand: {
      primary: palette.violet[400],
      primaryHover: palette.violet[500],
      primaryPressed: palette.violet[600],
      primarySubtle: palette.violet[50],
      primaryContainer: palette.violet[100],
      primaryContainerFixed: palette.violet[100],
      onPrimaryContainer: palette.violet[400],
      primaryContainerHover: palette.violet[200],
      onPrimaryContainerHover: palette.violet[400],
      primaryContainerPressed: palette.violet[300],
      secondary: palette.violet[50],
      secondaryHover: palette.violet[100],
      secondaryPressed: palette.violet[200],
      accent: palette.coralRed[400],
      accentHover: palette.coralRed[500],
      accentPressed: palette.coralRed[600],
      accentSubtle: palette.coralRed[50],
    },
    text: {
      primary: palette.neutral[800],
      secondary: palette.neutral[500],
      tertiary: palette.neutral[300],
      inverse: palette.neutral[50],
      onBrand: palette.neutral[50],
      onBrandFixed: palette.neutral[50],
      primaryLabel: palette.neutral[800],
      secondaryLabel: palette.neutral[500],
      tertiaryLabel: palette.neutral[300],
      disabledLabel: palette.neutral[200],
      brandLabel: palette.violet[400],
      dangerLabel: palette.coralRed[400],
    },
    status: {
      success: palette.green[400],
      successSubtle: palette.green[50],
      warning: palette.coralRed[400],
      warningSubtle: palette.coralRed[50],
      /** `status/warning 2`(2026-11-08 밤, #198 — `VariableID:862:612`, Light Yellow/300 · Dark Yellow/200 — 다크 미지원이라 Light만) */
      warning2: palette.yellow[300],
      error: palette.coralRed[400],
    },
    interaction: {
      inactive: palette.neutral[300],
      inactiveBg: palette.neutral[100],
      // 2026-10-31 Figma Neutral 300 → 200(design-system §8)
      disabled: palette.neutral[200],
      disabledBg: palette.neutral[100],
      disabledText: palette.neutral[300],
    },
    surface: {
      container: palette.neutral[50],
      container2: palette.neutral[50],
      defaultBorder: palette.neutral[200],
      strongBorder: palette.neutral[400],
      defaultLabel: palette.neutral[100],
      imageBg: palette.neutral[100],
      inverseHover: palette.neutral[700],
      inversePressed: palette.neutral[900],
    },
    background: {
      normal: palette.common.white,
      normal2: palette.common.white,
      grey: palette.neutral[100],
      dark: palette.neutral[900],
      darkFixed: palette.neutral[900],
    },
    avatar: {
      teal: palette.teal[300],
      orange: palette.orange[300],
      indigo: palette.violet[200],
    },
    /** `tag_v2`의 cyan·purple — Figma가 원시 색(Teal·Purple 400/50)을 직접 쓴다(design-system §3). 옛 role chip 색과 같다 */
    chip: {
      cyan: palette.teal[400],
      cyanSubtle: palette.teal[50],
      purple: palette.purple[400],
      purpleSubtle: palette.purple[50],
    },
    /**
     * 대시보드 `티켓 판매 정보` 도넛·범례 색(design-system §3). GUI `티켓 판매 정보_색·범례 가이드`(`1904:2952`)의 순서 그대로:
     * 판매량 많은 티켓부터 1 하늘 · 2 민트 · 3 살구 · 4 옅은 보라 · 5 옅은 분홍 · 6 옅은 청록, 반복하지 않는다. 2027-01-02
     * (Design Sync #892)부터 팔레트 200 단계와 같은 값이다. `other` = 「기타」(7종 이상일 때 6번째부터 묶음) · 판매 0 티켓 점(60% 흐리게)
     */
    chart: {
      1: palette.blue[200],
      2: palette.green[200],
      3: palette.yellow[200],
      4: palette.violet[200],
      5: palette.pink[200],
      6: palette.teal[200],
      other: palette.neutral[200],
    },
    /** 오버레이 딤·그림자 */
    overlay: {
      // Figma `Background/dimmed`(Neutral 900 85%, 2026-10-31)
      dim: `color-mix(in srgb, ${palette.neutral[900]} 85%, transparent)`,
      shadow: `color-mix(in srgb, ${palette.neutral[900]} 15%, transparent)`,
      // 커버 이미지 딤(GUI 호스트 홈 "dimmed" — Neutral 900 30%, 변수 없는 값 · Design Sync #279, 2026-11-16)
      // FIGMA-CUSTOM: 커버 딤(gui 1522:13269 "dimmed") — 디자인 시스템 변수에 없는 색. DS 후보(디자인 시스템 `Background/dimmed` 옆 변수)
      coverDim: `color-mix(in srgb, ${palette.neutral[900]} 30%, transparent)`,
      // 대시보드 카드 호버 · 눌림(GUI `1880:33697` · `1887:1876` — #000000 5% 겹침, 변수 없는 값 · Design Sync #322 · #328, 2026-11-21)
      // FIGMA-CUSTOM: 카드 호버(gui 1887:1876 "대시보드_통계 카드_마우스 올림") — 디자인 시스템 변수에 없는 색. DS 후보(호버 겹침 변수)
      cardHover: 'rgb(0 0 0 / 5%)',
    },
  },
  /** Space/1~10. 7~10은 데스크탑에서 커진다(Figma Component 컬렉션 Mobile/Desktop 모드). */
  space: {
    0: '0',
    1: '4px',
    2: '8px',
    3: '12px',
    4: '16px',
    5: '24px',
    6: '32px',
    7: '40px',
    8: '48px',
    9: '64px',
    10: '80px',
  },
  radius: {
    0: '0',
    1: '4px',
    2: '8px',
    3: '10px',
    4: '12px',
    5: '16px',
    6: '20px',
    7: '24px',
    full: '9999px',
  },
  font: {
    body: '"Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", system-ui, sans-serif',
    // Kartrider(넥슨 카트 고딕) — 라이선스 확인됨(사용자 2026-11-09, 눈누 1284 · 넥슨 공식 배포 조건). `next/font/local`이
    // `<html>`에 거는 `--font-kartrider`(`fonts.ts`)를 쓴다. 변수가 없는 곳(테스트)과 받기 전(swap)은 Pretendard(design-system §1)
    display:
      'var(--font-kartrider, "Kartrider Kor"), "Pretendard Variable", Pretendard, sans-serif',
    // 숫자도 Pretendard(디자이너 답 2026-10-25, design-requests Q14). Figma Title_number(Saira Condensed)는 쓰지 않는다
    number: '"Pretendard Variable", Pretendard, sans-serif',
  },
  zIndex: { header: '100', sheet: '1000', modal: '1100', popover: '1150', toast: '1200' },
  /** Figma 이펙트 스타일 — `drop shadow`(Toast) · `drop shadow2`(`538:5174`, y 0 · blur 9.2 · 검정 10% — PC 아바타 ▾ 메뉴 `My`) */
  shadow: { drop: '0 4px 4px rgba(0, 0, 0, 0.1)', drop2: '0 0 9.2px rgba(0, 0, 0, 0.1)' },
});

globalStyle(':root', {
  '@media': {
    [media.desktop]: {
      vars: {
        [vars.space[7]]: '48px',
        [vars.space[8]]: '64px',
        [vars.space[9]]: '80px',
        [vars.space[10]]: '96px',
      },
    },
  },
});
