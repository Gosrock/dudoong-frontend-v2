'use client';

import * as Select from '@radix-ui/react-select';
import type { ReactNode, Ref } from 'react';

import { useQuietPointerFocus } from '../../hooks/useQuietOpenFocus';
import { Icon } from '../../icons/Icon';
import { dropdownSurface } from '../../theme/surface.css';
import { describedBy, Field, fieldIds, type FieldLook, useControlId } from '../Input/Field';
import * as f from '../Input/Input.css';
import * as s from './Dropdown.css';

export type DropdownOption = {
  /** 빈 문자열은 쓸 수 없다(Radix Select가 placeholder 되돌리기에 쓴다) */
  value: string;
  label: ReactNode;
  disabled?: boolean;
};

export type DropdownProps = {
  options: DropdownOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** 선택 전 글자. 제어형에서 value를 ''로 두면 다시 보인다 */
  placeholder?: ReactNode;
  /** 선택 전 글자 색 — `tertiary`(기본, 입력 칸 안내 글자와 같음) · `primary` 검정(새 호스트 만들기 연락처 유형 gui `61:3484` · `2332:4048`) */
  placeholderTone?: 'tertiary' | 'primary';
  disabled?: boolean;
  error?: string;
  label?: ReactNode;
  helper?: ReactNode;
  required?: boolean;
  /** 네이티브 폼 제출용 숨은 select 이름 */
  name?: string;
  id?: string;
  /** 트리거 버튼. RHF Controller의 `field.ref`를 넘기면 검증 실패 때 포커스가 간다 */
  ref?: Ref<HTMLButtonElement>;
  onBlur?: () => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  'aria-label'?: string;
  className?: string;
  /**
   * `lineCompact` — 밑줄 + ⌄(DS `dropdown2` `1253:2028`). `lineCompactMobile`은 1024 아래에서만 — 목록 자리는 `box`와 같아
   * 모바일은 쓰는 쪽이 바텀시트를 연다(`ContactRows`). 기본 `box`
   */
  look?: Extract<FieldLook, 'box' | 'lineCompact' | 'lineCompactMobile'>;
  /** 네모 칸(`box`)의 아이콘을 1024 아래에서만 ⌄로 — 모바일에서 목록 대신 시트를 여는 칸(기본 정보 문의처 `748:33513`) */
  mobileChevron?: boolean;
  /** 목록이 열리는 쪽(Radix Select `side`). 기본 아래 — 공간이 모자라면 Radix가 반대쪽으로 뒤집는다 */
  side?: 'top' | 'bottom';
  /** 칸과 목록 사이(기본 4, `lineCompact`는 −2 — 밑줄에 겹친다 GUI `2332:4479`). 음수면 칸을 덮는다 — 멤버 초대 시트의 역할 목록(GUI `1467:5219`) */
  sideOffset?: number;
};

/**
 * Figma Dropdown(트리거 + dropdown item). 동작은 Radix Select — 키보드(↑↓ · Enter · Space · Esc · 글자 검색),
 * 스크린리더 listbox 속성을 Radix가 맡는다. `register`로 묶을 수 없다 — RHF는 Controller로 쓴다.
 */
export function Dropdown({
  options,
  value,
  defaultValue,
  onValueChange,
  placeholder,
  placeholderTone = 'tertiary',
  disabled,
  error,
  label,
  helper,
  required,
  name,
  id,
  ref,
  onBlur,
  open,
  defaultOpen,
  onOpenChange,
  'aria-label': ariaLabel,
  className,
  look = 'box',
  mobileChevron = false,
  side = 'bottom',
  sideOffset = look === 'lineCompact' ? -2 : 4,
}: DropdownProps) {
  const controlId = useControlId(id);
  const { helperId, errorId } = fieldIds(controlId);
  const quiet = useQuietPointerFocus();
  return (
    <Field
      controlId={controlId}
      label={label}
      helper={helper}
      error={error}
      required={required}
      className={className}
      look={look}
    >
      <Select.Root
        value={value}
        defaultValue={defaultValue}
        onValueChange={onValueChange}
        open={open}
        defaultOpen={defaultOpen}
        onOpenChange={onOpenChange}
        disabled={disabled}
        required={required}
        name={name}
      >
        <Select.Trigger
          ref={ref}
          id={controlId}
          className={`${f.box} ${s.trigger}`}
          data-invalid={error ? 'true' : undefined}
          aria-label={ariaLabel}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(helper ? helperId : null, error ? errorId : null)}
          onFocus={quiet.onFocus}
          onKeyDownCapture={quiet.onKeyDownCapture}
          onBlur={onBlur}
        >
          <span className={s.value} data-placeholder-tone={placeholderTone}>
            <Select.Value placeholder={placeholder} />
          </span>
          <Select.Icon className={s.icon} data-look={look}>
            {look === 'box' && mobileChevron && (
              <Icon name="chevron-down" className={s.boxMobileIcon} />
            )}
            {look !== 'lineCompact' && (
              <Icon
                name="up-down"
                className={
                  look === 'lineCompactMobile' || mobileChevron ? s.desktopIcon : undefined
                }
              />
            )}
            {look !== 'box' && (
              <Icon
                name="chevron-down"
                className={look === 'lineCompactMobile' ? s.mobileIcon : undefined}
              />
            )}
          </Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Content
            className={`${dropdownSurface} ${s.content}`}
            position="popper"
            side={side}
            sideOffset={sideOffset}
            // 밑줄 칸은 왼쪽 여백이 없어 목록을 8 내밀어 항목 상자를 글자에 맞춘다(GUI `2332:4479`)
            alignOffset={look === 'lineCompact' ? -8 : 0}
          >
            <Select.Viewport className={s.viewport}>
              {options.map((o) => (
                <Select.Item key={o.value} value={o.value} disabled={o.disabled} className={s.item}>
                  <Select.ItemText>{o.label}</Select.ItemText>
                  <Select.ItemIndicator className={s.itemIndicator}>
                    <Icon name="check" size={12} />
                  </Select.ItemIndicator>
                </Select.Item>
              ))}
            </Select.Viewport>
          </Select.Content>
        </Select.Portal>
      </Select.Root>
    </Field>
  );
}
