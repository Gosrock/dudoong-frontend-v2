'use client';

import { VisuallyHidden } from '@radix-ui/react-visually-hidden';
import Link from 'next/link';
import { type MouseEvent, useId } from 'react';

import { formatKstRelative } from '@/api/shared/date';
import { Badge } from '@/ui/components/Badge/Badge';
import { Button } from '@/ui/components/Button/Button';
import { EmptyState } from '@/ui/components/EmptyState/EmptyState';
import { ScreenLoader } from '@/ui/components/Loader/Loader';
import {
  LoadMoreSentinel,
  SCROLL_ROOT_ATTR,
} from '@/ui/components/LoadMoreSentinel/LoadMoreSentinel';
import { SortButton } from '@/ui/components/SortButton/SortButton';
import { Tab, TabList, TabPanel, Tabs } from '@/ui/components/Tabs/Tabs';
import { Icon } from '@/ui/icons/Icon';
import { Illustration } from '@/ui/illustrations/Illustration';
import { Txt } from '@/ui/primitives/Txt';
import { colors } from '@/ui/theme/colors';

import type { NotificationIcon, NotificationTab } from './model/notification-kind';
import { groupNotifications, type NotificationSection } from './model/notification-sections';
import type { InboxItem, NotificationInbox as Inbox } from './model/useNotificationInbox';
import * as s from './NotificationInbox.css';

/** `page` = 알림함 화면(모바일 한 열 · PC 카드 2열), `popover` = PC 벨 아래 팝오버(글자 · 아이콘 · 사이가 한 단계 작다) */
export type NotificationInboxVariant = 'page' | 'popover';

/**
 * 행 머리 아이콘 — 두 창 모두 `ic_*` filled(GUI 관객 `1047:4070` · 호스트 `2025:1471`). 선물 `ic_gift` · 주문(관객) `ic_ticket` ·
 * 주문(호스트) `ic_order-detail` concept · 멤버 `ic_people` · 공연 `ic_clock` · 관심 호스트 `ic_favorite`. 모르는 타입은 벨(`ic_notification` — Figma에 없음, 🤖)
 */
function RowIcon({ icon }: { icon: NotificationIcon }) {
  if (icon === 'default') return <Icon name="notification" />;
  // 호스트 주문 알림만 컨셉 그림(`2025:1471`) — 관객 창의 티켓은 일반 그림(`1047:4070`)
  if (icon === 'order-detail') return <Icon name="order-detail-concept" variant="filled" />;
  return <Icon name={icon} variant="filled" />;
}

/**
 * 알림함 본문 — [관객 | 호스트](다른 창에 새 알림이면 점) … [모두 읽음] 최신순 ⌄ / 구역 제목(오늘 · 지난 7일 · 이전) + 알림 카드
 * (Design Sync #718 · #719 · #721). 알림함 화면과 PC 팝오버가 같이 쓴다. 팝오버는 카드 줄이 자기 안에서 스크롤한다.
 */
export function NotificationInbox({
  inbox,
  variant,
  onNavigate,
}: {
  inbox: Inbox;
  variant: NotificationInboxVariant;
  /** 알림을 눌러 지금 탭에서 다른 화면으로 갈 때(새 탭으로 열면 부르지 않는다) */
  onNavigate?: () => void;
}) {
  const popover = variant === 'popover';
  return (
    <Tabs
      value={inbox.tab}
      onValueChange={(v) => inbox.setTab(v as NotificationTab)}
      className={popover ? s.popoverRoot : undefined}
    >
      <div className={s.toolbar[variant]}>
        {/* DS tab(gui `1184:33745` · `2025:1475`, 모바일 — 채움 덮어쓰기는 흰 바탕 그대로라 변형 없음).
            다른 창 새 알림 점은 DS Badge small(`2371:43606`)을 탭 글자 오른쪽 위에 */}
        <TabList aria-label="알림 창">
          {inbox.tabs.map((t) => (
            <Tab key={t.key} value={t.key} className={s.tab}>
              {t.label}
              {t.hasNew && (
                <>
                  <Badge size="small" className={s.tabDot} />
                  <VisuallyHidden> · 새 알림</VisuallyHidden>
                </>
              )}
            </Tab>
          ))}
        </TabList>
        {/* 오른쪽 묶음(gui `2371:43607` — 간격 12): [모두 읽음](DS Button Secondary small, #535 · #536) · 정렬(DS SortButton).
            빈 창(gui `2370:1544`)에는 [모두 읽음]이 없다. 안 읽은 알림이 없으면 누를 수 없다(🤖) */}
        <div className={s.actions}>
          {!inbox.empty && (
            <Button
              variant="secondary"
              size="sm"
              disabled={!inbox.hasUnreadInTab}
              onClick={inbox.readAllInTab}
            >
              모두 읽음
            </Button>
          )}
          <SortButton options={inbox.sortOptions} value={inbox.sort} onChange={inbox.setSort} />
        </div>
      </div>
      {inbox.tabs.map((t) => (
        <TabPanel
          key={t.key}
          value={t.key}
          className={popover ? s.popoverPanel : undefined}
          {...(popover && { [SCROLL_ROOT_ATTR]: '' })}
        >
          <InboxList inbox={inbox} variant={variant} onNavigate={onNavigate} />
          {!inbox.switchingTab && !inbox.sorting && (
            <LoadMoreSentinel
              list={{
                hasNextPage: inbox.hasNext,
                isFetchingNextPage: inbox.isFetchingNext,
                nextPageError: inbox.nextPageFailed,
                loadMore: inbox.fetchNext,
                retry: inbox.fetchNext,
              }}
            />
          )}
        </TabPanel>
      ))}
    </Tabs>
  );
}

function InboxList({
  inbox,
  variant,
  onNavigate,
}: {
  inbox: Inbox;
  variant: NotificationInboxVariant;
  onNavigate?: () => void;
}) {
  // 창을 바꾸는 동안 — 탭 줄은 두고 목록 자리만
  if (inbox.switchingTab) return <ScreenLoader />;
  if (inbox.empty) {
    // DS Empty state small(gui `2370:1544` — #540): 그림 100(`img_검색 결과 없음` `I2370:1632;835:2949`) · 제목 · 설명
    return (
      <EmptyState
        size="sm"
        className={s.empty[variant]}
        illustration={<Illustration name="no-search-result" width={100} alt="" />}
        title="아직 받은 알림이 없어요"
        description="새로운 소식이 생기면 여기에서 알려드릴게요"
      />
    );
  }
  // 데이터는 게이트 뒤 브라우저에서만 읽는다(서버 렌더 없음) — 지금 시각으로 구역 · 상대 시간을 계산해도 하이드레이션이 어긋나지 않는다
  const now = new Date();
  return (
    <div aria-busy={inbox.sorting} className={s.sections[variant]}>
      {groupNotifications(inbox.items, now).map((section) => (
        <Section
          key={section.key}
          section={section}
          variant={variant}
          now={now}
          onOpen={inbox.open}
          onNavigate={onNavigate}
        />
      ))}
    </div>
  );
}

function Section({
  section,
  variant,
  now,
  onOpen,
  onNavigate,
}: {
  section: NotificationSection<InboxItem>;
  variant: NotificationInboxVariant;
  now: Date;
  onOpen: (id: number) => void;
  onNavigate?: () => void;
}) {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className={s.section[variant]}>
      <Txt as="h2" id={titleId} typography="labelMd" color={colors.textSecondary}>
        {section.label}
      </Txt>
      <ul aria-labelledby={titleId} className={s.list[variant]}>
        {section.items.map((item) => (
          <NotificationCard
            key={item.id}
            item={item}
            variant={variant}
            now={now}
            onOpen={() => onOpen(item.id)}
            onNavigate={onNavigate}
          />
        ))}
      </ul>
    </section>
  );
}

/** 새 탭 · 새 창으로 여는 누르기인지 — 지금 탭은 그대로 남는다 */
const opensElsewhere = (e: MouseEvent) => e.metaKey || e.ctrlKey || e.shiftKey || e.altKey;

function NotificationCard({
  item,
  variant,
  now,
  onOpen,
  onNavigate,
}: {
  item: InboxItem;
  variant: NotificationInboxVariant;
  now: Date;
  onOpen: () => void;
  onNavigate?: () => void;
}) {
  const popover = variant === 'popover';
  const body = (
    <>
      <span className={s.head[variant]}>
        <span className={s.name}>
          <span className={s.icon[variant]}>
            <RowIcon icon={item.icon} />
          </span>
          <Txt
            typography={popover ? 'labelMdEmphasized' : 'headingSmEmphasized'}
            className={s.wrap}
          >
            {/* 점(새 알림)과 진한 글자(안 읽음)를 글로도 알린다 */}
            {!item.isRead && (
              <VisuallyHidden>{item.isNew ? '새 알림 · ' : '안 읽은 알림 · '}</VisuallyHidden>
            )}
            {item.label}
          </Txt>
        </span>
        {item.createdAt && (
          <Txt as="time" typography="bodySm" className={s.time}>
            {formatKstRelative(item.createdAt, now)}
          </Txt>
        )}
      </span>
      {item.text && (
        <Txt typography={popover ? 'bodySm' : 'bodyMd'} className={s.text[variant]}>
          {item.text}
        </Txt>
      )}
      {item.isNew && <Badge size="small" className={s.newDot[variant]} />}
    </>
  );
  return (
    <li
      className={s.item}
      data-testid="notification"
      data-tab={item.tab}
      data-type={item.type}
      data-read={item.isRead ? 'true' : 'false'}
      data-new={item.isNew ? 'true' : 'false'}
    >
      {item.href ? (
        <Link
          href={item.href}
          onClick={(e) => {
            onOpen();
            if (!opensElsewhere(e)) onNavigate?.();
          }}
          className={s.card}
        >
          {body}
        </Link>
      ) : (
        <button type="button" onClick={onOpen} className={s.card}>
          {body}
        </button>
      )}
    </li>
  );
}
