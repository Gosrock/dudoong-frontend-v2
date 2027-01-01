'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';

import { getErrorCode, isApiError } from '@/api/errors';
import { handleError } from '@/api/handle-error';
import { hostViewerQuery, MY_HOSTS_KEY } from '@/api/host/queries';
import type { HostViewer } from '@/api/host/schema';
import {
  acceptHostInvitationMutation,
  rejectHostInvitationMutation,
} from '@/api/host-invitation/mutations';
import { hostInvitationLandingQuery } from '@/api/host-invitation/queries';
import type {
  HostInvitationAccept,
  HostInvitationLanding,
  HostInvitationReject,
} from '@/api/host-invitation/schema';
import { meQuery } from '@/api/me/queries';
import { confirmLost, readNow } from '@/api/uncertain';
import { loginHref } from '@/features/shared/auth/model/login-href';
import { trackEvent } from '@/utils/analytics/gtag';

import {
  HOST_INVITATIONS_PATH,
  isInviteTokenShape,
  keepInviteTokenForLogin,
  stripInviteTokenFromUrl,
  takeInviteToken,
} from './invite-token';

/** 쓸 수 없는 초대 — 만료 `HOST_400_19` · 이미 사용 `HOST_400_20` · 없음/취소/옛 링크 `HOST_404_3` */
export type InvalidInvitation = 'expired' | 'used' | 'missing';

const INVALID_BY_CODE: Record<string, InvalidInvitation> = {
  HOST_400_19: 'expired',
  HOST_400_20: 'used',
  HOST_404_3: 'missing',
};

export type HostInvitationState =
  /** 토큰 · 세션 확인 중, 또는 로그인으로 가는 중 */
  | { status: 'checking' }
  /** 토큰이 없다 — 주소를 지운 뒤 새로고침했거나 저장소가 막힘 */
  | { status: 'noToken' }
  | { status: 'invalid'; reason: InvalidInvitation }
  /** GM-1 · H-19의 5xx · 네트워크 · 서버에 API 없음(운영 2.5.3 404) */
  | { status: 'error'; retry: () => void }
  | { status: 'ready'; landing: HostInvitationLanding }
  | { status: 'accepted'; result: HostInvitationAccept; hostName: string | null }
  /** 거절함(H-21 — #348 B72) — [호스트 홈으로 가기] */
  | { status: 'rejected'; result: HostInvitationReject };

const invalidOf = (error: unknown): InvalidInvitation | null =>
  isApiError(error) && error.code ? (INVALID_BY_CODE[error.code] ?? null) : null;

/**
 * 호스트 초대 수락(`/host-invitations/{token}`, H-19 · H-20 — 백엔드 #933, B33②). 로그인 필요.
 * 게이트(`(protected)`) 밖에 둔다 — 게이트는 지금 주소(토큰 포함)를 로그인 `redirect`에 넣기 때문이다. 대신 이 훅이 세션을 보고
 * 익명이면 토큰을 탭 저장소에 잠깐 두고 `/login?redirect=/host-invitations`로 보낸다(`invite-token.ts`).
 *
 * - 수락(H-20) 응답의 `role`이 내 역할이다 — 이미 멤버였으면 기존 역할(초대한 역할과 다를 수 있다, 백엔드 #928). 화면은 이 값으로 말한다
 * - 수락 뒤 `myRole`을 주는 쿼리(GM-1 `hosts` · GH-1 · 그 호스트 키)를 무효화한다
 * - 수락 실패: 만료 · 사용됨 · 없음은 `invalid`, 그 밖은 공용 토스트(handleError)
 * - 수락 · 거절 응답이 끊기면 다시 보내지 않고 GH-3의 내 역할(수락) · H-19(거절)로 확인한다. 수락이 `HOST_400_20`이어도 내가 멤버면 합류 결과
 * - 이미 멤버(`landing.alreadyMember`)면 수락을 스스로 한 번 부른다 — 화면에 [수락하기]가 없다(GUI `1427:4836`)
 * - 거절(H-21, Api 2.5.16 — #348 B72): 확인 창 계약(patterns §6) — 성공 `true`(결과 화면 `rejected`), 만료 · 사용됨 · 없음은 `invalid`로
 *   바꾸고 `true`(창은 닫고 그 결과 화면), 그 밖 실패는 공용 토스트 + `false`(창은 열린 채)
 */
export function useHostInvitation(routeToken: string | null) {
  const router = useRouter();
  const queryClient = useQueryClient();
  // undefined = 아직 모름(서버 렌더 · 첫 그림). 한 번만 정한다(Strict Mode 이중 effect에서 저장소를 두 번 꺼내지 않게)
  const captured = useRef<string | null | undefined>(undefined);
  const [token, setToken] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    if (captured.current === undefined) {
      if (routeToken !== null) {
        stripInviteTokenFromUrl();
        // 새 링크로 들어왔으면 예전에 남은 값은 버린다
        takeInviteToken();
        captured.current = routeToken;
      } else {
        captured.current = takeInviteToken();
      }
    }
    setToken(captured.current);
  }, [routeToken]);

  const session = useQuery({ ...meQuery(), enabled: token !== undefined && token !== null });
  const me = session.data;
  const validShape = token ? isInviteTokenShape(token) : false;

  useEffect(() => {
    if (!token || me !== null) return;
    keepInviteTokenForLogin(token);
    router.replace(loginHref(HOST_INVITATIONS_PATH));
  }, [me, router, token]);

  const landing = useQuery({
    ...hostInvitationLandingQuery(token ?? ''),
    enabled: Boolean(me) && validShape,
  });

  const [accepted, setAccepted] = useState<HostInvitationAccept | null>(null);
  const [acceptInvalid, setAcceptInvalid] = useState<InvalidInvitation | null>(null);
  const invited = landing.data;
  /** 내가 이 호스트의 멤버가 됐는지(GH-3 `myRole`). 아니면 null */
  const readMembership = async (): Promise<HostInvitationAccept | null> => {
    if (!invited) return null;
    const { myRole } = await readNow<HostViewer>(queryClient, hostViewerQuery(invited.hostId));
    return myRole && { hostId: invited.hostId, role: myRole, alreadyMember: invited.alreadyMember };
  };
  /** 초대가 쓰였는지(H-19 `HOST_400_20`) */
  const readInviteUsed = async (): Promise<boolean> => {
    try {
      await readNow(queryClient, hostInvitationLandingQuery(token ?? ''));
      return false;
    } catch (e) {
      if (getErrorCode(e) === 'HOST_400_20') return true;
      throw e;
    }
  };
  /** 끊긴 수락이 반영됐는지. 전부터 멤버였으면 역할만으로는 모른다 — 초대가 쓰였는지 본다 */
  const readAcceptance = async (): Promise<HostInvitationAccept | null> => {
    if (invited?.alreadyMember && !(await readInviteUsed())) return null;
    return readMembership();
  };
  /** 초대가 쓰였는데 나는 멤버가 아니다 = 거절됨. 아니면 null */
  const readRejection = async (): Promise<HostInvitationReject | null> => {
    if (!invited || !(await readInviteUsed())) return null;
    return (await readMembership()) ? null : { hostId: invited.hostId, hostName: invited.hostName };
  };
  const mutation = useMutation({
    mutationFn: async () => {
      try {
        return await confirmLost(
          acceptHostInvitationMutation(token ?? '').mutationFn,
          readAcceptance,
        )();
      } catch (e) {
        // 앞서 끊긴 수락이 뒤늦게 반영된 뒤 다시 누름 — 이미 사용됨이지만 내가 멤버다
        const joined =
          getErrorCode(e) === 'HOST_400_20' ? await readMembership().catch(() => null) : null;
        if (joined) return joined;
        throw e;
      }
    },
    // H-19를 다시 읽으면 내가 쓴 초대가 "이미 사용됨" 화면이 된다 — 확인은 위에서 한다
    meta: { rereadOnLost: false },
    // 다시 읽기를 기다리지 않는다 — 결과 화면은 응답만으로 그린다
    onSuccess: (result) => {
      // 이미 멤버면 초대를 소비할 뿐 새로 들어온 것이 아니다
      if (!result.alreadyMember) trackEvent('join_group', { group_id: String(result.hostId) });
      void queryClient.invalidateQueries({ queryKey: meQuery().queryKey });
      void queryClient.invalidateQueries({ queryKey: MY_HOSTS_KEY });
      void queryClient.invalidateQueries({ queryKey: ['hosts', String(result.hostId)] });
    },
  });

  const [rejected, setRejected] = useState<HostInvitationReject | null>(null);
  const rejectMutation = useMutation({
    mutationFn: confirmLost(rejectHostInvitationMutation(token ?? '').mutationFn, readRejection),
    meta: { rereadOnLost: false },
  });

  // 수락 · 거절 중 하나만 — `isPending`·state는 다시 그린 뒤에야 바뀌어 같은 틱의 둘째 호출이 요청을 또 보냈다 — ref로 막는다(직접 써 보기 2026-12-19). 성공하면 결과 화면이라 풀지 않는다
  const busy = useRef(false);
  const reject = useCallback(async () => {
    if (busy.current || !token || accepted || rejected) {
      return false;
    }
    busy.current = true;
    try {
      setRejected(await rejectMutation.mutateAsync());
      return true;
    } catch (e) {
      busy.current = false;
      const invalid = invalidOf(e);
      if (!invalid) {
        handleError(e);
        return false;
      }
      setAcceptInvalid(invalid);
      return true;
    }
  }, [accepted, rejectMutation, rejected, token]);

  const accept = useCallback(async () => {
    if (busy.current || !token || accepted) return false;
    busy.current = true;
    try {
      setAccepted(await mutation.mutateAsync());
      return true;
    } catch (e) {
      busy.current = false;
      const invalid = invalidOf(e);
      if (invalid) setAcceptInvalid(invalid);
      else handleError(e);
      return false;
    }
  }, [accepted, mutation, token]);

  // 이미 멤버면 화면은 바로 "이미 멤버" 결과(GUI `1427:4836`)지만, 수락(H-20)은 한 번 불러 초대를 소비한다 — 안 부르면 초대 대기
  // 줄이 남고, 링크 소지가 자격이라 만료 전까지 다른 사람이 쓸 수 있다(api-contract H-20, tap-review #271). 역할은 그대로(백엔드 #928)
  const autoAccepted = useRef(false);
  const alreadyMember = landing.data?.alreadyMember === true;
  useEffect(() => {
    if (!alreadyMember || autoAccepted.current) return;
    autoAccepted.current = true;
    void accept();
  }, [accept, alreadyMember]);

  const state: HostInvitationState = (() => {
    if (token === undefined) return { status: 'checking' };
    if (token === null) return { status: 'noToken' };
    if (session.status === 'error' && me === undefined) {
      return { status: 'error', retry: () => void session.refetch() };
    }
    if (!me) return { status: 'checking' };
    if (!validShape) return { status: 'invalid', reason: 'missing' };
    if (accepted) {
      return { status: 'accepted', result: accepted, hostName: landing.data?.hostName ?? null };
    }
    if (rejected) return { status: 'rejected', result: rejected };
    if (acceptInvalid) return { status: 'invalid', reason: acceptInvalid };
    // 쓸 수 없게 된 초대는 받아 둔 값이 있어도 무효. 그 밖의 다시 읽기 실패는 받은 초대를 유지한다(`queryStatus`)
    const invalid = landing.isError ? invalidOf(landing.error) : null;
    if (invalid) return { status: 'invalid', reason: invalid };
    if (!landing.data) {
      return landing.isError
        ? { status: 'error', retry: () => void landing.refetch() }
        : { status: 'checking' };
    }
    return { status: 'ready', landing: landing.data };
  })();

  return {
    state,
    accept,
    accepting: mutation.isPending,
    reject,
    rejecting: rejectMutation.isPending,
  };
}
