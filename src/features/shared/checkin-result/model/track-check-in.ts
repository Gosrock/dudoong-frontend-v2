import type { CheckInResponse } from '@/api/check-in/schema';
import { trackErrorShown } from '@/api/error-tracking';
import { getErrorCode, getErrorStatus, isSessionLost, isValidationError } from '@/api/errors';
import type { CheckInFailReason, CheckInTarget } from '@/utils/analytics/events';
import { trackEvent } from '@/utils/analytics/gtag';

import { type CheckInResultView, checkInResultView } from './checkin-result';

type FailedResult = Exclude<Extract<CheckInResultView, { kind: 'result' }>['result'], 'ENTERED'>;

const RESULT_REASON: Record<FailedResult, CheckInFailReason> = {
  ALREADY_ENTERED: 'already_entered',
  OTHER_EVENT: 'other_event',
  CANCELED: 'canceled',
  GIFT_PENDING: 'gift_pending',
  UNKNOWN: 'unknown',
};

const CODE_REASON: Readonly<Record<string, CheckInFailReason>> = {
  Event_400_26: 'invalid_code',
  Event_400_5: 'event_not_open',
  Event_400_27: 'event_not_open',
  IssuedTicket_400_1: 'not_my_ticket',
};

function reasonOfError(e: unknown): CheckInFailReason {
  const code = getErrorCode(e);
  if (code !== null && Object.hasOwn(CODE_REASON, code)) return CODE_REASON[code]!;
  if (isValidationError(e)) return 'invalid_code';
  const status = getErrorStatus(e);
  if (status === 0) return 'network';
  if (status === 403) return 'forbidden';
  if (status === 404) return 'not_found';
  return 'server_error';
}

/** 입장하지 못했다(`check_in_fail`). 입장 완료면 보내지 않는다 */
export function trackCheckInResult(
  target: CheckInTarget,
  view: Extract<CheckInResultView, { kind: 'result' }>,
) {
  if (view.result === 'ENTERED') return;
  trackEvent('check_in_fail', { ...target, reason: RESULT_REASON[view.result] });
}

/** 티켓 값이 아니라 요청을 보내지 않았다 */
export const trackCheckInInvalid = (target: CheckInTarget) =>
  trackEvent('check_in_fail', { ...target, reason: 'invalid_code' });

/** 입장 요청이 실패했다 — 이유와 함께 에러 코드(`error_shown`)도 센다. 세션 상실은 세지 않는다 */
export function trackCheckInError(target: CheckInTarget, e: unknown) {
  if (isSessionLost(e)) return;
  trackErrorShown(e);
  trackEvent('check_in_fail', { ...target, reason: reasonOfError(e) });
}

/**
 * 입장 요청의 답 — 입장 완료면 `check_in`, 아니면 `check_in_fail`. `useMutation`의 `onSuccess`에서 부른다: 요청마다 한 번이라 카메라가
 * 같은 QR을 계속 읽어도 쌓이지 않는다(스캔 훅이 한 번만 보낸다). 고르라는 답(`SELECT_TICKET`)은 실패가 아니다
 */
export function trackCheckIn(target: CheckInTarget, res: CheckInResponse) {
  if (res.result === 'ENTERED') {
    trackEvent('check_in', target);
    return;
  }
  const view = checkInResultView(res, target.method === 'self_qr' ? 'self' : 'host');
  if (view.kind === 'result') trackCheckInResult(target, view);
}
