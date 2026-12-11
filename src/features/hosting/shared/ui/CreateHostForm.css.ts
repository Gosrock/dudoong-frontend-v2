import { globalStyle, style } from '@vanilla-extract/css';

import { media } from '@/ui/theme/breakpoints';
import { vars } from '@/ui/theme/tokens.css';
import { typographySpecs } from '@/ui/theme/typography.css';

/**
 * 새 호스트 만들기 폼(GUI `61:3484`). 아래 고정 바가 화면 아래에 붙도록 남은 높이를 채운다.
 * PC는 Ready가 없다 — 폼이 1280까지 늘지 않게 600에서 멈춘다(와이어 때 값 그대로 🤖)
 */
export const root = style({ display: 'flex', flexDirection: 'column', flex: '1 0 auto' });

/** 제목 20/700 + 4 + 안내 14, 아래 24(`2260:55935` 간격 4 · 아래 24). 본문 위 12(`467:3301` 위 12) */
export const intro = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[1],
  paddingTop: vars.space[3],
  paddingBottom: vars.space[5],
});

/** 묶음 셋이 사이 없이 이어진다(각 묶음 위아래 16 — `467:3309` · `467:3314` · `467:3317`) */
export const form = style({
  display: 'flex',
  flexDirection: 'column',
  width: '100%',
  maxWidth: 600,
  paddingBottom: vars.space[4],
});

/** 이름 · 소개글 묶음 — 위아래 16. 라벨 ↔ 칸은 DS Input 머리(8 — GUI 10은 토큰에 없어 Input 기본값) */
export const field = style({ padding: `${vars.space[4]} 0` });

/** 연락처 줄 · 오류 · [+ 연락처 추가] — 사이 10(`FormSection` 제목 ↔ 칸과 같은 값) */
export const contacts = style({ display: 'flex', flexDirection: 'column', gap: 10 });

/** 연락처 한 줄 — 유형 116 + 8 + 값(`467:3323` 간격 8 · `467:3324` 116) + ✕(여러 줄일 때) */
const contactRow = style({ display: 'flex', alignItems: 'flex-start', gap: vars.space[2] });
/** DS 컴포넌트에 붙는 클래스는 `'&&'`로 세기를 올린다 — CSS 청크 순서와 상관없이 DS 기본값을 덮게 */
const contactType = style({ selectors: { '&&': { flex: '0 0 116px' } } });
const contactValue = style({ selectors: { '&&': { flex: 1, minWidth: 0 } } });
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
  color: vars.color.text.secondaryLabel,
  cursor: 'pointer',
  selectors: { '&:hover': { background: vars.color.surface.container } },
});

export const contactClasses = {
  row: contactRow,
  type: contactType,
  value: contactValue,
  remove: removeButton,
};

export const addButton = style({ alignSelf: 'flex-start' });

/** [+ 연락처 추가] 아이콘 16(DS Button small 아이콘 자리) — 코드 아이콘은 24 그림이라 줄여 그린다 */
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

const LABEL = typographySpecs.labelLgEmphasized;
/** 버튼 글자 16/700(`I467:3334;206:4962`) — 바 기본(Button md 14)보다 크다 */
globalStyle(`${bottom} button[type='submit']`, {
  fontSize: LABEL.size,
  fontWeight: LABEL.weight,
  lineHeight: LABEL.lineHeight,
  letterSpacing: LABEL.letterSpacing,
});
