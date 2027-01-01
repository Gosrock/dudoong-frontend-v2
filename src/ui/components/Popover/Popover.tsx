'use client';

import * as RadixPopover from '@radix-ui/react-popover';
import type { ReactNode } from 'react';

import { floatingSurface } from '../../theme/surface.css';
import * as s from './Popover.css';

export type PopoverProps = {
  /** 여는 요소. 버튼이어야 한다(asChild로 붙는다). 아이콘만 있으면 aria-label을 준다 */
  trigger: ReactNode;
  children: ReactNode;
  /** 내용의 접근성 이름(대화상자 이름) */
  label?: string;
  side?: 'top' | 'right' | 'bottom' | 'left';
  align?: 'start' | 'center' | 'end';
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /**
   * 열린 동안 바깥을 막는다 — 바깥을 누르면 닫히기만 하고(밑의 카드 · 링크는 눌리지 않음) 바탕 스크롤이 멈춘다(기본 false).
   * 안에서 여러 개를 고르는 판처럼 화면 일부를 덮고 머무는 말풍선에 쓴다
   */
  modal?: boolean;
};

/**
 * 눌러서 여는 말풍선(Radix Popover). Esc·바깥 클릭으로 닫히고 포커스는 트리거로 돌아온다.
 * 모바일 ⓘ 설명처럼 탭으로 열어야 하는 곳에 쓴다(hover로만 열리는 말풍선은 터치에서 열리지 않는다).
 */
export function Popover({
  trigger,
  children,
  label,
  side = 'bottom',
  align = 'center',
  open,
  defaultOpen,
  onOpenChange,
  modal = false,
}: PopoverProps) {
  return (
    <RadixPopover.Root
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange}
      modal={modal}
    >
      <RadixPopover.Trigger asChild>{trigger}</RadixPopover.Trigger>
      <RadixPopover.Portal>
        <RadixPopover.Content
          side={side}
          align={align}
          sideOffset={8}
          collisionPadding={16}
          aria-label={label}
          className={`${floatingSurface} ${s.content}`}
        >
          {children}
        </RadixPopover.Content>
      </RadixPopover.Portal>
    </RadixPopover.Root>
  );
}
