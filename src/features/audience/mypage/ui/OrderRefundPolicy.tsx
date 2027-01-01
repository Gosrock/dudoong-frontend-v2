'use client';

import type { RefundPolicy } from '@/api/shared/common-schema';
import { RefundPolicyText } from '@/features/shared/refund-policy/RefundPolicyText';
import { InfoRow } from '@/ui/components/InfoRow/InfoRow';
import { Divider } from '@/ui/primitives/Divider';
import { Txt } from '@/ui/primitives/Txt';

import * as p from './OrderDetail.css';

/**
 * 주문할 때의 취소·환불 기준(O-3 `refundPolicy`, 이슈 #848). 저장된 것이 없는 주문(무료 · 이 기능 전)은 부르는 쪽이 그리지 않는다 — 지금 기준을
 * 대신 보이지 않는다. 예매취소 안내(A-8)와 달리 취소 · 거절된 주문에도 남긴다(환불 금액을 따질 때 보는 글).
 * 모양은 예매취소 안내와 같다(PC 글은 GUI `2390:33249`) 🤖
 */
export function OrderRefundPolicy({
  policy,
  desktop = false,
}: {
  policy: RefundPolicy;
  desktop?: boolean;
}) {
  return (
    <>
      {!desktop && <Divider variant="section" />}
      <section aria-label="취소·환불 기준">
        {desktop ? (
          <Txt as="h2" typography="headingMdEmphasized" className={p.policyPanelTitle}>
            취소·환불 기준
          </Txt>
        ) : (
          <InfoRow hierarchy="first" label="취소·환불 기준" />
        )}
        <div className={p.cancelNoticeBody}>
          <Txt as="p" typography="bodySm" className={p.policyNote}>
            주문할 때의 기준이에요.
          </Txt>
          <RefundPolicyText policy={policy} />
        </div>
      </section>
    </>
  );
}
