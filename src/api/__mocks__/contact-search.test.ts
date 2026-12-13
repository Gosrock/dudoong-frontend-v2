import { afterEach, describe, expect, it } from 'vitest';

import {
  buyerAccessOf,
  GUEST_EVENT_ID,
  GUEST_ORDER,
  phoneContactMatch,
  phoneExactMatch,
  resetGuestStore,
  setBuyerInfoExpiredScenario,
  storedGuestOrder,
  toOrderDetail,
} from './guest-store';

/** mock 연락처 완전 일치 = 백엔드 `ContactSearch.phoneExact`(#822, fe423ed4) — 일반 멤버 검색 */
describe('mock 연락처 완전 일치 = ContactSearch.phoneExact', () => {
  it.each([
    ['010-1234-5678', '01012345678', true],
    ['010-1234-5678', '010-1234-5678', true],
    ['010-1234-5678', '+82 10-1234-5678', true],
    ['010-1234-5678', '821012345678', true],
    ['+82 10-1234-5678', '010-1234-5678', true],
    ['+82 10-1234-5678', '01012345678', true],
    ['010-1234-5678', '1234-5678', false],
    ['010-1234-5678', '0101234567', false],
    ['010-1234-5678', '없음', false],
    ['', '', false],
  ])('저장 %j · 입력 %j → %s', (stored, keyword, expected) => {
    expect(phoneExactMatch(stored, keyword)).toBe(expected);
  });
});

/** mock 매니저 이상 연락처 검색 = 백엔드 `ContactSearch.phone`(#1047 — 프론트 #485): 숫자 4개면 뒤 4자리, 그 밖은 전체 번호 */
describe('mock 연락처 검색 = ContactSearch.phone(뒤 4자리 또는 전체 번호)', () => {
  it.each([
    ['010-1234-5678', '5678', true],
    ['010-1234-5678', '56-78', true],
    ['010-1234-5678', '1234', false],
    ['010-1234-5678', '12345678', false],
    ['010-1234-5678', '010', false],
    ['010-1234-5678', '01012345678', true],
    ['010-1234-5678', '+82 10-1234-5678', true],
  ])('저장 %j · 입력 %j → %s', (stored, keyword, expected) => {
    expect(phoneContactMatch(stored, keyword)).toBe(expected);
  });
});

/** 가림 기간이 지난 공연(#447 — `HostPrivacyPolicy.buyerInfoAccess` · `BuyerInfoAccess.forOrder`) */
describe('mock 구매자 정보 가림', () => {
  afterEach(() => resetGuestStore());

  it('매니저 이상: 이름 · 연락처 · 이메일 · 입금자명 · 계좌(`********`) · 응답을 가리고, 환불 요청 중 유료 주문은 원본(응답은 가림)', () => {
    setBuyerInfoExpiredScenario([GUEST_EVENT_ID]);
    const a = buyerAccessOf(GUEST_EVENT_ID, true);
    const refused = toOrderDetail(storedGuestOrder(GUEST_ORDER.refusedEtc)!, a);
    expect(refused.order).toMatchObject({ buyerName: '이*연', buyerPhone: '010-****-7890' });
    expect(refused.buyerEmail).toBe('se***@example.com');
    expect(refused.refundAccount).toMatchObject({
      bankName: '우리은행',
      accountNumber: '********',
      accountHolder: '이*연',
    });
    expect(refused.lines[0]!.optionAnswers.map((x) => x.answer)).toEqual([
      '기간 만료로 가려짐',
      '기간 만료로 가려짐',
    ]);
    const requested = toOrderDetail(storedGuestOrder(GUEST_ORDER.hostCanceled)!, a);
    expect(requested.order.buyerName).toBe('오세훈');
    expect(requested.refundAccount?.accountNumber).toBe('123456-78-901234');
    expect(requested.issuedTickets[0]!.optionAnswers[0]!.answer).toBe('기간 만료로 가려짐');
  });

  it('가림 전에는 그대로', () => {
    const a = buyerAccessOf(GUEST_EVENT_ID, true);
    expect(toOrderDetail(storedGuestOrder(GUEST_ORDER.refusedEtc)!, a).order.buyerName).toBe(
      '이서연',
    );
  });
});
