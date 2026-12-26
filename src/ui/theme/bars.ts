/**
 * 상단 바 높이 — PC `TopBar`(디자인 시스템 `Top bar_Host` 1440×58) · 모바일 `Header`(Top app bar 390×64).
 * 상단 바가 화면 위에 고정이라(fix-qa-1101, 사용자 요청 2026-11-01) 그 아래에 붙는 것(호스팅 공연 사이드바 · 공연 상세 PC 오른쪽 카드)과
 * 포커스·앵커 스크롤 여백(`scroll-padding-top`)이 이 값을 쓴다.
 */
export const TOP_BAR_HEIGHT = 58;
export const HEADER_HEIGHT = 64;

/**
 * 모바일 "화면 전체의 세로 가운데"(주문 완료 GUI `939:27829` · 로그인 `2386:24635` — 묶음 가운데 422 = 화면 844의 절반)에 두려면
 * 헤더 아래 본문에서 아래를 위보다 이만큼 더 비운다 — 헤더 64 + 시안의 상태 바 47(웹 화면에는 없다)
 */
export const MOBILE_SCREEN_CENTER_OFFSET = HEADER_HEIGHT + 47;

/**
 * 셸이 맨 위에 잡은 고정 바 자리 높이(이슈 #95). 셸 루트가 이 CSS 변수에 64/58을 넣는다 — "화면 높이를 채우는" 대기 화면
 * (`LoginGate` · `ScreenLoader fullScreen`)이 `100dvh - 이 값`만 채워 셸 안에서 바 높이만큼 넘치지 않게. 셸 밖(호스팅 게이트)은 0.
 */
export const SHELL_BAR_SPACE_VAR = '--shell-bar-space';

/**
 * 서비스 공지 상단 배너 높이(사용자 요청 2026-12-20 — 배너도 헤더 아래 고정). 배너(`NoticeBannerView`)가 그려지면 잰 높이를
 * `html`의 `NOTICE_BANNER_MEASURED_VAR`에 걸고, 닫거나 없으면 뗀다. 화면이 쓰는 값은 `NOTICE_BANNER_VAR` — `html`이
 * 잰 값을 옮겨 두고, 배너가 고정이 아닌 화면(모바일 `SHELL_IMMERSIVE_ATTR`)에서는 0으로 덮는다(global.css).
 * 고정 바 아래에 붙는 것(문서 `scroll-padding-top` · sticky `top` · `useStickyOffset`)은 바 높이에 이 값을 더한다 — `belowBars`.
 */
export const NOTICE_BANNER_MEASURED_VAR = '--notice-banner-measured';
export const NOTICE_BANNER_VAR = '--notice-banner-h';
export const NOTICE_BANNER_HEIGHT = `var(${NOTICE_BANNER_VAR}, 0px)`;

/** 고정 상단 바(px) + 공지 배너 높이 [+ 더할 값] — sticky `top` · `scroll-padding-top`용 */
export const belowBars = (barHeight: number, extra?: string) =>
  `calc(${barHeight}px + ${NOTICE_BANNER_HEIGHT}${extra ? ` + ${extra}` : ''})`;

/** 셸 안 "화면 높이를 채우는" 대기 화면 — 고정 바 자리와 고정 배너 자리(흐름 안)만큼 뺀다 */
export const FULL_SCREEN_MIN_HEIGHT = `calc(100dvh - var(${SHELL_BAR_SPACE_VAR}, 0px) - ${NOTICE_BANNER_HEIGHT})`;

/**
 * 페이지가 두는 "셸 상단 바 없이 화면 맨 위부터" 표시(모바일만 — 셸이 로고 헤더와 그 자리를 숨긴다, `shell.css`).
 * 전역 CSS(공지 배너 높이 0)도 읽어서 여기 둔다(ui 계층) — `shell.css`가 다시 내보낸다
 */
export const SHELL_IMMERSIVE_ATTR = 'data-shell-immersive';

/** 공지 배너 요소 표시 — 전역 CSS가 몰입 화면에서 고정을 푼다(global.css) */
export const NOTICE_BANNER_ATTR = 'data-notice-banner';
