import { isOnLoginRoundTrip } from '@/features/shared/auth/model/login-round-trip';

import { parseCheckInToken } from './check-in-params';

/**
 * 셀프 체크인 토큰 보호(보안 전수 검토 L7) — 호스트 초대 링크(`host-invitation/model/invite-token.ts`)와 같은 방식.
 * 공연마다 고정된 값이라 주소에 남으면 현장 밖에서 자기 티켓을 입장 처리할 수 있다.
 *
 * - 진입 직후 주소를 `/check-in`으로 바꾼다 — 기록 · 로그인 `redirect` · Referer에 토큰이 없다
 * - 토큰은 화면 메모리에만 둔다. 로그인이 필요할 수 있는 동안만 탭 저장소에 두고, 세션이 확정되면 지운다. 로그인을 그만두고 다른 화면으로
 *   가도 지운다(`InviteTokenReset`)
 */
export const CHECK_IN_PATH = '/check-in';

const STORAGE_KEY = 'dd:checkInToken';

function storage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

/** 로그인하고 돌아올 때까지 둔다 */
export function keepCheckInToken(token: string) {
  try {
    storage()?.setItem(STORAGE_KEY, token);
  } catch {
    // 막힌 저장소 — 로그인하고 돌아오면 QR을 다시 찍는다
  }
}

/** 꺼내면서 지운다 */
export function takeCheckInToken(): string | null {
  try {
    const s = storage();
    const token = s?.getItem(STORAGE_KEY) ?? undefined;
    s?.removeItem(STORAGE_KEY);
    return parseCheckInToken(token);
  } catch {
    return null;
  }
}

/** 로그인을 그만두고 다른 화면으로 갔으면 남은 토큰을 지운다 */
export function dropCheckInTokenOutsideLogin(pathname: string, search: string) {
  if (!isOnLoginRoundTrip(CHECK_IN_PATH, pathname, search)) takeCheckInToken();
}

/** 주소의 쿼리를 지운다. 지울 것이 있었으면 true — 로그인에서 돌아온 것이 아니라 링크로 들어왔다 */
export function stripCheckInTokenFromUrl(): boolean {
  if (window.location.search === '') return false;
  window.history.replaceState(null, '', CHECK_IN_PATH);
  return true;
}
