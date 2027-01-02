import { colors } from './colors';
import { descriptionGap4 as gap4, descriptionGap8 as gap8 } from './overlay-text.css';
import type { Typography } from './typography.css';

/**
 * 오버레이(Modal · BottomSheet · Popup) 제목 · 설명 글자 — Ready 화면마다 달라 prop으로 고른다(2026-11-08 `fm-ds-overlays`).
 * 컴포넌트끼리 서로의 `.css.ts`를 import하지 않게 theme에 둔다(patterns §7).
 */
export type OverlayTitleSize = 'sm' | 'md2' | 'md' | 'lg' | 'label';

export const overlayTitleTypography = {
  /** `Heading/sm - emphasized` 16/700 — 모달 기본. 시트에서는 `md`와 같은 20이다(`sheetTitleTypography`) */
  sm: 'headingSmEmphasized',
  /** `Heading/md2 - emphasized` 18/700 — 예매자 주문 · 티켓 상세(`994:1158` · `1029:6892`) */
  md2: 'headingMd2Emphasized',
  /** `Heading/md - emphasized` 20/700 — 연락처 유형 시트(`2783:110000`) · PC 모달 전부(DS `Modal` `835:2889`, #842) */
  md: 'headingMdEmphasized',
  /** `Heading/lg-emphasized` 24/700 — 선물 확인 시트(`908:12096`) */
  lg: 'headingLgEmphasized',
  /** `Label/lg-emphasized` 16/700 — 입금 확인 창(`567:9756`) */
  label: 'labelLgEmphasized',
} as const satisfies Record<OverlayTitleSize, Typography>;

/** 모바일 시트 제목 — DS `Bottom sheet` `835:2811`의 `title size=sm`이 20이다(2027-01-02 #859 16 → 18 · #873 18 → 20). 18로 그린 Ready 화면은 `md2`를 쓴다 */
export const sheetTitleTypography = {
  ...overlayTitleTypography,
  sm: overlayTitleTypography.md,
} as const satisfies Record<OverlayTitleSize, Typography>;

/**
 * 설명 글자.
 * - `default` — 컴포넌트 기본(시트 `Body/lg` 보조색 · 제목 아래 8 — DS `Bottom sheet` `835:2811` #859 / 모달 `Body/lg` 보조색 · 4 — DS `Modal` `835:2889` #842 / 확인 팝업 `Label/md` 보조색 · 8 —
 *   DS `다이얼로그` `758:1714` · `843:449`, 2026-12-28 #770에서 12 → 14)
 * - `body` — `Body/md` 14/400 진한색, 제목 아래 4(예매자 주문 · 티켓 상세 `994:1164` · `1029:6888`)
 * - `caption` — `Label/sm` 12/500 보조색, 제목 아래 8(옵션 추가 `931:1321` · `956:3394`)
 * - `label` — `Label/md` 14/500 보조색, 제목 아래 8(선물 확인 시트 `908:12096`)
 *
 * 시트와 PC 모달은 DS가 글자를 하나로 정해(`Bottom sheet` #859 · `Modal` #842) `body` · `caption` · `label`도 `Body/lg` 16/400이고 색 · 간격만 다르다
 * (모달은 간격도 모두 4). PC 모달 `headSize="sm"`(`modalSmall` — #890)만 `Body/md` 14/400이다. 위 크기는 확인 팝업의 것이다.
 * - `labelPrimary` — `Label/md` 14/500 진한색, 제목 아래 8(입금 확인 창 `567:9756`)
 */
export type OverlayDescriptionStyle = 'default' | 'body' | 'caption' | 'label' | 'labelPrimary';

type DescriptionText = { typography: Typography; color: string; gap: string };

type OverlayKind = 'sheet' | 'modal' | 'modalSmall' | 'popup';

const DEFAULTS: Record<OverlayKind, DescriptionText> = {
  sheet: { typography: 'bodyLg', color: colors.textSecondary, gap: gap8 },
  modal: { typography: 'bodyLg', color: colors.textSecondary, gap: gap4 },
  modalSmall: { typography: 'bodyMd', color: colors.textSecondary, gap: gap4 },
  popup: { typography: 'labelMd', color: colors.textSecondaryLabel, gap: gap8 },
};

const STYLES: Record<Exclude<OverlayDescriptionStyle, 'default'>, DescriptionText> = {
  body: { typography: 'bodyMd', color: colors.textPrimary, gap: gap4 },
  caption: { typography: 'labelSm', color: colors.textSecondary, gap: gap8 },
  label: { typography: 'labelMd', color: colors.textSecondary, gap: gap8 },
  labelPrimary: { typography: 'labelMd', color: colors.textPrimary, gap: gap8 },
};

export function overlayDescriptionText(
  style: OverlayDescriptionStyle,
  kind: OverlayKind,
): DescriptionText {
  if (style === 'default') return DEFAULTS[kind];
  const text = STYLES[style];
  if (kind === 'popup' || style === 'labelPrimary') return text;
  return kind === 'sheet'
    ? { ...text, typography: DEFAULTS.sheet.typography }
    : { ...DEFAULTS[kind], color: text.color };
}
