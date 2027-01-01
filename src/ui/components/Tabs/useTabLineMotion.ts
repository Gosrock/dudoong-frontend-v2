import { type RefObject, useEffect } from 'react';

const DURATION = 200;

type Line = { left: number; width: number };
type Move = { from: Line; to: Line; animation: Animation };

const ACTIVE = '[data-state="active"]';
/** 탭의 이름표 — Radix 탭은 `id`, `TabNav` 링크는 `href`. 고르면 다시 마운트되는 탭(상세 정보 편집)도 같은 탭으로 본다 */
const keyOf = (tab: Element | null) => tab && (tab.id || tab.getAttribute('href'));

/**
 * 탭을 바꾸면 밑줄이 이전 탭 자리에서 새 탭으로 미끄러진다(사용자 요청 2027-01-01).
 * 밑줄은 고른 탭의 `::after`(`Tabs.css` `tab`)라 멈춰 있을 때의 모양은 CSS만으로 정해진다 — 여기서는 바뀐 순간
 * 이전 자리에서 출발시키기만 한다. 첫 화면 · 탭 삭제 · `prefers-reduced-motion`에서는 움직이지 않는다.
 * 선택은 Radix가 탭에만 알리므로(`data-state`) DOM을 본다. 옮기는 중에 또 바꾸면 지금 보이는 자리에서 잇는다.
 */
export function useTabLineMotion(listRef: RefObject<HTMLElement | null>, enabled = true) {
  useEffect(() => {
    const list = listRef.current;
    if (!list || !enabled) return;
    let current = keyOf(list.querySelector(ACTIVE));
    let move: Move | null = null;

    const lineOf = (tab: Element): Line => {
      const box = tab.getBoundingClientRect();
      // 탭 줄이 스크롤돼도 어긋나지 않게 목록 안의 자리로 잰다
      return {
        left: box.left - list.getBoundingClientRect().left + list.scrollLeft,
        width: box.width,
      };
    };
    const movingLine = (): Line | null => {
      if (move?.animation.playState !== 'running') return null;
      const { from, to } = move;
      const p = move.animation.effect?.getComputedTiming().progress ?? 1;
      return {
        left: from.left + (to.left - from.left) * p,
        width: from.width + (to.width - from.width) * p,
      };
    };

    const observer = new MutationObserver(() => {
      const active = list.querySelector(ACTIVE);
      const next = keyOf(active);
      if (next === current) return;
      const previous = [...list.querySelectorAll('[data-state]')].find((t) => keyOf(t) === current);
      current = next;
      const from = movingLine() ?? (previous ? lineOf(previous) : null);
      move?.animation.cancel();
      move = null;
      if (!active || !from || !active.animate) return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const to = lineOf(active);
      if (!from.width || !to.width) return;
      const start = `translateX(${from.left - to.left}px) scaleX(${from.width / to.width})`;
      move = {
        from,
        to,
        animation: active.animate([{ transform: start }, { transform: 'none' }], {
          duration: DURATION,
          easing: 'ease',
          pseudoElement: '::after',
        }),
      };
    });
    observer.observe(list, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['data-state'],
    });
    return () => {
      observer.disconnect();
      move?.animation.cancel();
    };
  }, [listRef, enabled]);
}
