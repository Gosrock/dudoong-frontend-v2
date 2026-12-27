/**
 * 선물 변경 에러 → 동작(patterns §24 P8b 행). 문구는 서버 `reason` 그대로 토스트(`toastError`, 사용자 결정 2026-12-27) — 메모 칸 오류만
 * 칸 아래에 우리 문구로 둔다. 표에 없는 코드는 `handleError`의 기본 토스트로 간다.
 */

export type GiftAction = 'send' | 'cancel' | 'memo' | 'accept' | 'reject' | 'return';

/**
 * 다시 읽을 것
 * - `ticket` — 이 티켓의 G11/T-2
 * - `tickets` — 티켓탭 목록 G11/T-1(상세는 닫힌다 — 옛 uuid·내 것이 아님)
 * - `landing` — 선물 랜딩 GG-3
 */
export type GiftRefetch = 'ticket' | 'tickets' | 'landing';

export type GiftErrorOutcome = {
  refetch: GiftRefetch[];
  /** 메모 칸 오류 — 토스트 대신 칸 아래에 */
  memoError?: string;
  /** 이미 선물 중 — 다시 읽은 T-2의 `gift.linkPath`로 기존 링크 화면 */
  showExistingLink?: boolean;
  /** 다시 읽은 랜딩이 그래도 받을 수 있는 상태면 취소된 선물로 그린다(`Gift_400_6`) */
  treatAsCanceled?: boolean;
};

const MEMO_TOO_LONG: GiftErrorOutcome = {
  refetch: [],
  memoError: '메모는 50자까지 쓸 수 있어요',
};

/** 수락·거절 공통(받는 쪽은 GG-3을 다시 읽어 상태 화면으로) */
const RECEIVE: Record<string, GiftErrorOutcome> = {
  Gift_400_3: { refetch: ['landing'] },
  Gift_400_4: { refetch: ['landing'] },
  Gift_400_5: { refetch: ['landing'] },
  Gift_400_6: { refetch: ['landing'], treatAsCanceled: true },
};

export const GIFT_ERROR_TABLE: Record<GiftAction, Record<string, GiftErrorOutcome>> = {
  send: {
    Gift_400_1: { refetch: ['ticket'] },
    Gift_400_2: { refetch: ['ticket'], showExistingLink: true },
    Gift_400_9: MEMO_TOO_LONG,
    IssuedTicket_404_1: { refetch: ['tickets'] },
  },
  cancel: {
    // 보낸 쪽은 T-2(티켓탭에서) 또는 GG-3(랜딩에서)을 다시 읽는다 — 훅이 화면에 맞게 고른다
    Gift_400_3: { refetch: ['ticket', 'landing'] },
    Gift_404_1: { refetch: ['tickets'] },
  },
  memo: {
    Gift_400_3: { refetch: ['ticket'] },
    Gift_400_9: MEMO_TOO_LONG,
    Gift_404_1: { refetch: ['tickets'] },
  },
  accept: RECEIVE,
  reject: RECEIVE,
  return: {
    // 서버 `returnBlocker`가 가장 먼저 보는 사유(받은 티켓 아님 — 선물 상태가 바뀜, fe423ed4). 목록부터 다시 읽는다(계약 대조 2026-10-31)
    Gift_400_8: { refetch: ['tickets'] },
    Gift_400_7: { refetch: ['ticket'] },
    IssuedTicket_404_1: { refetch: ['tickets'] },
  },
};

export function giftErrorOutcome(action: GiftAction, code: string | null): GiftErrorOutcome | null {
  if (code === null) return null;
  const table = GIFT_ERROR_TABLE[action];
  return Object.hasOwn(table, code) ? table[code]! : null;
}
