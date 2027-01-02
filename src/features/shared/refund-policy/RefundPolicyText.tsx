'use client';

import type { RefundPolicy } from '@/api/shared/common-schema';
import { Txt } from '@/ui/primitives/Txt';

import * as s from './RefundPolicyText.css';

/**
 * 취소·환불 기준 본문(이슈 #848) — 호스트 기준이 있으면 위에, 두둥 기본 문구는 항상. 둘 다 서버가 준 일반 글자라 그대로 그린다(HTML 아님).
 * 공연 상세 · 결제 화면은 지금 기준, 주문상세 · 취소 창 · 호스트 주문상세는 주문할 때의 기준을 넘긴다. 제목 · 틀은 부르는 쪽이 그린다.
 * 기본 문구는 한 줄이 항목 하나다. `note`는 번호 목록(결제 · 주문상세 GUI), `body`는 문단(판매정보 GUI).
 * 🤖 시안에는 호스트 기준을 보여 줄 자리가 없다 — 묶음 이름 "호스트 환불 기준"은 결제 화면 링크(`1989:32207`)의 말이고 "두둥 기본 기준"은 잠정안
 */
export function RefundPolicyText({
  policy,
  tone = 'note',
}: {
  policy: RefundPolicy;
  tone?: 'note' | 'body';
}) {
  const lines = policy.defaultPolicy.split('\n').filter((line) => line.trim());
  const defaults = (
    <ol className={tone === 'note' ? s.numbered : s.plain}>
      {lines.map((line, i) => (
        <li key={i}>{line}</li>
      ))}
    </ol>
  );
  return (
    <div className={`${s.root} ${s.tone[tone]}`} data-testid="refund-policy">
      {policy.hostPolicy ? (
        <>
          <div className={s.block}>
            <Title tone={tone}>호스트 환불 기준</Title>
            <p className={s.hostText} data-testid="host-refund-policy">
              {policy.hostPolicy}
            </p>
          </div>
          <div className={s.block}>
            <Title tone={tone}>두둥 기본 기준</Title>
            {defaults}
          </div>
        </>
      ) : (
        defaults
      )}
    </div>
  );
}

/** 규정 글(`note`)에서는 위 제목(14/500)보다 세지 않게 본문 크기 + 진한 색, 판매정보(`body`)는 그 화면 작은 제목과 같은 14/700 */
function Title({ tone, children }: { tone: 'note' | 'body'; children: string }) {
  return (
    <Txt as="p" typography={tone === 'note' ? 'bodySm' : 'labelMdEmphasized'} className={s.title}>
      {children}
    </Txt>
  );
}
