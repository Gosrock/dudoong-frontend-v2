'use client';

import type { ReactNode } from 'react';

import { InfoRow } from '@/ui/components/InfoRow/InfoRow';
import { toast } from '@/ui/components/Toast/Toast';
import { Divider } from '@/ui/primitives/Divider';
import { trackOncePerScreen } from '@/utils/analytics/gtag';

/**
 * 체크아웃과 주문상세가 같이 쓰는 결제정보 · 결제금액 행(코드 패턴 점검 A17, 2026-11-02).
 * 화면마다 머리 줄 위치·조건(체크아웃은 늘, 주문상세는 승인 대기만)과 금액 글자(체크아웃 GUI는 `18,000 원`)가 달라 그 부분은 화면이 정한다.
 */

/**
 * 결제정보 머리 줄 안내 — GUI `567:9159` · `567:9468` 글자 그대로(Design Sync #349 · #353, 2026-11-22 — 디자이너가 개발 문구로 맞춤).
 * 약관 근거 문구가 아니다(legal-copy A-12는 v1 참고 문구).
 */
export const DEPOSITOR_NOTICE = '아래 입금자명으로 입금해주세요';

type DepositAccount = {
  bankName: string | null;
  accountNumber: string | null;
  accountHolder: string | null;
};

const copyToast = (placement: 'checkout' | 'order') => ({
  onCopied: () => {
    trackOncePerScreen('copy_account', { placement });
    toast('계좌번호를 복사했어요', { id: `${placement}:copy` });
  },
  onCopyError: () =>
    toast('복사하지 못했어요. 계좌번호를 직접 입력해 주세요', { id: `${placement}:copy` }),
});

/**
 * 입금 계좌 세 줄 — 입금은행 · 결제계좌[복사] · 예금주. 값이 없으면 "—".
 * 은행 줄은 토스 송금·입금에 은행이 필요해 더했다(plan P7 ②). 체크아웃은 GUI 입금 확인 `567:9468`(Design Sync #353 "입금은행 추가")대로
 * 결제계좌 → 입금은행 → 예금주(`bankAfterAccount`), 주문상세는 그대로 은행 먼저.
 */
export function DepositAccountRows({
  account,
  placement,
  bankAfterAccount = false,
}: {
  account: DepositAccount | null;
  /** 주문 전(결제 화면 · 입금 확인 창)인지 뒤(완료 · 주문상세)인지 — 복사 토스트 id와 통계 */
  placement: 'checkout' | 'order';
  /** 은행 줄을 계좌 줄 뒤에(GUI `567:9468`) */
  bankAfterAccount?: boolean;
}) {
  const bank = <InfoRow label="입금은행" value={account?.bankName ?? '—'} />;
  return (
    <>
      {!bankAfterAccount && bank}
      {account?.accountNumber ? (
        <InfoRow
          label="결제계좌"
          account={{ number: account.accountNumber, ...copyToast(placement) }}
        />
      ) : (
        <InfoRow label="결제계좌" value="—" />
      )}
      {bankAfterAccount && bank}
      <InfoRow label="예금주" value={account?.accountHolder ?? '—'} />
    </>
  );
}

/** 결제금액 블록 — 머리 줄 · 티켓금액 · 옵션금액 · 선 · 총 결제금액 */
export function AmountRows({
  ticketAmount,
  optionAmount,
  total,
  format,
  totalTestId,
  divider = true,
}: {
  ticketAmount: number;
  optionAmount: number;
  total: number;
  /** 금액 글자 — 체크아웃은 GUI대로 띄어 쓰고(`1,000 원`), 주문상세는 공용 `formatPrice`/`formatWon` */
  format: {
    ticket: (n: number) => ReactNode;
    option: (n: number) => ReactNode;
    total: (n: number) => ReactNode;
  };
  totalTestId: string;
  /** 총액 위 선(기본 있음) */
  divider?: boolean;
}) {
  return (
    <section aria-label="결제금액">
      <InfoRow hierarchy="first" label="결제금액" />
      <InfoRow label="티켓금액" value={format.ticket(ticketAmount)} />
      <InfoRow label="옵션금액" value={format.option(optionAmount)} />
      {divider && <Divider inset={5} />}
      {/* 총액 값 Label/lg-emphasized 보라(GUI `567:7913` — R1c) */}
      <InfoRow
        total
        label="총 결제금액"
        value={<span data-testid={totalTestId}>{format.total(total)}</span>}
      />
    </section>
  );
}
