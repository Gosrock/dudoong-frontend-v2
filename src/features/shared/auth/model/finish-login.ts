import { startSession } from '@/api/session-flag';
import { hasOverlayEntry, leaveOverlayEntry } from '@/ui/hooks/useCloseOnBack';
import { forgetOncePerTab, trackAfterReload } from '@/utils/analytics/gtag';

import { browserLocation } from './browser-location';
import { clearLoginRedirect, readLoginRedirect } from './login-redirect';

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
 * `event`는 GA로 보낼 이름 — 바로 하드 이동하므로 다음 화면이 보낸다.
 * 가입 창은 이 popstate를 그만두기로 받지 않는다(`isLeavingAfterLogin` — `RegisterOverlay`).
 */
export function finishLogin(event: 'login' | 'sign_up') {
  trackAfterReload(event, { method: 'kakao' });
  forgetOncePerTab('sign_up_start');
  const to = readLoginRedirect();
  startSession();
  clearLoginRedirect();
  if (!hasOverlayEntry()) {
    browserLocation.replace(to);
    return;
  }
  leavingOverlay = true;
  void leaveOverlayEntry().then(() => {
    browserLocation.replace(to);
    leavingOverlay = false;
  });
}
