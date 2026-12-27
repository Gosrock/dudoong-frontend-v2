'use client';

import { useLayoutEffect, useRef } from 'react';

import { TAB_FADE_WIDTH } from './tab-fade';

/**
 * 상세 정보 탭 줄(가로 스크롤 상자) — GUI `2653:1609` "스크롤 페이드"(#758).
 * - 더 볼 탭이 남은 쪽만 흐리게: 왼쪽에 가려진 탭이 있으면 `data-fade-start`, 오른쪽이면 `data-fade-end`를 단다(모양은 CSS).
 *   처음 위치면 왼쪽이, 끝까지 밀면 오른쪽이 꺼진다. 다 들어가면 둘 다 없다.
 * - 고른 탭이 바뀌면 가려지거나 흐려지지 않는 자리로 옮긴다(탭 추가 · 삭제 · 흐린 탭 누르기). 세로 스크롤은 건드리지 않는다.
 *
 * 스크롤할 때마다 다시 그리지 않게 속성을 직접 단다(`useCardColumns`와 같은 방식).
 * @param layoutKey 탭 요소가 바뀌는 값(탭 키 · 고른 탭 · 이름 입력칸) — 바뀌면 다시 재고 새 요소를 지켜본다
 */
export function useTabScroll<T extends HTMLElement>(
  selectedKey: string | undefined,
  layoutKey: string,
) {
  const ref = useRef<T>(null);

  useLayoutEffect(() => {
    const list = ref.current;
    if (!list) return;
    const update = () => {
      // 소수 폭 반올림 1px은 끝에 닿은 것으로 본다
      const max = list.scrollWidth - list.clientWidth;
      list.toggleAttribute('data-fade-start', list.scrollLeft > 1);
      list.toggleAttribute('data-fade-end', list.scrollLeft < max - 1);
    };
    update();
    list.addEventListener('scroll', update, { passive: true });
    // 화면 폭 · 글꼴 · 탭 이름으로 폭이 바뀔 때
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
    observer?.observe(list);
    Array.from(list.children).forEach((el) => observer?.observe(el));
    return () => {
      list.removeEventListener('scroll', update);
      observer?.disconnect();
    };
  }, [layoutKey]);

  useLayoutEffect(() => {
    const list = ref.current;
    const tab = list?.querySelector<HTMLElement>('[role="tab"][data-state="active"]');
    if (!list || !tab) return;
    const start = tab.getBoundingClientRect().left - list.getBoundingClientRect().left;
    const end = start + tab.offsetWidth;
    if (start < TAB_FADE_WIDTH) list.scrollLeft += start - TAB_FADE_WIDTH;
    else if (end > list.clientWidth - TAB_FADE_WIDTH)
      list.scrollLeft += end - (list.clientWidth - TAB_FADE_WIDTH);
  }, [selectedKey]);

  return ref;
}
