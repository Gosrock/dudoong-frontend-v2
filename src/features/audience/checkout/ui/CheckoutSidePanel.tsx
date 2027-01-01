'use client';

import * as Collapsible from '@radix-ui/react-collapsible';
import type { ReactNode } from 'react';

import { RefundPolicyText } from '@/features/shared/refund-policy/RefundPolicyText';
import { Button } from '@/ui/components/Button/Button';
import { Checkbox } from '@/ui/components/Checkbox/Checkbox';
import { Icon } from '@/ui/icons/Icon';
import { Txt } from '@/ui/primitives/Txt';
import { colors } from '@/ui/theme/colors';

import { ALL_AGREE_LABEL, useAllAgreed } from '../model/useAllAgreed';
import type { CheckoutState } from '../model/useCheckout';
import { HostProvisionCheck } from './CheckoutAgreements';
import { AmountInfo, FreeAmountInfo } from './CheckoutPayment';
import * as s from './CheckoutSidePanel.css';
import { DudoongNotice, RefundPolicyNotice } from './RefundPolicy';

/**
 * PC 오른쪽 열(GUI `[WEB] 공연결제` `1999:3012` — Design Sync #363): "최종 결제정보" 패널(금액 + CTA) · "판매정보" 패널.
 * 모바일은 같은 내용이 본문(결제금액 · 판매정보)과 하단 고정 바(동의 + CTA)에 있다.
 */

/**
 * 최종 결제정보 패널(GUI `1999:3013` — 테두리 · 모서리 16 · 안쪽 24 · 사이 24): 제목 + 결제금액 줄들 + [결제하기].
 * FIGMA-CUSTOM: 직접 그린 패널(gui 1999:3013) → Figma대로 커스텀 CheckoutSidePanel.css.ts.
 * 무료는 같은 패널에 티켓금액 0 원 · 총 결제금액 "무료"(GUI `2301:45615`, Design Sync #464 — 전에는 🤖 CTA만). CTA 글자는 [신청하기]
 * (GUI `2301:45615` — Design Sync #561 2026-12-20, 2026-12-13 🤖 판단 · Figma 코멘트의 답. 코드는 원래 `ctaLabel` 그대로)
 */
export function CheckoutAmountPanel({ c, isTransfer }: { c: CheckoutState; isTransfer: boolean }) {
  return (
    <section className={s.amountPanel} aria-labelledby="checkout-final">
      <div>
        <Txt as="h2" typography="headingMdEmphasized" className={s.panelTitle}>
          <span id="checkout-final">최종 결제정보</span>
        </Txt>
        {isTransfer ? <AmountInfo c={c} divider={false} /> : <FreeAmountInfo />}
      </div>
      <Button
        type="submit"
        size="lg"
        fullWidth
        disabled={c.submission.pending}
        loading={c.submission.checkingSession}
      >
        {c.ctaLabel}
      </Button>
    </section>
  );
}

/**
 * 판매정보 패널(GUI `1999:3030` — 회색 판 `surface/container` · 모서리 16 · 안쪽 24 · 사이 16, 머리 ⌃로 접힘 — 처음 펼침):
 * 전체 동의(GUI `1999:2832` 패널 첫 줄 — Design Sync #463, 체크만 · `*` 없음) → 선 → 호스트 제공 동의 + 항목 → 선 → 환불/취소 규정 동의 →
 * "환불/취소 규정" + 호스트 기준 · 규정(서버 `refundPolicy` — A-7과 같은 글) → 두둥티켓 고지 세 가지(두둥만) → A-5 · 링크(전체 동의는 화면 편의 칸 — 서버에 보내지 않는다).
 * FIGMA-CUSTOM: 직접 그린 패널(gui 1999:3030) → Figma대로 커스텀 CheckoutSidePanel.css.ts
 */
export function CheckoutSaleInfoPanel({
  c,
  eventId,
  eventName,
  agreeField,
  open,
  onOpenChange,
}: {
  c: CheckoutState;
  eventId: number;
  eventName: string;
  /** 환불/취소 규정 동의 칸(폼이 그린다 — 모바일은 하단 바) */
  agreeField: ReactNode;
  /** 펼침(제어형) — 동의하지 않고 내면 폼이 다시 펼친다 */
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [allAgreed, setAll] = useAllAgreed(c);
  return (
    <Collapsible.Root open={open} onOpenChange={onOpenChange} className={s.salePanel} asChild>
      <section aria-labelledby="checkout-sale-info">
        <Collapsible.Trigger className={s.saleHead}>
          <Txt typography="headingMdEmphasized">
            <span id="checkout-sale-info">판매정보</span>
          </Txt>
          <span className={s.chevron} aria-hidden>
            <Icon name="chevron-down" />
          </span>
        </Collapsible.Trigger>
        {/* 접어도 동의 칸은 그려 둔다(값 · ref 유지). 동의하지 않고 내면 폼이 패널을 펼친 뒤 포커스한다(`focusFirstError`) */}
        <Collapsible.Content forceMount className={s.saleBody}>
          <Checkbox
            checked={allAgreed}
            onCheckedChange={setAll}
            disabled={c.locked}
            label={
              <Txt typography="bodySm" color={colors.textSecondaryLabel}>
                {ALL_AGREE_LABEL}
              </Txt>
            }
          />
          <hr className={s.rule} />
          {c.agreementFields.hostProvision && (
            <>
              <HostProvisionCheck c={c} eventName={eventName} />
              <hr className={s.rule} />
            </>
          )}
          {agreeField}
          {c.refundPolicy && (
            <div className={s.policy}>
              <Txt as="h3" typography="labelMd" className={s.policyTitle}>
                환불/취소 규정
              </Txt>
              <RefundPolicyText policy={c.refundPolicy} />
            </div>
          )}
        </Collapsible.Content>
        {/* 두둥티켓 고지 · 중개자 문장(A-5)은 접어도 보이게 접히는 영역 밖(GUI 순서는 같다) */}
        <DudoongNotice payType={c.ticket.payType} />
        {c.refundPolicy && (
          <div className={s.notice}>
            <RefundPolicyNotice eventId={eventId} />
          </div>
        )}
      </section>
    </Collapsible.Root>
  );
}
