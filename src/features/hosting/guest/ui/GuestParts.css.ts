import { globalStyle, style } from '@vanilla-extract/css';

import { media } from '@/ui/theme/breakpoints';
import { vars } from '@/ui/theme/tokens.css';

/** PC 한 줄 — 칩 줄(32)은 검색 칸(44)과 위쪽 정렬(GUI `980:24267` "도구 줄"의 "상태 필터" 44 안에서 칩이 위, Ready 전수조사 2026-12-06 ④) */
export const toolbar = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[4],
  '@media': {
    [media.desktop]: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: vars.space[4],
    },
  },
});

/** 완전 일치 안내 — GUI `1029:4569`(PC 오른쪽) · `987:500`(모바일 왼쪽) */
export const hint = style({
  margin: 0,
  '@media': { [media.desktop]: { textAlign: 'right' } },
});

/** 상태 칩 줄 — 간격 8, 모바일은 넘치면 가로 스크롤(GUI 5개가 342를 넘는다 — `980:24474`) */
export const filters = style({
  display: 'flex',
  gap: vars.space[2],
  overflowX: 'auto',
  scrollbarWidth: 'none',
  // 모바일은 화면 끝까지 스크롤(본문 좌우 24를 넘는다 — GUI 칩이 오른쪽 끝에서 잘린다)
  marginInline: `calc(${vars.space[5]} * -1)`,
  paddingInline: vars.space[5],
  '@media': {
    [media.desktop]: {
      flexWrap: 'wrap',
      overflowX: 'visible',
      marginInline: 0,
      paddingInline: 0,
    },
  },
});

/** [기준 116] [검색어 남은 폭] — PC 440 고정 */
export const search = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[2],
  '@media': { [media.desktop]: { flex: '0 0 440px' } },
});

export const searchType = style({ flex: '0 0 116px' });

export const searchInput = style({ flex: '1 1 auto', minWidth: 0 });

/**
 * 검색 칸 돋보기 회색 — DS Search Field(`73:19`) · GUI `980:24267` 모두 #AAAAAA(토큰 아님 — 가까운 `text/tertiary`, 지우기 ✕와 같은 색).
 * FIGMA-CUSTOM: 공용 `SearchField`가 아이콘을 글자색(검정)으로 그려 이 화면에서만 덮는다 — 공용 수정은 PR "남긴 것"(Ready 전수조사 2026-12-06 ④)
 */
globalStyle(`${searchInput} > span:last-child`, { color: vars.color.text.tertiary });

export const noticeClose = style({
  display: 'inline-flex',
  padding: vars.space[1],
  border: 0,
  background: 'none',
  color: vars.color.text.secondaryLabel,
  cursor: 'pointer',
  borderRadius: vars.radius[1],
});

/** 행 끝 › (GUI `1026:4562` ic chevron-right 16) */
export const chevronCell = style({ display: 'inline-flex', color: vars.color.text.primaryLabel });

/** 행 안 버튼 묶음([거절][승인] — 간격 4) */
export const rowActions = style({
  display: 'inline-flex',
  alignItems: 'center',
  gap: vars.space[1],
});

/** 검색 줄 ↔ 검색 안내 — 모바일 12, PC 20(GUI `2507:11315` · `2507:11685` "검색 안내 줄", #613 · #614) */
export const toolbarStack = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
  '@media': { [media.desktop]: { gap: `calc(${vars.space[4]} + ${vars.space[1]})` } },
});
