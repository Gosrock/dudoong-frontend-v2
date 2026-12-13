import { globalStyle, style } from '@vanilla-extract/css';

import { media } from '@/ui/theme/breakpoints';
import { vars } from '@/ui/theme/tokens.css';

/**
 * 새 호스트 만들기(`/hosting/new/hosts`) · 간편 공연 만들기(`/hosting/new/events`) PC 틀 — 같은 값을 두 화면이 쓴다.
 * GUI 데스크탑1440(Design Sync #513 `2331:55316` · `2332:4048`, #514 `2332:4231` · `2332:4586` …): 셸 상단 바 아래 가운데 960
 * (`2331:55319` 좌우 240), 그 안 좌우 24(`2331:55322` — 글자 x264). 모바일은 셸 본문 그대로
 */
export const page = style({
  '@media': {
    [media.desktop]: {
      width: '100%',
      maxWidth: 960,
      marginLeft: 'auto',
      marginRight: 'auto',
      paddingLeft: vars.space[5],
      paddingRight: vars.space[5],
    },
  },
});

/**
 * PC 아래 고정 바 — 바 배경 · 위 선은 화면 폭 가득(`2331:55347` 1440 · 선 #DDDCDA), 버튼 오른쪽 끝은 960 칸 끝(x1200).
 * 칸 안 위 선은 바 자신의 위 테두리, 칸 밖은 `border-image` outset으로 칠한다(가로 스크롤 없음 — 호스트 홈 설정 `bottom`과 같은 방법). 안쪽 좌우 여백 0
 */
export const bottom = style({
  '@media': {
    [media.desktop]: {
      // 화면 css(`CreateHostForm.css` `bottom` 등)의 PC 여백 0보다 세게
      selectors: {
        '&&': {
          marginLeft: `calc(-1 * ${vars.space[5]})`,
          marginRight: `calc(-1 * ${vars.space[5]})`,
        },
      },
      borderImage: `linear-gradient(to bottom, ${vars.color.surface.defaultBorder} 1px, ${vars.color.background.normal} 1px) fill 0 / 0 / 0 100vw`,
    },
  },
});
globalStyle(`${bottom}${bottom} > *`, {
  '@media': { [media.desktop]: { paddingLeft: 0, paddingRight: 0 } },
});

/** PC 입력 칸 폭 520(`2331:55332` · `2331:55991`) */
export const pcFieldWidth = 520;
