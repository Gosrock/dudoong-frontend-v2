'use client';

import { useState } from 'react';

import { Icon } from '../../icons/Icon';
import { Txt } from '../../primitives/Txt';
import { colors } from '../../theme/colors';
import { DropdownMenu } from '../DropdownMenu/DropdownMenu';
import * as s from './SortButton.css';

export type SortOption<T extends string> = {
  value: T;
  label: string;
  /** 서버에 아직 없는 정렬 — 메뉴에 보이되 고를 수 없다 */
  disabled?: boolean;
};

export type SortButtonProps<T extends string> = {
  options: readonly SortOption<T>[];
  value: T;
  onChange: (value: T) => void;
};

/**
 * DS SortButton(라벨 + chevron 12, 간격 4) + 누르면 DS `dropdown`(고른 항목 ✓). 열리면 chevron이 위를 본다
 * (GUI `2369:1149` 관심호스트 - 정렬 메뉴 펼침, Design Sync #534 — 메뉴는 버튼 아래 8 · 오른쪽 끝 맞춤).
 * 고를 수 있는 항목이 하나뿐인 화면(주문내역 · 알림함 — 서버 정렬 하나, B75)도 같은 버튼을 쓰고 다른 항목은 `disabled`로 둔다.
 */
export function SortButton<T extends string>({ options, value, onChange }: SortButtonProps<T>) {
  const [open, setOpen] = useState(false);
  const label = options.find((o) => o.value === value)?.label ?? options[0]?.label ?? '';
  return (
    <DropdownMenu
      open={open}
      onOpenChange={setOpen}
      sideOffset={8}
      trigger={
        <button type="button" className={s.button} aria-label={`정렬: ${label}`}>
          <Txt typography="labelMd" color={colors.textPrimaryLabel}>
            {label}
          </Txt>
          {open ? <Icon name="chevron-up" size={12} /> : <Icon name="chevron-down" size={12} />}
        </button>
      }
      items={options.map((o) => ({
        label: o.label,
        selected: o.value === value,
        disabled: o.disabled,
        onSelect: () => {
          if (o.value !== value) onChange(o.value);
        },
      }))}
    />
  );
}
