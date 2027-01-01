import { globalStyle, style } from '@vanilla-extract/css';

import { control, header as fieldHeader } from '@/ui/components/Input/Input.css';
import { media } from '@/ui/theme/breakpoints';
import { textOf } from '@/ui/theme/text-style';
import { vars } from '@/ui/theme/tokens.css';
import { typographySpecs } from '@/ui/theme/typography.css';

import { contactType, contactValue, removeButton } from './CreateHostView.css';

/**
 * 호스트 홈 설정(GUI `1452:40541`) — 모바일은 상단 바 · 하단 [저장] 바가 화면 폭 가득이다(셸 본문 좌우 24를 되돌림 — ← 가 화면 끝에서 16,
 * [저장]은 좌우 24). PC는 그대로
 */
export const bleed = style({
  marginLeft: -24,
  marginRight: -24,
  '@media': { [media.desktop]: { marginLeft: 0, marginRight: 0 } },
});

/**
 * 제목 줄(DS Top app bar `1452:40548`). PC는 셸 상단 바 아래 20(`1496:12747` 위 20 → `1496:12750` y78) — 토큰 스케일(16 · 24)에 없는 Figma 값
 */
export const headerRow = style([
  bleed,
  // FIGMA-CUSTOM: PC 위 20(`1496:12747` p20) — 멤버 머리 줄(`HostMembers.css` `header`)과 같은 값
  { '@media': { [media.desktop]: { marginTop: 20 } } },
]);

/**
 * PC 제목 줄 안쪽 — ← 칸(40)이 960 칸 왼쪽 끝에 붙는다(`1496:12750` 왼쪽 여백 0 · ← x248 · 제목 x296). 모바일은 DS 그대로(← x24 · 제목 x72).
 * DS 아이콘 버튼이 바깥 −8로 그려지므로 왼쪽 8을 둔다
 */
export const header = style({
  '@media': {
    [media.desktop]: { selectors: { '&&': { paddingLeft: vars.space[2], paddingRight: 0 } } },
  },
});

/**
 * PC 본문 — 가운데 960(GUI `1496:12747` 안쪽 240 · `1496:12748` 960, Design Sync #294). 제목 줄(DS Top app bar)도 이 칸 안이다.
 * 1024~1279는 셸 여백 안에서 줄어든다
 */
export const column = style({
  '@media': {
    [media.desktop]: { width: '100%', maxWidth: 960, marginLeft: 'auto', marginRight: 'auto' },
  },
});

/**
 * 폼 — 제목 줄 → 첫 라벨 40(본문 위 24 + 묶음 위 16, GUI `1452:40549` · `1452:40551`), 마지막 묶음 → 삭제 선 40(아래 16 + 24).
 * 묶음 사이 모바일 24(아래 8 + 위 16 — `1452:40541`, 연락처 ↔ 이미지만 32 — `images`), PC는 32에 사이 8을 더해 40(`1496:12752` 간격 8) —
 * 글자 줄 상자가 Figma(정수로 반올림)보다 묶음마다 0.8 커서 39.2로 두어 뒤쪽 묶음이 밀리지 않게 한다. PC 칸은 960 가득(`1496:12758`)
 */
export const form = style({
  selectors: {
    '&&': {
      paddingTop: `calc(${vars.space[5]} + ${vars.space[4]})`,
      paddingBottom: `calc(${vars.space[5]} + ${vars.space[4]})`,
      gap: vars.space[5],
    },
  },
  '@media': {
    [media.desktop]: {
      selectors: {
        '&&': { maxWidth: 'none', gap: 39.2 },
      },
    },
  },
});

/**
 * PC 라벨 ↔ 칸 12(GUI `1496:12753`, Design Sync #510). DS Input 머리 기본은 8. 모바일 밑줄 칸은 라벨 바로 아래(0 — `1452:40541`)라 `look`이 정한다
 */
globalStyle(`${form} ${fieldHeader}`, {
  '@media': { [media.desktop]: { marginBottom: vars.space[3] } },
});

/** 묶음 제목(연락처 · 프로필 · 커버) — 모바일은 밑줄 칸 라벨과 같은 14/500(`1452:40541`), PC는 라벨 기본 18/700 */
export const sectionLabel = style({
  '@media': { [media.belowDesktop]: { selectors: { '&&': textOf('labelMd') } } },
});
export const requiredMark = style({
  '@media': { [media.belowDesktop]: { selectors: { '&&': textOf('headingSmEmphasized') } } },
});
/** 모바일 제목 ↔ 연락처 줄 12 — 안내 줄이 제목 안에 있다(`1452:40541`). `legend`는 flex 간격을 받지 않아 여백으로 */
export const legend = style({
  '@media': {
    [media.belowDesktop]: { selectors: { '&&': { paddingBottom: vars.space[3] } } },
  },
});

/** 프로필 · 커버 한 묶음 — 사이 40 · 위 32(묶음 24 + 8), PC 24(GUI "호스트 이미지" `1452:40573` · `1496:12775`) */
export const images = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[7],
  marginTop: vars.space[2],
  '@media': { [media.desktop]: { gap: vars.space[5], marginTop: 0 } },
});

/** [+ 문의처 추가] 아이콘 — DS Button small 아이콘 자리 16(`1452:40572` ic 16). 코드 아이콘은 24 그림이라 줄여 그린다 */
export const addIcon = style({ width: 16, height: 16 });

/**
 * 연락처 — 유형 116 + 8 + 값 + 8 + ✕ 24(모바일 116 · 186 — `1478:9437`, PC 116 · 358 = 514 — `1586:15641`, Design Sync #312).
 * 안내 · 줄 · [문의처 추가] 사이 12 — 모바일 · PC 모두(`1452:40563` · `1586:15537` 간격 12, Design Sync #510 — 옛 PC 10 · 모바일 8).
 * ✕는 누르는 칸 44를 두고 좌우 −10으로 그림 24 자리에 맞춘다(모바일은 그림 20 · 줄 42라 좌우 −12 · 위아래 −1)
 */
export const contacts = style({
  selectors: { '&&': { gap: vars.space[3] } },
  '@media': { [media.desktop]: { maxWidth: 116 + 8 + 358 + 8 + 24 } },
});
globalStyle(`${contacts} ${contactType}${contactType}`, { flexBasis: 116 });
// 값 칸 358 고정 — ✕가 없는 한 줄(연락처 1개 · `1496:12771`)도 358
globalStyle(`${contacts} ${contactValue}${contactValue}`, {
  '@media': { [media.desktop]: { flex: '0 1 358px' } },
});
globalStyle(`${contacts} ${removeButton}`, {
  margin: '-1px -12px',
  '@media': { [media.desktop]: { margin: '0 -10px' } },
});

// FIGMA-CUSTOM: 모바일 연락처 값(gui 1452:40541 · 1478:9437 "input Field 3")이 DS 글자 20을 16/500으로 덮어씀 → 커스텀 HostSettingsView.css.ts
const contactControl = `${contacts} ${contactValue}${contactValue} ${control}`;
globalStyle(contactControl, {
  '@media': { [media.belowDesktop]: textOf('headingSm') },
});
globalStyle(`${contactControl}::placeholder`, {
  '@media': { [media.belowDesktop]: { fontWeight: 500, letterSpacing: '-0.04em' } },
});

/**
 * 하단 바 자리 — 바(sticky)가 화면 아래에 붙도록 남은 높이 끝에 둔다. PC는 바 배경 · 위 테두리가 화면 폭 가득이다
 * (`1584:19829` 1440×105 — 버튼은 가운데 960 칸 오른쪽 끝, #311). 칸 밖으로는 `border-image` outset으로 칠한다(가로 스크롤 없음)
 */
export const bottom = style([
  bleed,
  {
    position: 'sticky',
    bottom: 0,
    marginTop: 'auto',
    '@media': {
      [media.desktop]: {
        borderImage: `linear-gradient(to bottom, ${vars.color.surface.defaultBorder} 1px, ${vars.color.background.normal} 1px) fill 0 / 0 / 0 100vw`,
      },
    },
  },
]);

/**
 * PC 바 안 좌우 여백 0 — [저장하기] 오른쪽 끝이 960 칸 끝(`1584:19829` 좌우 240 = 칸 밖). 위아래 24는 바 기본값 그대로.
 * 세기를 올린다(`.bottom.bottom > *`) — 바 기본 여백(`EditorParts.css` `bottomBar`)과 같은 세기면 CSS 청크 순서에 따라 진다
 */
globalStyle(`${bottom}${bottom} > *`, {
  '@media': { [media.desktop]: { paddingLeft: 0, paddingRight: 0 } },
});

const SAVE_LABEL = typographySpecs.headingMd2Medium;
/**
 * [저장] · [저장하기] 글자 `Heading/md2 - medium` 18/500(GUI `1452:40543` · `1584:19831` — Button Large, #813). PC도 Large라 바 기본(PC medium 16)보다 크다.
 * 화면 css로 덮는다(`EditorBottomBar`는 기본 정보 · 상세 정보와 같이 쓴다)
 */
globalStyle(`${bottom} button[type='submit']`, {
  fontSize: SAVE_LABEL.size,
  fontWeight: SAVE_LABEL.weight,
  lineHeight: SAVE_LABEL.lineHeight,
  letterSpacing: SAVE_LABEL.letterSpacing,
});

/**
 * "호스트 삭제하기" 영역(`741:31204`) — 위 1px 선(모바일은 화면 폭 가득, PC는 960 칸 — `1556:15836`) 아래 빨간 글자 버튼.
 * FIGMA-CUSTOM: 화면이 직접 그린 글자 버튼(DS Button에 글자만 있는 Warning 변형이 없다) → 커스텀 HostSettingsView.css.ts
 */
export const deleteSection = style([
  bleed,
  {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    // 버튼 ↔ 막힘 사유 4(GUI `2429:15910` · PC `2429:16009` gap 4 — Design Sync #567)
    gap: vars.space[1],
    // 위아래 24(GUI `1452:40601` p24)
    padding: `${vars.space[5]} 24px`,
    borderTop: `1px solid ${vars.color.surface.defaultBorder}`,
    '@media': {
      // FIGMA-CUSTOM: PC는 위 선에서 저장 바까지 157(gui 1496:12683 · 2429:15957 — y1240 → 1397, 사유가 있어도 같다)
      // 위 23 — 위 선 1을 더해 선 → 글자 24(1496:12794). Figma 선은 바로 위 칸의 안쪽에 있다
      [media.desktop]: {
        boxSizing: 'border-box',
        minHeight: 157,
        paddingTop: 23,
        paddingLeft: 0,
        paddingRight: 0,
      },
    },
  },
]);

export const deleteButton = style({
  display: 'flex',
  padding: 0,
  border: 0,
  background: 'none',
  color: vars.color.text.dangerLabel,
  cursor: 'pointer',
  selectors: {
    '&:disabled': { cursor: 'not-allowed', color: vars.color.interaction.disabledText },
    '&:focus-visible': { outline: `2px solid ${vars.color.brand.primary}`, outlineOffset: 2 },
  },
});
