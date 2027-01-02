'use client';

import { type ComponentPropsWithRef, type ReactNode, useRef } from 'react';

import { Icon } from '../../icons/Icon';
import {
  describedBy,
  Field,
  fieldIds,
  type FieldLook,
  initialText,
  useControlId,
  useMergedRefs,
  useTrackedValue,
} from '../Input/Field';
import * as f from '../Input/Input.css';
import * as s from './DatePicker.css';

export type DateTimeFieldProps = Omit<
  ComponentPropsWithRef<'input'>,
  'type' | 'size' | 'children' | 'value' | 'defaultValue'
> & {
  /** 'yyyy-MM-dd'(date) 또는 'HH:mm'(time). 비어 있으면 '' */
  value?: string;
  defaultValue?: string;
  label?: ReactNode;
  helper?: ReactNode;
  error?: string;
  className?: string;
  /** `line` — 밑줄 · 아이콘 20 · 글자 20(GUI `55:3164` · PC `2332:4586`). 기본 `box` */
  look?: Extract<FieldLook, 'box' | 'line'>;
  /**
   * 앞 아이콘 선 굵기 — 기본 `regular` 1.33, `bold` 2. FIGMA-CUSTOM: 새 공연 만들기(gui 82:2978 · 2332:4586)만 굵은 아이콘이라 변형을 뒀다.
   * DS 후보(Figma에서 하나로 정하면 없앤다)
   */
  iconWeight?: 'regular' | 'bold';
};

/** 날짜 칸 기본 상한. 없으면 브라우저가 연도를 6자리까지 받아 `20261017`을 이어 칠 때 월로 넘어가지 않는다 */
const DATE_MAX = '9999-12-31';

/** DatePicker · TimePicker 공용 본체 */
export function DateTimeField({
  kind,
  label,
  helper,
  error,
  className,
  look = 'box',
  iconWeight = 'regular',
  id,
  ref,
  disabled,
  required,
  readOnly,
  value,
  defaultValue,
  placeholder,
  max = kind === 'date' ? DATE_MAX : undefined,
  onChange,
  onClick,
  ...rest
}: DateTimeFieldProps & { kind: 'date' | 'time' }) {
  const controlId = useControlId(id);
  const { helperId, errorId } = fieldIds(controlId);
  const innerRef = useRef<HTMLInputElement>(null);
  const mergedRef = useMergedRefs(innerRef, ref);
  const [current, setCurrent] = useTrackedValue(innerRef, initialText(value, defaultValue));
  const empty = current === '';

  return (
    <Field
      controlId={controlId}
      label={label}
      helper={helper}
      error={error}
      required={required}
      className={look === 'line' ? [s.line, className].filter(Boolean).join(' ') : className}
      look={look}
    >
      <div
        className={f.box}
        data-invalid={error ? 'true' : undefined}
        data-disabled={disabled ? 'true' : undefined}
      >
        <span className={iconWeight === 'bold' ? `${f.adornment} ${s.boldIcon}` : f.adornment}>
          {kind === 'date' ? <Icon name="calendar" /> : <Icon name="clock" />}
        </span>
        <input
          ref={mergedRef}
          id={controlId}
          type={kind}
          className={`${f.control} ${s.control}`}
          data-empty={empty ? 'true' : undefined}
          disabled={disabled}
          required={required}
          readOnly={readOnly}
          max={max}
          value={value}
          defaultValue={defaultValue}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(helper ? helperId : null, error ? errorId : null)}
          onChange={(e) => {
            setCurrent(e.currentTarget.value);
            onChange?.(e);
          }}
          onClick={(e) => {
            onClick?.(e);
            if (disabled || readOnly || e.defaultPrevented) return;
            try {
              // 칸 어디를 눌러도 피커를 연다. 지원하지 않거나(구형) 사용자 동작이 아니면 던진다 — 무시
              e.currentTarget.showPicker();
            } catch {}
          }}
          {...rest}
        />
        {empty && placeholder && (
          <span className={s.placeholder} aria-hidden>
            {placeholder}
          </span>
        )}
      </div>
    </Field>
  );
}
