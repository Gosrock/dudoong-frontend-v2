import { style } from '@vanilla-extract/css';

import { NOTICE_BANNER_HEIGHT, SHELL_BAR_SPACE_VAR } from '@/ui/theme/bars';
import { vars } from '@/ui/theme/tokens.css';

/**
 * 배너 자리(흐름 안 — 서버 HTML에도 있다, 처음엔 높이 0). 배너가 고정이라(아래 `bar`) 본문이 배너 밑에 가려지지 않게
 * 잰 배너 높이(`NOTICE_BANNER_HEIGHT`)만큼 자리를 잡는다. 배너가 흐름 안인 화면(모바일 몰입 화면)에서는 변수가 0이고 배너 자체가 자리를 차지한다.
 */
export const slot = style({ flexShrink: 0, minHeight: NOTICE_BANNER_HEIGHT });

/**
 * 상단 배너 — 디자인 없음(design-requests Q44). DS 토큰만: 배경 `surface/container`, 아래 선 `surface/default-border`,
 * 높이 48(아이콘 24 · 아이콘 버튼 40 + 여백). 좌우 여백은 `Container`(본문과 같은 줄에 글자가 선다).
 */
export const bar = style({
  // 헤더 바로 아래에 고정(사용자 요청 2026-12-20 — 스크롤 영역에 포함하지 않는다). 바와 같은 이유로 sticky가 아닌 fixed(이슈 #95 —
  // 고무줄 오버스크롤에 같이 밀리지 않게). 오른쪽 끝은 바(`fixedBar`)처럼 오버레이 스크롤바 여백만큼 뺀다.
  // 모바일 몰입 화면에서는 흐름 안(global.css — `NOTICE_BANNER_ATTR`)
  position: 'fixed',
  top: `var(${SHELL_BAR_SPACE_VAR}, 0px)`,
  left: 0,
  right: 'var(--removed-body-scroll-bar-size, 0px)',
  zIndex: vars.zIndex.header,
  background: vars.color.surface.container,
  borderBottom: `1px solid ${vars.color.surface.defaultBorder}`,
});

export const inner = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[2],
  minHeight: 48,
});

export const link = style({
  display: 'flex',
  alignItems: 'center',
  gap: vars.space[2],
  flex: 1,
  minWidth: 0,
  color: vars.color.text.primary,
  textDecoration: 'none',
  selectors: { '&:hover': { textDecoration: 'underline' } },
});

export const icon = style({ display: 'flex', flexShrink: 0, color: vars.color.text.brandLabel });

export const text = style({ minWidth: 0 });

/** HeaderIconButton의 음수 여백(-8)을 오른쪽 끝에서만 남긴다 — 글자와 겹치지 않게 */
export const close = style({ margin: '0 -8px 0 0' });
