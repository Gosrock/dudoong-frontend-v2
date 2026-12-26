import { style } from '@vanilla-extract/css';

import { vars } from '@/ui/theme/tokens.css';
import { typography } from '@/ui/theme/typography.css';

/** 취소 기한 줄 — `Label/md` 14 500 · `text/secondary-label`, 양끝(GUI `2251:12640`) */
export const deadlineRow = style([
  typography.labelMd,
  {
    display: 'flex',
    justifyContent: 'space-between',
    gap: vars.space[2],
    color: vars.color.text.secondaryLabel,
  },
]);
