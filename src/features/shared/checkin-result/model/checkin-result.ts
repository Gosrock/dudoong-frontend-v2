import type { CheckInResponse, CheckInResult, CheckInTicket } from '@/api/check-in/schema';

/**
 * 체크인 `result` → 화면 상태(patterns §19). 호스트 스캔(PQ-2, P13b)과 관객 셀프 체크인(PQ-5, P8c)이 같이 쓴다.
 * PQ-2·PQ-5는 실패도 200 + `result`라 에러 경로가 아니라 여기서 분기한다. 현장 확인 이름은 `ownerName`(주문자 `buyerName`이 아니다).
 */

export type CheckInMode = 'host' | 'self';
/** 화면의 의미 색. 색 자체는 V가 정한다 */
export type CheckInTone = 'success' | 'warning' | 'error';

export type CheckInTicketSummary = {
  /** 현재 소유자 — 현장 확인 이름 */
  ownerName: string | null;
  ticketName: string | null;
  issuedTicketNo: string | null;
  enteredAt: string | null;
};

export type CheckInResultView =
  | {
      kind: 'result';
      result: Exclude<CheckInResult, 'SELECT_TICKET'>;
      tone: CheckInTone;
      title: string;
      /** 줄바꿈(`\n`)은 GUI가 나눈 줄 — 화면이 `pre-line`으로 그린다 */
      description: string | null;
      /** OTHER_EVENT·UNKNOWN은 null(다른 공연 티켓 정보를 보이지 않는다) */
      ticket: CheckInTicketSummary | null;
      /** 호스트 입장이 대기 중이던 선물을 취소했다(#627) — 옛 서버는 값이 없어 false */
      giftCanceled: boolean;
    }
  /** 셀프 전용 — 입장 전 내 티켓이 여러 장. 하나를 골라 다시 요청한다 */
  | { kind: 'select'; candidates: CheckInTicket[] };

const summary = (t: CheckInTicket | null): CheckInTicketSummary | null =>
  t && {
    ownerName: t.ownerName,
    ticketName: t.ticketName,
    issuedTicketNo: t.issuedTicketNo,
    enteredAt: t.enteredAt,
  };

type Copy = {
  tone: CheckInTone;
  title: string;
  description: (t: CheckInTicket | null) => string | null;
  showTicket: boolean;
};

/** 셀프(PQ-5) 전용 — 호스트가 찍으면 서버가 입장시킨다(Api 2.5.28, #582). 문구는 GUI `2488:7183`(#625) */
const GIFT_PENDING_SELF: Copy = {
  tone: 'warning',
  title: '선물 대기 중인 티켓이에요',
  description: () =>
    '선물을 보낸 티켓은 셀프 체크인할 수 없어요.\n선물을 취소하거나 호스트에게 입장 처리를 요청해 주세요.',
  showTicket: true,
};

const COPY: Record<
  Exclude<CheckInResult, 'SELECT_TICKET' | 'GIFT_PENDING'>,
  Record<CheckInMode, Copy>
> = {
  ENTERED: {
    host: { tone: 'success', title: '입장 완료', description: () => null, showTicket: true },
    self: {
      tone: 'success',
      title: '입장이 완료됐어요',
      description: () => null,
      showTicket: true,
    },
  },
  ALREADY_ENTERED: {
    host: {
      tone: 'warning',
      title: '이미 입장한 티켓이에요',
      description: (t) => (t?.enteredAt ? `${t.enteredAt} 입장` : null),
      showTicket: true,
    },
    self: {
      tone: 'warning',
      title: '이미 입장한 티켓이에요',
      description: (t) => (t?.enteredAt ? `${t.enteredAt}에 입장했어요.` : null),
      showTicket: true,
    },
  },
  OTHER_EVENT: {
    host: {
      tone: 'error',
      title: '이 공연 티켓이 아니에요',
      description: () => null,
      showTicket: false,
    },
    self: {
      tone: 'error',
      title: '이 공연 티켓이 없어요',
      description: () =>
        '지금 로그인한 계정에 이 공연 티켓이 없어요.\n다른 계정으로 예매했다면 그 계정으로 로그인해 주세요.',
      showTicket: false,
    },
  },
  CANCELED: {
    host: { tone: 'error', title: '취소된 티켓이에요', description: () => null, showTicket: true },
    // GUI `2498:7331`(#609)
    self: {
      tone: 'error',
      title: '취소된 티켓이에요',
      description: () => '취소된 티켓으로는 입장할 수 없어요.',
      showTicket: true,
    },
  },
  UNKNOWN: {
    host: {
      tone: 'error',
      title: '체크인 결과를 확인할 수 없어요',
      description: () => '다시 시도해 주세요',
      showTicket: false,
    },
    // GUI `2498:7399`(#609)
    self: {
      tone: 'warning',
      title: '체크인 결과를 확인할 수 없어요',
      description: () => '입장이 됐는지 확인하지 못했어요.\n호스트에게 티켓 QR을 보여 주세요.',
      showTicket: false,
    },
  },
};

/** PQ-2·PQ-5 응답 → 화면 상태. 셀프 전용 값(`SELECT_TICKET`·`GIFT_PENDING`)이 호스트에 오면(계약 밖) UNKNOWN으로 그린다 */
export function checkInResultView(res: CheckInResponse, mode: CheckInMode): CheckInResultView {
  if (res.result === 'SELECT_TICKET') {
    if (mode === 'self') return { kind: 'select', candidates: res.candidates };
    return resultView('UNKNOWN', null, mode);
  }
  if (res.result === 'GIFT_PENDING' && mode === 'host') return resultView('UNKNOWN', null, mode);
  return resultView(res.result, res.ticket, mode, res.giftCanceled);
}

function resultView(
  result: Exclude<CheckInResult, 'SELECT_TICKET'>,
  ticket: CheckInTicket | null,
  mode: CheckInMode,
  giftCanceled = false,
): CheckInResultView {
  const copy = result === 'GIFT_PENDING' ? GIFT_PENDING_SELF : COPY[result][mode];
  return {
    kind: 'result',
    result,
    tone: copy.tone,
    title: copy.title,
    description: copy.description(ticket),
    ticket: copy.showTicket ? summary(ticket) : null,
    giftCanceled,
  };
}
