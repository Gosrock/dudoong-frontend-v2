'use client';

import { VisuallyHidden } from '@radix-ui/react-visually-hidden';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

import { Button } from '@/ui/components/Button/Button';
import { Illustration } from '@/ui/illustrations/Illustration';
import { Flex } from '@/ui/primitives/Flex';
import { Txt } from '@/ui/primitives/Txt';
import { colors } from '@/ui/theme/colors';

import * as s from './LoginView.css';
import { AUTH_FAILURE_MESSAGE } from './model/auth-outcome';
import { EXPIRED_NOTICE_PARAM, expiredNoticeMessage } from './model/expired-notice';
import { useKakaoLogin } from './model/useKakaoLogin';

/** 일러스트 아래 안내 — 로그인은 GUI `2386:24662` 글자 그대로(2026-12-19 #544 — "로그인하고" → "로그인하여"). 세션 만료는 GUI가 없어 같은 자리에 문구만 바꾼다(Q183) */
const DESCRIPTION = {
  login: '두둥에 로그인하여 다양한 공연을 즐겨보세요!',
  expired: '로그인이 만료됐어요. 다시 로그인해 주세요.',
} as const;

/** 일러스트 표시 폭 — GUI 인스턴스 `2386:24756`(DS `img_login` 285×273을 170×162로 줄여 씀) */
const ILLUSTRATION_WIDTH = 170;

/**
 * 로그인(`/login`)·세션 만료 안내(`/login/expired`) — **GUI 근거** `2386:24635`("로그인 화면", Ready 2026-12-19 #544 — 옛 `1175:16950`).
 * 일러스트(DS `img_login`) + 안내 한 줄 + [카카오 로그인](카카오 로그인 버튼 — 노란 배경 · 심볼, 디자이너 요청 2026-11-15
 * "가이드대로" — GUI의 Primary 대신 카카오 가이드). 와이어의 말풍선은 GUI에서 빠졌다.
 * 둘 다 `?redirect=`로 돌아올 곳을 받는다 — 읽는 것은 말단 `KakaoLoginAction`(patterns §6).
 */
export function LoginView({ expired = false }: { expired?: boolean }) {
  return (
    <main className={s.main}>
      <VisuallyHidden asChild>
        <h1>{expired ? '로그인이 만료됐어요' : '로그인'}</h1>
      </VisuallyHidden>
      <div className={s.content}>
        <Illustration name="login" width={ILLUSTRATION_WIDTH} />
        <Txt as="p" typography="labelMd" color={colors.textSecondaryLabel} align="center">
          {expired ? DESCRIPTION.expired : DESCRIPTION.login}
        </Txt>
        {expired && (
          <Suspense fallback={null}>
            <ExpiredNoticeText />
          </Suspense>
        )}
        <div className={s.action}>
          <Suspense fallback={null}>
            <KakaoLoginAction />
          </Suspense>
        </div>
      </div>
    </main>
  );
}

/** 로그인이 풀릴 때 하던 주문의 상태(#783 — 🤖 문구 · 모양, 디자인 없음). `?notice=`를 읽는 말단 */
function ExpiredNoticeText() {
  const message = expiredNoticeMessage(useSearchParams().get(EXPIRED_NOTICE_PARAM));
  if (!message) return null;
  return (
    <div role="alert" className={s.notice}>
      <Txt as="p" typography="bodyMd" color={colors.textPrimary} align="center">
        {message}
      </Txt>
    </div>
  );
}

/** [카카오 로그인] + 실패 안내. `?redirect=`를 읽는 말단(자체 Suspense — patterns §6) */
function KakaoLoginAction() {
  const redirect = useSearchParams().get('redirect');
  const { state, start } = useKakaoLogin(redirect);
  return (
    <Flex direction="column" align="center" gap={3} fullWidth>
      {/* GUI `2386:24813` "카카오 로그인 버튼"(폭 294 · 45 · 모서리 10) — 카카오 공식 가이드 버튼(GUI 코멘트 `2008666517` · 사용자 결정 2026-11-16) */}
      <Button
        variant="kakao"
        size="lg"
        fullWidth
        loading={state.status === 'starting'}
        onClick={() => void start()}
      >
        카카오 로그인
      </Button>
      {state.status === 'error' && (
        <div role="alert">
          <Txt as="p" typography="bodyMd" color={colors.textDangerLabel} align="center">
            {AUTH_FAILURE_MESSAGE[state.failure]}
          </Txt>
        </div>
      )}
    </Flex>
  );
}
