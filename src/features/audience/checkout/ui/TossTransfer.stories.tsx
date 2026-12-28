import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor, within } from 'storybook/test';

import { TossTransfer } from './TossTransfer';

const link = 'supertoss://send?bank=%EC%8B%A0%ED%95%9C&accountNo=110123456789&amount=36000';

/** 기기 판단(`(pointer: coarse)`)만 정해 준다 — 나머지 미디어쿼리는 그대로 */
const withPointer = (coarse: boolean) => () => {
  const real = window.matchMedia;
  window.matchMedia = (query) =>
    real.call(window, query === '(pointer: coarse)' ? (coarse ? 'all' : 'not all') : query);
  return () => {
    window.matchMedia = real;
  };
};

const meta = {
  title: 'Features/Checkout/TossTransfer',
  component: TossTransfer,
  args: { link },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 384, padding: 24 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof TossTransfer>;
export default meta;

type Story = StoryObj<typeof meta>;

/** 휴대폰 · 태블릿 — 토스 앱을 여는 버튼 */
export const Phone: Story = {
  beforeEach: withPointer(true),
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByRole('link', { name: '토스 앱에서 송금하기' })).toHaveAttribute(
      'href',
      link,
    );
    await expect(c.queryByRole('img')).toBeNull();
  },
};

/** PC — 같은 링크를 담은 QR */
export const Pc: Story = {
  beforeEach: withPointer(false),
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    const qr = c.getByRole('img', { name: '토스 송금 QR' });
    await expect(qr).toHaveAttribute('data-value', link);
    await waitFor(() => expect(qr.querySelector('svg')).not.toBeNull());
    await expect(c.queryByRole('link')).toBeNull();
  },
};
