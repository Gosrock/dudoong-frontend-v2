import { beforeEach, describe, expect, it } from 'vitest';

import { dashboardOf, withdrawGuestOrdersForEventCancel } from './guest-store';
import { resetHostingStore } from './hosting.handlers';

beforeEach(() => resetHostingStore());

describe('mock 재고 — 취소로 돌려받는 재고는 공급량을 넘지 않는다', () => {
  it('공연 취소(E-11) 뒤 대시보드 판매 수가 음수가 되지 않는다(무제한 초대권 — 직접 써 보기 2026-12-19)', () => {
    withdrawGuestOrdersForEventCancel(101, '공연장 사정', { limit: 100, failOnce: new Set() });
    const items = dashboardOf(101)!.tickets.items;
    expect(items.map((i) => [i.name, i.soldCount >= 0])).toEqual(items.map((i) => [i.name, true]));
  });
});
