'use client';

import * as RadixTabs from '@radix-ui/react-tabs';
import { type ComponentPropsWithRef, createContext, use, useRef } from 'react';

import { useQuietPointerFocus } from '../../hooks/useQuietOpenFocus';
import { useMergedRefs } from '../Input/Field';
import * as s from './Tabs.css';
import { useTabLineMotion } from './useTabLineMotion';

export type TabsProps = Omit<
  ComponentPropsWithRef<typeof RadixTabs.Root>,
  'asChild' | 'dir' | 'orientation'
>;

/**
 * Figma Tabs(밑줄형). 탭을 바꾸면 밑줄이 옆으로 미끄러진다(`useTabLineMotion`). 동작은 Radix Tabs — ←→로 이동하며 바로 선택(activationMode automatic), Home/End.
 * 화면은 제어형(`value`/`onValueChange`)으로 `?tab=`과 묶는다(tech-decisions §3). 탭 수는 자유.
 * 크기는 `TabList`의 `size` — `md`(기본, Figma `type=모바일` 16) · `lg`(`type=데스크탑` 20).
 *
 * ```tsx
 * <Tabs value={tab} onValueChange={setTab}>
 *   <TabList aria-label="검색 결과">
 *     <Tab value="concert">공연</Tab>
 *     <Tab value="host">호스트</Tab>
 *   </TabList>
 *   <TabPanel value="concert">…</TabPanel>
 * </Tabs>
 * ```
 */
export function Tabs(props: TabsProps) {
  return <RadixTabs.Root {...props} />;
}

/** `responsive` = 모바일 md · 1024부터 lg(같은 DOM, CSS로) */
export type TabSize = 'md' | 'lg' | 'responsive';

const TabSizeContext = createContext<{ size: TabSize; underline: boolean }>({
  size: 'md',
  underline: true,
});

export type TabListProps = Omit<ComponentPropsWithRef<typeof RadixTabs.List>, 'asChild'> & {
  /** md = Figma `type=모바일`(16, 44h), lg = `type=데스크탑`(20, 44h) */
  size?: TabSize;
  /**
   * 선택 탭 아래 2px 줄(기본 true). false = 글자 굵기 · 색만으로 선택을 보인다.
   * FIGMA-CUSTOM: QR 체크인 GUI(`1360:13500` "탭_주문/발급된 티켓" — DS `tab`의 채움 · 테두리를 덮어써 밑줄 없음, 2026-11-14 P13b-GUI)
   * — DS에 없는 변형 → 이 prop. DS 후보(design-system §3, 2단계)
   */
  underline?: boolean;
};

export function TabList({ className, size = 'md', underline = true, ref, ...rest }: TabListProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const mergedRef = useMergedRefs(listRef, ref);
  useTabLineMotion(listRef, underline);
  return (
    <TabSizeContext value={{ size, underline }}>
      <RadixTabs.List
        ref={mergedRef}
        className={className ? `${s.list} ${className}` : s.list}
        {...rest}
      />
    </TabSizeContext>
  );
}

export type TabProps = Omit<ComponentPropsWithRef<typeof RadixTabs.Trigger>, 'asChild'>;

export function Tab({ className, onFocus, onKeyDownCapture, ...rest }: TabProps) {
  const { size, underline } = use(TabSizeContext);
  const cls = s.tab({ size, underline });
  // 누르면 Radix가 코드로 포커스를 옮겨 `:focus-visible`이 붙는다 — 키보드로 왔을 때만 테두리를 보인다
  const quiet = useQuietPointerFocus();
  return (
    <RadixTabs.Trigger
      className={className ? `${cls} ${className}` : cls}
      onFocus={(e) => {
        quiet.onFocus(e);
        onFocus?.(e);
      }}
      onKeyDownCapture={(e) => {
        quiet.onKeyDownCapture(e);
        onKeyDownCapture?.(e);
      }}
      {...rest}
    />
  );
}

export type TabPanelProps = Omit<ComponentPropsWithRef<typeof RadixTabs.Content>, 'asChild'>;

export function TabPanel({ className, ...rest }: TabPanelProps) {
  return (
    <RadixTabs.Content className={className ? `${s.panel} ${className}` : s.panel} {...rest} />
  );
}
