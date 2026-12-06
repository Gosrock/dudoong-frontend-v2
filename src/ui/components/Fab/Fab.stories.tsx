import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';

import { Icon } from '../../icons/Icon';
import { pseudoStyle } from '../../stories/storyStyles';
import { vars } from '../../theme/tokens.css';
import { Fab } from './Fab';

const meta = {
  title: 'Components/Fab',
  component: Fab,
  args: { icon: <Icon name="add" />, 'aria-label': '새 공연 만들기', onClick: fn() },
} satisfies Meta<typeof Fab>;
export default meta;

type Story = StoryObj<typeof meta>;

/** Figma Button `Color=Primary, size=round` — 2026-12-06 판부터 보라 `brand/Primary` */
export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const button = within(canvasElement).getByRole('button', { name: '새 공연 만들기' });
    await expect(getComputedStyle(button).backgroundColor).toBe('rgb(99, 62, 231)');
    button.focus();
    await userEvent.keyboard('{Enter}');
    await expect(args.onClick).toHaveBeenCalledTimes(1);
  },
};

/** Figma `650:1264` — 배경 `interaction/disabled-bg` */
export const Disabled: Story = { args: { disabled: true } };

/** Hover #4b36c4(`33:104`) · Pressed #301891(`36:145`). 마우스로 확인하고, play는 규칙 값을 맞춘다 */
export const StateColors: Story = {
  play: async ({ canvasElement }) => {
    const button = within(canvasElement).getByRole('button', { name: '새 공연 만들기' });
    await expect(pseudoStyle(button, ':hover', 'background')).toBe(vars.color.brand.primaryHover);
    await expect(pseudoStyle(button, ':active', 'background')).toBe(
      vars.color.brand.primaryPressed,
    );
  },
};

/** 검정(`tone="dark"`) — 호스트 홈 · 멤버 [+]가 round Primary 채움을 검정으로 덮어쓴 것(gui `1452:40792` · `1418:39654`, FIGMA-CUSTOM) */
export const Dark: Story = {
  args: { tone: 'dark' },
  play: async ({ canvasElement }) => {
    const button = within(canvasElement).getByRole('button', { name: '새 공연 만들기' });
    await expect(getComputedStyle(button).backgroundColor).toBe('rgb(20, 20, 19)');
    await expect(pseudoStyle(button, ':hover', 'background')).toBe(vars.color.surface.inverseHover);
  },
};
