import { startSession } from '@/api/session-flag';

import { browserLocation } from './browser-location';
import { clearLoginRedirect, readLoginRedirect } from './login-redirect';

/** 맨 위 기록이 오버레이 항목(`useCloseOnBack`이 같은 주소로 넣은 `ddOverlay`)인지 */
const overlayOnTop = () =>
  (window.history.state as { ddOverlay?: unknown } | null)?.ddOverlay != null;

/**
 * 맨 위의 오버레이 기록을 뒤로 소비하고 popstate까지 기다린다. `useCloseOnBack().release()`와 같은 방식 —
 * popstate가 오지 않는 환경에서 멈추지 않게 1초 뒤에는 그냥 넘어간다
 */
function leaveOverlayEntry(): Promise<void> {
  return new Promise((resolve) => {
    const done = () => {
      window.removeEventListener('popstate', done);
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(done, 1000);
    window.addEventListener('popstate', done);
    window.history.back();
  });
}

/** `finishLogin`이 오버레이 기록을 뒤로 소비하는 중인지 — 그 popstate는 사용자의 뒤로가기가 아니다(`RegisterOverlay`) */
let leavingOverlay = false;
export const isLeavingAfterLogin = () => leavingOverlay;

/**
 * 로그인·가입 성공(두둥 토큰 쿠키가 세팅됨). `dd:session`을 새 값으로 세우고 돌아올 곳으로 **하드 이동**한다 —
 * 익명으로 캐시된 GM-1(`null`)·viewer 쿼리가 남지 않게(tech-decisions §4 인증 표 "로그인 콜백").
 * 새 값이라 다른 탭은 `storage` 이벤트로 "다른 세션"을 알고 다시 그린다.
 *
 * `assign`이 아니라 `replace`다: 콜백 주소(이미 쓴 인가 코드)가 기록에 남으면 뒤로가기가 코드를 다시 교환하다 실패한다.
 * 가입 오버레이가 열려 있으면 그 오버레이가 넣은 기록(같은 콜백 주소)이 맨 위라, 그것만 바꾸면 아래 콜백 항목이 남아
 * 뒤로가기가 가입 창을 다시 연다(직접 써 보기 2026-12-19) — 오버레이 기록을 먼저 소비하고 콜백 항목을 바꾼다.
 * 가입 창은 이 popstate를 그만두기로 받지 않는다(`isLeavingAfterLogin` — `RegisterOverlay`).
 */
export function finishLogin() {
  const to = readLoginRedirect();
  startSession();
  clearLoginRedirect();
  if (!overlayOnTop()) {
    browserLocation.replace(to);
    return;
  }
  leavingOverlay = true;
  void leaveOverlayEntry().then(() => {
    browserLocation.replace(to);
    leavingOverlay = false;
  });
}
