import { describe, expect, it } from 'vitest';

import {
  buyerInfoMaskedIn,
  CANCEL_CONFIRM,
  EXACT_MATCH_HINT,
  guestsHref,
  guestsNoticeOf,
  guestsSearch,
  hasCancelBlockingTicket,
  hasExpiredAnswer,
  isDudoongOrder,
  isEventStarted,
  isExpiredOptionAnswer,
  isMaskedValue,
  MASKED_EXACT_MATCH_HINT,
  orderActionsOf,
  parseGuestTab,
  parseOrderParam,
  PHONE_EXACT_PLACEHOLDER,
  PHONE_SEARCH_HINT,
  PHONE_SEARCH_PLACEHOLDER,
  refundConfirmCopy,
  refundNoAccountMessageOf,
  REFUSE_ERRORS,
  SEARCH_EMPTY_EXACT_MESSAGE,
  SEARCH_EMPTY_MASKED_EXACT_MESSAGE,
  SEARCH_EMPTY_MESSAGE,
  SEARCH_EMPTY_PHONE_MESSAGE,
  searchEmptyMessageOf,
  searchHintOf,
  searchPlaceholderOf,
  showsDepositUnconfirmedNote,
  toCancelBody,
  toRefuseBody,
  validateRefuse,
} from './guest-rules';

const open = { status: 'OPEN', displayStatus: 'UPCOMING', myRole: 'MASTER' } as const;

describe('탭 · 주소(?tab= · ?order=)', () => {
  it.each([
    ['', 'orders'],
    ['tab=tickets', 'tickets'],
    ['tab=refunds', 'refunds'],
    ['tab=orders', 'orders'],
    ['tab=nope', 'orders'],
  ])('?%s → %s', (q, tab) => {
    expect(parseGuestTab(new URLSearchParams(q))).toBe(tab);
  });

  it('order 파라미터: 빈 값·공백은 없음', () => {
    expect(parseOrderParam(new URLSearchParams('order=abc'))).toBe('abc');
    expect(parseOrderParam(new URLSearchParams('order=%20'))).toBeNull();
    expect(parseOrderParam(new URLSearchParams(''))).toBeNull();
  });

  // 보안 전수 검토 I1 — `..`는 한 단계 위 API(`events/101`)를 부른다
  it.each(['..', '.', '../refunds', 'a/b', '%2e%2e', 'a b', 'x'.repeat(65)])(
    '주문 uuid 모양이 아닌 값(%s)은 없음',
    (value) => {
      expect(parseOrderParam(new URLSearchParams({ order: value }))).toBeNull();
    },
  );

  it('order 파라미터: 실제 uuid', () => {
    const uuid = '3f0c2a52-7d1e-4d6c-9a43-0b6d1f7c1e55';
    expect(parseOrderParam(new URLSearchParams({ order: uuid }))).toBe(uuid);
  });

  it.each([
    ['', { tab: 'tickets' as const }, '?tab=tickets'],
    ['?tab=tickets', { tab: 'orders' as const }, ''],
    ['?tab=refunds', { order: 'u1' }, '?tab=refunds&order=u1'],
    ['?tab=refunds&order=u1', { order: null }, '?tab=refunds'],
    ['?x=1&order=u1', { tab: 'orders' as const, order: null }, '?x=1'],
  ])('%s + %o → %s(다른 쿼리는 둔다)', (cur, change, next) => {
    expect(guestsSearch(cur, change)).toBe(next);
  });

  it('주소 — 호스트 알림 진입(P9b 링크와 같은 모양)', () => {
    expect(guestsHref(101)).toBe('/hosting/events/101/guests');
    expect(guestsHref(101, { order: 'mock-1' })).toBe('/hosting/events/101/guests?order=mock-1');
    expect(guestsHref(101, { tab: 'refunds' })).toBe('/hosting/events/101/guests?tab=refunds');
  });
});

describe('검색 안내 — 일반 멤버는 완전 일치(#846), 매니저 이상의 연락처는 뒤 4자리 또는 전체 번호(#485)', () => {
  it.each([
    ['GUEST', 'PHONE', EXACT_MATCH_HINT],
    ['GUEST', 'DEPOSITOR_NAME', EXACT_MATCH_HINT],
    ['GUEST', 'NAME', null],
    ['MANAGER', 'PHONE', PHONE_SEARCH_HINT],
    ['MASTER', 'PHONE', PHONE_SEARCH_HINT],
    ['MASTER', 'DEPOSITOR_NAME', null],
    ['MANAGER', 'NAME', null],
    ['UNKNOWN', 'PHONE', EXACT_MATCH_HINT],
    // 주문 번호 · 티켓 번호는 개인정보가 아니라 부분 일치(#929 B36)
    ['GUEST', 'ORDER_NO', null],
    ['GUEST', 'TICKET_NO', null],
  ] as const)('%s · %s → %s', (role, type, hint) => {
    expect(searchHintOf(role, type)).toBe(hint);
  });

  it('placeholder — 연락처만 바꾼다(전체 번호만 찾는 칸은 "전체 번호")', () => {
    expect(searchPlaceholderOf('MANAGER', 'PHONE')).toBe(PHONE_SEARCH_PLACEHOLDER);
    expect(searchPlaceholderOf('GUEST', 'PHONE')).toBe(PHONE_EXACT_PLACEHOLDER);
    expect(searchPlaceholderOf('MANAGER', 'PHONE', true)).toBe(PHONE_EXACT_PLACEHOLDER);
    expect(searchPlaceholderOf('MANAGER', 'NAME')).toBeUndefined();
  });

  it('가림 기간이 지난 공연(#447) — 이름 · 연락처 · 입금자명 모두 완전 일치, 주문 번호는 그대로 부분 일치', () => {
    for (const role of ['MASTER', 'GUEST'] as const) {
      expect(searchHintOf(role, 'NAME', true)).toBe(MASKED_EXACT_MATCH_HINT);
      expect(searchHintOf(role, 'PHONE', true)).toBe(MASKED_EXACT_MATCH_HINT);
      expect(searchHintOf(role, 'DEPOSITOR_NAME', true)).toBe(MASKED_EXACT_MATCH_HINT);
      expect(searchHintOf(role, 'ORDER_NO', true)).toBeNull();
      expect(searchEmptyMessageOf(role, 'NAME', true)).toBe(SEARCH_EMPTY_MASKED_EXACT_MESSAGE);
    }
  });

  it('결과가 없을 때 — 완전 일치 칸이면 전체 값 안내, 매니저 이상 연락처면 뒤 4자리 안내', () => {
    expect(searchEmptyMessageOf('GUEST', 'PHONE')).toBe(SEARCH_EMPTY_EXACT_MESSAGE);
    expect(searchEmptyMessageOf('GUEST', 'ORDER_NO')).toBe(SEARCH_EMPTY_MESSAGE);
    expect(searchEmptyMessageOf('MANAGER', 'DEPOSITOR_NAME')).toBe(SEARCH_EMPTY_MESSAGE);
    expect(searchEmptyMessageOf('MANAGER', 'PHONE')).toBe(SEARCH_EMPTY_PHONE_MESSAGE);
  });
});

describe('구매자 정보 가림(#447 — 공연 종료 1주 뒤, 백엔드 #1013 · #1029 · #1028)', () => {
  it.each([
    ['010-****-5678', true],
    ['ab***@x.com', true],
    ['김*수', true],
    ['********', true],
    ['010-1234-5678', false],
    ['', false],
    [null, false],
  ] as const)('가린 값 %j → %s', (v, expected) => {
    expect(isMaskedValue(v)).toBe(expected);
  });

  it('만료 응답 문구만 만료로 본다', () => {
    expect(isExpiredOptionAnswer('기간 만료로 가려짐')).toBe(true);
    expect(isExpiredOptionAnswer('예')).toBe(false);
    expect(isExpiredOptionAnswer(null)).toBe(false);
  });

  it('제목 아래 안내 — 끝난 공연과 가림을 한 상자에, 취소된 공연은 다른 문구(#614)', () => {
    const at = (ended: boolean, canceled: boolean, masked: boolean) =>
      guestsNoticeOf({ ended, canceled, masked });
    expect(at(true, false, true)).toBe(
      '끝난 공연은 수정할 수 없어요. 공연이 끝나고 1주가 지나 구매자 정보를 가려서 보여요.',
    );
    expect(at(false, true, true)).toBe(
      '취소된 공연은 수정할 수 없어요. 공연이 취소되고 1주가 지나 구매자 정보를 가려서 보여요.',
    );
    expect(at(true, false, false)).toBe('끝난 공연은 수정할 수 없어요.');
    expect(at(false, true, false)).toBeNull();
    expect(at(false, false, false)).toBeNull();
  });

  it('가린 응답이 하나라도 있는지(#611) — 응답이 없던 칸(null)은 아니다', () => {
    const ticket = (...answers: (string | null)[]) => ({
      optionAnswers: answers.map((answer) => ({ answer })),
    });
    expect(hasExpiredAnswer([ticket('예'), ticket(null, '기간 만료로 가려짐')])).toBe(true);
    expect(hasExpiredAnswer([ticket('예', null), ticket()])).toBe(false);
  });

  it('이름이 가려졌으면 어느 역할이든, 연락처는 매니저 이상일 때만 가림으로 본다(일반 멤버 연락처는 언제나 가린 값)', () => {
    const maskedName = [{ names: ['김*수'], contacts: ['010-1234-5678'] }];
    const maskedPhone = [{ names: ['김민수'], contacts: ['010-****-5678'] }];
    const plain = [{ names: ['김민수'], contacts: ['010-1234-5678'] }];
    expect(buyerInfoMaskedIn('GUEST', maskedName)).toBe(true);
    expect(buyerInfoMaskedIn('MANAGER', maskedName)).toBe(true);
    expect(buyerInfoMaskedIn('GUEST', maskedPhone)).toBe(false);
    expect(buyerInfoMaskedIn('MASTER', maskedPhone)).toBe(true);
    expect(buyerInfoMaskedIn('MASTER', plain)).toBe(false);
    expect(buyerInfoMaskedIn('MASTER', [])).toBe(false);
  });
});

describe('승인 후 취소를 막는 티켓(#929 B35 — 입장 또는 선물)', () => {
  it.each([
    [[{ entrance: 'DONE', giftState: 'NONE' }], true],
    [[{ entrance: 'BEFORE', giftState: 'PENDING' }], true],
    [[{ entrance: 'BEFORE', giftState: 'ACCEPTED' }], true],
    [[{ entrance: 'BEFORE', giftState: 'UNKNOWN' }], true],
    [[{ entrance: 'BEFORE', giftState: 'NONE' }], false],
    // 운영 2.5.3 — giftState가 없으면 입장만 본다
    [[{ entrance: 'BEFORE' }], false],
    [[{ entrance: 'DONE' }], true],
    // 취소된 티켓은 보지 않는다
    [[{ entrance: 'CANCELED', giftState: 'ACCEPTED' }], false],
  ])('%j → %s', (tickets, blocked) => {
    expect(hasCancelBlockingTicket(tickets)).toBe(blocked);
  });

  it('입금 미확인 거절 안내는 그 사유일 때만', () => {
    expect(showsDepositUnconfirmedNote('DEPOSIT_UNCONFIRMED')).toBe(true);
    expect(showsDepositUnconfirmedNote('SOLD_OUT')).toBe(false);
    expect(showsDepositUnconfirmedNote(null)).toBe(false);
  });
});

describe('주문 처리 버튼', () => {
  const keys = (actions: ReturnType<typeof orderActionsOf>) =>
    actions.map((a) => `${a.key}:${a.enabled ? 'on' : (a.blockedBy ?? 'off')}`);

  it.each([
    [
      '승인 대기',
      { status: 'PENDING_APPROVE', refundStatus: 'NONE' },
      open,
      ['approve:on', 'refuse:on'],
    ],
    ['승인 완료', { status: 'APPROVED', refundStatus: 'NONE' }, open, ['cancel:on']],
    [
      '거절 + 환불 요청',
      { status: 'REFUSED', refundStatus: 'REQUESTED' },
      open,
      ['completeRefund:on'],
    ],
    ['취소 + 환불 완료', { status: 'CANCELED', refundStatus: 'COMPLETED' }, open, []],
    ['주문 실패', { status: 'FAILED', refundStatus: 'NONE' }, open, []],
    [
      '공연 시작 후 — 승인·거절 비활성',
      { status: 'PENDING_APPROVE', refundStatus: 'NONE' },
      { ...open, displayStatus: 'ONGOING' },
      ['approve:started', 'refuse:started'],
    ],
    [
      '취소된 공연 — 승인만 막고 거절은 된다(#804)',
      { status: 'PENDING_APPROVE', refundStatus: 'NONE' },
      { ...open, canceledAt: '2026.10.20 10:00' },
      ['approve:canceled', 'refuse:on'],
    ],
    [
      '취소된 공연 — 승인 후 취소 · 환불 완료는 된다',
      { status: 'APPROVED', refundStatus: 'REQUESTED' },
      { ...open, canceledAt: '2026.10.20 10:00' },
      ['cancel:on', 'completeRefund:on'],
    ],
    [
      '지난 공연 — 취소 비활성, 환불 완료는 된다',
      { status: 'CANCELED', refundStatus: 'REQUESTED' },
      { ...open, status: 'CLOSED', displayStatus: 'PAST' },
      ['completeRefund:on'],
    ],
    [
      'OPEN 아님(표시 상태는 예정)',
      { status: 'APPROVED', refundStatus: 'NONE' },
      { ...open, status: 'CALCULATING' },
      ['cancel:notOpen'],
    ],
    [
      '일반 멤버 — 버튼 없음',
      { status: 'PENDING_APPROVE', refundStatus: 'REQUESTED' },
      { ...open, myRole: 'GUEST' },
      [],
    ],
    [
      'SUPER_ADMIN(GE-3 myRole null) — 매니저처럼 처리 버튼',
      { status: 'PENDING_APPROVE', refundStatus: 'NONE' },
      { ...open, myRole: 'SUPER_ADMIN' },
      ['approve:on', 'refuse:on'],
    ],
    [
      '모르는 표시 상태는 시작 후로',
      { status: 'APPROVED', refundStatus: 'NONE' },
      { ...open, displayStatus: 'UNKNOWN' },
      ['cancel:started'],
    ],
  ] as const)('%s', (_, order, event, expected) => {
    expect(keys(orderActionsOf(order, event))).toEqual(expected);
  });

  it('isEventStarted', () => {
    expect(isEventStarted({ status: 'OPEN', displayStatus: 'UPCOMING' })).toBe(false);
    expect(isEventStarted({ status: 'OPEN', displayStatus: 'ONGOING' })).toBe(true);
  });
});

describe('거절 사유(PR-4) · 취소 사유(PR-5)', () => {
  it.each([
    [{ reasonType: null, reasonText: '' }, { reasonType: REFUSE_ERRORS.reasonType }],
    [{ reasonType: 'SOLD_OUT', reasonText: '' }, {}],
    [{ reasonType: 'ETC', reasonText: '  ' }, { reasonText: REFUSE_ERRORS.reasonText }],
    [{ reasonType: 'ETC', reasonText: 'a'.repeat(100) }, {}],
    [{ reasonType: 'ETC', reasonText: 'a'.repeat(101) }, { reasonText: REFUSE_ERRORS.reasonText }],
  ] as const)('%o → %o', (form, errors) => {
    expect(validateRefuse(form)).toEqual(errors);
  });

  it('본문: 기타만 문구(trim), 그 밖은 종류만', () => {
    expect(toRefuseBody({ reasonType: 'ETC', reasonText: ' 중복 ' })).toEqual({
      reasonType: 'ETC',
      reasonText: '중복',
    });
    expect(toRefuseBody({ reasonType: 'DEPOSIT_UNCONFIRMED', reasonText: '무시' })).toEqual({
      reasonType: 'DEPOSIT_UNCONFIRMED',
    });
  });

  it('취소 사유는 선택 — 비면 본문 없이', () => {
    expect(toCancelBody('  ')).toBeUndefined();
    expect(toCancelBody(' 일정 변경 ')).toEqual({ reason: '일정 변경' });
  });
});

describe('두둥 주문 판정(legal-copy C-3·C-4) — orderMethod(#888)', () => {
  it.each([
    // [orderMethod, paymentChannel, 금액, 두둥?]
    ['APPROVAL', 'BANK_TRANSFER', 30000, true],
    ['APPROVAL', 'TOSS_TRANSFER', 15000, true],
    // v1 두둥 주문(paymentChannel null)
    ['APPROVAL', null, 15000, true],
    // 승인형 무료 — 환불할 돈이 없다
    ['APPROVAL', 'FREE', 0, false],
    // v1 PG 주문 — 금액이 있어도 두둥이 아니다(예전 판정은 여기서 안내를 더 붙였다)
    ['PAYMENT', null, 15000, false],
    // 선착순 무료
    ['PAYMENT', 'FREE', 0, false],
    // orderMethod를 모르면 예전 판정(paymentChannel·금액)
    [null, 'BANK_TRANSFER', 30000, true],
    [null, null, 15000, true],
    [null, null, 0, false],
    ['UNKNOWN', 'UNKNOWN', 15000, false],
  ] as const)('%s · %s · %d원 → %s', (orderMethod, paymentChannel, totalAmount, expected) => {
    expect(isDudoongOrder({ orderMethod, paymentChannel, totalAmount })).toBe(expected);
  });

  it('취소 안내 문구는 legal-copy C-4 그대로', () => {
    expect(CANCEL_CONFIRM.dudoongNotice).toBe(
      '두둥티켓은 호스트 계좌로 받은 금액이라 자동으로 환불되지 않아요. 구매자에게 지체 없이 직접 환불해 주세요',
    );
  });
});

it('환불 계좌가 없을 때의 안내 — v1 주문은 계좌를 받을 수 없다고 알린다(#802)', () => {
  const v1 = { paymentChannel: null, refundStatus: 'REQUESTED' };
  expect(refundNoAccountMessageOf({ ...v1, paymentChannel: 'BANK_TRANSFER' })).toBe(
    '예매자가 아직 환불 계좌를 입력하지 않았어요.',
  );
  expect(refundNoAccountMessageOf(v1)).toBe(
    '이전 버전에서 주문해 환불 계좌가 없어요. 예매자에게 직접 확인해 주세요.',
  );
  expect(refundNoAccountMessageOf({ ...v1, refundStatus: 'COMPLETED' })).toBe(
    '이전 버전에서 주문해 환불 계좌가 없어요.',
  );
});

describe('[환불 완료] 확인 문구(#106 §5)', () => {
  it('계좌가 있으면 되돌릴 수 없다는 안내, 없으면 계좌 없음 경고를 더한다', () => {
    const withAccount = refundConfirmCopy({ buyerName: '윤나리', hasAccount: true });
    expect(withAccount.title).toBe('윤나리님 주문을 환불 완료로 바꿀까요?');
    expect(withAccount.description).toContain('되돌릴 수 없어요');
    expect(withAccount.description).not.toContain('계좌가 없는');
    const noAccount = refundConfirmCopy({ buyerName: null, hasAccount: false });
    expect(noAccount.title).toBe('이 주문을 환불 완료로 바꿀까요?');
    expect(noAccount.description).toContain('환불 계좌가 없는 주문이에요');
  });
});
