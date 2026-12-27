import {
  getErrorCode,
  isApiError,
  isSessionLost,
  isUncertainChange,
  isValidationError,
} from './errors';

/** `reason`이 비었을 때(네트워크·타임아웃·파싱 실패·HTML 502) 띄우는 고정 문구 */
export const FALLBACK_ERROR_MESSAGE = '일시적인 오류가 발생했어요. 잠시 후 다시 시도해 주세요.';

/**
 * 형식·길이 검증 실패(`BAD_REQUEST`)에 띄우는 고정 문구. 이 응답의 `reason`은 필드→메시지 JSON이나 "Bad Request"라
 * 그대로 보이지 않는다(api-contract §1). 보통은 폼이 먼저 막아 여기까지 오지 않는다.
 */
export const VALIDATION_ERROR_MESSAGE = '입력한 내용을 다시 확인해 주세요.';

/** 응답을 받지 못한 변경 — 이미 반영됐을 수 있어 "다시 시도"부터 권하지 않는다(중복) */
export const UNCERTAIN_ERROR_MESSAGE =
  '처리 결과를 확인하지 못했어요. 반영됐는지 확인한 뒤 다시 시도해 주세요.';

export type ErrorNotifier = (message: string, id: string) => void;

/**
 * `src/api`는 `src/ui`를 import할 수 없어(계층 규칙) 토스트를 주입받는다. 등록은 앱 셸(`providers.tsx`)이
 * `setErrorNotifier((message, id) => toast(message, { id }))`로 한 번 한다. 등록 전에는 아무것도 띄우지 않는다.
 */
let notifier: ErrorNotifier | null = null;
export function setErrorNotifier(fn: ErrorNotifier | null) {
  notifier = fn;
}

/** 공용 에러 토스트. 같은 `id`는 한 번만 보인다(토스트가 id로 합친다) */
export function notifyError(message: string, id: string) {
  notifier?.(message, id);
}

/**
 * 그대로 보여 줄 수 없는 서버 `reason`만 덮어쓴다(영어 · 내부 용어 · 한 코드에 문구 둘). 문구는 Gosrock/DuDoong-Backend#1122의
 * "제안" 칸이다 — 백엔드가 문구를 고쳐 배포하면 이 표를 지운다. 합니다체라는 이유만으로는 넣지 않는다.
 */
const REASON_OVERRIDES: Readonly<Record<string, string>> = {
  Event_400_1: '이 공연을 관리할 권한이 없어요.',
  IssuedTicket_400_1: '내 티켓이 아니에요.',
  Redisson_500_1: '요청이 몰려 처리하지 못했어요. 잠시 후 다시 시도해 주세요.',
  Ticket_Item_400_1: '남은 티켓이 부족해요.',
  Ticket_Item_400_15: '티켓 입력값을 다시 확인해 주세요.',
  Option_400_1: '옵션 답변을 다시 확인해 주세요.',
  AUTH_401_2: '로그인이 필요해요.',
  GLOBAL_500_2: FALLBACK_ERROR_MESSAGE,
  AOP_500_1: FALLBACK_ERROR_MESSAGE,
  INFRA_500_1: FALLBACK_ERROR_MESSAGE,
  // 암호화 키가 없음(서버 설정)
  Order_409_1: FALLBACK_ERROR_MESSAGE,
  Ticket_Item_409_1: FALLBACK_ERROR_MESSAGE,
  USER_409_1: FALLBACK_ERROR_MESSAGE,
};
/** 외부 연동 실패(`FEIGN_400_1` · `KAKAO_KOE320` …) — 코드가 여럿이라 앞부분으로 본다. 위 표와 같이 지운다 */
const INTERNAL_CODE = /^(FEIGN|KAKAO)_/;

function overriddenReason(code: string): string | null {
  if (Object.hasOwn(REASON_OVERRIDES, code)) return REASON_OVERRIDES[code]!;
  return INTERNAL_CODE.test(code) ? FALLBACK_ERROR_MESSAGE : null;
}

/**
 * 공용 토스트 문구: 검증 실패 · 응답을 받지 못한 변경은 고정 문구, 그 밖은 서버 `reason` 그대로(보여 줄 수 없는 것만
 * `REASON_OVERRIDES`), 비었으면 고정 문구
 */
export function errorMessageOf(e: unknown): string {
  if (isValidationError(e)) return VALIDATION_ERROR_MESSAGE;
  if (isUncertainChange(e)) return UNCERTAIN_ERROR_MESSAGE;
  if (!isApiError(e)) return FALLBACK_ERROR_MESSAGE;
  return overriddenReason(e.code) ?? (e.reason || FALLBACK_ERROR_MESSAGE);
}

/**
 * 서버 에러를 서버 문구 그대로 토스트로(사용자 결정 2026-12-27). `handleError`의 기본 처리이고, 코드별 **동작**(다시 읽기 · 이동 · 동의
 * 풀기)이 있는 처리기도 이것으로 알린 뒤 동작한다. id는 `mutation:<코드>`. 세션 상실은 알리지 않는다
 */
export function toastError(e: unknown) {
  if (isSessionLost(e)) return;
  notifyError(errorMessageOf(e), `mutation:${getErrorCode(e) ?? 'UNKNOWN'}`);
}
