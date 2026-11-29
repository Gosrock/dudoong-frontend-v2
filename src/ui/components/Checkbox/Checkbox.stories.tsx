import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';

import { Flex } from '../../primitives/Flex';
import { Checkbox, CheckboxMark } from './Checkbox';

const meta = {
  title: 'Components/Checkbox',
  component: Checkbox,
  args: { label: '개인정보 수집에 동의합니다', onCheckedChange: fn() },
} satisfies Meta<typeof Checkbox>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Checked: Story = { args: { defaultChecked: true } };
export const Disabled: Story = { args: { disabled: true } };
export const DisabledChecked: Story = { args: { disabled: true, defaultChecked: true } };

/** Figma Box — checked × Status(default/disabled) × type(round/square, 2026-11-01 · no fill = `none`, 2026-11-29) */
export const Matrix: Story = {
  render: () => (
    <Flex direction="column" gap={3}>
      {(['round', 'square', 'none'] as const).map((shape) => (
        <Flex key={shape} gap={3}>
          <Checkbox shape={shape} aria-label={`${shape} 꺼짐`} />
          <Checkbox shape={shape} aria-label={`${shape} 켜짐`} defaultChecked />
          <Checkbox shape={shape} aria-label={`${shape} 꺼짐 disabled`} disabled />
          <Checkbox shape={shape} aria-label={`${shape} 켜짐 disabled`} disabled defaultChecked />
        </Flex>
      ))}
    </Flex>
  ),
};

/** Figma `type=square`(모서리 4) */
export const Square: Story = { args: { shape: 'square', defaultChecked: true } };

/** Space로 토글, 글자를 눌러도 토글 */
export const Keyboard: Story = {
  play: async ({ canvasElement, args }) => {
    const c = within(canvasElement);
    const box = c.getByRole('checkbox', { name: '개인정보 수집에 동의합니다' });
    await userEvent.tab();
    await expect(box).toHaveFocus();
    await userEvent.keyboard(' ');
    await expect(box).toHaveAttribute('aria-checked', 'true');
    await expect(args.onCheckedChange).toHaveBeenLastCalledWith(true);
    await userEvent.click(c.getByText('개인정보 수집에 동의합니다'));
    await expect(box).toHaveAttribute('aria-checked', 'false');
  },
};

/** 켜짐 보라(`tone="brand"`) — 공연 취소 확인 체크(GUI `1913:37303`, 화면이 DS `Box` 채움을 덮어씀) */
export const Brand: Story = {
  args: { tone: 'brand', defaultChecked: true },
  play: async ({ canvasElement }) => {
    const box = within(canvasElement).getByRole('checkbox');
    await expect(box).toHaveAttribute('aria-checked', 'true');
  },
};

/**
 * Figma `type=no fill`(Design Sync #400 — `1041:759` · `1041:838`): 테두리 · 채움 없이 ✓만. 꺼짐은 회색 ✓(`text/disabled-label`),
 * 켜짐은 검정 ✓(`text/primary-label`). 꺼져 있어도 ✓가 보인다(Radix Indicator를 늘 그림)
 */
export const NoFill: Story = {
  args: { shape: 'none' },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    const box = c.getByRole('checkbox', { name: '개인정보 수집에 동의합니다' });
    await expect(box).toHaveAttribute('aria-checked', 'false');
    await expect(box.querySelector('svg')).not.toBeNull();
    await expect(getComputedStyle(box).backgroundColor).toBe('rgba(0, 0, 0, 0)');
    await userEvent.click(box);
    await expect(box).toHaveAttribute('aria-checked', 'true');
    await expect(getComputedStyle(box).backgroundColor).toBe('rgba(0, 0, 0, 0)');
  },
};

/**
 * 입력이 아닌 체크 표시(`CheckboxMark`) — 행 전체가 링크인 대시보드 `필수 체크리스트`가 쓴다(#401). 읽는 사람에게는 감춘다
 */
export const Mark: Story = {
  render: () => (
    <Flex direction="column" gap={3}>
      {(['round', 'square', 'none'] as const).map((shape) => (
        <Flex key={shape} gap={3}>
          <CheckboxMark shape={shape} checked={false} />
          <CheckboxMark shape={shape} checked />
        </Flex>
      ))}
    </Flex>
  ),
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByRole('checkbox')).toBeNull();
    const marks = canvasElement.querySelectorAll('[aria-hidden][data-state]');
    await expect(marks).toHaveLength(6);
    // no fill은 꺼져도 ✓가 있다 · round 꺼짐은 비어 있다
    await expect(marks[4]?.querySelector('svg')).not.toBeNull();
    await expect(marks[0]?.querySelector('svg')).toBeNull();
  },
};
