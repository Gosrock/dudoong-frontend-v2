import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';

import { TextArea } from './TextArea';

const meta = {
  title: 'Components/TextArea',
  component: TextArea,
  args: { label: '티켓 설명', placeholder: '예) 해당 티켓은 후원 티켓으로 입장이 불가합니다.' },
  decorators: [
    (Story) => (
      <div style={{ width: 358 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof TextArea>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Filled: Story = { args: { defaultValue: '공연 소개\n두 번째 줄' } };
export const Disabled: Story = { args: { disabled: true, defaultValue: '수정할 수 없어요' } };
export const WithError: Story = { args: { error: '설명을 입력해 주세요.' } };

export const Counter: Story = {
  args: { maxLength: 30, helper: '티켓에 대한 추가 정보가 필요한 경우 작성해 주세요.' },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    const box = c.getByRole('textbox', { name: '티켓 설명' });
    await userEvent.type(box, '줄{Enter}바꿈');
    await expect(box).toHaveValue('줄\n바꿈');
    await expect(c.getByText('4/30')).toBeInTheDocument();
  },
};

/** 글자 수를 칸 안 오른쪽 아래에(GUI 공연 취소 확인 `1912:3581` "글자수 포함 input") — 크기 조절 손잡이 없음 */
export const CountInside: Story = {
  args: { label: '취소 사유', required: true, maxLength: 100, countPlacement: 'inside', rows: 2 },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    const box = c.getByRole('textbox', { name: /취소 사유/ });
    await userEvent.type(box, '공연장 사정');
    await expect(c.getByText('6/100')).toBeInTheDocument();
    await expect(box.parentElement).toContainElement(c.getByText('6/100'));
    await expect(getComputedStyle(box).resize).toBe('none');
  },
};
