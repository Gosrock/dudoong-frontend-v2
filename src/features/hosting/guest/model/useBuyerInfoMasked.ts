'use client';

import { useEffect, useState } from 'react';

import type { ActorRole } from '@/features/shared/permission/model/can';

import { buyerInfoMaskedIn } from './guest-rules';

type Row = Parameters<typeof buyerInfoMaskedIn>[1][number];

/**
 * 이 탭 목록에 가림 기간이 지난 값이 한 번이라도 보였는지(#447). 한 번 보이면 같은 공연 · 역할인 동안 그대로 — 검색 결과가 0건이어도
 * 완전 일치 안내 · 가림 안내가 사라지지 않게(가림은 공연 단위라 다시 원본이 되지 않는다). 공연이나 역할이 바뀌면 버린다
 * (`useLastCounts`와 같은 방식 — tap-review 2026-12-14). 상태는 렌더 중에 고친다(파생 상태).
 * `onMasked` — 제목 아래 안내(`useGuestsNotice`)에 알린다
 */
export function useBuyerInfoMasked(
  scope: string,
  role: ActorRole | null | undefined,
  rows: readonly Row[],
  onMasked?: () => void,
): boolean {
  const key = `${scope}:${role ?? ''}`;
  const [seenKey, setSeenKey] = useState<string | null>(null);
  const now = buyerInfoMaskedIn(role, rows);
  if (now && seenKey !== key) setSeenKey(key);
  const masked = now || seenKey === key;
  useEffect(() => {
    if (masked) onMasked?.();
  }, [masked, onMasked]);
  return masked;
}
