import { globalStyle, style } from '@vanilla-extract/css';

import { media } from '@/ui/theme/breakpoints';
import { desktopText } from '@/ui/theme/text-style';
import { vars } from '@/ui/theme/tokens.css';

/**
 * 대시보드 맨 아래 안내 칸 — 유의사항 · 공연 취소(Design Sync #891 · #893 — 2027-01-02). 바깥 여백은 쓰는 곳이 정한다.
 * - 모바일(`669:2787` · `727:23088`): 아이콘 20(그림 16) + 간격 4 + 제목 한 줄, 그 아래 4에 본문이 왼쪽 끝부터. 버튼은 본문 아래 12
 * - PC(`712:1646` · `1929:6181`): 아이콘 옆 칸(간격 12, 공연 취소는 8)에 제목 · 본문(4). 버튼은 본문 아래 16
 */
export const notice = style({
  display: 'grid',
  gridTemplateColumns: '20px minmax(0, 1fr)',
  columnGap: vars.space[1],
  rowGap: vars.space[1],
  alignItems: 'center',
  '@media': { [media.desktop]: { columnGap: vars.space[3], alignItems: 'start' } },
});

/** 버튼이 있는 칸(공연 취소) — PC 아이콘 ↔ 글자 8 */
export const withAction = style({
  '@media': { [media.desktop]: { columnGap: vars.space[2] } },
});

/** PC에서는 제목 · 본문 줄을 함께 차지해 제목 줄 높이(17)를 늘리지 않는다 */
export const icon = style({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 20,
  height: 20,
  '@media': { [media.desktop]: { gridRow: '1 / span 2' } },
});
globalStyle(`${icon} > svg`, { width: 16, height: 16 });

/** 제목 — 모바일 `Label/lg-emphasized`(16) / PC `Label/md-emphasized`(14) */
export const title = style(desktopText('labelMdEmphasized'));

/** 본문 `Body/sm` — 모바일 회색(`text/secondary-label`) · 전체 폭 / PC 검정 · 글자 칸 */
export const body = style({
  gridColumn: '1 / -1',
  color: vars.color.text.secondaryLabel,
  '@media': {
    [media.desktop]: { gridColumn: 2, color: vars.color.text.primaryLabel },
  },
});

/** 버튼 줄 — 본문 아래 모바일 12 · PC 16(줄 간격 4를 뺀 값) */
export const action = style({
  gridColumn: '1 / -1',
  paddingTop: vars.space[2],
  '@media': { [media.desktop]: { gridColumn: 2, paddingTop: vars.space[3] } },
});
