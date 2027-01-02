'use client';

import { formatKstDotDateWeekday, formatKstTime } from '@/api/shared/date';
import { UNNAMED_EVENT } from '@/features/shared/event-labels';
import { Chip } from '@/ui/components/Chip/Chip';
import { ConcertCard } from '@/ui/components/ConcertCard/ConcertCard';
import { Skeleton } from '@/ui/components/Skeleton/Skeleton';

import { HOST_EVENT_CANCELED_LABEL } from '../model/host-home-rules';
import type { HostEventCard as HostEventCardItem } from '../model/useHostHome';
import * as s from './HostEventCard.css';

/** ConcertCard 날짜 줄 — `2026.01.01 수요일 (18:00)`(GUI `741:30947` · 공연홈과 같은 꼴). 시작 일시가 없으면 null */
export function hostEventCardDate(startAt: string | null): string | null {
  if (startAt === null) return null;
  return `${formatKstDotDateWeekday(startAt)} (${formatKstTime(startAt)})`;
}

/**
 * 호스트 공연 카드 — DS `ConcertCard`(GUI `741:30947` 홈 가로 줄 · `1423:2673` 공연 리스트 2열). 카드 전체가 링크다
 * (준비중은 `/hosting/events/[id]`, 그 밖은 `/events/[id]` — `hostEventHref`).
 * 칩은 준비중만 — 포스터 오른쪽 위 보라(시안 `1478:15867`은 초록 — 공연준비 홈과 같은 보라로, 디자이너 답 2027-01-01 `2062178806`).
 * 지난 공연(`isPast`)은 공연 리스트와 같게 포스터 흐림 + 왼쪽 위 "공연종료"(GUI `939:34039` — 호스트 홈에는 디자인이 없어 🤖, #581 1번 · Q291).
 * 목록이 예정 → 지난 순이라 경계가 보여야 한다. D-day 칩은 GUI에 없어 두지 않는다.
 * 호스트가 취소한 공연은 같은 자리에 "취소됨"(grey fill — 공연준비 홈 카드 `eventChipOf`와 같은 모양, 백엔드 #274 §1-1 · 디자인 없음 Q124 🤖).
 */
export function HostEventCard({
  item,
  className,
}: {
  item: HostEventCardItem;
  className?: string;
}) {
  const { event, href } = item;
  const ended = item.isPast && !item.isCanceled;
  return (
    <li className={className}>
      <ConcertCard
        href={href}
        title={event.name ?? UNNAMED_EVENT}
        date={hostEventCardDate(event.startAt)}
        posterUrl={event.posterImageUrl}
        ended={ended}
        badgePlacement={ended ? 'start' : 'end'}
        badge={ended ? ENDED_CHIP : hostEventChip(item)}
      />
    </li>
  );
}

/** 카드 하나의 로딩 자리 — 호스트 홈 가로 줄 · 공연 리스트 2열이 같이 쓴다 */
export function HostEventCardSkeleton({ className }: { className?: string }) {
  return (
    <div className={className ? `${s.skeleton} ${className}` : s.skeleton}>
      <Skeleton height="auto" className={s.skeletonPoster} />
      <div className={s.skeletonMeta}>
        <Skeleton shape="text" height={13} width="90%" />
        <Skeleton shape="text" height={18} width="70%" />
      </div>
    </div>
  );
}

const ENDED_CHIP = (
  <Chip size="sm" shape="round" color="grey" theme="weak">
    공연종료
  </Chip>
);

/** 포스터 오른쪽 위 칩 — 취소됨이 먼저, 그다음 준비중. 둘 다 아니면 없음(빈 칩 자리를 만들지 않게 요소 또는 null) */
function hostEventChip(item: HostEventCardItem) {
  if (item.isCanceled) {
    return (
      <Chip color="grey" theme="fill" wide>
        {HOST_EVENT_CANCELED_LABEL}
      </Chip>
    );
  }
  if (item.isPreparing) {
    return (
      <Chip color="violet" theme="weak" wide>
        준비중
      </Chip>
    );
  }
  return null;
}
