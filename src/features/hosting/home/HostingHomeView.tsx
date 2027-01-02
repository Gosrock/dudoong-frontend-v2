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
import { Input } from '@/ui/components/Input/Input';
import {
  LoadMoreSentinel,
  type LoadMoreState,
} from '@/ui/components/LoadMoreSentinel/LoadMoreSentinel';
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
  HOSTING_SEARCH_PLACEHOLDER,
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
 * - 검색(Design Sync #491 · #492 · #508 · #509, 2026-12-12 Ready): 탭 줄 오른쪽 🔍 → 탭 위에 검색 바(DS `input Field` Focus 300 + ✕ 44,
 *   `2318:2564`). ✕를 누르면 검색어를 비우고 닫힌다. 결과 카드는 이름의 검색어 부분만 보라(`2331:61300` · `2331:61417`), 결과 없음은
 *   "해당 … 찾을 수 없어요." + [+ 새 … 만들기](`2331:61047` · `2331:61206`). 목록이 비면 🔍 · [+]를 감춘다(`2260:55771` · `2331:61047`).
 * - PC(1024~)는 **GUI 근거**(Design Sync #511 · #512 — 데스크탑1440 `2332:2726` · `2332:2883` · `2332:3368` · `2332:3563` · `2332:3048` ·
 *   `2332:3209`): 가운데 960 · 위 96 · 제목 "{닉네임}님의 공연 준비 홈" → 24 → 탭 줄(탭 + 🔍 44 + 24 + DS Button Primary md [+ 새 … 만들기]).
 */
export function HostingHomeView() {
  const home = useHostingHome();
  const me = useQuery(meQuery());
  const del = useDeleteEvent();
  const [searchOpen, setSearchOpen] = useState(false);
  const list: ListLike = home.tab === 'hosts' ? home.hosts : home.events;
  const create = CREATE[home.tab];

  const closeSearch = () => {
    home.clearKeyword();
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
        {/* PC 제목 — 텍스트 스타일 Title 28(Kartrider, GUI `2332:2731`) */}
        <Txt as="h1" typography="title" color={colors.textPrimaryLabel}>
          {me.data?.name ? `${me.data.name}님의 공연 준비 홈` : '공연 준비 홈'}
        </Txt>
      </div>

      {searchOpen && (
        // 검색 바(GUI `2318:2564` — DS `input Field` Focus 300 + 8 + ✕ 44). ✕는 검색어를 비우고 닫는다(#492)
        <form
          role="search"
          className={s.searchRow}
          onSubmit={(e) => {
            e.preventDefault();
            home.submitKeyword();
          }}
        >
          <Input
            type="search"
            className={s.searchField}
            aria-label="검색"
            placeholder={HOSTING_SEARCH_PLACEHOLDER}
            showCount={false}
            autoFocus
            value={home.keywordInput}
            onChange={(e) => home.setKeywordInput(e.target.value)}
          />
          <button
            type="button"
            className={s.iconButton}
            aria-label="검색 닫기"
            onClick={closeSearch}
          >
            <Icon name="branding-close" className={s.closeMobile} />
            <Icon name="circle-reject" variant="filled" className={s.closeDesktop} />
          </button>
        </form>
      )}

      <Tabs value={home.tab} onValueChange={(v) => home.setTab(v as HostingHomeTab)}>
        <Flex align="center">
          <div className={s.tabLine}>
            <TabList aria-label="공연준비 홈 탭" size="responsive" className={s.tabList}>
              {home.tabs.map((t) => (
                <Tab key={t.key} value={t.key} className={s.tab}>
                  {t.label}
                </Tab>
              ))}
            </TabList>
            {!searchOpen && list.status !== 'empty' && (
              <button
                type="button"
                className={s.iconButton}
                aria-label="검색 열기"
                onClick={() => setSearchOpen(true)}
              >
                <Icon name="search" />
              </button>
            )}
          </div>
          {list.status !== 'empty' && (
            // PC [+ 새 … 만들기] — DS Button Primary md 아이콘 + 글자(GUI `2332:2735` 160×48 보라)
            <Link
              href={create.href}
              className={`${button({ variant: 'primary', size: 'md', iconText: true })} ${s.createAction}`}
            >
              <Icon name="add" className={s.createActionIcon} />
              <span className={s.createActionLabel}>{create.label}</span>
            </Link>
          )}
        </Flex>
        {list.status !== 'empty' && <CreateFab href={create.href} label={create.label} />}

        <TabPanel value="events" className={s.panel}>
          <ListArea
            list={home.events}
            empty={
              home.events.emptyKind === 'search' ? (
                <Empty
                  description={EVENTS_SEARCH_EMPTY_TITLE}
                  action={{ href: NEW_EVENT_PATH, label: CREATE.events.label }}
                />
              ) : (
                <Empty
                  description={EVENTS_EMPTY_TITLE}
                  action={{ href: NEW_EVENT_PATH, label: CREATE.events.label }}
                />
              )
            }
          >
            <ul className={cards.list} aria-label="내 공연" data-kind="events">
              {home.events.items.map((event) => (
                <MyEventCard
                  key={event.eventId}
                  event={event}
                  deleting={del.deletingId === event.eventId}
                  onDelete={confirmDelete}
                  keyword={home.keyword}
                />
              ))}
            </ul>
          </ListArea>
        </TabPanel>

        <TabPanel value="hosts" className={s.panel}>
          <ListArea
            list={home.hosts}
            empty={
              home.hosts.emptyKind === 'search' ? (
                <Empty
                  description={HOSTS_SEARCH_EMPTY_TITLE}
                  action={{ href: NEW_HOST_HREF, label: CREATE.hosts.label }}
                />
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
                <MyHostCard key={host.hostId} host={host} keyword={home.keyword} />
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
 * 빈 상태(GUI `37:758` · `2260:55771` — 그림 170 + 4 + 문구 16(PC 18/500) `interaction/inactive` + 18 + 버튼).
 * 버튼은 DS Button Primary 아이콘 + 글자 — 모바일 medium(`2257:51569`) · PC Large 높이 48(`2332:3366`, `s.emptyAction`).
 * 검색 결과 없음도 같은 꼴 — 문구만 "해당 … 찾을 수 없어요."(GUI `2331:61047` · `2331:61206`)
 */
function Empty({
  description,
  action,
}: {
  description: string;
  action: { href: string; label: string };
}) {
  return (
    <EmptyState
      // FIGMA-CUSTOM: 그림 색(gui 2257:51566 "img_검색 결과 없음" 채움 · 선 #DDDCDA로 덮어씀) → 커스텀 HostingHomeView.css.ts emptyIllustration
      illustration={<Illustration name="no-search-result" className={s.emptyIllustration} />}
      description={
        <Txt
          as="span"
          typography="bodyLg"
          color={colors.interactionInactive}
          className={s.emptyText}
        >
          {description}
        </Txt>
      }
      actionGap="sm"
      action={
        // 모바일 medium 48(GUI `2257:51569` · `2769:100740`, #817) · PC Large 48(`2332:3366`) — css가 가른다
        <Link
          href={action.href}
          className={`${button({ variant: 'primary', size: 'md', iconText: true })} ${s.emptyAction}`}
        >
          <Icon name="add" className={s.emptyActionIcon} />
          {action.label}
        </Link>
      }
    />
  );
}
