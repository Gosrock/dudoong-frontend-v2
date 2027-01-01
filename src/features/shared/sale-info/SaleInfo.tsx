'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';

import type { RefundPolicy } from '@/api/shared/common-schema';
import { RefundPolicyText } from '@/features/shared/refund-policy/RefundPolicyText';
import { Flex } from '@/ui/primitives/Flex';
import { Txt } from '@/ui/primitives/Txt';
import { colors } from '@/ui/theme/colors';

import * as s from './SaleInfo.css';

/**
 * 공연 상세 "판매정보" — legal-copy **A-2**(약관 제19조②③ · 제27조 · 제29조). 바꾸거나 빼지 않는다.
 * 2026-12-20(사용자 요청)부터 접이식이 아니라 공연 상세의 **마지막 섹션 · 탭**("판매정보", 늘 펼쳐 보임)이고, 호스팅 상세 정보
 * 편집의 고정 마지막 탭(읽기 전용 미리보기)에도 같은 본문을 쓴다 — 그래서 `features/shared`. 섹션 머리 · 틀은 부르는 쪽이 그린다.
 * 다른 것은 `refundPolicy` 묶음 하나 — 호스팅은 GE-3이 기본 문구를 주지 않아 넘기지 않는다(#848 남은 것)
 * - v2에 없는 유료(PG) 티켓 항목(티켓 종류 "유료티켓" · 환불 ②)은 넣지 않는다(legal-copy 읽는 법 — v1 "유료" 문구는 v2에서 쓰지 않는다)
 * - ⑤는 v1 문구 대신 **B18 확정 문구**(백엔드 #897 — 개정 약관 제27조③ 2026-11-07 시행)
 * - 굵은 문단 끝 "무료티켓과 두둥티켓은 …" · ③ 환불 계좌 문장 · 수령 안내 "티켓탭"(`/tickets`)은 **B60 확정 문구**
 *   (백엔드 #942, 운영 승인 2026-11-07)
 * - 굵게는 원문 `<strong>`, 소제목은 원문 `<h4>`(여기서는 h3). 번호(①…)는 이 문서가 붙인 것이라 화면은 글머리표 없는 목록
 */
const TICKET_KINDS = [
  {
    title: '승인 방식 무료티켓',
    body: '예매 후 호스트가 승인하면 티켓이 발급됩니다. 승인 요청과 승인 결과는 메일로 안내해 드립니다.',
  },
  { title: '선착순 방식 무료티켓', body: '결제 없이 예매하면 바로 티켓이 발급됩니다.' },
  {
    title: '두둥티켓',
    body: '예매할 때 안내되는 호스트 계좌로 입금하면, 호스트가 입금을 확인한 뒤 티켓을 발급합니다. 입금자명이 카카오 닉네임과 다르면 확인이 늦어질 수 있습니다. 티켓 대금은 호스트에게 직접 지급되며, 두둥은 대금을 받지 않습니다. 티켓이 발급되면 안내 메일을 보내 드립니다.',
  },
] as const;

const RECEIPT = [
  '두둥 서비스를 통해 티켓을 예매하면 주문 완료 또는 승인 시, 서비스 안에서 조회할 수 있는 QR코드 형태로 티켓이 발급됩니다.',
  <>
    티켓 QR코드는{' '}
    <Link href="/tickets" className={s.textLink}>
      티켓탭
    </Link>
    에서 조회할 수 있습니다.
  </>,
  '빠른 입장을 위해 공연 입장 전에 QR코드를 미리 준비해 주세요.',
];

const REFUND_LEAD =
  '공연은 시작과 함께 상품 가치가 소멸하므로, 공연 시작 이후에는 취소와 환불이 어렵습니다. 공연 시작 시간은 공연 상세에서 확인할 수 있습니다. 두둥은 취소 수수료를 받지 않습니다.';

/** 굵은 문단(약관 제19조③) — 첫 문장이 원문 `<strong>` */
const HOST_POLICY_STRONG =
  '두둥티켓은 호스트가 공연 상세에 별도의 취소·환불 기준(예: 공연 당일 환불 불가)을 안내한 경우, 구매자가 예매를 취소할 때의 환불은 그 기준이 아래 내용보다 우선합니다.';
const HOST_POLICY_REST =
  '예매 전에 공연 상세를 꼭 확인해 주세요. 다만 호스트가 주문을 거절·취소하거나 공연 시작까지 승인하지 않은 경우, 공연이 취소되거나 중요한 내용이 바뀐 경우에는 호스트 기준과 관계없이 전액 환불받을 수 있으며, 예매 후에 바뀐 기준이나 관계 법령에 어긋나는 기준은 적용되지 않습니다. 무료티켓과 두둥티켓은 아래 기준대로 취소·환불됩니다.';

/**
 * 판매정보 본문(소제목 h3부터). 섹션 머리(h2 "판매정보")는 부르는 쪽. 글자 · 간격은 GUI `2543:3922`(#676): 큰 제목 16 · 700,
 * 작은 제목 14 · 700, 본문 14 / 19.6 — 묶음 사이 24, 묶음 안 8, 작은 제목 ↔ 본문 4. 목록은 글머리표 · 들여쓰기 없이 문단처럼.
 * `refundPolicy`(지금 기준, #848)가 있으면 "티켓 환불 안내" 위에 한 묶음 — 그 글이 호스트 기준을 "아래 내용보다 우선"이라고 말해서 위에 둔다(🤖 시안에 자리 없음)
 */
export function SaleInfoContent({ refundPolicy }: { refundPolicy?: RefundPolicy }) {
  return (
    <div className={s.body} data-testid="sale-info">
      <div className={s.group}>
        <GroupTitle>두둥 서비스 티켓 종류 안내</GroupTitle>
        <ul className={s.list}>
          {TICKET_KINDS.map((k) => (
            <li key={k.title}>
              <Flex direction="column" gap={1}>
                <Txt typography="labelMdEmphasized" color={colors.textPrimary}>
                  {k.title}
                </Txt>
                <Txt typography="bodyMd" color={colors.textPrimary}>
                  {k.body}
                </Txt>
              </Flex>
            </li>
          ))}
        </ul>
      </div>

      <div className={s.group}>
        <GroupTitle>티켓 수령 안내</GroupTitle>
        {RECEIPT.map((line, i) => (
          <Paragraph key={i}>{line}</Paragraph>
        ))}
      </div>

      {refundPolicy && (
        <div className={s.group}>
          <GroupTitle>취소·환불 기준</GroupTitle>
          <RefundPolicyText policy={refundPolicy} tone="body" />
        </div>
      )}

      <div className={s.group}>
        <GroupTitle>티켓 환불 안내</GroupTitle>
        <Paragraph>{REFUND_LEAD}</Paragraph>
        <Paragraph>
          <strong>{HOST_POLICY_STRONG}</strong> {HOST_POLICY_REST}
        </Paragraph>
        <ul className={s.list}>
          {[
            '무료티켓 - 공연 시작 전까지 마이페이지 > 예매 상세에서 취소할 수 있습니다.',
            <>
              두둥티켓 - 공연 시작 전까지 마이페이지 &gt; 예매 상세에서 예매를 취소할 수 있습니다.
              대금이 호스트 계좌에 있으므로 <strong>취소해도 자동으로 환불되지 않습니다.</strong>{' '}
              취소할 때 입력한 환불 계좌로 호스트가 환불합니다. 환불이 늦어지면 호스트에게 연락해
              주세요. 호스트 연락처는 공연 상세의 &apos;호스트&apos;에서 확인할 수 있습니다.
            </>,
            '두둥티켓은 호스트가 주문을 거절·취소하거나 공연이 취소된 경우에도 호스트가 직접 환불하며, 호스트는 지체 없이 환불해야 합니다.',
            // ⑤ B18 확정 문구(백엔드 #897)
            '두둥티켓은 입금한 뒤 호스트가 승인하기 전에도 공연 시작 전까지 예매를 취소할 수 있습니다. 두둥은 입금 여부를 확인하지 않으므로, 이미 입금했다면 취소할 때 입력한 환불 계좌로 호스트가 환불합니다.',
            '호스트와 연락이 되지 않거나 환불이 늦어지면 두둥 카카오톡 채널로 알려주세요. 호스트에게 연락해 해결을 돕겠습니다.',
          ].map((item, i) => (
            <li key={i}>
              <Paragraph>{item}</Paragraph>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/**
 * 관객이 보는 판매정보 — 본문을 옅은 회색 상자(GUI `2555:3886`, #676 · #761)에 담는다. 공연 상세와 호스팅 [미리보기]가 쓴다.
 * 호스팅 편집 화면의 고정 탭은 자기 회색 상자(`2517:1044`)가 있어 `SaleInfoContent`만 쓴다. `children`은 본문 아래 묶음.
 */
export function SaleInfoCard({
  refundPolicy,
  children,
}: {
  refundPolicy?: RefundPolicy;
  children?: ReactNode;
}) {
  return (
    <div className={s.card}>
      <SaleInfoContent refundPolicy={refundPolicy} />
      {children}
    </div>
  );
}

function GroupTitle({ children }: { children: ReactNode }) {
  return (
    <Txt as="h3" typography="labelLgEmphasized" color={colors.textPrimary}>
      {children}
    </Txt>
  );
}

function Paragraph({ children }: { children: ReactNode }) {
  return (
    <Txt as="p" typography="bodyMd" color={colors.textPrimary}>
      {children}
    </Txt>
  );
}
