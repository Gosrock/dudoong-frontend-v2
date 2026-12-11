'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { type ReactNode, useState } from 'react';

import { meQuery } from '@/api/me/queries';
import {
  EVENTS_EMPTY_TITLE,
  EVENTS_SEARCH_EMPTY_TITLE,
  HOSTS_SEARCH_EMPTY_TITLE,
} from '@/features/hosting/shared/model/home-cards';
import { NEW_EVENT_PATH } from '@/features/hosting/shared/routes';
import { button } from '@/ui/components/Button/Button.css';
import { openConfirm } from '@/ui/components/EasyOverlay/EasyOverlay';
import { EmptyState } from '@/ui/components/EmptyState/EmptyState';
import { fab } from '@/ui/components/Fab/Fab.css';
import { FAB_ATTR } from '@/ui/components/Fab/fab-attrs';
import { InlineError } from '@/ui/components/InlineError/InlineError';
import {
  LoadMoreSentinel,
  type LoadMoreState,
} from '@/ui/components/LoadMoreSentinel/LoadMoreSentinel';
import { SearchField } from '@/ui/components/SearchField/SearchField';
import { Skeleton } from '@/ui/components/Skeleton/Skeleton';
import { Tab, TabList, TabPanel, Tabs } from '@/ui/components/Tabs/Tabs';
import { useActivityMarker } from '@/ui/hooks/useActivityMarker';
import { Icon } from '@/ui/icons/Icon';
import { Illustration } from '@/ui/illustrations/Illustration';
import { Flex } from '@/ui/primitives/Flex';
import { Txt } from '@/ui/primitives/Txt';
import { colors } from '@/ui/theme/colors';

import * as s from './HostingHomeView.css';
import {
  type HostingEmptyKind,
  type HostingHomeTab,
  HOSTS_EMPTY_TITLE,
  NEW_HOST_HREF,
} from './model/hosting-home';
import { useDeleteEvent } from './model/useDeleteEvent';
import { useHostingHome } from './model/useHostingHome';
import { MyEventCard, MyHostCard } from './ui/HomeCards';
import * as cards from './ui/HomeCards.css';

type ListLike = LoadMoreState & {
  status: 'pending' | 'error' | 'empty' | 'success';
  emptyKind: HostingEmptyKind | null;
};

const CREATE = {
  events: { href: NEW_EVENT_PATH, label: '새 공연 만들기' },
  hosts: { href: NEW_HOST_HREF, label: '새 호스트 만들기' },
} as const;

/**
 * `/hosting` 공연준비 홈(plan P10a V).
 * - 모바일 **GUI 근거**(Design Sync #426, 2026-12-07 Ready): `2257:51614` 공연있음 · `39:1503` 호스트있음 · `2260:55771` 공연없음 ·
 *   `37:758` 호스트없음. 셸 로고 헤더(`host title`) 아래 DS `tab`(342 · 아래 선) → 16 → 목록(DS `Card list` · `List`) · 오른쪽 아래 DS Button
 *   round Primary [+](보라 — 지금 탭의 새 … 만들기). 빈 상태는 `img_검색 결과 없음` + "… 없어요" + DS Button Primary [+ 새 … 만들기].
 * - 검색(🔍 — 탭 줄 오른쪽)은 GUI에 없다. 와이어(`529:35358`~`531:12470`) 동작을 그대로 둔다(🤖 Figma 코멘트로 물음).
 * - PC(1024~)는 Ready가 없어 **와이어 근거** 그대로: 제목 "{닉네임}님의 공연 준비 홈" + 탭 줄 오른쪽 [+ 새 … 만들기](검정 md). 카드 모양은 모바일과 같은 DOM.
 */
export function HostingHomeView() {
  const home = useHostingHome();
  const me = useQuery(meQuery());
  const del = useDeleteEvent();
  const [searchOpen, setSearchOpen] = useState(false);
  const list: ListLike = home.tab === 'hosts' ? home.hosts : home.events;
  const create = CREATE[home.tab];

  const closeSearch = () => {
    home.setKeywordInput('');
    setSearchOpen(false);
  };

  const confirmDelete = (event: Parameters<typeof del.deleteEvent>[0] & { name: string | null }) =>
    void openConfirm({
      intent: 'delete', // 되돌리기 어려운 동작 — [확인] Warning(DS 다이얼로그_데스크탑 삭제, #185 · #187)
      title: '공연을 삭제할까요?',
      description: event.name
        ? `'${event.name}'을(를) 삭제하면 되돌릴 수 없어요.`
        : '삭제하면 되돌릴 수 없어요.',
      confirmLabel: '삭제',
      onConfirm: () => del.deleteEvent(event),
    });

  return (
    <main className={s.page}>
      <div className={s.desktopTitle}>
        <Txt as="h1" typography="headingLgEmphasized" color={colors.textPrimaryLabel}>
          {me.data?.name ? `${me.data.name}님의 공연 준비 홈` : '공연 준비 홈'}
        </Txt>
      </div>

      {searchOpen && (
        <form
          role="search"
          className={s.searchRow}
          onSubmit={(e) => {
            e.preventDefault();
            home.submitKeyword();
          }}
        >
          <button
            type="button"
            className={s.iconButton}
            aria-label="검색 닫기"
            onClick={closeSearch}
          >
            <Icon name="backward" />
          </button>
          <SearchField
            className={s.searchField}
            aria-label="검색"
            placeholder={home.tab === 'hosts' ? '내 호스트 검색' : '내 공연 검색'}
            autoFocus
            value={home.keywordInput}
            onChange={(e) => home.setKeywordInput(e.target.value)}
          />
        </form>
      )}

      <Tabs value={home.tab} onValueChange={(v) => home.setTab(v as HostingHomeTab)}>
        <Flex align="center" gap={2} className={s.tabRow}>
          <TabList aria-label="공연준비 홈 탭" className={s.tabList}>
            {home.tabs.map((t) => (
              <Tab key={t.key} value={t.key}>
                {t.label}
              </Tab>
            ))}
          </TabList>
          {!searchOpen && (
            <button
              type="button"
              className={s.iconButton}
              aria-label="검색 열기"
              onClick={() => setSearchOpen(true)}
            >
              <Icon name="search" />
            </button>
          )}
          {list.emptyKind !== 'none' && (
            <Link
              href={create.href}
              className={`${button({ variant: 'dark', size: 'md' })} ${s.createAction}`}
            >
              <Icon name="add" />
              {create.label}
            </Link>
          )}
        </Flex>
        {list.emptyKind !== 'none' && <CreateFab href={create.href} label={create.label} />}

        <TabPanel value="events" className={s.panel}>
          <ListArea
            list={home.events}
            empty={
              home.events.emptyKind === 'search' ? (
                <Empty description={EVENTS_SEARCH_EMPTY_TITLE} />
              ) : (
                <Empty
                  description={EVENTS_EMPTY_TITLE}
                  action={{ href: NEW_EVENT_PATH, label: CREATE.events.label }}
                />
              )
            }
          >
            <ul className={cards.list} aria-label="내 공연">
              {home.events.items.map((event) => (
                <MyEventCard
                  key={event.eventId}
                  event={event}
                  deleting={del.deletingId === event.eventId}
                  onDelete={confirmDelete}
                />
              ))}
            </ul>
            {del.error && (
              <div role="alert">
                <Txt as="p" typography="bodyMd" color={colors.textDangerLabel}>
                  {del.error}
                </Txt>
              </div>
            )}
          </ListArea>
        </TabPanel>

        <TabPanel value="hosts" className={s.panel}>
          <ListArea
            list={home.hosts}
            empty={
              home.hosts.emptyKind === 'search' ? (
                <Empty description={HOSTS_SEARCH_EMPTY_TITLE} />
              ) : (
                <Empty
                  description={HOSTS_EMPTY_TITLE}
                  action={{ href: NEW_HOST_HREF, label: CREATE.hosts.label }}
                />
              )
            }
          >
            <ul className={cards.list} aria-label="내 호스트">
              {home.hosts.items.map((host) => (
                <MyHostCard key={host.hostId} host={host} />
              ))}
            </ul>
          </ListArea>
        </TabPanel>
      </Tabs>
    </main>
  );
}

/** 목록 하나의 상태 — 읽는 중 · 실패(다시 시도) · 빈 상태 · 카드 + 하단 sentinel */
function ListArea({
  list,
  empty,
  children,
}: {
  list: ListLike;
  empty: ReactNode;
  children: ReactNode;
}) {
  if (list.status === 'pending') {
    return (
      <Flex direction="column" gap={3} role="status" aria-label="불러오는 중">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} height={165} />
        ))}
      </Flex>
    );
  }
  if (list.status === 'error') {
    return (
      <InlineError
        className={s.centered}
        message="불러오지 못했어요. 잠시 후 다시 시도해 주세요."
        onRetry={list.retry}
      />
    );
  }
  if (list.status === 'empty') {
    return (
      <div data-testid="hosting-empty" className={s.centered}>
        {empty}
      </div>
    );
  }
  return (
    <Flex direction="column" gap={3}>
      {children}
      <LoadMoreSentinel list={list} />
    </Flex>
  );
}

/**
 * 모바일 오른쪽 아래 [+](GUI `2257:51616` · `39:1582` — DS Button round Primary 56, 보라 그대로). 지금 탭의 새 … 만들기 링크.
 * PC는 탭 줄의 [+ 새 … 만들기]가 대신한다(CSS로 감춤)
 */
function CreateFab({ href, label }: { href: string; label: string }) {
  const ref = useActivityMarker<HTMLAnchorElement>();
  return (
    <Link
      ref={ref}
      href={href}
      aria-label={label}
      className={`${fab} ${s.fab}`}
      {...{ [FAB_ATTR]: '' }}
    >
      <Icon name="add" />
    </Link>
  );
}

/**
 * 빈 상태(GUI `37:758` · `2260:55771` — 그림 170 + 4 + 문구 16 `interaction/inactive` + 18 + 버튼).
 * 버튼은 DS Button Primary Large 아이콘 + 글자(`2257:51569`) — 높이 48 · 좌우 20 · 아이콘 20은 화면이 덮어쓴 값(`s.emptyAction`).
 * 검색 결과 없음은 버튼 없이 문구만(와이어 `531:12470`)
 */
function Empty({
  description,
  action,
}: {
  description: string;
  action?: { href: string; label: string };
}) {
  return (
    <EmptyState
      // FIGMA-CUSTOM: 그림 색(gui 2257:51566 "img_검색 결과 없음" 채움 · 선 #DDDCDA로 덮어씀) → 커스텀 HostingHomeView.css.ts emptyIllustration
      illustration={<Illustration name="no-search-result" className={s.emptyIllustration} />}
      description={
        <Txt as="span" typography="bodyLg" color={colors.interactionInactive}>
          {description}
        </Txt>
      }
      actionGap="sm"
      action={
        action && (
          // FIGMA-CUSTOM: 빈 상태 버튼(gui 2257:51569 "Button" Primary Large) 높이 48 · 좌우 20 덮어씀 → 커스텀 HostingHomeView.css.ts emptyAction
          <Link
            href={action.href}
            className={`${button({ variant: 'primary', size: 'lg', iconText: true })} ${s.emptyAction}`}
          >
            <Icon name="add" className={s.emptyActionIcon} />
            {action.label}
          </Link>
        )
      }
    />
  );
}
