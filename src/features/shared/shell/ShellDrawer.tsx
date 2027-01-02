'use client';

import { VisuallyHidden } from '@radix-ui/react-visually-hidden';
import Link from 'next/link';
import { overlay } from 'overlay-kit';
import type { ReactNode } from 'react';

import { logoutOrRetry } from '@/features/shared/auth/logout-retry';
import { Avatar } from '@/ui/components/Avatar/Avatar';
import { button } from '@/ui/components/Button/Button.css';
import { Drawer } from '@/ui/components/Drawer/Drawer';
import { InlineError } from '@/ui/components/InlineError/InlineError';
import { Icon } from '@/ui/icons/Icon';
import type { IconName } from '@/ui/icons/registry';
import { Illustration, type IllustrationName } from '@/ui/illustrations/Illustration';
import { Divider } from '@/ui/primitives/Divider';
import { Flex } from '@/ui/primitives/Flex';
import { Txt } from '@/ui/primitives/Txt';
import { colors } from '@/ui/theme/colors';

import { type ShellLink, shellLink, type ShellLinkKey, type ShellMenu } from './model/shell-menu';
import { type ShellMenuState, useShellMenu } from './model/useShellMenu';
import * as s from './ShellDrawer.css';
import { SHELL_NOTICES_LABEL, ShellBell } from './ShellParts';
import { useDrawerNavigate } from './useDrawerNavigate';

/**
 * 햄버거 드로어를 연다(관객·호스팅 같은 메뉴). `ShellMenuButton`이 누를 때 이 모듈을 불러와 부른다 —
 * 드로어(vaul)·말풍선·본문을 셸 첫 화면 번들에 넣지 않는다(P4s-V: 셸에 정적으로 넣으면 빌드에서 보호 화면 본문이 그려지지 않았다).
 * overlay-kit으로 연다(patterns §6) — 경로가 바뀌면 `OverlayRouteReset`이 내린다.
 */
export function openShellDrawer({ noticesHref }: { noticesHref?: string } = {}) {
  overlay.open(({ isOpen, close, unmount }) => (
    <Drawer
      open={isOpen}
      onOpenChange={(o) => !o && close()}
      onExited={unmount}
      title="메뉴"
      variant="menu"
      headerTrailing={<DrawerBell />}
      closeIcon={<DrawerCloseIcon />}
    >
      <ShellDrawerContent noticesHref={noticesHref} />
    </Drawer>
  ));
}

/** 드로어 안은 overlay-kit이 따로 그리므로 메뉴 상태를 다시 읽는다(같은 캐시) */
function DrawerBell() {
  return (
    <span className={s.drawerBell}>
      <ShellBell state={useShellMenu()} replace onClick={useDrawerNavigate()} />
    </span>
  );
}

/** ✕ 그림 — 로그인은 `ic_close`(`2834:10476`), 비로그인은 `ic_branding_close`(`2386:24102`) */
function DrawerCloseIcon() {
  const state = useShellMenu();
  const anonymous = state.status === 'ready' && state.menu.kind === 'anonymous';
  return <Icon name={anonymous ? 'branding-close' : 'close'} />;
}

type ReadyState = ShellMenuState & { status: 'ready' };

/**
 * 드로어 본문(관객 · 호스팅 같이). 로그인은 새 시안 `2834:10476`(Design Sync #911), 비로그인은 옛 시안 `2386:24102` 그대로다.
 */
export function ShellDrawerContent({ noticesHref }: { noticesHref?: string }) {
  const state = useShellMenu();
  if (state.status === 'error') {
    return <InlineError message="메뉴를 불러오지 못했어요." onRetry={state.retry} />;
  }
  if (state.status === 'pending') return <DrawerPending />;
  return state.menu.kind === 'session' ? (
    <SessionMenu menu={state.menu} logout={state.logout} noticesHref={noticesHref} />
  ) : (
    <AnonymousMenu menu={state.menu} noticesHref={noticesHref} />
  );
}

// ─── 로그인(`2834:10476`) ───

/** 가운데 바로가기 — DS `햄버거바 아이콘2`(회색 판 위 컬러 그림 48) */
const SESSION_SHORTCUTS = [
  { key: 'browse', label: '공연 둘러보기', image: 'menu-browse' },
  { key: 'hosting', label: '공연 준비하기', image: 'menu-hosting' },
  { key: 'tickets', label: 'MY 티켓', image: 'menu-tickets' },
] as const satisfies readonly { key: ShellLinkKey; label: string; image: IllustrationName }[];

/** 아래 줄 — DS `햄버거바 아이콘`(`menu-*`, 그 밖의 화면이 쓰는 `ic`와 다른 그림) */
const SESSION_ITEMS = [
  { key: 'orders', label: '주문 내역', icon: 'menu-order' },
  { key: 'following', label: '관심 호스트', icon: 'menu-favorite' },
  { key: 'archive', label: '지난 공연 아카이빙', icon: 'menu-archiving' },
] as const satisfies readonly { key: ShellLinkKey; label: string; icon: IconName }[];

/**
 * 프로필 + [설정] / 바로가기 3 / 주문 내역 · 관심 호스트 · 지난 공연 아카이빙 · 공지사항 · 로그아웃.
 * 호스트 목록 · 새로 만들기는 시안에서 빠졌다 — "공연 준비하기"(공연준비 홈)에서 한다. 배너 자리(`2834:10520`)는 보여 줄 것이 없어 그리지 않는다.
 */
function SessionMenu({
  menu,
  logout,
  noticesHref,
}: {
  menu: ShellMenu & { kind: 'session' };
  logout: ReadyState['logout'];
  noticesHref?: string;
}) {
  const { profile } = menu;
  return (
    <>
      <div className={s.sessionProfile}>
        <Avatar size={60} src={profile.profileImageUrl} className={s.sessionAvatar} />
        <span className={s.profileText}>
          <Txt typography="headingMd2Medium" lines={1}>
            {profile.name}
          </Txt>
          <Txt typography="bodyMd" color={colors.textSecondaryLabel} lines={1}>
            {profile.email}
          </Txt>
        </span>
        <DrawerLink link={profile.edit} className={button({ variant: 'secondary', size: 'sm' })}>
          <VisuallyHidden>프로필 </VisuallyHidden>설정
        </DrawerLink>
      </div>

      <ul className={s.quick}>
        {SESSION_SHORTCUTS.map(({ key, label, image }) => (
          <li key={key}>
            <DrawerLink link={shellLink(key, true)} className={s.quickLink}>
              <Illustration name={image} />
              <Txt typography="labelMd">{label}</Txt>
            </DrawerLink>
          </li>
        ))}
      </ul>

      <ul className={s.sessionList}>
        {SESSION_ITEMS.map(({ key, label, icon }) => (
          <li key={key}>
            <DrawerLink link={shellLink(key, true)} className={s.sessionRow}>
              <SessionRowLabel icon={icon} label={label} />
            </DrawerLink>
          </li>
        ))}
        {noticesHref && (
          <li>
            <DrawerLink link={{ href: noticesHref }} className={s.sessionRow}>
              <SessionRowLabel icon="menu-notice" label={SHELL_NOTICES_LABEL} />
            </DrawerLink>
          </li>
        )}
        {logout && (
          <li>
            <button
              type="button"
              className={s.sessionRow}
              onClick={() => void logoutOrRetry(logout.logout)}
              disabled={logout.disabled}
            >
              <SessionRowLabel icon="menu-log-out" label="로그아웃" />
            </button>
          </li>
        )}
      </ul>
    </>
  );
}

function SessionRowLabel({
  icon,
  label,
}: {
  icon: (typeof SESSION_ITEMS)[number]['icon'] | 'menu-notice' | 'menu-log-out';
  label: string;
}) {
  return (
    <>
      <Icon name={icon} />
      <Txt typography="labelLgMedium" className={s.sessionRowText}>
        {label}
      </Txt>
      <Icon name="chevron-right" size={20} className={s.sessionChevron} />
    </>
  );
}

// ─── 비로그인(`2386:24102`) ───

/** 세 줄 모두 누르면 로그인으로 보낸다(Q16). 아이콘은 DS filled 24(2026-12-19 #543) */
const ANONYMOUS_ITEMS = [
  { key: 'orders', label: '주문내역', icon: 'order-detail' },
  { key: 'following', label: '관심 호스트', icon: 'favorite' },
  { key: 'archive', label: '지난 관람 아카이빙', icon: 'archiving' },
] as const satisfies readonly { key: ShellLinkKey; label: string; icon: IconName }[];

/** GUI 섹션 이름(PC 상단 바 메뉴와 같은 말, Q280) */
const HOSTING_LABEL = '공연 준비하기';
/** GUI 빈 호스트 칸 글자(마침표 없음). PC 아바타 메뉴는 `SHELL_HOSTS_EMPTY_TEXT` 그대로 */
const HOSTS_EMPTY = '아직 두둥에서 호스트가 없어요';
/** 새 호스트 `ic_add host` · 새 공연 `ic_add concert` — 비로그인 메뉴(`2386:24102`)는 둘 다 일반 채움 */
const CREATE_ICON: Partial<Record<ShellLinkKey, ReactNode>> = {
  newHost: <Icon name="add-host" variant="filled" />,
  newEvent: <Icon name="add-concert" variant="filled" />,
};

/**
 * [로그인 ›] / 주문내역 · 관심 호스트 · 지난 관람 아카이빙 / 공연 둘러보기 ↗ / 공연 준비하기 ↗ + 회색 칸 + 새 호스트 · 새 공연 만들기 / 공지사항.
 * 그리지 않는 것: "Buy me a coffee" 배너(후원 링크 주소가 없다, Q181) · AD 칸(Q4) · 프레임의 로그아웃(익명에는 없다, Q182).
 */
function AnonymousMenu({
  menu,
  noticesHref,
}: {
  menu: ShellMenu & { kind: 'anonymous' };
  noticesHref?: string;
}) {
  const browse = menu.shortcuts.find((l) => l.key === 'browse');
  const hosting = menu.shortcuts.find((l) => l.key === 'hosting');
  return (
    <Flex direction="column" gap={4} fullWidth>
      <DrawerLink link={menu.login} className={s.profile}>
        <Avatar size={60} />
        <span className={s.loginLabel}>
          <Txt typography="labelLgEmphasized">로그인</Txt>
          <Icon name="chevron-right" size={20} />
        </span>
      </DrawerLink>

      <Flex as="ul" direction="column" gap={4} className={s.list}>
        {ANONYMOUS_ITEMS.map((item) => (
          <li key={item.key}>
            <DrawerLink link={shellLink(item.key, false)} className={s.row}>
              <Icon name={item.icon} variant="filled" />
              <Txt typography="labelLgEmphasized">{item.label}</Txt>
            </DrawerLink>
          </li>
        ))}
      </Flex>

      <DrawerDivider />
      {browse && <ShortcutLink link={browse} label={browse.label} />}
      <DrawerDivider />
      {hosting && <ShortcutLink link={hosting} label={HOSTING_LABEL} />}
      <Txt
        as="p"
        typography="labelMd"
        color={colors.textTertiaryLabel}
        align="center"
        className={s.empty}
      >
        {HOSTS_EMPTY}
      </Txt>
      <Flex wrap className={s.create}>
        {menu.create.map((l) => (
          <DrawerLink key={l.key} link={l} className={s.row}>
            {CREATE_ICON[l.key]}
            <Txt typography="labelLgEmphasized">{l.label}</Txt>
          </DrawerLink>
        ))}
      </Flex>
      <DrawerDivider />

      {noticesHref && (
        <DrawerLink link={{ href: noticesHref }} className={s.row}>
          <Icon name="update" variant="filled" />
          <Txt typography="labelLg">{SHELL_NOTICES_LABEL}</Txt>
        </DrawerLink>
      )}
    </Flex>
  );
}

/** GUI 구분선 묶음(`1047:32317` — 높이 8 안에 1px 선) */
function DrawerDivider() {
  return (
    <div className={s.dividerBox}>
      <Divider />
    </div>
  );
}

function ShortcutLink({ link, label }: { link: ShellLink; label: string }) {
  return (
    <DrawerLink link={link} className={s.shortcut}>
      <Txt typography="headingMdEmphasized">{label}</Txt>
      <Icon name="diagonal" />
    </DrawerLink>
  );
}

// ─── 공용 ───

/** 확인 중 — 사용자별 줄은 비활성 자리표시(patterns §4-2) */
function DrawerPending() {
  return (
    <Flex align="center" gap={5}>
      <Avatar size={60} />
      <Txt typography="headingMd2" color={colors.textTertiaryLabel}>
        불러오는 중
      </Txt>
    </Flex>
  );
}

function DrawerLink({
  link,
  className,
  children,
}: {
  link: Pick<ShellLink, 'href'>;
  className: string;
  children: ReactNode;
}) {
  return (
    <Link href={link.href} replace className={className} onClick={useDrawerNavigate()}>
      {children}
    </Link>
  );
}
