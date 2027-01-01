/**
 * 좁은 토스트(342 · 모바일 좌우 24) 표시 — 이 표시가 보이는 화면에 있으면 토스트 폭이 DS 358 대신 342가 된다(`Toast.css.ts`).
 * 호스트 홈 Ready 프레임(`1522:35609`)이 DS `Toast popup` 358을 342로 덮어썼다(R1). 멤버 화면은 Design Sync #568(2026-12-20)로 358.
 * 판정은 `activeMarker`로 — 숨은 Activity 화면의 표시는 빼고 본다(patterns §6). CSS 파일에서도 읽으므로 React를 import하지 않는다.
 */
export const TOAST_NARROW_ATTR = 'data-toast-narrow';

/** 모바일 토스트 자리 표시(`ToastBottomArea`) — 값은 화면 아래에서 토스트까지 px */
export const TOAST_BOTTOM_ATTR = 'data-toast-bottom';

/** 예매자 관리 50(`1060:20297`) · 공연 만들기 호스트 고르기 97(`2331:55767`) · 멤버 106(`1422:1164`) ·
 * 체크아웃 104(고정 하단 버튼 줄 88 위 16 — 디자인 없음, 2026-12-27 🤖) · 공연 상세 · 주문상세 105(하단 바 89 위 16) · 티켓을 고른 공연 상세 290(고른 티켓 줄 185까지) ·
 * 주문 선택 바 110(바 94 위 16) · 호스팅 저장 바 144(`EditorBottomBar` · 티켓 폼 128 위 16 — 알림이 [저장하기]를 덮던 것, #803 🤖. 상세 정보 Ready `1336:1131`의 50도 바를 덮어 쓰지 않는다).
 * 둘 이상 보이면 뒤(큰 값)가 이긴다 */
export const TOAST_BOTTOMS = [50, 97, 104, 105, 106, 110, 144, 290] as const;
