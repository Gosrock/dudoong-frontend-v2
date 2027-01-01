'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo, useRef, useState } from 'react';

import { toastError } from '@/api/error-toast';
import { getErrorCode } from '@/api/errors';
import {
  cancelGiftMutation,
  changeGiftMemoMutation,
  createGiftMutation,
  returnGiftMutation,
} from '@/api/gift/mutations';
import { giftLandingViewerQuery } from '@/api/gift/queries';
import { type ErrorCodeHandlers, handleError, handlersFrom } from '@/api/handle-error';
import { myTicketQuery, myTicketsQuery } from '@/api/my-ticket/queries';
import { trackEvent } from '@/utils/analytics/gtag';

import { refreshAfterGiftChange } from './gift-cache';
import {
  GIFT_ERROR_TABLE,
  type GiftAction,
  type GiftErrorOutcome,
  giftErrorOutcome,
} from './gift-errors';
import { changeMemoBody, createGiftBody, giftMemoError } from './gift-memo';
import { type GiftRefetchContext, refetchForGift } from './gift-refetch';
import { giftShare } from './gift-share';

/**
 * 티켓 상세에서 하는 선물 동작(plan P8b). 버튼 노출은 T-2의 `canGift`·`canReturn`(`useTicketDetail`)이 정한다.
 * 확인 팝업(EasyOverlay)은 V가 열고, 확인에서 이 훅의 동작을 부른다 — 요청 중에는 `pending`으로 버튼을 잠근다.
 * 두 번 보내기 막기는 `useRef`(`busy`) — `isPending`은 다시 그린 뒤에야 바뀌어 같은 틱의 둘째 호출이 요청을 또 보냈다(직접 써 보기 2026-12-19).
 */

/** 확인 창 결과 — 끝남 `true` · 표의 코드라 안내하고 다시 읽음 `'reread'`(창을 닫는다) · 그 밖 실패 `false`(열린 채) */
export type GiftActionResult = boolean | 'reread';

/** 표(`gift-errors.ts`)로 `handleError` 표를 만든다. 서버 문구를 토스트로 알리고(메모 칸 오류는 칸에) 표의 `refetch`대로 다시 읽는다 */
function useGiftCodes(
  action: GiftAction,
  ctx: GiftRefetchContext,
  onOutcome?: (outcome: GiftErrorOutcome) => void,
): ErrorCodeHandlers {
  const queryClient = useQueryClient();
  const { ticketUuid, giftToken } = ctx;
  return useMemo(
    () =>
      handlersFrom(GIFT_ERROR_TABLE[action], (outcome, _code, error) => {
        if (!outcome.memoError) toastError(error);
        void (async () => {
          await refetchForGift(queryClient, outcome.refetch, { ticketUuid, giftToken });
          onOutcome?.(outcome);
        })();
      }),
    [action, queryClient, ticketUuid, giftToken, onOutcome],
  );
}

// ─── 보내기(PG-1) ─────────────────────────────────────────────

/** 만든(또는 이미 있던) 선물 링크 */
export type GiftLink = {
  giftId: number;
  linkPath: string;
  memo: string | null;
  /** `Gift_400_2`로 기존 링크를 보여 주는 중 */
  existing: boolean;
};

/**
 * [선물하기] → PG-1. 성공하면 링크(`link`)를 돌려주고 이 티켓의 T-2와 목록을 무효화한다(선물 대기로 바뀐다).
 * - `Gift_400_2`(이미 선물 중) → T-2를 다시 읽어 `gift.linkPath`로 기존 링크(`link.existing`)
 * - `Gift_400_1` → T-2 다시 읽기(버튼은 `canGift`로 이미 숨는다) · `IssuedTicket_404_1` → 목록 다시 읽기
 * - `Gift_400_9` · 로컬 검증 → 메모 칸 오류
 * `send()`는 확인 창 결과(`GiftActionResult`)를 돌려준다
 */
export function useSendGift(ticketUuid: string) {
  const queryClient = useQueryClient();
  const [link, setLink] = useState<GiftLink | null>(null);
  const [memoError, setMemoError] = useState<string | null>(null);

  const onOutcome = useCallback(
    (outcome: GiftErrorOutcome) => {
      if (outcome.memoError) return setMemoError(outcome.memoError);
      if (outcome.showExistingLink) {
        const fresh = queryClient.getQueryData(myTicketQuery(ticketUuid).queryKey);
        const gift = fresh?.gift;
        if (gift?.linkPath && fresh?.giftState === 'PENDING') {
          setLink({
            giftId: gift.giftId,
            linkPath: gift.linkPath,
            memo: gift.memo,
            existing: true,
          });
        }
      }
    },
    [queryClient, ticketUuid],
  );
  const codes = useGiftCodes('send', { ticketUuid }, onOutcome);

  // 티켓 무효화는 화면이 사라져도 해야 하므로 옵션의 onSuccess에 둔다
  const mutation = useMutation({
    ...createGiftMutation(ticketUuid),
    // 다시 읽기는 기다리지 않는다(patterns §6) — T-2는 선물 대기로 먼저 바꿔 QR · [선물하기]가 남지 않게 한다
    onSuccess: (created) => {
      trackEvent('send_gift', {});
      const { queryKey } = myTicketQuery(ticketUuid);
      queryClient.setQueryData(queryKey, (prev) =>
        prev
          ? {
              ...prev,
              state: 'GIFT_PENDING' as const,
              giftState: 'PENDING' as const,
              qrValue: null,
              canGift: false,
              gift: {
                ...created,
                status: 'PENDING' as const,
                receiverName: null,
                senderName: null,
                createdAt: null,
                acceptedAt: null,
              },
            }
          : prev,
      );
      void queryClient.invalidateQueries({ queryKey, exact: true });
      void queryClient.invalidateQueries({ queryKey: myTicketsQuery().queryKey, exact: true });
    },
  });

  const busy = useRef(false);
  const send = useCallback(
    async (memo?: string | null): Promise<GiftActionResult> => {
      if (busy.current || link) return false;
      const invalid = giftMemoError(memo);
      setMemoError(invalid);
      if (invalid) return false;
      busy.current = true;
      try {
        const created = await mutation.mutateAsync(createGiftBody(memo));
        setLink({
          giftId: created.giftId,
          linkPath: created.linkPath,
          memo: created.memo,
          existing: false,
        });
        return true;
      } catch (e) {
        handleError(e, codes);
        const outcome = giftErrorOutcome('send', getErrorCode(e));
        // 메모 칸 오류는 이 시트에서 고친다. 이미 선물 중이면 다시 읽은 기존 링크가 올 때까지 열어 둔다(`link`가 링크 화면으로 바꾼다)
        return outcome && !outcome.memoError && !outcome.showExistingLink ? 'reread' : false;
      } finally {
        busy.current = false;
      }
    },
    [mutation, link, codes],
  );

  return { send, pending: mutation.isPending, link, memoError };
}

// ─── 링크 공유 · 메모(PG-8) ───────────────────────────────────

export type UseGiftLinkInput = {
  giftId: number;
  linkPath: string;
  memo: string | null;
  /** 공유 미리보기용 공개 값(T-2의 공연·티켓) */
  eventName: string | null;
  posterImageUrl: string | null;
  ticketName: string | null;
  /** 이 선물의 티켓(메모 저장 뒤 T-2 갱신, `Gift_400_3` 뒤 다시 읽기) */
  ticketUuid?: string | null;
};

const browserOrigin = () => (typeof window === 'undefined' ? '' : window.location.origin);

/**
 * 링크 생성 완료 화면(`455:8935`) — 공유 내용(메시지·카카오톡·링크 복사)과 메모 수정(PG-8, 대기 중일 때만, 빈 값 = 삭제).
 * 공유를 실제로 여는 것(`shareKakaoFeed`, 클립보드)은 V가 한다.
 */
export function useGiftLink(input: UseGiftLinkInput) {
  const queryClient = useQueryClient();
  const { giftId, linkPath, ticketUuid } = input;
  const [memo, setMemo] = useState(input.memo);
  const [memoError, setMemoError] = useState<string | null>(null);
  /** 이미 처리된 선물(수락·회수됨) — 메모를 더 바꿀 수 없다 */
  const [closed, setClosed] = useState(false);

  const share = useMemo(
    () =>
      giftShare({
        origin: browserOrigin(),
        linkPath,
        eventName: input.eventName,
        posterImageUrl: input.posterImageUrl,
        ticketName: input.ticketName,
      }),
    [linkPath, input.eventName, input.posterImageUrl, input.ticketName],
  );

  const onOutcome = useCallback((outcome: GiftErrorOutcome) => {
    if (outcome.memoError) setMemoError(outcome.memoError);
    else setClosed(true);
  }, []);
  const codes = useGiftCodes('memo', { ticketUuid }, onOutcome);

  const mutation = useMutation({
    ...changeGiftMemoMutation(giftId),
    onSuccess: (saved) => {
      if (!ticketUuid) return;
      const { queryKey } = myTicketQuery(ticketUuid);
      queryClient.setQueryData(queryKey, (prev) =>
        prev?.gift ? { ...prev, gift: { ...prev.gift, memo: saved.memo } } : prev,
      );
      void queryClient.invalidateQueries({ queryKey, exact: true });
    },
  });

  const busy = useRef(false);
  const saveMemo = useCallback(
    async (next: string) => {
      if (busy.current || closed) return false;
      const invalid = giftMemoError(next);
      setMemoError(invalid);
      if (invalid) return false;
      busy.current = true;
      try {
        const saved = await mutation.mutateAsync(changeMemoBody(next));
        setMemo(saved.memo);
        return true;
      } catch (e) {
        handleError(e, codes);
        return false;
      } finally {
        busy.current = false;
      }
    },
    [mutation, closed, codes],
  );

  return { share, memo, saveMemo, savingMemo: mutation.isPending, memoError, closed };
}

// ─── 선물 취소·회수(DG-2) ─────────────────────────────────────

/**
 * [선물 취소]·[선물 회수] → DG-2(보낸 사람). 티켓탭(선물 대기·만료 티켓)과 랜딩(`OWN_LINK`·`EXPIRED` + `giftId`)이 같이 쓴다.
 * 성공하면 티켓·선물·알림 쿼리를 무효화한다. `Gift_400_3`(이미 수락됨 등) → 연 곳(T-2 또는 GG-3)을 다시 읽는다.
 * `cancel()`은 확인 창 계약(patterns §6)용 결과(`GiftActionResult`)를 돌려준다. 실패 문구는 토스트.
 * `done`은 mutation `isSuccess`(코드 패턴 점검 A34)
 */
export function useCancelGift(giftId: number | null, ctx: GiftRefetchContext = {}) {
  const queryClient = useQueryClient();
  const codes = useGiftCodes('cancel', ctx);

  const mutation = useMutation({
    ...cancelGiftMutation(giftId ?? 0),
    // 다시 읽기를 기다리지 않는다(patterns §6) — 연 곳에 취소 버튼이 남지 않게 먼저 바꾼다(나머지 값은 다시 읽은 값으로)
    onSuccess: ({ cancelReason }) => {
      trackEvent('cancel_gift', {});
      if (ctx.ticketUuid) {
        queryClient.setQueryData(myTicketQuery(ctx.ticketUuid).queryKey, (prev) =>
          prev
            ? {
                ...prev,
                // 다시 내 티켓 — QR · [선물하기]는 다시 읽은 값으로
                state: 'APPROVED' as const,
                giftState: 'NONE' as const,
                gift: null,
              }
            : prev,
        );
      }
      if (ctx.giftToken) {
        queryClient.setQueryData(giftLandingViewerQuery(ctx.giftToken).queryKey, (prev) =>
          prev ? { ...prev, viewState: 'CANCELED' as const, cancelReason } : prev,
        );
      }
      refreshAfterGiftChange(queryClient);
    },
  });

  const done = mutation.isSuccess;
  // 성공하면 다시 보내지 않는다(`done`) — ref는 풀지 않는다. 실패면 풀어 다시 누를 수 있다
  const busy = useRef(false);
  const cancel = useCallback(async (): Promise<GiftActionResult> => {
    if (giftId === null || busy.current || done) return false;
    busy.current = true;
    try {
      await mutation.mutateAsync();
      return true;
    } catch (e) {
      busy.current = false;
      handleError(e, codes);
      return Object.hasOwn(codes, getErrorCode(e) ?? '') ? 'reread' : false;
    }
  }, [giftId, mutation, done, codes]);

  return { cancel, pending: mutation.isPending, done };
}

// ─── 반환(PG-6) ──────────────────────────────────────────────

/**
 * [선물 반환] → PG-6(받은 사람, `canReturn`일 때만 보인다). 성공하면 이 티켓은 보낸 사람에게 가고 uuid가 바뀐다 —
 * 옛 uuid의 T-2를 지우고 티켓 쿼리 전체를 무효화한다. V는 `done`이면 상세를 닫는다.
 * `Gift_400_8`(받은 티켓 아님, 서버가 먼저 본다) → 목록 다시 읽기 + `gone`, `Gift_400_7` → T-2 다시 읽기,
 * `IssuedTicket_404_1` → 목록 다시 읽기 + `gone`. `giveBack()`은 확인 창 결과(`GiftActionResult`).
 */
export function useReturnGift(ticketUuid: string) {
  const queryClient = useQueryClient();
  const [done, setDone] = useState(false);
  const [gone, setGone] = useState(false);
  const onOutcome = useCallback((outcome: GiftErrorOutcome) => {
    if (outcome.refetch.includes('tickets')) setGone(true);
  }, []);
  const codes = useGiftCodes('return', { ticketUuid }, onOutcome);

  const mutation = useMutation({
    ...returnGiftMutation(ticketUuid),
    // done(상세 닫기)을 옛 uuid T-2 제거보다 먼저 알려야 상세가 지운 쿼리를 다시 읽지 않는다 — 그래서 옵션에 둔다.
    // mutation `isSuccess`는 onSuccess가 끝난 뒤(제거 뒤)에야 true라 쓰지 않는다(코드 패턴 점검 A34 — 의도 확인, 그대로)
    onSuccess: () => {
      trackEvent('return_gift', {});
      setDone(true);
      refreshAfterGiftChange(queryClient, { staleTicketUuid: ticketUuid });
    },
  });

  // 성공하면 이 티켓은 내 것이 아니다 — ref는 풀지 않는다. 실패면 풀어 다시 누를 수 있다
  const busy = useRef(false);
  const giveBack = useCallback(async (): Promise<GiftActionResult> => {
    if (busy.current || done) return false;
    busy.current = true;
    try {
      await mutation.mutateAsync();
      return true;
    } catch (e) {
      busy.current = false;
      handleError(e, codes);
      return Object.hasOwn(codes, getErrorCode(e) ?? '') ? 'reread' : false;
    }
  }, [mutation, done, codes]);

  return { giveBack, pending: mutation.isPending, done, gone };
}
