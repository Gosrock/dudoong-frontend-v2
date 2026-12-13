'use client';

import { useState } from 'react';

import type { ActorRole } from '@/features/shared/permission/model/can';

import { buyerInfoMaskedIn } from './guest-rules';

type Row = Parameters<typeof buyerInfoMaskedIn>[1][number];

/**
 * 이 탭 목록에 가림 기간이 지난 값이 한 번이라도 보였는지(#447). 한 번 보이면 화면을 떠날 때까지 그대로 — 검색 결과가 0건이어도
 * 완전 일치 안내 · 가림 안내가 사라지지 않게(가림은 공연 단위라 다시 원본이 되지 않는다). 상태는 렌더 중에 고친다(파생 상태)
 */
export function useBuyerInfoMasked(
  role: ActorRole | null | undefined,
  rows: readonly Row[],
): boolean {
  const [seen, setSeen] = useState(false);
  const now = buyerInfoMaskedIn(role, rows);
  if (now && !seen) setSeen(true);
  return seen || now;
}
