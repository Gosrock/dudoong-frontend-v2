'use client';

import { type ComponentPropsWithRef, type ReactNode, useRef } from 'react';

import {
  describedBy,
  Field,
  fieldIds,
  type FieldLook,
  initialText,
  useControlId,
  useMergedRefs,
  useTrackedValue,
} from './Field';
import * as s from './Input.css';

export type InputProps = Omit<ComponentPropsWithRef<'input'>, 'size' | 'children'> & {
  label?: ReactNode;
  helper?: ReactNode;
  /** 있으면 테두리 `status/error` + 칸 아래 문구 */
  error?: string;
  /**
   * 문구 없이 테두리만 `status/error`(`aria-invalid`). 문구를 칸 밖(여러 칸을 묶은 줄 아래 등)에 둘 때 — 그 문구의 id를
   * `aria-describedby`로 넘긴다(GUI 멤버 초대 `1427:4143`: 이메일 + 역할 줄 아래 빨간 사유)
   */
  invalid?: boolean;
  /** 앞쪽 아이콘(Figma icon input). `<Icon name="calendar" />`처럼 넘기면 20 자리에 16으로 그린다(Figma 2026-10-31) */
  leading?: ReactNode;
  /** 뒤쪽 단위 글자(Figma text input "원") */
  trailing?: ReactNode;
  /** `maxLength`가 있을 때 글자 수 카운터를 보일지. 기본 true */
  showCount?: boolean;
  /** 칸 모양 — `line`(라벨 있는 큰 글자) · `lineCompact`(줄 안 칸)는 밑줄만, `lineMobile`은 1024 아래만. 기본 `box` */
  look?: FieldLook;
  /** 바깥 틀(라벨·칸·에러 묶음)의 class */
  className?: string;
  /** 네이티브 input의 class */
  inputClassName?: string;
};

/**
 * Figma Input 3종(input field · text input · icon input)을 하나로 둔다.
 * 네이티브 `<input>`에 ref를 넘기므로 react-hook-form `register`를 그대로 펼칠 수 있다.
 *
 * ```tsx
 * <Input label="티켓 이름" required maxLength={12} error={errors.name?.message} {...register('name')} />
 * <Input inputMode="numeric" trailing="원" {...register('price')} />
 * ```
 */
export function Input({
  label,
  helper,
  error,
  invalid,
  leading,
  trailing,
  showCount = true,
  look,
  className,
  inputClassName,
  id,
  ref,
  disabled,
  required,
  maxLength,
  value,
  defaultValue,
  onChange,
  ...rest
}: InputProps) {
  const controlId = useControlId(id);
  const { helperId, errorId } = fieldIds(controlId);
  const innerRef = useRef<HTMLInputElement>(null);
  const mergedRef = useMergedRefs(innerRef, ref);
  const [current, setCurrent] = useTrackedValue(innerRef, initialText(value, defaultValue));
  const count =
    maxLength != null && showCount ? { length: current.length, max: maxLength } : undefined;

  return (
    <Field
      controlId={controlId}
      label={label}
      helper={helper}
      error={error}
      required={required}
      count={count}
      className={className}
      look={look}
    >
      <div
        className={s.box}
        data-invalid={error || invalid ? 'true' : undefined}
        data-disabled={disabled ? 'true' : undefined}
      >
        {leading && <span className={s.adornment}>{leading}</span>}
        <input
          ref={mergedRef}
          id={controlId}
          className={inputClassName ? `${s.control} ${inputClassName}` : s.control}
          disabled={disabled}
          required={required}
          maxLength={maxLength}
          value={value}
          defaultValue={defaultValue}
          aria-invalid={error || invalid ? true : undefined}
          aria-describedby={describedBy(helper ? helperId : null, error ? errorId : null)}
          onChange={(e) => {
            setCurrent(e.currentTarget.value);
            onChange?.(e);
          }}
          {...rest}
        />
        {trailing && <span className={s.adornment}>{trailing}</span>}
      </div>
    </Field>
  );
}
