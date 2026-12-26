'use client';

import { VisuallyHidden } from '@radix-ui/react-visually-hidden';
import { type ReactNode, useId } from 'react';

import type { TicketOptionType } from '@/api/ticket-item/schema';
import { Chip } from '@/ui/components/Chip/Chip';
import { Toggle } from '@/ui/components/Toggle/Toggle';
import { Icon } from '@/ui/icons/Icon';
import { Txt } from '@/ui/primitives/Txt';
import { formatSignedWon } from '@/utils/money';

import * as s from './TicketParts.css';

/** 옵션 응답 형식 라벨(GUI 칩 "주관식" · "네/아니오". 객관식은 v1 옵션만) */
export function optionTypeLabel(type: TicketOptionType | null) {
  return type === 'YES_NO' ? '네/아니오' : type === 'SUBJECTIVE' ? '주관식' : '객관식';
}

/** 옵션 칩 둘 — 응답 형식(grey weak round) + 추가금(violet fill round, 0원이면 없음) */
export function OptionChips({
  type,
  yesAdditionalPrice,
}: {
  type: TicketOptionType | null;
  yesAdditionalPrice: number | null;
}) {
  return (
    <span className={s.chips}>
      <Chip shape="round" color="grey" theme="weak">
        {optionTypeLabel(type)}
      </Chip>
      {type === 'YES_NO' && (yesAdditionalPrice ?? 0) > 0 && (
        <Chip shape="round" color="violet" theme="fill">
          {formatSignedWon(yesAdditionalPrice ?? 0)}
        </Chip>
      )}
    </span>
  );
}

// FIGMA-CUSTOM: 옵션 행(gui 915:2516 "티켓 옵션 행" 로컬 컴포넌트) 커스텀 → 커스텀 TicketParts.css.ts. DS 후보(design-system §3)
/**
 * 옵션 행(GUI `티켓 옵션 행` — 상태 기본: 오른쪽 ✕ = 이 티켓에서 떼기 · 판매 발생: 오른쪽 › = 상세).
 * 행 본문을 누르면 상세(`onOpen`). `onDetach`가 있으면 ✕, 없으면 ›. 둘 다 없으면 보기만(가이드 예시)
 */
export function OptionRow({
  name,
  type,
  yesAdditionalPrice,
  onOpen,
  onDetach,
  detachDisabled,
}: {
  name: string;
  type: TicketOptionType | null;
  yesAdditionalPrice: number | null;
  onOpen?: () => void;
  onDetach?: () => void;
  detachDisabled?: boolean;
}) {
  const body = (
    <>
      <Txt typography="bodyMd" className={s.optionName}>
        {name}
      </Txt>
      <OptionChips type={type} yesAdditionalPrice={yesAdditionalPrice} />
    </>
  );
  // 이름 = 보이는 옵션 이름 · 칩 + "옵션 상세"(aria-label로 덮으면 칩이 읽히지 않는다 — WCAG 2.5.3, P14 접근성)
  const detailSuffix = <VisuallyHidden> 옵션 상세</VisuallyHidden>;
  if (!onOpen) {
    return (
      <div className={s.optionRow}>
        <span className={s.optionRowBody}>{body}</span>
        <span className={s.optionTrail} aria-hidden>
          <Icon name="chevron-right" size={16} />
        </span>
      </div>
    );
  }
  if (!onDetach) {
    return (
      <button type="button" className={s.optionRowButton} onClick={onOpen}>
        <span className={s.optionRowBody}>{body}</span>
        {detailSuffix}
        <span className={s.optionTrail} aria-hidden>
          <Icon name="chevron-right" size={16} />
        </span>
      </button>
    );
  }
  return (
    <div className={s.optionRow}>
      <button type="button" className={s.optionRowBody} onClick={onOpen}>
        {body}
        {detailSuffix}
      </button>
      <button
        type="button"
        className={s.optionTrail}
        aria-label={`${name} 옵션 빼기`}
        disabled={detachDisabled}
        onClick={onDetach}
      >
        <Icon name="close" className={s.detachIcon} />
      </button>
    </div>
  );
}

/**
 * 토글 칸(GUI 관리자 승인 여부 · 재고 정보 공개 · 구매 가능 매수 제한 · 판매 기간 설정 · '네' 선택 시 가격 추가하기):
 * 제목 `Heading/md2 - emphasized`(+ ⓘ) · 안내 `Body/md` | DS Toggle. 토글 이름은 제목, 설명은 안내(id로 묶어 토글이 막히면 두 글자도
 * 비활성 컨트롤의 글자임이 드러난다 — ⓘ는 막히지 않아 칸 전체를 `aria-disabled`로 두지 않는다). `children`은 토글 아래(금액 칸 등)
 */
export function ToggleSection({
  title,
  description,
  checked,
  onCheckedChange,
  disabled,
  onInfo,
  infoLabel,
  dimmed,
  dimmedToggle,
  contentGap = 'default',
  children,
  testId,
}: {
  title: string;
  description?: ReactNode;
  checked: boolean;
  onCheckedChange: (on: boolean) => void;
  disabled?: boolean;
  /** 제목 옆 ⓘ(`information` 16)를 누르면 */
  onInfo?: () => void;
  infoLabel?: string;
  /** 제목 · 안내 글을 흐리게(잠긴 칸) */
  dimmed?: boolean;
  /** 토글도 한 번 더 흐리게(판매된 티켓의 승인 여부) */
  dimmedToggle?: boolean;
  /** 머리 → `children` 간격(`TicketParts.css.ts` toggleContent) */
  contentGap?: keyof typeof s.toggleContent;
  children?: ReactNode;
  testId?: string;
}) {
  const titleId = useId();
  const descriptionId = useId();
  return (
    <div
      className={s.toggleSection}
      // a11y e2e가 잠긴 칸의 안내 글만 대비에서 빼는 표시
      data-locked={dimmed && disabled ? '' : undefined}
      data-testid={testId}
    >
      <div className={s.toggleHead}>
        <div className={s.toggleText}>
          <h2 className={s.toggleTitle}>
            <Txt
              id={titleId}
              typography="headingMd2Emphasized"
              className={dimmed ? s.dimmed : undefined}
            >
              {title}
            </Txt>
            {onInfo && (
              <button
                type="button"
                className={s.infoButton}
                aria-label={infoLabel ?? `${title} 설명`}
                onClick={onInfo}
              >
                <Icon name="information" size={16} />
              </button>
            )}
          </h2>
          {description && (
            <Txt
              as="p"
              id={descriptionId}
              typography="bodyMd"
              className={dimmed ? `${s.preLine} ${s.dimmed}` : s.preLine}
            >
              {description}
            </Txt>
          )}
        </div>
        <Toggle
          className={dimmedToggle ? s.dimmedToggle : undefined}
          aria-labelledby={titleId}
          aria-describedby={description ? descriptionId : undefined}
          checked={checked}
          disabled={disabled}
          onCheckedChange={onCheckedChange}
        />
      </div>
      {children && <div className={s.toggleContent[contentGap]}>{children}</div>}
    </div>
  );
}
