import { style } from '@vanilla-extract/css';

import { media } from '@/ui/theme/breakpoints';
import { vars } from '@/ui/theme/tokens.css';

/**
 * 호스트 만들기 화면 틀(GUI `61:3484`). 폼 모양은 `shared/ui/CreateHostForm.css.ts`.
 * 아래 `contact*` · `removeButton` · `contacts` · `legend` · `addButton`은 호스트 설정(`HostSettingsView`)이 쓰는 연락처 줄 모양이라 그대로 둔다.
 */
/** 화면 본문 랜드마크(`main`). 셸 본문의 세로 흐름을 그대로 잇는다(P14 접근성) */
export const page = style({ display: 'flex', flexDirection: 'column', flex: '1 0 auto' });

/**
 * ← 줄 — 모바일은 셸 본문 좌우 24를 되돌려 화면 폭(← 가 화면 끝에서 16 · DS Top app bar 그대로).
 * PC는 셸 상단 바에 바로 붙는 Top app bar 64(`2331:55321` — ← 아이콘 틀 x264 = 글자 왼쪽 끝)
 */
export const headerRow = style({
  marginLeft: -24,
  marginRight: -24,
  // PC ← 줄 → 제목 44(`2331:55322` 위 12 + `2796:18719` 위 32) — 12는 폼 머리가 갖고 있다
  '@media': { [media.desktop]: { marginRight: 0, marginBottom: vars.space[6] } },
});

/** 호스트 설정이 쓰는 폼 틀(설정 css가 덮는다) */
export const form = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[6],
  width: '100%',
  maxWidth: 600,
  paddingBottom: vars.space[6],
  '@media': { [media.desktop]: { paddingTop: vars.space[5] } },
});

export const contactRow = style({
  display: 'flex',
  alignItems: 'flex-start',
  gap: vars.space[2],
});

/** 유형 드롭다운(와이어 `495:14815` 왼쪽 칸 — 오른쪽 입력보다 좁다) */
/** DS 컴포넌트에 붙는 클래스는 `'&&'`로 세기를 올린다 — CSS 청크 순서와 상관없이 DS 기본값을 덮게(`ContactRows` · 옵션 칸) */
export const contactType = style({ selectors: { '&&': { flex: '0 0 128px' } } });

export const contactValue = style({ selectors: { '&&': { flex: 1, minWidth: 0 } } });

export const removeButton = style({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  width: 44,
  height: 44,
  padding: 0,
  border: 'none',
  borderRadius: vars.radius.full,
  background: 'transparent',
  color: vars.color.text.primaryLabel,
  cursor: 'pointer',
  selectors: {
    '&:hover': { background: vars.color.surface.container },
  },
});

/** `ContactRows` 줄 모양 — 호스트 설정도 같은 것을 쓴다 */
export const contactClasses = {
  row: contactRow,
  type: contactType,
  value: contactValue,
  remove: removeButton,
};

export const contacts = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space[2],
  margin: 0,
  padding: 0,
  border: 'none',
  minWidth: 0,
});

/** 제목 ↔ 안내 4(GUI `1452:40563` · `1496:12765`) — `legend`는 fieldset의 flex 간격을 받지 않아 여백으로 준다 */
export const legend = style({ padding: `0 0 ${vars.space[1]}` });

export const addButton = style({ alignSelf: 'flex-start' });
