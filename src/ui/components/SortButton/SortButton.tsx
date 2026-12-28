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
  /** 라벨 글자 — `md` Label/md 14(기본) · `sm` Label/sm 12(공연 둘러보기 GUI `2168:5517`, #672) */
  size?: 'sm' | 'md';
};

/**
 * DS SortButton(라벨 + chevron 12, 간격 4) + 누르면 DS `dropdown`(고른 항목 ✓). 열리면 chevron이 위를 본다
 * (GUI `2369:1149` 관심호스트 - 정렬 메뉴 펼침, Design Sync #534 — 메뉴는 버튼 아래 8 · 오른쪽 끝 맞춤).
 * 서버에 아직 없는 정렬은 메뉴에 보이되 `disabled`로 둔다.
 */
export function SortButton<T extends string>({
  options,
  value,
  onChange,
  size = 'md',
}: SortButtonProps<T>) {
  const [open, setOpen] = useState(false);
  const label = options.find((o) => o.value === value)?.label ?? options[0]?.label ?? '';
  return (
    <DropdownMenu
      open={open}
      onOpenChange={setOpen}
      sideOffset={8}
      trigger={
        <button type="button" className={s.button} aria-label={`정렬: ${label}`}>
          <Txt typography={size === 'sm' ? 'labelSm' : 'labelMd'} color={colors.textPrimaryLabel}>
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
