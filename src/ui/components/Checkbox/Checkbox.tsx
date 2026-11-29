'use client';

import * as RadixCheckbox from '@radix-ui/react-checkbox';
import type { ComponentPropsWithRef, ReactNode } from 'react';

import { Icon } from '../../icons/Icon';
import * as s from './Checkbox.css';

export type CheckboxShape = 'round' | 'square' | 'none';

export type CheckboxProps = Omit<
  ComponentPropsWithRef<typeof RadixCheckbox.Root>,
  'asChild' | 'children' | 'checked' | 'defaultChecked' | 'onCheckedChange'
> & {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  /** 옆 글자. 없으면 `aria-label`이나 바깥 `<label htmlFor>`로 이름을 준다 */
  label?: ReactNode;
  /**
   * Figma `type` round(원형, 기본) · square(모서리 4) · no fill(`none` — 테두리 · 채움 없이 ✓만, 꺼짐은 회색 ✓, #400 2026-11-29).
   * `type`은 버튼 속성과 겹쳐 `shape`로 부른다(2026-11-01)
   */
  shape?: CheckboxShape;
  /** 켜짐 색 — 기본 검정(DS `Box`), `brand`는 보라. FIGMA-CUSTOM: 공연 취소 확인 체크(gui 1913:37303 "Box" 채움 덮어씀) → 변형. DS 후보 */
  tone?: 'default' | 'brand';
};

/**
 * Figma Checkbox(`Box`, `type` round/square). 동작은 Radix Checkbox — Space로 토글, role=checkbox.
 * indeterminate는 쓰는 곳이 없어 받지 않는다(design-system §3). `register`로 묶을 수 없다 — RHF는 Controller.
 */
export function Checkbox({
  label,
  shape = 'round',
  tone = 'default',
  className,
  onCheckedChange,
  disabled,
  ...rest
}: CheckboxProps) {
  const box = (
    <RadixCheckbox.Root
      className={[s.root({ shape, tone }), className].filter(Boolean).join(' ')}
      disabled={disabled}
      onCheckedChange={(c) => onCheckedChange?.(c === true)}
      {...rest}
    >
      {/* no fill은 꺼져도 회색 ✓가 보인다 — 늘 그린다 */}
      <RadixCheckbox.Indicator className={s.indicator} forceMount={shape === 'none' || undefined}>
        <Icon name="check" size={12} />
      </RadixCheckbox.Indicator>
    </RadixCheckbox.Root>
  );
  if (!label) return box;
  return (
    <label className={s.label} data-disabled={disabled ? 'true' : undefined}>
      {box}
      {label}
    </label>
  );
}

/**
 * 입력이 아닌 체크 표시 — 모양만 `Checkbox`(Figma `Box`)와 같다. 행 전체가 링크인 목록(대시보드 `필수 체크리스트`)처럼
 * 칸 자체를 누르지 않는 곳에 쓴다. 읽는 사람에게는 감춘다(완료 여부는 부르는 쪽 글자로 알린다)
 */
export function CheckboxMark({
  checked,
  shape = 'round',
  className,
}: {
  checked: boolean;
  shape?: CheckboxShape;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={[s.root({ shape }), s.mark, className].filter(Boolean).join(' ')}
      data-state={checked ? 'checked' : 'unchecked'}
    >
      {(checked || shape === 'none') && <Icon name="check" size={12} />}
    </span>
  );
}
