'use client';

import { useEffect } from 'react';

import { dismissToast, toast } from '@/ui/components/Toast/Toast';

const TOAST_ID = 'offline';
/** 이만큼 끊겨 있어야 알린다 — 잠깐 끊겼다 이어질 때 깜빡이지 않게 */
const SHOW_AFTER_MS = 2000;

/**
 * 인터넷이 끊긴 동안 앱 전체에 안내 토스트 하나(이슈 #784-3). 끊기면 조회가 실패하지 않고 멈춰 있어(TanStack Query 기본 `networkMode`)
 * 화면이 뼈대로 남는다. 다시 연결되면 토스트를 내리고, 멈춘 조회는 TanStack Query가 스스로 잇는다.
 * `navigator.onLine`은 마운트 뒤에만 읽는다. 아래 고정 버튼을 오래 가리지 않게 위 자리에 띄운다.
 */
export function OfflineNotice() {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const sync = () => {
      clearTimeout(timer);
      if (navigator.onLine) {
        dismissToast(TOAST_ID);
        return;
      }
      timer = setTimeout(
        () =>
          toast('인터넷 연결을 확인해 주세요.', {
            id: TOAST_ID,
            duration: Infinity,
            position: 'top',
          }),
        SHOW_AFTER_MS,
      );
    };
    sync();
    window.addEventListener('online', sync);
    window.addEventListener('offline', sync);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('online', sync);
      window.removeEventListener('offline', sync);
    };
  }, []);
  return null;
}
