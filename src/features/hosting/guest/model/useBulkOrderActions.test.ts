import { describe, expect, it, vi } from 'vitest';

import { UNCERTAIN_ERROR_MESSAGE } from '@/api/error-toast';
import { ApiError, isUncertainChange } from '@/api/errors';
import type { BulkOrderResultResponse } from '@/api/order/schema';
import type { Result } from '@/utils/try-catch';

import { bulkFailureNotice, bulkResultMessage, runBulkOrders } from './useBulkOrderActions';

/** 일괄 실행부(백엔드 #929 B34) — 50건 나누기 · 처리되지 않은 주문만 다시 · 일괄 API가 없으면 단건 차례 호출 */

const okRes = (r: BulkOrderResultResponse): Result<BulkOrderResultResponse> => [r, null];
const fail = (status: number, code: string): Result<never> => [
  null,
  new ApiError(status, code, `${code} reason`),
];
const success = (orderUuid: string) => ({
  orderUuid,
  success: true,
  errorCode: null,
  reason: null,
});
const results = (rs: BulkOrderResultResponse['results']) =>
  okRes({
    succeeded: rs.filter((r) => r.success).length,
    failed: rs.filter((r) => !r.success).length,
    results: rs,
  });
const never = vi.fn(async () => fail(500, 'X'));

describe('runBulkOrders', () => {
  it('50건씩 나눠 보낸다', async () => {
    const uuids = Array.from({ length: 120 }, (_, i) => `o${i}`);
    const send = vi.fn(async (chunk: string[]) => results(chunk.map(success)));
    const out = await runBulkOrders('approve', uuids, send, never);
    expect(send.mock.calls.map(([c]) => c.length)).toEqual([50, 50, 20]);
    expect(out?.result).toEqual({ kind: 'approve', succeeded: 120, failed: [] });
  });

  it('실패한 주문은 서버 코드와 함께 남는다', async () => {
    const send = vi.fn(async () =>
      results([
        success('a'),
        { orderUuid: 'b', success: false, errorCode: 'Ticket_Item_400_1', reason: '재고' },
        { orderUuid: 'c', success: false, errorCode: 'GLOBAL_500_1', reason: '서버 오류' },
      ]),
    );
    const out = await runBulkOrders('approve', ['a', 'b', 'c'], send, never);
    expect(out?.result.failed).toEqual([
      { orderUuid: 'b', code: 'Ticket_Item_400_1' },
      { orderUuid: 'c', code: 'GLOBAL_500_1' },
    ]);
    expect(bulkResultMessage(out!.result)).toBe('1건을 승인했어요. 2건은 승인하지 못했어요.');
  });

  it('ORDER_BULK_NOT_PROCESSED인 주문만 다시 보낸다, 하나도 처리되지 않으면 멈춘다', async () => {
    const np = (orderUuid: string) => ({
      orderUuid,
      success: false,
      errorCode: 'ORDER_BULK_NOT_PROCESSED',
      reason: '시간',
    });
    const send = vi
      .fn<(chunk: string[]) => Promise<Result<BulkOrderResultResponse>>>()
      .mockResolvedValueOnce(results([success('a'), np('b'), np('c')]))
      .mockResolvedValueOnce(results([success('b'), np('c')]))
      .mockResolvedValueOnce(results([np('c')]));
    const out = await runBulkOrders('refuse', ['a', 'b', 'c'], send, never);
    expect(send.mock.calls.map(([c]) => c)).toEqual([['a', 'b', 'c'], ['b', 'c'], ['c']]);
    expect(out?.result.succeeded).toBe(2);
    expect(out?.result.failed).toEqual([{ orderUuid: 'c', code: 'ORDER_BULK_NOT_PROCESSED' }]);
  });

  it('일괄 API가 없으면(404 · 405) 단건을 차례로', async () => {
    const send = vi.fn(async () => fail(405, 'METHOD_NOT_ALLOWED'));
    const order: string[] = [];
    const sendOne = vi.fn(async (uuid: string): Promise<Result<unknown>> => {
      order.push(uuid);
      return uuid === 'b' ? fail(400, 'Order_400_3') : [{}, null];
    });
    const out = await runBulkOrders('approve', ['a', 'b'], send, sendOne);
    expect(send).toHaveBeenCalledTimes(1);
    expect(order).toEqual(['a', 'b']);
    expect(out?.result.succeeded).toBe(1);
    expect(out?.result.failed).toEqual([{ orderUuid: 'b', code: 'Order_400_3' }]);
  });

  it('요청 전체가 실패하면 남은 주문 모두 그 이유', async () => {
    const send = vi.fn(async () => fail(400, 'Order_400_18'));
    const out = await runBulkOrders('refuse', ['a', 'b'], send, never);
    expect(out?.result.failed).toEqual([
      { orderUuid: 'a', code: 'Order_400_18' },
      { orderUuid: 'b', code: 'Order_400_18' },
    ]);
  });
});

/** 표 위 실패 안내(GUI `1268:11182` · `1268:11544` — #175, 문구 가이드 `2510:11553` — #615) */
describe('bulkFailureNotice', () => {
  const f = (code: string | null) => ({ orderUuid: 'x', code });

  it('실패가 없으면 없다', () => {
    expect(bulkFailureNotice({ kind: 'approve', succeeded: 2, failed: [] })).toBeNull();
  });

  it('일부 실패 — 이유별 건수 + 거절로 정리 안내(GUI 문구 그대로)', () => {
    expect(
      bulkFailureNotice({
        kind: 'approve',
        succeeded: 1,
        failed: [f('Ticket_Item_400_1'), f('Ticket_Item_400_6')],
      }),
    ).toBe(
      '2건을 승인하지 못했어요. 재고 부족 1건 · 1인 구매 제한 초과 1건. 주문은 승인 대기로 남아 있어요. 거절로 정리해 주세요.',
    );
  });

  it('전부 실패 — "모두"', () => {
    expect(
      bulkFailureNotice({
        kind: 'approve',
        succeeded: 0,
        failed: [f('Ticket_Item_400_1'), f('Ticket_Item_400_1')],
      }),
    ).toBe(
      '2건 모두 승인하지 못했어요. 재고 부족 2건. 주문은 승인 대기로 남아 있어요. 거절로 정리해 주세요.',
    );
  });

  it.each([
    ['approve', '2건 모두 승인하지 못했어요. 시작된 공연 2건.'],
    ['refuse', '2건 모두 거절하지 못했어요. 시작된 공연 2건.'],
  ] as const)('전부 시작된 공연이면 이유 이름에서 끝난다(#619) — %s', (kind, expected) => {
    expect(
      bulkFailureNotice({ kind, succeeded: 0, failed: [f('Event_400_6'), f('Order_400_9')] }),
    ).toBe(expected);
  });

  const CLEAN_UP = '주문은 승인 대기로 남아 있어요. 거절로 정리해 주세요.';
  const RETRY = '잠시 후 다시 시도해 주세요.';
  it.each([
    ['Ticket_Item_400_1', '재고 부족', CLEAN_UP, RETRY],
    ['Ticket_Item_400_6', '1인 구매 제한 초과', CLEAN_UP, RETRY],
    ['Order_400_14', '탈퇴한 주문자', CLEAN_UP, RETRY],
    ['Event_400_5', '판매 중이 아닌 공연', null, null],
    ['Event_400_6', '시작된 공연', null, null],
    ['Order_400_9', '시작된 공연', null, null],
    ['Order_400_3', '이미 처리된 주문', null, null],
    ['Order_400_5', '이미 처리된 주문', null, null],
    ['Order_400_30', '이미 처리된 주문', null, null],
    ['ORDER_BULK_NOT_PROCESSED', '응답 지연', RETRY, RETRY],
    ['GLOBAL_500_1', '알 수 없는 오류', RETRY, RETRY],
    [null, '알 수 없는 오류', RETRY, RETRY],
  ])('가이드 표 1 — %s → %s', (code, label, approveTail, refuseTail) => {
    const tail = (t: string | null) => (t ? ` ${t}` : '');
    expect(bulkFailureNotice({ kind: 'approve', succeeded: 1, failed: [f(code)] })).toBe(
      `1건을 승인하지 못했어요. ${label} 1건.${tail(approveTail)}`,
    );
    expect(bulkFailureNotice({ kind: 'refuse', succeeded: 1, failed: [f(code)] })).toBe(
      `1건을 거절하지 못했어요. ${label} 1건.${tail(refuseTail)}`,
    );
  });

  it.each(['TIMEOUT', 'NETWORK'])('연결이 끊기면(%s) 안내 전체가 확인 문구', async (code) => {
    expect(isUncertainChange(new ApiError(0, code, '', 'POST orders/bulk-approve'))).toBe(true);
    const out = await runBulkOrders('approve', ['a', 'b'], async () => fail(0, code), never);
    expect(bulkFailureNotice(out!.result)).toBe(UNCERTAIN_ERROR_MESSAGE);
    // 다른 이유와 섞여도, 거절이어도 같다
    for (const kind of ['approve', 'refuse'] as const) {
      expect(
        bulkFailureNotice({ kind, succeeded: 1, failed: [f('Ticket_Item_400_1'), f(code)] }),
      ).toBe(UNCERTAIN_ERROR_MESSAGE);
    }
  });

  it.each([
    [
      'approve',
      ['Ticket_Item_400_1', 'Order_400_3'],
      '2건을 승인하지 못했어요. 재고 부족 1건 · 이미 처리된 주문 1건. 주문은 승인 대기로 남아 있어요. 거절로 정리해 주세요.',
    ],
    [
      'approve',
      ['ORDER_BULK_NOT_PROCESSED', 'Ticket_Item_400_1'],
      '2건을 승인하지 못했어요. 응답 지연 1건 · 재고 부족 1건. 주문은 승인 대기로 남아 있어요. 거절로 정리해 주세요.',
    ],
    [
      'refuse',
      ['Order_400_14', 'ORDER_BULK_NOT_PROCESSED'],
      '2건을 거절하지 못했어요. 탈퇴한 주문자 1건 · 응답 지연 1건. 잠시 후 다시 시도해 주세요.',
    ],
    [
      'refuse',
      ['Order_400_5', 'GLOBAL_500_1'],
      '2건을 거절하지 못했어요. 이미 처리된 주문 1건 · 알 수 없는 오류 1건. 잠시 후 다시 시도해 주세요.',
    ],
    // 뒤 문장이 없는 이유(시작된 · 판매 중이 아닌 공연, #619)는 다른 이유의 뒤 문장을 막지 않는다
    [
      'approve',
      ['Event_400_6', 'Ticket_Item_400_1'],
      '2건을 승인하지 못했어요. 시작된 공연 1건 · 재고 부족 1건. 주문은 승인 대기로 남아 있어요. 거절로 정리해 주세요.',
    ],
    [
      'refuse',
      ['Event_400_5', 'GLOBAL_500_1'],
      '2건을 거절하지 못했어요. 판매 중이 아닌 공연 1건 · 알 수 없는 오류 1건. 잠시 후 다시 시도해 주세요.',
    ],
    [
      'approve',
      ['Event_400_6', 'Event_400_5', 'Order_400_3'],
      '3건을 승인하지 못했어요. 시작된 공연 1건 · 판매 중이 아닌 공연 1건 · 이미 처리된 주문 1건.',
    ],
  ] as const)('이유가 섞이면 뒤 문장은 하나만(가이드 표 4) — %s %j', (kind, codes, expected) => {
    expect(bulkFailureNotice({ kind, succeeded: 1, failed: codes.map((c) => f(c)) })).toBe(
      expected,
    );
  });
});
