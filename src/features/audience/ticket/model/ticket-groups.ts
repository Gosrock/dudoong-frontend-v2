import type {
  MyTicketElement,
  MyTicketGroup,
  MyTicketState,
  NewApproved,
} from '@/api/my-ticket/schema';
import { MY_TICKET_STATES } from '@/api/my-ticket/schema';
import { kstDayDiff } from '@/api/shared/date';
import { orderHref } from '@/features/shared/routes';

import {
  isCanceledTicketState,
  TICKET_STATE_ORDER,
  ticketStateView,
  type TicketTone,
} from './my-ticket-state';

const KNOWN = new Set<string>(MY_TICKET_STATES);

/**
 * 묶음 카드 오른쪽 위 칩 하나(GUI `2301:69515` 한 주문 2장 이상도 칩 하나 · 개수 없음 — 사용자 결정 2026-11-08, 카드 `1262:286`).
 * - 티켓이 있으면 **지금 페이저로 보고 있는 티켓**(`selectedTicket`)의 상태. 섞인 주문에서 어느 칩을 보일지는 GUI에 없어
 *   정함(🤖 Claude 판단 2026-11-08 — 되돌리기 쉬운 쪽. Figma 코멘트 #1989727894 답글)
 * - 티켓 없는 승인 대기·거절 주문은 `counts`의 상태(정해진 순서 첫 번째, 모르는 키는 UNKNOWN)
 * - 공연 진행 중이면 승인완료 대신 "공연중 ON AIR"(`2301:70352`)
 */
export type CardChip =
  { kind: 'ON_AIR' } | { kind: 'STATE'; state: MyTicketState; label: string; tone: TicketTone };

/** 티켓 없는 묶음의 상태 — `counts`(키가 열린 맵)에서 0개를 빼고 정해진 순서 첫 번째. 없으면 null */
export function headState(counts: Record<string, number>): MyTicketState | null {
  const present = new Set<MyTicketState>();
  for (const [key, count] of Object.entries(counts)) {
    if (!Number.isFinite(count) || count <= 0) continue;
    present.add((KNOWN.has(key) ? key : 'UNKNOWN') as MyTicketState);
  }
  return TICKET_STATE_ORDER.find((s) => present.has(s)) ?? null;
}

export function cardChip(
  group: Pick<MyTicketGroup, 'counts' | 'event'>,
  ticket: Pick<MyTicketElement, 'state'> | null,
): CardChip | null {
  const state = ticket?.state ?? headState(group.counts);
  if (state === null) return null;
  if (state === 'APPROVED' && group.event?.displayStatus === 'ONGOING') return { kind: 'ON_AIR' };
  return { kind: 'STATE', state, ...ticketStateView(state) };
}

/** 묶음 카드에 필요한 파생값 */
export type TicketGroupView = {
  group: MyTicketGroup;
  key: string;
  /** [주문상세] 주소. 받은 티켓 묶음(`orderUuid=null`)은 null — 버튼을 두지 않는다 */
  orderHref: string | null;
  /** 티켓 없이 주문만 있는 묶음(승인 대기·거절). 캐러셀·QR이 없다 */
  orderOnly: boolean;
  /** 티켓 장수(캐러셀 페이지 수) */
  total: number;
};

export function toTicketGroupView(group: MyTicketGroup): TicketGroupView {
  return {
    group,
    key: group.groupKey,
    orderHref: group.orderUuid ? orderHref(group.orderUuid) : null,
    orderOnly: group.tickets.length === 0,
    total: group.tickets.length,
  };
}

/**
 * 티켓 페이지에 보일 묶음인지 — "공연 당일 자정까지 · 다가오는 공연 티켓만"(디자이너 답 2026-12-26, design-requests Q64).
 * 공연이 끝났고 공연 시작일(한국 시간)의 자정도 지났으면 숨긴다. 자정을 넘겨 끝나는 공연은 끝날 때까지 QR이 있어야 해서
 * 끝나기 전에는 숨기지 않는다(🤖). 삭제된 공연(`event=null`)은 숨기고, 시작 시각이 없거나 상태를 모르면 보인다(🤖).
 */
export function isVisibleTicketGroup({ event }: Pick<MyTicketGroup, 'event'>, now: Date): boolean {
  if (event === null) return false;
  if (event.displayStatus !== 'PAST' || event.startAt === null) return true;
  return kstDayDiff(event.startAt, now) >= 0;
}

/** 티켓이 모두 취소된 묶음. 정상 티켓이 하나라도 있거나 티켓 없는 주문(승인 대기 · 거절)이면 아니다 */
const isCanceledGroup = ({ tickets }: Pick<MyTicketGroup, 'tickets'>): boolean =>
  tickets.length > 0 && tickets.every((t) => isCanceledTicketState(t.state));

/**
 * 티켓 페이지의 묶음 목록 — 보일 것만 남기고(`isVisibleTicketGroup`), 다가오는 · 진행 중 → 오늘 끝난 공연 → 모두 취소된 묶음
 * 순서로 둔다(취소는 후순위 — Design Sync #697). 같은 무리 안에서는 서버 순서(공연 임박순) 그대로다.
 */
export function visibleTicketGroups<T extends Pick<MyTicketGroup, 'event' | 'tickets'>>(
  groups: readonly T[],
  now: Date,
): T[] {
  const visible = groups.filter((g) => isVisibleTicketGroup(g, now));
  const rank = (g: T) => {
    if (isCanceledGroup(g)) return 2;
    return g.event?.displayStatus === 'PAST' ? 1 : 0;
  };
  return visible.sort((a, b) => rank(a) - rank(b));
}

/** 캐러셀 텍스트 페이저 `N/M`(1부터). 티켓이 없으면 null */
export const pagerLabel = (index: number, total: number) =>
  total > 0 ? `${clampIndex(index, total) + 1}/${total}` : null;

/** 묶음 안 인덱스를 범위 안으로(목록이 다시 와서 장수가 줄어도 깨지지 않게) */
export const clampIndex = (index: number, total: number) =>
  total <= 0 ? 0 : Math.min(Math.max(0, Math.trunc(index) || 0), total - 1);

/**
 * 티켓탭 공지 바(GUI `908:3276` — 승인 `2301:69515` · 승인거절 `2301:70229` · 공연중 `2301:70352`, design-requests Q55).
 * - `REFUSED`: T-3 `refusedOrderUuids`(2.5.4~)가 있으면 "티켓 주문이 거절·취소되었습니다." + [티켓보기] → **O-3 주문 상세**
 *   (`refusedOrderUuids[0]`). O-3을 열어야 서버가 푼다(백엔드 #905 §2-2) — 티켓탭 묶음으로 넘기지 않는다
 * - `APPROVED`: `hasNew`면 "티켓 주문이 승인되었습니다!" + [티켓보기] → `orderUuids[0]`의 묶음(목록에 없으면 버튼 없이).
 *   티켓탭 진입만으로는 풀리지 않는다 — T-2를 열거나 알림을 읽어야 서버가 푼다
 * - `ONGOING`: 서버 값이 없다 — 티켓이 있는 묶음 중 공연이 진행 중이면(T-1 `event.displayStatus === 'ONGOING'`, 서버가 요청 시점에
 *   시작 ≤ 지금 < 종료로 계산 — T-1에는 종료 시각 필드가 없다) "공연이 시작되었습니다!"
 * - `PENDING`: 승인 대기 주문(티켓 없이 `counts.PENDING_APPROVE` > 0)이 있으면 "티켓 주문이 완료되었습니다!"(GUI `2301:70290` 승인대기 —
 *   Notice 테두리 칩, 버튼 없음. 서버 값이 없어 목록으로 판정 — 🤖 Claude 판단 2026-12-13, 되돌리려면 이 줄과 분기를 뺀다)
 * - `DEFAULT`: 기본 TIP(`2301:69830`)
 *
 * 우선순위 거절 > 승인 > 공연 중 > 승인 대기 > 기본 — Figma에 없어 정함(🤖 Claude 판단 2026-11-01: 놓치면 안 되는 것 · 할 일이 있는 것 먼저.
 * Figma 코멘트로 물음). T-3이 실패하거나 아직이면 승인·거절 없이 공연 중 · 기본만 본다.
 */
export type TicketNoticeBar =
  | { kind: 'REFUSED'; orderHref: string }
  | { kind: 'APPROVED'; targetGroupKey: string | null }
  | { kind: 'ONGOING' }
  | { kind: 'PENDING' }
  | { kind: 'DEFAULT' };

/** T-3 응답. `refusedOrderUuids`는 2.5.4부터라 없을 수 있다(스키마는 빈 배열로 채운다) */
type NoticeInput = {
  hasNew: NewApproved['hasNew'];
  orderUuids: readonly string[];
  refusedOrderUuids?: readonly string[];
};

/**
 * 숨긴 묶음(지난 · 삭제된 공연)의 주문을 승인 공지에서 뺀다. 서버 T-3은 지난 공연의 안 읽은 승인 알림도 계속 주는데, 카드가 없으면
 * T-2를 열어 풀 수 없어 공지가 계속 남는다. 아직 목록에 없는 주문은 숨긴 것이 아니므로 둔다. 거절은 주문 상세에서 풀려 그대로 둔다.
 */
export function noticeWithoutHidden(
  notice: NoticeInput | undefined,
  groups: readonly Pick<MyTicketGroup, 'groupKey' | 'orderUuid'>[],
  visible: readonly Pick<MyTicketGroup, 'groupKey'>[],
): NoticeInput | undefined {
  if (!notice?.hasNew) return notice;
  const shown = new Set(visible.map((g) => g.groupKey));
  const hidden = new Set(groups.filter((g) => !shown.has(g.groupKey)).map((g) => g.orderUuid));
  const orderUuids = notice.orderUuids.filter((uuid) => !hidden.has(uuid));
  return { ...notice, hasNew: orderUuids.length > 0, orderUuids };
}

export function noticeBar(
  notice: NoticeInput | undefined,
  groups: readonly (Pick<MyTicketGroup, 'groupKey' | 'orderUuid' | 'event' | 'tickets'> &
    Partial<Pick<MyTicketGroup, 'counts'>>)[],
): TicketNoticeBar {
  const refused = notice?.refusedOrderUuids?.[0];
  if (refused) return { kind: 'REFUSED', orderHref: orderHref(refused) };
  if (notice?.hasNew) {
    const first = notice.orderUuids[0];
    const target = groups.find((g) => g.orderUuid !== null && g.orderUuid === first);
    return { kind: 'APPROVED', targetGroupKey: target?.groupKey ?? null };
  }
  if (groups.some((g) => g.tickets.length > 0 && g.event?.displayStatus === 'ONGOING')) {
    return { kind: 'ONGOING' };
  }
  if (groups.some((g) => g.tickets.length === 0 && (g.counts?.PENDING_APPROVE ?? 0) > 0)) {
    return { kind: 'PENDING' };
  }
  return { kind: 'DEFAULT' };
}
