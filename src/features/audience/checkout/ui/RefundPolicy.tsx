'use client';

import { formatKstDotDateTimeWeekday } from '@/api/shared/date';
import type { TicketPayType } from '@/api/ticket-item/schema';
import { eventHref } from '@/features/shared/routes';
import { Flex } from '@/ui/primitives/Flex';

import { DUDOONG_NOTICE_ITEMS, REFUND_DEADLINE } from '../model/refund-policy';
import { bodyList, bodyText, textLink } from './checkout.css';
import * as s from './RefundPolicy.css';

// ─── 취소·환불 규정(이슈 #105) ─────────────────────────────

/**
 * 예매 확인 화면 중개자 문장 — legal-copy A-5 첫 줄 원문(약관 제24조① · 제3조③ "결제(예매) 확인 화면"). 바꾸거나 빼지 않는다.
 * 자리: GUI `1952:50161`(Design Sync #349)대로 규정 목록 아래 한 줄 띄고 — 2026-11-07부터 하단 바(디자인 없음 Q151)에 있던 것을 옮겼다.
 * A-5 둘째 줄 "위 내용을 확인하였으며 {결제|예매}에 동의합니다"는 환불/취소 규정 동의 줄(모바일 판매정보 · PC 패널)이 같은 역할이라 넣지 않는다(🤖 2026-11-07)
 */
export const CHECKOUT_INTERMEDIARY_NOTICE =
  '두둥은 통신판매중개자로서 공연의 당사자가 아니며, 공연에 관한 의무와 책임은 호스트에게 있습니다.';

/**
 * 규정 상자 안 — 취소 기한 줄(A-7 공통 행) · 공연 시작 · A-7 목록. 모바일 회색 상자와 PC 판매정보 카드가 같이 쓴다.
 * PC(GUI `1999:3043`)는 위에 "환불/취소 규정" 제목이 있고 취소 기한 줄이 없지만, 공통 행은 약관 문구라 남긴다(Figma 코멘트 2026-11-22)
 */
export function RefundPolicyBody({
  startAt,
  items,
}: {
  startAt: string | null;
  items: readonly string[];
}) {
  return (
    <>
      <Flex direction="column" gap={2}>
        <div className={s.deadlineRow}>
          <span>{REFUND_DEADLINE.label}</span>
          <span>{REFUND_DEADLINE.value}</span>
        </div>
        {startAt && (
          <div className={s.deadlineRow}>
            <span>공연 시작</span>
            <span>{formatKstDotDateTimeWeekday(startAt)}</span>
          </div>
        )}
      </Flex>
      <ol className={bodyList}>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ol>
    </>
  );
}

/**
 * 두둥티켓 고지 세 가지(판매정보 동의 문구 · 2026-12) — 두둥티켓만. 모바일은 처음에 모두 접혀 있어 접히는 영역 안에 두면 동의하기 전에 안 보일 수 있다.
 * 그래서 중개자 문장 위, 늘 보이는 자리에 둔다(🤖 관제탑 판단 2026-12-27 — 디자인 없음, 모양은 같은 상자의 규정 목록과 같게)
 */
export function DudoongNotice({ payType }: { payType: TicketPayType | null }) {
  if (payType !== 'DUDOONG') return null;
  return (
    <ol className={bodyList}>
      {DUDOONG_NOTICE_ITEMS.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ol>
  );
}

/**
 * 중개자 문장(A-5) + [호스트 환불 기준] [이용약관]. 약관상 결제 화면에 늘 보여야 해 규정 목록과 달리 접히는 영역 밖에 둔다(GUI 순서는 같다)
 */
export function RefundPolicyNotice({ eventId }: { eventId: number }) {
  return (
    <>
      <p className={bodyText}>{CHECKOUT_INTERMEDIARY_NOTICE}</p>
      <Flex gap={3} wrap className={bodyText}>
        <a href={eventHref(eventId)} target="_blank" rel="noopener noreferrer" className={textLink}>
          호스트 환불 기준
        </a>
        <a href="/meta/term" target="_blank" rel="noopener noreferrer" className={textLink}>
          이용약관
        </a>
      </Flex>
    </>
  );
}
