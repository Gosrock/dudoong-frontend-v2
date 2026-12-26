import type { MyEvent } from '@/api/event/schema';
import type { HostRole } from '@/api/shared/common-schema';
import { formatKstKoreanDate, formatKstTime } from '@/api/shared/date';
import { formatDday } from '@/api/shared/dday';
import { type ChipColor, type ChipTheme } from '@/ui/components/Chip/Chip';

import { HOST_ROLE_LABEL } from './host-role';

/**
 * 공연준비 홈 카드의 표시값(plan P10a V). 칩 색은 design-system §3 "옛 Tag → tag_v2" 표 그대로 —
 * role chip 매니저 cyan(weak, lg, round — 마스터는 GUI 홈 줄 `2332:3526` · `2332:3721`대로 violet `#633EE7`, 2026-12-25), Concert state chip 준비중 green · D-day red · 공연중 red fill · 지난 공연 grey.
 */

export type ChipLook = { label: string; color: ChipColor; theme: ChipTheme };

/**
 * 호스트 카드의 내 역할 배지. 일반 멤버(`GUEST`)는 DS role chip에 없어 grey로 "일반"을 단다(🤖 판단 — 역할을 모든 카드에 보이려고).
 * 모르는 역할(`UNKNOWN`)은 배지 없음.
 */
const ROLE_CHIP: Record<HostRole, ChipLook | null> = {
  MASTER: { label: HOST_ROLE_LABEL.MASTER, color: 'violet', theme: 'weak' },
  MANAGER: { label: HOST_ROLE_LABEL.MANAGER, color: 'cyan', theme: 'weak' },
  GUEST: { label: HOST_ROLE_LABEL.GUEST, color: 'grey', theme: 'weak' },
  UNKNOWN: null,
};

export const roleChipOf = (role: HostRole): ChipLook | null => ROLE_CHIP[role];

/**
 * 공연 카드 상태 칩. 모르는 표시 상태는 칩 없음. 호스트가 취소한 공연(E-11 `canceledAt`, 상태는 OPEN 그대로)은 표시 상태보다 먼저
 * "취소됨"(grey fill — 지난 공연 grey weak와 구분, 디자인 없음 Q124)
 */
export function eventChipOf(
  event: Pick<MyEvent, 'displayStatus' | 'dDay' | 'canceledAt'>,
): ChipLook | null {
  // GUI 취소된 공연 포스터 칩(`1912:3661` · `1912:4466` — #EEEEED · #8E8D89 = grey weak, Design Sync #332 · Q124 닫음)
  if (event.canceledAt) return { label: EVENT_CANCELED_LABEL, color: 'grey', theme: 'weak' };
  switch (event.displayStatus) {
    case 'PREPARING':
      return { label: '준비중', color: 'green', theme: 'weak' };
    case 'UPCOMING':
      return {
        label: event.dDay === null ? '예정' : formatDday(event.dDay),
        color: 'red',
        theme: 'weak',
      };
    case 'ONGOING':
      return { label: '공연중', color: 'red', theme: 'fill' };
    case 'PAST':
      return { label: '지난 공연', color: 'grey', theme: 'weak' };
    default:
      return null;
  }
}

/**
 * 공연준비 홈 카드 상태 칩 — 화면 디자인(보라) 그대로(GUI `2257:51624` D-15 violet weak · 당일 D-DAY violet fill, PC `2332:2741` 준비중 violet weak).
 * 디자이너 답(Figma 코멘트 2043454682, 2026-12-12): DS Concert state chip(초록 · 빨강)은 옛것이라 화면을 따른다. 대시보드는 아직 `eventChipOf`.
 * 공연중(ONGOING)은 "공연중 ON AIR" violet fill — 디자이너가 PC 홈 왼쪽에 둔 칩 정의 `2440:41630`(답 2026-12-20, Figma 코멘트 2045048578).
 * 같은 정의의 "공연종료"(`2440:41627`)는 관객 카드 문구라, Ready 카드(PC `2332:2751`)에 그려진 "지난 공연"을 그대로 둔다 🤖. 취소됨은 grey weak
 */
export function homeEventChipOf(
  event: Pick<MyEvent, 'displayStatus' | 'dDay' | 'canceledAt'>,
): ChipLook | null {
  const base = eventChipOf(event);
  if (!base || event.canceledAt) return base;
  switch (event.displayStatus) {
    case 'PREPARING':
      return { ...base, color: 'violet', theme: 'weak' };
    case 'UPCOMING':
      return { ...base, color: 'violet', theme: event.dDay === 0 ? 'fill' : 'weak' };
    case 'ONGOING':
      return { label: '공연중 ON AIR', color: 'violet', theme: 'fill' };
    default:
      return base;
  }
}

/** 취소된 공연 칩·줄 글자(E-11 `canceledAt`) */
export const EVENT_CANCELED_LABEL = '취소됨';

/**
 * 공연 사이드바 카드 둘째 줄 — 호스트명 · D-n. 취소된 공연은 D-n 대신 "취소됨"(이슈 #274 §1-1 — 취소돼도 `displayStatus`가
 * UPCOMING일 수 있어 판매 중처럼 D-n이 보였다. Api 2.5.15부터 서버도 `dDay`를 null로 준다)
 */
export function eventMetaLineOf(event: Pick<MyEvent, 'hostName' | 'dDay' | 'canceledAt'>): string {
  const when = event.canceledAt
    ? EVENT_CANCELED_LABEL
    : event.dDay !== null
      ? formatDday(event.dDay)
      : null;
  return [event.hostName, when].filter(Boolean).join(' · ');
}

/**
 * 공연 카드 정보 줄 — 접두어 없이 호스트명 / 날짜 / 시작~종료 시각 / 장소(plan P10a GUI 문구). 값이 없는 줄은 뺀다(준비중 공연은 대부분 비어 있다).
 * 종료가 다른 날이면 시각 줄에 종료 날짜를 붙인다. 장소는 공연장 이름, 없으면 주소.
 */
export function eventLinesOf(
  event: Pick<MyEvent, 'hostName' | 'startAt' | 'endAt' | 'placeName' | 'placeAddress'>,
): string[] {
  const lines: string[] = [];
  if (event.hostName) lines.push(event.hostName);
  if (event.startAt) {
    lines.push(formatKstKoreanDate(event.startAt));
    const start = formatKstTime(event.startAt);
    if (event.endAt) {
      const sameDay = event.endAt.slice(0, 10) === event.startAt.slice(0, 10);
      const end = sameDay
        ? formatKstTime(event.endAt)
        : `${formatKstKoreanDate(event.endAt)} ${formatKstTime(event.endAt)}`;
      lines.push(`${start}~${end}`);
    } else {
      lines.push(start);
    }
  }
  const place = event.placeName ?? event.placeAddress;
  if (place) lines.push(place);
  return lines;
}

/** 이름을 아직 안 정한 준비중 호스트(공연은 `features/shared/event-labels` `UNNAMED_EVENT`) */
export const UNNAMED_HOST = '이름 없는 호스트';

/**
 * 공연 탭 빈 상태(GUI `2260:55771` — 버튼 [새 공연 만들기]는 Design Sync #493에서 바로잡음) ·
 * 검색 결과 없음 둘은 GUI `2331:61047`(공연) · `2331:61206`(호스트) — Design Sync #508
 */
export const EVENTS_EMPTY_TITLE = '공연이 없어요';
export const EVENTS_SEARCH_EMPTY_TITLE = '해당 공연을 찾을 수 없어요.';
export const HOSTS_SEARCH_EMPTY_TITLE = '해당 호스트를 찾을 수 없어요.';
