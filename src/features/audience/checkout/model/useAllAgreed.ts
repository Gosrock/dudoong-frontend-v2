'use client';

import { useWatch } from 'react-hook-form';

import type { CheckoutState } from './useCheckout';

/** 전체 동의 — 화면 편의 칸(서버에 보내지 않는다). 켜면 아래 두 동의를 같이 켠다. PC 판매정보 패널도 같은 글자(#463) */
export const ALL_AGREE_LABEL = '전체 동의';

/**
 * 전체 동의 상태 — 보이는 동의(호스트 제공 · 환불 규정)가 모두 켜졌는지와, 한꺼번에 켜고 끄기. 모바일 · PC가 같이 쓴다.
 * 동의 값 자체는 각 칸(폼 필드)이 정본이다 — 이 칸은 서버에 보내지 않는다
 */
export function useAllAgreed(c: CheckoutState): [boolean, (next: boolean) => void] {
  const hostShown = c.agreementFields.hostProvision;
  const [hostAgreed, refundAgreed] = useWatch({
    control: c.form.control,
    name: ['hostProvisionAgreed', 'agreeRefundPolicy'],
  });
  const allAgreed = Boolean((!hostShown || hostAgreed) && refundAgreed);
  const setAll = (next: boolean) => {
    const names = hostShown
      ? (['hostProvisionAgreed', 'agreeRefundPolicy'] as const)
      : (['agreeRefundPolicy'] as const);
    for (const name of names) {
      // 오류가 떠 있던 칸만 다시 검사한다(체크하면 오류가 사라지게)
      c.form.setValue(name, next, {
        shouldDirty: true,
        shouldValidate: Boolean(c.form.getFieldState(name).error),
      });
    }
  };
  return [allAgreed, setAll];
}
