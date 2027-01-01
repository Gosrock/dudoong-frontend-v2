import type { Meta, StoryObj } from '@storybook/react-vite';

import { Flex } from '../../primitives/Flex';
import { Avatar } from './Avatar';

const meta = {
  title: 'Components/Avatar',
  component: Avatar,
  args: { size: 32 },
} satisfies Meta<typeof Avatar>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** Figma 변형 24 · 32 · 40 · 60(`91:1057`) */
export const Sizes: Story = {
  render: () => (
    <Flex gap={4} align="center">
      {[24, 32, 40, 60].map((size) => (
        <Avatar key={size} size={size} />
      ))}
    </Flex>
  ),
};

/** 프로필 사진(Figma에 없음 — 원형 크롭으로 임시) */
export const Photo: Story = {
  args: {
    size: 60,
    src: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="120" height="80"><rect width="120" height="80" fill="%23a3c4f3"/><circle cx="60" cy="40" r="24" fill="%23fff"/></svg>',
    alt: '김두둥 프로필',
  },
};

/** 호스트 프로필 기본(`fallback="host"` — 검정 원 + 흰 두둥 글자, GUI `2245:32972` · 호스트 홈 100) */
export const HostFallback: Story = {
  args: { size: 100, fallback: 'host', src: null },
};
