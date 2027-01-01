import { describe, expect, it } from 'vitest';

import { MOCK_DEFAULT_REFUND_POLICY } from '@/api/__mocks__/fixtures/refund-policy';

import {
  checkoutRefundPolicy,
  DUDOONG_NOTICE_ITEMS,
  REFUND_POLICY_ITEMS,
  refundDeadlineText,
} from './refund-policy';

/** 백엔드 #274 §2 제안 원문(legal-copy A-7 "BE-274 확정 문구") */
const BE_274 = [
  '취소 기한: 공연 시작 전까지 티켓 예매 상세 > 예매 취소에서 직접 취소할 수 있습니다. 입장 확인된 티켓, 선물 중이거나 선물한 티켓이 있으면 취소할 수 없습니다.',
  '두둥티켓(계좌이체): 대금은 호스트 계좌로 직접 입금되며 두둥에서 자동으로 환불되지 않습니다. 취소할 때 환불받을 계좌를 입력하면 호스트가 확인 후 지체 없이 송금합니다.',
  '호스트가 예매 전에 공연 상세에 게시한 취소·환불 기준이 있으면 그 기준이 우선합니다. 단, 승인 거절·공연 취소 등 호스트 사유로 인한 취소는 전액 환불됩니다.',
  '무료 티켓은 취소하면 바로 반영됩니다. 환불 문의는 호스트 연락처 또는 두둥 카카오톡 채널로 해 주세요.',
];

describe('체크아웃 환불 규정(legal-copy A-7 — BE-274 확정 문구, 이슈 #105 · #274)', () => {
  it('취소 기한은 공연 시작 일시 "이전까지"(B76-1). 시작 시각을 모르면 공통 행 원문', () => {
    expect(refundDeadlineText('2026.12.05 18:00')).toBe('2026.12.05 (토) 18:00 이전까지');
    expect(refundDeadlineText(null)).toBe('공연 시작 전 까지');
  });

  it.each(['DUDOONG', 'FREE'] as const)(
    '%s — 서버 값이 없으면(2.5.43 이하) 제안 원문 네 줄 그대로',
    (payType) => {
      expect(checkoutRefundPolicy(undefined, payType)).toEqual({
        hostPolicy: null,
        defaultPolicy: BE_274.join('\n'),
      });
    },
  );

  it('서버 값이 있으면 서버 값(호스트 기준 + 기본 문구)을 그대로 쓴다 — 기본 문구는 상수와 글자까지 같다', () => {
    const policy = { hostPolicy: '당일 환불 불가', defaultPolicy: '서버 문구' };
    expect(checkoutRefundPolicy(policy, 'DUDOONG')).toBe(policy);
    expect(MOCK_DEFAULT_REFUND_POLICY).toBe(REFUND_POLICY_ITEMS.join('\n'));
  });

  it('두둥티켓 고지 세 가지는 #584 3번 원문 그대로(사용자 승인 2026-12-27)', () => {
    expect(DUDOONG_NOTICE_ITEMS).toEqual([
      '티켓 대금은 호스트에게 직접 지급되고, 두둥은 대금을 보관하거나 수수료를 받지 않아요.',
      '주문을 취소해도 자동으로 환불되지 않아요.',
      '환불은 호스트가 직접 해요.',
    ]);
  });

  it('카드 결제 · 즉시 취소 문구(v2에 없음)와 옛 "승인 전 앱 취소 불가"는 없다', () => {
    const text = checkoutRefundPolicy(undefined, 'DUDOONG')!.defaultPolicy;
    expect(text).not.toContain('카드사');
    expect(text).not.toContain('즉시 취소');
    expect(text).not.toContain('승인 전에는 앱에서 취소할 수 없습니다');
  });

  it('그 밖(PG 유료 · 모름)은 그리지 않는다', () => {
    expect(checkoutRefundPolicy(undefined, 'PRICE')).toBeNull();
    expect(checkoutRefundPolicy(undefined, null)).toBeNull();
  });
});
