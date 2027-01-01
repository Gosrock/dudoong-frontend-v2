'use client';

import type { ReadOnlyReason } from '@/features/hosting/shared/model/event-scope';
import { useEventScope } from '@/features/hosting/shared/model/useEventScope';

import { NoticeBox } from './NoticeBox';

/**
 * 읽기 전용 안내(일반 멤버 · 끝난 공연) — 제목 아래 노란 상자. 끝난 공연은 GUI `안내_끝난 공연`(PC `2495:46547` · 모바일 `2495:46614`, #605),
 * 일반 멤버도 같은 상자(디자이너 답 2026-12-31, 코멘트 `2036107141`). 공연 화면마다 제목 아래에 둔다.
 * 예매자 관리의 끝난 공연 안내는 구매자 정보 가림과 한 상자라 그 화면이 따로 그린다(`only={['role']}`).
 * 취소된 공연(#804)은 고치는 화면에만 — 대시보드는 "취소된 공연이에요" 안내가 따로 있고, QR 체크인은 고치는 화면이 아니다
 */
export function ReadOnlyNotice({
  eventId,
  only,
  className,
}: {
  eventId: string;
  /** 이 이유들일 때만 그린다 */
  only?: readonly ReadOnlyReason[];
  className?: string;
}) {
  const { readOnlyReason, readOnlyMessage } = useEventScope(eventId);
  if (!readOnlyReason || (only && !only.includes(readOnlyReason))) return null;
  return (
    <NoticeBox icon="important" className={className}>
      <span data-testid="read-only">{readOnlyMessage}.</span>
    </NoticeBox>
  );
}
