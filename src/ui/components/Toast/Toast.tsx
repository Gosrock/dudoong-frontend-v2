'use client';

import { type CSSProperties, useEffect, useLayoutEffect, useRef } from 'react';
import { toast as sonnerToast, Toaster as SonnerToaster } from 'sonner';

import { useActivityMarker } from '../../hooks/useActivityMarker';
import * as s from './Toast.css';
import { TOAST_BOTTOM_ATTR, type TOAST_BOTTOMS, TOAST_NARROW_ATTR } from './toast-attrs';

export type ToastOptions = {
  /**
   * 같은 id면 새로 쌓지 않고 바꾼다. 배경 재조회가 한꺼번에 실패해도 하나만 뜨게
   * 쿼리는 queryKey 해시, mutation은 에러 코드를 준다(patterns §4-5).
   */
  id?: string;
  /** ms. 기본 3000. `Infinity`면 `toast.dismiss(id)`로 내릴 때까지 남는다 */
  duration?: number;
  /**
   * `default` — DS `Toast popup`(흰 판 · 회색 테두리). `danger` — 연한 빨강 판(아래 `description`)
   */
  tone?: 'default' | 'danger';
  /**
   * 둘째 줄(작은 글자). `danger`와 같이 쓴다 — GUI 공연 상세 "다른 티켓 선택" `759:22289`(제목 `Heading/sm - emphasized` +
   * 설명 `Label/sm`, 둘 다 빨강 · 연한 빨강 판 · 모서리 16 · 왼쪽 정렬). FIGMA-CUSTOM: DS `Toast popup`에 없는 변형(2단계 후보)
   */
  description?: string;
  /** `bottom`(기본 — 화면 아래 가운데) · `top`(머리 아래 — `908:21508` 화면 위 93) · `underHeader`(머리 바로 아래 66 — `298:2617`) · `onHeader`(머리 아래 끝에 걸침 56 — `1422:1164`) */
  position?: 'bottom' | 'top' | 'underHeader' | 'onHeader';
};

/**
 * 명령형 토스트. 훅이 아니라서 컴포넌트 밖(QueryCache·MutationCache.onError)에서도 부른다.
 * 기본은 문구만(DS `Toast popup`에 상태 · 액션이 없다 — design-system §3).
 */
export function toast(message: string, options: ToastOptions = {}) {
  return sonnerToast(message, {
    id: options.id,
    duration: options.duration,
    description: options.description,
    className:
      [
        options.tone === 'danger' && s.danger,
        options.position === 'underHeader' && s.underHeader,
        options.position === 'onHeader' && s.onHeader,
      ]
        .filter(Boolean)
        .join(' ') || undefined,
    position: options.position && options.position !== 'bottom' ? 'top-center' : undefined,
  });
}

/** 떠 있는 토스트를 내린다(없으면 아무 일도 없다) */
toast.dismiss = (id?: string) => sonnerToast.dismiss(id);

/**
 * 루트 Providers에 한 번 둔다. 화면 아래 가운데, 최대 3개.
 * 자리는 화면이 정한다(`toastPosition` — 모바일 FAB 위 · 호스팅 PC 본문 영역 가운데, I-h2)
 */
export function Toaster() {
  const ref = useRef<HTMLElement>(null);
  // 터치하면 브라우저가 뒤이어 만드는 마우스 이벤트(mouseenter)를 sonner가 "마우스가 올라와 있음"으로 봐서, 다른 곳을 누를 때까지
  // 사라지는 시간이 멈춘다(#803). 토스트에는 누를 것이 없으니 그 이벤트를 만들지 않게 한다 — 밀어서 닫기는 포인터 이벤트라 그대로
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const stopMouseEvents = (e: TouchEvent) => {
      if (e.cancelable) e.preventDefault();
    };
    el.addEventListener('touchend', stopMouseEvents, { passive: false });
    return () => el.removeEventListener('touchend', stopMouseEvents);
  }, []);
  return (
    <SonnerToaster
      ref={ref}
      position="bottom-center"
      duration={3000}
      visibleToasts={3}
      gap={8}
      containerAriaLabel="알림"
      offset={s.toastOffset}
      mobileOffset={s.toastMobileOffset}
      // sonner 목록 폭 변수 — DS 358(좁은 토스트 화면은 342 — `ToastNarrowArea`, 호스트 홈)
      style={{ '--width': s.toastWidth } as CSSProperties}
      toastOptions={{
        unstyled: true,
        classNames: { toast: s.toast, title: s.title, description: s.description },
      }}
    />
  );
}

/**
 * 이 화면의 토스트를 342 · 모바일 좌우 24로(DS 358 · 16 대신) — 호스트 홈 Ready가 DS 폭을 덮어쓴 화면에 하나 둔다
 * (멤버 화면은 Design Sync #568로 358 — 2026-12-20).
 * 보이지 않는 표시만 그린다. 숨은 Activity가 되면 판정에서 빠진다(`useActivityMarker`)
 */
export function ToastNarrowArea() {
  const ref = useActivityMarker<HTMLSpanElement>();
  return <span ref={ref} hidden {...{ [TOAST_NARROW_ATTR]: '' }} />;
}

/**
 * 이 화면의 모바일 토스트를 화면 아래에서 `bottom`px에(기본 16, FAB가 있으면 FAB 위 16). 화면이나 아래 고정 바 안에 둔다 —
 * 둘 이상 보이면 큰 값이 이긴다. PC 자리에는 영향 없음. 표시는 화면이 보일 때만 붙인다 — 숨은 Activity 안에서 새로 만들어진 요소에는 `useActivityMarker`의
 * 숨김 표시가 붙지 않아, 떠난 화면의 자리가 다음 화면에 남는다(공연을 만든 뒤 1단계로 돌아간 마법사). 토스트는 서버 HTML에 없어 늦지 않다
 */
export function ToastBottomArea({ bottom }: { bottom: (typeof TOAST_BOTTOMS)[number] }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.setAttribute(TOAST_BOTTOM_ATTR, String(bottom));
    return () => el.removeAttribute(TOAST_BOTTOM_ATTR);
  }, [bottom]);
  return <span ref={ref} hidden />;
}
