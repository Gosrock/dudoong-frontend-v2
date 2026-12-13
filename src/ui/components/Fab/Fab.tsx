'use client';

import type { ButtonHTMLAttributes, ReactNode } from 'react';

import { useActivityMarker } from '../../hooks/useActivityMarker';
import { fab, tone as toneClass } from './Fab.css';
import { FAB_ATTR } from './fab-attrs';

export type FabProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'aria-label'> & {
  /** 아이콘(보통 `<Icon name="add" />`). 글자는 넣지 않는다 */
  icon: ReactNode;
  /** 아이콘만 있으므로 접근성 이름이 필수다 */
  'aria-label': string;
  /** 색 — 기본 `brand`(DS round Primary 보라, 2026-12-06 판), `dark`는 검정(호스트 홈 · 멤버 [+]가 덮어쓴 것 — FIGMA-CUSTOM) */
  tone?: 'dark' | 'brand' | 'secondary';
  /**
   * 화면에 떠 있는 버튼인지(기본 true) — `data-fab`로 모바일 토스트를 이 버튼 위로 올린다.
   * 내용 안에 놓인 원형 버튼(티켓탭 PC 좌우 넘김)은 false
   */
  floating?: boolean;
};

/**
 * 원형 아이콘 버튼(FAB, Figma Button `round`). 위치(화면 오른쪽 아래 고정 등)는 쓰는 화면이 정한다.
 * `data-fab`를 달아 모바일 토스트가 이 버튼 위로 올라가게 한다(I-h2). 그려 두고 숨기는 화면은 `data-fab-hidden`을 준다.
 */
export function Fab({
  icon,
  tone = 'brand',
  floating = true,
  className,
  type = 'button',
  ...rest
}: FabProps) {
  const ref = useActivityMarker<HTMLButtonElement>();
  return (
    <button
      ref={ref}
      type={type}
      className={[fab, toneClass[tone], className].filter(Boolean).join(' ')}
      {...(floating ? { [FAB_ATTR]: '' } : {})}
      {...rest}
    >
      {icon}
    </button>
  );
}
