import { globalStyle, style } from '@vanilla-extract/css';

import { media } from '@/ui/theme/breakpoints';
import { desktopText } from '@/ui/theme/text-style';
import { vars } from '@/ui/theme/tokens.css';
import { typographySpecs } from '@/ui/theme/typography.css';

/** 새 호스트 만들기 폼(GUI `61:3484` · PC `2331:55316`, Design Sync #841). 아래 고정 바가 화면 아래에 붙도록 남은 높이를 채운다 */
export const root = style({ display: 'flex', flexDirection: 'column', flex: '1 0 auto' });

/** 제목 24/700 + 12 + 안내 16, 위 12 · 아래 24(`61:3484` · PC `2796:18719`) */
export const intro = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
  paddingTop: vars.space[3],
  paddingBottom: vars.space[5],
});
/** 안내 — 모바일 16/500, PC 16/400(`2796:18721`) */
export const introNote = style(desktopText('bodyLg'));

/** 묶음 셋이 사이 없이 이어진다(각 묶음 위아래 16 — `467:3309` · `467:3314` · `467:3317`) */
export const form = style({
  display: 'flex',
  flexDirection: 'column',
  width: '100%',
  paddingBottom: vars.space[4],
});

/** 이름 · 소개글 묶음 — 위 16 · 아래 8, 라벨 바로 아래 칸(DS `input field 2`) */
export const field = style({ padding: `${vars.space[4]} 0 ${vars.space[2]}` });

/** 연락처 묶음 — 제목 ↔ 줄 12(`467:3317` · PC `2791:3443`). `FormSection` 기본 10을 덮는다 */
export const contactSection = style({ selectors: { '&&': { gap: vars.space[3] } } });

/** 연락처 줄 · 오류 · [+ 추가] — 사이 12(`467:3317` · PC `2791:3443`) */
export const contacts = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[3],
});

/** 연락처 한 줄 — 유형 116 + 8 + 값(`467:3323` 간격 8 · `467:3324` 116) + ✕(여러 줄일 때) */
const contactRow = style({ display: 'flex', alignItems: 'flex-start', gap: vars.space[2] });
/** DS 컴포넌트에 붙는 클래스는 `'&&'`로 세기를 올린다 — CSS 청크 순서와 상관없이 DS 기본값을 덮게 */
const contactType = style({ selectors: { '&&': { flex: '0 0 116px' } } });
/** 값 칸 — 남은 폭(PC 788, ✕가 있으면 760 — `2791:3497` · `2791:3450`) */
const contactValue = style({ selectors: { '&&': { flex: 1, minWidth: 0 } } });
/**
 * ✕ — 누르는 칸 44, 그림 20(`2769:100893` · PC `2791:3451`) 자리에 맞춰 좌우 −12. 칸 높이 42 가운데에 오고 줄이 늘지 않게 위아래 −1
 */
const removeButton = style({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  width: 44,
  height: 44,
  margin: '-1px -12px',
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

export const add = style({ alignSelf: 'flex-start' });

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
/** 버튼 글자 18/500(`467:3334` · PC `2788:18167` — Button Large, #813) */
globalStyle(`${bottom} button[type='submit']`, {
  fontSize: LABEL.size,
  fontWeight: LABEL.weight,
  lineHeight: LABEL.lineHeight,
  letterSpacing: LABEL.letterSpacing,
});
