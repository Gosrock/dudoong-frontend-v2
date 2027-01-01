'use client';

import {
  DEFAULT_REFUND_POLICY,
  INTERMEDIARY_NOTICE,
} from '@/features/shared/refund-policy/default-refund-policy';
import { RefundPolicyText } from '@/features/shared/refund-policy/RefundPolicyText';
import { InfoRow } from '@/ui/components/InfoRow/InfoRow';
import { Divider } from '@/ui/primitives/Divider';
import { Txt } from '@/ui/primitives/Txt';

import type { OrderDetailState } from '../model/useOrderDetail';
import * as p from './OrderDetail.css';

/**
 * 예매취소 안내(legal-copy A-8) — 본문은 결제 화면과 같은 네 줄 + 중개자 문장(GUI PC `2390:33249`, 사용자 결정 2027-01-02)이고 주문할 때의 호스트 기준이
 * 있으면 그 위에 보인다(#848). 저장된 기준이 없는 주문은 두둥 기본 문구만 — 지금 기준을 대신 보이지 않는다.
 * 승인 전 안내(⑤-b, 백엔드 #897)는 네 줄에 없는 내용이라 남긴다.
 * PC는 회색 패널 안(#722 · #727): 제목 20(선 없음) → 16 → 줄 31.5씩 → 16 → 글
 */
export function OrderCancelNotice({
  detail,
  desktop = false,
}: {
  detail: OrderDetailState;
  desktop?: boolean;
}) {
  const notice = detail.cancelNotice;
  if (!notice) return null;
  const { refundPolicy, event } = detail.order;
  const rowClass = desktop ? p.cancelPanelRow : undefined;
  return (
    <>
      {!desktop && <Divider variant="section" />}
      <section aria-label="예매취소 안내">
        {desktop ? (
          <Txt as="h2" typography="headingMdEmphasized" className={p.cancelPanelTitle}>
            예매취소 안내
          </Txt>
        ) : (
          <InfoRow hierarchy="first" label="예매취소 안내" />
        )}
        {/* legal-copy A-7 공통 행 "취소 기한 / 공연 시작 전 까지" + 그 날짜(이슈 #105 — '취소기한'이 언제인지) */}
        <InfoRow label="취소 기한" value="공연 시작 전 까지" className={rowClass} />
        {event?.startAt && <InfoRow label="공연 시작" value={event.startAt} className={rowClass} />}
        <div className={p.cancelNoticeBody}>
          {notice.pendingApproval && (
            <Txt as="p" typography="bodySm" className={p.policyNote}>
              아직 호스트가 승인하기 전이에요. 지금 취소할 수 있으며, 이미 입금했다면 취소할 때
              입력한 환불 계좌로 호스트가 환불합니다.
            </Txt>
          )}
          {refundPolicy?.hostPolicy && (
            <Txt as="p" typography="bodySm" className={p.policyNote}>
              주문할 때의 기준이에요.
            </Txt>
          )}
          <RefundPolicyText
            policy={refundPolicy ?? { hostPolicy: null, defaultPolicy: DEFAULT_REFUND_POLICY }}
          />
          <Txt as="p" typography="bodySm" className={p.intermediaryNotice}>
            {INTERMEDIARY_NOTICE}
          </Txt>
        </div>
      </section>
    </>
  );
}
