import type { CSSProperties, ReactNode } from 'react';

import { formatDday } from '@/api/shared/dday';
import { formatWon } from '@/utils/money';

import { Icon } from '../../icons/Icon';
import { chip, type ChipColor, type ChipTheme, removable, removeIcon } from './Chip.css';

export type { ChipColor, ChipTheme };

export type ChipProps = {
  /** sm 22h(기본) · lg 25h */
  size?: 'sm' | 'lg';
  /** Figma `variant` — square 모서리 8(기본) · round 알약 */
  shape?: 'square' | 'round';
  /** 기본 grey */
  color?: ChipColor;
  /** weak 옅은 배경(기본) · fill 진한 배경 · border 테두리만 */
  theme?: ChipTheme;
  /** 좌우 8 → 10(`size="sm"`에만). 화면이 옛 `Concert state chip` small로 그린 곳 — 호스트 공연 카드 "준비중" */
  wide?: boolean;
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
};

/** money option chip 금액 표기 — Figma "+ N 원"(부호 뒤 한 칸). 칩 밖의 추가금은 `formatSignedWon`(`src/utils/money.ts`) */
export const formatOptionAmount = (amount: number) =>
  `${amount < 0 ? '-' : '+'} ${formatWon(Math.abs(amount))}`;

/** 공연 D-day 글자 — 정의는 `src/api/shared/dday.ts`(한 곳). 기존 import 경로를 위해 다시 내보낸다 */
export { formatDday };

/**
 * Figma `tag_v2` 범용 칩. 모양만 고른다 — 서버 상태(티켓 상태, 공연 단계 등) → 색은 쓰는 Phase가 정한다
 * (옛 Tag 5종의 색 대응은 design-system §3 "옛 Tag → tag_v2"). 훅이 없어 서버 컴포넌트에서도 쓴다.
 */
export function Chip({
  size = 'sm',
  shape = 'square',
  color = 'grey',
  theme = 'weak',
  wide = false,
  children,
  className,
  style,
}: ChipProps) {
  const cls = chip({ size, shape, color, theme, wide });
  return (
    <span
      className={className ? `${cls} ${className}` : cls}
      style={style}
      data-color={color}
      data-theme={theme}
    >
      {children}
    </span>
  );
}

export type RemovableChipProps = Omit<ChipProps, 'children' | 'wide'> & {
  /** 칩 글자 */
  label: string;
  /** ✕(칩 전체)를 누르면 — 칩 하나가 버튼 하나다 */
  onRemove: () => void;
  /** 읽어 주는 이름. 기본 "<label> 빼기" */
  removeLabel?: string;
};

/**
 * `tag_v2` + 끝에 ✕(`ic_close` 12) — 고른 값을 칩으로 보여 주고 눌러 뺀다. 칩 전체가 버튼이다(22h는 ✕만 누르기에 작다).
 * Figma GUI `2168:5599`(공연 리스트 고른 태그, Design Sync #395 · #396)가 `tag_v2`를 떼어 ✕를 붙인 모양 — 오른쪽 패딩 4 · 간격 1.
 */
export function RemovableChip({
  size = 'sm',
  shape = 'round',
  color = 'grey',
  theme = 'weak',
  label,
  onRemove,
  removeLabel,
  className,
  style,
}: RemovableChipProps) {
  const cls = `${chip({ size, shape, color, theme })} ${removable}`;
  return (
    <button
      type="button"
      className={className ? `${cls} ${className}` : cls}
      style={style}
      data-color={color}
      data-theme={theme}
      aria-label={removeLabel ?? `${label} 빼기`}
      onClick={onRemove}
    >
      {label}
      <span className={removeIcon} aria-hidden>
        <Icon name="close" size={12} />
      </span>
    </button>
  );
}
