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

type Money = { currency: 'KRW'; value: number };
type Checkout = Money & { items: [AnalyticsItem]; order_kind: OrderKind };
type None = Record<string, never>;
/** 호스트가 고친 공연. 응답이 늦으면 다른 공연 화면에서 나가므로 주소로 알 수 없다 */
type OfEvent = { event_id: string };

export type AnalyticsEvents = {
  // ─── 관객 ───
  login: { method: 'kakao' };
  sign_up: { method: 'kakao' };
  /** 둘러보기에서 검색어를 넣었다. 검색어는 보내지 않는다 */
  search: None;
  view_item: { items: [AnalyticsItem] };
  select_item: { items: [AnalyticsItem] };
  begin_checkout: Checkout;
  /** 주문 접수(승인 전). `transaction_id`는 보내지 않는다 */
  purchase: Checkout;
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
  /** 입장 완료된 티켓 한 장. 관객 스스로(`self_qr`)면 공연 번호가 없다 */
  check_in: { method: 'self_qr' } | (OfEvent & { method: 'host_qr' | 'ticket_no' | 'guest_list' });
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
