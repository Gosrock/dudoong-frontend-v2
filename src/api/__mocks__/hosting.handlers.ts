import { http, type HttpHandler } from 'msw';

import {
  HOST_CONTACT_VALUE_MAX,
  HOST_CONTACTS_MAX,
  HOST_CONTACTS_MIN,
  HOST_INTRODUCE_MAX,
  HOST_NAME_MAX,
  HOST_PHONE_VALUE_MAX,
} from '../host/schema';
import { CONTACT_TYPES } from '../shared/common-schema';
import { mockNow, resetEventStore } from './event-store';
import {
  CREATED_HOST_ID_START,
  defaultMemberships,
  hostEventsOf,
  manyMemberships,
  mixedMemberships,
  type MockMembership,
  toMyEvent,
  toMyHost,
} from './fixtures/hosting';
import { resetGuestStore } from './guest-store';
import { isHostDeleted, mockUserRoleIn, profileEditOf, resetHostStore } from './host-store';
import { errors, fail, ok, paginate, readPageParams, requireAuth } from './respond';
import { resetTicketStore } from './ticket-store';

/**
 * 공연준비 홈(P10a) — GH-1 `GET /me/hosts` · GE-1 `GET /me/events` · PH-2 `POST /hosts`(모두 로그인).
 * 기준: 백엔드 `V2HostController`·`V2EventController`(432cce4)와 api-contract §1 페이지네이션(카드형 기본 10, 상한 50, `keyword` 50자).
 *
 * PH-2로 만든 호스트는 모듈 저장소에 남아 다음 GH-1에 나온다(호스트 생성 → 목록 반영, plan P10a). 새 호스트는 마스터,
 * 공연 0개, 목록 맨 앞(서버도 호스트 id 큰 순). vitest·e2e는 `resetHostingStore()`로 비운다.
 */

/** 만든 호스트(최근 것이 앞) */
let created: MockMembership[] = [];
let nextHostId = CREATED_HOST_ID_START;

/**
 * 만든 호스트를 지운다(vitest `beforeEach`·e2e `test.beforeEach`). GH-1·GE-1이 읽는 호스트 저장소(P10b 설정·멤버·양도 —
 * `host-store.ts`), 공연 저장소(P11 만들기·수정·등록·삭제 — `event-store.ts`), 티켓·옵션 저장소(P12 — `ticket-store.ts`), 예매자 저장소(P13a — `guest-store.ts`)도 함께 되돌린다
 */
export function resetHostingStore() {
  created = [];
  nextHostId = CREATED_HOST_ID_START;
  resetHostStore();
  resetEventStore();
  resetTicketStore();
  resetGuestStore();
}

/** PH-2로 만든 호스트(mock 사용자가 마스터). 공연 관리(P11) mock이 역할·호스트 이름을 읽는다 */
export const createdHostOf = (hostId: number): MockMembership | undefined =>
  created.find((m) => m.hostId === hostId);

const KEYWORD_MAX = 50;

/** `keyword`(부분일치) 읽기. 50자 넘으면 `null` → 400 */
function readKeyword(url: URL): string | null | undefined {
  const raw = url.searchParams.get('keyword');
  if (raw === null) return undefined;
  if (raw.length > KEYWORD_MAX) return null;
  return raw.trim();
}

/**
 * 호스트 저장소(P10b)를 덮는다 — 마스터를 넘기면 `myRole`이 매니저로, 설정에서 바꾼 이름·이미지도 카드에 나온다.
 * 저장소에 mock 사용자가 없는 호스트(세트가 만든 멤버십)는 세트 값 그대로.
 */
function managed(m: MockMembership): MockMembership {
  const role = mockUserRoleIn(m.hostId);
  const edit = profileEditOf(m.hostId);
  return {
    ...m,
    ...(role && role !== 'UNKNOWN' && { myRole: role }),
    ...(edit?.name !== undefined && { name: edit.name }),
    ...(edit?.profileImageUrl !== undefined && { profileImageUrl: edit.profileImageUrl }),
  };
}

const includes = (value: string | null, keyword: string | undefined) =>
  !keyword || (value ?? '').includes(keyword);

function listHandlers(memberships: () => MockMembership[]): HttpHandler[] {
  return [
    http.get('*/api/v2/me/hosts', ({ request, cookies }) => {
      const denied = requireAuth(request, cookies);
      if (denied) return denied;
      const url = new URL(request.url);
      const paging = readPageParams(url, 10);
      const keyword = readKeyword(url);
      if (!paging || keyword === null) return errors.badRequest(request);
      const list = memberships()
        // H-22로 지운 호스트는 빠진다(#348 B73)
        .filter((m) => !isHostDeleted(m.hostId))
        .map(managed)
        .filter((m) => includes(m.name, keyword))
        .map((m) => toMyHost(m, hostEventsOf(m.hostId).length));
      return ok(paginate(list, paging.page, paging.size));
    }),

    http.get('*/api/v2/me/events', ({ request, cookies }) => {
      const denied = requireAuth(request, cookies);
      if (denied) return denied;
      const url = new URL(request.url);
      const paging = readPageParams(url, 10);
      const keyword = readKeyword(url);
      const sort = url.searchParams.get('sort') ?? 'LATEST';
      // 2.5.7 — 대문자 SCHEDULE · LATEST만, 그 밖은 400(백엔드 #928 B32)
      if (!paging || keyword === null || !MY_EVENT_SORTS.has(sort)) {
        return errors.badRequest(request);
      }
      const list = memberships()
        .map(managed)
        .flatMap((m) => hostEventsOf(m.hostId).map((e) => toMyEvent(e, m.myRole)))
        .filter((e) => includes(e.name, keyword))
        // 최신 생성 순 — mock 공연에는 생성일이 없어 id 큰 것을 최근으로 본다
        .sort((a, b) => b.eventId - a.eventId);
      if (sort === 'SCHEDULE') list.sort(byScheduleOf(mockNow()));
      return ok(paginate(list, paging.page, paging.size));
    }),
  ];
}

const MY_EVENT_SORTS = new Set(['LATEST', 'SCHEDULE']);

/**
 * GE-1 `sort=SCHEDULE`(백엔드 #930 · #935, 2.5.7) — ① 다가오는 공연(진행 중 포함) 시작 일시 오름차순 → ② 일시 미정 →
 * ③ 지난 공연 시작 일시 내림차순. 같은 순서 안에서는 앞선 최신 생성 순(안정 정렬)을 그대로 둔다.
 * 지난 공연 = 끝 일시(없으면 시작 일시)가 지금보다 앞. 일시 문자열(`yyyy.MM.dd HH:mm`)은 글자 순서가 시간 순서다.
 */
export function byScheduleOf(now: string) {
  const rank = (e: { startAt: string | null; endAt: string | null }) => {
    if (e.startAt === null) return 1;
    return (e.endAt ?? e.startAt) < now ? 2 : 0;
  };
  return (
    a: { startAt: string | null; endAt: string | null },
    b: { startAt: string | null; endAt: string | null },
  ) => {
    const ra = rank(a);
    const rb = rank(b);
    if (ra !== rb) return ra - rb;
    if (ra === 1) return 0;
    const cmp = a.startAt! < b.startAt! ? -1 : a.startAt! > b.startAt! ? 1 : 0;
    return ra === 0 ? cmp : -cmp;
  };
}

const isText = (v: unknown): v is string => typeof v === 'string';
const notBlank = (v: string) => v.trim().length > 0;

/** PH-2 Bean Validation(400 `BAD_REQUEST`)을 흉내 낸다 — api-contract §3 "호스트" 규칙만. 통과하면 정리한 본문 */
function readCreateBody(body: unknown) {
  if (!body || typeof body !== 'object') return null;
  const { name, introduce, contacts } = body as Record<string, unknown>;
  if (!isText(name) || !notBlank(name) || name.length > HOST_NAME_MAX) return null;
  if (introduce !== null && introduce !== undefined) {
    if (!isText(introduce) || introduce.length > HOST_INTRODUCE_MAX) return null;
  }
  if (!Array.isArray(contacts)) return null;
  if (contacts.length < HOST_CONTACTS_MIN || contacts.length > HOST_CONTACTS_MAX) return null;
  for (const c of contacts as Record<string, unknown>[]) {
    if (!c || !(CONTACT_TYPES as readonly unknown[]).includes(c.type)) return null;
    if (!isText(c.value) || !notBlank(c.value) || c.value.length > HOST_CONTACT_VALUE_MAX)
      return null;
    if (c.type === 'PHONE' && c.value.length > HOST_PHONE_VALUE_MAX) return null;
  }
  return { name: name.trim() };
}

const createHandler = http.post('*/api/v2/hosts', async ({ request, cookies }) => {
  const denied = requireAuth(request, cookies);
  if (denied) return denied;
  const body = readCreateBody(await request.json().catch(() => null));
  if (!body) return errors.badRequest(request);
  const hostId = nextHostId++;
  created = [{ hostId, name: body.name, profileImageUrl: null, myRole: 'MASTER' }, ...created];
  return ok({ hostId });
});

const withCreated = (base: MockMembership[]) => () => [...created, ...base];

/** 기본 목록에 들어가는 핸들러 — 멤버십은 GM-1과 같은 기본값 + 만든 호스트 */
export const hostingHandlers = [...listHandlers(withCreated(defaultMemberships)), createHandler];

/** 호스트 만들기 실패 코드(백엔드 `HostErrorCode`, 432cce4) */
const CREATE_ERROR_REASONS = {
  HOST_400_16: '연락처 형식을 다시 확인해 주세요.',
  /** Bean Validation — `reason`은 필드→메시지 JSON 문자열 */
  BAD_REQUEST: JSON.stringify({ name: '글자 수나 개수를 1~15 범위로 맞춰 주세요.' }),
} as const;
export type CreateHostErrorCode = keyof typeof CREATE_ERROR_REASONS;

/** 시나리오 세트. 기본 목록 앞에 끼운다(`server.use(...)` / e2e `mockApi.use(...)`) */
export const hostingSets = {
  /** 역할이 섞인 멤버십(고스락 마스터 · 소음공작소 일반 멤버) — 카드의 호스트별 `myRole` */
  mixedRoles: listHandlers(withCreated(mixedMemberships)),
  /** 호스트 24개(GH-1 페이지 3장, size 10) */
  manyHosts: listHandlers(withCreated(manyMemberships)),
  /** 소속 호스트가 없다(GH-1·GE-1 빈 목록). 만든 호스트는 나온다 */
  noMembership: listHandlers(withCreated([])),
  /** 호스트는 있지만 공연이 없다(GE-1 빈 목록) */
  noEvents: [http.get('*/api/v2/me/events', () => ok(paginate([], 0, 10)))],
  /** GH-1·GE-1 두 번째 페이지부터 5xx */
  nextPageError: [
    http.get('*/api/v2/me/hosts', ({ request }) =>
      Number(new URL(request.url).searchParams.get('page') ?? 0) > 0
        ? errors.serverError(request)
        : undefined,
    ),
    http.get('*/api/v2/me/events', ({ request }) =>
      Number(new URL(request.url).searchParams.get('page') ?? 0) > 0
        ? errors.serverError(request)
        : undefined,
    ),
  ],
  /** GH-1·GE-1 첫 페이지부터 5xx */
  listServerError: [
    http.get('*/api/v2/me/hosts', ({ request }) => errors.serverError(request)),
    http.get('*/api/v2/me/events', ({ request }) => errors.serverError(request)),
  ],
  /** PH-2가 이 코드로 실패한다(저장소는 그대로) */
  createFails: (code: CreateHostErrorCode) => [
    http.post('*/api/v2/hosts', ({ request }) =>
      fail(request, 400, code, CREATE_ERROR_REASONS[code]),
    ),
  ],
  /** PH-2 5xx */
  createServerError: [http.post('*/api/v2/hosts', ({ request }) => errors.serverError(request))],
};
