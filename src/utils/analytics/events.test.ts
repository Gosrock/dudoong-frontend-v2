import { expect, it } from 'vitest';

import { eventItem, orderKindOf } from './events';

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
