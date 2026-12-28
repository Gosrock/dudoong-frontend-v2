import { describe, expect, it } from 'vitest';

import { banks } from '@/api/__mocks__/fixtures/bank';
import { seededOrders } from '@/api/__mocks__/fixtures/order';
import { ORDER_ERROR_REASONS } from '@/api/__mocks__/order.handlers';
import { ApiError } from '@/api/errors';
import { eventHref } from '@/features/shared/routes';

import {
  CHECKOUT_ERROR_ACTIONS,
  checkoutErrorAction,
  ORDER_UNCERTAIN,
  uncertainMessageOf,
} from './checkout-errors';
import { checkoutHref, parseCheckoutParams } from './checkout-params';
import { isCreatedParam, orderCreatedHref, orderResultKind } from './order-result';
import { checkoutKind, ctaLabel, needsOrderConfirm, selectablePaymentChannels } from './payment';
import {
  orderTossLink,
  reserveTossAutoOpen,
  takeTossAutoOpen,
  tossTransferLink,
} from './toss-transfer';

const account = {
  bankName: '신한은행',
  bankCode: '088',
  accountHolder: '고스락',
  accountNumber: '110-123-456789',
};

describe('3분기 · CTA', () => {
  it.each([
    ['두둥', { payType: 'DUDOONG', approvalRequired: true }, 'TRANSFER', '결제하기', true],
    [
      '무료 승인형',
      { payType: 'FREE', approvalRequired: true },
      'FREE_APPROVAL',
      '신청하기',
      false,
    ],
    ['무료 선착순', { payType: 'FREE', approvalRequired: false }, 'FREE_FCFS', '신청하기', false],
  ] as const)('%s → %s · %s · 주문 확인 모달 %s', (_, ticket, kind, label, confirm) => {
    expect(checkoutKind(ticket)).toBe(kind);
    expect(ctaLabel(kind)).toBe(label);
    expect(needsOrderConfirm(kind)).toBe(confirm);
  });

  it.each([
    ['PG', 'PRICE'],
    ['모름', 'UNKNOWN'],
    ['없음', null],
  ] as const)('%s 결제 방식은 주문 불가(null)', (_, payType) => {
    expect(checkoutKind({ payType, approvalRequired: true })).toBeNull();
  });

  it('결제 방식 선택은 입금형만', () => {
    expect(selectablePaymentChannels('TRANSFER')).toEqual(['BANK_TRANSFER', 'TOSS_TRANSFER']);
    expect(selectablePaymentChannels('FREE_FCFS')).toEqual([]);
  });
});

describe('토스 송금 링크', () => {
  const query = (link: string) =>
    Object.fromEntries(
      new URL(link.replace('supertoss://send', 'https://x.test/send')).searchParams,
    );

  it('금액 = 총액, 계좌번호는 숫자만, 은행은 bankCode의 토스 이름(서버 bankName이 아니라)', () => {
    const link = tossTransferLink(account, 50_000)!;
    expect(link.startsWith('supertoss://send?')).toBe(true);
    expect(query(link)).toEqual({ bank: '신한', accountNo: '110123456789', amount: '50000' });
  });

  // `GET /api/v2/banks` 25개 전부. null = 토스 이름 근거가 없어 토스 송금을 숨긴다
  const TOSS_NAMES: Record<string, string | null> = {
    '002': '산업',
    '003': '기업',
    '004': '국민',
    '007': '수협',
    '011': '농협',
    '012': null,
    '020': '우리',
    '023': 'SC제일',
    '027': '씨티',
    '031': '대구',
    '032': '부산',
    '034': '광주',
    '035': '제주',
    '037': '전북',
    '039': '경남',
    '045': '새마을',
    '048': '신협',
    '050': null,
    '064': null,
    '071': '우체국',
    '081': '하나',
    '088': '신한',
    '089': '케이뱅크',
    '090': '카카오뱅크',
    '092': '토스뱅크',
  };
  it('서버 은행 목록의 모든 은행에 정한 값이 있다', () => {
    expect(banks.map((b) => b.code).sort()).toEqual(Object.keys(TOSS_NAMES).sort());
    for (const { code } of banks) {
      const link = tossTransferLink({ ...account, bankCode: code }, 1000);
      expect([code, link && query(link).bank]).toEqual([code, TOSS_NAMES[code]]);
    }
  });

  it.each([
    ['금액 0(무료)', account, 0],
    ['금액이 정수가 아님', account, 1.5],
    ['계좌 없음', null, 1000],
    ['은행 코드 없음(서버 추정 실패)', { ...account, bankCode: null }, 1000],
    ['모르는 은행 코드', { ...account, bankCode: '999' }, 1000],
    ['은행명 없음', { ...account, bankName: null }, 1000],
    ['예금주 공백', { ...account, accountHolder: ' ' }, 1000],
    ['계좌번호에 숫자가 없음', { ...account, accountNumber: '---' }, 1000],
  ])('%s → 링크 없음', (_, acc, amount) => {
    expect(tossTransferLink(acc, amount)).toBeNull();
  });

  it('주문 링크는 토스 송금을 고른 승인 대기 주문만', () => {
    const payment = {
      ...seededOrders.transfer.payment!,
      account,
      totalAmount: 1000,
    };
    const order = {
      status: 'PENDING_APPROVE',
      paymentChannel: 'TOSS_TRANSFER',
      payment,
    } as const;
    expect(orderTossLink(order)).not.toBeNull();
    expect(orderTossLink({ ...order, paymentChannel: 'BANK_TRANSFER' })).toBeNull();
    expect(orderTossLink({ ...order, status: 'APPROVED' })).toBeNull();
    expect(orderTossLink({ ...order, status: 'CANCELED' })).toBeNull();
    expect(orderTossLink({ ...order, payment: null })).toBeNull();
  });

  it('자동으로 여는 예약은 그 주문에 한 번만', () => {
    expect(takeTossAutoOpen('a')).toBe(false);
    reserveTossAutoOpen('a');
    expect(takeTossAutoOpen('a')).toBe(true);
    expect(takeTossAutoOpen('a')).toBe(false);
    reserveTossAutoOpen('a');
    expect(takeTossAutoOpen('b')).toBe(false);
    expect(takeTossAutoOpen('a')).toBe(false);
  });
});

describe('주소 — 선택 → 체크아웃 → 완료', () => {
  it('체크아웃 주소를 만들고 같은 값으로 읽는다', () => {
    const href = checkoutHref(101, { ticketItemId: 501, quantity: 2 });
    expect(href).toBe('/events/101/checkout?ticketItemId=501&quantity=2');
    expect(parseCheckoutParams(new URL(href, 'https://x.test').searchParams)).toEqual({
      ticketItemId: 501,
      quantity: 2,
    });
    expect(eventHref(101)).toBe('/events/101');
  });

  it.each([
    ['없음', {}],
    ['수량 0', { ticketItemId: '501', quantity: '0' }],
    ['수량 101', { ticketItemId: '501', quantity: '101' }],
    ['소수', { ticketItemId: '501', quantity: '1.5' }],
    ['음수', { ticketItemId: '-1', quantity: '1' }],
    ['문자', { ticketItemId: 'abc', quantity: '1' }],
  ])('틀린 주소(%s) → null', (_, params) => {
    expect(parseCheckoutParams(params)).toBeNull();
  });

  it('수량 1·100은 받는다, 배열 값은 첫 값', () => {
    expect(parseCheckoutParams({ ticketItemId: '1', quantity: '1' })).toEqual({
      ticketItemId: 1,
      quantity: 1,
    });
    expect(parseCheckoutParams({ ticketItemId: ['7', '8'], quantity: '100' })).toEqual({
      ticketItemId: 7,
      quantity: 100,
    });
  });

  it('완료 주소와 created 판정', () => {
    expect(orderCreatedHref('abc')).toBe('/orders/abc?created=1');
    expect(isCreatedParam('1')).toBe(true);
    expect(isCreatedParam(['1'])).toBe(true);
    expect(isCreatedParam(undefined)).toBe(false);
    expect(isCreatedParam('true')).toBe(false);
  });

  it('완료 안내 3분기', () => {
    expect(orderResultKind(seededOrders.transfer)).toBe('AWAITING_DEPOSIT_APPROVAL');
    expect(orderResultKind(seededOrders.freeApproval)).toBe('AWAITING_APPROVAL');
    expect(orderResultKind(seededOrders.freeFcfs)).toBe('ISSUED');
    expect(orderResultKind({ status: 'REFUSED', payment: null })).toBe('OTHER');
    expect(orderResultKind({ status: 'UNKNOWN', payment: null })).toBe('OTHER');
  });
});

describe('주문 생성 에러 분기 — patterns §24 P7 행', () => {
  it.each([
    ['Event_400_5', { leave: true }],
    ['Event_400_6', { leave: true }],
    ['Event_400_30', { leave: true }],
    ['Event_404_1', { leave: true }],
    ['Ticket_Item_400_10', { refetchTickets: true, leave: true }],
    ['Ticket_Item_404_1', { refetchTickets: true, leave: true }],
    ['Ticket_Item_400_1', { refetchTickets: true }],
    ['Ticket_Item_400_6', { refetchTickets: true }],
    ['Order_400_15', { refetchTickets: true }],
    ['Agreement_400_1', { recheckAgreement: true }],
    ['Order_400_26', { retrySameKey: true }],
    ['Redisson_500_1', { retrySameKey: true }],
  ])('%s → %o', (code, action) => {
    expect(checkoutErrorAction(code)).toEqual(action);
  });

  it('같은 키로 다시 보내는 것은 주문이 생겼는지 모르는 코드뿐(#923 — 재시도에만 같은 키)', () => {
    const retry = Object.entries(CHECKOUT_ERROR_ACTIONS)
      .filter(([, o]) => o.retrySameKey)
      .map(([code]) => code);
    expect(retry.sort()).toEqual(['Order_400_26', 'Redisson_500_1']);
  });

  it.each([
    'Order_400_21',
    'Order_400_22',
    'Order_400_23',
    'Order_400_31',
    'BAD_REQUEST',
    'NETWORK',
  ])('%s는 동작 없이 서버 문구 토스트만', (code) => {
    expect(checkoutErrorAction(code)).toBeNull();
  });

  it('표의 코드는 mock이 낼 수 있는 실제 코드다(error-codes.md)', () => {
    for (const code of Object.keys(CHECKOUT_ERROR_ACTIONS)) {
      expect(ORDER_ERROR_REASONS).toHaveProperty(code);
    }
    expect(checkoutErrorAction(null)).toBeNull();
    expect(checkoutErrorAction('toString')).toBeNull();
  });

  it('결과를 모르는 실패의 문구 — 서버가 답했으면 서버 문구, 아니면 다시 눌러도 된다고', () => {
    expect(
      uncertainMessageOf(
        new ApiError(
          400,
          'Order_400_26',
          '같은 주문을 처리하고 있어요. 잠시 후 주문내역을 확인해 주세요.',
        ),
      ),
    ).toBe('같은 주문을 처리하고 있어요. 잠시 후 주문내역을 확인해 주세요.');
    expect(uncertainMessageOf(new ApiError(0, 'TIMEOUT', ''))).toBe(ORDER_UNCERTAIN);
    expect(uncertainMessageOf(new ApiError(200, 'PARSE_ERROR', 'zod'))).toBe(ORDER_UNCERTAIN);
    expect(uncertainMessageOf(new ApiError(502, 'NON_JSON', '<html>'))).toBe(ORDER_UNCERTAIN);
  });
});
