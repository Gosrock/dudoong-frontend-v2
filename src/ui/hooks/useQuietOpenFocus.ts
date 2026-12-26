'use client';

import type { FocusEvent, KeyboardEvent } from 'react';

const ATTR = 'data-quiet-focus';

/**
 * 마지막 입력이 누르기 · 탭이었는지(키보드면 false). 문서 전체에서 캡처 단계로 한 번만 듣는다.
 * 브라우저의 `:focus-visible` 판정은 코드로 옮긴 포커스에 기댈 수 없어서(Radix 탭을 탭해도 탭 자체가 `:focus-visible`) 직접 센다
 */
let lastInputPointer = false;
if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', () => (lastInputPointer = true), true);
  window.addEventListener('keydown', () => (lastInputPointer = false), true);
}

/**
 * 오버레이(Modal · Popup · BottomSheet)가 열릴 때 옮긴 첫 포커스의 테두리를 키보드를 쓰기 전까지 감춘다
 * (Ready 전수조사 2026-12-06 — 탭 메뉴 시트 ✕ `1336:957` · 탭 삭제 창 [취소] `1325:14881`).
 *
 * **마지막 입력이 누르기 · 탭이면** 판에 `data-quiet-focus`를 달아 감추고, 키보드로 열었으면 그대로 보인다.
 * 판 안에서 키를 하나라도 누르면 떼어 다시 보인다. 감추는 CSS는 각 판의 `.css.ts`(`[data-quiet-focus] :focus-visible`).
 * 포커스 위치(첫 포커스 계약)는 바꾸지 않는다.
 */
export function useQuietOpenFocus() {
  return {
    /** Radix Content `onOpenAutoFocus` — 포커스를 옮기기 직전에 불린다 */
    onOpenAutoFocus: (e: Event) => {
      const content = e.currentTarget;
      if (!(content instanceof HTMLElement)) return;
      if (lastInputPointer) content.setAttribute(ATTR, 'true');
      else content.removeAttribute(ATTR);
    },
    onKeyDownCapture: (e: KeyboardEvent<HTMLElement>) => {
      e.currentTarget.removeAttribute(ATTR);
    },
  };
}

/**
 * 누르기 · 탭으로 옮겨 온 포커스의 테두리를 감춘다(`Tab` — GUI `1360:25654` · `Dropdown` — GUI `1029:4569`). 키보드로 왔거나 그 뒤 키를 누르면 보인다.
 * 감추는 CSS는 쓰는 쪽 `.css.ts`(`[data-quiet-focus]:focus-visible`)
 */
export function useQuietPointerFocus() {
  return {
    onFocus: (e: FocusEvent<HTMLElement>) => {
      if (lastInputPointer) e.currentTarget.setAttribute(ATTR, 'true');
      else e.currentTarget.removeAttribute(ATTR);
    },
    onKeyDownCapture: (e: KeyboardEvent<HTMLElement>) => {
      e.currentTarget.removeAttribute(ATTR);
    },
  };
}
