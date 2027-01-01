import { http } from 'msw';

import {
  EVENT_CANCEL_REASON_MAX,
  EVENT_CONTACT_VALUE_MAX,
  EVENT_CONTACTS_MAX,
  EVENT_NAME_MAX,
  EVENT_PLACE_TEXT_MAX,
  EVENT_POSTER_KEY_MAX,
  EVENT_SECTION_CONTENT_MAX,
  EVENT_SECTION_TITLE_MAX,
  EVENT_SECTIONS_MAX,
  EVENT_TAGS_MAX,
  type EventManage,
  type EventSection,
} from '../event/schema';
import {
  type Contact,
  CONTACT_TYPES,
  type HostRole,
  REFUND_POLICY_MAX,
} from '../shared/common-schema';
import { isKstDateTime } from '../shared/date';
import {
  checklistOf,
  createStoredEvent,
  eventCancelScenario,
  hasValidTicketOf,
  isCancelSettled,
  isChecklistFilled,
  mockNow,
  runTimeOf,
  saveStoredEvent,
  type StoredEvent,
  storedEvent,
  withRefundPolicy,
} from './event-store';
import { knownTagIds, tagGroups } from './fixtures/event';
import { hosts } from './fixtures/host';
import { guestOrdersOf, withdrawGuestOrdersForEventCancel } from './guest-store';
import { mockUserRoleIn } from './host-store';
import { createdHostOf } from './hosting.handlers';
import {
  errors,
  fail,
  MOCK_IMAGE_ORIGIN,
  ok,
  paginate,
  readId,
  readPageParams,
  requireAuth,
} from './respond';
import { acceptUploadedKey, fileError } from './upload-handlers';

/**
 * 공연 관리(P11) — PE-2 · GE-3 · PE-4 · PE-6 · GE-7 · PE-8 · DE-9. GE-5(멤버의 준비중 섹션)·GP-3·GP-5는 `event.handlers.ts`가
 * 같은 저장소(`event-store.ts`)를 읽는다. PE-10 발급은 `upload-handlers.ts`.
 * 기준: 백엔드 `V2EventController`·유스케이스·`V2EventDomainService`·`EventErrorCode`(dev 432cce4, cb8d24e까지 변경 없음).
 * 권한 앞단은 `@HostRolesAllowed`(호스트 P10b mock과 같은 코드): 비멤버 403 `HOST_400_2`, 매니저 미만 403 `HOST_400_1`.
 */

export const RANK: Record<HostRole, number> = { GUEST: 1, MANAGER: 2, MASTER: 3, UNKNOWN: 0 };

const eventNotFound = (request: Request) =>
  fail(request, 404, 'Event_404_1', '공연을 찾을 수 없어요.');
const hostNotFound = (request: Request) =>
  fail(request, 404, 'Host_404_1', '호스트를 찾을 수 없어요.');
const notMember = (request: Request) =>
  fail(request, 403, 'HOST_400_2', '이 호스트에 접근할 권한이 없어요.');
const notManager = (request: Request) =>
  fail(request, 403, 'HOST_400_1', '매니저 이상만 할 수 있어요.');
const notMaster = (request: Request) => fail(request, 403, 'HOST_400_4', '마스터만 할 수 있어요.');

/** 공연 에러 코드(`EventErrorCode`, 432cce4) */
export const EVENT_ERROR_REASONS = {
  Event_400_2: '종료 시각은 시작 시각보다 늦어야 해요.',
  Event_400_7: '아직 채우지 않은 항목이 있어 등록할 수 없어요.',
  Event_400_8: '이미 등록된 공연이에요.',
  Event_400_13: '발급된 티켓이 있는 공연은 삭제할 수 없어요.',
  Event_400_15: '공연 시작 시각이 지나 등록할 수 없어요. 일정을 바꿔 주세요.',
  Event_400_17: '종료되거나 취소된 공연은 수정할 수 없어요.',
  Event_400_18: '등록된 공연은 티켓 여부를 바꿀 수 없어요.',
  Event_400_19: '준비 중인 공연만 삭제할 수 있어요.',
  Event_400_20: '문의처 형식을 다시 확인해 주세요.',
  Event_400_21: '상세 정보 형식을 다시 확인해 주세요.',
  Event_400_22: '이미지를 다시 올려 주세요.',
  Event_400_23: '태그를 다시 골라 주세요.',
  Event_400_24: '등록된 공연의 시작 시각은 지금 이후로만 바꿀 수 있어요.',
  Event_400_25: '티켓이 있는 공연은 티켓 없음으로 바꿀 수 없어요.',
  // E-11 공연 취소(Api 2.5.8, 백엔드 #932)
  Event_400_28: '준비 중인 공연은 취소 대신 삭제해 주세요.',
  Event_400_29: '이미 시작했거나 끝났거나 정산된 공연은 취소 처리할 수 없어요.',
  Event_400_30: '취소된 공연이에요.',
  Event_400_31: '취소 사유는 1~100자로 입력해 주세요.',
  // PE-6 `contentFormat: MARKDOWN`(백엔드 #1125)
  Event_400_32: '이전 형식의 본문은 그대로 두거나 새 편집기로 다시 써 주세요.',
} as const;
export type EventErrorCode = keyof typeof EVENT_ERROR_REASONS;
const eventError = (request: Request, code: EventErrorCode) =>
  fail(request, 400, code, EVENT_ERROR_REASONS[code]);

/** mock 사용자의 이 호스트 역할 — 호스트 저장소(P10b, `actAsRole`) → PH-2로 만든 호스트(마스터) 순 */
export function mockRoleIn(hostId: number): HostRole | null {
  return mockUserRoleIn(hostId) ?? createdHostOf(hostId)?.myRole ?? null;
}

/** 호스트 요약(공연의 `host`) — fixture 호스트 또는 PH-2로 만든 호스트 */
function hostSummaryOf(hostId: number): StoredEvent['host'] | null {
  const fixture = hosts.find((h) => h.hostId === hostId);
  if (fixture)
    return { hostId, name: fixture.name, profileImageUrl: fixture.profileImageUrl ?? null };
  const created = createdHostOf(hostId);
  return created ? { hostId, name: created.name, profileImageUrl: created.profileImageUrl } : null;
}

const NO_CANCEL_RESULT = { refused: 0, canceled: 0, refundRequested: 0 };

/** GE-3 · PE-4 응답 */
export function toManage(e: StoredEvent, myRole: HostRole | null): EventManage {
  return {
    eventId: e.eventId,
    hostId: e.host.hostId,
    hostName: e.host.name,
    myRole,
    posterImageKey: e.posterImageKey,
    posterImageUrl: e.posterImageUrl,
    name: e.name,
    startAt: e.startAt,
    endAt: e.endAt,
    runTime: e.runTime,
    place: e.place && (e.place.name !== null || e.place.address !== null) ? e.place : null,
    contacts: e.contacts,
    hasTicket: e.hasTicket,
    tags: e.tags,
    status: e.status,
    displayStatus: e.displayStatus,
    dDay: e.dDay,
    openedAt: e.openedAt,
    checklist: checklistOf(e),
    canceledAt: e.canceledAt ?? null,
    cancelReason: e.cancelReason ?? null,
    ...cancelRemainingOf(e),
    cancelResult: e.canceledAt ? (e.cancelResult ?? NO_CANCEL_RESULT) : null,
    refundPolicy: e.refundPolicy?.hostPolicy ?? null,
  };
}

/**
 * GE-3 · PE-4 `cancelRemainingCount` · `cancelRetryable`(Api 2.5.9 — 백엔드 #940 B44). 취소 안 된 공연이면 둘 다 null.
 * 남은 수는 E-11 `remaining`과 같은 조건(mock은 승인 대기 · 승인 주문), 다시 처리는 지난 공연(CLOSED)이거나 정산 기록이 있으면 false
 */
function cancelRemainingOf(e: StoredEvent) {
  if (!e.canceledAt) return { cancelRemainingCount: null, cancelRetryable: null };
  return {
    cancelRemainingCount: cancelTargetsOf(e.eventId),
    cancelRetryable: isCancelRetryable(e),
  };
}

const cancelTargetsOf = (eventId: number) =>
  guestOrdersOf(eventId).filter((o) => o.status === 'PENDING_APPROVE' || o.status === 'APPROVED')
    .length;

const isCancelRetryable = (e: StoredEvent) =>
  e.status !== 'CLOSED' && e.status !== 'CALCULATING' && !isCancelSettled(e.eventId);

// ─── E-11 공연 취소(Api 2.5.8, 백엔드 #932) ──────────────────

/**
 * E-11 — 검사 순서(`V2EventCancelDomainService.markCanceled`): 권한(MASTER) → 이미 취소면 표시 · 사유 검사를 건너뜀(멱등) →
 * 준비중 `Event_400_28` → 시작 · 정산중 · 지난 공연 `Event_400_29` → 사유(trim 1~100) `Event_400_31` → 표시. 그다음 주문 처리
 */
async function cancelEvent(request: Request, cookies: Record<string, string>, raw: unknown) {
  const g = guard(request, cookies, raw, 'GUEST');
  if ('response' in g) return g.response;
  if (g.myRole !== 'MASTER') return notMaster(request);
  const body = (await request.json().catch(() => null)) as { reason?: unknown } | null;
  let event = g.event;
  if (!event.canceledAt) {
    if (event.status === 'PREPARING') return eventError(request, 'Event_400_28');
    if (event.status !== 'OPEN' || !event.startAt || event.startAt <= mockNow()) {
      return eventError(request, 'Event_400_29');
    }
    const reason = typeof body?.reason === 'string' ? body.reason.trim() : '';
    if (reason.length < 1 || reason.length > EVENT_CANCEL_REASON_MAX) {
      return eventError(request, 'Event_400_31');
    }
    event = { ...event, canceledAt: mockNow(), cancelReason: reason };
    saveStoredEvent(event);
  } else if (!isCancelRetryable(event)) {
    // 이미 취소된 공연이라도 지난 공연이거나 정산 기록이 생기면 다시 처리하지 못한다(2.5.9 `cancelRetryable` false)
    return eventError(request, 'Event_400_29');
  }
  const result = withdrawGuestOrdersForEventCancel(event.eventId, event.cancelReason ?? '', {
    ...eventCancelScenario(),
  });
  const before = event.cancelResult ?? NO_CANCEL_RESULT;
  saveStoredEvent({
    ...event,
    cancelResult: {
      refused: before.refused + result.refused,
      canceled: before.canceled + result.canceled,
      refundRequested: before.refundRequested + result.refundRequested,
    },
  });
  return ok({
    eventId: event.eventId,
    canceledAt: event.canceledAt ?? null,
    cancelReason: event.cancelReason ?? null,
    refused: result.refused,
    canceled: result.canceled,
    failed: result.failed.length,
    failedOrderUuids: result.failed,
    remaining: result.remaining,
  });
}

/**
 * 공연 하나를 다루는 공통 앞단 — 로그인, 경로 id, 공연 존재(지운 공연은 없음), 요청자 역할. 통과하면 `{ event, myRole }`
 */
export function guard(
  request: Request,
  cookies: Record<string, string>,
  raw: unknown,
  need: 'GUEST' | 'MANAGER',
): { response: Response } | { event: StoredEvent; myRole: HostRole } {
  const denied = requireAuth(request, cookies);
  if (denied) return { response: denied };
  const id = readId(raw);
  if (id === null) return { response: errors.typeMismatch(request) };
  const event = storedEvent(id);
  if (!event) return { response: eventNotFound(request) };
  const myRole = mockRoleIn(event.host.hostId);
  if (myRole === null || RANK[myRole] === 0) return { response: notMember(request) };
  if (RANK[myRole] < RANK[need]) return { response: notManager(request) };
  return { event, myRole };
}

const isText = (v: unknown): v is string => typeof v === 'string';
const notBlank = (v: string) => v.trim().length > 0;
const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** 준비중 / 등록된(OPEN) 공연만 수정할 수 있다(`validateEditable`) — 티켓·옵션(P12)도 같은 규칙 */
export const isEditable = (e: StoredEvent) => e.status === 'PREPARING' || e.status === 'OPEN';

// ─── PE-4 본문 읽기(Bean Validation → 400 BAD_REQUEST) ───

type BasicBody = {
  posterImageKey?: string;
  name?: string;
  startAt?: string;
  endAt?: string;
  place?: {
    name: string;
    address: string;
    latitude: number;
    longitude: number;
    detailAddress: string | null;
  };
  contacts?: (Contact | null)[];
  hasTicket?: boolean;
  tagIds?: (number | null)[];
  refundPolicy?: string;
};

function readBasicBody(body: unknown): BasicBody | null {
  if (!isObject(body)) return null;
  const out: BasicBody = {};
  const { posterImageKey, name, startAt, endAt, place, contacts, hasTicket, tagIds } = body;
  const { refundPolicy } = body;
  if (refundPolicy != null) {
    if (!isText(refundPolicy) || refundPolicy.length > REFUND_POLICY_MAX) return null;
    out.refundPolicy = refundPolicy;
  }
  if (posterImageKey != null) {
    if (!isText(posterImageKey) || posterImageKey.length > EVENT_POSTER_KEY_MAX) return null;
    out.posterImageKey = posterImageKey;
  }
  if (name != null) {
    if (!isText(name) || !notBlank(name) || name.length > EVENT_NAME_MAX) return null;
    out.name = name.trim();
  }
  for (const [k, v] of [
    ['startAt', startAt],
    ['endAt', endAt],
  ] as const) {
    if (v == null) continue;
    if (!isText(v) || !isKstDateTime(v)) return null;
    out[k] = v;
  }
  if (place != null) {
    if (!isObject(place)) return null;
    const { name: pn, address, latitude, longitude, detailAddress } = place;
    if (!isText(pn) || !notBlank(pn) || pn.length > EVENT_PLACE_TEXT_MAX) return null;
    if (!isText(address) || !notBlank(address) || address.length > EVENT_PLACE_TEXT_MAX)
      return null;
    if (typeof latitude !== 'number' || typeof longitude !== 'number') return null;
    if (detailAddress != null && (!isText(detailAddress) || detailAddress.length > 255))
      return null;
    // 상세주소: 제어 문자 제거 → 앞뒤 공백 제거 → 비면 null(`sanitizeDetailAddress`)
    const detail = isText(detailAddress)
      ? detailAddress.replace(/[\u0000-\u001f\u007f-\u009f]/g, '').trim() || null
      : null;
    out.place = {
      name: pn.trim(),
      address: address.trim(),
      latitude,
      longitude,
      detailAddress: detail,
    };
  }
  if (contacts != null) {
    if (!Array.isArray(contacts) || contacts.length > EVENT_CONTACTS_MAX) return null;
    const list: (Contact | null)[] = [];
    for (const c of contacts as unknown[]) {
      if (c === null) {
        list.push(null);
        continue;
      }
      if (!isObject(c) || !(CONTACT_TYPES as readonly unknown[]).includes(c.type)) return null;
      if (!isText(c.value) || !notBlank(c.value) || c.value.length > EVENT_CONTACT_VALUE_MAX)
        return null;
      list.push({ type: c.type as Contact['type'], value: c.value.trim() });
    }
    out.contacts = list;
  }
  if (hasTicket != null) {
    if (typeof hasTicket !== 'boolean') return null;
    out.hasTicket = hasTicket;
  }
  if (tagIds != null) {
    if (!Array.isArray(tagIds) || tagIds.length > 100) return null;
    if (!(tagIds as unknown[]).every((t) => t === null || Number.isInteger(t))) return null;
    out.tagIds = tagIds as (number | null)[];
  }
  return out;
}

const tagById = new Map(
  tagGroups.flatMap((g) => g.tags.map((t) => [t.tagId, { ...t, category: g.category }] as const)),
);

/** PE-4를 저장소에 반영한다 — 백엔드 순서(포스터 key → 수정 가능 → 티켓 여부 → 일정 → 포스터·장소 → 문의처 → 태그) */
function applyBasic(
  request: Request,
  event: StoredEvent,
  body: BasicBody,
): { response: Response } | { event: StoredEvent } {
  const next: StoredEvent = structuredClone(event);
  if (body.posterImageKey && !body.posterImageKey.startsWith(`event/${event.eventId}/`)) {
    return { response: eventError(request, 'Event_400_22') };
  }
  // 새 포스터 key는 S3에서 확인하고 새 key로 옮긴다(#1014 — 공연 잠금 앞). 원본은 저장이 성공한 뒤에 지운다
  let poster: { key: string; commit: () => void } | null = null;
  if (body.posterImageKey && body.posterImageKey !== event.posterImageKey) {
    const accepted = acceptUploadedKey(body.posterImageKey);
    if ('error' in accepted) return { response: fileError(request, accepted.error) };
    poster = accepted;
  }
  if (!isEditable(event)) return { response: eventError(request, 'Event_400_17') };
  if (body.hasTicket !== undefined && body.hasTicket !== event.hasTicket) {
    if (event.status !== 'PREPARING') return { response: eventError(request, 'Event_400_18') };
    if (!body.hasTicket && hasValidTicketOf(event)) {
      return { response: eventError(request, 'Event_400_25') };
    }
    next.hasTicket = body.hasTicket;
  }
  if (body.name !== undefined || body.startAt !== undefined || body.endAt !== undefined) {
    const startAt = body.startAt ?? event.startAt;
    const endAt = body.endAt ?? event.endAt;
    if (
      event.status === 'OPEN' &&
      body.startAt !== undefined &&
      body.startAt !== event.startAt &&
      !(body.startAt > mockNow())
    ) {
      return { response: eventError(request, 'Event_400_24') };
    }
    if (startAt && endAt && !(endAt > startAt)) {
      return { response: eventError(request, 'Event_400_2') };
    }
    next.name = body.name ?? event.name;
    next.startAt = startAt;
    next.endAt = endAt;
    next.runTime = runTimeOf(startAt, endAt);
  }
  if (body.posterImageKey !== undefined) {
    const key = poster?.key ?? body.posterImageKey;
    next.posterImageKey = key || null;
    next.posterImageUrl = key ? `${MOCK_IMAGE_ORIGIN}/${key}` : null;
  }
  if (body.place) next.place = body.place;
  if (body.contacts) {
    if (body.contacts.some((c) => c === null)) {
      return { response: eventError(request, 'Event_400_20') };
    }
    next.contacts = body.contacts as Contact[];
  }
  if (body.tagIds) {
    if (body.tagIds.some((t) => t === null)) {
      return { response: eventError(request, 'Event_400_23') };
    }
    const distinct = [...new Set(body.tagIds as number[])];
    if (distinct.some((id) => !knownTagIds.has(id)) || distinct.length > EVENT_TAGS_MAX) {
      return { response: eventError(request, 'Event_400_23') };
    }
    // 분류 순 → 분류 안 순서(GE-3 `tags`)
    const order = [...tagById.keys()];
    next.tags = distinct
      .sort((a, b) => {
        const ta = tagById.get(a)!;
        const tb = tagById.get(b)!;
        const ca = tagGroups.findIndex((g) => g.category === ta.category);
        const cb = tagGroups.findIndex((g) => g.category === tb.category);
        return ca - cb || order.indexOf(a) - order.indexOf(b);
      })
      .map((id) => tagById.get(id)!);
  }
  poster?.commit();
  return {
    event: body.refundPolicy === undefined ? next : withRefundPolicy(next, body.refundPolicy),
  };
}

/** PE-6 본문 → 저장할 섹션. 형식이 틀리면 null(`Event_400_21` — 본문 자체가 객체가 아니면 400 `BAD_REQUEST`) */
let sectionSeq = 8000;
function readSections(body: unknown): EventSection[] | 'badRequest' | null {
  if (!isObject(body)) return 'badRequest';
  const { sections } = body;
  if (!Array.isArray(sections) || sections.length === 0 || sections.length > EVENT_SECTIONS_MAX) {
    return null;
  }
  const list: (Pick<EventSection, 'title' | 'content' | 'contentFormat' | 'sortOrder'> & {
    index: number;
  })[] = [];
  for (const [index, s] of (sections as unknown[]).entries()) {
    if (!isObject(s)) return null;
    const title = isText(s.title) ? s.title.trim() : '';
    const content = isText(s.content) ? s.content : null;
    if (!title || title.length > EVENT_SECTION_TITLE_MAX) return null;
    // 모르는 형식은 역직렬화 실패(본문 검증 400)
    const contentFormat = s.contentFormat ?? 'HTML';
    if (contentFormat !== 'HTML' && contentFormat !== 'MARKDOWN') return 'badRequest';
    if (contentFormat === 'HTML' && (content?.length ?? 0) > EVENT_SECTION_CONTENT_MAX) return null;
    const sortOrder = Number.isInteger(s.sortOrder) ? (s.sortOrder as number) : Number.MAX_VALUE;
    list.push({ title, content, contentFormat, sortOrder, index });
  }
  return list
    .sort((a, b) => a.sortOrder - b.sortOrder || a.index - b.index)
    .map((s, i) => ({
      sectionId: ++sectionSeq,
      title: s.title,
      content: s.content,
      contentFormat: s.contentFormat,
      sortOrder: i,
    }));
}

/** MARKDOWN으로 온 본문이 모두 지금 이 공연에 있는 MARKDOWN 본문인지(하나에 하나씩 — 복제는 막는다). `validateKeptMarkdown`, 백엔드 #1125 */
function keepsMarkdown(saved: readonly EventSection[], next: readonly EventSection[]): boolean {
  const markdownOf = (sections: readonly EventSection[]) =>
    sections.filter((s) => s.contentFormat === 'MARKDOWN').map((s) => s.content ?? '');
  const left = markdownOf(saved);
  return markdownOf(next).every((content) => {
    const i = left.indexOf(content);
    if (i >= 0) left.splice(i, 1);
    return i >= 0;
  });
}

/** 기본 목록에 들어가는 핸들러(`handlers.ts`) */
export const hostingEventHandlers = [
  // PE-2
  http.post('*/api/v2/events', async ({ request, cookies }) => {
    const denied = requireAuth(request, cookies);
    if (denied) return denied;
    const body = (await request.json().catch(() => null)) as unknown;
    if (!isObject(body)) return errors.badRequest(request);
    const { hostId, name, startAt, endAt, hasTicket, refundPolicy } = body;
    if (typeof hostId !== 'number' || !Number.isInteger(hostId) || hostId <= 0) {
      return errors.badRequest(request, { hostId: '0보다 큰 수를 입력해 주세요.' });
    }
    if (!isText(name) || !notBlank(name) || name.length > EVENT_NAME_MAX) {
      return errors.badRequest(request, { name: '글자 수나 개수를 1~25 범위로 맞춰 주세요.' });
    }
    if (!isText(startAt) || !isKstDateTime(startAt) || !isText(endAt) || !isKstDateTime(endAt)) {
      return errors.badRequest(request, { startAt: '날짜 형식이 올바르지 않습니다' });
    }
    if (!(startAt > mockNow())) {
      return errors.badRequest(request, { startAt: '지금 이후의 시각을 입력해 주세요.' });
    }
    if (typeof hasTicket !== 'boolean') {
      return errors.badRequest(request, { hasTicket: '필수 항목을 입력해 주세요.' });
    }
    if (
      refundPolicy != null &&
      (!isText(refundPolicy) || refundPolicy.length > REFUND_POLICY_MAX)
    ) {
      return errors.badRequest(request, {
        refundPolicy: '글자 수나 개수를 0~1000 범위로 맞춰 주세요.',
      });
    }
    const host = hostSummaryOf(hostId);
    if (!host) return hostNotFound(request);
    const role = mockRoleIn(hostId);
    if (role === null) return notMember(request);
    if (RANK[role] < RANK.MANAGER) return notManager(request);
    if (!(endAt > startAt)) return eventError(request, 'Event_400_2');
    const event = createStoredEvent({ host, name: name.trim(), startAt, endAt, hasTicket });
    const created = { ...event, runTime: runTimeOf(startAt, endAt) };
    saveStoredEvent(isText(refundPolicy) ? withRefundPolicy(created, refundPolicy) : created);
    return ok({ eventId: event.eventId });
  }),

  // GE-3
  http.get('*/api/v2/events/:eventId/manage', ({ request, params, cookies }) => {
    const g = guard(request, cookies, params.eventId, 'GUEST');
    if ('response' in g) return g.response;
    return ok(toManage(g.event, g.myRole));
  }),

  // E-12
  http.get('*/api/v2/events/:eventId/refund-policy/history', ({ request, params, cookies }) => {
    const g = guard(request, cookies, params.eventId, 'MANAGER');
    if ('response' in g) return g.response;
    const paging = readPageParams(new URL(request.url), 10);
    if (!paging) return errors.badRequest(request);
    return ok(paginate(g.event.refundPolicyHistory ?? [], paging.page, paging.size, true));
  }),

  // GE-7
  http.get('*/api/v2/events/:eventId/checklist', ({ request, params, cookies }) => {
    const g = guard(request, cookies, params.eventId, 'GUEST');
    if ('response' in g) return g.response;
    return ok(checklistOf(g.event));
  }),

  // PE-4
  http.patch('*/api/v2/events/:eventId/basic', async ({ request, params, cookies }) => {
    const g = guard(request, cookies, params.eventId, 'MANAGER');
    if ('response' in g) return g.response;
    const body = readBasicBody(await request.json().catch(() => null));
    if (!body) return errors.badRequest(request);
    const applied = applyBasic(request, g.event, body);
    if ('response' in applied) return applied.response;
    saveStoredEvent(applied.event);
    return ok(toManage(applied.event, g.myRole));
  }),

  // PE-6
  http.put('*/api/v2/events/:eventId/sections', async ({ request, params, cookies }) => {
    const g = guard(request, cookies, params.eventId, 'MANAGER');
    if ('response' in g) return g.response;
    const sections = readSections(await request.json().catch(() => null));
    if (sections === 'badRequest') return errors.badRequest(request);
    if (!isEditable(g.event)) return eventError(request, 'Event_400_17');
    if (!sections) return eventError(request, 'Event_400_21');
    if (!keepsMarkdown(g.event.sections ?? [], sections))
      return eventError(request, 'Event_400_32');
    saveStoredEvent({ ...g.event, sections });
    return ok(sections);
  }),

  // PE-8
  http.post('*/api/v2/events/:eventId/open', ({ request, params, cookies }) => {
    const g = guard(request, cookies, params.eventId, 'MANAGER');
    if ('response' in g) return g.response;
    const e = g.event;
    if (e.status === 'PREPARING' && !isChecklistFilled(e)) {
      return eventError(request, 'Event_400_7');
    }
    if (!e.startAt || e.startAt < mockNow()) return eventError(request, 'Event_400_15');
    if (e.status === 'OPEN') return eventError(request, 'Event_400_8');
    const opened: StoredEvent = {
      ...e,
      status: 'OPEN',
      displayStatus: 'UPCOMING',
      openedAt: e.openedAt ?? mockNow(),
    };
    saveStoredEvent(opened);
    return ok({ eventId: e.eventId, status: 'OPEN', displayStatus: 'UPCOMING' });
  }),

  // E-11
  http.post('*/api/v2/events/:eventId/cancel', ({ request, params, cookies }) =>
    cancelEvent(request, cookies, params.eventId),
  ),

  // DE-9
  http.delete('*/api/v2/events/:eventId', ({ request, params, cookies }) => {
    const g = guard(request, cookies, params.eventId, 'MANAGER');
    if ('response' in g) return g.response;
    if (g.event.status !== 'PREPARING') return eventError(request, 'Event_400_19');
    saveStoredEvent({ ...g.event, status: 'DELETED' });
    return ok({ eventId: g.event.eventId, status: 'DELETED', displayStatus: 'PREPARING' });
  }),
];

const eventPath = (eventId: number, sub = '') => `*/api/v2/events/${eventId}${sub}`;

/** 시나리오 세트. 기본 목록 앞에 끼운다(`server.use(...)` / e2e `mockApi.use(...)`) */
export const hostingEventSets = {
  /** PE-2가 이 코드로 실패한다 */
  createFails: (code: EventErrorCode | 'BAD_REQUEST') => [
    http.post('*/api/v2/events', ({ request }) =>
      code === 'BAD_REQUEST'
        ? errors.badRequest(request, { startAt: '지금 이후의 시각을 입력해 주세요.' })
        : eventError(request, code),
    ),
  ],
  /** PE-4가 이 코드로 실패한다(저장소는 그대로) */
  basicFails: (eventId: number, code: EventErrorCode) => [
    http.patch(eventPath(eventId, '/basic'), ({ request }) => eventError(request, code)),
  ],
  /** PE-6이 이 코드로 실패한다 */
  sectionsFails: (eventId: number, code: EventErrorCode) => [
    http.put(eventPath(eventId, '/sections'), ({ request }) => eventError(request, code)),
  ],
  /** PE-8이 이 코드로 실패한다 */
  openFails: (eventId: number, code: EventErrorCode) => [
    http.post(eventPath(eventId, '/open'), ({ request }) => eventError(request, code)),
  ],
  /** DE-9가 이 코드로 실패한다 */
  deleteFails: (eventId: number, code: EventErrorCode) => [
    http.delete(eventPath(eventId), ({ request }) => eventError(request, code)),
  ],
  /** E-11이 이 코드로 실패한다(저장소는 그대로) */
  cancelFails: (eventId: number, code: EventErrorCode) => [
    http.post(eventPath(eventId, '/cancel'), ({ request }) => eventError(request, code)),
  ],
  /** E-11이 없다(운영 2.5.3 — 404) */
  cancelUnsupported: (eventId: number) => [
    http.post(eventPath(eventId, '/cancel'), ({ request }) =>
      fail(request, 404, 'NOT_FOUND', 'Not Found'),
    ),
  ],
  /** GE-3이 운영 2.5.3 모양(`cancelRemainingCount` · `cancelRetryable` 없음 — Api 2.5.9 전) */
  manageWithoutCancelRemaining: (eventId: number) => [
    http.get(eventPath(eventId, '/manage'), ({ request, cookies }) => {
      const g = guard(request, cookies, String(eventId), 'GUEST');
      if ('response' in g) return g.response;
      const legacy: Partial<EventManage> = toManage(g.event, g.myRole);
      delete legacy.cancelRemainingCount;
      delete legacy.cancelRetryable;
      return ok(legacy);
    }),
  ],
  /** GE-3이 2.5.43 모양(`refundPolicy` 없음 — 취소·환불 기준 전) */
  manageWithoutRefundPolicy: (eventId: number) => [
    http.get(eventPath(eventId, '/manage'), ({ request, cookies }) => {
      const g = guard(request, cookies, String(eventId), 'GUEST');
      if ('response' in g) return g.response;
      const legacy: EventManage = toManage(g.event, g.myRole);
      delete legacy.refundPolicy;
      return ok(legacy);
    }),
  ],
  /** GE-3 5xx */
  manageServerError: (eventId: number) => [
    http.get(eventPath(eventId, '/manage'), ({ request }) => errors.serverError(request)),
  ],
};
