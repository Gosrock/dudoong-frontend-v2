'use client';

import Link from 'next/link';

import type { RepresentativeEvent } from '@/api/me/schema';
import { UNNAMED_EVENT } from '@/features/shared/event-labels';
import { Avatar } from '@/ui/components/Avatar/Avatar';
import { Chip, type ChipColor } from '@/ui/components/Chip/Chip';
import { EmptyState, EmptyStateAction } from '@/ui/components/EmptyState/EmptyState';
import { InlineError } from '@/ui/components/InlineError/InlineError';
import { LoadMoreSentinel } from '@/ui/components/LoadMoreSentinel/LoadMoreSentinel';
import { ScrollTopButton } from '@/ui/components/ScrollTopButton/ScrollTopButton';
import { Skeleton } from '@/ui/components/Skeleton/Skeleton';
import { SortButton } from '@/ui/components/SortButton/SortButton';
import { useMediaQueries } from '@/ui/hooks/useMediaQueries';
import { Icon } from '@/ui/icons/Icon';
import { Flex } from '@/ui/primitives/Flex';
import { Txt } from '@/ui/primitives/Txt';

import * as p from './FollowingHostsView.css';
import { useFollowingHosts } from './model/useFollowingHosts';
import * as s from './ui/mypage.css';

/**
 * 대표 공연 배지(gui `1175:21264` 등 — `tag_v2` small, PC large `2405:2452` #724 · round): 예정 D-n violet weak · 당일 "D-DAY" violet fill · 공연종료 grey weak.
 * 공연 중은 GUI에 없어 당일과 같은 violet fill(🤖 디자인 Q180). 글자는 GUI대로 "공연종료"(공연 리스트 #162와 같게)
 */
function badgeChip(
  event: RepresentativeEvent,
  label: string,
): { color: ChipColor; theme: 'weak' | 'fill'; text: string } {
  switch (event.displayStatus) {
    case 'PAST':
      return { color: 'grey', theme: 'weak', text: '공연종료' };
    case 'ONGOING':
      return { color: 'violet', theme: 'fill', text: label };
    default:
      return { color: 'violet', theme: event.dDay === 0 ? 'fill' : 'weak', text: label };
  }
}

/**
 * `/mypage/following` 관심 호스트 — GUI `1175:20346` 관심호스트(2026-11-07 Ready, 모바일 390). PC는 `[WEB] 관심호스트` `2405:2157`
 * (Design Sync #557, 2026-12-20 Ready — 1440): 제목 24 · 정렬 오른쪽 · 카드 2열(테두리 · 모서리 16 · 안쪽 24, 카드를 누르면 호스트 홈) · 맨 위로.
 * 위 오른쪽 정렬(DS SortButton ▾ → DS `dropdown` — Design Sync #371 · #533 · #534: 공연임박순 `LATEST_EVENT` · 최근저장순 `FOLLOWED` ·
 * 이름순 `NAME`, 펼친 메뉴 GUI `2369:1149`). 와이어 때의 상태 필터 드롭다운(서버 `status` 3값)은 GUI에 없어 뺐다(GUI가 이긴다 — 디자인 Q180, 서버 정렬 기준 B61).
 * 행(#371): 호스트 영역(아바타 · 이름 · 대표 공연 제목 · 배지) 전체가 호스트 홈 링크, 아바타 오른쪽 아래 ♥는 관심 해제(목록에서 빠진다).
 */
export function FollowingHostsView() {
  const f = useFollowingHosts();
  const viewport = useMediaQueries();
  return (
    <main className={s.widePage}>
      <Txt as="h1" typography="headingMdEmphasized" className={`${s.title} ${s.wideTitle}`}>
        {/* PC 제목 글자는 프레임대로 붙여 쓴다(gui `2405:2162` "관심호스트" — 모바일 머리 제목 #436과 같음) */}
        관심호스트
      </Txt>
      <div className={p.sortBar}>
        {/* DS SortButton(gui `1175:20350`) → 펼치면 DS dropdown(고른 항목 ✓, 열리면 ⌃ — #534 `2369:1149`). 고르면 첫 페이지부터 다시 읽는다 */}
        <SortButton
          options={f.sortOptions.map((o) => ({ value: o.sort, label: o.label }))}
          value={f.sort}
          onChange={f.setSort}
        />
      </div>

      {f.listStatus === 'pending' && (
        <div aria-busy="true">
          <Flex direction="column" gap={3} padding={5}>
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} height={60} />
            ))}
          </Flex>
        </div>
      )}
      {f.listStatus === 'error' && <InlineError className={s.stateBox} onRetry={f.retry} />}
      {f.empty && (
        <div className={s.stateBox}>
          {/* 빈 상태는 GUI에 없다 — 개발 공용 컴포넌트 EmptyState로(Figma 코멘트 — 디자인 없음) */}
          <EmptyState
            title="아직 관심 호스트가 없어요"
            description="호스트 홈에서 ♡를 누르면 여기에 모여요."
            action={<EmptyStateAction href="/events">공연 둘러보기</EmptyStateAction>}
          />
        </div>
      )}

      <ul className={`${s.list} ${s.cardGrid}`} aria-label="관심 호스트 목록">
        {f.hosts.map((h) => {
          const badge =
            h.representativeEvent && h.badge ? badgeChip(h.representativeEvent, h.badge) : null;
          return (
            <li key={h.hostId} className={`${s.cardBox} ${p.hostRow}`} data-testid="following-host">
              {/* 호스트 영역 전체 → 호스트 홈(#371). ♥는 링크 밖 형제(누르는 칸이 겹쳐도 버튼이 위) */}
              <Link href={h.href} className={p.hostLink}>
                <Avatar size={60} src={h.profileImageUrl} />
                <Flex direction="column" gap={1} className={s.grow}>
                  <Txt typography="headingMd2Emphasized" lines={1}>
                    {h.name ?? '이름 없는 호스트'}
                  </Txt>
                  {h.representativeEvent && (
                    <Txt typography="headingSm" lines={1}>
                      {h.representativeEvent.name ?? UNNAMED_EVENT}
                    </Txt>
                  )}
                </Flex>
                {badge && (
                  <Chip
                    size="responsive"
                    shape="round"
                    color={badge.color}
                    theme={badge.theme}
                    className={p.badge}
                  >
                    {badge.text}
                  </Chip>
                )}
              </Link>
              {/* ♥(gui `1175:21260` DS ic_favorite filled 24 · 채움 `brand/accent`) — 아바타 오른쪽 아래에 겹친다. 누르는 칸은 44 */}
              <button
                type="button"
                className={p.heart}
                aria-label={`${h.name ?? '호스트'} 관심 해제`}
                aria-pressed
                onClick={() => f.unfollow(h.hostId)}
                disabled={f.isUnfollowing(h.hostId)}
              >
                <Icon name="favorite" />
              </button>
            </li>
          );
        })}
      </ul>
      {f.listStatus === 'success' && <LoadMoreSentinel list={f} />}
      {/* 맨 위로(gui `2405:2267` — PC 프레임에만). 마운트 뒤 PC일 때만(모바일 `data-fab`가 토스트를 올리지 않게) */}
      {viewport === 'desktop' && <ScrollTopButton />}
    </main>
  );
}
