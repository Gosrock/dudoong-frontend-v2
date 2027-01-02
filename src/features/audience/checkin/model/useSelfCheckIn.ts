'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';

import { selfCheckInMutation, selfCheckInPreviewMutation } from '@/api/check-in/mutations';
import type { CheckInResponse, CheckInTicket, SelfCheckInRequest } from '@/api/check-in/schema';
import { getErrorCode, isSessionLost, isUncertainChange } from '@/api/errors';
import { myTicketsQuery } from '@/api/my-ticket/queries';
import type { MyTickets } from '@/api/my-ticket/schema';
import { confirmLost, readNow } from '@/api/uncertain';
import {
  type CheckInResultView,
  checkInResultView,
} from '@/features/shared/checkin-result/model/checkin-result';
import {
  trackCheckIn,
  trackCheckInError,
  trackCheckInResult,
} from '@/features/shared/checkin-result/model/track-check-in';
import { tryCatch } from '@/utils/try-catch';

import { keepCheckInToken } from './check-in-token';
import {
  SELF_CHECK_IN_ERRORS,
  selfCheckInError,
  type SelfCheckInErrorView,
} from './self-check-in-errors';
import { previewStep, type SelfCheckInEvent } from './self-check-in-preview';

const SELF = { method: 'self_qr' } as const;

type ResultView = Extract<CheckInResultView, { kind: 'result' }>;

/** 여러 장 입장의 티켓 한 장. 이미 입장한 티켓도 `entered` */
export type BatchRow = { ticket: CheckInTicket; entered: boolean };

export type SelfCheckInState =
  /** 열린 직후 — 공연 정보와 내 티켓을 읽는 중(PQ-5b, 입장 처리하지 않는다) */
  | { status: 'previewing' }
  /**
   * [입장하기]를 누르기 전. 되돌릴 수 없어 확인 단계를 둔다(이슈 #106 §6). `ticket`은 입장할 내 티켓 — 미리보기를 못 받았으면 null
   */
  | { status: 'ready'; ticket: CheckInTicket | null }
  /** 요청 중. 고른 뒤면 `candidates`로 고르는 화면을 그대로 두고, 첫 요청 · [다시 시도]면 null */
  | { status: 'checking'; candidates: CheckInTicket[] | null }
  /** 여러 장 — 입장할 티켓을 고른다 */
  | { status: 'select'; candidates: CheckInTicket[] }
  /** `qrTicketNo` — [내 티켓 QR 보기]로 열 티켓 번호(모르면 null) */
  | { status: 'result'; view: ResultView; qrTicketNo: string | null }
  /** 두 장 이상 보내 한 장이라도 입장함 */
  | { status: 'batch'; rows: BatchRow[] }
  | { status: 'error'; error: SelfCheckInErrorView };

/** 한 장을 보낸 결과. `stop` — 남은 티켓도 같은 이유로 안 되거나(QR · 공연) 연결이 끊겨 더 보내지 않는다 */
type Outcome =
  | { kind: 'result'; view: ResultView; ticketNo: string | null }
  | { kind: 'error'; error: SelfCheckInErrorView; stop: boolean };

const isEntered = (o: Outcome) =>
  o.kind === 'result' && (o.view.result === 'ENTERED' || o.view.result === 'ALREADY_ENTERED');

const reasonOf = (o: Outcome) => (o.kind === 'result' ? o.view.result : o.error.kind);

/** 한 장도 입장하지 못했을 때 — 이유가 모두 같으면 그 화면, 섞였으면 "입장 처리를 하지 못했어요"(여러 장 전부 실패는 디자인 없음) */
function noneEntered(outcomes: Outcome[], tickets: CheckInTicket[]): SelfCheckInState {
  const first = outcomes[0]!;
  const same = outcomes.every((o) => reasonOf(o) === reasonOf(first));
  if (!same) return { status: 'error', error: SELF_CHECK_IN_ERRORS.FAILED };
  if (first.kind === 'error') return { status: 'error', error: first.error };
  return {
    status: 'result',
    // 여러 장이라 한 장의 티켓 정보는 보이지 않는다
    view: { ...first.view, ticket: null },
    qrTicketNo: tickets[0]!.issuedTicketNo,
  };
}

/**
 * 관객 셀프 체크인(`/check-in?token=…`, plan P8c). 보호 화면이라 게이트가 세션을 확정한 뒤에 돈다.
 *
 * - 열리면 미리보기(PQ-5b)로 공연(`event`)과 내 티켓을 읽는다. 1장이면 `ready`, 여러 장이면 바로 `select`, 입장할 티켓이 없으면
 *   `result`(`previewStep`). 잘못된 QR · 열려 있지 않은 공연은 그 에러 화면
 * - 그 밖의 미리보기 실패(망 끊김 · 5xx · 옛 서버 404)는 막지 않는다 — 공연 정보 없는 `ready`로 이어 가고, 입장 요청이 실패하면 그때
 *   [다시 시도]가 나온다(🤖 줄 선 관객을 읽기 실패로 멈추지 않게)
 * - **입장 요청은 사용자가 `start()`([입장하기])나 `enter()`를 눌러야** 나간다(이슈 #106 §6 — 되돌릴 수 없다). `start()`는 화면에
 *   보인 티켓을 `ticketUuid`로 보내고, 티켓을 모르면 토큰만 보낸다. 시간 제한은 하지 않는다(서비스 운영자 결정 2026-11-01)
 * - 토큰만 보내 `SELECT_TICKET`이면 후보를 돌려준다. `enter(ticketUuids)`가 고른 티켓을 `{token, ticketUuid}`로 **한 장씩 차례로** 보낸다
 *   (서버는 한 요청에 한 장만 받는다 — B105). 한 장이면 `result`, 여러 장이면 모아서 `batch`(#608)
 * - 응답이 끊기면 다시 보내지 않고 내 티켓 목록(T-1)으로 입장했는지 본다(`confirmLost`). 끝내 모르면 거기서 멈춘다
 * - 토큰이 없거나 모양이 틀리면(`token === null`) 요청 없이 `INVALID_QR`
 * - 미리보기는 표시용이다 — 결과는 언제나 PQ-5의 `result`로 판단한다. 토큰은 쿼리 키 · 로그 · 주소에 넣지 않는다
 * - 에러는 모두 화면이 맡는다(공용 토스트 없음). 세션 상실은 이동이 맡으므로 상태를 바꾸지 않는다
 */
export function useSelfCheckIn(token: string | null) {
  const queryClient = useQueryClient();
  const [state, setState] = useState<SelfCheckInState>(() =>
    token === null
      ? { status: 'error', error: SELF_CHECK_IN_ERRORS.INVALID_QR }
      : { status: 'previewing' },
  );
  const [event, setEvent] = useState<SelfCheckInEvent | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const candidatesRef = useRef<CheckInTicket[]>([]);
  /** 마지막으로 보낸 티켓. 비어 있으면 토큰만 보냈다 — [다시 시도]가 고른 티켓만 다시 보내게 */
  const targetsRef = useRef<CheckInTicket[]>([]);

  const { mutateAsync } = useMutation({
    mutationFn: (body: SelfCheckInRequest, context) => {
      const send = selfCheckInMutation().mutationFn!;
      // 토큰만 보낸 요청은 어느 티켓인지 몰라 확인할 수 없다
      if (body.ticketUuid === undefined) return send(body, context);
      return confirmLost<CheckInResponse, SelfCheckInRequest>(send, async ({ ticketUuid }) => {
        // 상세(T-2)는 승인 알림을 읽음 처리해 목록으로 본다
        const { groups } = await readNow<MyTickets>(queryClient, myTicketsQuery());
        const now = groups.flatMap((g) => g.tickets).find((t) => t.ticketUuid === ticketUuid);
        const ticket = candidatesRef.current.find((c) => c.ticketUuid === ticketUuid);
        if (now?.entrance !== 'DONE' || !ticket) return null;
        return {
          result: 'ENTERED',
          ticket: { ...ticket, entrance: now.entrance, enteredAt: now.enteredAt },
          candidates: [],
        };
      })(body, context);
    },
    onSuccess: (res) => trackCheckIn(SELF, res),
  });

  const { mutateAsync: readPreview } = useMutation(selfCheckInPreviewMutation());
  /** 미리보기를 읽어 첫 화면을 정한다. 못 읽으면 `fallback` */
  const openPreview = useCallback(
    async (currentToken: string, fallback: SelfCheckInState) => {
      const [preview, e] = await tryCatch(readPreview({ token: currentToken }));
      if (e) {
        if (isSessionLost(e)) {
          // 로그인하고 `/check-in`으로 돌아오면 이어서 한다
          keepCheckInToken(currentToken);
          return;
        }
        const error = selfCheckInError(getErrorCode(e));
        if (error.kind !== 'INVALID_QR' && error.kind !== 'EVENT_NOT_OPEN') {
          setState(fallback);
          return;
        }
        trackCheckInError(SELF, e);
        setState({ status: 'error', error });
        return;
      }
      setEvent(preview.event);
      const step = previewStep(preview);
      if (step.kind === 'select') {
        candidatesRef.current = step.candidates;
        setState({ status: 'select', candidates: step.candidates });
      } else if (step.kind === 'confirm') {
        if (step.ticket) candidatesRef.current = [step.ticket];
        setState({ status: 'ready', ticket: step.ticket });
      } else {
        const { view } = step;
        // 입장 요청 없이 끝난다 — 여기서 센다
        trackCheckInResult(SELF, view);
        setState({ status: 'result', view, qrTicketNo: view.ticket?.issuedTicketNo ?? null });
      }
    },
    [readPreview],
  );
  // Strict Mode 이중 effect에서도 한 번만
  const previewed = useRef(false);
  useEffect(() => {
    if (token === null || previewed.current) return;
    previewed.current = true;
    void openPreview(token, { status: 'ready', ticket: null });
  }, [token, openPreview]);

  // state는 다시 그린 뒤에야 바뀌어 같은 틱의 둘째 호출이 요청을 또 보냈다 — ref로 막는다(직접 써 보기 2026-12-19)
  const busy = useRef(false);
  const run = useCallback(async (job: () => Promise<void>) => {
    if (busy.current) return;
    busy.current = true;
    setSubmitting(true);
    try {
      await job();
    } catch (e) {
      // 세션 상실만 여기로 온다 — 로그인으로 옮겨 가므로 화면은 그대로
      if (!isSessionLost(e)) throw e;
    } finally {
      busy.current = false;
      setSubmitting(false);
    }
  }, []);

  /** PQ-5 한 번. 세션 상실이면 던진다 */
  const request = useCallback(
    async (body: SelfCheckInRequest): Promise<Outcome | { kind: 'select' }> => {
      try {
        const res = await mutateAsync(body);
        const view = checkInResultView(res, 'self');
        if (view.kind === 'result') {
          return { kind: 'result', view, ticketNo: res.ticket?.issuedTicketNo ?? null };
        }
        candidatesRef.current = view.candidates;
        return { kind: 'select' };
      } catch (e) {
        if (isSessionLost(e)) {
          // 로그인하고 `/check-in`으로 돌아오면 이어서 한다(주소에는 토큰이 없다)
          keepCheckInToken(body.token);
          throw e;
        }
        trackCheckInError(SELF, e);
        const error = selfCheckInError(getErrorCode(e));
        const stop =
          error.kind === 'INVALID_QR' || error.kind === 'EVENT_NOT_OPEN' || isUncertainChange(e);
        return { kind: 'error', error, stop };
      }
    },
    [mutateAsync],
  );

  /** 한 장(또는 토큰만) */
  const sendOne = useCallback(
    async (body: SelfCheckInRequest, pickedNo: string | null) => {
      const outcome = await request(body);
      if (outcome.kind === 'select') {
        setState({ status: 'select', candidates: candidatesRef.current });
      } else if (outcome.kind === 'error') {
        setState({ status: 'error', error: outcome.error });
      } else {
        const { view, ticketNo } = outcome;
        setState({ status: 'result', view, qrTicketNo: ticketNo ?? pickedNo });
      }
    },
    [request],
  );

  /** 고른 티켓을 차례로. `before`는 [다시 시도] 전의 줄(이미 입장한 티켓을 남긴다) */
  const sendMany = useCallback(
    async (currentToken: string, tickets: CheckInTicket[], before: BatchRow[] | null) => {
      const outcomes: Outcome[] = [];
      for (const { ticketUuid } of tickets) {
        const last = outcomes.at(-1);
        if (last?.kind === 'error' && last.stop) {
          outcomes.push(last);
          continue;
        }
        const outcome = await request({ token: currentToken, ticketUuid: ticketUuid! });
        // 티켓을 정해 보내면 고르라는 답은 오지 않는다(계약 밖) — 실패로 센다
        outcomes.push(
          outcome.kind === 'select'
            ? { kind: 'error', error: SELF_CHECK_IN_ERRORS.FAILED, stop: false }
            : outcome,
        );
      }
      const entered = new Set(
        tickets.filter((_, i) => isEntered(outcomes[i]!)).map((t) => t.ticketUuid),
      );
      const rows = (before ?? tickets.map((ticket) => ({ ticket, entered: false }))).map((r) => ({
        ...r,
        entered: r.entered || entered.has(r.ticket.ticketUuid),
      }));
      setState(
        rows.some((r) => r.entered) ? { status: 'batch', rows } : noneEntered(outcomes, tickets),
      );
    },
    [request],
  );

  const sendTickets = useCallback(
    (currentToken: string, tickets: CheckInTicket[]) => {
      targetsRef.current = tickets;
      const only = tickets.length === 1 ? tickets[0]! : null;
      return only
        ? sendOne({ token: currentToken, ticketUuid: only.ticketUuid! }, only.issuedTicketNo)
        : sendMany(currentToken, tickets, null);
    },
    [sendOne, sendMany],
  );

  const started = useRef(false);
  /** [입장하기] — 첫 요청은 한 번만(두 번 눌러도) */
  const start = useCallback(() => {
    if (token === null || state.status !== 'ready' || started.current) return;
    started.current = true;
    const { ticket } = state;
    void run(async () => {
      setState({ status: 'checking', candidates: null });
      // 보인 티켓을 정해 보낸다 — 그사이 티켓이 늘거나 바뀌어도 다른 티켓이 입장되지 않는다
      if (ticket?.ticketUuid) await sendTickets(token, [ticket]);
      else await sendOne({ token }, null);
    });
  }, [token, state, run, sendOne, sendTickets]);

  /** [N장 입장하기] — 고른 후보를 보낸다 */
  const enter = useCallback(
    (ticketUuids: string[]) => {
      if (token === null) return;
      const candidates = candidatesRef.current;
      const tickets = candidates.filter(
        (c) => c.ticketUuid !== null && ticketUuids.includes(c.ticketUuid),
      );
      if (tickets.length === 0) return;
      void run(async () => {
        setState({ status: 'checking', candidates });
        await sendTickets(token, tickets);
      });
    },
    [token, run, sendTickets],
  );

  /**
   * [다시 시도]. 일부만 입장했으면 못 한 티켓만, 고른 티켓이 모두 실패했으면 그 티켓들을, 첫 요청이 실패했으면 토큰만 다시 보낸다.
   * 고른 뒤에는 토큰만 보내지 않는다 — 남은 티켓이 한 장이면 서버가 고르지 않은 그 티켓을 바로 입장시킨다
   */
  const retry = useCallback(() => {
    if (token === null) return;
    void run(async () => {
      if (state.status === 'batch') {
        const failed = state.rows.filter((r) => !r.entered).map((r) => r.ticket);
        if (failed.length > 0) await sendMany(token, failed, state.rows);
        return;
      }
      setState({ status: 'checking', candidates: null });
      if (targetsRef.current.length > 0) await sendTickets(token, targetsRef.current);
      else await sendOne({ token }, null);
    });
  }, [token, run, state, sendMany, sendTickets, sendOne]);

  /**
   * [티켓 다시 고르기] — 내 티켓이 바뀐 것이라 미리보기부터 다시 읽는다. 전에 읽은 목록만 보이면 방금 거절된 티켓을 되풀이해 고르게 된다.
   * 못 읽으면 전 목록
   */
  const reselect = useCallback(() => {
    if (token === null) return;
    void run(async () => {
      started.current = false;
      targetsRef.current = [];
      setState({ status: 'previewing' });
      await openPreview(token, { status: 'select', candidates: candidatesRef.current });
    });
  }, [token, run, openPreview]);

  return { state, event, start, enter, retry, reselect, submitting };
}
