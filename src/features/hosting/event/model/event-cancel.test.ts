import { describe, expect, it } from 'vitest';

import type { EventCancelResult } from '@/api/event/schema';

import {
  canCancelEvent,
  cancelConfirmNotice,
  cancelContactMessage,
  cancelLeftCount,
  cancelLeftoverMessage,
  cancelOrderCounts,
  cancelProcessedMessage,
  cancelReasonError,
  cancelRemainingState,
  paidOrdersFromStats,
} from './event-cancel';

const OPEN_UPCOMING = { status: 'OPEN', displayStatus: 'UPCOMING', canceledAt: null } as const;

describe('canCancelEvent — 마스터 · 등록 · 시작 전 · 취소 안 됨(E-11)', () => {
  it.each([
    ['마스터 · OPEN · 시작 전', OPEN_UPCOMING, 'MASTER', true],
    ['SUPER_ADMIN(검사를 건너뛴다)', OPEN_UPCOMING, 'SUPER_ADMIN', true],
    ['매니저', OPEN_UPCOMING, 'MANAGER', false],
    ['일반 멤버', OPEN_UPCOMING, 'GUEST', false],
    ['멤버 아님', OPEN_UPCOMING, null, false],
    [
      '준비중(→ 삭제)',
      { ...OPEN_UPCOMING, status: 'PREPARING', displayStatus: 'PREPARING' },
      'MASTER',
      false,
    ],
    ['공연 중', { ...OPEN_UPCOMING, displayStatus: 'ONGOING' }, 'MASTER', false],
    ['정산중', { ...OPEN_UPCOMING, status: 'CALCULATING', displayStatus: 'PAST' }, 'MASTER', false],
    ['이미 취소', { ...OPEN_UPCOMING, canceledAt: '2026.11.07 14:30' }, 'MASTER', false],
    ['2.5.3 응답(필드 없음)', { status: 'OPEN', displayStatus: 'UPCOMING' }, 'MASTER', true],
  ] as const)('%s → %s', (_, event, role, expected) => {
    expect(canCancelEvent(event, role)).toBe(expected);
  });
});

describe('cancelReasonError — 앞뒤 공백 제외 1~100자(Event_400_31과 같은 규칙)', () => {
  it.each([
    ['', '취소 사유를 입력해 주세요.'],
    ['   ', '취소 사유를 입력해 주세요.'],
    ['a', null],
    [` ${'a'.repeat(100)} `, null],
    ['a'.repeat(101), '취소 사유는 100자까지 입력할 수 있어요.'],
  ])('%j → %s', (reason, expected) => {
    expect(cancelReasonError(reason)).toBe(expected);
  });
});

const result = (patch: Partial<EventCancelResult>): EventCancelResult => ({
  eventId: 1,
  canceledAt: '2026.11.07 14:30',
  cancelReason: '사유',
  refused: 0,
  canceled: 0,
  failed: 0,
  failedOrderUuids: [],
  remaining: 0,
  ...patch,
});

describe('cancelProcessedMessage — GE-3 cancelResult(2.5.28, #581)', () => {
  it.each([
    [
      '환불 요청이 있으면 그 수를 그대로(무료 승인 주문은 환불 요청이 없다)',
      { refused: 2, canceled: 3, refundRequested: 1 },
      '주문 5건을 거절·취소했고, 환불 요청 1건이 생겼어요.',
    ],
    [
      '환불 요청이 없으면 처리 수만',
      { refused: 1, canceled: 1, refundRequested: 0 },
      '주문 2건을 거절·취소했어요.',
    ],
    [
      '처리한 주문이 없으면 그렇게',
      { refused: 0, canceled: 0, refundRequested: 0 },
      '처리한 주문이 없어요.',
    ],
    ['취소 안 된 공연', null, null],
  ])('%s', (_, r, expected) => {
    expect(cancelProcessedMessage(r)).toBe(expected);
  });
});

describe('cancelLeftCount — remaining > 0 또는 failed > 0이면 다시 처리', () => {
  it.each([
    ['다 처리', {}, null],
    ['남은 주문(상한 초과)', { remaining: 40 }, 40],
    ['실패(remaining에 포함)', { failed: 2, remaining: 2 }, 2],
    ['실패만(remaining이 0이어도)', { failed: 1, remaining: 0 }, 1],
  ])('%s → %j', (_, patch, left) => {
    expect(cancelLeftCount(result({ refused: 1, ...patch }))).toBe(left);
  });
});

describe('cancelRemainingState — GE-3 cancelRemainingCount · cancelRetryable(Api 2.5.9, B44)', () => {
  it.each([
    [
      '다시 처리 가능 · 남은 3',
      { cancelRemainingCount: 3, cancelRetryable: true },
      { kind: 'retry', count: 3 },
    ],
    ['남은 0이면 숨김', { cancelRemainingCount: 0, cancelRetryable: true }, { kind: 'none' }],
    [
      '다시 처리 불가 · 남은 2 → 고객센터',
      { cancelRemainingCount: 2, cancelRetryable: false },
      { kind: 'contact', count: 2 },
    ],
    [
      '다시 처리 불가 · 남은 0',
      { cancelRemainingCount: 0, cancelRetryable: false },
      { kind: 'none' },
    ],
    ['2.5.3(필드 없음)', {}, { kind: 'unknown' }],
    [
      '취소 안 된 공연(null)',
      { cancelRemainingCount: null, cancelRetryable: null },
      { kind: 'unknown' },
    ],
    ['한쪽만 있음', { cancelRemainingCount: 3 }, { kind: 'unknown' }],
  ] as const)('%s', (_, event, expected) => {
    expect(cancelRemainingState(event)).toEqual(expected);
  });
});

describe('취소 확인 · 안내 문구(GUI 1912:3581 · 1912:3661 · 1912:4037 — #326 · #332)', () => {
  it.each([
    [
      null,
      '남은 주문이 모두 거절·취소되고, 결제한 주문은 환불 요청이 생겨요. 취소하면 다시 되돌릴 수 없어요.',
    ],
    [
      { pendingApprove: 4, approved: 8, paid: 8 },
      '남은 주문 12건이 모두 거절·취소되고, 결제한 주문 8건은 환불 요청이 생겨요. 취소하면 다시 되돌릴 수 없어요.',
    ],
    [
      { pendingApprove: 4, approved: 8, paid: 5 },
      '남은 주문 12건이 모두 거절·취소되고, 결제한 주문 5건은 환불 요청이 생겨요. 취소하면 다시 되돌릴 수 없어요.',
    ],
    [
      { pendingApprove: 4, approved: 8, paid: null },
      '남은 주문 12건이 모두 거절·취소되고, 결제한 주문은 환불 요청이 생겨요. 취소하면 다시 되돌릴 수 없어요.',
    ],
    [
      { pendingApprove: 4, approved: 8, paid: 0 },
      '남은 주문 12건이 모두 거절·취소돼요. 취소하면 다시 되돌릴 수 없어요.',
    ],
    [
      { pendingApprove: 3, approved: 0, paid: 2 },
      '남은 주문 3건이 모두 거절되고, 결제한 주문 2건은 환불 요청이 생겨요. 취소하면 다시 되돌릴 수 없어요.',
    ],
    [
      { pendingApprove: 3, approved: 0, paid: null },
      '남은 주문 3건이 모두 거절되고, 결제한 주문은 환불 요청이 생겨요. 취소하면 다시 되돌릴 수 없어요.',
    ],
    [
      { pendingApprove: 3, approved: 0, paid: 0 },
      '남은 주문 3건이 모두 거절돼요. 취소하면 다시 되돌릴 수 없어요.',
    ],
    [
      { pendingApprove: 0, approved: 0, paid: 0 },
      '처리할 주문은 없어요. 취소하면 다시 되돌릴 수 없어요.',
    ],
  ])('확인 창 안내 %o', (orders, text) => {
    expect(cancelConfirmNotice(orders)).toBe(text);
  });

  it.each([
    ['승인 완료 없음', 0, 0, [], 0],
    ['판매금액 0 — 모두 무료', 5, 0, [['FREE', 5]], 0],
    [
      '팔린 티켓이 두둥뿐',
      5,
      50_000,
      [
        ['DUDOONG', 7],
        ['FREE', 0],
      ],
      5,
    ],
    [
      '섞임',
      5,
      30_000,
      [
        ['DUDOONG', 3],
        ['FREE', 2],
      ],
      null,
    ],
    ['v1 카드 결제 티켓은 단정하지 않는다', 5, 30_000, [['PRICE', 5]], null],
  ] as const)('승인 완료 중 유료를 통계로: %s', (_, approved, salesAmount, sold, paid) => {
    const items = sold.map(([payType, soldCount], i) => ({
      ticketItemId: i,
      name: null,
      payType,
      soldCount,
      supplyCount: null,
      pendingApproveCount: 0,
    }));
    expect(
      paidOrdersFromStats({
        orders: { pendingApprove: 0, approved, refused: 0, refundRequested: 0 },
        tickets: { totalSoldCount: 0, totalSupplyCount: null, items },
        salesAmount,
      }).approved,
    ).toBe(paid);
  });

  it.each([
    ['승인 대기 없음', 0, [], 0],
    ['무료뿐', 2, ['FREE'], 0],
    ['두둥뿐', 2, ['DUDOONG'], 2],
    ['섞임', 2, ['DUDOONG', 'FREE'], null],
    ['v1 카드 결제 티켓은 단정하지 않는다', 2, ['PRICE'], null],
    ['티켓을 모름', 2, [], null],
  ] as const)('승인 대기 중 유료를 통계로: %s', (_, pendingApprove, waiting, paid) => {
    const items = waiting.map((payType, i) => ({
      ticketItemId: i,
      name: null,
      payType,
      soldCount: 0,
      supplyCount: null,
      pendingApproveCount: 1,
    }));
    expect(
      paidOrdersFromStats({
        orders: { pendingApprove, approved: 0, refused: 0, refundRequested: 0 },
        tickets: { totalSoldCount: 0, totalSupplyCount: null, items },
        salesAmount: 0,
      }).pendingApprove,
    ).toBe(paid);
  });

  it.each([
    ['서버 값 둘의 합(통계 추론보다 먼저)', { approvedPaid: 2, pendingApprovePaid: 1 }, 3],
    ['승인 완료 유료 0 · 승인 대기 유료 1', { approvedPaid: 0, pendingApprovePaid: 1 }, 1],
    ['둘 다 0', { approvedPaid: 0, pendingApprovePaid: 0 }, 0],
    ['옛 서버 — 통계로(승인 완료 5 + 승인 대기 3)', {}, 8],
  ])('확인 창의 주문 수: %s', (_, added, paid) => {
    const items = [
      {
        ticketItemId: 1,
        name: null,
        payType: 'DUDOONG' as const,
        soldCount: 5,
        supplyCount: null,
        pendingApproveCount: 3,
      },
    ];
    expect(
      cancelOrderCounts({
        orders: { pendingApprove: 3, approved: 5, refused: 0, refundRequested: 0, ...added },
        tickets: { totalSoldCount: 5, totalSupplyCount: null, items },
        salesAmount: 50_000,
      }),
    ).toEqual({ pendingApprove: 3, approved: 5, paid });
  });

  it('남은 주문 · 고객센터 안내', () => {
    expect(cancelLeftoverMessage(3)).toBe('처리하지 못한 주문이 3건 있어요.');
    expect(cancelLeftoverMessage(null)).toBe('처리하지 못한 주문이 있을 수 있어요.');
    expect(cancelContactMessage(3)).toBe(
      '처리하지 못한 주문이 3건 있어요. 두둥 고객센터에 문의해 주세요.',
    );
  });
});
