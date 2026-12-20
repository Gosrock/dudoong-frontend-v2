/**
 * 좁은 토스트(342 · 모바일 좌우 24) 표시 — 이 표시가 보이는 화면에 있으면 토스트 폭이 DS 358 대신 342가 된다(`Toast.css.ts`).
 * 호스트 홈 Ready 프레임(`1522:35609`)이 DS `Toast popup` 358을 342로 덮어썼다(R1). 멤버 화면은 Design Sync #568(2026-12-20)로 358.
 * 판정은 `activeMarker`로 — 숨은 Activity 화면의 표시는 빼고 본다(patterns §6). CSS 파일에서도 읽으므로 React를 import하지 않는다.
 */
export const TOAST_NARROW_ATTR = 'data-toast-narrow';
