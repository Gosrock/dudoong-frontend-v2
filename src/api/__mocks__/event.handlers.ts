import { http } from 'msw';

import { EVENT_SORTS, type EventSort } from '../event/schema';
import { mockNow, storedEvent, storedPublicEvent } from './event-store';
import {
  events,
  homeEvents,
  knownTagIds,
  liveDisplayStatus,
  recentOrder,
  tagGroups,
  toDetail,
  toListItem,
  upcomingOrder,
} from './fixtures/event';
import { mockRoleIn } from './hosting-event.handlers';
import { maskContacts } from './privacy-mask';
import {
  errors,
  fail,
  hasAccessToken,
  ok,
  paginate,
  publicIdMismatch,
  readId,
  readPageParams,
} from './respond';
import { publicTicketsOf } from './ticket-store';

/** 저장소에서 취소된 공연(E-11)인지 — 목록 fixture는 저장소와 따로라 id로 본다 */
const isStoredCanceled = (eventId: number) => !!storedEvent(eventId)?.canceledAt;

const eventNotFound = (request: Request) =>
  fail(request, 404, 'Event_404_1', '이벤트를 찾을 수 없습니다.');

/** `tagIds=1,2` 또는 `tagIds=1&tagIds=2`(Spring List<Long>). 숫자가 아니면 null */
function readTagIds(url: URL) {
  const raw = url.searchParams.getAll('tagIds').flatMap((v) => v.split(','));
  const ids = raw.filter((v) => v !== '').map(Number);
  return ids.every((n) => Number.isInteger(n)) ? ids : null;
}

const isEventSort = (v: string): v is EventSort => (EVENT_SORTS as readonly string[]).includes(v);

/** 공연 탐색(공개) — GE-11, GP-1, GP-2, GP-3, GP-5, GE-5 */
export const eventHandlers = [
  http.get('*/api/v2/tags', () => ok(tagGroups)),

  // 취소된 공연(E-11)은 홈 · 목록 · 검색에서 빠진다(`V2EventConditions.active`, 지난 공연 포함 검색도)
  http.get('*/api/v2/home', () =>
    ok({ events: homeEvents().filter((e) => !isStoredCanceled(e.eventId)) }),
  ),

  http.get('*/api/v2/events', ({ request }) => {
    const url = new URL(request.url);
    const paging = readPageParams(url, 10);
    const keyword = url.searchParams.get('keyword')?.trim() ?? '';
    const tagIds = readTagIds(url);
    const sort = url.searchParams.get('sort') ?? 'UPCOMING';
    if (!paging || keyword.length > 50 || !tagIds || tagIds.length > 50 || !isEventSort(sort)) {
      return errors.badRequest(request);
    }
    if (tagIds.some((id) => !knownTagIds.has(id))) {
      return fail(request, 400, 'Event_400_23', '태그가 올바르지 않습니다.');
    }
    const includePast = url.searchParams.get('includePast') === 'true';
    // 태그: 같은 분류 OR, 분류끼리 AND(api-contract §6)
    const wanted = new Map<string, Set<number>>();
    for (const g of tagGroups) {
      const inGroup = g.tags.filter((t) => tagIds.includes(t.tagId)).map((t) => t.tagId);
      if (inGroup.length) wanted.set(g.category, new Set(inGroup));
    }
    const now = mockNow();
    const matched = events
      .map((e) => liveDisplayStatus(e, now))
      .filter((e) => e.status !== 'PREPARING' && e.status !== 'DELETED')
      .filter((e) => includePast || e.displayStatus !== 'PAST')
      .filter((e) => !isStoredCanceled(e.eventId))
      .filter(
        (e) =>
          !keyword ||
          (e.name ?? '').includes(keyword) ||
          (e.host.name ?? '').includes(keyword) ||
          // 공연장 이름도(#922)
          (e.place?.name ?? '').includes(keyword),
      )
      .filter((e) => [...wanted.values()].every((ids) => e.tags.some((t) => ids.has(t.tagId))))
      .sort(sort === 'RECENT' ? recentOrder : upcomingOrder)
      .map(toListItem);
    return ok(paginate(matched, paging.page, paging.size));
  }),

  // 비로그인(쿠키 없음·만료·위조 — #792로 익명 처리) 요청이면 연락처의 전화·이메일을 가린다(백엔드 #822/#846). 공개 쿼리는 `credentials: 'omit'`라 언제나 가린 값
  http.get('*/api/v2/events/:eventId', ({ request, params, cookies }) => {
    const id = readId(params.eventId);
    if (id === null) return publicIdMismatch(request, cookies);
    // 공연 저장소(P11)를 읽는다 — 기본 정보 저장·등록이 바로 반영된다
    const event = storedPublicEvent(id);
    if (!event) return eventNotFound(request);
    const detail = toDetail(event);
    return ok(
      hasAccessToken(cookies) ? detail : { ...detail, contacts: maskContacts(detail.contacts) },
    );
  }),

  http.get('*/api/v2/events/:eventId/ticket-items', ({ request, params, cookies }) => {
    const id = readId(params.eventId);
    if (id === null) return publicIdMismatch(request, cookies);
    // 티켓 저장소(P12)를 읽는다 — 판매 중단·재개·만들기·수정·삭제가 바로 반영된다
    const event = storedPublicEvent(id);
    if (!event) return eventNotFound(request);
    const tickets = publicTicketsOf(id, event);
    // 취소된 공연은 티켓을 팔지 않는다(P-5 `isPurchasable=false`, 백엔드 #932)
    return ok(event.canceledAt ? tickets.map((t) => ({ ...t, isPurchasable: false })) : tickets);
  }),

  http.get('*/api/v2/events/:eventId/sections', ({ request, params, cookies }) => {
    const id = readId(params.eventId);
    if (id === null) return publicIdMismatch(request, cookies);
    // 준비중 공연은 활성 멤버(일반 포함)만 본다 — 그 밖은 존재를 숨기는 404(`V2ReadEventSectionsUseCase`, 432cce4)
    const event = storedEvent(id);
    if (!event) return eventNotFound(request);
    if (
      event.status === 'PREPARING' &&
      !(hasAccessToken(cookies) && mockRoleIn(event.host.hostId) !== null)
    ) {
      return eventNotFound(request);
    }
    return ok(event.sections);
  }),
];

/** 공연홈 근래 공연 요청(`homeRecentEventsQuery` — `includePast=true&page=0&size=6`)인지 */
function isHomeRecentRequest(request: Request) {
  const q = new URL(request.url).searchParams;
  return (
    q.get('includePast') === 'true' &&
    q.get('size') === '6' &&
    !q.get('keyword') &&
    !q.get('tagIds')
  );
}

/** 공연홈·공연 리스트(P5a) 시나리오 세트. 기본 목록 앞에 끼운다(`server.use(...)` / e2e `mockApi.use(...)`) */
export const eventBrowseSets = {
  /** 공연홈 근래 공연(GP-2 지난 공연 포함 — Design Sync #356) 없음. 공연 리스트(지난 공연 빼고)는 그대로 */
  homeEmpty: [
    http.get('*/api/v2/events', ({ request }) =>
      isHomeRecentRequest(request) ? ok(paginate([], 0, 6)) : undefined,
    ),
  ],
  /** 공연홈 근래 공연 5xx(서버 조회 → 크롤러 500) */
  homeServerError: [
    http.get('*/api/v2/events', ({ request }) =>
      isHomeRecentRequest(request) ? errors.serverError(request) : undefined,
    ),
  ],
  /** 공연홈 근래 공연에 끝난 공연이 섞임 — 시작 전 1(101) + 지난 공연 2(90 · 91). 끝난 카드는 흐리게(#356) */
  homeWithPast: [
    http.get('*/api/v2/events', ({ request }) => {
      if (!isHomeRecentRequest(request)) return undefined;
      const picked = [101, 90, 91]
        .map((id) => events.find((e) => e.eventId === id))
        .filter((e) => e !== undefined)
        .map(toListItem);
      return ok(paginate(picked, 0, 6));
    }),
  ],
  /** GP-2 결과 없음(필터와 무관) */
  listEmpty: [http.get('*/api/v2/events', () => ok(paginate([], 0, 10)))],
  /** GP-2 두 번째 페이지부터 5xx */
  listNextPageError: [
    http.get('*/api/v2/events', ({ request }) => {
      const page = Number(new URL(request.url).searchParams.get('page') ?? 0);
      return page > 0 ? errors.serverError(request) : undefined;
    }),
  ],
  /** GP-2 첫 페이지 5xx */
  listServerError: [http.get('*/api/v2/events', ({ request }) => errors.serverError(request))],
  /** GE-11 5xx */
  tagsServerError: [http.get('*/api/v2/tags', ({ request }) => errors.serverError(request))],
};
