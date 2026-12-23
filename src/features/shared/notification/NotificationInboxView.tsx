'use client';

import { VisuallyHidden } from '@radix-ui/react-visually-hidden';
import Link from 'next/link';

import { isSessionLost } from '@/api/errors';
import { formatKstRelative } from '@/api/shared/date';
import { AsyncBoundary } from '@/ui/components/AsyncBoundary/AsyncBoundary';
import { Badge } from '@/ui/components/Badge/Badge';
import { Button } from '@/ui/components/Button/Button';
import { EmptyState } from '@/ui/components/EmptyState/EmptyState';
import { ScreenLoader } from '@/ui/components/Loader/Loader';
import { LoadMoreSentinel } from '@/ui/components/LoadMoreSentinel/LoadMoreSentinel';
import { ScrollTopButton } from '@/ui/components/ScrollTopButton/ScrollTopButton';
import { SortButton } from '@/ui/components/SortButton/SortButton';
import { Tab, TabList, TabPanel, Tabs } from '@/ui/components/Tabs/Tabs';
import { useMediaQueries } from '@/ui/hooks/useMediaQueries';
import { Icon } from '@/ui/icons/Icon';
import { Illustration } from '@/ui/illustrations/Illustration';
import { Txt } from '@/ui/primitives/Txt';
import { colors } from '@/ui/theme/colors';

import type { NotificationIcon, NotificationTab } from './model/notification-kind';
import { type InboxItem, useNotificationInbox } from './model/useNotificationInbox';
import * as s from './NotificationInboxView.css';

/**
 * 행 머리 아이콘(GUI — 관객 창 `ic_*` filled · 호스트 창 outline). 관객 창: 선물 `ic_gift` · 주문 `ic_ticket` · 공연 `ic_clock` · 관심 호스트 `ic_favorite`.
 * 호스트 창: 주문 `ic_order-detail` · 멤버 `ic_people`. 모르는 타입은 벨(`ic_notification` — Figma에 없음, 🤖)
 */
function RowIcon({ icon, tab }: { icon: NotificationIcon; tab: NotificationTab }) {
  const filled = tab === 'audience';
  switch (icon) {
    case 'gift':
      return filled ? <Icon name="gift" variant="filled" /> : <Icon name="gift" />;
    case 'ticket':
      return filled ? <Icon name="ticket" variant="filled" /> : <Icon name="ticket" />;
    case 'clock':
      return filled ? <Icon name="clock" variant="filled" /> : <Icon name="clock" />;
    case 'favorite':
      return filled ? <Icon name="favorite" variant="filled" /> : <Icon name="favorite" />;
    case 'order-detail':
      return <Icon name="order-detail" />;
    case 'people':
      return <Icon name="people" />;
    case 'default':
      return <Icon name="notification" />;
  }
}

/**
 * 알림함(`/mypage/notifications`) — GUI 관객 창 `1047:4070` · 호스트 창 `2025:1471`(2026-11-22 Ready, 모바일 390 — #375 · #376).
 * 2026-12-17 판(#535 · #536 · #540): [모두 읽음] · 읽은 행 회색 바탕(모바일) · 빈 상태. PC는 2026-12-20 판 카드 2열 `2394:1999`(1440) ·
 * `2404:2142`(1024)(#551 · #556 — 옛 한 열 `2370:1673` #541은 #550으로 지워짐).
 * 모바일: ← 알림함(셸 `AudienceSubHeader` = DS Top app bar) / [관객 | 호스트](DS tab, 다른 창에 새 알림이 있으면 DS Badge small) …
 * [모두 읽음] 최신순 ⌄(DS SortButton) / 행: 아이콘 · 알림 이름 … 상대 시간 / 본문. 읽은 행은 회색 글자(+ 모바일은 회색 바탕).
 * 관객·호스팅 센터 벨이 모두 여기로 온다. 알림을 누르거나 [모두 읽음]을 누르면 읽음 처리한다(`useNotificationInbox`).
 */
export function NotificationInboxView() {
  return (
    <main className={s.page}>
      {/* PC 제목(gui `2394:2172` — Heading/lg-emphasized 24, #551). 모바일은 하위 헤더가 제목이라 숨김 */}
      <Txt as="h1" typography="headingLgEmphasized" className={s.title}>
        알림함
      </Txt>
      <AsyncBoundary holdOn={isSessionLost}>
        <NotificationInboxContent />
      </AsyncBoundary>
    </main>
  );
}

function NotificationInboxContent() {
  const inbox = useNotificationInbox();
  const viewport = useMediaQueries();
  // 데이터는 게이트 뒤 브라우저에서만 읽는다(서버 렌더 없음) — 지금 시각으로 상대 시간을 계산해도 하이드레이션이 어긋나지 않는다
  const now = new Date();
  return (
    <Tabs value={inbox.tab} onValueChange={(v) => inbox.setTab(v as NotificationTab)}>
      <div className={s.toolbar}>
        {/* DS tab(gui `1184:33745` · `2025:1475`, 모바일 — 채움 덮어쓰기는 흰 바탕 그대로라 변형 없음).
            다른 창 새 알림 점은 DS Badge small(`2009:35590` · `2025:1477`)을 탭 글자 오른쪽 위에 */}
        <TabList aria-label="알림 창">
          {inbox.tabs.map((t) => (
            <Tab key={t.key} value={t.key} className={s.tab}>
              {t.label}
              {t.hasUnread && (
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
        <TabPanel key={t.key} value={t.key}>
          {inbox.switchingTab ? (
            // 창을 바꾸는 동안 — 탭 줄은 두고 목록 자리만
            <ScreenLoader />
          ) : inbox.empty ? (
            // DS Empty state small(gui `2370:1544` — #540): 그림 100(`img_지도 검색전` 돋보기 — 코드 `map-search`) · 제목 · 설명
            <EmptyState
              size="sm"
              className={s.empty}
              illustration={<Illustration name="map-search" width={100} alt="" />}
              title="아직 받은 알림이 없어요"
              description="새로운 소식이 생기면 여기에서 알려드릴게요"
            />
          ) : (
            <ul aria-label="알림 목록" aria-busy={inbox.sorting} className={s.list}>
              {inbox.items.map((item) => (
                <NotificationRow
                  key={item.id}
                  item={item}
                  now={now}
                  onOpen={() => inbox.open(item.id)}
                />
              ))}
            </ul>
          )}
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
      {/* 맨 위로(gui `2394:2109` — [WEB] 알림함 카드 2열 #551 · #556에만, 모바일 프레임에는 없다). 모바일에서 CSS로만 숨기면 `data-fab`가 남아 토스트를 위로 올리므로(Toast I-h2) 마운트 뒤 PC일 때만 그린다 */}
      {viewport === 'desktop' && <ScrollTopButton className={s.scrollTop} />}
    </Tabs>
  );
}

function NotificationRow({
  item,
  now,
  onOpen,
}: {
  item: InboxItem;
  now: Date;
  onOpen: () => void;
}) {
  const body = (
    <>
      <span className={s.head}>
        <span className={s.name}>
          <span className={s.icon}>
            <RowIcon icon={item.icon} tab={item.tab} />
          </span>
          <Txt typography="headingSmEmphasized" className={s.label}>
            {item.isNew && <VisuallyHidden>새 알림 · </VisuallyHidden>}
            {item.label}
          </Txt>
        </span>
        {item.createdAt && (
          <Txt
            as="time"
            typography="headingSm"
            color={colors.interactionInactive}
            className={s.time}
          >
            {formatKstRelative(item.createdAt, now)}
          </Txt>
        )}
      </span>
      <Txt typography="bodyLg" className={s.text}>
        {item.text}
      </Txt>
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
        <Link href={item.href} onClick={onOpen} className={s.row}>
          {body}
        </Link>
      ) : (
        <button type="button" onClick={onOpen} className={s.row}>
          {body}
        </button>
      )}
    </li>
  );
}
