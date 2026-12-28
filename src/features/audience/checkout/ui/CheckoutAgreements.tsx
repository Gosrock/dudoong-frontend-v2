'use client';

import { useId } from 'react';
import { Controller } from 'react-hook-form';

import { Checkbox } from '@/ui/components/Checkbox/Checkbox';
import { Flex } from '@/ui/primitives/Flex';
import { Txt } from '@/ui/primitives/Txt';
import { colors } from '@/ui/theme/colors';

import type { CheckoutState } from '../model/useCheckout';
import { bodyList } from './checkout.css';
import * as s from './CheckoutAgreements.css';

// ─── 주문 동의(#840 — 백엔드 #905 1-1 출시 전 필수. 위치는 2026-11-22 GUI 판매정보 — Design Sync #349) ─────────

/**
 * ② 호스트에게 개인정보 제공 동의 — legal-copy B-1 원문(약관 제36조②·처리방침 3장). 빼거나 바꾸지 않는다(바꾸면 `AGREEMENT_VERSION`).
 * 꼬리 ", 입금자명·환불 계좌"는 두둥만(GUI `1952:49362` 글자에는 꼬리가 없다 — 약관 문구라 바꾸지 않음, Figma 코멘트 2026-11-22)
 */
export function hostProvisionItems(eventName: string, dudoong: boolean) {
  const host = eventName ? `${eventName}의 호스트` : '이 공연의 호스트';
  return [
    `제공받는 자: ${host}`,
    '목적: 예매·입장 확인, 공연 변경·취소 안내, 두둥티켓 입금 확인과 환불',
    `항목: 이름, 연락처, 이메일, 예매·결제 내역, 이 공연의 추가 질문 응답${dudoong ? ', 입금자명·환불 계좌' : ''}`,
    '보유기간: 공연 종료 후 6개월 (두둥티켓 입금·환불 내역은 3년)',
    '동의하지 않으면 예매할 수 없습니다.',
  ];
}

/** 동의 문구 — "(필수)"는 Backend #939 승인 문구. 필수 · 선택은 글자로 구분한다(운영 답 B76-2, Backend #969 — GUI 글자에는 없음) */
export const HOST_PROVISION_LABEL = '(필수) 호스트에게 개인정보 제공 동의';

/**
 * 환불/취소 규정 동의(`agreeRefundPolicy`) 글자 — 운영 승인 확정 문구(Backend #939 §1 · legal-copy A-5). 모바일은 #415로 판매정보 셋째 줄,
 * PC는 판매정보 패널. GUI `2251:12614` 글자 "DUDOONG 구매 및 환불/취소 규정 동의"와는 의도된 차이 — 확정 문구라 운영 승인 없이 바꾸지 않는다(B76-2에서는 이 문구를 묻지 않았다)
 * (바꾸면 `AGREEMENT_VERSION`을 올린다)
 */
export const REFUND_AGREE_LABEL = '주문내용과 환불/취소 규정을 확인하였으며 이에 동의합니다.';

/**
 * PC 판매정보 카드 안 ② 호스트 제공 동의(GUI `1989:32209` 동의 행 + `1989:32213` 항목 — Design Sync #363): 체크 왼쪽 + `Body/sm` 글자,
 * 아래 항목 목록. 문구는 모바일과 같다(`HOST_PROVISION_LABEL` — GUI 글자는 "(필수)"가 없지만 동의 문구라 그대로, Figma 코멘트 2026-11-22)
 */
export function HostProvisionCheck({ c, eventName }: { c: CheckoutState; eventName: string }) {
  const errorId = useId();
  return (
    <Flex direction="column" gap={3}>
      <Controller
        control={c.form.control}
        name="hostProvisionAgreed"
        render={({ field, fieldState }) => (
          <Flex direction="column" gap={1}>
            <Checkbox
              ref={field.ref}
              checked={field.value}
              onCheckedChange={field.onChange}
              onBlur={field.onBlur}
              disabled={c.locked}
              aria-invalid={fieldState.error ? true : undefined}
              aria-describedby={fieldState.error ? errorId : undefined}
              label={
                <Txt typography="bodySm" color={colors.textSecondaryLabel}>
                  {HOST_PROVISION_LABEL}
                  <span aria-hidden className={s.requiredMark}>
                    *
                  </span>
                </Txt>
              }
            />
            {fieldState.error && (
              <Txt typography="labelSm" color={colors.textDangerLabel}>
                <span role="alert" id={errorId}>
                  {fieldState.error.message}
                </span>
              </Txt>
            )}
          </Flex>
        )}
      />
      <ol className={bodyList}>
        {hostProvisionItems(eventName, c.ticket.payType === 'DUDOONG').map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ol>
    </Flex>
  );
}
