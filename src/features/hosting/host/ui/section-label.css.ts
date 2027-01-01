import { style } from '@vanilla-extract/css';

import { media } from '@/ui/theme/breakpoints';
import { textOf } from '@/ui/theme/text-style';

/** 설정 묶음 제목(연락처 · 프로필 · 커버) — 모바일은 밑줄 칸 라벨과 같은 14/500(`1452:40541`), PC는 라벨 기본 18/700 */
export const sectionLabel = style({
  '@media': { [media.belowDesktop]: { selectors: { '&&': textOf('labelMd') } } },
});
