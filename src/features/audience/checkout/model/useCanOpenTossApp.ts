'use client';

import { useState } from 'react';

import { useIsClient } from '@/ui/hooks/useIsClient';

/**
 * 이 기기에서 토스 앱을 열 수 있는지 — `true` 버튼, `false` QR. 서버 렌더와 하이드레이션 첫 렌더는 `null`.
 *
 * 주 입력이 손가락인 기기(휴대폰 · 태블릿)로 본다. 화면 폭으로 가르면 창을 좁힌 PC에 눌러도 안 되는 버튼이 나오고, UA로 가르면
 * 아이패드가 맥으로 나온다. 마우스가 주 입력인 터치 노트북은 PC다.
 * 처음 판정을 붙든다 — 마우스를 꽂는 순간 버튼이 QR로 바뀌지 않게
 */
export function useCanOpenTossApp(): boolean | null {
  const isClient = useIsClient();
  const [coarse] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches,
  );
  return isClient ? coarse : null;
}
