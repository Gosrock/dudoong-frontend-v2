import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';

import { Icon } from '../../icons/Icon';
import { AccountMenu, AccountMenuTrigger } from '../AccountMenu/AccountMenu';
import { button } from '../Button/Button.css';
import { TopBar, TopBarIconButton, TopBarIconLink } from './TopBar';

const account = (
  <AccountMenu
    trigger={<AccountMenuTrigger name="김두둥" />}
    profile={{ name: '김두둥', email: 'dudoong@gmail.com', href: '#profile', label: '프로필 편집' }}
    items={[
      { key: 'tickets', label: '티켓', href: '#tickets', icon: <Icon name="ticket" /> },
      { key: 'orders', label: '주문내역', href: '#orders', icon: <Icon name="order-detail" /> },
    ]}
    hosts={{ title: '내 호스트', rows: [{ key: '1', name: '둥둥즈', href: '#host' }] }}
    onLogout={() => {}}
  />
);

const meta = {
  title: 'Components/TopBar',
  component: TopBar,
  parameters: { layout: 'fullscreen' },
  args: {
    logoHref: '#',
    nav: [
      { key: 'browse', label: '공연 둘러보기', href: '#events' },
      { key: 'hosting', label: '공연 준비하기', href: '#hosting', active: true },
    ],
  },
} satisfies Meta<typeof TopBar>;
export default meta;

type Story = StoryObj<typeof meta>;

/** 호스팅 — 디자인 시스템 `Top bar_Host`(GUI `712:1648`): "공연 준비하기"가 굵은 검정, 벨 + 아바타 ▾ */
export const Hosting: Story = {
  args: {
    trailing: (
      <>
        <TopBarIconButton aria-label="알림" icon={<Icon name="notification" />} />
        {account}
      </>
    ),
  },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByRole('link', { name: '공연 준비하기' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await expect(c.getByRole('button', { name: '알림' })).toBeVisible();
  },
};

/** 관객 공연홈 로그인 전 — GUI Ready `1974:63985`: 메뉴 둘 다 검정(`plainNav` — 앱은 공연 리스트 밖 관객 화면 기본, `AudienceShell.css`), 검색(Q272 🤖) + [로그인] */
export const AudienceAnonymous: Story = {
  args: {
    plainNav: true,
    nav: [
      { key: 'browse', label: '공연 둘러보기', href: '#events' },
      { key: 'hosting', label: '공연 준비하기', href: '#hosting' },
    ],
    trailing: (
      <>
        <TopBarIconLink href="#events" aria-label="공연 검색" icon={<Icon name="search" />} />
        <a href="#login" className={button({ variant: 'secondary', size: 'sm' })}>
          로그인
        </a>
      </>
    ),
  },
};

/** 관객 로그인 후(공연홈 밖) — GUI Ready `1970:1939` · `1989:28064`: "공연 둘러보기"만 검정, 검색(Q272 🤖) + 🔔(빨간 점) + 아바타 ▾. 앱은 `aria-current` 없이 셸 CSS로 검정을 칠한다(`/events`가 아닌 화면에서 "현재 페이지"로 읽히지 않게) */
export const AudienceSession: Story = {
  args: {
    nav: [
      { key: 'browse', label: '공연 둘러보기', href: '#events', active: true },
      { key: 'hosting', label: '공연 준비하기', href: '#hosting' },
    ],
    trailing: (
      <>
        <TopBarIconLink href="#events" aria-label="공연 검색" icon={<Icon name="search" />} />
        <TopBarIconLink
          href="#notifications"
          aria-label="알림(새 알림 있음)"
          icon={<Icon name="notification-on" />}
        />
        {account}
      </>
    ),
  },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    await expect(c.getByRole('link', { name: '공연 둘러보기' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await expect(c.getByRole('link', { name: '공연 준비하기' })).not.toHaveAttribute(
      'aria-current',
    );
    await expect(c.getByRole('link', { name: '알림(새 알림 있음)' })).toBeVisible();
  },
};
