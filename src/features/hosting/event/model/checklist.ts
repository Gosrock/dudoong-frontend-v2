import type { EventChecklist } from '@/api/event/schema';
import { eventHref, type EventMenuKey } from '@/features/hosting/shared/model/event-scope';

/**
 * 대시보드 등록 체크리스트(GE-7, plan P11). GUI `727:23088`(0/3) · `745:32167`(3/3) — 행 ›는 각 화면으로 간다.
 * ③ 티켓은 "티켓 없음" 공연이면 면제(`ticketRequired=false`)다 — 그때는 ③ 행을 빼고 두 줄만 보인다(GUI `체크리스트_티켓 없는 공연`
 * `1929:6909` · `1913:39649` — Design Sync #333 · #334, 2026-11-21. 전에는 "필요 없어요" 표시를 단 채 찬 행으로 두었다).
 */

export type ChecklistItem = {
  key: 'basic' | 'detail' | 'ticket';
  label: string;
  /** 찼는지 */
  done: boolean;
  href: string;
};

const ROWS: { key: ChecklistItem['key']; label: string; menu: EventMenuKey }[] = [
  { key: 'basic', label: '기본 정보 입력', menu: 'info' },
  { key: 'detail', label: '상세 정보 입력', menu: 'detail' },
  { key: 'ticket', label: '하나 이상의 티켓 생성', menu: 'tickets' },
];

export function checklistItemsOf(eventId: string | number, c: EventChecklist): ChecklistItem[] {
  return ROWS.filter((row) => row.key !== 'ticket' || c.ticketRequired).map((row) => {
    const done =
      row.key === 'basic'
        ? c.isBasicFilled
        : row.key === 'detail'
          ? c.isDetailFilled
          : c.hasValidTicket;
    return { key: row.key, label: row.label, done, href: eventHref(eventId, row.menu) };
  });
}

/** "n/3" 진행(티켓 없는 공연은 "n/2") */
export const checklistProgress = (items: readonly ChecklistItem[]) => ({
  done: items.filter((i) => i.done).length,
  total: items.length,
});
