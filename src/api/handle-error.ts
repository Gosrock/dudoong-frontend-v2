import { toastError } from './error-toast';
import { trackErrorShown } from './error-tracking';
import { type ApiError, getErrorCode, isApiError, isSessionLost } from './errors';

/** 코드 → 화면 처리(동작). 문구는 새로 쓰지 않고 `toastError(e)`로 서버 것을 보인다. 키는 백엔드 에러 코드(`Order_400_22`, `BAD_REQUEST` …) */
export type ErrorCodeHandlers = Readonly<Record<string, (error: ApiError) => void>>;

export type HandleErrorOptions = {
  /**
   * 표에 없는 에러를 공용 토스트 대신 화면이 맡을 때(예: 셀프 체크인 → 결과 화면). 세션 상실에는 부르지 않는다.
   */
  otherwise?: (error: unknown) => void;
};

/**
 * 변경 실패의 기본 처리(tech-decisions §4, patterns §4-5). `catch` 또는 `tryCatch`의 에러를 넘긴다. 순서대로 하나만 한다.
 *
 * ```ts
 * try {
 *   const order = await mutation.mutateAsync(body);
 *   router.replace(orderCreatedHref(order.orderUuid));
 * } catch (e) {
 *   handleError(e, {
 *     // 동작이 있는 코드만 — 문구만 있으면 적지 않는다(4번이 서버 문구로 알린다)
 *     Order_400_5: (err) => { toastError(err); refetchOrder(); },
 *   });
 * }
 * ```
 * 1. 세션 상실(`SessionLostError`) — 아무것도 하지 않는다(인증 처리가 로그인으로 보낸다)
 * 2. `handlers`에 코드가 있으면 그 처리
 * 3. `otherwise`가 있으면 그 처리
 * 4. 공용 토스트(`toastError`) — 서버 `reason` 그대로(없으면 고정 문구, 검증 실패 `BAD_REQUEST`는 `VALIDATION_ERROR_MESSAGE`)
 *
 * 1번이 아니면 어느 처리로 가든 통계(`error_shown`)를 한 번 센다 — 칸 오류 · 결과 화면으로 보이는 실패도 빠지지 않는다.
 * 로그는 전역 `MutationCache.onError`가 모든 변경 실패에 남기므로 여기서 다시 남기지 않는다.
 */
export function handleError(
  error: unknown,
  handlers: ErrorCodeHandlers = {},
  options: HandleErrorOptions = {},
): void {
  if (isSessionLost(error)) return;
  trackErrorShown(error);
  const code = getErrorCode(error);
  if (code !== null && isApiError(error) && Object.hasOwn(handlers, code)) {
    handlers[code]!(error);
    return;
  }
  if (options.otherwise) {
    options.otherwise(error);
    return;
  }
  toastError(error);
}

/**
 * 코드 표 → `handleError` 처리기(코드 패턴 점검 A23, 2026-11-02). `Object.fromEntries(Object.entries(TABLE).map(…))`를 화면마다 다시 쓰지 않는다.
 *
 * ```ts
 * handleError(e, {
 *   ...handlersFrom(OPTION_FIELD_ERRORS, ({ field, message }) => setServerErrors((p) => ({ ...p, [field]: message }))),
 *   Event_400_17: (err) => { toastError(err); reloadEvent(); },
 * });
 * ```
 * 표의 값·코드·에러를 받는다. 표에 없는 코드는 그대로 공용 처리(`handleError` 2~4번)로 간다.
 */
export function handlersFrom<T>(
  table: Readonly<Record<string, T>>,
  onCode: (value: T, code: string, error: ApiError) => void,
): ErrorCodeHandlers {
  return Object.fromEntries(
    Object.entries(table).map(([code, value]) => [
      code,
      (error: ApiError) => onCode(value, code, error),
    ]),
  );
}
