import { globalStyle, style } from '@vanilla-extract/css';

import { media } from '@/ui/theme/breakpoints';
import { colors } from '@/ui/theme/colors';
import { vars } from '@/ui/theme/tokens.css';

/**
 * 노란 안내 상자 — GUI "티켓 옵션이란?"(`793:11743` 342×40 · PC `821:23557` 내용 폭), 옵션 가이드 "판매가 시작되면…"(`924:1334`),
 * 잠긴 옵션 수정 안내(`933:2015`). 패딩 8 · 간격 4 · 모서리 8 · 채움 Yellow/50(의미 변수 없음 — 원시 색)
 */
export const notice = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[1],
  width: '100%',
  padding: vars.space[2],
  border: 'none',
  borderRadius: vars.radius[2],
  background: colors.yellow50,
  color: vars.color.text.primaryLabel,
  textAlign: 'left',
});

/** 여러 줄 안내에서도 아이콘이 줄지 않고 첫 줄에 맞춘다(GUI `2448:9981` 두 줄 — 위에서 8). 한 줄이면 글자는 가운데 그대로 */
globalStyle(`${notice} > svg`, { flexShrink: 0, alignSelf: 'flex-start' });

export const noticeButton = style([
  notice,
  {
    cursor: 'pointer',
  },
]);

/**
 * 닫기 있는 변형 — GUI "일부 실패 안내"(`1269:27557` 342×76, 위 맞춤 · PC 인스턴스 `1269:28457` 1124×40, 가운데 맞춤).
 * 패딩 8 · 간격 4 · 모서리 8 · Yellow/50, 문구 14/19.6 primary, 닫기 ic close 16(primary)
 */
export const dismissible = style([
  notice,
  {
    alignItems: 'flex-start',
    '@media': { [media.desktop]: { alignItems: 'center' } },
  },
]);

/**
 * 버튼 있는 변형 — GUI "안내_체크인 마감 임박"(모바일 `2696:7746` 342×116 — 버튼이 글 아래 8, 글 왼쪽에 맞춤 ·
 * PC `2696:8144` 1124×48 — 같은 줄 오른쪽 끝, 가운데 맞춤)
 */
export const withAction = style([notice]);
globalStyle(`${withAction} > svg`, {
  '@media': { [media.desktop]: { alignSelf: 'center' } },
});
export const actionBody = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: vars.space[2],
  flex: '1 1 auto',
  minWidth: 0,
  '@media': {
    [media.desktop]: { flexDirection: 'row', alignItems: 'center', gap: vars.space[1] },
  },
});

/** 글이 남은 폭을 차지해 PC에서 버튼이 오른쪽 끝에 선다 */
export const actionText = style({ flex: '1 1 auto', minWidth: 0 });

export const action = style({ flexShrink: 0 });

export const dismissibleText = style({ flex: '1 1 auto', minWidth: 0 });

export const dismiss = style({
  display: 'inline-flex',
  flexShrink: 0,
  padding: 0,
  border: 0,
  background: 'none',
  color: vars.color.text.primaryLabel,
  cursor: 'pointer',
  borderRadius: vars.radius[1],
});

/**
 * FIGMA-CUSTOM: 닫기 ×(gui 1269:27545 "ic") DS close 24를 16으로 덮어쓰되 선 굵기는 2 그대로 — viewBox 24라 굵기 3이 화면에서 2.
 * 티켓 옵션 줄 ✕(`TicketParts.css.ts` detachIcon)와 같은 값. 2단계 후보
 */
globalStyle(`${dismiss} > svg`, { width: 16, height: 16 });
globalStyle(`${dismiss} > svg > path`, { strokeWidth: 3 });
