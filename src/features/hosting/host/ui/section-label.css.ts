import { style } from '@vanilla-extract/css';

import { media } from '@/ui/theme/breakpoints';
import { textOf } from '@/ui/theme/text-style';

/** 설정 묶음 제목(연락처 · 프로필 · 커버) — 밑줄 칸 라벨과 같은 모바일 14/500(`1452:40541`) · PC 16/500(`1496:12683`) */
export const sectionLabel = style({
  selectors: { '&&': textOf('labelLgMedium') },
  '@media': { [media.belowDesktop]: { selectors: { '&&': textOf('labelMd') } } },
});
