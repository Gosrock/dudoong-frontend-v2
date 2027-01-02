'use client';

import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useCallback, useMemo, useRef, useState } from 'react';

import { toastError } from '@/api/error-toast';
import { getErrorCode, isNotFound } from '@/api/errors';
import { acceptGiftMutation, rejectGiftMutation } from '@/api/gift/mutations';
import { giftLandingQuery, giftLandingViewerQuery } from '@/api/gift/queries';
import type { GiftLanding, GiftLandingViewer, GiftResult } from '@/api/gift/schema';
import { handleError, handlersFrom } from '@/api/handle-error';
import { queryStatus } from '@/api/shared/query-status';
import { confirmLost, readNow } from '@/api/uncertain';
import { useSession } from '@/features/shared/auth/model/useSession';
import { ticketsTabHref } from '@/features/shared/routes';
import { toast } from '@/ui/components/Toast/Toast';
import { trackEvent } from '@/utils/analytics/gtag';

import { findReceivedGiftId, refreshAfterGiftChange } from './gift-cache';
import { GIFT_ERROR_TABLE, type GiftErrorOutcome } from './gift-errors';
import { type GiftLandingScreen, giftLandingScreen } from './gift-landing-state';
import { refetchForGift } from './gift-refetch';
import { type GiftActionResult, useCancelGift } from './useGiftActions';

/**
 * 사용자별 버튼의 상태(patterns §4-2).
 * - `disabled` — 세션·viewer 확정 전, 요청 중, 또는 그 상태에서 누를 수 없음
 * - `login` — 익명이 확정됨. 요청을 보내지 않는 로그인 링크(`LoginRequiredLink` → `/login?redirect=<랜딩>`)
 * - `enabled` — 누르면 요청
 */
export type GiftButtonMode = 'disabled' | 'login' | 'enabled';

export type GiftLandingState =
  /** 세션 또는 viewer 확인 중 — 상태 영역 전체를 스켈레톤으로(공개 값으로는 요약만) */
  | { status: 'pending' }
  | { status: 'error'; retry: () => void }
  /** viewer 조회가 404(그 사이 링크가 없어짐) */
  | { status: 'notFound' }
  | { status: 'ready'; screen: GiftLandingScreen; giftId: number | null };

const TICKETS_HREF = ticketsTabHref();
/** 디자인에 없는 문구(🤖 — 스테이징 테스트 버그 6, 2026-12-23) */
const GIFT_ACCEPTED_TOAST = '선물을 받았어요';

/** 수락 · 거절 결과. 끊긴 요청을 조회로 확인했으면 어느 선물인지 모를 수 있다 */
type ReceiveResult = Pick<GiftResult, 'status'> & { giftId: number | null };

/** [선물받기]·[거절하기] 상태 — 받을 수 없으면 꺼짐, 익명이면 로그인 링크, 로그인 + viewer 확정 + 요청 없음이면 켜짐 */
function giftReceiveMode({
  available,
  session,
  viewerReady,
  busy,
}: {
  available: boolean;
  session: ReturnType<typeof useSession>['status'];
  viewerReady: boolean;
  busy: boolean;
}): GiftButtonMode {
  if (!available) return 'disabled';
  if (session === 'anonymous') return 'login';
  if (session === 'session' && viewerReady && !busy) return 'enabled';
  return 'disabled';
}

/**
 * 선물 랜딩(`/gifts/[giftToken]`, plan P8b). 공개 값(GG-3, 서버 프리페치)과 사용자별 값(같은 API를 쿠키와 함께 — viewer)을 나눈다.
 *
 * - **상태 화면은 사용자별 값이 확정된 뒤에만** 정한다: 로그인이면 viewer 응답, 익명이 확정되면 공개 응답. 그 전에는 `pending`
 *   — 보낸 본인(`OWN_LINK`)에게 익명 값(`AVAILABLE`)의 수락 버튼이 잠깐이라도 활성으로 보이지 않는다
 * - 익명이면 [선물받기]·[거절하기]는 로그인 링크다(`login`). 로그인 → 같은 주소로 복귀 → 사용자가 **다시 눌러** 수락(자동 수락 없음)
 * - 수락 성공 → 티켓·선물·알림 쿼리 무효화(기다리지 않는다) 후 토스트 + 티켓탭의 받은 티켓 카드로(`?gift=`). 응답이 끊기면 GG-3로 확인한다. 거절 성공 → 랜딩을 다시 읽어 상태 화면(REJECTED)
 * - `Gift_400_3`·`4`·`5`·`6` → 서버 문구를 토스트로 알리고 랜딩을 다시 읽어 상태 화면으로. `Gift_400_6`은 다시 읽어도 받을 수 있는 상태면 CANCELED 화면
 * - 보낸 사람(`giftId` 있음)의 `OWN_LINK`·`EXPIRED`에서는 [선물 취소/회수](DG-2)
 */
export function useGiftLanding(giftToken: string) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const { data: pub } = useSuspenseQuery(giftLandingQuery(giftToken));
  const session = useSession();
  const viewer = useQuery({
    ...giftLandingViewerQuery(giftToken),
    enabled: session.status === 'session',
  });
  const [forcedCanceled, setForcedCanceled] = useState(false);
  const [accepted, setAccepted] = useState(false);

  // ─── 사용자별 값 확정 ───
  const source = useMemo(() => {
    if (session.status === 'anonymous') return { ...pub, isReceiver: false, giftId: null };
    if (session.status === 'session' && viewer.data) return viewer.data;
    return null;
  }, [session.status, pub, viewer.data]);

  const state: GiftLandingState = useMemo(() => {
    if (session.status === 'error') return { status: 'error', retry: session.retry };
    if (session.status === 'session') {
      // 없어진 링크는 받아 둔 값이 있어도 없는 화면. 그 밖의 다시 읽기 실패는 받은 값을 유지한다(`queryStatus`)
      if (viewer.isError && isNotFound(viewer.error)) return { status: 'notFound' };
      if (queryStatus(viewer) === 'error')
        return { status: 'error', retry: () => void viewer.refetch() };
    }
    if (!source) return { status: 'pending' };
    const viewState = forcedCanceled ? 'CANCELED' : source.viewState;
    return {
      status: 'ready',
      // 수락 중 취소(`Gift_400_6`)로 CANCELED를 대신 그릴 때는 이유를 모른다 — 공통 문구
      screen: giftLandingScreen(
        viewState,
        forcedCanceled ? { ...source, cancelReason: null } : source,
      ),
      giftId: source.giftId,
    };
  }, [session, viewer, source, forcedCanceled]);

  // ─── 수락·거절 ───
  const onOutcome = useCallback(
    async (outcome: GiftErrorOutcome) => {
      await refetchForGift(queryClient, outcome.refetch, { giftToken });
      if (outcome.treatAsCanceled) {
        const fresh = queryClient.getQueryData(giftLandingViewerQuery(giftToken).queryKey);
        if (!fresh || fresh.viewState === 'AVAILABLE') setForcedCanceled(true);
      }
    },
    [queryClient, giftToken],
  );
  const codes = useMemo(
    () =>
      handlersFrom(GIFT_ERROR_TABLE.accept, (outcome, _code, error) => {
        toastError(error);
        void onOutcome(outcome);
      }),
    [onOutcome],
  );

  // 캐시 무효화는 화면이 사라져도 해야 하므로 옵션의 onSuccess에 둔다
  // 응답이 끊기면 GG-3 viewer로 반영됐는지 본다(다시 보내지 않는다 — `confirmLost`)
  const readLanding = () =>
    readNow<GiftLandingViewer>(queryClient, giftLandingViewerQuery(giftToken));
  const accept = useMutation<ReceiveResult>({
    mutationFn: confirmLost<ReceiveResult, void>(
      acceptGiftMutation(giftToken).mutationFn,
      async () => {
        const now = await readLanding();
        if (now.viewState !== 'ALREADY_ACCEPTED' || !now.isReceiver) return null;
        return { status: 'ACCEPTED', giftId: await findReceivedGiftId(queryClient, pub) };
      },
    ),
    // 다시 읽기를 기다리지 않는다 — 서버가 느리면 받았는데도 화면이 멈춰 있다
    onSuccess: () => {
      trackEvent('accept_gift', {});
      refreshAfterGiftChange(queryClient);
    },
  });
  const reject = useMutation<ReceiveResult>({
    mutationFn: confirmLost<ReceiveResult, void>(
      rejectGiftMutation(giftToken).mutationFn,
      async () =>
        (await readLanding()).viewState === 'REJECTED'
          ? { status: 'REJECTED', giftId: null }
          : null,
    ),
    // 확인 창이 다시 읽기를 기다리지 않게(patterns §6) 결과를 먼저 넣는다
    onSuccess: () => {
      trackEvent('reject_gift', {});
      queryClient.setQueryData(giftLandingViewerQuery(giftToken).queryKey, (prev) =>
        prev ? { ...prev, viewState: 'REJECTED' as const } : prev,
      );
      refreshAfterGiftChange(queryClient);
    },
  });
  const cancel = useCancelGift(state.status === 'ready' ? state.giftId : null, { giftToken });

  const busy = accept.isPending || reject.isPending || cancel.pending || accepted;
  const available =
    state.status === 'ready' && state.screen.actions.includes('ACCEPT') && !forcedCanceled;
  const receiveMode = giftReceiveMode({
    available,
    session: session.status,
    viewerReady: viewer.data !== undefined,
    busy,
  });

  /**
   * 확인 창 계약(patterns §6)용 결과(`GiftActionResult`): `true` = 성공, `'reread'` = 표의 코드라 다시 읽은 상태 화면이 답이 됨 → 둘 다
   * 창을 닫는다. `false` = 표에 없는 실패(공용 토스트) → 창을 연 채 다시 누를 수 있게
   */
  // 받기 · 거절 중 하나만 — `isPending`·state는 다시 그린 뒤에야 바뀌어 같은 틱의 둘째 호출이 요청을 또 보냈다 — ref로 막는다(직접 써 보기 2026-12-19). 성공하면 상태 화면이 바뀌므로 풀지 않는다
  const running = useRef(false);
  const run = useCallback(
    async (
      m: typeof accept | typeof reject,
      onSuccess?: (result: ReceiveResult) => void,
    ): Promise<GiftActionResult> => {
      if (receiveMode !== 'enabled' || running.current) return false;
      running.current = true;
      try {
        const result = await m.mutateAsync();
        onSuccess?.(result);
        return true;
      } catch (e) {
        running.current = false;
        handleError(e, codes);
        return Object.hasOwn(codes, getErrorCode(e) ?? '') ? 'reread' : false;
      }
    },
    [receiveMode, codes],
  );

  return {
    state,
    /** 공개 값 — OG·공연 요약(상태와 상관없이 바로 그린다). 대기 중이 아니면 `event`·`ticket`이 null */
    summary: { senderName: pub.senderName, event: pub.event, ticket: pub.ticket } satisfies Pick<
      GiftLanding,
      'senderName' | 'event' | 'ticket'
    >,
    /** [선물받기]·[거절하기]의 상태 */
    receiveMode,
    accept: () =>
      run(accept, ({ giftId }) => {
        setAccepted(true);
        toast(GIFT_ACCEPTED_TOAST, { id: 'gift-accepted' });
        router.push(ticketsTabHref(giftId));
      }),
    /** 거절 확인(`2301:71913`)은 V가 `openConfirm({ onConfirm })`으로 열고 확인에서 부른다 — 결과는 `run` 주석 */
    reject: () => run(reject),
    /** [선물 취소/회수] — 보낸 사람(`giftId`)의 OWN_LINK·EXPIRED. 결과는 `useCancelGift().cancel`과 같다 */
    cancelGift: cancel.cancel,
    cancelMode: (state.status === 'ready' && state.screen.actions.includes('CANCEL_GIFT') && !busy
      ? 'enabled'
      : 'disabled') as GiftButtonMode,
    pending: busy,
    ticketsHref: TICKETS_HREF,
  };
}
