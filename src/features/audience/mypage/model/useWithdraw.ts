'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef, useState } from 'react';

import { handleError } from '@/api/handle-error';
import { clearSessionFlag } from '@/api/session-flag';
import { withdrawAccount } from '@/api/user/calls';
import { browserLocation } from '@/features/shared/auth/model/browser-location';

export const WITHDRAW_MASTER_MESSAGE = '마스터를 양도한 뒤 탈퇴해 주세요';

/**
 * 회원 탈퇴(v1 `DELETE /api/v1/auth/me`). 확인 팝업("보낸 선물 중 대기 중인 것은 취소된다")은 V가 연다.
 * - 성공 → 로그아웃과 같은 정리(캐시 비우기, `dd:session` 제거) 뒤 홈으로 하드 이동. 응답이 토큰 쿠키를 지운다
 * - `USER_400_6`(마스터인 호스트에 다른 활성 멤버·OPEN·정산중 공연) → `error`에 "마스터를 양도한 뒤 탈퇴해 주세요"
 */
export function useWithdraw() {
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  // 세션 정리·이동은 화면이 사라져도 해야 하므로 옵션의 onSuccess에 둔다
  const mutation = useMutation({
    mutationKey: ['me', 'withdraw'],
    mutationFn: withdrawAccount,
    onSuccess: () => {
      queryClient.clear();
      clearSessionFlag();
      browserLocation.assign('/');
    },
  });
  // `isPending`은 다시 그린 뒤에야 바뀌어 같은 틱의 둘째 호출이 요청을 또 보냈다 — ref로 막는다(직접 써 보기 2026-12-19) — 성공하면 이동하므로 풀지 않는다
  const busy = useRef(false);
  const withdraw = useCallback(async () => {
    if (busy.current || mutation.isSuccess) return;
    busy.current = true;
    setError(null);
    try {
      await mutation.mutateAsync();
    } catch (e) {
      busy.current = false;
      handleError(e, { USER_400_6: () => setError(WITHDRAW_MASTER_MESSAGE) });
    }
  }, [mutation]);
  return { withdraw, pending: mutation.isPending || mutation.isSuccess, error };
}
