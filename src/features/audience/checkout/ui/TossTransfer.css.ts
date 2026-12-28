import { style } from '@vanilla-extract/css';

import { vars } from '@/ui/theme/tokens.css';

/** PC QR 카드 — 입금 확인 창의 흰 카드(`CheckoutPayment.css` `summaryCard`)와 같은 테두리 · 모서리. 안쪽 24가 QR 둘레 여백도 된다 */
export const qrCard = style({
  padding: vars.space[5],
  border: `1px solid ${vars.color.surface.defaultBorder}`,
  borderRadius: vars.radius[4],
  background: vars.color.background.normal,
});

export const qr = style({ width: 200 });
