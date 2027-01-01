'use client';

import { type MouseEvent, type Ref, useEffect, useRef } from 'react';

import type { TabSize } from './Tabs';
import * as s from './Tabs.css';
import { useTabLineMotion } from './useTabLineMotion';

export type TabNavItem = { id: string; label: string };

export type TabNavProps = {
  'aria-label': string;
  items: readonly TabNavItem[];
  /** 지금 섹션 id — `aria-current="true"` + 탭 모양 선택 */
  active: string;
  /** 탭을 누르면(키보드 Enter 포함). 없으면 링크 기본 동작(`#id`로 이동) */
  onSelect?: (id: string) => void;
  size?: TabSize;
  className?: string;
  ref?: Ref<HTMLElement>;
};

/**
 * 탭 모양의 **섹션 이동 내비게이션** — 한 페이지에 이어진 섹션으로 가는 링크 목록(공연 상세, 사용자 요청 2026-12-20).
 * 탭 패널을 바꾸는 `Tabs`(Radix)와 달리 내용이 모두 그려져 있으므로 `nav` + 링크 목록, 지금 섹션은 `aria-current`.
 * 모양은 `Tabs`의 `tab` 레시피 그대로(선택 = `data-state="active"`). 키보드는 Tab으로 링크를 돌고 Enter로 이동.
 * 링크라 스크립트가 붙기 전에도 `#id`로 간다. 지금 탭이 바뀌면 탭 줄 안에서만 가로로 보이게 옮긴다(페이지는 움직이지 않는다).
 */
export function TabNav({
  items,
  active,
  onSelect,
  size = 'md',
  className,
  ref,
  'aria-label': label,
}: TabNavProps) {
  const listRef = useRef<HTMLUListElement>(null);
  useTabLineMotion(listRef);

  useEffect(() => {
    const list = listRef.current;
    const link = list?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!list || !link || list.scrollWidth <= list.clientWidth) return;
    // offsetLeft · offsetWidth는 정수로 반올림해 끝이 1px 가까이 잘릴 수 있다 — 소수 그대로 재고 바깥쪽으로 올림한다
    const box = list.getBoundingClientRect();
    const linkBox = link.getBoundingClientRect();
    const left = Math.floor(linkBox.left - box.left + list.scrollLeft);
    const right = Math.ceil(linkBox.right - box.left + list.scrollLeft);
    if (left < list.scrollLeft) list.scrollTo({ left });
    else if (right > list.scrollLeft + list.clientWidth)
      list.scrollTo({ left: right - list.clientWidth });
  }, [active]);

  const click = (e: MouseEvent<HTMLAnchorElement>, id: string) => {
    if (!onSelect || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onSelect(id);
  };

  return (
    <nav aria-label={label} className={className} ref={ref}>
      <ul ref={listRef} className={s.navList}>
        {items.map((item) => {
          const current = item.id === active;
          return (
            <li key={item.id} className={s.navItem}>
              <a
                href={`#${item.id}`}
                aria-current={current ? 'true' : undefined}
                data-state={current ? 'active' : 'inactive'}
                className={s.tab({ size })}
                onClick={(e) => click(e, item.id)}
              >
                {item.label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
