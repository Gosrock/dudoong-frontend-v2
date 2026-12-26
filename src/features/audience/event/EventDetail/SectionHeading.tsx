import type { ReactNode } from 'react';

import { Txt } from '@/ui/primitives/Txt';
import { colors } from '@/ui/theme/colors';

import * as s from './SectionHeading.css';

/**
 * 공연 상세 섹션 머리(GUI `2543:3885`, Design Sync #674) — 별 + 제목(모바일 `Label/lg-emphasized` 16 · PC `Heading/lg-emphasized` 24 `2569:22985`), 그 아래 8에 손그림 물결선.
 * FIGMA-CUSTOM: 별(gui 2543:3888 "Vector") · 물결선(gui 2543:3887 "Line 51") 커스텀 → 커스텀 SectionHeading. DS에 없는 벡터를 Figma에서 그대로 옮김
 */
export function SectionHeading({ children }: { children: ReactNode }) {
  return (
    <div>
      <div className={s.row}>
        <svg className={s.star} width={17} height={16} viewBox="0 0 17 16" aria-hidden>
          <path
            fill="currentColor"
            d="M10.2796 0C12.7674 0.0134156 11.5487 4.59454 11.1768 5.95077C12.5534 5.92492 16.0997 5.95566 16.9878 6.92633C17.2439 8.35858 13.3875 9.19748 12.1998 9.57298C12.8569 10.6592 14.2653 13.2206 13.9632 14.4206C12.9034 15.4732 9.93025 12.3676 9.12288 11.5579C8.53844 12.8459 7.55727 15.6951 6.02359 16C4.84095 14.9147 5.49373 12.6142 5.71665 11.177C4.41123 11.4894 0.92748 12.6335 0 11.7607C0.0284013 10.6809 4.04245 8.44299 5.08487 7.91294C4.29895 7.22204 0.488141 4.38549 1.75377 3.40028C3.10801 3.14804 6.11515 4.54409 7.5293 5.09665C8.0778 3.69374 9.3035 1.17582 10.2796 0Z"
          />
        </svg>
        <Txt as="h2" typography="labelLgEmphasized" color={colors.textPrimary} className={s.title}>
          {children}
        </Txt>
      </div>
      <div className={s.wave} aria-hidden />
    </div>
  );
}
