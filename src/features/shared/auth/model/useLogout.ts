'use client';

import { type QueryClient, useIsMutating, useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef, useState } from 'react';

import { requestLogout } from '@/api/auth/calls';
import { isApiError } from '@/api/errors';
import { handleError } from '@/api/handle-error';
import { clearSessionFlag } from '@/api/session-flag';
import { log } from '@/utils/log';

import { browserLocation } from './browser-location';

/**
 * 로그아웃. **서버가 쿠키를 지웠을 때만** 로컬을 정리하고 하드 이동한다(tech-decisions §4 인증 표, 보안 점검 2026-12-23).
 * 세션은 `dd:session`이 아니라 GM-1(쿠키)이 정한다 — 요청이 실패했는데 표시만 지우면 로그아웃된 것처럼 보이다가 다음 GM-1이
 * 다시 로그인으로 만든다(공용 기기에서 다음 사람이 앞사람 계정). 실패는 그대로 던진다.
 * 백엔드 로그아웃은 `permitAll`이라 만료·잘못된 액세스 쿠키가 실려 있어도 항상 200 + 쿠키 삭제다(#793, fe423ed4 `AuthController.logoutUser`)
 * — 실패는 5xx·429·네트워크뿐이고 다시 부르면 된다. 다른 탭은 `storage` 이벤트로 따라온다.
 */
async function requestAndClear(queryClient: QueryClient) {
  try {
    await requestLogout();
  } catch (e) {
    log('warn', 'auth.logout_failed', isApiError(e) ? { status: e.status, code: e.code } : {});
    throw e;
  }
  queryClient.clear();
  clearSessionFlag();
}

/** 로그아웃 뒤 하드 이동 */
export const leaveAfterLogout = () => browserLocation.assign('/');

/**
 * 로그아웃 버튼용. 진행 중인 변경이 있으면 `disabled` — 하드 이동이 진행 중인 POST(주문 생성 등)를 끊지 않게.
 * `logout()`은 실패하면 공용 토스트를 띄우고 `false`(로그인 상태 그대로). 화면은 `logoutOrRetry(logout)`(`../logout-retry`)로 불러
 * [다시 시도]를 보인다. `leave: false`면 성공해도 이동하지 않는다 — 창을 닫은 뒤 부른 쪽이 `leaveAfterLogout()`. 이미 도는 중의 호출은 무시하고 `true` — 결과는 먼저 부른 쪽이 맡는다.
 */
export function useLogout() {
  const queryClient = useQueryClient();
  const mutating = useIsMutating();
  const [pending, setPending] = useState(false);
  // 막기는 ref로 — state는 다시 그린 뒤에야 보여 같은 틱의 둘째 누름이 로그아웃 · 이동을 또 했다(직접 써 보기 2026-12-19).
  // 성공하면 하드 이동하므로 풀지 않는다
  const started = useRef(false);
  const logout = useCallback(
    async ({ leave = true }: { leave?: boolean } = {}): Promise<boolean> => {
      if (started.current) return true;
      started.current = true;
      setPending(true);
      try {
        await requestAndClear(queryClient);
        if (leave) leaveAfterLogout();
        return true;
      } catch (e) {
        started.current = false;
        setPending(false);
        handleError(e);
        return false;
      }
    },
    [queryClient],
  );
  return { logout, pending, disabled: pending || mutating > 0 };
}
