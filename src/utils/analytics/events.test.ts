import { expect, it } from 'vitest';

import { analyticsErrorCode, eventItem, orderKindOf, paymentTypeOf } from './events';

it('주문 종류 — 무료만 승인 여부로 나눈다', () => {
  expect(orderKindOf({ payType: 'DUDOONG', approvalRequired: true })).toBe('transfer');
  expect(orderKindOf({ payType: 'FREE', approvalRequired: true })).toBe('free_approval');
  expect(orderKindOf({ payType: 'FREE', approvalRequired: false })).toBe('free_instant');
});

it('상품은 공연 번호 — price × quantity가 총액이고, 번호가 아닌 값은 나가지 않는다', () => {
  expect(eventItem('101')).toEqual([{ item_id: '101' }]);
  const [item] = eventItem(7, { total: 25000, quantity: 2 });
  expect(item).toEqual({ item_id: '7', price: 12500, quantity: 2 });
  expect(eventItem('3f2b8c1e-uuid')).toEqual([{ item_id: 'NaN' }]);
});

it('결제 방식 — 무료 · 모르는 값은 없음', () => {
  expect(paymentTypeOf('TOSS_TRANSFER')).toBe('toss_transfer');
  expect(paymentTypeOf('BANK_TRANSFER')).toBe('bank_transfer');
  for (const v of ['FREE', 'UNKNOWN', null, undefined]) expect(paymentTypeOf(v)).toBeNull();
});

it.each([
  'Order_400_9',
  'Ticket_Item_400_10',
  'AUTH_403_1',
  'KAKAO_KOE320',
  'NETWORK',
  'BAD_REQUEST',
])('에러 코드 %s는 그대로', (code) => expect(analyticsErrorCode(code)).toBe(code));

it.each([
  null,
  '',
  '이미 처리된 주문이에요',
  'kim@example.com',
  '01012345678',
  '3f2b8c1e-4a5b-4c6d-8e9f-0a1b2c3d4e5f',
  'Order_400_9 김두둥',
  'Order_400_9\n',
  'Order_400_01012345678',
  `${'A'.repeat(40)}_400_1`,
  'HONG_GILDONG',
])('코드 모양이 아닌 %j는 UNKNOWN', (code) => expect(analyticsErrorCode(code)).toBe('UNKNOWN'));
