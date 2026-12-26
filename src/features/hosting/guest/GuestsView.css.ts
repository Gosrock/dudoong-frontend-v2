import { globalStyle, style } from '@vanilla-extract/css';

import { media } from '@/ui/theme/breakpoints';
import { vars } from '@/ui/theme/tokens.css';

/**
 * 예매자 관리 — GUI 모바일 `980:24474` "본문"(좌우 24 · 위 12, 간격 16), 데스크탑 `980:24295`(좌우 24 · 위아래 28, 제목 아래 24 + 간격 20 — 값 그대로, 분류표 H17 M-4 2026-11-08).
 * 선택 바가 뜬 모바일은 아래를 더 비운다(`OrderBulk.css`)
 */
export const page = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
  padding: `${vars.space[3]} ${vars.space[5]} ${vars.space[9]}`,
  '@media': {
    [media.desktop]: {
      gap: `calc(${vars.space[4]} + ${vars.space[1]})`,
      padding: `calc(${vars.space[5]} + ${vars.space[1]}) ${vars.space[5]} ${vars.space[9]}`,
    },
  },
});

/** PC만 — 모바일은 헤더 제목("예매자 관리 ▾")이 대신한다(기본 정보 `desktopTitle`과 같다) */
export const desktopTitle = style({
  margin: 0,
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  '@media': {
    [media.desktop]: {
      position: 'static',
      width: 'auto',
      height: 'auto',
      overflow: 'visible',
      clip: 'auto',
      // 글자 줄 상자만(h1 기본 글꼴의 줄 높이가 31을 62로 키워 탭이 11px 내려갔다 — Figma 전수조사 2026-11-07, `980:24296` 55)
      display: 'flex',
      // GUI 제목 묶음 아래 24(`980:24296` paddingBottom)
      paddingBottom: vars.space[5],
    },
  },
});

/** 탭 아래 16(모바일) · 20(PC) */
export const panel = style({
  paddingTop: vars.space[4],
  '@media': { [media.desktop]: { paddingTop: `calc(${vars.space[4]} + ${vars.space[1]})` } },
});

export const panelNotice = style({ paddingTop: vars.space[3] });

/** 탭 안 — 도구 줄 → 표 → 페이지 · 엑셀(간격 16 · PC 20) */
export const tab = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
  '@media': { [media.desktop]: { gap: `calc(${vars.space[4]} + ${vars.space[1]})` } },
});

/**
 * 모바일 빈 · 결과 없음 · 실패 칸 240(GUI `987:790` · `987:596` · `1009:4796` — PC `1029:5135`는 320 그대로, Ready 전수조사 2026-12-06 ⑥).
 * FIGMA-CUSTOM: 공용 `DataTable` 슬롯 칸은 폭과 상관없이 320 — 이 화면 모바일만 덮는다(슬롯 칸만 `colspan`을 쓴다)
 */
globalStyle(`${tab} td[colspan]`, {
  height: 240,
  '@media': { [media.desktop]: { height: 320 } },
});

/** 머리 체크박스 — 글자 줄 기준선이 아니라 칸 가운데에 온다 */
export const inlineFlex = style({ display: 'inline-flex', verticalAlign: 'top' });

/** FIGMA-CUSTOM: DS Checkbox의 disabled 테두리를 이 화면만 덮는다. 줄이 없어(결과 없음 · 실패) 누를 수 없는 머리 체크박스 — 색은 켜진 것과 같다(GUI `1029:4896` · `1029:5182` #B8B7B3). 막힘은 `disabled`로 알린다 */
export const selectAllBox = style({
  selectors: { '&&:disabled': { borderColor: vars.color.interaction.inactive } },
});

/** PC에서만 보인다(모바일 실패 · 결과 없음 표의 머리 체크박스 — `987:790` · `987:596`) */
export const desktopOnly = style({
  display: 'none',
  verticalAlign: 'top',
  '@media': { [media.desktop]: { display: 'inline-flex' } },
});

/** 표 머리의 숨김 글자 — 절대 위치를 쓰지 않는다(표 가로 스크롤 밖으로 빠져 화면 폭을 넓히지 않게) */
export const srOnly = style({
  display: 'inline-block',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clipPath: 'inset(50%)',
  whiteSpace: 'nowrap',
});

/** 표 칸은 줄바꿈하지 않는다 — 좁으면 표가 가로로 스크롤된다(와이어 `424:11710` 스크롤 막대) */
export const nowrap = style({ whiteSpace: 'nowrap' });
