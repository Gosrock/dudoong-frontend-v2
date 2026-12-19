import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, fn, screen, userEvent, waitFor, within } from 'storybook/test';

import { SortButton, type SortOption } from './SortButton';

type FollowingSort = 'LATEST_EVENT' | 'FOLLOWED';
const FOLLOWING: SortOption<FollowingSort>[] = [
  { value: 'LATEST_EVENT', label: '공연임박순' },
  { value: 'FOLLOWED', label: '최근저장순' },
];
const onChange = fn();

function Controlled() {
  const [sort, setSort] = useState<FollowingSort>('LATEST_EVENT');
  return (
    <SortButton
      options={FOLLOWING}
      value={sort}
      onChange={(v) => {
        onChange(v);
        setSort(v);
      }}
    />
  );
}

const meta = {
  title: 'Components/SortButton',
  component: Controlled,
  decorators: [
    (Story) => (
      <div style={{ padding: 40, display: 'flex', justifyContent: 'flex-end', width: 300 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Controlled>;
export default meta;

type Story = StoryObj<typeof meta>;

/** 관심 호스트(GUI `2369:1149`, #534) — 누르면 메뉴(고른 줄 ✓), 다른 줄을 고르면 라벨이 바뀐다 */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole('button', { name: '정렬: 공연임박순' });
    await userEvent.click(trigger);
    const menu = await screen.findByRole('menu');
    await expect(within(menu).getByRole('menuitem', { name: '공연임박순' })).toHaveAttribute(
      'data-selected',
      'true',
    );
    await userEvent.click(within(menu).getByRole('menuitem', { name: '최근저장순' }));
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
    await expect(onChange).toHaveBeenCalledWith('FOLLOWED');
    await expect(
      within(canvasElement).getByRole('button', { name: '정렬: 최근저장순' }),
    ).toBeVisible();
  },
};

/** 주문내역 · 알림함 — 서버 정렬이 하나라 다른 줄은 고를 수 없다(B75) */
export const WithDisabled: Story = {
  render: () => (
    <SortButton
      options={[
        { value: 'LATEST', label: '최신순' },
        { value: 'OLDEST', label: '오래된순', disabled: true },
      ]}
      value="LATEST"
      onChange={onChange}
    />
  ),
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: '정렬: 최신순' }));
    const menu = await screen.findByRole('menu');
    await expect(within(menu).getByRole('menuitem', { name: '오래된순' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    await userEvent.keyboard('{Escape}');
  },
};
