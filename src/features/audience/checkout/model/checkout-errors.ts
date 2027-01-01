/**
 * 주문 생성(P11/O-1) 에러 뒤의 **동작** — patterns §24 P7 행. 문구는 서버 `reason`을 그대로 토스트로 보인다(`toastError` — 사용자 결정
 * 2026-12-27, Q98). 동작이 없는 코드(입금자명 · 옵션 답 · 금액 변경 등)는 적지 않는다 — `handleError`의 기본 토스트로 간다.
 */

import { errorMessageOf } from '@/api/error-toast';
import { isApiError } from '@/api/errors';

export type CheckoutErrorAction = {
  /** GP-5와 O-0을 다시 읽는다(잔여 · 상한 갱신). `leave`면 GP-5만 — 떠날 화면의 O-0은 404가 될 수 있다 */
  refetchTickets?: true;
  /** 공연 상세(티켓 선택)로 돌려보낸다 */
  leave?: true;
  /** 동의 칸을 풀고 지금 보이는 문구로 다시 동의받는다(동의 강제, #840) */
  recheckAgreement?: true;
  /** 주문이 만들어졌는지 모르는 실패 — 다음 제출이 같은 `Idempotency-Key`를 다시 쓴다(백엔드 #923, #914 답 1) */
  retrySameKey?: true;
};

/** 코드 → 동작. `handleError` 표의 키가 이 표의 키다 */
export const CHECKOUT_ERROR_ACTIONS: Readonly<Record<string, CheckoutErrorAction>> = {
  // 오픈 전 · 시작 후 · 호스트가 취소한 공연(E-11, 백엔드 #932)
  Event_400_5: { leave: true },
  Event_400_6: { leave: true },
  Event_400_30: { leave: true },
  Event_404_1: { leave: true },
  // 판매 중 아님 · 다른 공연 티켓
  Ticket_Item_400_10: { refetchTickets: true, leave: true },
  Ticket_Item_404_1: { refetchTickets: true, leave: true },
  // 재고 부족 · 1인 제한 · 승인 대기 포함 1인 제한
  Ticket_Item_400_1: { refetchTickets: true },
  Ticket_Item_400_6: { refetchTickets: true },
  Order_400_15: { refetchTickets: true },
  Agreement_400_1: { recheckAgreement: true },
  // 무료 선착순 확정 중 · 락 대기 10초 초과
  Order_400_26: { retrySameKey: true },
  Redisson_500_1: { retrySameKey: true },
};

/** 보내기 전 검사 — 두둥티켓인데 입금자명(닉네임)이 비었다. 칸에서 못 고친다 */
export const DEPOSITOR_NAME_MISSING =
  '입금자명이 올바르지 않아요. 프로필에서 닉네임을 확인해 주세요.';

/** 금액이 바뀌었는데 O-0도 읽지 못했다 — 화면은 옛 금액 그대로다. 다시 내면 서버가 또 막고 다시 읽는다 */
export const AMOUNT_REREAD_FAILED =
  '티켓 금액이 바뀌었는데 새 금액을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.';

/** 서버 답이 없는 실패(TIMEOUT · NETWORK · 해석 실패) — 서버 문구가 없다. 다시 누르면 같은 키라 앞 주문을 돌려받는다(백엔드 #923) */
export const ORDER_UNCERTAIN = '주문 결과를 확인하지 못했어요. 다시 눌러도 주문이 중복되지 않아요.';

/** 서버가 무엇이라 답했는지 모르는 코드 — 래퍼가 아니거나(nginx HTML 등) `code`가 없다(`src/api/client.ts` `unwrap`) */
const UNREADABLE_CODES = ['NON_JSON', 'BAD_ENVELOPE', 'PARSE_ERROR', 'UNKNOWN'];

/** 4xx여도 주문 규칙까지 가지 않고 돌아온 응답 — 앞서 보낸 주문이 있는지 말해 주지 않는다 */
const NOT_ANSWERED_STATUSES = [408, 425, 429];

export const checkoutErrorAction = (code: string | null): CheckoutErrorAction | null =>
  code !== null && Object.hasOwn(CHECKOUT_ERROR_ACTIONS, code)
    ? CHECKOUT_ERROR_ACTIONS[code]!
    : null;

/**
 * 실패 뒤에도 주문이 있을 수 있는지(보안 L1, 2026-12-24). 참이면 같은 `Idempotency-Key` · 같은 내용을 남긴다. **주문이 없다고 확실한
 * 4xx만** 거짓이다 — 키 조회가 판매 조건 검증보다 먼저라(api-contract §1) 업무 규칙 4xx는 이 키의 주문이 없다는 답이다.
 * 응답 없음 · 5xx · 해석하지 못한 응답(2xx 포함) · 408 · 429 · 처리 중(`retrySameKey`)은 참.
 * 401 · 403은 이번 요청만 막힌 것이라, 앞 시도의 결과를 모르던 중(`retrying`)이면 여전히 모른다
 */
export function orderMayExist(error: unknown, retrying = false): boolean {
  if (!isApiError(error)) return true;
  const { status, code } = error;
  if (status < 400 || status >= 500 || UNREADABLE_CODES.includes(code)) return true;
  if (NOT_ANSWERED_STATUSES.includes(status)) return true;
  if (retrying && (status === 401 || status === 403)) return true;
  return checkoutErrorAction(code)?.retrySameKey ?? false;
}

/** 결과를 모르는 실패의 토스트 문구 — 서버가 답했으면 서버 문구, 답이 없으면 `ORDER_UNCERTAIN` */
export function uncertainMessageOf(error: unknown): string {
  const answered =
    isApiError(error) &&
    error.status >= 400 &&
    error.reason !== '' &&
    !UNREADABLE_CODES.includes(error.code);
  return answered ? errorMessageOf(error) : ORDER_UNCERTAIN;
}
