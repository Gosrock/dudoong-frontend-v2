import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { Tab, TabList, TabPanel, Tabs } from './Tabs';

const meta = {
  title: 'Components/Tabs',
  component: Tabs,
} satisfies Meta<typeof Tabs>;
export default meta;

type Story = StoryObj<typeof meta>;

/**
 * Figma tab(`271:1234`) — 공연/호스트 2개, `type=모바일`. 선택 = 검정 16 Bold + 밑줄(`271:1226`),
 * 미선택 = `interaction/inactive` 16 Regular(`271:1225`), 모두 44h
 */
export const TwoTabs: Story = {
  render: () => (
    <Tabs defaultValue="host">
      <TabList aria-label="검색 결과">
        <Tab value="concert">공연</Tab>
        <Tab value="host">호스트</Tab>
      </TabList>
    </Tabs>
  ),
  play: async ({ canvas }) => {
    const selected = canvas.getByRole('tab', { name: '호스트' });
    const unselected = canvas.getByRole('tab', { name: '공연' });
    const sel = getComputedStyle(selected);
    const unsel = getComputedStyle(unselected);
    // text/primary-label #141413, interaction/inactive #B8B7B3
    await expect(sel.color).toBe('rgb(20, 20, 19)');
    const line = getComputedStyle(selected, '::after');
    await expect(line.borderBottom).toBe('2px solid rgb(20, 20, 19)');
    await expect(line.bottom).toBe('-2px');
    await expect(sel.fontWeight).toBe('700');
    await expect(sel.fontSize).toBe('16px');
    await expect(unsel.color).toBe('rgb(184, 183, 179)');
    await expect(unsel.fontWeight).toBe('400');
    await expect(selected.getBoundingClientRect().height).toBe(44);
    await expect(unselected.getBoundingClientRect().height).toBe(44);
  },
};

/** 밑줄 없음(`underline={false}`) — QR 체크인 GUI(`1360:13500`)가 DS `tab`을 덮어씀. 선택은 굵기 · 색으로만 */
export const NoUnderline: Story = {
  render: () => (
    <Tabs defaultValue="host">
      <TabList aria-label="체크인 방식" underline={false}>
        <Tab value="host">호스트가 스캔</Tab>
        <Tab value="audience">관객이 스캔</Tab>
      </TabList>
    </Tabs>
  ),
  play: async ({ canvas }) => {
    const selected = getComputedStyle(canvas.getByRole('tab', { name: '호스트가 스캔' }));
    await expect(selected.borderBottomStyle).toBe('none');
    await expect(
      getComputedStyle(canvas.getByRole('tab', { name: '호스트가 스캔' }), '::after').content,
    ).toBe('none');
    await expect(selected.fontWeight).toBe('700');
    await expect(selected.color).toBe('rgb(20, 20, 19)');
  },
};

/** Figma `type=데스크탑`(`657:2012`·`657:2014`) — 20(`Heading/md` / `- emphasized`), 높이는 GUI 공연 상세 PC `1989:28341`대로 44 */
export const Desktop: Story = {
  render: () => (
    <Tabs defaultValue="host">
      <TabList aria-label="검색 결과" size="lg">
        <Tab value="concert">공연</Tab>
        <Tab value="host">호스트</Tab>
      </TabList>
    </Tabs>
  ),
  play: async ({ canvas }) => {
    const selected = canvas.getByRole('tab', { name: '호스트' });
    const unselected = canvas.getByRole('tab', { name: '공연' });
    await expect(getComputedStyle(selected).fontSize).toBe('20px');
    await expect(getComputedStyle(selected).fontWeight).toBe('700');
    await expect(getComputedStyle(unselected).fontWeight).toBe('400');
    await expect(selected.getBoundingClientRect().height).toBe(44);
    await expect(unselected.getBoundingClientRect().height).toBe(44);
  },
};

/** 공연 상세처럼 4개 + disabled */
export const Many: Story = {
  render: () => (
    <Tabs defaultValue="intro">
      <TabList aria-label="공연 정보">
        <Tab value="intro">공연소개</Tab>
        <Tab value="booking">예매안내</Tab>
        <Tab value="setlist">세트리스트</Tab>
        <Tab value="notice" disabled>
          유의사항
        </Tab>
      </TabList>
    </Tabs>
  ),
};

/** 제어형 — 화면은 이 값을 ?tab=과 묶는다 */
function Controlled() {
  const [tab, setTab] = useState('concert');
  return (
    <Tabs value={tab} onValueChange={setTab}>
      <TabList aria-label="검색 결과">
        <Tab value="concert">공연</Tab>
        <Tab value="host">호스트</Tab>
        <Tab value="ticket">티켓</Tab>
      </TabList>
      <TabPanel value="concert">공연 목록</TabPanel>
      <TabPanel value="host">호스트 목록</TabPanel>
      <TabPanel value="ticket">티켓 목록</TabPanel>
      <output data-testid="tab">{tab}</output>
    </Tabs>
  );
}

/** ←→로 이동하며 바로 바뀐다. End/Home, 클릭 */
export const Keyboard: Story = {
  render: () => <Controlled />,
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByRole('tablist', { name: '검색 결과' })).toBeInTheDocument();
    await userEvent.tab();
    await expect(c.getByRole('tab', { name: '공연' })).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(c.getByRole('tab', { name: '호스트' })).toHaveAttribute('aria-selected', 'true');
    await expect(c.getByRole('tabpanel', { name: '호스트' })).toHaveTextContent('호스트 목록');
    await userEvent.keyboard('{End}');
    await expect(c.getByTestId('tab')).toHaveTextContent('ticket');
    await userEvent.keyboard('{Home}');
    await expect(c.getByTestId('tab')).toHaveTextContent('concert');
    await userEvent.click(c.getByRole('tab', { name: '티켓' }));
    await expect(c.getByTestId('tab')).toHaveTextContent('ticket');
  },
};

/** 탭을 바꾸면 밑줄이 이전 탭 자리에서 새 탭으로 미끄러지고, 끝나면 새 탭 폭에 딱 맞는다 */
export const LineMotion: Story = {
  render: () => <Controlled />,
  play: async ({ canvas }) => {
    const ticket = canvas.getByRole('tab', { name: '티켓' });
    const moving = () => ticket.getAnimations({ subtree: true }).filter((a) => a.effect);
    await expect(
      getComputedStyle(canvas.getByRole('tab', { name: '공연' }), '::after').transform,
    ).toBe('none');
    ticket.focus();
    await waitFor(() => expect(moving().some((a) => !(a instanceof CSSTransition))).toBe(true));
    await waitFor(() => expect(moving()).toHaveLength(0));
    await expect(getComputedStyle(ticket, '::after').transform).toBe('none');
    await expect(getComputedStyle(ticket, '::after').width).toBe(getComputedStyle(ticket).width);
  },
};

/** 누르면 포커스 테두리가 없고(GUI `1360:25654`), 키를 누르면 보인다 */
export const QuietPointerFocus: Story = {
  ...TwoTabs,
  play: async ({ canvas }) => {
    const host = canvas.getByRole('tab', { name: '호스트' });
    await userEvent.click(canvas.getByRole('tab', { name: '공연' }));
    await userEvent.click(host);
    await expect(host).toHaveFocus();
    await expect(getComputedStyle(host).outlineStyle).toBe('none');
    await userEvent.keyboard('{ArrowLeft}{ArrowRight}');
    await expect(host).toHaveFocus();
    await expect(getComputedStyle(host).outlineStyle).toBe('solid');
  },
};

/** `size="responsive"` — 1024 미만 md(16), 1024부터 lg(20). 같은 DOM에서 CSS로 크기만 바뀐다(공연 상세 섹션 탭) */
export const Responsive: Story = {
  render: () => (
    <Tabs defaultValue="intro">
      <TabList aria-label="공연 안내" size="responsive">
        <Tab value="intro">공연소개</Tab>
        <Tab value="guide">예매안내</Tab>
        <Tab value="setlist">세트리스트</Tab>
        <Tab value="notice">유의사항</Tab>
      </TabList>
      <TabPanel value="intro">공연 소개 본문</TabPanel>
      <TabPanel value="guide">예매 안내 본문</TabPanel>
      <TabPanel value="setlist">세트리스트 본문</TabPanel>
      <TabPanel value="notice">유의사항 본문</TabPanel>
    </Tabs>
  ),
};
