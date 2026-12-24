'use client';

import { useRouter } from 'next/navigation';
import type { MouseEvent } from 'react';

import { leaveOverlayEntry } from '@/ui/hooks/useCloseOnBack';

/**
 * 드로어 안 링크(`replace`)를 누를 때. 경로가 바뀌면 `OverlayRouteReset`이 드로어를 내린다(patterns §6). **경로가 같으면** 내려가지
 * 않으므로 드로어 기록을 소비해 닫고, 쿼리가 다르면 그다음에 옮긴다 — 먼저 옮기면 닫힘의 `history.back()`이 이동을 되돌린다
 */
export function useDrawerNavigate() {
  const router = useRouter();
  return (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const url = new URL(e.currentTarget.href);
    if (url.pathname !== window.location.pathname) return;
    e.preventDefault();
    const same = url.search === window.location.search;
    void leaveOverlayEntry().then(() => {
      if (!same) router.push(url.pathname + url.search);
    });
  };
}
