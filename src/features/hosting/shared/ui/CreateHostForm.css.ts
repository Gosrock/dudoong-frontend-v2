import { globalStyle, style } from '@vanilla-extract/css';

import { header as fieldHeader } from '@/ui/components/Input/Input.css';
import { media } from '@/ui/theme/breakpoints';
import { vars } from '@/ui/theme/tokens.css';
import { typographySpecs } from '@/ui/theme/typography.css';

import { pcFieldWidth } from './CreatePageFrame.css';

/**
 * 새 호스트 만들기 폼(GUI `61:3484`). 아래 고정 바가 화면 아래에 붙도록 남은 높이를 채운다.
 * 제목 ↔ 칸은 모바일 · PC 모두 12(디자이너 답 2026-12-27, 코멘트 `2045048580`). PC(Design Sync #513 `2331:55316` · `2332:4048`)는 칸 520
 */
export const root = style({ display: 'flex', flexDirection: 'column', flex: '1 0 auto' });

/** 제목 20/700 + 4 + 안내 14, 아래 24(`2260:55935` 간격 4 · 아래 24). 본문 위 12(`467:3301` 위 12) */
export const intro = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[1],
  paddingTop: vars.space[3],
  paddingBottom: vars.space[5],
  selectors: { '&[data-page]': { '@media': { [media.belowDesktop]: { gap: vars.space[3] } } } },
});
const spec = (key: 'headingLgEmphasized' | 'labelLgMedium' | 'labelMd' | 'labelLgEmphasized') => {
  const t = typographySpecs[key];
  return {
    fontSize: t.size,
    fontWeight: t.weight,
    lineHeight: t.lineHeight,
    letterSpacing: t.letterSpacing,
  };
};
export const introNote = style({ color: vars.color.text.primary });
/** 모바일 독립 화면 제목 24/700 · 안내 16/500 보조색(#825). 간편 공연 만들기 안은 20 · 14 그대로 */
globalStyle(`${intro}[data-page] h1`, {
  '@media': { [media.belowDesktop]: spec('headingLgEmphasized') },
});
globalStyle(`${intro}[data-page] ${introNote}`, {
  '@media': {
    [media.belowDesktop]: { ...spec('labelLgMedium'), color: vars.color.text.secondary },
  },
});

/** 묶음 셋이 사이 없이 이어진다(각 묶음 위아래 16 — `467:3309` · `467:3314` · `467:3317`) */
export const form = style({
  display: 'flex',
  flexDirection: 'column',
  width: '100%',
  paddingBottom: vars.space[4],
});

/** 이름 · 소개글 묶음 — 위아래 16(모바일 위 16 · 아래 8, 라벨 바로 아래 칸 — #825). PC 라벨 ↔ 칸 12(`467:3309` · `467:3314` — DS Input 머리 기본 8을 덮는다), PC 칸 520(`2331:55327` · `2331:55331`) */
export const field = style({
  padding: `${vars.space[4]} 0 ${vars.space[2]}`,
  '@media': { [media.desktop]: { maxWidth: pcFieldWidth, paddingBottom: vars.space[4] } },
});
globalStyle(`${field} ${fieldHeader}`, {
  '@media': { [media.desktop]: { marginBottom: vars.space[3] } },
});

export const mobileNote = style({ '@media': { [media.desktop]: { display: 'none' } } });
export const desktopNote = style({ '@media': { [media.belowDesktop]: { display: 'none' } } });

/** 연락처 묶음 — 안내 ↔ 줄 12(`467:3317` · PC `2331:55337`). `FormSection` 기본 10을 덮는다 */
export const contactSection = style({ selectors: { '&&': { gap: vars.space[3] } } });
/** 모바일 제목은 칸 라벨과 같은 14/500 + `*` 16/700(#825) */
globalStyle(`${contactSection} h2`, { '@media': { [media.belowDesktop]: spec('labelMd') } });
globalStyle(`${contactSection} h2 > [class]:not(${mobileNote})`, {
  '@media': { [media.belowDesktop]: spec('labelLgEmphasized') },
});

/** 연락처 줄 · 오류 · [+ 문의처 추가] — 사이 12(`467:3317` · PC `2331:55337`) */
export const contacts = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
});

/** 연락처 한 줄 — 유형 116 + 8 + 값(`467:3323` 간격 8 · `467:3324` 116) + ✕(여러 줄일 때) */
const contactRow = style({ display: 'flex', alignItems: 'flex-start', gap: vars.space[2] });
/** DS 컴포넌트에 붙는 클래스는 `'&&'`로 세기를 올린다 — CSS 청크 순서와 상관없이 DS 기본값을 덮게 */
const contactType = style({ selectors: { '&&': { flex: '0 0 116px' } } });
/** 값 칸 — 모바일 남은 폭, PC 396(`2331:55451` — 유형 116 + 8 + 396 = 520, ✕가 있어도 같다) */
const contactValue = style({
  selectors: { '&&': { flex: 1, minWidth: 0 } },
  '@media': { [media.desktop]: { selectors: { '&&': { flex: `0 1 ${pcFieldWidth - 124}px` } } } },
});
/** ✕ — 누르는 칸 44, 그림 24 자리에 맞춰 좌우 −10(호스트 설정 `1478:9437`과 같다) */
const removeButton = style({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  width: 44,
  height: 44,
  marginLeft: -10,
  marginRight: -10,
  padding: 0,
  border: 'none',
  borderRadius: vars.radius.full,
  background: 'transparent',
  color: vars.color.text.primaryLabel,
  cursor: 'pointer',
  selectors: { '&:hover': { background: vars.color.surface.container } },
});

export const contactClasses = {
  row: contactRow,
  type: contactType,
  value: contactValue,
  remove: removeButton,
};

export const addMobile = style({
  alignSelf: 'flex-start',
  '@media': { [media.desktop]: { selectors: { '&&': { display: 'none' } } } },
});
export const addDesktop = style({
  alignSelf: 'flex-start',
  '@media': { [media.belowDesktop]: { selectors: { '&&': { display: 'none' } } } },
});

/** [+ 문의처 추가] 아이콘 16(DS Button small 아이콘 자리) — 코드 아이콘은 24 그림이라 줄여 그린다 */
export const addIcon = style({ width: 16, height: 16 });

/**
 * 아래 고정 바(`467:3333` — 위아래 36 · 좌우 24, Large 342×56). 모바일은 셸 본문 좌우 24를 되돌려 화면 폭 가득. PC는 그대로
 */
export const bottom = style({
  position: 'sticky',
  bottom: 0,
  marginTop: 'auto',
  marginLeft: -24,
  marginRight: -24,
  '@media': { [media.desktop]: { marginLeft: 0, marginRight: 0 } },
});

const LABEL = typographySpecs.headingMd2Medium;
/** 버튼 글자 18/500(`467:3334` — Button Large, #813). PC md(독립 화면)는 아래에서 16/500 */
globalStyle(`${bottom} button[type='submit']`, {
  fontSize: LABEL.size,
  fontWeight: LABEL.weight,
  lineHeight: LABEL.lineHeight,
  letterSpacing: LABEL.letterSpacing,
});
const MD_LABEL = typographySpecs.labelLgMedium;
/** PC 독립 화면 [완료] — DS Button md 342×48 · 모서리 10 · 글자 16/500(`2331:55348` · `2332:4048`). 바 기본 PC md는 221 폭이라 폭만 덮는다 */
globalStyle(`${bottom}[data-desktop-button='md'] button[type='submit']`, {
  '@media': {
    [media.desktop]: {
      width: 342,
      height: 48,
      fontSize: MD_LABEL.size,
      fontWeight: MD_LABEL.weight,
      lineHeight: MD_LABEL.lineHeight,
      letterSpacing: MD_LABEL.letterSpacing,
    },
  },
});
