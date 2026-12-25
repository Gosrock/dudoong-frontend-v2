import type { EventDisplayStatus, EventStatus } from '@/api/event/schema';
import type {
  EntranceFilter,
  EntranceStats,
  IssuedTicketSearchType,
} from '@/api/issued-ticket/schema';
import {
  BUYER_INFO_EXPIRED_ANSWER,
  HOST_CANCEL_REASON_MAX,
  type HostCancelOrderRequest,
  type HostOrderElement,
  type HostOrderStatusFilter,
  type OrderCanceledBy,
  type OrderSearchType,
  type RefundCounts,
  type RefundStatusFilter,
  REFUSE_REASON_TEXT_MAX,
  type RefuseOrderRequest,
} from '@/api/order/schema';
import { CANCEL_ENTRANCE_STALE_MESSAGE } from '@/features/hosting/shared/model/cancel-entrance-messages';
import { EVENT_ENDED_MESSAGE } from '@/features/hosting/shared/model/event-scope';
import { type ActorRole, can } from '@/features/shared/permission/model/can';

/**
 * 예매자 관리(`/hosting/events/[eventId]/guests`, plan P13a) 규칙 — 탭·주소, 상태 탭, 검색 안내, 주문 처리 가능 여부, 거절·취소 본문,
 * 약관 안내(legal-copy C-2~C-4), 에러 문구. 근거: api-contract §2·§6(운영), patterns §6·§22·§24 P13a,
 * 백엔드 `V2OrderManageController`·`V2OrderDomainService`·`OrderValidator`(dev cb8d24e).
 */

// ─── 탭 · 주소(tech-decisions §3 — `?tab=`·`?order=`만 주소에 남긴다) ───

export const GUEST_TABS = [
  { key: 'orders', label: '주문' },
  { key: 'tickets', label: '발급된 티켓' },
  { key: 'refunds', label: '환불' },
] as const;
export type GuestTab = (typeof GUEST_TABS)[number]['key'];

export const GUEST_TAB_PARAM = 'tab';
export const GUEST_ORDER_PARAM = 'order';
const DEFAULT_TAB: GuestTab = 'orders';

/** 주소 → 탭. 모르는 값·없음은 주문 탭(기본 탭은 주소에 쓰지 않는다 — 공연준비 홈 `?tab=`과 같은 규칙) */
export function parseGuestTab(search: URLSearchParams): GuestTab {
  const v = search.get(GUEST_TAB_PARAM);
  return GUEST_TABS.some((t) => t.key === v) ? (v as GuestTab) : DEFAULT_TAB;
}

/** 경로 한 칸으로 안전한 id 모양. `.` · `/`가 없어 `..`로 다른 API를 부르지 못한다(보안 전수 검토 I1) */
const ORDER_UUID = /^[A-Za-z0-9-]{1,64}$/;

/** 주소의 주문 uuid(없거나 uuid에 쓰는 글자가 아니면 null) */
export function parseOrderParam(search: URLSearchParams): string | null {
  const value = search.get(GUEST_ORDER_PARAM)?.trim() ?? '';
  return ORDER_UUID.test(value) ? value : null;
}

/** 탭·주문을 바꾼 쿼리(`?…` 또는 ''). 다른 쿼리는 둔다. `order: null`이면 지운다 */
export function guestsSearch(
  current: string,
  change: { tab?: GuestTab; order?: string | null },
): string {
  const params = new URLSearchParams(current);
  if (change.tab !== undefined) {
    if (change.tab === DEFAULT_TAB) params.delete(GUEST_TAB_PARAM);
    else params.set(GUEST_TAB_PARAM, change.tab);
  }
  if (change.order !== undefined) {
    if (change.order === null) params.delete(GUEST_ORDER_PARAM);
    else params.set(GUEST_ORDER_PARAM, change.order);
  }
  const next = params.toString();
  return next ? `?${next}` : '';
}

/** 예매자 관리 주소 — 대시보드 카드·호스트 알림(P9b `/hosting/events/{eventId}/guests?order={uuid}`)이 쓴다 */
export const guestsHref = (
  eventId: string | number,
  { tab, order }: { tab?: GuestTab; order?: string } = {},
) => `/hosting/events/${eventId}/guests${guestsSearch('', { tab, order })}`;

// ─── 목록 필터 ───────────────────────────────────────────────

/**
 * 주문 상태 탭 — 서버는 6개(+ 주문 실패)지만 5개만 둔다(plan P13a, 사용자 결정 2026-10-31 — Q32).
 * "전체"(`counts.all`)에는 서버가 주문 실패를 넣는다 — 그대로 보인다(같은 결정)
 */
export const ORDER_STATUS_TABS = [
  { key: 'ALL', label: '전체', count: 'all' },
  { key: 'PENDING_APPROVE', label: '승인 대기', count: 'pendingApprove' },
  { key: 'APPROVED', label: '승인 완료', count: 'approved' },
  { key: 'REFUSED', label: '승인 거절', count: 'refused' },
  { key: 'CANCELED', label: '주문 취소', count: 'canceled' },
] as const satisfies readonly {
  key: HostOrderStatusFilter;
  label: string;
  count: 'all' | 'pendingApprove' | 'approved' | 'refused' | 'canceled';
}[];

/** 주문 · 환불 탭 검색 기준(GUI `1029:6014` 순서 — 이름 · 주문 번호 · 연락처 · 입금자명). 주문 번호는 백엔드 #929(B36) */
export const ORDER_SEARCH_TYPE_OPTIONS = [
  { key: 'NAME', label: '이름' },
  { key: 'ORDER_NO', label: '주문 번호' },
  { key: 'PHONE', label: '연락처' },
  { key: 'DEPOSITOR_NAME', label: '입금자명' },
] as const satisfies readonly { key: OrderSearchType; label: string }[];

/** 발급된 티켓 탭 검색 기준(GUI `1030:8703` 순서 — 이름 · 주문 번호 · 연락처 · 입금자명 · 티켓 번호). 백엔드 #929(B36) */
export const TICKET_SEARCH_TYPE_OPTIONS = [
  { key: 'NAME', label: '이름' },
  { key: 'ORDER_NO', label: '주문 번호' },
  { key: 'PHONE', label: '연락처' },
  { key: 'DEPOSITOR_NAME', label: '입금자명' },
  { key: 'TICKET_NO', label: '티켓 번호' },
] as const satisfies readonly { key: IssuedTicketSearchType; label: string }[];

export const ENTRANCE_FILTER_OPTIONS = [
  { key: 'ALL', label: '전체', count: 'issuedCount' },
  { key: 'BEFORE', label: '입장 전', count: 'notEnteredCount' },
  { key: 'DONE', label: '입장 완료', count: 'enteredCount' },
] as const satisfies readonly {
  key: EntranceFilter;
  label: string;
  count: Exclude<keyof EntranceStats, 'entranceRate'>;
}[];

export const REFUND_FILTER_OPTIONS = [
  { key: 'ALL', label: '전체', count: 'all' },
  { key: 'REQUESTED', label: '환불 요청', count: 'requested' },
  { key: 'COMPLETED', label: '환불 완료', count: 'completed' },
] as const satisfies readonly {
  key: RefundStatusFilter;
  label: string;
  count: keyof RefundCounts;
}[];

// ─── 검색 안내(#846 · #485) ──────────────────────────────────

type SearchType = OrderSearchType | IssuedTicketSearchType;

/**
 * 연락처·입금자명(·가림 기간이 지난 공연의 이름)을 전체 값 완전 일치로만 찾는지 — 서버 `HostPrivacyPolicy.BuyerInfoAccess`
 * `exactSearch`·`exactNameSearch`. 일반 멤버는 언제나(#846), 매니저 이상은 구매자 정보를 가린 공연(#447 — 공연 종료 1주 뒤,
 * 백엔드 #1013 · #1029)에서. 가림 여부는 응답 값으로 짐작한다(`buyerInfoMaskedIn` — 응답에 가림 표시 칸이 없다)
 */
function exactFieldsOf(role: ActorRole | null | undefined, masked: boolean): readonly SearchType[] {
  if (masked) return ['NAME', 'PHONE', 'DEPOSITOR_NAME'];
  if (!can(role, 'viewRefundAccount')) return ['PHONE', 'DEPOSITOR_NAME'];
  return [];
}
const isExactMatchSearch = (
  role: ActorRole | null | undefined,
  searchType: SearchType,
  masked: boolean,
) => exactFieldsOf(role, masked).includes(searchType);

/**
 * 완전 일치 검색 칸의 안내 문구(GUI `1029:4569` — 일반 멤버의 연락처·입금자명). 이름 · 주문 번호 · 티켓 번호는 부분 일치라 안내 없음
 */
export const EXACT_MATCH_HINT = '연락처, 입금자명은 전체를 정확히 입력해야 찾을 수 있어요.';
/**
 * 가림 기간이 지난 공연은 이름도 완전 일치(#447 — 서버 `exactNameSearch`), 연락처는 전체 번호만(`ContactSearch.phoneExact`).
 * 문구는 GUI `2507:11686`(#618)
 */
export const MASKED_EXACT_MATCH_HINT =
  '이름, 연락처, 입금자명은 전체를 정확히 입력해야 찾을 수 있어요.';
/**
 * 매니저 이상의 연락처 검색(#485 — 백엔드 #1047 휴대전화번호 암호화): 숫자 정확히 4개면 뒤 4자리, 그 밖은 전체 번호 일치만.
 * 문구는 GUI `2507:11316` · placeholder도 같은 프레임(#613). 배포 전 서버(부분 일치)에서도 뒤 4자리 · 전체 번호는 찾아지므로 틀린 안내가 아니다
 */
export const PHONE_SEARCH_HINT =
  '휴대전화번호는 뒤 4자리(숫자 4개) 또는 전체 번호로만 찾을 수 있어요.';
export const PHONE_SEARCH_PLACEHOLDER = '휴대전화 뒤 4자리 또는 전체 번호';
/**
 * 연락처를 전체 번호로만 찾을 때(일반 멤버 · 가린 공연)의 placeholder. 가린 공연의 GUI 입력 칸(`2507:11684`)은 아직 "뒤 4자리 또는
 * 전체 번호"지만 뒤 4자리로는 찾을 수 없어 전체 번호로 둔다(🤖 Claude 판단, design-requests Q332)
 */
export const PHONE_EXACT_PLACEHOLDER = '휴대전화 전체 번호';

/** 검색 칸 아래 안내(없으면 null) — 완전 일치 칸이면 완전 일치 안내, 매니저 이상의 연락처면 뒤 4자리 안내 */
export function searchHintOf(
  role: ActorRole | null | undefined,
  searchType: SearchType,
  masked = false,
): string | null {
  if (isExactMatchSearch(role, searchType, masked))
    return masked ? MASKED_EXACT_MATCH_HINT : EXACT_MATCH_HINT;
  return searchType === 'PHONE' ? PHONE_SEARCH_HINT : null;
}

/** 검색 칸 placeholder — 연락처만 바꾸고(#485) 나머지는 DS Search Field 기본 문구(undefined) */
export function searchPlaceholderOf(
  role: ActorRole | null | undefined,
  searchType: SearchType,
  masked = false,
): string | undefined {
  if (searchType !== 'PHONE') return undefined;
  return isExactMatchSearch(role, searchType, masked)
    ? PHONE_EXACT_PLACEHOLDER
    : PHONE_SEARCH_PLACEHOLDER;
}

/**
 * 검색 결과가 없을 때 표 안 문구. 완전 일치 칸이면 전체 값 안내를 붙인다(백엔드 #929 B36 "결과가 없을 때
 * '전체 값을 입력해 주세요' 안내"), 매니저 이상의 연락처면 뒤 4자리 안내(#485).
 * 🤖 문구는 Claude 판단(GUI 빈 상태 `1031:9948`은 검색 없는 빈 목록뿐)
 */
export const SEARCH_EMPTY_MESSAGE = '검색 결과가 없어요';
export const SEARCH_EMPTY_EXACT_MESSAGE =
  '검색 결과가 없어요. 연락처, 입금자명은 전체 값을 입력해 주세요.';
export const SEARCH_EMPTY_MASKED_EXACT_MESSAGE =
  '검색 결과가 없어요. 이름, 연락처, 입금자명은 전체 값을 입력해 주세요.';
export const SEARCH_EMPTY_PHONE_MESSAGE =
  '검색 결과가 없어요. 휴대전화번호는 뒤 4자리 또는 전체 번호로 찾아 주세요.';
export function searchEmptyMessageOf(
  role: ActorRole | null | undefined,
  appliedSearchType: SearchType,
  masked = false,
): string {
  if (isExactMatchSearch(role, appliedSearchType, masked))
    return masked ? SEARCH_EMPTY_MASKED_EXACT_MESSAGE : SEARCH_EMPTY_EXACT_MESSAGE;
  return appliedSearchType === 'PHONE' ? SEARCH_EMPTY_PHONE_MESSAGE : SEARCH_EMPTY_MESSAGE;
}

// ─── 구매자 정보 가림(#447 — 백엔드 #1013 · #1029 · #1028) ─────────────

/**
 * 공연 종료 1주 뒤(취소 공연은 취소 시각과 종료 시각 중 이른 쪽 + 1주) 서버가 매니저 이상에게도 구매자 이름 · 연락처 · 이메일 ·
 * 입금자명 · 환불 계좌를 가린 값으로, 추가 질문 응답을 이 문구로 준다. 필드 이름 · 모양은 그대로(값만). SUPER_ADMIN은 원본.
 * 예외: 환불 요청 중인 유료 주문은 종료 후 3년까지 이름 · 연락처 · 이메일 · 입금자명 원본(계좌는 저장돼 있으면 원본)
 */
export const isExpiredOptionAnswer = (answer: string | null | undefined) =>
  answer === BUYER_INFO_EXPIRED_ANSWER;

/** 가린 값인지 — 서버 `PrivacyMasker`의 가림은 모두 `*`를 넣는다(전화 `010-****-5678` · 이메일 `ab***@…` · 이름 `김*수` · 계좌 `********`) */
export const isMaskedValue = (value: string | null | undefined) => !!value && value.includes('*');

/**
 * 목록에 가림 기간이 지난 값이 보이는지(🤖 응답에 가림 표시 칸이 없어 값으로 짐작한다 — 기간 규칙이 바뀌어도(6개월 → 1주) 맞게).
 * - 이름은 기간이 지나야만 가린다(일반 멤버도 — #822는 이름을 가리지 않음) → 어느 역할이든 이름 `*`면 가림
 * - 연락처는 일반 멤버에게 언제나 가린 값이라 매니저 이상일 때만 본다
 */
export function buyerInfoMaskedIn(
  role: ActorRole | null | undefined,
  rows: readonly {
    names: readonly (string | null | undefined)[];
    contacts?: readonly (string | null | undefined)[];
  }[],
): boolean {
  const seeContacts = can(role, 'viewRefundAccount');
  return rows.some(
    (r) => r.names.some(isMaskedValue) || (seeContacts && (r.contacts ?? []).some(isMaskedValue)),
  );
}

/** 가린 추가 질문 응답 대신 보이는 글자(GUI `2503:11189`, #611 — 서버 글자 "기간 만료로 가려짐"을 바꿔 보인다) */
export const EXPIRED_ANSWER_LABEL = '응답 기간이 지나 가려졌어요';
/**
 * 가린 응답이 하나라도 있으면 "발급 티켓" 제목 아래 한 줄(GUI `2503:11443`, #611).
 * 🤖 취소된 공연은 GUI가 없어 제목 아래 안내(`CANCELED_MASKED_NOTICE`)와 같은 말로
 */
export const expiredAnswersNoticeOf = (canceled: boolean) =>
  `공연이 ${canceled ? '취소되고' : '끝나고'} 1주가 지나 추가 질문 응답을 가렸어요.`;
export const hasExpiredAnswer = (
  tickets: readonly { optionAnswers: readonly { answer: string | null }[] }[],
) => tickets.some((t) => t.optionAnswers.some((a) => isExpiredOptionAnswer(a.answer)));

/** 제목 아래 노란 안내(GUI `2507:12010`, #614 — 취소된 공연 문구는 디자이너 답, Figma 코멘트 `2058993779`) */
export const ENDED_MASKED_NOTICE = `${EVENT_ENDED_MESSAGE}. 공연이 끝나고 1주가 지나 구매자 정보를 가려서 보여요.`;
export const CANCELED_MASKED_NOTICE =
  '취소된 공연은 수정할 수 없어요. 공연이 취소되고 1주가 지나 구매자 정보를 가려서 보여요.';

/** 끝난 공연 안내와 가림 안내를 한 상자에. 가리기 전(끝나고 1주 안)이면 끝난 공연 안내만 */
export function guestsNoticeOf({
  ended,
  canceled,
  masked,
}: {
  ended: boolean;
  canceled: boolean;
  masked: boolean;
}): string | null {
  if (masked) return canceled ? CANCELED_MASKED_NOTICE : ENDED_MASKED_NOTICE;
  return ended ? `${EVENT_ENDED_MESSAGE}.` : null;
}

// ─── 주문 처리 ───────────────────────────────────────────────

type EventForActions = { status: EventStatus; displayStatus: EventDisplayStatus };

/**
 * 공연 시작 후인지. 서버는 실제 시각과 `startAt`을 비교한다 — 화면은 GE-3 `displayStatus`로 본다(진행중·지난 공연 = 시작 후).
 * 모르는 상태(`UNKNOWN`)는 시작 후로 본다(버튼이 잘못 열리지 않게)
 */
export const isEventStarted = (e: EventForActions) =>
  e.displayStatus !== 'UPCOMING' && e.displayStatus !== 'PREPARING';

export type OrderActionKey = 'approve' | 'refuse' | 'cancel' | 'completeRefund';
export type OrderActionBlock = 'started' | 'notOpen' | 'ticketUsed' | 'noAccount';
export type OrderAction = {
  key: OrderActionKey;
  label: string;
  enabled: boolean;
  blockedBy: OrderActionBlock | null;
};

export const ORDER_ACTION_LABEL: Record<OrderActionKey, string> = {
  approve: '승인',
  refuse: '거절',
  cancel: '주문 취소',
  completeRefund: '환불 완료',
};

export const ORDER_ACTION_BLOCK_MESSAGE: Record<OrderActionBlock, string> = {
  started: '공연이 시작되어 처리할 수 없어요',
  notOpen: '판매 중인 공연이 아니어서 처리할 수 없어요',
  ticketUsed: '입장했거나 선물한 티켓이 있어 주문을 취소할 수 없어요.',
  noAccount: '예매자가 아직 환불 계좌를 입력하지 않았어요.',
};

/**
 * 주문 상세의 처리 버튼(매니저 이상만 — 일반 멤버는 빈 목록). 승인·거절은 승인 대기, 승인 후 취소는 승인 완료, 환불 완료는 `refundStatus=REQUESTED`.
 * 승인·거절·취소는 공연 OPEN + 시작 전에만 누를 수 있다(시작 후 비활성 — 서버 승인 `Event_400_6`, 거절·취소 `Order_400_9`).
 * 환불 완료는 시작 후에도 된다(서버 검사 없음)
 */
export function orderActionsOf(
  order: Pick<HostOrderElement, 'status' | 'refundStatus'>,
  event: EventForActions & { myRole: ActorRole | null },
): OrderAction[] {
  if (!can(event.myRole, 'manageOrders')) return [];
  const blockedBy: OrderActionBlock | null = isEventStarted(event)
    ? 'started'
    : event.status !== 'OPEN'
      ? 'notOpen'
      : null;
  const keys: OrderActionKey[] = [];
  if (order.status === 'PENDING_APPROVE') keys.push('approve', 'refuse');
  if (order.status === 'APPROVED') keys.push('cancel');
  const actions = keys.map((key) => ({
    key,
    label: ORDER_ACTION_LABEL[key],
    enabled: blockedBy === null,
    blockedBy,
  }));
  if (order.refundStatus === 'REQUESTED') {
    actions.push({
      key: 'completeRefund',
      label: ORDER_ACTION_LABEL.completeRefund,
      enabled: true,
      blockedBy: null,
    });
  }
  return actions;
}

// ─── 거절 사유(PR-4) · 승인 후 취소 사유(PR-5) ──────────────────

/** 거절 사유 4종 — 백엔드 `OrderRefuseReasonType.label`과 같은 글자 */
export const REFUSE_REASON_OPTIONS = [
  { key: 'DEPOSIT_UNCONFIRMED', label: '입금 미확인' },
  { key: 'AMOUNT_MISMATCH', label: '결제 금액 오류' },
  { key: 'SOLD_OUT', label: '티켓 매진' },
  { key: 'ETC', label: '기타' },
] as const;
export type RefuseReasonKey = (typeof REFUSE_REASON_OPTIONS)[number]['key'];

export type RefuseForm = { reasonType: RefuseReasonKey | null; reasonText: string };
export const REFUSE_ERRORS = {
  reasonType: '거절 사유를 골라 주세요',
  reasonText: `기타 사유를 1~${REFUSE_REASON_TEXT_MAX}자로 적어 주세요`,
} as const;

/** 칸 오류. 기타면 문구 필수(trim 후 1~100자 — 서버 `Order_400_18`, #921) */
export function validateRefuse(form: RefuseForm): { reasonType?: string; reasonText?: string } {
  if (form.reasonType === null) return { reasonType: REFUSE_ERRORS.reasonType };
  if (form.reasonType !== 'ETC') return {};
  const text = form.reasonText.trim();
  return text.length < 1 || text.length > REFUSE_REASON_TEXT_MAX
    ? { reasonText: REFUSE_ERRORS.reasonText }
    : {};
}

/** PR-4 본문 — 기타가 아니면 문구를 보내지 않는다(서버가 무시한다) */
export function toRefuseBody(
  form: RefuseForm & { reasonType: RefuseReasonKey },
): RefuseOrderRequest {
  return form.reasonType === 'ETC'
    ? { reasonType: 'ETC', reasonText: form.reasonText.trim() }
    : { reasonType: form.reasonType };
}

export const CANCEL_REASON_MAX = HOST_CANCEL_REASON_MAX;

/**
 * 승인 후 취소 사유 고르기(GUI `1029:7509` "주문 취소 사유를 선택해 주세요." — 라디오 4개, 2026-11-01). 서버(PR-5)는 사유 문구 하나만
 * 받으므로 고른 항목의 글자를 그대로 보내고, 기타면 입력한 문구를 보낸다(API 그대로 — 🤖 Claude 판단 p13a-gui-guests)
 */
export const CANCEL_REASON_OPTIONS = [
  { key: 'BUYER_REQUEST', label: '예매자 요청' },
  { key: 'SCHEDULE_CHANGED', label: '공연 일정 변경' },
  { key: 'DUPLICATE', label: '중복 주문' },
  { key: 'ETC', label: '기타' },
] as const;
export type CancelReasonKey = (typeof CANCEL_REASON_OPTIONS)[number]['key'];

/** 고른 취소 사유 → 보낼 문구(기타면 입력값, 고르지 않았으면 입력값 — 예전 자유 입력과 같다) */
export function cancelReasonTextOf(type: CancelReasonKey | null, text: string): string {
  if (type === null || type === 'ETC') return text;
  return CANCEL_REASON_OPTIONS.find((o) => o.key === type)!.label;
}

/**
 * 승인 후 취소를 막는 발급 티켓(GUI `1029:7706` "취소 불가" — #112, 2026-11-01): 입장했거나 선물한(선물 대기 · 선물 받음) 티켓이 있으면
 * 취소할 수 없다. 서버도 같은 경우 `Order_400_30`으로 막는다(백엔드 #929 — B35, 2.5.7). 판정은 `entrance == DONE` 또는
 * `giftState != NONE`(GR-2 `issuedTickets[].giftState`). 운영 2.5.3 응답에는 `giftState`가 없다 — 그때는 입장만 본다(서버도 막지 않는다).
 * 모르는 선물 상태(`UNKNOWN`)는 막는 쪽으로 본다(버튼이 잘못 열리지 않게)
 */
export const CANCEL_BLOCKED_MESSAGE = ORDER_ACTION_BLOCK_MESSAGE.ticketUsed;
export const hasCancelBlockingTicket = (
  issuedTickets: readonly { entrance: string; giftState?: string }[],
) =>
  issuedTickets.some(
    (t) =>
      t.entrance !== 'CANCELED' &&
      (t.entrance === 'DONE' || (t.giftState !== undefined && t.giftState !== 'NONE')),
  );

/**
 * 환불 탭·상세의 환불 상태 칩(GUI `1031:9189` — 환불 요청 보라 · 계좌 입력 전 회색 테두리 · 환불 완료 초록).
 * 계좌 입력 전 = 환불 요청인데 구매자가 계좌를 아직 넣지 않음(매니저만 계좌를 보므로 일반 멤버에게는 '환불 요청')
 */
export type RefundRowState = 'REQUESTED' | 'NO_ACCOUNT' | 'COMPLETED' | null;
export function refundRowStateOf(
  r: { refundStatus: string; refundAccount: unknown },
  canSeeAccount: boolean,
): RefundRowState {
  if (r.refundStatus === 'COMPLETED') return 'COMPLETED';
  if (r.refundStatus !== 'REQUESTED') return null;
  return canSeeAccount && r.refundAccount === null ? 'NO_ACCOUNT' : 'REQUESTED';
}

/** [환불 완료]를 막는 안내 — 계좌가 없으면 누를 수 없다(GUI `1029:8117` "계좌 입력 전", Q96 답) */
export const REFUND_NO_ACCOUNT_MESSAGE = ORDER_ACTION_BLOCK_MESSAGE.noAccount;

/**
 * 거절 사유 "입금 미확인" 안내(GUI `1029:7114` · `1000:2640` 두 줄 — #616). 백엔드 #929(B35 — 2.5.7)부터 입금 미확인 거절은 결제 금액이 있어도 환불 요청을 만들지
 * 않고 **되돌릴 수 없다**(관객도 환불 계좌를 넣을 수 없다 — `Order_400_27`). 거절 사유 단계(주문 상세 · 표에서 거절)에서 그 사유를 고르면 꼭 보인다.
 * 이슈 #274 §2(WorkBook DEC-041): 실제로 입금됐는데 이 사유를 고르면 환불 목록에 오르지 않아 "되돌릴 수 없다"를 함께 알린다
 */
export const REFUSE_DEPOSIT_UNCONFIRMED_NOTE =
  '입금 미확인으로 거절하면\n환불 요청이 생기지 않고 되돌릴 수 없어요.';
export const showsDepositUnconfirmedNote = (reasonType: RefuseReasonKey | null) =>
  reasonType === 'DEPOSIT_UNCONFIRMED';

/** 주문 상세 "취소한 사람"(GUI `1029:8522`, GR-2 `canceledBy` — 백엔드 #929 B35). 값이 없으면(운영 2.5.3 · 취소 전) 줄을 그리지 않는다 */
export const CANCELED_BY_LABEL: Record<OrderCanceledBy, string | null> = {
  BUYER: '예매자',
  HOST: '호스트',
  UNKNOWN: null,
};
export const CANCEL_REASON_ERROR = `취소 사유는 ${HOST_CANCEL_REASON_MAX}자까지 적을 수 있어요`;

/** PR-5 본문 — 사유는 선택(trim 후 비면 본문 없이) */
export function toCancelBody(reason: string): HostCancelOrderRequest | undefined {
  const text = reason.trim();
  return text ? { reason: text } : undefined;
}

// ─── 약관 근거 안내(legal-copy C-2~C-4, 약관 제29조③) ───────────

/**
 * 두둥티켓 주문인지(직접 환불 안내 대상) — `orderMethod === 'APPROVAL'`(승인형)이고 결제 금액이 있으면 두둥(백엔드 #888 — v1 주문도 값이 있다).
 * PAYMENT(v1 PG·선착순 무료)와 승인형 무료(0원)는 아니다. `orderMethod`가 null·모르는 값이면(서버 타입이 nullable) 예전 판정으로 —
 * `paymentChannel`이 계좌이체거나 null(v1)이고 금액이 있으면 두둥(빠뜨리는 쪽보다 더 붙는 쪽)
 */
export function isDudoongOrder(
  order: Pick<HostOrderElement, 'orderMethod' | 'paymentChannel' | 'totalAmount'>,
) {
  if (order.totalAmount <= 0) return false;
  if (order.orderMethod === 'APPROVAL') return true;
  if (order.orderMethod === 'PAYMENT') return false;
  return (
    order.paymentChannel === 'BANK_TRANSFER' ||
    order.paymentChannel === 'TOSS_TRANSFER' ||
    order.paymentChannel === null
  );
}

/** C-2 거절 확인(v1 운영 문구 — 참고) · C-3 두둥이면 붙는 줄 */
export const REFUSE_CONFIRM = {
  title: '주문을 거절하시겠어요?',
  body: '주문을 거절한 이후에는 되돌릴 수 없어요',
  dudoongNotice: '이미 입금을 받았다면 구매자에게 직접 환불해야 해요',
} as const;

/** 승인 후 취소 확인 · C-4 두둥이면 붙는 줄 */
export const CANCEL_CONFIRM = {
  body: '주문을 취소한 이후에는 되돌릴 수 없어요',
  dudoongNotice:
    '두둥티켓은 호스트 계좌로 받은 금액이라 자동으로 환불되지 않아요. 구매자에게 지체 없이 직접 환불해 주세요',
} as const;

// ─── 에러 문구(patterns §24 P13a — 잠정) ─────────────────────────

/** 승인 실패 — 주문은 승인 대기로 남고 거절로 정리하는 길을 안내한다(patterns §23) */
export const APPROVE_ERROR_MESSAGE = {
  Ticket_Item_400_1:
    '재고가 부족해 승인할 수 없어요. 주문은 승인 대기로 남아 있어요. 거절로 정리해 주세요',
  Ticket_Item_400_6:
    '1인 구매 제한을 넘어 승인할 수 없어요. 주문은 승인 대기로 남아 있어요. 거절로 정리해 주세요',
  Order_400_14: '탈퇴한 주문자라 승인할 수 없어요. 거절로 정리해 주세요',
  Order_400_3: '이미 처리된 주문이에요. 최신 상태를 불러왔어요',
  Event_400_5: ORDER_ACTION_BLOCK_MESSAGE.notOpen,
  Event_400_6: ORDER_ACTION_BLOCK_MESSAGE.started,
} as const;

/**
 * 거절·승인 후 취소 실패. 서버 검사 순서(`OrderValidator.validCanRefuse`·`validCanCancel`, fe423ed4): 시작 전(`Order_400_9`) → 상태
 * (`Order_400_5` — 거절도 이 코드) → 공연 OPEN(`Event_400_5`). `Order_400_3`(승인 전용)·`Event_400_6`(시작 시각은 `Order_400_9`가 먼저
 * 막는다)은 오지 않아 두지 않는다(계약 대조 2026-10-31)
 */
export const WITHDRAW_ERROR_MESSAGE = {
  Order_400_5: '이미 처리된 주문이에요. 최신 상태를 불러왔어요',
  /** 승인 후 취소 — 입장했거나 선물한 티켓이 있다(백엔드 #929 B35). 그 사이 입장·선물됐을 수 있어 최신 상태를 다시 읽는다 */
  Order_400_30: `${ORDER_ACTION_BLOCK_MESSAGE.ticketUsed} 최신 상태를 불러왔어요`,
  Order_400_9: ORDER_ACTION_BLOCK_MESSAGE.started,
  Order_400_18: REFUSE_ERRORS.reasonText,
  Event_400_5: ORDER_ACTION_BLOCK_MESSAGE.notOpen,
} as const;

/**
 * [환불 완료] 확인 팝업 문구(스테이징 QA #106 §5 — 되돌릴 수 없는데 확인 없이 바로 처리됐다). 환불 탭·주문 상세 공용.
 * 디자인 없음(Q32 — 환불 탭은 DS로만) → DS `openConfirm`. 🤖 Claude 판단(문구 · 계좌 없음 경고 — design-requests Q96).
 * `hasAccount` — 매니저가 보는 환불 계좌가 있는지. 없으면(구매자가 아직 안 넣음) 경고 한 줄을 더한다 — 막지는 않는다
 * (계좌를 따로 받아 송금했을 수 있다)
 */
export function refundConfirmCopy({
  buyerName,
  hasAccount,
}: {
  buyerName: string | null;
  hasAccount: boolean;
}) {
  const who = buyerName ? `${buyerName}님 주문을` : '이 주문을';
  return {
    title: `${who} 환불 완료로 바꿀까요?`,
    description: hasAccount
      ? '송금을 마친 뒤에 눌러 주세요. 환불 완료는 되돌릴 수 없어요.'
      : '환불 계좌가 아직 입력되지 않았어요. 구매자에게 계좌를 따로 받아 송금했을 때만 눌러 주세요. 환불 완료는 되돌릴 수 없어요.',
    confirmLabel: '환불 완료',
  };
}

export const REFUND_ERROR_MESSAGE = {
  Order_400_17: '환불 요청 상태가 아니에요. 최신 상태를 불러왔어요',
} as const;

/** 주문·티켓 상세 404 — 공용 404가 아니라 닫고 목록을 다시 읽는다 */
export const DETAIL_MISSING_MESSAGE = '주문을 찾을 수 없어요. 목록을 다시 불러왔어요';
export const TICKET_MISSING_MESSAGE = '티켓을 찾을 수 없어요. 목록을 다시 불러왔어요';

/** 엑셀 1만 행 초과(`Order_400_19`·`IssuedTicket_400_7`) */
export const EXPORT_TOO_MANY_MESSAGE =
  '1만 건이 넘어 내려받을 수 없어요. 상태·검색으로 좁혀 주세요';

// ─── 입장 취소(Q-3, 백엔드 #929 — B37) ─────────────────────────

/** 입장 취소 확인(GUI `1030:9318` 문구 그대로) */
export const CANCEL_ENTRANCE_CONFIRM = {
  title: '입장 처리를 취소할까요?',
  description: '입장 인원에서 빠지고, 다시 입장할 수 있는 상태가 돼요.',
  confirmLabel: '입장 취소',
} as const;

/**
 * 선물 대기 티켓 입장 처리 확인(Api 2.5.28, #582) — 처리하면 서버가 선물을 취소하고, 입장을 취소해도 선물은 돌아오지 않는다.
 * GUI `2521:20784` 문구 그대로(Design Sync #626, Q323 닫음)
 */
export const GIFT_PENDING_CHECK_IN_CONFIRM = {
  title: '선물 대기 중인 티켓이에요',
  description: '입장 처리하면 보낸 선물이 취소돼요. 입장을 취소해도 선물은 되돌릴 수 없어요.',
  confirmLabel: '입장 처리',
} as const;

/** 입장 취소 실패 — 상태가 이미 바뀐 것은 최신 상태를 다시 읽는다(QR 체크인 티켓 번호와 같은 말 — 디자이너 답 2008391965) */
export const CANCEL_ENTRANCE_ERROR_MESSAGE = CANCEL_ENTRANCE_STALE_MESSAGE;
