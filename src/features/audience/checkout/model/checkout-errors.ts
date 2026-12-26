/**
 * 주문 생성(P11/O-1) 에러 분기 — patterns §24 P7 행. 화면 문구는 `code`로 정하고 서버 `reason`은 쓰지 않는다(§11).
 * 여기 없는 코드는 공용 토스트(`reason`)로 간다. 단, 무료 선착순은 확정 실패가 원래 에러로 오므로
 * 표에 없는 실패도 화면이 "다시 시도" 안내로 맡는다(`useCheckout`).
 */

import { isApiError } from '@/api/errors';
import { AGREEMENT_REJECTED_MESSAGE } from '@/api/shared/agreement';

export type CheckoutErrorKind =
  /** 오픈 전·시작 후·취소된 공연 — 구매 버튼 비활성 + 상세로 돌려보냄 */
  | 'EVENT_CLOSED'
  /** 판매 중 아님·다른 공연 티켓·비공개 공연 — 티켓 선택으로 돌려보냄 */
  | 'NOT_ON_SALE'
  /** 재고 부족(승인 대기 포함) — GP-5를 다시 읽어 잔여·상한 갱신 */
  | 'STOCK'
  /** 1인 제한(발급 기준) — 안내 + 수량 줄이기 */
  | 'PURCHASE_LIMIT'
  /** 승인형 1인 제한(승인 대기 포함) — 안내 + 수량 줄이기 */
  | 'PENDING_LIMIT'
  /** 입금자명 오류 — 닉네임 고정이라 칸에서 못 고친다. 폼 상단 오류 */
  | 'DEPOSITOR_NAME'
  /** 옵션 답 오류 — 폼 상단 */
  | 'OPTION_ANSWERS'
  /** 같은 주문 처리 중(`Order_400_26` 무료 선착순 확정 중 · `Redisson_500_1` 락 대기 10초 초과) — 같은 키로 다시 시도 */
  | 'DUPLICATE_IN_PROGRESS'
  /** 무료 선착순 확정 실패(표에 없는 에러) — 재시도 안내 */
  | 'FREE_FCFS_FAILED'
  /** 주문이 생겼는지 모름(응답 없음 · 해석 실패 · 5xx 등 `orderMayExist`) — 서버가 주문을 만들었을 수 있다. 같은 키로 다시 보내면 그 주문이 돌아온다 */
  | 'ORDER_UNCERTAIN'
  /** 화면 총액과 서버 총액이 다름(`Order_400_31`) — 주문은 없다. O-0을 다시 읽어 새 금액을 그린 뒤 안내, 사용자가 다시 낸다 */
  | 'AMOUNT_CHANGED'
  /** 서버가 동의를 거절(`Agreement_400_1` — 동의 강제, #840). 동의 칸을 풀고 지금 보이는 문구로 다시 동의받는다 */
  | 'AGREEMENT';

export type CheckoutErrorOutcome = {
  kind: CheckoutErrorKind;
  /** 폼 상단·안내에 보일 문구 */
  message: string;
  /** GP-5와 O-0을 다시 읽는다(잔여·상한 갱신) */
  refetchTickets: boolean;
  /** 이동할 곳. `event` = 공연 상세(티켓 선택), `orders` = 주문내역 */
  navigate: 'event' | 'orders' | null;
  /**
   * 주문이 만들어졌는지 모르는 실패 — 다음 제출이 같은 `Idempotency-Key`를 다시 쓴다(백엔드 #923, 재시도에만 같은 키).
   * 폼 상단에 [다시 시도] · [주문내역 확인]을 보인다
   */
  retrySameKey: boolean;
};

const row = (
  kind: CheckoutErrorKind,
  message: string,
  refetchTickets = false,
  navigate: CheckoutErrorOutcome['navigate'] = null,
  retrySameKey = false,
): CheckoutErrorOutcome => ({ kind, message, refetchTickets, navigate, retrySameKey });

/** 같은 주문 처리 중 — 서버가 "잠시 뒤 같은 키로 다시"라고 답한 두 코드(#914 답 1) */
const DUPLICATE_IN_PROGRESS = row(
  'DUPLICATE_IN_PROGRESS',
  '같은 주문을 처리하고 있어요. 잠시 후 [다시 시도]를 눌러 주세요. 주문이 중복되지 않아요.',
  false,
  null,
  true,
);

/** 코드 → 처리. `handleError` 표의 키가 이 표의 키다 */
export const CHECKOUT_ERROR_TABLE = {
  Event_400_5: row('EVENT_CLOSED', '지금은 예매할 수 없는 공연이에요.', false, 'event'),
  Event_400_6: row('EVENT_CLOSED', '공연이 시작되어 예매할 수 없어요.', false, 'event'),
  // 호스트가 취소한 공연(E-11, Api 2.5.8 — 백엔드 #932). 공연 상세로 돌려보내면 "취소한 공연" 안내가 보이고 구매 버튼이 없다
  Event_400_30: row('EVENT_CLOSED', '호스트가 취소한 공연이라 예매할 수 없어요.', false, 'event'),
  Ticket_Item_400_10: row('NOT_ON_SALE', '지금은 판매 중인 티켓이 아니에요.', true, 'event'),
  Ticket_Item_404_1: row('NOT_ON_SALE', '판매 중인 티켓을 찾을 수 없어요.', true, 'event'),
  Event_404_1: row('NOT_ON_SALE', '공연을 찾을 수 없어요.', false, 'event'),
  Ticket_Item_400_1: row('STOCK', '남은 티켓이 부족해요. 수량을 줄여 다시 시도해 주세요.', true),
  Ticket_Item_400_6: row(
    'PURCHASE_LIMIT',
    '1인 구매 가능 수량을 넘었어요. 수량을 줄여 다시 시도해 주세요.',
    true,
  ),
  Order_400_15: row(
    'PENDING_LIMIT',
    '이미 신청한 주문이 승인될 때까지 기다려 주세요. 수량을 줄이면 지금 주문할 수 있어요.',
    true,
  ),
  Order_400_22: row(
    'DEPOSITOR_NAME',
    '입금자명이 올바르지 않아요. 프로필에서 닉네임을 확인해 주세요.',
  ),
  Order_400_23: row('OPTION_ANSWERS', '옵션 답변을 확인해 주세요.'),
  // 다시 읽기는 훅이 안내 전에 기다려서 한다(`useCheckout`의 `mutationFn`) — `refetchTickets`를 켜면 두 번 읽는다
  Order_400_31: row(
    'AMOUNT_CHANGED',
    '티켓 금액이 바뀌었어요. 바뀐 금액을 확인하고 다시 주문해 주세요.',
  ),
  Agreement_400_1: row('AGREEMENT', AGREEMENT_REJECTED_MESSAGE),
  Order_400_26: DUPLICATE_IN_PROGRESS,
  Redisson_500_1: DUPLICATE_IN_PROGRESS,
} as const satisfies Record<string, CheckoutErrorOutcome>;

export type CheckoutErrorCode = keyof typeof CHECKOUT_ERROR_TABLE;

/** 금액이 바뀌었는데 O-0도 읽지 못했다 — 화면은 옛 금액 그대로다. 다시 내면 서버가 또 막고 다시 읽는다 */
export const AMOUNT_REREAD_FAILED: CheckoutErrorOutcome = row(
  'AMOUNT_CHANGED',
  '티켓 금액이 바뀌었는데 새 금액을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.',
);

/**
 * 무료 선착순 확정 실패. 서버는 주문을 FAILED로 바꾸고 원래 에러를 돌려준다(FAILED 주문은 사용자에게 보이지 않는다) —
 * 표에 있는 코드(재고 등)는 그 처리를 하고, 표에 없는 실패는 이 안내로 다시 시도하게 한다. 재시도는 새 주문이다.
 */
export const FREE_FCFS_FAILED: CheckoutErrorOutcome = row(
  'FREE_FCFS_FAILED',
  '신청을 완료하지 못했어요. 잠시 후 다시 시도해 주세요.',
);

/**
 * 주문 생성 응답을 받지 못했다(TIMEOUT·NETWORK — 이슈 #92-4). 서버가 늦게 성공했을 수 있다. 다시 보낼 때 같은
 * `Idempotency-Key`를 쓰므로(백엔드 #923) 서버가 앞 주문을 돌려준다 — 중복 주문 걱정 없이 [다시 시도]. 폼 상단에
 * [다시 시도] · [주문내역 확인]을 남긴다(토스트는 사라진다). 결제 수단과 상관없이 같다(무료 선착순의 "다시 시도" 안내보다 먼저).
 * 운영 2.5.3(헤더 무시) 동안은 10초 창 밖 재시도가 새 주문이 될 수 있어 주문내역 링크를 같이 둔다.
 */
export const ORDER_UNCERTAIN: CheckoutErrorOutcome = row(
  'ORDER_UNCERTAIN',
  '주문 결과를 확인하지 못했어요. [다시 시도]를 누르면 같은 주문으로 이어져 중복되지 않아요.',
  false,
  null,
  true,
);

/** 서버가 무엇이라 답했는지 모르는 코드 — 래퍼가 아니거나(nginx HTML 등) `code`가 없다(`src/api/client.ts` `unwrap`) */
const UNREADABLE_CODES = ['NON_JSON', 'BAD_ENVELOPE', 'PARSE_ERROR', 'UNKNOWN'];

/** 4xx여도 주문 규칙까지 가지 않고 돌아온 응답 — 앞서 보낸 주문이 있는지 말해 주지 않는다 */
const NOT_ANSWERED_STATUSES = [408, 425, 429];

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
  return classifyCheckoutError(code)?.retrySameKey ?? false;
}

/** 결과를 모르는 실패의 안내. 무료 선착순에 서버가 5xx로 답했으면 확정 실패 문구 그대로(다시 시도는 같은 키) */
export function uncertainOutcome(error: unknown, freeFcfs: boolean): CheckoutErrorOutcome {
  if (!isApiError(error)) return ORDER_UNCERTAIN;
  const known = classifyCheckoutError(error.code);
  if (known?.retrySameKey) return known;
  return freeFcfs && error.status >= 500 && !UNREADABLE_CODES.includes(error.code)
    ? { ...FREE_FCFS_FAILED, retrySameKey: true }
    : ORDER_UNCERTAIN;
}

export function classifyCheckoutError(code: string | null): CheckoutErrorOutcome | null {
  if (code === null || !Object.hasOwn(CHECKOUT_ERROR_TABLE, code)) return null;
  return CHECKOUT_ERROR_TABLE[code as CheckoutErrorCode];
}
