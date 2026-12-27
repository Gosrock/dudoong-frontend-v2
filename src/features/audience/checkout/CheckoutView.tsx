'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { type ReactNode, useEffect, useState } from 'react';

import { isSessionLost } from '@/api/errors';
import { eventDetailQuery } from '@/api/event/queries';
import { AudienceSubHeader } from '@/features/audience/shell/AudienceSubHeader';
import { eventHref } from '@/features/shared/routes';
import { AsyncBoundary } from '@/ui/components/AsyncBoundary/AsyncBoundary';
import { button } from '@/ui/components/Button/Button.css';
import { ScreenLoader } from '@/ui/components/Loader/Loader';
import { toast } from '@/ui/components/Toast/Toast';
import { Divider } from '@/ui/primitives/Divider';
import { Flex } from '@/ui/primitives/Flex';
import { Txt } from '@/ui/primitives/Txt';
import { colors } from '@/ui/theme/colors';

import * as s from './CheckoutView.css';
import type { CheckoutParams } from './model/checkout-params';
import { type CheckoutHold, useCheckoutData } from './model/useCheckout';
import { CheckoutEventSummary } from './ui/CheckoutEventSummary';
import { CheckoutForm } from './ui/CheckoutForm';

/** 화면 소제목(GUI `567:9159` 등 Top app bar — Design Sync #349) */
const PAGE_TITLE = '주문/결제';
const UNAVAILABLE_MESSAGE = '지금은 이 티켓을 구매할 수 없어요.';

/**
 * 체크아웃(`/events/[eventId]/checkout?ticketItemId=&quantity=`) — GUI 근거(plan P7 V, gui-screens §0):
 * 모든 옵션 동일 `564:4156` · 유료옵션 `567:9316` · 무옵션 `567:9159` · 긴제목 `567:10452` · 개별 옵션 `567:8532` ·
 * 입금 확인 `567:9468`(2026-11-22 Design Sync #353 — 설명 · [입금완료] · 입금은행). 2026-11-22 #349~#352: 소제목 "주문/결제" + 공연 요약 · 판매정보. 서버 기준으로 바꾼 것(plan P7 ①~④): 예매번호·티켓번호 줄 없음, 결제정보에 은행 줄, CTA "결제하기"·"신청하기",
 * 무료는 결제 블록(결제정보·결제금액·결제방식) 없이.
 */
export function CheckoutView({
  eventId,
  params,
}: {
  eventId: number;
  params: CheckoutParams | null;
}) {
  // 모달 · 완료 안내에 쓰는 이름 · 시작 시각. `CheckoutFrame`과 같은 조회다
  const event = useQuery(eventDetailQuery(eventId));
  const { bfcacheId } = useRouter();
  return (
    <CheckoutFrame eventId={eventId}>
      <AsyncBoundary holdOn={isSessionLost}>
        <CheckoutContent
          // 다시 들어오면 새 폼(뒤로 · 앞으로 가기는 이어서) — patterns §6 `bfcacheId`. 남은 폼은 옛 매수 · 제출 완료 상태라 결제가 막힌다
          key={bfcacheId}
          eventId={eventId}
          params={params}
          eventName={event.data?.name ?? ''}
          eventStartAt={event.data?.startAt ?? null}
        />
      </AsyncBoundary>
    </CheckoutFrame>
  );
}

/**
 * 라우트를 기다리는 동안의 화면(페이지 `<Suspense>`의 fallback). 상세에서 넘어올 때 본문이 비었다가 나타나지 않게
 * 소제목 · 공연 요약을 먼저 그린다. 주소의 공연 id만 읽는다.
 */
export function CheckoutPending() {
  const { eventId } = useParams<{ eventId: string }>();
  return (
    <CheckoutFrame eventId={Number(eventId)}>
      <ScreenLoader />
    </CheckoutFrame>
  );
}

function CheckoutFrame({ eventId, children }: { eventId: number; children: ReactNode }) {
  // 공개 GP-3 — 상세에서 왔으면 캐시가 있다. 실패해도 체크아웃은 그린다
  const event = useQuery({
    ...eventDetailQuery(eventId),
    enabled: Number.isSafeInteger(eventId) && eventId > 0,
  });
  return (
    <>
      {/* 페이지 소제목 "주문/결제"(GUI `1952:49926` Top app bar — Design Sync #349). 공연 이름은 아래 요약이 보인다 */}
      <AudienceSubHeader title={PAGE_TITLE} fallbackHref={eventHref(eventId)} />
      <main className={s.page}>
        <Txt as="h1" typography="headingMdEmphasized" className={s.title}>
          {PAGE_TITLE}
        </Txt>
        <div className={s.layout}>
          {/* 폼 조회를 기다리지 않는다 — 상세에서 왔으면 바로 보인다 */}
          {event.data && (
            <div className={s.summary}>
              <CheckoutEventSummary event={event.data} />
              <Divider variant="section" />
            </div>
          )}
          {children}
        </div>
      </main>
    </>
  );
}

function CheckoutContent({
  eventId,
  params,
  eventName,
  eventStartAt,
}: {
  eventId: number;
  params: CheckoutParams | null;
  eventName: string;
  eventStartAt: string | null;
}) {
  // 주문을 보냈고 결과를 모르는 동안에는 폼을 치우지 않는다(전수 리뷰 3-3)
  const [hold, setHold] = useState<CheckoutHold | null>(null);
  const state = useCheckoutData(eventId, params, hold);
  const router = useRouter();
  const backHref = state.status === 'unavailable' ? state.backHref : null;
  useEffect(() => {
    // 티켓 선택으로 돌려보낸다(patterns §16). 뒤로가기로 다시 오지 않게 replace. 아래 안내는 곧 사라져 토스트로도 남긴다(전수 리뷰 3-5)
    if (!backHref) return;
    toast(UNAVAILABLE_MESSAGE, { id: 'checkout:unavailable' });
    router.replace(backHref);
  }, [backHref, router]);

  if (state.status === 'pending') {
    return <ScreenLoader />;
  }
  if (state.status === 'unavailable') {
    return (
      <Flex direction="column" align="center" gap={3} paddingY={8} paddingX={5}>
        <Txt typography="bodyMd" color={colors.textSecondary} align="center">
          <span role="alert">{UNAVAILABLE_MESSAGE}</span>
        </Txt>
        <Link href={state.backHref} className={button({ variant: 'secondary', size: 'md' })}>
          티켓 다시 고르기
        </Link>
      </Flex>
    );
  }
  return (
    <CheckoutForm
      eventId={eventId}
      checkout={state.checkout}
      depositorName={state.depositorName}
      quantity={params?.quantity ?? 1}
      onHoldChange={setHold}
      eventName={eventName}
      eventStartAt={eventStartAt}
    />
  );
}
