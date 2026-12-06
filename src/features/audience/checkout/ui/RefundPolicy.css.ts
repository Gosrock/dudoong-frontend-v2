import { style } from '@vanilla-extract/css';

import { vars } from '@/ui/theme/tokens.css';
import { typography } from '@/ui/theme/typography.css';

/** 취소 기한 줄 — `Label/md-emphasized` 14 · `text/secondary-label`, 양끝(GUI `1952:50158`) */
export const deadlineRow = style([
  typography.labelMdEmphasized,
  {
    display: 'flex',
    justifyContent: 'space-between',
    gap: vars.space[2],
    color: vars.color.text.secondaryLabel,
  },
]);
