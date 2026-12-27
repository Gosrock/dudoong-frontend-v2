import type { Dashboard } from '@/api/dashboard/schema';
import {
  EVENT_CANCEL_REASON_MAX,
  type EventCancelResult,
  type EventManage,
  isEventCanceled,
} from '@/api/event/schema';
import { type ActorRole, can } from '@/features/shared/permission/model/can';

/*
 * 공연 취소 E-11(Api 2.5.8 — 백엔드 #932, 이슈 #136 §7) 규칙. 상태(`status`)는 OPEN 그대로이고 `canceledAt`이 있으면 취소된 공연이다.
 * 화면 모양은 V(`EventCancelSection`), 요청 · 캐시는 `useEventCancel`.
 */

/**
 * [공연 취소]를 보일지 — 마스터(`can(role, 'cancelEvent')`) + 등록(OPEN) + 시작 전(`displayStatus` UPCOMING — 서버가 계산한 값, 렌더 중
 * 시각을 읽지 않는다) + 아직 취소 안 됨. 준비중은 삭제(DE-9, 공연준비 홈 카드 ⋮)를 쓴다(`Event_400_28`).
 * 버튼 숨김은 편의이고 권한의 근거는 서버다(403 `HOST_400_4`, patterns §22)
 */
export function canCancelEvent(
  event: Pick<EventManage, 'status' | 'displayStatus' | 'canceledAt'>,
  role: ActorRole | null,
): boolean {
  return (
    can(role, 'cancelEvent') &&
    event.status === 'OPEN' &&
    event.displayStatus === 'UPCOMING' &&
    !isEventCanceled(event)
  );
}

/**
 * 취소된 공연의 남은 주문을 마스터에게 어떻게 보일지(Api 2.5.9 GE-3 `cancelRemainingCount` · `cancelRetryable` — 백엔드 #940 B44).
 * - `retry`: [주문 처리하기](옛 [남은 주문 다시 처리]) — 서버가 "다시 부르면 통과(`true`) + 남은 주문 > 0"이라고 할 때만
 * - `contact`: 다시 불러도 `Event_400_29`(`false`) + 남은 주문 > 0 → 버튼 대신 고객센터 안내(운영자가 따로 처리)
 * - `none`: 남은 주문 0
 * - `unknown`: 서버 값이 없다(운영 2.5.3 · 취소 직후 GE-3을 다시 읽기 전) — 화면이 이 결과로 판단한다(`useEventCancel`)
 */
export type CancelRemainingState =
  | { kind: 'retry'; count: number }
  | { kind: 'contact'; count: number }
  | { kind: 'none' }
  | { kind: 'unknown' };

export function cancelRemainingState(
  event: Pick<EventManage, 'cancelRemainingCount' | 'cancelRetryable'>,
): CancelRemainingState {
  const count = event.cancelRemainingCount;
  const retryable = event.cancelRetryable;
  if (typeof count !== 'number' || typeof retryable !== 'boolean') return { kind: 'unknown' };
  if (count <= 0) return { kind: 'none' };
  return retryable ? { kind: 'retry', count } : { kind: 'contact', count };
}

/**
 * 다시 처리할 수 없는 남은 주문 안내 — GUI `대시보드_취소된 공연_처리 불가_고객센터_데스크탑1440`(`1912:4037`, Design Sync #332)
 * 문구 "처리하지 못한 주문이 n건 있어요. 두둥 고객센터에 문의해 주세요." + [문의하기]
 */
export const cancelContactMessage = (count: number) =>
  `처리하지 못한 주문이 ${count}건 있어요. 두둥 고객센터에 문의해 주세요.`;

/** 남은 주문 안내(다시 처리 가능) — GUI `1912:3661` "처리하지 못한 주문이 n건 있어요." + [주문 처리하기]. 수를 모르면(운영 2.5.3) 수 없이 */
export const cancelLeftoverMessage = (count: number | null) =>
  count === null
    ? '처리하지 못한 주문이 있을 수 있어요.'
    : `처리하지 못한 주문이 ${count}건 있어요.`;

/** [공연 취소하기] 옆 안내 — GUI `공연 취소` 자리(`1912:3126` · `1913:37061`, Design Sync #326 · #332) 문구 그대로 */
export const CANCEL_SECTION_NOTICE =
  '시작 전 공연만 취소할 수 있어요. 취소하면 남은 주문이 모두 거절·취소되고, 결제한 주문은 환불 요청이 생겨요.';

/** 확인 창 안내의 주문 수. `paid` = 승인 대기 · 승인 완료 중 유료 주문(취소하면 환불 요청이 생긴다), 모르면 null */
export type CancelOrderCounts = { pendingApprove: number; approved: number; paid: number | null };

/**
 * 유료 주문 수를 안 주는 옛 서버에서 다른 통계로 — 확실할 때만, 아니면 null. 승인 완료와 승인 대기를 따로 본다.
 * - 승인 완료: 판매금액(승인 완료 주문의 결제금액 합)이 0이면 유료 0
 * - 티켓이 두둥뿐이면 모두 유료. 카드 결제(`PRICE`, v1) 티켓은 쿠폰으로 0원일 수 있어 단정하지 않는다
 * - 승인 대기: 티켓이 무료뿐이면 유료 0
 */
export function paidOrdersFromStats(d: Pick<Dashboard, 'orders' | 'tickets' | 'salesAmount'>) {
  const { items } = d.tickets;
  const allDudoong = (list: typeof items) =>
    list.length > 0 && list.every((i) => i.payType === 'DUDOONG');

  const approvedPaid = () => {
    if (d.orders.approved === 0 || d.salesAmount === 0) return 0;
    return allDudoong(items.filter((i) => i.soldCount > 0)) ? d.orders.approved : null;
  };
  const pendingPaid = () => {
    if (d.orders.pendingApprove === 0) return 0;
    const waiting = items.filter((i) => i.pendingApproveCount > 0);
    if (allDudoong(waiting)) return d.orders.pendingApprove;
    return waiting.length > 0 && waiting.every((i) => i.payType === 'FREE') ? 0 : null;
  };
  return { approved: approvedPaid(), pendingApprove: pendingPaid() };
}

/** 확인 창 안내의 주문 수. 유료는 서버가 센 값의 합(#669), 없는 옛 서버면 통계로 추론하고 그래도 모르면 null */
export function cancelOrderCounts(
  d: Pick<Dashboard, 'orders' | 'tickets' | 'salesAmount'>,
): CancelOrderCounts {
  const { pendingApprove, approved, approvedPaid, pendingApprovePaid } = d.orders;
  const guess = paidOrdersFromStats(d);
  const a = approvedPaid ?? guess.approved;
  const p = pendingApprovePaid ?? guess.pendingApprove;
  return { pendingApprove, approved, paid: a === null || p === null ? null : a + p };
}

/**
 * 취소 확인 창 안내 — GUI `가이드_공연 취소 안내 문구`(`2638:7187`, Design Sync #739 · Q247). 창은 `1912:3581` · `1912:4413`.
 * - 앞부분: 승인 완료가 있으면 "거절·취소", 없으면 "거절"(승인 대기는 거절, 승인 완료는 취소된다)
 * - 뒷부분: 결제한 주문이 있으면 "…되고, 결제한 주문 m건은 환불 요청이 생겨요.", 0건이면 앞부분에서 "…돼요."로 끝낸다
 * 유료 수를 모르면(`paid` null) 그 수만 빼고, 통계가 없으면 수 없이 안내한다
 */
export function cancelConfirmNotice(orders: CancelOrderCounts | null): string {
  const tail = '취소하면 다시 되돌릴 수 없어요.';
  if (!orders) {
    return `남은 주문이 모두 거절·취소되고, 결제한 주문은 환불 요청이 생겨요. ${tail}`;
  }
  const left = orders.pendingApprove + orders.approved;
  if (left === 0) return `처리할 주문은 없어요. ${tail}`;
  const head = `남은 주문 ${left}건이 모두 ${orders.approved > 0 ? '거절·취소' : '거절'}`;
  if (orders.paid === 0) return `${head}돼요. ${tail}`;
  const paid = orders.paid === null ? '결제한 주문은' : `결제한 주문 ${orders.paid}건은`;
  return `${head}되고, ${paid} 환불 요청이 생겨요. ${tail}`;
}

/** 확인 체크(GUI `확인 체크`) — 체크해야 [취소하기]를 누를 수 있다 */
export const CANCEL_CONFIRM_CHECK = '남은 주문이 모두 취소되고 환불 요청이 생기는 걸 확인했어요.';

/** 사유 칸 안내(placeholder — GUI `글자수 포함 input` "취소 사유는 관객에게도 보여요.") */
export const CANCEL_REASON_PLACEHOLDER = '취소 사유는 관객에게도 보여요.';

/** 사유 검사(`Event_400_31`과 같은 규칙 — 앞뒤 공백 제외 1~100자). 통과하면 null */
export function cancelReasonError(reason: string): string | null {
  const trimmed = reason.trim();
  if (trimmed.length === 0) return '취소 사유를 입력해 주세요.';
  if (trimmed.length > EVENT_CANCEL_REASON_MAX) {
    return `취소 사유는 ${EVENT_CANCEL_REASON_MAX}자까지 입력할 수 있어요.`;
  }
  return null;
}

/** 화면이 처리하는 E-11 코드 → 문구(서버 `reason`은 쓰지 않는다 — patterns §11) */
export const CANCEL_EVENT_ERROR_MESSAGE = {
  /** 준비중 공연 — 취소 대신 삭제 */
  Event_400_28: '준비중인 공연은 취소 대신 공연준비 홈에서 삭제해 주세요.',
  /** 시작했거나 정산중 · 지난 공연 */
  Event_400_29: '이미 시작했거나 끝난 공연은 취소할 수 없어요.',
  /** 사유 형식 — 칸 오류로 */
  Event_400_31: '취소 사유는 1~100자로 입력해 주세요.',
} as const;
export type CancelEventErrorCode = keyof typeof CANCEL_EVENT_ERROR_MESSAGE;

/** 마스터가 아님(403 `HOST_400_4` — 그사이 역할이 바뀜) */
export const CANCEL_EVENT_FORBIDDEN_MESSAGE = '공연 취소는 호스트 마스터만 할 수 있어요.';
/** E-11이 없다(404 — 운영 2.5.3, 컷오버 전) */
export const CANCEL_EVENT_UNSUPPORTED_MESSAGE =
  '지금은 공연을 취소할 수 없어요. 잠시 후 다시 시도해 주세요.';
/** 응답을 받지 못함(TIMEOUT · NETWORK) — 서버가 처리했을 수 있다. 같은 API가 멱등이라 다시 눌러 이어 간다. 확인 창과 대시보드 안내가 같이 쓴다 */
export const CANCEL_EVENT_UNCERTAIN_MESSAGE =
  '처리 결과를 확인하지 못했어요. 다시 누르면 남은 주문만 이어서 처리해요.';

/** 취소한 뒤 토스트 */
export const CANCEL_EVENT_DONE_TOAST = '공연을 취소했어요.';

/**
 * 취소 처리 결과 안내 — GE-3 `cancelResult`(2.5.28 — 여러 번 처리했으면 합). 새로고침하거나 다른 멤버가 봐도 같은 수다(#581).
 * GUI `1912:3661` "주문 12건을 거절·취소했고, 환불 요청 8건이 생겼어요." 취소 안 된 공연이면 null
 */
export function cancelProcessedMessage(result: EventManage['cancelResult']): string | null {
  if (!result) return null;
  const done = result.refused + result.canceled;
  if (done === 0) return '처리한 주문이 없어요.';
  return result.refundRequested > 0
    ? `주문 ${done}건을 거절·취소했고, 환불 요청 ${result.refundRequested}건이 생겼어요.`
    : `주문 ${done}건을 거절·취소했어요.`;
}

/**
 * E-11 응답에서 아직 남은 주문 수 — 없으면 null. `remaining > 0 || failed > 0`이면 다시 처리한다(이슈 #136 §7 — 같은 API를 다시 부르면
 * 남은 주문만 처리한다). `remaining`은 실패한 주문을 포함한다(백엔드 `countTargetOrders`) — 둘 중 큰 수가 남은 주문이다
 */
export const cancelLeftCount = (result: EventCancelResult): number | null =>
  Math.max(result.remaining, result.failed) || null;
