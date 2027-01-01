'use client';

import { type QueryClient, useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef, useState } from 'react';

import { notifyError, toastError } from '@/api/error-toast';
import { getErrorCode, isForbidden, isNotFound, isUncertainChange } from '@/api/errors';
import { cancelEventMutation } from '@/api/event/mutations';
import { eventManageQuery, MY_EVENTS_KEY } from '@/api/event/queries';
import { type EventCancelResult, type EventManage, isEventCanceled } from '@/api/event/schema';
import { handleError } from '@/api/handle-error';
import { MY_TICKETS_KEY } from '@/api/my-ticket/queries';
import { confirmLost, readNow, rereadAfterLost } from '@/api/uncertain';
import { useEventScope } from '@/features/hosting/shared/model/useEventScope';
import { can } from '@/features/shared/permission/model/can';
import { trackEvent } from '@/utils/analytics/gtag';

import {
  canCancelEvent,
  CANCEL_EVENT_UNCERTAIN_MESSAGE,
  CANCEL_EVENT_UNSUPPORTED_MESSAGE,
  CANCEL_REASON_INVALID_MESSAGE,
  cancelLeftCount,
  cancelProcessedMessage,
  cancelReasonError,
  cancelRemainingState,
} from './event-cancel';

/**
 * E-11 뒤 캐시(patterns §9). 공연 하나의 거의 모든 값이 바뀐다 — 관리(GE-3 · 대시보드 · 주문 · 환불 · 발급 티켓 · 티켓 재고)와 공개
 * 상세(GP-3 · GP-5)가 모두 `['events', id]` 아래라 접두로 한 번에, 그리고 목록(GE-1 공연준비 홈 · GP-1 홈 · GP-2 목록 — 취소 공연이
 * 빠진다)과 호스트 본인이 예매자일 수 있는 내 주문 · 내 티켓. 응답의 `canceledAt`·`cancelReason`은 GE-3에 먼저 넣어 화면이 바로 바뀐다
 */
function applyEventCanceled(qc: QueryClient, eventId: string, result: EventCancelResult) {
  qc.setQueryData<EventManage>(eventManageQuery(eventId).queryKey, (prev) =>
    prev
      ? {
          ...prev,
          canceledAt: result.canceledAt ?? prev.canceledAt ?? null,
          cancelReason: result.cancelReason ?? prev.cancelReason ?? null,
          // 2.5.9: 남은 수는 응답 `remaining`과 같은 조건이다 — GE-3을 다시 읽기 전에도 맞춰 둔다(2.5.3 응답이면 필드를 만들지 않는다)
          ...(prev.cancelRemainingCount !== undefined && {
            cancelRemainingCount: result.remaining,
            // 방금 E-11이 통과했다 — null로 두면 다시 읽는 동안 "처리하지 못한 주문이 있을 수 있어요"가 잠깐 보인다
            cancelRetryable: prev.cancelRetryable ?? true,
          }),
        }
      : prev,
  );
  // 기다리지 않는다 — 기다리면 서버가 느릴 때 뒤 화면은 "취소된 공연"인데 확인 창만 불러오는 중으로 남는다(스테이징 테스트 버그 4)
  for (const queryKey of [
    ['events', eventId],
    ['events', 'infinite'],
    ['home'],
    MY_EVENTS_KEY,
    ['me', 'orders'],
    MY_TICKETS_KEY,
  ]) {
    void qc.invalidateQueries({ queryKey });
  }
}

/**
 * 끊긴 E-11이 반영됐는지 GE-3으로 본다. 처음 취소면 `canceledAt`이 생겼는지, 남은 주문 처리면 남은 수가 0인지. 아니면 null.
 * 처리한 주문 수는 화면이 GE-3 `cancelResult`로 그린다 — 여기서는 남은 수만 맞으면 된다
 */
async function readCancelResult(
  qc: QueryClient,
  eventId: string,
  wasCanceled: boolean,
): Promise<EventCancelResult | null> {
  const now = await readNow<EventManage>(qc, eventManageQuery(eventId));
  const remaining = now.cancelRemainingCount ?? 0;
  if (!isEventCanceled(now) || (wasCanceled && remaining > 0)) return null;
  // 서버가 아직 주문을 처리하는 중이면 남은 수가 중간 값이다 — 조금 뒤 한 번 더 읽는다
  rereadAfterLost(qc);
  return {
    eventId: now.eventId,
    canceledAt: now.canceledAt ?? null,
    cancelReason: now.cancelReason ?? null,
    refused: now.cancelResult?.refused ?? 0,
    canceled: now.cancelResult?.canceled ?? 0,
    failed: 0,
    failedOrderUuids: [],
    remaining,
  };
}

/** 확인 창 결과 — 처리함 `true` · 더는 취소할 수 없음(안내 + GE-3 다시 읽기) `'reread'` · 그 밖 실패 · 결과 모름 `false` */
export type CancelEventActionResult = boolean | 'reread';

/**
 * 공연 취소(E-11, plan 이슈 #136 §7) — 공연 대시보드(등록 후) 아래 "공연 취소" 자리. 값 · 상태 · 동작만 돌려준다(오버레이 · 토스트는 V).
 *
 * - [공연 취소]: 마스터 + OPEN + 시작 전 + 아직 취소 안 됨(`canCancelEvent`). 사유는 간단한 폼(`useState` + 순수 함수, patterns §23)
 * - 결과(`processed`): GE-3 `cancelResult`(2.5.28 — 지금까지 처리한 합). 이번 호출의 응답(`result`)은 남은 주문만 쓴다 — `remaining > 0 || failed > 0`이면 [주문 처리하기](같은 API — 멱등)
 * - 취소된 공연의 남은 주문(Api 2.5.9 GE-3 `cancelRemainingCount` · `cancelRetryable`, `cancelRemainingState`): 다시 부르면 통과하고
 *   남은 주문이 있을 때만 [주문 처리하기], 다시 불러도 안 되면(`false`) 버튼 대신 고객센터 안내(`contact`), 0이면 숨김.
 *   서버 값이 없으면(운영 2.5.3) 예전처럼 마스터에게 늘 보이고, 이 화면에서 처리한 결과가 "남은 주문 없음"이면 숨긴다
 * - E-11 응답 뒤에는 GE-3을 다시 읽는다(`applyEventCanceled`의 `['events', id]` 접두 무효화) — 처리 중에 연 값은 중간 값이라
 * - 에러(patterns §4-5 · §11): 문구는 토스트(서버 `reason`). 403(마스터 아님) · `Event_400_28`·`_29` → GE-3 다시 읽기 + `'reread'`(창 닫기),
 *   `Event_400_31` → 사유 칸 오류, 404(운영 2.5.3 — API 없음) → 우리 문구, 응답 없음(TIMEOUT · NETWORK) → 처리됐을 수 있어 GE-3으로
 *   확인하고(`readCancelResult`), 취소됐으면 성공과 같게, 아니면 창을 연 채 우리 문구(같은 API가 멱등). 그 밖은 공용 토스트
 *
 * 동작은 모두 `CancelEventActionResult`.
 */
export function useEventCancel(eventId: string) {
  const queryClient = useQueryClient();
  const scope = useEventScope(eventId);
  const { event, role } = scope;
  const canceled = isEventCanceled(event);
  const isMaster = can(role, 'cancelEvent');

  const [reason, setReasonState] = useState('');
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [result, setResult] = useState<EventCancelResult | null>(null);
  const [uncertain, setUncertain] = useState<'cancel' | 'retry' | null>(null);

  // 취소됐는지 모른 채 창에서 사유를 지웠을 때 [주문 처리하기]가 보낼 사유 — 서버는 빈 사유를 거절한다(전수 리뷰 5-9)
  const sentReason = useRef('');
  // `isPending`은 다시 그린 뒤에야 바뀌어 더블클릭의 둘째 호출이 요청을 또 보냈다(#808) — ref로 막는다
  const inflight = useRef(false);

  // 아직 세지 않은 [공연 취소]. 응답 전에 GE-3을 다시 읽어 `canceled`가 먼저 바뀔 수 있어 누른 때를 적어 둔다
  const uncounted = useRef(false);

  const mutation = useMutation({
    mutationFn: (body: { reason: string }) =>
      confirmLost(cancelEventMutation(eventId).mutationFn, () =>
        readCancelResult(queryClient, eventId, canceled),
      )(body),
    onSuccess: (r) => {
      // 이미 취소된 공연의 [주문 처리하기]도 같은 API다 — 그건 세지 않는다
      if (uncounted.current) trackEvent('cancel_event', { event_id: eventId });
      uncounted.current = false;
      applyEventCanceled(queryClient, eventId, r);
    },
  });

  const refetchEvent = useCallback(
    () =>
      void queryClient.invalidateQueries({
        queryKey: eventManageQuery(eventId).queryKey,
        exact: true,
      }),
    [eventId, queryClient],
  );

  const setReason = useCallback((value: string) => {
    setReasonState(value);
    setReasonError(null);
  }, []);

  const run = useCallback(
    async (body: { reason: string }): Promise<CancelEventActionResult> => {
      if (inflight.current) return false;
      inflight.current = true;
      setUncertain(null);
      try {
        setResult(await mutation.mutateAsync(body));
        return true;
      } catch (e) {
        // 끊겼으면 취소됐을 수 있다 — 다시 눌러 성공한 때 센다
        if (!isUncertainChange(e)) uncounted.current = false;
        let outcome: CancelEventActionResult = false;
        const reread = (err: unknown) => {
          toastError(err);
          refetchEvent();
          outcome = 'reread';
        };
        handleError(
          e,
          {
            Event_400_28: reread,
            Event_400_29: reread,
            Event_400_31: () => setReasonError(CANCEL_REASON_INVALID_MESSAGE),
          },
          {
            otherwise: (err) => {
              if (isForbidden(err)) {
                reread(err);
              } else if (isNotFound(err) && getErrorCode(err) !== 'Event_404_1') {
                notifyError(CANCEL_EVENT_UNSUPPORTED_MESSAGE, 'event-cancel:unsupported');
              } else if (isUncertainChange(err)) {
                // 확인해도 모른다 — 더 늦게 반영될 수 있어 GE-3을 다시 읽어 두고, 같은 API로 이어 간다
                setUncertain(canceled ? 'retry' : 'cancel');
                notifyError(CANCEL_EVENT_UNCERTAIN_MESSAGE, 'event-cancel:uncertain');
                refetchEvent();
              } else {
                toastError(err);
              }
            },
          },
        );
        return outcome;
      } finally {
        inflight.current = false;
      }
    },
    [canceled, mutation, refetchEvent],
  );

  /**
   * [공연 취소] — 사유를 검사하고 보낸다. 결과는 `CancelEventActionResult`(patterns §6 확인 창 계약 — `false`에만
   * 열린 채)
   */
  const cancel = useCallback(async (): Promise<CancelEventActionResult> => {
    if (!canCancelEvent(event, role)) return false;
    const invalid = cancelReasonError(reason);
    if (invalid) {
      setReasonError(invalid);
      return false;
    }
    sentReason.current = reason.trim();
    uncounted.current = true;
    const ok = await run({ reason: sentReason.current });
    if (ok === true) setReasonState('');
    return ok;
  }, [event, reason, role, run]);

  /**
   * [주문 처리하기] — 이미 취소된 공연이면 서버가 사유를 보지 않는다(멱등). 처음 사유를 그대로 보낸다. 응답을 못 받아
   * 취소됐는지 모를 때는 입력해 둔 사유를 보낸다(성공하면 칸을 비운다)
   */
  const retry = useCallback(async () => {
    const ok = await run({
      reason: event.cancelReason ?? result?.cancelReason ?? (reason.trim() || sentReason.current),
    });
    if (ok === true) setReasonState('');
    return ok;
  }, [event.cancelReason, reason, result?.cancelReason, run]);

  const leftCount = result ? cancelLeftCount(result) : null;
  const remaining = canceled ? cancelRemainingState(event) : ({ kind: 'unknown' } as const);
  const canRetry =
    isMaster &&
    (remaining.kind === 'unknown'
      ? (canceled || uncertain !== null) && (result === null || leftCount !== null)
      : remaining.kind === 'retry');

  return {
    /** 취소된 공연인지(GE-3 `canceledAt`) */
    canceled,
    canceledAt: event.canceledAt ?? null,
    cancelReason: event.cancelReason ?? null,
    /** [공연 취소]를 보일지 */
    canCancel: canCancelEvent(event, role),
    /**
     * [주문 처리하기]를 보일지 — 마스터 + 서버가 "다시 처리 가능 · 남은 주문 > 0"(2.5.9). 서버 값이 없으면(2.5.3) (취소된 공연
     * 또는 응답을 못 받음) + 마지막 결과가 "남은 것 없음"이 아님
     */
    canRetry,
    /**
     * [주문 처리하기] 옆 남은 주문 수 — GE-3 `cancelRemainingCount`(2.5.9), 없으면 이 화면의 마지막 결과. 모르면 null(수 없이 안내)
     */
    retryCount: remaining.kind === 'retry' ? remaining.count : leftCount,
    /** 다시 처리할 수 없는 남은 주문 수(마스터 — 버튼 대신 고객센터 안내). 없으면 null */
    contactCount: isMaster && remaining.kind === 'contact' ? remaining.count : null,
    reason,
    setReason,
    reasonError,
    pending: mutation.isPending,
    cancel,
    retry,
    /** 이 화면에서 마지막으로 처리한 결과 */
    result,
    /** 처리 결과 한 줄(취소된 공연 — 새로고침해도 같은 수). 아니면 null */
    processed: cancelProcessedMessage(event.cancelResult),
  };
}
