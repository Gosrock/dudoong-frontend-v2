'use client';

import Link from 'next/link';
import { type ReactNode, useState } from 'react';

import { formatKstDotDateWeekdayTime } from '@/api/shared/date';
import { LoginRequiredLink } from '@/features/shared/auth/LoginRequiredLink';
import { Button } from '@/ui/components/Button/Button';
import { button } from '@/ui/components/Button/Button.css';
import { KakaoLoginLabel, kakaoLoginLinkClass } from '@/ui/components/Button/KakaoSymbol';
import { Chip } from '@/ui/components/Chip/Chip';
import { openConfirm } from '@/ui/components/EasyOverlay/EasyOverlay';
import { InlineError } from '@/ui/components/InlineError/InlineError';
import { NotFoundView } from '@/ui/components/NotFoundView/NotFoundView';
import { Skeleton, SkeletonText } from '@/ui/components/Skeleton/Skeleton';
import { UploadedImage } from '@/ui/components/UploadedImage/UploadedImage';
import type { IllustrationName } from '@/ui/illustrations/Illustration';
import { Flex } from '@/ui/primitives/Flex';
import { Txt } from '@/ui/primitives/Txt';
import { colors } from '@/ui/theme/colors';

import { GIFT_CANCELED_DESCRIPTION, type GiftLandingScreen } from './model/gift-landing-state';
import { useGiftLanding } from './model/useGiftLanding';
import * as s from './ui/GiftLanding.css';
import { GiftResult } from './ui/GiftResult';

type Landing = ReturnType<typeof useGiftLanding>;

/**
 * 선물 랜딩(`/gifts/[giftToken]`) — GUI `2301:71797` 비로그인 · `2301:71853` 로그인 · `2301:71913` 거절 시트(2026-12-12 Ready, #486~#488).
 * - 받을 수 있음(AVAILABLE) + 로그인 → 보낸 사람 · 포스터 · 공연 · [거절하기] [선물받기](`2301:71853`), [거절하기] → 확인 시트(`2301:71913`)
 * - 받을 수 있음 + 익명 → 보낸 사람 · 포스터 · 공연 · [카카오 로그인](GUI는 [두둥에 로그인하고 선물 받기] — 카카오 가이드 문구로 2026-11-16 🤖)(`2301:71797`, 2026-11-08 #202) — `/login?redirect=<랜딩>`(복귀 뒤 다시 눌러 수락)
 * - 방금 거절함 → 거절 완료(`2301:75335`) · 취소된 선물(CANCELED) → `2301:86880` · 보낸 사람이 방금 취소함 → 취소 완료(`2301:72564`)
 * - 나머지 상태(이미 받음 · 반환됨 · 내 링크 · 만료 · 모름)는 디자인이 없다 — 같은 틀에 L 문구(design-requests §1 기본안)
 * 상태 영역은 사용자별 값이 확정된 뒤에만 그린다(그 전에는 자리표시) — 보낸 본인에게 수락 버튼이 잠깐도 보이지 않는다.
 */
export function GiftLandingView({ giftToken }: { giftToken: string }) {
  const landing = useGiftLanding(giftToken);
  const { state } = landing;
  /** 이 화면에서 거절·취소를 확인했는지 — 다시 읽은 상태가 REJECTED·CANCELED이고 에러가 없으면 "완료" 화면으로 */
  const [did, setDid] = useState<'reject' | 'cancel' | null>(null);

  if (state.status === 'notFound') {
    return <NotFoundView title="선물을 찾을 수 없어요" href="/" actionLabel="다른 공연 둘러보기" />;
  }
  if (state.status === 'error') {
    return (
      <main className={s.page}>
        <Flex paddingY={2} justify="center">
          <InlineError
            message="불러오지 못했어요. 잠시 후 다시 시도해 주세요."
            onRetry={state.retry}
          />
        </Flex>
      </main>
    );
  }
  if (state.status === 'pending') {
    return (
      <main className={s.page} aria-busy="true">
        <Flex direction="column" align="center" gap={5} className={s.content}>
          <Skeleton className={s.poster} />
          <SkeletonText lines={2} width="60%" />
        </Flex>
      </main>
    );
  }

  const { screen } = state;
  const region = { 'aria-label': '선물 상태', 'data-view-state': screen.viewState } as const;
  const error = landing.actionError && (
    <p role="alert">
      <Txt typography="bodyMd" color={colors.textDangerLabel} align="center">
        {landing.actionError}
      </Txt>
    </p>
  );

  // 보낸 사람 — GUI `2301:71797` · `2301:71853` "네민 님이 보낸 티켓 선물"(Heading/sm, 가운데, 포스터 위 24 — #202 · #203 · #204).
  // 이름은 서버가 가린 값(GG-3 `senderName`). 없으면 줄을 그리지 않는다
  const senderLine = landing.summary.senderName && (
    <Txt as="p" typography="headingSm" color={colors.textPrimaryLabel} align="center">
      {landing.summary.senderName} 님이 보낸 티켓 선물
    </Txt>
  );

  if (screen.viewState === 'AVAILABLE' && landing.receiveMode === 'login') {
    // 익명 — GUI `2301:71797`(2026-11-08 Ready, #202): 보낸 사람 · 받는 티켓(포스터 · 공연 · 일시 · 티켓) · [두둥에 로그인하고 선물 받기].
    // 버튼은 `/login?redirect=<랜딩>`(복귀 뒤 다시 눌러 수락). 값은 공개 GG-3가 익명에게도 주는 것만
    return (
      <main className={s.pageWithSender}>
        <section {...region} className={s.content}>
          <Flex direction="column" align="center" gap={5}>
            {senderLine}
            <Summary landing={landing} approvedChip />
            {/* 로그인으로 가는 버튼은 카카오 로그인 버튼(가이드 — 심볼 필수, GUI 코멘트 `2008666517` 2026-11-15) */}
            <LoginRequiredLink className={kakaoLoginLinkClass()}>
              <KakaoLoginLabel />
            </LoginRequiredLink>
          </Flex>
        </section>
      </main>
    );
  }

  if (screen.viewState === 'AVAILABLE') {
    return (
      <main className={s.pageWithSender}>
        <section {...region} className={s.content}>
          <Flex direction="column" align="center" gap={5}>
            {senderLine}
            <Summary landing={landing} approvedChip />
            {error}
            <div className={s.actions}>
              <Button
                variant="secondary"
                size="lg"
                fullWidth
                disabled={landing.receiveMode !== 'enabled'}
                onClick={() =>
                  // 거절 확인 — GUI `2301:71913`(시트 `2301:71524`, 2026-12-12 Ready #488) "선물을 거절할까요?" [아니오] [예]
                  // FIGMA-CUSTOM: 거절 확인 시트(gui 2301:71913 "Frame 1707480354") Figma대로 — 확인 창 responsive(모바일 BottomSheet raised: 막대 · 제목 24 ·
                  // 가운데 · 버튼 사이 12, 2026-11-08 fm-ds-overlays O15~O17). Figma 코멘트 2026-11-01 · 고침 2026-11-08
                  void openConfirm({
                    variant: 'responsive',
                    title: '선물을 거절할까요?',
                    description: '확인을 누르시면 해당 티켓 선물이 반환돼요.',
                    cancelLabel: '아니오',
                    confirmLabel: '예',
                    onConfirm: () => {
                      setDid('reject');
                      return landing.reject();
                    },
                  })
                }
              >
                거절하기
              </Button>
              <Button
                variant="primary"
                size="lg"
                fullWidth
                disabled={landing.receiveMode !== 'enabled'}
                onClick={() => void landing.accept()}
              >
                선물받기
              </Button>
            </div>
          </Flex>
        </section>
      </main>
    );
  }

  if (screen.showSummary) {
    // OWN_LINK · EXPIRED — 디자인 없음. 받기 화면 틀에 안내 문구와 [선물 취소/회수] · [티켓 페이지로]
    const verb = screen.viewState === 'EXPIRED' ? '회수' : '취소';
    return (
      <main className={s.page}>
        <section {...region} className={s.content}>
          <Flex direction="column" align="center" gap={5}>
            <Summary landing={landing} heading="h2" />
            <Flex direction="column" align="center" gap={2}>
              <Txt
                as="h1"
                typography="headingSmEmphasized"
                color={colors.textPrimaryLabel}
                align="center"
              >
                {screen.title}
              </Txt>
              {screen.description && (
                <Txt as="p" typography="labelMd" color={colors.textSecondaryLabel} align="center">
                  {screen.description}
                </Txt>
              )}
            </Flex>
            {error}
            <div className={s.actions}>
              {screen.actions.includes('CANCEL_GIFT') && (
                <Button
                  variant="secondary"
                  size="lg"
                  fullWidth
                  disabled={landing.cancelMode !== 'enabled'}
                  onClick={() =>
                    // 보낸 사람의 취소·회수 확인 — 디자인 없음. 티켓탭 선물 취소 시트(`2301:72442`)와 같은 문구,
                    // [아니요]는 이슈 #106 §1(거절 시트 2301:71913 배치)
                    void openConfirm({
                      variant: 'responsive',
                      title: `선물을 ${verb}할까요?`,
                      description: `확인을 누르시면 해당 티켓 선물이 ${verb}돼요.`,
                      cancelLabel: '아니요',
                      confirmLabel: `선물 ${verb}하기`,
                      onConfirm: () => {
                        setDid('cancel');
                        return landing.cancelGift();
                      },
                    })
                  }
                >
                  {`선물 ${verb}`}
                </Button>
              )}
              <Link
                href={landing.ticketsHref}
                className={button({ variant: 'primary', size: 'lg', fullWidth: true })}
              >
                티켓 페이지로
              </Link>
            </div>
          </Flex>
        </section>
      </main>
    );
  }

  const result = resultScreen(screen, landing.actionError ? null : did);
  return (
    <main className={s.fill}>
      <GiftResult
        as="section"
        {...region}
        illustration={result.illustration}
        title={result.title}
        description={result.description}
        actions={
          <>
            <Link
              href={landing.ticketsHref}
              className={button({ variant: 'primary', size: 'lg', fullWidth: true })}
            >
              티켓 페이지로
            </Link>
            {result.browse && (
              <Link href="/" className={button({ variant: 'tonal', size: 'lg', fullWidth: true })}>
                다른 공연 둘러보기
              </Link>
            )}
          </>
        }
      >
        {error}
      </GiftResult>
    </main>
  );
}

/** 요약이 없는 상태 화면 — GUI가 있는 셋(거절 완료 · 취소 완료 · 취소된 선물)은 GUI 문구, 나머지는 L 문구 */
function resultScreen(
  screen: GiftLandingScreen,
  did: 'reject' | 'cancel' | null,
): { illustration: IllustrationName; title: ReactNode; description: ReactNode; browse: boolean } {
  if (screen.viewState === 'REJECTED' && did === 'reject') {
    return {
      illustration: 'gift-return',
      title: '선물 거절 완료',
      description: '선물 보낸분에게 선물 거절 알림이 전달돼요.', // GUI `2301:75362`(#489)
      browse: true,
    };
  }
  if (screen.viewState === 'CANCELED' && did === 'cancel') {
    return {
      illustration: 'gift-return',
      title: '선물 취소 완료',
      // GUI 2301:72564 문구는 알림을 약속하지만 선물 취소 알림은 기획상 없다(이슈 #106) — 실제 결과로(🤖)
      description: GIFT_CANCELED_DESCRIPTION,
      browse: false,
    };
  }
  if (screen.viewState === 'CANCELED') {
    return {
      illustration: 'gift-canceled',
      title: '취소된 선물',
      // 이유별 문구(이슈 #274 §1-3 — `SENDER`만 GUI `2301:86880` 원문, `giftCanceledText`)
      description: screen.description,
      browse: true,
    };
  }
  // 디자인 없음(이미 받음 · 거절됨 · 반환됨 · 모름) — 취소된 선물(`2301:86880`)과 같은 틀 · 회색 선물
  return {
    illustration: 'gift-canceled',
    title: screen.title,
    description: screen.description,
    browse: true,
  };
}

/** 받을 선물의 공연 — 포스터 294 · 공연명(`Title`) · 일시와 티켓 이름(`Body/lg`, 회색) */
function Summary({
  landing,
  heading = 'h1',
  approvedChip = false,
}: {
  landing: Landing;
  heading?: 'h1' | 'h2';
  /**
   * 포스터 오른쪽 위 "승인완료" 칩(GUI `2301:71807` · `2301:71863` — 받을 수 있는 선물). GG-3에 티켓 상태가 없어 받을 수 있는 선물이면
   * 늘 승인완료로 그린다(받을 수 있는 선물은 승인된 티켓뿐 — 🤖 Claude 판단 2026-12-13, 되돌리려면 `approvedChip`을 뺀다)
   */
  approvedChip?: boolean;
}) {
  const { event, ticket } = landing.summary;
  const poster = event?.posterImageUrl ?? null;
  const when = event?.startAt ? formatKstDotDateWeekdayTime(event.startAt) : null;
  return (
    <Flex direction="column" align="center" gap={5} fullWidth>
      {/* FIGMA-CUSTOM: 받는 선물 포스터(gui 2301:71862 "티켓") 커스텀 → 커스텀 GiftLanding.css.ts. DS 후보(design-system §3) */}
      <div className={s.poster}>
        {approvedChip && (
          <span className={s.posterChip}>
            <Chip size="sm" shape="round" color="green" theme="weak">
              승인완료
            </Chip>
          </span>
        )}
        {poster && (
          // 서버 이미지(업로드 출처면 `/_next/image` 최적화 — P15). 폭 `min(294px, 75vw)`(GiftLanding.css)
          <UploadedImage
            className={s.posterImage}
            src={poster}
            alt=""
            width={294}
            height={416}
            sizes="(min-width: 392px) 294px, 75vw"
          />
        )}
      </div>
      <Flex direction="column" align="center" gap={3} fullWidth>
        <Txt as={heading} typography="title" color={colors.textPrimaryLabel} align="center">
          {event?.name ?? '공연 정보 없음'}
        </Txt>
        <Txt as="p" typography="bodyLg" color={colors.textSecondaryLabel} align="center">
          {when}
          {when && ticket?.ticketName && <br />}
          {ticket?.ticketName}
        </Txt>
      </Flex>
    </Flex>
  );
}
