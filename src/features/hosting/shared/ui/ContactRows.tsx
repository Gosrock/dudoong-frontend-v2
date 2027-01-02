'use client';

import { useState } from 'react';
import type { UseFormRegisterReturn } from 'react-hook-form';

import type { HostContactType } from '@/api/host/schema';
import {
  contactPlaceholder,
  HOST_CONTACT_OPTIONS,
  type HostContactInput,
} from '@/features/hosting/shared/model/host-fields';
import { Dropdown, type DropdownProps } from '@/ui/components/Dropdown/Dropdown';
import { Input } from '@/ui/components/Input/Input';
import { Icon } from '@/ui/icons/Icon';
import { breakpoints } from '@/ui/theme/breakpoints';

import * as s from './ContactRows.css';
import { openContactTypeSheet } from './ContactTypeSheet';

const OPTIONS = HOST_CONTACT_OPTIONS.map((o) => ({ value: o.type, label: o.label }));

/**
 * 연락처(호스트) · 문의처(공연) 줄 — 유형 드롭다운 + 값 + ✕. 호스트 만들기 · 간편 공연 만들기 Step1 · 호스트 설정 · 공연 기본 정보가 같이 쓴다.
 * 줄 키는 `useFieldArray`의 `id`, 값 칸은 RHF `register`, 유형은 훅의 `setType`(바뀐 칸 표시까지). 모양(클래스)은 화면마다 다르다
 */
export function ContactRows({
  noun,
  rows,
  values,
  register,
  setType,
  errorOf,
  maxLengthOf,
  canRemove,
  onRemove,
  readOnly = false,
  emptyPlaceholder,
  typePlaceholderTone,
  line = false,
  classes,
}: {
  /** 라벨 이름 — "연락처"(호스트) · "문의처"(공연) */
  noun: '연락처' | '문의처';
  /** `useFieldArray` 줄(키) */
  rows: readonly { id: string }[];
  /** 지금 값(유형별 placeholder · 길이) */
  values: readonly HostContactInput[];
  register: (index: number) => UseFormRegisterReturn;
  setType: (index: number, type: HostContactType) => void;
  /** 보일 칸 오류(언제 보일지는 화면이 정한다) */
  errorOf: (index: number) => string | undefined;
  maxLengthOf: (type: HostContactType | null) => number;
  canRemove: boolean;
  onRemove: (index: number) => void;
  readOnly?: boolean;
  /**
   * 유형을 고르기 전과 이메일일 때의 값 칸 placeholder(새 호스트 만들기 `61:3484` "du@dudoong.com" — 모바일 글자 20이라
   * "example@dudoong.com"은 잘린다, #834). 없으면 고르기 전은 비우고 이메일은 기본 문구
   */
  emptyPlaceholder?: string;
  /** "유형 선택" 글자 색 — 새 호스트 만들기는 검정(`61:3484`), 호스트 설정 · 기본 정보는 회색(`1586:15515`) */
  typePlaceholderTone?: 'tertiary' | 'primary';
  /**
   * 밑줄 칸 + 회색 동그라미 ✕(새 호스트 만들기 `61:3484` · PC `2331:55316`). 유형은 모바일만 바텀시트로 고른다(`2783:110000`, #825).
   * `mobile`이면 1024 아래에서만 — 호스트 설정(`1478:9437`, PC `1586:15515`는 네모 칸 + ✕)
   */
  line?: boolean | 'mobile';
  classes: { row: string; type: string; value: string; remove: string };
}) {
  const look = lookOf(line);
  return rows.map((row, i) => {
    const type = values[i]?.type ?? null;
    return (
      <div key={row.id} className={classes.row} data-testid="contact-row">
        <TypeDropdown
          look={look}
          type={type}
          onSelect={(t) => setType(i, t)}
          className={classes.type}
          aria-label={`${noun} 유형 ${i + 1}`}
          placeholder="유형 선택"
          placeholderTone={typePlaceholderTone}
          disabled={readOnly}
        />
        <Input
          className={classes.value}
          look={look}
          aria-label={`${noun} ${i + 1}`}
          placeholder={
            (type === 'EMAIL' ? emptyPlaceholder : null) ??
            contactPlaceholder(type) ??
            emptyPlaceholder
          }
          maxLength={maxLengthOf(type)}
          showCount={false}
          readOnly={readOnly}
          error={errorOf(i)}
          {...register(i)}
        />
        {canRemove && (
          <button
            type="button"
            className={classes.remove}
            aria-label={`${noun} ${i + 1} 삭제`}
            onClick={() => onRemove(i)}
          >
            <RemoveIcon look={look} />
          </button>
        )}
      </div>
    );
  });
}

type RowLook = 'box' | 'lineCompact' | 'lineCompactMobile';

function lookOf(line: boolean | 'mobile'): RowLook {
  if (line === 'mobile') return 'lineCompactMobile';
  return line ? 'lineCompact' : 'box';
}

/** 삭제 그림 — 밑줄 칸은 회색 동그라미 ✕. 네모 칸 · 모바일만 밑줄은 둘 다 그리고 CSS가 폭마다 하나만 보인다 */
function RemoveIcon({ look }: { look: RowLook }) {
  switch (look) {
    case 'box':
      // 모바일은 회색 동그라미 ✕ 20, PC는 ✕ 24(기본 정보 `2959:55550` · `748:35292`)
      return <RemoveIconByWidth />;
    case 'lineCompact':
      return <Icon name="circle-reject" variant="filled" className={s.removeLine} />;
    case 'lineCompactMobile':
      return <RemoveIconByWidth />;
  }
}

function RemoveIconByWidth() {
  return (
    <>
      <Icon name="circle-reject" variant="filled" className={`${s.removeLine} ${s.mobileOnly}`} />
      <Icon name="close" className={s.desktopOnly} />
    </>
  );
}

/** 유형 드롭다운. 1024 아래에서는 목록 대신 바텀시트를 연다(기본 정보도 — `2991:69863`, #904) — 칸은 같은 DOM이고 누를 때 폭을 본다 */
function TypeDropdown({
  look,
  type,
  onSelect,
  ...props
}: {
  look: RowLook;
  type: HostContactType | null;
  onSelect: (type: HostContactType) => void;
} & Pick<
  DropdownProps,
  'className' | 'aria-label' | 'placeholder' | 'placeholderTone' | 'disabled'
>) {
  const [open, setOpen] = useState(false);
  return (
    <Dropdown
      {...props}
      look={look}
      mobileChevron
      options={OPTIONS}
      value={type ?? ''}
      onValueChange={(v) => v && onSelect(v as HostContactType)}
      open={open}
      onOpenChange={(next) => {
        if (next && window.innerWidth < breakpoints.desktop) {
          openContactTypeSheet(type, onSelect);
          return;
        }
        setOpen(next);
      }}
    />
  );
}
