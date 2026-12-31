import type { QueryClient } from '@tanstack/react-query';

import { clearSessionFlag } from '@/api/session-flag';

import { browserLocation } from './browser-location';
import { heldSessionLostContext, type SessionLostContext } from './expired-notice';
import { expiredHref } from './login-href';
import { isInProtectedArea } from './protected-area';

/**
 * 세션 상실(`onSessionLost`, tech-decisions §4 인증 표). `src/api`가 한 번만 부르고, 체크아웃이 주문 요청의 401에서 한 번 더 부른다(아래 `context`) — 여러 번 불려도 되는 일만 둔다.
 * 캐시 비우기 → `dd:session` 제거 → 보호 영역이면 `/login/expired?redirect=…`, 그 밖이면 같은 주소를 익명으로 다시 그린다.
 * 토스트·에러 화면은 없다(`SessionLostError`는 전역 onError·AsyncBoundary·게이트가 거른다).
 *
 * `context`: 만료 화면에 더할 안내(#783). 주지 않으면 화면이 걸어 둔 것(`holdSessionLostContext`). 주문 요청 자신이 401이면 체크아웃이
 * 결과를 알고 **한 번 더** 부른다 — 같은 틱이라 앞의 이동은 시작하기 전에 바뀐다
 */
export function handleSessionLost(
  queryClient: QueryClient,
  context: SessionLostContext | null = heldSessionLostContext(),
) {
  const here = browserLocation.currentPath();
  queryClient.clear();
  clearSessionFlag();
  if (isInProtectedArea())
    browserLocation.assign(expiredHref(context?.returnTo ?? here, context?.notice));
  else browserLocation.reload();
}
