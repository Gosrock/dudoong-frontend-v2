'use client';

import Link from 'next/link';
import type { ComponentPropsWithRef, ReactNode } from 'react';

import { logoutOrRetry } from '@/features/shared/auth/logout-retry';
import { AccountMenu, AccountMenuTrigger } from '@/ui/components/AccountMenu/AccountMenu';
import { Badge } from '@/ui/components/Badge/Badge';
import { Button } from '@/ui/components/Button/Button';
import { HeaderIconLink } from '@/ui/components/Header/Header';
import { TopBarIconLink } from '@/ui/components/TopBar/TopBar';
import { Icon } from '@/ui/icons/Icon';

import type { ShellLink, ShellLinkKey, ShellMenu } from './model/shell-menu';
import type { ShellMenuState } from './model/useShellMenu';
import * as s from './ShellParts.css';

/** 메뉴 항목 아이콘 — 디자인 시스템 `My`(`585:752`)와 같은 `ic`. 와이어 햄버거(`128:2875`)도 같은 모양이다 */
export const SHELL_LINK_ICON: Partial<Record<ShellLinkKey, ReactNode>> = {
  tickets: <Icon name="ticket" />,
  orders: <Icon name="order-detail" />,
  following: <Icon name="favorite" />,
  archive: <Icon name="archiving" />,
  newHost: <Icon name="add" />,
  newEvent: <Icon name="add" />,
};

/**
 * 알림 벨(관객 햄버거 · 호스팅 드로어 · 호스팅 PC 상단 바). 알림함에서 아직 보지 않은 새 알림이 있으면(#718) 종 오른쪽 위 바깥에 빨간 점
 * 8(GUI `1047:19428` — 아이콘 `notification-on`의 점은 종 어깨에 겹쳐 있어 쓰지 않는다).
 * 익명은 `/login?redirect=/mypage/notifications`(Q16). 메뉴가 준비되기 전에는 그리지 않는다.
 * PC 상단 바는 누르면 팝오버를 여는 `ShellBellPopover`로 쓴다(#721).
 */
export function ShellBell({
  state,
  inHeader,
  ...link
}: Omit<ComponentPropsWithRef<'a'>, 'children' | 'className' | 'href' | 'aria-label'> & {
  state: ShellMenuState;
  /** 모바일 `Header` 슬롯 안 — 아이콘 오른쪽 끝이 화면에서 24(GUI `669:2787`) */
  inHeader?: boolean;
  /** 드로어 안의 벨 — 오버레이 안 이동이라 `replace`(patterns §6) */
  replace?: boolean;
}) {
  if (state.status !== 'ready') return null;
  const { bell } = state.menu;
  const IconLink = inHeader ? HeaderIconLink : TopBarIconLink;
  return (
    <IconLink
      linkAs={Link}
      href={bell.href}
      aria-label={state.hasNew ? '알림(새 알림 있음)' : '알림'}
      icon={
        <span className={s.bell}>
          <Icon name="notification" />
          {state.hasNew && <Badge size="small" className={s.bellDot} />}
        </span>
      }
      {...link}
    />
  );
}

/** 메뉴 조회(GM-1) 실패 — 공개 화면을 막지 않고 다시 시도만 둔다(useShellMenu) */
export function ShellRetry({ state }: { state: ShellMenuState }) {
  if (state.status !== 'error') return null;
  return (
    <Button variant="secondary" size="sm" onClick={state.retry}>
      다시 시도
    </Button>
  );
}

/**
 * 공지 목록 입구 문구(design-requests Q4 → P9c-V). 디자이너 답(2026-11-07, Q88 닫음)으로 "서비스 업데이트 노트" → "공지사항" —
 * GUI 햄버거 `1047:32325`와 같다. PC 아바타 메뉴(DS `My`)도 같은 상수
 */
export const SHELL_NOTICES_LABEL = '공지사항';

const linkProps = (l: ShellLink) => ({ key: l.key, label: l.label, href: l.href });

/**
 * PC 아바타 ▾ 메뉴(디자인 시스템 `My`). 세션일 때만 — 익명은 [로그인], 확인 중은 같은 크기의 빈 자리(레이아웃이 흔들리지 않게).
 * 항목은 `My`대로 티켓·주문내역·관심 호스트·아카이빙 / 내 호스트 + 새 호스트 만들기 / 로그아웃.
 */
export function ShellAccountMenu({
  menu,
  state,
  noticesHref,
}: {
  menu: ShellMenu & { kind: 'session' };
  state: ShellMenuState & { status: 'ready' };
  /** "공지사항"이 갈 공지 목록(P9c-V). 없으면 그 항목을 두지 않는다 */
  noticesHref?: string;
}) {
  const { hostRow } = menu;
  const { logout } = state;
  const newHost = menu.create.find((l) => l.key === 'newHost');
  return (
    <AccountMenu
      linkAs={Link}
      onOpenChange={(open) => open && state.refreshBell()}
      trigger={
        <AccountMenuTrigger name={menu.profile.name} imageUrl={menu.profile.profileImageUrl} />
      }
      profile={{
        name: menu.profile.name,
        email: menu.profile.email,
        imageUrl: menu.profile.profileImageUrl,
        href: menu.profile.edit.href,
        label: menu.profile.edit.label,
      }}
      items={menu.items.map((l) => ({ ...linkProps(l), icon: SHELL_LINK_ICON[l.key] }))}
      hosts={{
        title: '내 호스트',
        rows: hostRow.hosts.map((h) => ({
          key: String(h.hostId),
          name: h.name,
          href: h.href,
          imageUrl: h.profileImageUrl,
        })),
        emptyText: hostRow.emptyText,
        more: hostRow.more && {
          key: 'more',
          label: `${hostRow.more.count}개 더 보기`,
          href: hostRow.more.href,
        },
        create: newHost && { ...linkProps(newHost), icon: SHELL_LINK_ICON.newHost },
      }}
      footerItems={
        noticesHref
          ? [
              {
                key: 'notices',
                label: SHELL_NOTICES_LABEL,
                href: noticesHref,
                icon: <Icon name="update" />,
              },
            ]
          : undefined
      }
      onLogout={logout ? () => void logoutOrRetry(logout.logout) : undefined}
      logoutDisabled={logout?.disabled}
    />
  );
}
