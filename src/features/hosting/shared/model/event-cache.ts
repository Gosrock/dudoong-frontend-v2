import type { InfiniteData, QueryClient, QueryKey } from '@tanstack/react-query';

import {
  eventChecklistQuery,
  eventManageKey,
  eventManageQuery,
  eventPublicKeys,
  eventSectionsManageQuery,
  MY_EVENTS_KEY,
} from '@/api/event/queries';
import type { EventManage, EventSection, EventStatusResult, MyEvent } from '@/api/event/schema';
import { MY_HOSTS_KEY } from '@/api/host/queries';
import { filterPages, type Page } from '@/api/shared/page';

/**
 * 공연 관리 변경 뒤 캐시 반영(plan P11, patterns §11 "변경 응답으로 캐시를 바로 채운다"·§23 "공연 등록 뒤").
 * 무효화는 모두 정확한 키(`exact`) 또는 목록 접두 키 — GE-3 키 아래의 체크리스트·편집용 섹션을 덩달아 다시 읽지 않게.
 * `apply…`는 옵션 `onSuccess`에서 부르고 **다시 읽기를 기다리지 않는다**(아무것도 돌려주지 않는다 — patterns §6).
 */

/** 정확한 키 하나만 무효화(아래 키를 덩달아 다시 읽지 않게) — 호스팅 cache 파일이 같이 쓴다(코드 패턴 점검 A33) */
export const invalidateExact = (qc: QueryClient, queryKey: readonly unknown[]) =>
  qc.invalidateQueries({ queryKey, exact: true });

/**
 * 변경 응답을 캐시에 넣는다. 앞선 다시 읽기가 아직 도는 중이면(기다리지 않으므로 그럴 수 있다) 변경 전 값이 늦게 와서 덮으므로 새로 읽는다
 */
export function putFresh<T>(
  qc: QueryClient,
  queryKey: QueryKey,
  value: T | ((prev: T | undefined) => T | undefined),
) {
  qc.setQueryData<T>(queryKey, value);
  if (qc.isFetching({ queryKey, exact: true }) > 0) void invalidateExact(qc, queryKey);
}

/**
 * GE-3(공연 상태 · 내 역할 · 메뉴)을 정확한 키로 다시 읽는다 — `Event_400_17`(끝난 공연) · `Event_400_27`(스캔 사이 상태 변경) ·
 * `HOST_400_1`(역할 바뀜)처럼 서버가 "공연 상태가 화면과 다르다"고 답한 뒤. 다시 읽으면 `readOnlyReasonOf`가 읽기 전용으로 바꾼다
 */
export const invalidateEventStatus = (qc: QueryClient, eventId: string) =>
  invalidateExact(qc, eventManageQuery(eventId).queryKey);

/** 관객 공연 상세의 공개 키(GP-3 공개·viewer, GE-5) — 저장 뒤 공연 상세를 열면 바로 반영 */
const invalidatePublic = (qc: QueryClient, eventId: string) =>
  Promise.all(eventPublicKeys(eventId).map((key) => invalidateExact(qc, key)));

/** PE-2 뒤 — 공연준비 홈 공연 탭(GE-1)과 호스트 카드의 공연 수(GH-1 `eventCount`) */
export function applyCreated(qc: QueryClient) {
  void qc.invalidateQueries({ queryKey: MY_EVENTS_KEY });
  void qc.invalidateQueries({ queryKey: MY_HOSTS_KEY });
}

/**
 * PE-4 뒤 — 응답(GE-3 모양)을 GE-3 키에 넣고, 체크리스트 ①이 바뀌었을 수 있어 GE-7, 카드(GE-1 — 이름·포스터·일정·장소),
 * 관객 공연 상세 공개 키를 무효화한다
 */
export function applySavedBasic(qc: QueryClient, eventId: string, saved: EventManage) {
  putFresh(qc, eventManageQuery(eventId).queryKey, saved);
  void invalidateExact(qc, eventChecklistQuery(eventId).queryKey);
  void qc.invalidateQueries({ queryKey: MY_EVENTS_KEY });
  void invalidatePublic(qc, eventId);
}

/** PE-6 뒤 — 응답(저장된 섹션)을 편집용 GE-5 키에 넣고, 체크리스트 ②(GE-7·GE-3 `checklist`)와 관객 공연 상세 공개 키를 무효화한다 */
export function applySavedSections(qc: QueryClient, eventId: string, saved: EventSection[]) {
  putFresh(qc, eventSectionsManageQuery(eventId).queryKey, saved);
  void invalidateExact(qc, eventChecklistQuery(eventId).queryKey);
  void invalidateEventStatus(qc, eventId);
  void invalidatePublic(qc, eventId);
}

/**
 * PE-8 뒤 — 응답의 상태를 GE-3에 넣어 바로 등록 후 모드로 바꾸고, GE-3(메뉴·대시보드 모드)·GE-1(공연준비 홈)만 무효화한다.
 * 등록 뒤에는 체크리스트를 그리지 않으므로 GE-7은 무효화하지 않는다(plan P11, patterns §23)
 */
export function applyRegistered(qc: QueryClient, eventId: string, result: EventStatusResult) {
  qc.setQueryData(eventManageQuery(eventId).queryKey, (prev) =>
    prev ? { ...prev, status: result.status, displayStatus: result.displayStatus } : prev,
  );
  void invalidateEventStatus(qc, eventId);
  void qc.invalidateQueries({ queryKey: MY_EVENTS_KEY });
}

/** DE-9 뒤 — 공연준비 홈 목록(GE-1 — 받은 목록에서 바로 뺀다)과 호스트 카드 공연 수(GH-1). 지운 공연의 GE-3 이하 캐시는 버린다 */
export function applyDeleted(qc: QueryClient, eventId: number) {
  qc.removeQueries({ queryKey: eventManageKey(eventId) });
  qc.setQueriesData<InfiniteData<Page<MyEvent>, number>>(
    { queryKey: [...MY_EVENTS_KEY, 'infinite'] },
    (data) => filterPages(data, (e) => e.eventId !== eventId),
  );
  applyCreated(qc);
}
