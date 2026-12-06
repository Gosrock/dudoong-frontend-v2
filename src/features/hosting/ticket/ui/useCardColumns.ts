'use client';

import { useLayoutEffect, useRef } from 'react';

/** PC 카드 사이 세로 간격 — `TicketListView.css.ts` `cards`의 열 간격(16)과 같다 */
export const CARD_COLUMN_GAP = 16;

/**
 * PC 티켓 카드를 두 열에 **따로** 쌓는다(GUI `767:46943` · `975:8299` · `975:9190` — 왼쪽 카드 바로 아래 다음 왼쪽 카드).
 * CSS grid만으로는 같은 줄 카드 중 긴 쪽 높이만큼 짧은 쪽 아래가 빈다(Ready 전수조사 2026-12-06 B #4 ①).
 *
 * DOM 순서는 그대로 두고(모바일 한 열 · 읽기 순서 · 탭 순서), 마운트 뒤 각 카드 높이를 재서 `--rows`(1px 줄 수)로 넣는다.
 * 1px 줄 · 열 고정(홀수 왼쪽 · 짝수 오른쪽)은 `data-columns="on"`이 붙은 뒤 PC에서만 CSS가 쓴다 — 재기 전·모바일은 원래 grid.
 * 재는 것은 `useLayoutEffect` · `ResizeObserver`(둘 다 그리기 전)라 겹친 화면이 보이지 않는다. 카드 높이가 바뀌면(옵션 추가 · 폭 변경) 다시 잰다.
 */
export function useCardColumns<T extends HTMLElement>(itemsKey: string) {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    const list = ref.current;
    if (!list || typeof ResizeObserver === 'undefined') return;
    const items = Array.from(list.children) as HTMLElement[];
    const measure = (el: HTMLElement) =>
      el.style.setProperty(
        '--rows',
        String(Math.ceil(el.getBoundingClientRect().height) + CARD_COLUMN_GAP),
      );
    items.forEach(measure);
    list.dataset.columns = 'on';
    const observer = new ResizeObserver((entries) =>
      entries.forEach((e) => measure(e.target as HTMLElement)),
    );
    items.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [itemsKey]);
  return ref;
}
