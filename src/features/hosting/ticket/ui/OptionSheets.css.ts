import { globalStyle, style } from '@vanilla-extract/css';

import { sprinkles } from '@/ui/theme/sprinkles.css';
import { vars } from '@/ui/theme/tokens.css';

/** 시트 본문 — 칸 묶음 사이 24(GUI `932:1567` 간격 24) */
export const body = style({ display: 'flex', flexDirection: 'column', gap: vars.space[5] });

/** 옵션 고르기 — 목록 → [새 옵션 직접 만들기] 8(GUI `931:1314` 옵션 목록 간격 8 — O24) */
export const pickBody = style({ display: 'flex', flexDirection: 'column', gap: vars.space[2] });

/** 옵션 고르기 목록 — 항목 사이 8 */
export const pickList = style([
  sprinkles({ listStyle: 'none' }),
  {
    display: 'flex',
    flexDirection: 'column',
    gap: vars.space[2],
    margin: 0,
    padding: 0,
  },
]);

/**
 * 옵션 고르기 항목 — GUI 로컬 컴포넌트 `옵션 선택 항목`(`931:1323`): 342×72 · 패딩 12 16 · 간격 12 · 모서리 8 ·
 * 테두리 `surface/default-border`, 고르면 테두리 `brand/primary` + 배경 `brand/primary-subtle`(`931:1356`).
 * 이미 붙은 옵션은 고른 모양 + 항목 전체 불투명도 0.4(`940:13011` — `옵션 선택 항목` 선택=true · 불투명도 40%)
 */
export const pickItem = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[3],
  minHeight: 72,
  padding: `${vars.space[3]} ${vars.space[4]}`,
  border: `1px solid ${vars.color.surface.defaultBorder}`,
  borderRadius: vars.radius[2],
  background: vars.color.background.normal,
  cursor: 'pointer',
  selectors: {
    '&[data-selected="true"]': {
      borderColor: vars.color.brand.primary,
      background: vars.color.brand.primarySubtle,
    },
    '&[data-disabled="true"]': { cursor: 'not-allowed' },
    '&[data-attached="true"]': { opacity: 0.4 },
  },
});

// FIGMA-CUSTOM: 이미 붙은 옵션 체크 상자(gui 940:13011 · 956:3525 "옵션 선택 항목" 안 DS 체크박스 checked · default를 항목째 0.4) 커스텀 → 이 화면 css로 disabled 색 대신 켜짐 색. DS 후보(Checkbox "고를 수 없음 · 켜짐")
/**
 * 이미 붙은 옵션의 체크 상자 — Figma는 DS 체크박스 `checked=true · Status=default`(검정 채움 + 흰 체크)를 항목째 0.4로 흐린다
 * (`940:13011` · `956:3525` — 회색 채움 + 흰 체크로 보임). 고를 수 없어 `disabled`는 두지만 DS disabled 색(`interaction/disabled`)
 * 대신 켜짐 색을 쓴다(Ready 전수조사 2026-12-06 B #5 ② — DS 체크박스 변형이 아니라 이 항목만의 모양이라 `src/ui`는 그대로)
 */
export const attachedCheck = style({
  selectors: {
    '&&:disabled[data-state="checked"]': {
      borderColor: vars.color.text.primaryLabel,
      background: vars.color.text.primaryLabel,
    },
  },
});

/**
 * [새 옵션 직접 만들기] — DS Button Secondary medium 꽉 찬 폭(`940:13043`): "+"(18 · 검정)는 왼쪽 끝(안쪽 16), 글자는 남은 칸 가운데.
 * FIGMA-CUSTOM: Figma 인스턴스는 글자 칸이 늘어나(287) 아이콘만 왼쪽에 붙는다 — 공용 Button은 아이콘 + 글자를 가운데 묶어
 * 이 버튼만 아이콘을 왼쪽 안쪽에 둔다(Ready 전수조사 2026-12-06 B #5 ①)
 */
export const createButton = style({ selectors: { '&&': { position: 'relative' } } });
globalStyle(`${createButton} > :first-child`, {
  position: 'absolute',
  left: vars.space[4],
  top: '50%',
  transform: 'translateY(-50%)',
  width: 18,
  height: 18,
  color: vars.color.text.primary,
});
globalStyle(`${createButton}:disabled > :first-child`, { color: 'inherit' });

export const pickText = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[1],
  minWidth: 0,
});

/**
 * 옵션 칸 묶음 — 묶음 사이 24 · 앞뒤 여백 없음(GUI `932:1567` 간격 24 · `943:2200`), 제목 ↔ 칸 12. 응답 형식 → 가격 추가는
 * 토글 칸의 위 16이 더해져 40, 마지막 칸 → 버튼은 시트의 24만(`932:1621` · `956:3908`)
 */
export const fields = style({ display: 'flex', flexDirection: 'column', gap: vars.space[5] });
export const field = style({ selectors: { '&&': { gap: vars.space[3], padding: 0 } } });

/** 시트 머리 ← + 제목(`932:1570`) — 줄 높이 24(인라인이면 제목 글자 줄이 30으로 커진다) */
export const titleRow = style({ display: 'flex', alignItems: 'center', gap: vars.space[2] });

export const backButton = style({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 24,
  height: 24,
  padding: 0,
  border: 'none',
  background: 'transparent',
  color: 'inherit',
  cursor: 'pointer',
});

/** DS 컴포넌트에 붙는 클래스는 `'&&'`로 세기를 올린다 — CSS 청크 순서와 상관없이 DS 기본값을 덮게(`ContactRows` · 옵션 칸) */
export const radios = style({ selectors: { '&&': { display: 'flex', gap: 34 } } });

/** [✎ 수정] 75×32 — 연필 16(DS 24를 줄여 씀 — `943:2390`)은 왼쪽 안쪽 12, 글자는 남은 칸 가운데 */
export const editIcon = style({ width: 16, height: 16, flexShrink: 0 });
export const editLabel = style({ flex: '1 1 auto', textAlign: 'center' });

/** 금액 칸 195(GUI `943:2265`) */
export const price = style({ selectors: { '&&': { maxWidth: 195 } } });

/** 상세 맨 아래 [옵션 삭제] — 버튼 ↔ 이유 4(GUI `2450:10004` · `2450:10006`) */
export const removeRow = style({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'flex-start',
  gap: vars.space[1],
});

export const removeButton = style({
  padding: 0,
  border: 0,
  background: 'none',
  color: vars.color.text.dangerLabel,
  cursor: 'pointer',
  borderRadius: vars.radius[1],
  selectors: {
    '&:hover:not(:disabled)': { textDecoration: 'underline' },
    '&:focus-visible': { outline: `2px solid ${vars.color.brand.primary}`, outlineOffset: 2 },
    '&:disabled': { color: vars.color.interaction.inactive, cursor: 'not-allowed' },
  },
});
