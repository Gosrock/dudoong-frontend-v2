'use client';

import { useEffect, useRef, useState } from 'react';

import { GateSkeleton, LoginGate } from '@/features/shared/auth/LoginGate';

import {
  keepCheckInToken,
  stripCheckInTokenFromUrl,
  takeCheckInToken,
} from './model/check-in-token';
import { SelfCheckInView } from './SelfCheckInView';

/**
 * `/check-in` 입구(보안 전수 검토 L7). `(protected)` 밖에 두고 게이트를 여기서 감싼다 — 게이트는 지금 주소를 로그인 `redirect`에
 * 넣으므로, 주소에서 토큰을 지운 **뒤에** 그린다. 로그인하고 `/check-in`으로 돌아오면 탭 저장소에서 꺼낸다.
 */
export function SelfCheckInEntry({ token: routeToken }: { token: string | null }) {
  // undefined = 아직 모름(서버 렌더 · 첫 그림). 한 번만 정한다(Strict Mode 이중 effect에서 저장소를 두 번 꺼내지 않게)
  const captured = useRef<string | null | undefined>(undefined);
  const [token, setToken] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    if (captured.current === undefined) {
      const kept = takeCheckInToken();
      const openedByLink = stripCheckInTokenFromUrl();
      captured.current = openedByLink ? routeToken : kept;
      if (captured.current !== null) keepCheckInToken(captured.current);
    }
    setToken(captured.current);
  }, [routeToken]);

  if (token === undefined) return <GateSkeleton />;
  return (
    <LoginGate>
      <SignedIn token={token} />
    </LoginGate>
  );
}

/** 게이트가 세션을 확정한 뒤에만 그려진다 — 이제 저장소의 토큰은 필요 없다 */
function SignedIn({ token }: { token: string | null }) {
  useEffect(() => void takeCheckInToken(), []);
  return <SelfCheckInView token={token} />;
}
