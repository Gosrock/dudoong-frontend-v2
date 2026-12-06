import { style } from '@vanilla-extract/css';

import { media } from '../../theme/breakpoints';

/**
 * PC(1024~)에서 숨김 — `hideCancelOnDesktop`의 [취소](✕가 대신한다, GUI 권한 변경 PC `1496:10331`).
 * `&&`로 Button 자신의 `display`보다 앞선다(CSS 순서와 상관없이)
 */
export const mobileOnly = style({
  '@media': { [media.desktop]: { selectors: { '&&': { display: 'none' } } } },
});
