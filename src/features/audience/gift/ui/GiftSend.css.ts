import { style } from '@vanilla-extract/css';

import { insideBorder } from '@/ui/theme/inset';
import { sprinkles } from '@/ui/theme/sprinkles.css';
import { vars } from '@/ui/theme/tokens.css';
import { typography } from '@/ui/theme/typography.css';

/** 유의사항 확인 상자 — GUI `908:12227`(342×124 · 모서리 12 · 패딩 12 · 채움 #F7F7F6 변수) */
export const notice = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[2],
  padding: vars.space[3],
  borderRadius: vars.radius[4],
  background: vars.color.surface.container,
});

/** FIGMA-CUSTOM: 안내 두 줄 — `Body/sm` 줄 18.2, 왼쪽 29(`2301:71459` — 토큰에 없는 Figma 값) */
export const noticeList = style([
  typography.bodySm,
  sprinkles({ listStyle: 'none' }),
  {
    margin: 0,
    paddingLeft: 29,
    color: vars.color.text.secondaryLabel,
  },
]);

/** 공유 버튼 3개 — 같은 폭 · 간격 8(GUI `908:13336` 폭 109 ×3) */
export const shareRow = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
  gap: vars.space[2],
});

/**
 * FIGMA-CUSTOM: 글자가 16으로 커져(#813) DS medium 여백 16이면 "카카오톡" · "링크복사"가 칸을 넘친다(시안 `908:13336`은 두 줄 66으로 늘어남).
 * 한 줄을 지키려고 여백을 12(좁은 폰 8)로 줄인다 🤖
 */
export const shareButton = style({
  selectors: { '&&': { padding: `0 ${insideBorder(vars.space[3])}` } },
  '@media': {
    'screen and (max-width: 374.98px)': {
      selectors: { '&&': { padding: `0 ${insideBorder(vars.space[2])}` } },
    },
  },
});

/** 공유 버튼 아이콘 — GUI 18(DS Button medium 아이콘 칸). 아이콘 원본은 24라 표시 크기만 줄인다 */
export const shareIcon = style({ width: 18, height: 18, flexShrink: 0 });

/** 공유 버튼 글자 — 아이콘은 왼쪽 여백 16에 붙고 글자는 남은 칸 가운데(GUI `2322:90316`) */
export const shareLabel = style({ flex: 1, minWidth: 0, textAlign: 'center' });
