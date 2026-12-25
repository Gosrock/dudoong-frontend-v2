'use client';

import { useEffect, useState } from 'react';

import type { ActorRole } from '@/features/shared/permission/model/can';

import { buyerInfoMaskedIn } from './guest-rules';

/** 화면(세 탭)이 같이 쓰는 가림 여부 */
export type BuyerInfoMask = { masked: boolean; onMasked: () => void };

type Row = Parameters<typeof buyerInfoMaskedIn>[1][number];

/**
 * 이 탭 목록에 가림 기간이 지난 값이 한 번이라도 보였는지(#447). 한 번 보이면 같은 공연 · 역할인 동안 그대로 — 검색 결과가 0건이어도
 * 완전 일치 안내 · 가림 안내가 사라지지 않게(가림은 공연 단위라 다시 원본이 되지 않는다). 공연이나 역할이 바뀌면 버린다
 * (`useLastCounts`와 같은 방식 — tap-review 2026-12-14). 상태는 렌더 중에 고친다(파생 상태).
 * `mask` — 화면이 든 가림 여부(`useGuestsNotice`). 이 탭에서 보이면 알리고, 다른 탭에서 보였으면 이 탭도 가린 공연으로 본다
 */
export function useBuyerInfoMasked(
  scope: string,
  role: ActorRole | null | undefined,
  rows: readonly Row[],
  mask?: BuyerInfoMask,
): boolean {
  const key = `${scope}:${role ?? ''}`;
  const [seenKey, setSeenKey] = useState<string | null>(null);
  const now = buyerInfoMaskedIn(role, rows);
  if (now && seenKey !== key) setSeenKey(key);
  const masked = now || seenKey === key || (mask?.masked ?? false);
  const onMasked = mask?.onMasked;
  useEffect(() => {
    if (masked) onMasked?.();
  }, [masked, onMasked]);
  return masked;
}
