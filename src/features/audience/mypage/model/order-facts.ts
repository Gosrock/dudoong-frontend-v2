import type { MyOrderDetail } from '@/api/order/schema';
import { isKstDateTime } from '@/api/shared/date';
import { eventSchedule, scheduleTimeRange } from '@/features/audience/event/model/event-schedule';
import { hostHref } from '@/features/shared/routes';
import { kakaoMapLinks } from '@/utils/kakao-map';

/** 주문상세 요약 표 한 줄 */
export type OrderFact = {
  label: string;
  value: string;
  link?: { label: string; href: string; external?: boolean; ariaLabel?: string };
};

const dateTimeOrNull = (v: string | null) => (v && isKstDateTime(v) ? v : null);

/**
 * 주문상세 요약 표(GUI `2390:33014` · 모바일 `2360:8345`) — 호스트 · 일자 "2026.01.15 (토)" · 시간 "18:00 ~ 21:00 (180분)" · 장소 ·
 * 티켓 "이름 / 3매". 값이 없는 줄(장소 미정 · 삭제된 공연)은 뺀다
 */
export function orderFacts({
  event,
  ticket,
  quantity,
}: Pick<MyOrderDetail, 'event' | 'ticket' | 'quantity'>): OrderFact[] {
  const facts: OrderFact[] = [];
  if (event?.hostName) {
    facts.push({
      label: '호스트',
      value: event.hostName,
      link:
        event.hostId === null ? undefined : { label: '호스트홈으로', href: hostHref(event.hostId) },
    });
  }
  const schedule =
    event &&
    eventSchedule({
      startAt: dateTimeOrNull(event.startAt),
      endAt: dateTimeOrNull(event.endAt),
      runTime: event.runTime,
    });
  if (schedule) {
    facts.push({ label: '일자', value: schedule.date });
    facts.push({ label: '시간', value: scheduleTimeRange(schedule) });
  }
  if (event?.place?.name) {
    const { map } = kakaoMapLinks(event.place);
    facts.push({
      label: '장소',
      value: event.place.name,
      link: map
        ? {
            label: '지도보기',
            href: map,
            external: true,
            ariaLabel: `${event.place.name} 지도보기`,
          }
        : undefined,
    });
  }
  facts.push({ label: '티켓', value: `${ticket.name ?? '—'} / ${quantity}매` });
  return facts;
}
