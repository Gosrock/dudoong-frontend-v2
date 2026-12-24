'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

import { dropCheckInTokenOutsideLogin } from '@/features/audience/checkin/model/check-in-token';
import { dropInviteTokenOutsideLogin } from '@/features/audience/host-invitation/model/invite-token';

/**
 * 호스트 초대 · 셀프 체크인으로 로그인하러 갔다가 그만두고 다른 화면으로 가면 탭 저장소의 토큰을 지운다(보안 I6 · L7). `OverlayRouteReset`과 같은
 * 말단 — providers.tsx가 자체 `<Suspense fallback={null}>`로 감싼다(patterns §6).
 */
export function InviteTokenReset() {
  const pathname = usePathname();
  useEffect(() => {
    dropInviteTokenOutsideLogin(pathname, window.location.search);
    dropCheckInTokenOutsideLogin(pathname, window.location.search);
  }, [pathname]);
  return null;
}
