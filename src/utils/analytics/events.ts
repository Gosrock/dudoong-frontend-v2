/**
 * GA4로 보내는 이벤트와 매개변수(`.claude/docs/analytics-events.md`). 여기 없는 이름 · 매개변수는 타입이 막는다.
 * 이름 · 이메일 · 전화번호 · 토큰 · 주문 UUID와 번호 · 검색어 · 직접 쓴 글(공연 · 티켓 이름 포함)은 넣지 않는다 — 글자 값은 정해 둔 말
 * (union)과 공개된 번호뿐이다. GA의 추천 이름이 있으면 그것을 쓴다.
 */

/** 주문 종류 — 두둥티켓(입금) · 무료 승인형 · 무료 선착순 */
export type OrderKind = 'transfer' | 'free_approval' | 'free_instant';

/** 상품은 공연이다(티켓 종류가 아니라) — 그래야 공연 상세부터 주문까지 같은 `item_id`로 이어진다 */
export type AnalyticsItem = {
  item_id: string;
  price?: number;
  quantity?: number;
};

/** 결제 방식(GA 추천 `payment_type`). 무료 주문에는 없다 */
export type PaymentType = 'toss_transfer' | 'bank_transfer';

declare const errorCode: unique symbol;
/** 모양을 확인한 에러 코드 — `analyticsErrorCode`만 만든다 */
export type AnalyticsErrorCode = string & { [errorCode]: true };

/** 입장하지 못한 이유. 앞 다섯은 서버 결과, 나머지는 요청 실패 */
export type CheckInFailReason =
  | 'already_entered'
  | 'other_event'
  | 'canceled'
  | 'gift_pending'
  | 'unknown'
  | 'invalid_code'
  | 'event_not_open'
  | 'not_my_ticket'
  | 'forbidden'
  | 'not_found'
  | 'network'
  | 'server_error';

/** 공연 상세를 연 때 아는 공연 상태 */
export type EventStatusValue = 'upcoming' | 'ongoing' | 'past' | 'canceled' | 'unknown';
/** 티켓 목록이 온 때의 판매 상태. `no_tickets`는 지금 팔 수 있는 기간의 티켓이 없음(판매 전이거나 끝남) */
export type SaleStatus = 'on_sale' | 'sold_out' | 'not_on_sale' | 'no_tickets';

type Money = { currency: 'KRW'; value: number };
type Checkout = Money & { items: [AnalyticsItem]; order_kind: OrderKind };
type None = Record<string, never>;
/** 호스트가 고친 공연. 응답이 늦으면 다른 공연 화면에서 나가므로 주소로 알 수 없다 */
type OfEvent = { event_id: string };
/** 입장 방법. 관객 스스로(`self_qr`)면 공연 번호가 없다 */
export type CheckInTarget =
  { method: 'self_qr' } | (OfEvent & { method: 'host_qr' | 'ticket_no' | 'guest_list' });

export type AnalyticsEvents = {
  // ─── 관객 ───
  login: { method: 'kakao' };
  /** 가입 창이 떴다(새 회원으로 갈림) */
  sign_up_start: { method: 'kakao' };
  sign_up: { method: 'kakao' };
  /** 둘러보기에서 검색어를 넣었다. 검색어는 보내지 않는다 */
  search: None;
  view_item: {
    items: [AnalyticsItem];
    event_status: EventStatusValue;
    ticketing: 'yes' | 'no';
  };
  /** 티켓 목록을 받았다 — `view_item` 뒤에 늦게 온다 */
  view_tickets: { items: [AnalyticsItem]; sale_status: SaleStatus };
  /** 모바일 티켓 시트를 열었다(PC는 목록이 늘 보인다) */
  open_ticket_list: { items: [AnalyticsItem] };
  select_item: { items: [AnalyticsItem] };
  begin_checkout: Checkout;
  /** 결제 방식을 골랐다 */
  add_payment_info: Checkout & { payment_type: PaymentType };
  /** 주문 접수(승인 전). `transaction_id`는 보내지 않는다 */
  purchase: Checkout & { payment_type?: PaymentType };
  /** 토스 앱을 열었다 — `auto`는 주문 직후 저절로, `button`은 사람이 누름. 열렸는지는 모른다 */
  open_toss: { method: 'auto' | 'button' };
  /** PC에 토스 송금 QR이 보였다 — 찍었는지는 모른다 */
  view_toss_qr: None;
  copy_account: { placement: 'checkout' | 'order' };
  /** 관객이 주문을 취소했다. 유료면 환불 요청 */
  cancel_order: Money & { order_status: 'pending' | 'approved' };
  share: {
    method: 'kakao' | 'copy_link' | 'native' | 'sms';
    content_type: 'event' | 'gift';
  };
  send_gift: None;
  accept_gift: None;
  reject_gift: None;
  cancel_gift: None;
  return_gift: None;
  follow_host: None;
  unfollow_host: None;
  /** 호스트 초대를 받아들여 멤버가 됐다 */
  join_group: { group_id: string };
  delete_account: None;
  // ─── 관객 · 호스트 ───
  /** 입장 완료된 티켓 한 장 */
  check_in: CheckInTarget;
  check_in_fail: CheckInTarget & { reason: CheckInFailReason };
  /** 서버 · 네트워크 실패를 알렸다(`src/api/error-tracking.ts`). 서버 문구는 보내지 않는다 */
  error_shown: { error_code: AnalyticsErrorCode };
  // ─── 호스트 ───
  create_host: None;
  create_event: OfEvent & { ticketing: 'yes' | 'no' };
  save_event_info: OfEvent & { section: 'basic' | 'detail' };
  create_ticket: OfEvent & { order_kind: OrderKind };
  register_event: OfEvent;
  invite_member: { count: number };
  approve_order: OfEvent & { count: number; method: 'detail' | 'list' };
  refuse_order: OfEvent & { count: number; method: 'detail' | 'list' };
  /** 호스트가 승인한 주문을 취소했다 */
  host_cancel_order: OfEvent & Money;
  /** 호스트가 환불을 마쳤다고 표시했다 */
  refund: OfEvent & Money;
  cancel_event: OfEvent;
};

export type AnalyticsEventName = keyof AnalyticsEvents;

/** 티켓 결제 방식 · 승인 여부 → 주문 종류 */
export const orderKindOf = (ticket: {
  payType: string | null;
  approvalRequired: boolean;
}): OrderKind => {
  if (ticket.payType !== 'FREE') return 'transfer';
  return ticket.approvalRequired ? 'free_approval' : 'free_instant';
};

/** 결제 방식 값(서버 `paymentChannel`) → `payment_type`. 무료 · 모르는 값은 `null` */
export const paymentTypeOf = (channel: string | null | undefined): PaymentType | null => {
  if (channel === 'TOSS_TRANSFER') return 'toss_transfer';
  return channel === 'BANK_TRANSFER' ? 'bank_transfer' : null;
};

/** 백엔드 코드(`Order_400_9` · `Ticket_Item_400_1`)와 카카오 코드(`KAKAO_KOE320`) */
const SERVER_CODE = /^(?=.{1,40}$)([A-Za-z]+(_[A-Za-z]+)*_\d{3}_\d{1,3}|KAKAO_KOE\d{3})$/;
/** 프론트가 붙인 코드와 숫자가 없는 백엔드 코드 */
const FIXED_CODES = new Set([
  'NETWORK',
  'TIMEOUT',
  'PARSE_ERROR',
  'NON_JSON',
  'BAD_ENVELOPE',
  'BAD_REQUEST',
  'UPLOAD_INVALID_EXTENSION',
  'UPLOAD_TOO_LARGE',
  'UPLOAD_PUT_FAILED',
]);

/** 에러 코드는 서버가 주는 글자라 모양이 맞는 것만 보낸다. 아니면 `UNKNOWN` */
export const analyticsErrorCode = (code: string | null) =>
  (code !== null && (FIXED_CODES.has(code) || SERVER_CODE.test(code))
    ? code
    : 'UNKNOWN') as AnalyticsErrorCode;

export const won = (value: number): Money => ({ currency: 'KRW', value });

/** `total`은 옵션 추가금까지 더한 금액. GA는 `price × quantity = value`를 바라므로 한 장 값은 평균으로 준다 */
export const eventItem = (
  eventId: number | string,
  order?: { total: number; quantity: number },
): [AnalyticsItem] => [
  {
    item_id: String(Number(eventId)),
    ...(order && { price: order.total / order.quantity, quantity: order.quantity }),
  },
];
