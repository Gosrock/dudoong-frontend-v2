import { globalStyle, style } from '@vanilla-extract/css';

import { breakpoints, media } from '@/ui/theme/breakpoints';
import { textOf } from '@/ui/theme/text-style';
import { vars } from '@/ui/theme/tokens.css';

/**
 * 기본 정보 칸 묶음(`BasicInfoSections`) — 화면 틀은 `EventInfoView.css.ts`.
 * DS 컴포넌트(`Input` · `RadioGroup` · `DatePicker` …)에 붙이는 클래스는 `'&&'`로 세기를 올린다 — 화면을 나누면 이 CSS와 DS CSS가
 * 다른 청크가 되고 페이지의 `<link>` 순서가 import 순서를 따르지 않아, 같은 세기면 DS 기본값이 이긴다(티켓 폼 320 리플로가 그래서 깨졌었다).
 */

export const posterColumn = style({ minWidth: 0 });

/** 포스터 + 버튼 — 모바일 180 · PC 270 모두 왼쪽 정렬(GUI `748:34424` 342 칸 안 x 0, 안내 ↔ 포스터 ↔ 버튼 16 — 전수조사 2026-12-06 #16) */
export const posterBody = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: vars.space[4],
});

export const poster = style({
  selectors: {
    '&&': {
      display: 'block',
      width: 180,
      aspectRatio: '180 / 255',
      height: 'auto',
      borderRadius: vars.radius[2],
      objectFit: 'cover',
      background: vars.color.surface.imageBg,
      // PC 270 폭은 모서리 12(GUI `748:34429`, #895 — 옛 15)
      '@media': { [media.desktopS]: { width: 270, borderRadius: vars.radius[4] } },
    },
  },
});

/**
 * 모바일은 DS `Button` primary 2를 포스터 폭(180)으로 · 아이콘 ↔ 글자 8(`2959:55506`), PC는 Secondary 글자 폭(`748:34516`) —
 * 버튼은 Secondary로 그리고 1280 아래에서만 primary 2 색을 입힌다(폭마다 버튼 색이 다르다)
 * FIGMA-CUSTOM: 간격 8 — DS medium은 5(gui 2959:55506 "Button")
 */
const narrow = `screen and (max-width: ${breakpoints.desktopS - 0.02}px)`;
export const posterButton = style({
  '@media': {
    [narrow]: {
      selectors: {
        '&&': { width: 180, gap: vars.space[2] },
        '&&:not(:disabled)': {
          background: vars.color.brand.secondary,
          borderColor: 'transparent',
          color: vars.color.brand.onPrimaryContainer,
        },
        '&&:hover:not(:disabled)': {
          background: vars.color.brand.secondaryHover,
          color: vars.color.brand.onPrimaryContainerHover,
        },
        '&&:active:not(:disabled)': {
          background: vars.color.brand.secondaryPressed,
          color: vars.color.text.onBrandFixed,
        },
      },
    },
  },
});
export const posterIconMobile = style({ '@media': { [media.desktopS]: { display: 'none' } } });
/** 아이콘은 글자(#5F5E5A)와 달리 `text/primary-label`(`748:34516`) */
export const posterIconDesktop = style({
  color: vars.color.text.primaryLabel,
  '@media': { [narrow]: { display: 'none' } },
});

/**
 * 일정 — 모바일: 날짜 한 줄 + 시작 ~ 종료 한 줄 / PC: 날짜 · 시작 ~ 종료가 한 줄(GUI `748:34487` 600×44 —
 * 날짜 308(채움) · 간격 10 · 시각 묶음 282 = 시각 130 · 5 · "~" 12 · 5 · 130). 시각만 코드에서 140이다(아래 `time`). 10 · 5는 토큰에 없는 값 그대로(분류표 H24, M-5 2026-11-08).
 * 모바일도 줄 사이 · 시각과 "~" 사이 10(`748:33375` · `748:33380`)
 */
export const schedule = style({
  display: 'flex',
  flexDirection: 'column',
  gap: 10,
  '@media': { [media.desktop]: { flexDirection: 'row', alignItems: 'center' } },
});

export const date = style({ selectors: { '&&': { flex: '1 1 auto', minWidth: 0 } } });

export const times = style({
  display: 'flex',
  alignItems: 'center',
  gap: 10,
  '@media': { [media.desktop]: { flex: '0 0 auto', gap: 5 } },
});

export const time = style({
  selectors: {
    '&&': {
      flex: '1 1 0',
      minWidth: 0,
      // FIGMA-CUSTOM: Figma 130 → 140 — 입력 글자가 16이 되면 "오후 09:00" 끝이 잘린다(2027-01-01)
      '@media': { [media.desktop]: { width: 140, flex: '0 0 auto' } },
    },
  },
});

/** "~" — PC 12 폭 가운데(GUI `748:34489`) */
export const tilde = style({
  '@media': { [media.desktop]: { width: 12, flex: '0 0 auto', textAlign: 'center' } },
});

/** 공연장 이름 · 상세주소 — 모바일 위아래, PC 한 줄 두 칸, 사이 10(GUI `748:33384` · `748:34829` — 토큰에 없는 값 그대로) */
export const placeRow = style({
  display: 'flex',
  flexDirection: 'column',
  gap: 10,
  '@media': { [media.desktop]: { flexDirection: 'row' } },
});
globalStyle(`${placeRow} > *`, { flex: '1 1 0', minWidth: 0 });

/** 주소 지우기 ✕ · 돋보기 — 20씩, 사이 8(`748:33489`) */
export const addressButtons = style({ display: 'inline-flex', gap: vars.space[2] });
export const clearIcon = style({ width: 20, height: 20 });

export const iconButton = style({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 0,
  border: 'none',
  background: 'transparent',
  color: vars.color.text.tertiary,
  cursor: 'pointer',
  borderRadius: vars.radius[1],
});

/** 같은 DOM에서 폭마다 하나만 보인다 */
export const mobileOnly = style({ '@media': { [media.desktop]: { display: 'none' } } });
export const desktopOnly = style({ '@media': { [media.belowDesktop]: { display: 'none' } } });

/** 제목 옆 "(등록 후에는 바꿀 수 없어요)" — PC만, `*`와 같은 빨강 · 16/700(`748:34543`) */
export const lockNote = style({
  ...textOf('labelLgEmphasized'),
  '@media': { [media.belowDesktop]: { display: 'none' } },
});

/** 티켓 있음 · 없음 — 사이 34(GUI `748:33499` — 값 그대로) */
export const radios = style({ selectors: { '&&': { display: 'flex', gap: 34 } } });

/**
 * 문의처 줄 — 유형 116 + 값 + ✕ 24(GUI `748:33512`, 간격 8).
 * PC는 ✕가 600 칸 밖 — 줄 632 = 칸 600 + 8 + 24, 값 칸 끝이 다른 칸 끝과 맞는다(GUI `748:35289`, 전수조사 2026-12-06 #16)
 */
export const contactRow = style({
  display: 'flex',
  alignItems: 'flex-start',
  gap: vars.space[2],
});
export const contactType = style({ selectors: { '&&': { flex: '0 0 116px' } } });
export const contactValue = style({ selectors: { '&&': { flex: '1 1 auto', minWidth: 0 } } });
export const removeButton = style({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  width: 24,
  height: 44,
  padding: 0,
  border: 'none',
  background: 'transparent',
  color: vars.color.text.primaryLabel,
  cursor: 'pointer',
});
// PC ✕를 칸 밖으로 — ✕가 없는 읽기 전용 줄은 칸 600 그대로
globalStyle(`${contactRow}:has(> ${removeButton})`, {
  '@media': { [media.desktop]: { marginRight: `calc(-1 * (${vars.space[2]} + 24px))` } },
});

/** 취소·환불 기준 칸 높이 133(`2959:57692`) = 입력 107 + 안쪽 12 · 테두리 1씩 */
export const refundPolicy = style({});
globalStyle(`${refundPolicy} textarea`, { height: 107 });

/** 안내 ↔ 첫 분류 — 모바일 18(`1590:814`) · PC 24(`748:34640`). 묶음 간격 10을 뺀 나머지 */
export const tagGroups = style({
  paddingTop: vars.space[2],
  '@media': { [media.desktop]: { paddingTop: 14 } },
});

/** 분류 이름 — 글자 줄 상자(14)만 차지하게. 인라인이면 바탕 글자 줄 높이(19)로 커져 분류마다 2씩 밀린다(`1590:807`) */
export const tagLabel = style({ display: 'flex' });

/** 태그 칩 줄 — 글자 폭대로 줄바꿈, 칸 · 줄 사이 10(GUI `1589:832` · `1589:976` itemSpacing 10 — 토큰에 없는 값 그대로) */
export const tags = style({ selectors: { '&&': { gap: 10 } } });

export const note = style({ margin: 0 });

/** [+ 문의처 추가] 아이콘 — DS Button small 아이콘 자리 16(`748:33414`). 코드 아이콘은 24 그림이라 줄여 그린다 */
export const addIcon = style({ width: 16, height: 16 });
