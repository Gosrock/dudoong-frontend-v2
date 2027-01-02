'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef, useState } from 'react';

import { hostCheckInMutation } from '@/api/check-in/mutations';
import { isSessionLost } from '@/api/errors';
import { handleError } from '@/api/handle-error';
import { invalidateEventStatus } from '@/features/hosting/shared/model/event-cache';
import { invalidateAfterScan } from '@/features/hosting/shared/model/qr-cache';
import {
  EVENT_NOT_CHECKABLE_MESSAGE,
  HOST_SCAN_BLOCK_MESSAGE,
  hostScanBlockOf,
  hostScanErrorOutcome,
  type HostScanFailure,
  isRepeatedScan,
  looksLikeTicket,
  markSeen,
  normalizeScanValue,
  SCAN_COOLDOWN_MS,
  type SeenScans,
} from '@/features/hosting/shared/model/qr-check-in-rules';
import { useEventScope } from '@/features/hosting/shared/model/useEventScope';
import {
  type CheckInResultView,
  checkInResultView,
} from '@/features/shared/checkin-result/model/checkin-result';
import {
  trackCheckIn,
  trackCheckInError,
  trackCheckInInvalid,
} from '@/features/shared/checkin-result/model/track-check-in';
import { tryCatch } from '@/utils/try-catch';

export type HostScanState =
  | { status: 'idle' }
  /** PQ-2 요청 중 */
  | { status: 'checking'; value: string }
  /** 결과 5종(+ 모르는 값 UNKNOWN) — `features/shared/checkin-result`의 호스트 화면 상태 */
  | { status: 'result'; value: string; view: Extract<CheckInResultView, { kind: 'result' }> }
  /** 티켓 QR이 아니다(64자 넘음 · 서버 400 `BAD_REQUEST`) */
  | { status: 'invalidQr' }
  /** `Event_400_27` — 스캔 사이에 공연이 준비중·지난 공연이 됐다 */
  | { status: 'eventNotCheckable'; message: string }
  /** 네트워크·서버 실패(다시 시도) 또는 403·404 */
  | { status: 'failed'; value: string; failure: HostScanFailure };

/** `submitScan`이 한 일 — V 카메라가 소리·진동을 고를 때 쓴다 */
export type ScanSubmitOutcome =
  /** PQ-2를 보냈다 */
  | 'sent'
  /** 요청 중이라 다음 값으로 대기시켰다(가장 최근 값 하나만) */
  | 'queued'
  /** 성공이 아닌 결과가 떠 있어 보내지 않았다 — [다음 스캔] · [다시 시도]를 눌러야 다음을 읽는다 */
  | 'held'
  /** 빈 값 · 요청 중인 값과 같음 · 이미 처리했고 아직 보이는 값 */
  | 'ignored'
  /** 티켓 QR이 아니다 */
  | 'invalid'
  /** 공연 상태가 입장 처리를 막는다 */
  | 'blocked';

const isEntered = (s: HostScanState) => s.status === 'result' && s.view.result === 'ENTERED';

/**
 * [호스트가 스캔] 모드(PQ-2, plan P13b). V의 카메라(`@yudiel/react-qr-scanner`)가 인식할 때마다(보이는 동안 0.5초마다)
 * `submitFrame(values)`를 부른다. UI 동작은 없다. 공연 스코프 레이아웃 안에서 쓴다(GE-3 `useEventScope`).
 *
 * - 공연 상태: OPEN·정산중만(`block`·`blockMessage`). 막혔으면 요청하지 않는다
 * - 결과(200 + `result`) → `checkInResultView(…, 'host')`. 현장 확인 이름은 `ownerName`. 결과마다 GQ-1을 다시 읽는다
 * - 연속 스캔(patterns §19): 처리한 값은 `cooldownMs` 동안 안 보여야 다시 보낸다, 요청 중 들어온 다른 값은 하나만 대기시켰다가 이어서 보낸다
 * - **결과가 성공(`ENTERED`)이 아니면 남긴다**(사용자 결정 2026-12-24, 코드 전수 리뷰 6-3): 대기 값도 새로 보이는 값도 보내지 않고
 *   `reset()`(대기 값이 있으면 그 값을 보낸다)이나 `retry()`를 기다린다 — 취소된 티켓의 결과가 다음 "입장 완료"에 묻히지 않는다
 * - `Event_400_27` → `eventNotCheckable` + GE-3 다시 읽기. 네트워크·5xx → `failed` + `retry()`(같은 값, 쿨다운 무시).
 *   에러는 모두 화면이 맡는다(`handleError`의 `otherwise` — 공용 토스트 없음). 세션 상실은 이동이 맡는다
 * - `reset()` — 결과·실패를 지우고 대기 값을 보낸다. 없으면 다음 스캔을 기다린다(요청 중이면 무시)
 */
export function useHostScan(
  eventId: string,
  { cooldownMs = SCAN_COOLDOWN_MS, now = () => Date.now() } = {},
) {
  const queryClient = useQueryClient();
  const { event } = useEventScope(eventId);
  const block = hostScanBlockOf(event.status);
  const [state, setState] = useState<HostScanState>({ status: 'idle' });

  const seen = useRef<SeenScans>(new Map());
  /** 성공이 아닌 결과가 떠 있다 */
  const held = useRef(false);
  const pendingValue = useRef<string | null>(null);
  const queued = useRef<string | null>(null);

  // GQ-1 다시 읽기는 화면이 사라져도 해야 하므로 옵션의 onSuccess에 둔다(기다리지 않는다)
  const mutation = useMutation({
    ...hostCheckInMutation(eventId),
    onSuccess: (res) => {
      trackCheckIn({ event_id: eventId, method: 'host_qr' }, res);
      void invalidateAfterScan(queryClient, eventId, res.result);
    },
  });
  const { mutateAsync } = mutation;

  /**
   * 요청이 끝났다 — 마지막으로 보인 시각을 끝난 때로 옮긴다. 성공이면 대기 값을 돌려주고(이어서 보낸다), 성공이 아니면
   * 대기 값을 둔 채 멈춘다. `keepQueue`가 false면 대기 값을 버린다
   */
  const finish = useCallback(
    (value: string, next: HostScanState | null, keepQueue: boolean): string | null => {
      pendingValue.current = null;
      markSeen(seen.current, value, now(), cooldownMs);
      if (next) setState(next);
      if (!keepQueue) queued.current = null;
      held.current = next !== null && next.status !== 'idle' && !isEntered(next);
      if (held.current) return null;
      const q = queued.current;
      queued.current = null;
      return q;
    },
    [now, cooldownMs],
  );

  const send = useCallback(
    (first: string) => {
      const run = (value: string) => {
        pendingValue.current = value;
        held.current = false;
        markSeen(seen.current, value, now(), cooldownMs);
        setState({ status: 'checking', value });
        const then = (next: string | null) => {
          if (next !== null) run(next);
        };
        void (async () => {
          // 성공 뒤 대기 값을 이어 보내므로(`then` → `run`) try 블록에 넣지 않고 tryCatch로 받는다
          const [res, error] = await tryCatch(mutateAsync({ ticketUuid: value }));
          if (!error) {
            const view = checkInResultView(res, 'host');
            // 호스트 스캔에 SELECT_TICKET이 오면 checkInResultView가 UNKNOWN으로 바꾼다 — `select`는 오지 않는다
            then(
              finish(
                value,
                view.kind === 'result' ? { status: 'result', value, view } : { status: 'idle' },
                true,
              ),
            );
            return;
          }
          if (isSessionLost(error)) {
            finish(value, null, false);
            return;
          }
          trackCheckInError({ event_id: eventId, method: 'host_qr' }, error);
          handleError(
            error,
            {},
            {
              otherwise: (e) => {
                const outcome = hostScanErrorOutcome(e);
                if (outcome.kind === 'eventNotCheckable') {
                  finish(
                    value,
                    { status: 'eventNotCheckable', message: EVENT_NOT_CHECKABLE_MESSAGE },
                    false,
                  );
                  void invalidateEventStatus(queryClient, eventId);
                } else if (outcome.kind === 'invalidQr') {
                  then(finish(value, { status: 'invalidQr' }, true));
                } else {
                  then(finish(value, { status: 'failed', value, failure: outcome.failure }, true));
                }
              },
            },
          );
        })();
      };
      run(first);
    },
    [mutateAsync, now, cooldownMs, finish, queryClient, eventId],
  );

  const submitScan = useCallback(
    (raw: string): ScanSubmitOutcome => {
      if (block !== null) return 'blocked';
      const scan = normalizeScanValue(raw);
      if (scan.kind === 'empty') return 'ignored';
      const value = scan.kind === 'ticket' ? scan.ticketUuid : raw.trim();
      if (pendingValue.current === value) return 'ignored';
      if (isRepeatedScan(value, seen.current, now(), cooldownMs)) {
        markSeen(seen.current, value, now(), cooldownMs);
        return 'ignored';
      }
      if (held.current) return 'held';
      if (scan.kind === 'invalid') {
        // 요청 중이면 적어 두지 않는다 — 아직 보이면 다음 판독이 다시 넘긴다
        if (pendingValue.current === null) {
          markSeen(seen.current, value, now(), cooldownMs);
          held.current = true;
          trackCheckInInvalid({ event_id: eventId, method: 'host_qr' });
          setState({ status: 'invalidQr' });
        }
        return 'invalid';
      }
      if (pendingValue.current !== null) {
        queued.current = value;
        return 'queued';
      }
      send(value);
      return 'sent';
    },
    [block, now, cooldownMs, send, eventId],
  );

  /**
   * 한 화면에서 같이 읽힌 값들(카메라). 티켓이 하나라도 있으면 나머지(포스터 등)는 버린다 — 옆에 걸린 QR이 티켓 결과를 덮거나
   * 스캔을 멈추지 않게. 버린 값도 본 것으로 적어, 티켓을 치운 뒤 그 QR만 남아도 읽지 않는다. 티켓이 여럿이면 하나를 보내고
   * 나머지는 대기하거나 다음 판독에서 다시 온다
   */
  const submitFrame = useCallback(
    (raws: readonly string[]) => {
      const values = [...new Set(raws)];
      const tickets = values.filter(looksLikeTicket);
      if (tickets.length === 0) {
        values.forEach(submitScan);
        return;
      }
      for (const raw of values) {
        if (!looksLikeTicket(raw)) markSeen(seen.current, raw.trim(), now(), cooldownMs);
      }
      tickets.forEach(submitScan);
    },
    [submitScan, now, cooldownMs],
  );

  /**
   * 같은 값을 다시 보낸다 — 쿨다운을 보지 않는다(같은 QR을 3초 안에 다시 찍으면 무시되므로). `failed`(다시 시도할 수 있는 것)와
   * 알 수 없는 결과(`UNKNOWN`)일 때 — P13b-GUI 매핑 가이드(`1411:7760`)가 UNKNOWN을 네트워크 · 서버 실패와 같은 [다시 시도] 카드로 묶었다
   */
  const retry = useCallback(() => {
    const value =
      state.status === 'failed' && state.failure.canRetry
        ? state.value
        : state.status === 'result' && state.view.result === 'UNKNOWN'
          ? state.value
          : null;
    if (value === null) return;
    if (pendingValue.current !== null || block !== null) return;
    send(value);
  }, [state, block, send]);

  const reset = useCallback(() => {
    if (pendingValue.current !== null) return;
    held.current = false;
    const next = queued.current;
    queued.current = null;
    if (next !== null && block === null) send(next);
    else setState({ status: 'idle' });
  }, [block, send]);

  return {
    state,
    /** 스캔 값 하나를 넣는다(판독 값 주입) */
    submitScan,
    /** 카메라가 한 번에 읽은 값들을 넣는다(V 카메라의 인식 콜백) */
    submitFrame,
    retry,
    reset,
    /** 요청 중 */
    checking: mutation.isPending,
    /** 공연 상태가 입장 처리를 막는 이유(준비중 · 지난 공연 · 모르는 상태) */
    block,
    blockMessage: block ? HOST_SCAN_BLOCK_MESSAGE[block] : null,
  };
}
