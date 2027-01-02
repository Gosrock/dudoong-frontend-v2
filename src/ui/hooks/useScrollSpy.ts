'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { scrollToAndHold } from './scroll-pin';

/** 바닥에서 이만큼 안이면 "끝까지 내렸다"로 본다(소수점 스크롤 · 주소창 높이 변화 여유) */
const BOTTOM_SLACK = 4;

export type ScrollSpyOptions = {
  /**
   * 화면 위에서 가려지는 높이(px) — 셸 머리 + 붙어 있는 탭 줄. 이 선 바로 아래를 지나는 섹션이 "지금 섹션"이다.
   * 바뀌면(화면 폭이 바뀌어 탭 줄 높이가 달라지면) 관찰을 다시 건다.
   */
  offset: number;
};

/**
 * 스크롤 위치에 따라 지금 보이는 섹션을 고른다(scroll-spy — 공연 상세 섹션 탭, 사용자 요청 2026-12-20).
 *
 * - `IntersectionObserver` 하나로 `ids` 섹션을 본다. 관찰 띠는 화면 위 `offset`(+1) 아래부터 화면 절반까지 —
 *   띠에 걸친 섹션 중 **문서 순서로 첫 번째**가 지금 섹션. 아무것도 걸치지 않으면(섹션 사이 틈) 앞의 값을 그대로 둔다.
 *   단 첫 섹션이 아직 띠 아래에 있으면(섹션 위 포스터 · 정보 구간 — 맨 위로 한 번에 올라온 경우) **첫 섹션**.
 * - 끝까지 내렸으면(스크롤한 뒤 바닥 근처) **마지막 섹션** — 마지막 섹션이 짧아 띠 위로 못 올라와도 마지막 탭이 골라진다.
 * - `scrollTo(id)`: 탭을 누르면 바로 그 섹션을 고르고 부드럽게 옮긴다(섹션의 `scroll-margin-top`이 탭 줄만큼 띄운다).
 *   옮기는 동안(`scrollend`, 없으면 스크롤이 150ms 멈출 때까지)은 관찰 결과를 무시해 선택이 지나가는 섹션으로 깜빡이지 않는다. 끝난 뒤에도 다시 계산하지
 *   않는다 — 바닥 근처의 짧은 섹션을 눌렀을 때 마지막 섹션으로 바뀌지 않게(다음 스크롤부터 다시 따라간다).
 *   옮긴 뒤 섹션으로 포커스를 옮긴다(키보드 · 화면 읽기 도구가 그 섹션에서 이어 읽게 — 섹션에 `tabIndex={-1}`).
 *   옮기는 사이나 멈춘 뒤 위쪽 높이가 바뀌어도 사용자가 움직이기 전까지 그 섹션 머리에 맞춘다(`scrollToAndHold`).
 * - 움직임 줄이기(`prefers-reduced-motion`)면 바로 옮긴다.
 */
export function useScrollSpy(ids: readonly string[], { offset }: ScrollSpyOptions) {
  const [active, setActive] = useState(ids[0] ?? '');
  const locked = useRef(false);
  /** 누른 섹션 붙들기를 그만둔다(다시 누르거나 화면을 떠날 때) */
  const release = useRef<(() => void) | null>(null);
  const idsKey = ids.join('\n');

  // 섹션 목록이 바뀌어 지금 섹션이 없어졌으면 첫 섹션으로
  if (ids.length > 0 && !ids.includes(active)) setActive(ids[0]!);

  useEffect(() => {
    const list = idsKey ? idsKey.split('\n') : [];
    const elements = list
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    if (elements.length === 0 || typeof IntersectionObserver === 'undefined') return;

    const visible = new Set<string>();
    const pick = () => {
      if (locked.current) return;
      const doc = document.documentElement;
      const atBottom =
        window.scrollY > 0 &&
        window.innerHeight + window.scrollY >= doc.scrollHeight - BOTTOM_SLACK;
      if (atBottom) {
        setActive(list[list.length - 1]!);
        return;
      }
      const first = list.find((id) => visible.has(id));
      if (first) setActive(first);
      else if (elements[0]!.getBoundingClientRect().top > offset + 1) setActive(list[0]!);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target.id);
          else visible.delete(entry.target.id);
        }
        pick();
      },
      { rootMargin: `-${Math.round(offset) + 1}px 0px -50% 0px` },
    );
    elements.forEach((el) => observer.observe(el));

    // 바닥 근처는 관찰 띠가 바뀌지 않아도 생긴다 — 스크롤마다 한 프레임에 한 번 본다
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        pick();
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [idsKey, offset]);

  useEffect(() => () => release.current?.(), []);

  const scrollTo = useCallback((id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    setActive(id);
    release.current?.();
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    release.current = scrollToAndHold(el, reduce ? 'auto' : 'smooth', (moving) => {
      locked.current = moving;
    });
    el.focus({ preventScroll: true });
  }, []);

  return { active, scrollTo };
}

/**
 * 붙어 있는(sticky) 요소가 화면 위에서 가리는 높이 — CSS `top` + 요소 높이. `useScrollSpy`의 `offset`으로 쓴다.
 * 마운트 뒤에만 잰다(첫 렌더는 0 — 서버와 같은 DOM). 높이 · 화면 폭이 바뀌면 다시 잰다.
 * `top`이 공지 배너 높이를 더하므로(`belowBars` — 사용자 요청 2026-12-20) 배너가 끼어들거나 닫혀 문서(`html`)의 인라인 변수가
 * 바뀔 때도 다시 잰다(요소 크기는 그대로라 ResizeObserver로는 모른다).
 */
export function useStickyOffset(
  ref: { readonly current: HTMLElement | null },
  /** 요소가 그려져 있는지 — 조건부로 그리면 넘긴다(나중에 생겨도 잰다) */
  present = true,
) {
  const [offset, setOffset] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setOffset((parseFloat(getComputedStyle(el).top) || 0) + el.offsetHeight);
    measure();
    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    resize?.observe(el);
    window.addEventListener('resize', measure);
    const rootStyle =
      typeof MutationObserver === 'undefined' ? null : new MutationObserver(measure);
    rootStyle?.observe(document.documentElement, { attributes: true, attributeFilter: ['style'] });
    return () => {
      resize?.disconnect();
      rootStyle?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [ref, present]);
  return offset;
}
