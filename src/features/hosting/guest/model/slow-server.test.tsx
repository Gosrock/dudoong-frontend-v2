import { act } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { GUEST_ORDER, patchGuestOrder, storedGuestOrder } from '@/api/__mocks__/guest-store';
import { resetHostMockState } from '@/api/__mocks__/host.handlers';
import { resetHostingStore } from '@/api/__mocks__/hosting.handlers';
import { resetMeStore } from '@/api/__mocks__/me.handlers';
import { installLoggedInFetch } from '@/test/login-fetch';
import { open, run } from '@/test/slow-server';

import { useBulkOrderActions } from './useBulkOrderActions';
import { useOrderDetail } from './useOrderDetail';
import { useOrderList } from './useOrderList';

let restore: () => void;
const resetStores = () => {
  resetHostMockState();
  resetHostingStore();
  resetMeStore();
};
beforeEach(() => {
  resetStores();
  restore = installLoggedInFetch();
});
afterEach(() => {
  vi.restoreAllMocks();
  restore();
  resetStores();
});

const EVENT = '101';

describe('예매자 주문 — 느린 서버(patterns §6)', () => {
  const guests = (uuid: string) => () => ({
    detail: useOrderDetail(EVENT, uuid, { onMissing: () => {} }),
    list: useOrderList(EVENT),
    bulk: useBulkOrderActions(EVENT),
  });
  const rowStatus = (list: ReturnType<typeof useOrderList>, uuid: string) =>
    list.rows.find((o) => o.orderUuid === uuid)?.status;

  it('승인(PR-3) — 버튼이 풀리고 상세 · 목록 행이 바로 승인으로', async () => {
    const uuid = GUEST_ORDER.pendingTransfer;
    const { result, stall } = await open(guests(uuid));
    stall();
    expect(await run(() => result.current.detail.approve())).toBe(true);
    expect(result.current.detail.pending).toBeNull();
    expect(result.current.detail.detail?.order.status).toBe('APPROVED');
    expect(rowStatus(result.current.list, uuid)).toBe('APPROVED');
  });

  it('거절(PR-4)', async () => {
    const uuid = GUEST_ORDER.pendingTransfer;
    const { result, stall } = await open(guests(uuid));
    act(() => result.current.detail.refuseForm.setReasonType('SOLD_OUT'));
    stall();
    expect(await run(() => result.current.detail.refuse())).toBe(true);
    expect(result.current.detail.pending).toBeNull();
    expect(rowStatus(result.current.list, uuid)).toBe('REFUSED');
  });

  it('승인 후 취소(PR-5)', async () => {
    const list = await open(guests(GUEST_ORDER.pendingTransfer));
    const uuid = list.result.current.list.rows.find((o) => o.status === 'APPROVED')!.orderUuid;
    list.unmount();
    const o = storedGuestOrder(uuid)!;
    patchGuestOrder(uuid, {
      issuedTickets: o.issuedTickets.map((t) => ({
        ...t,
        entrance: 'BEFORE',
        enteredAt: null,
        giftState: 'NONE',
        owner: o.buyer,
      })),
    });
    const { result, stall } = await open(guests(uuid));
    stall();
    expect(await run(() => result.current.detail.cancel())).toBe(true);
    expect(result.current.detail.pending).toBeNull();
    expect(rowStatus(result.current.list, uuid)).toBe('CANCELED');
  });

  it('행 · 일괄 승인(R-7) — 버튼이 풀리고 처리한 행을 다시 고를 수 없다', async () => {
    const uuid = GUEST_ORDER.pendingTransfer;
    const { result, stall } = await open(guests(uuid));
    stall();
    expect(await run(() => result.current.bulk.approveMany([uuid]))).toMatchObject({
      succeeded: 1,
    });
    expect(result.current.bulk.pending).toBeNull();
    const row = result.current.list.rows.find((o) => o.orderUuid === uuid)!;
    expect(row.status).toBe('APPROVED');
    expect(result.current.bulk.isSelectable(row)).toBe(false);
  });
});
