'use client';

import { Txt } from '@/ui/primitives/Txt';

import type { CheckInTicketSummary } from '../model/checkin-result';
import * as s from './CheckInTicketInfo.css';

/** 체크인 결과의 티켓 정보 판 — 호스트 스캔 카드와 관객 셀프 체크인이 같이 쓴다(GUI에서 같은 모양) */
export function CheckInTicketInfo({
  ticket,
  'data-testid': testId,
}: {
  ticket: CheckInTicketSummary;
  'data-testid'?: string;
}) {
  // FIGMA-CUSTOM: 티켓 정보 판(gui 2488:7100 "티켓 정보") 커스텀 → 커스텀 CheckInTicketInfo.css.ts. DS 후보(design-system §3)
  return (
    <dl className={s.list} data-testid={testId}>
      <Row label="이름" value={ticket.ownerName ?? '이름 없음'} />
      {ticket.ticketName && <Row label="티켓" value={ticket.ticketName} />}
      {ticket.issuedTicketNo && <Row label="티켓 번호" value={ticket.issuedTicketNo} />}
    </dl>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <>
      <dt>
        <Txt typography="bodyMd">{label}</Txt>
      </dt>
      <dd>
        <Txt typography="bodyMd">{value}</Txt>
      </dd>
    </>
  );
}
