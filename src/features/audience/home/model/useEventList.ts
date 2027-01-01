'use client';

import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { getErrorCode } from '@/api/errors';
import { eventListQuery, eventTagsQuery } from '@/api/event/queries';
import type { EventSort } from '@/api/event/schema';
import { infiniteListControls } from '@/api/shared/page';
import { flattenPages } from '@/api/shared/page';
import { queryStatus } from '@/api/shared/query-status';
import { useDebouncedValue } from '@/ui/hooks/useDebouncedValue';
import { trackOncePerScreen } from '@/utils/analytics/gtag';

import {
  clampKeyword,
  type EventListFilter,
  eventListSearch,
  KEYWORD_DEBOUNCE_MS,
  parseEventListFilter,
  sameFilter,
  toggleTagId,
} from './event-list-filter';
import { toTagPanel } from './tag-panel';

/** 없는 태그 id(GP-2). GE-11을 다시 받아 태그 필터를 비운다(patterns §13·§24) */
export const INVALID_TAG_CODE = 'Event_400_23';

/**
 * 주소를 바꾼다. Next가 `history.replaceState`를 라우터와 맞춰 `useSearchParams`가 새 값을 준다 —
 * 서버를 다시 부르지 않는 얕은 교체이고 기록을 늘리지 않는다(칩 클릭마다 뒤로가기가 쌓이지 않게).
 * 첫 인자는 `null`이어야 한다 — Next 내부 상태(`__NA`)가 든 값을 넘기면 Next가 자기 이동으로 보고 `useSearchParams`를 갱신하지 않는다.
 */
/** 지금 주소의 필터. 렌더를 기다리지 않아 연속 클릭에도 앞 클릭이 반영된 값이다 */
const currentFilter = () => parseEventListFilter(new URLSearchParams(window.location.search));

function replaceFilter(filter: EventListFilter) {
  const { pathname, search, hash } = window.location;
  const next = eventListSearch(filter, search);
  if (next === search) return;
  window.history.replaceState(null, '', `${pathname}${next}${hash}`);
}

/**
 * 공연 리스트 화면 상태(UI 무관, plan P5a). 게이트 없는 `(app)` 화면이라 조회는 브라우저 `useQuery` 계열만 쓴다.
 * - 적용 필터는 주소(`useSearchParams`)에서 읽는다. 칩·토글은 즉시, 검색어는 입력 뒤 300ms에 주소로
 * - 정렬(공연임박순 · 최근등록순, #672)도 다른 필터처럼 주소에 둔다 — 정렬과 필터는 서로를 지우지 않는다
 * - 목록은 GP-2 무한 목록(필터가 바뀌면 새 키의 첫 페이지부터), 렌더 전에 id로 중복 제거
 * - 태그 패널은 GE-11 응답으로 만든다. GP-2가 `Event_400_23`이면 GE-11을 다시 받고 태그 필터를 비운다
 */
export function useEventList() {
  const searchParams = useSearchParams();
  const search = searchParams.toString();
  // 주소 문자열이 같으면 같은 객체 — 아래 effect·쿼리 키가 렌더마다 바뀌지 않게
  const filter = useMemo(() => parseEventListFilter(new URLSearchParams(search)), [search]);
  const queryClient = useQueryClient();

  // ─── 검색어 입력(주소 반영 전 초안) ───
  const [keywordInput, setKeywordInputState] = useState(filter.keyword);
  const [syncedKeyword, setSyncedKeyword] = useState(filter.keyword);
  if (filter.keyword !== syncedKeyword) {
    // 뒤로가기·초기화 등 바깥에서 주소가 바뀌면 입력칸도 따라간다
    // (입력이 만든 변화면 그대로 둔다 — 치는 중인 끝 공백을 지우지 않게)
    setSyncedKeyword(filter.keyword);
    if (keywordInput.trim() !== filter.keyword) setKeywordInputState(filter.keyword);
  }

  const applyKeyword = useCallback((value: string) => {
    const keyword = clampKeyword(value).trim();
    const current = currentFilter();
    if (keyword === current.keyword) return;
    replaceFilter({ ...current, keyword });
    // 치는 동안 여러 번 적용된다 — 화면마다 한 번만
    if (keyword) trackOncePerScreen('search', {});
  }, []);

  // 입력이 300ms 멈추면 주소에 적용(`es-toolkit` debounce — patterns §9, 코드 패턴 점검 A8).
  // 멈춘 값(`settledInput === keywordInput`)만 적용한다 — 바깥에서 주소가 바뀌어 입력칸이 따라간 직후의 옛 값으로 되돌리지 않게
  const settledInput = useDebouncedValue(keywordInput, KEYWORD_DEBOUNCE_MS);
  useEffect(() => {
    if (settledInput !== keywordInput || settledInput.trim() === filter.keyword) return;
    applyKeyword(settledInput);
  }, [settledInput, keywordInput, filter.keyword, applyKeyword]);

  const update = useCallback((patch: Partial<EventListFilter>) => {
    const current = currentFilter();
    const next = { ...current, ...patch };
    if (!sameFilter(next, current)) replaceFilter(next);
  }, []);

  // ─── 조회 ───
  const tagsQuery = useQuery(eventTagsQuery());
  const list = useInfiniteQuery(
    eventListQuery({
      keyword: filter.keyword,
      tagIds: filter.tagIds,
      includePast: filter.includePast,
      sort: filter.sort,
    }),
  );

  const invalidTag = getErrorCode(list.error) === INVALID_TAG_CODE;
  useEffect(() => {
    if (!invalidTag) return;
    void queryClient.invalidateQueries({ queryKey: eventTagsQuery().queryKey });
    replaceFilter({ ...currentFilter(), tagIds: [] });
  }, [invalidTag, queryClient]);

  const events = useMemo(() => flattenPages(list.data, (e) => e.eventId), [list.data]);
  const tagPanel = useMemo(
    () => toTagPanel(tagsQuery.data ?? [], filter.tagIds),
    [tagsQuery.data, filter.tagIds],
  );

  const status: 'pending' | 'error' | 'empty' | 'success' =
    list.isPending || invalidTag
      ? list.isError && !invalidTag
        ? 'error'
        : 'pending'
      : list.isError && !list.data
        ? 'error'
        : events.length === 0
          ? 'empty'
          : 'success';

  return {
    /** 적용된 필터(주소 값) */
    filter,
    /** 검색칸 값(50자에서 막힌다) */
    keywordInput,
    setKeywordInput: (value: string) => setKeywordInputState(clampKeyword(value)),
    /** 기다리지 않고 바로 적용(엔터·검색 버튼) */
    submitKeyword: () => applyKeyword(keywordInput),
    /**
     * 검색칸 ✕ — 입력칸과 주소의 검색어를 바로 비운다. `submitKeyword`를 쓰면 같은 클릭 안의 `onChange('')`가 아직
     * 렌더되지 않아 지우기 전 값을 적용한다(디바운스 300ms 뒤에야 비워짐 — 라우트 tap-review 2026-12-12)
     */
    clearKeyword: () => {
      setKeywordInputState('');
      applyKeyword('');
    },
    toggleTag: (tagId: number) => update({ tagIds: toggleTagId(currentFilter().tagIds, tagId) }),
    /** 칩 ✕ — 그 태그만 뺀다(#395 · #396) */
    removeTag: (tagId: number) =>
      update({ tagIds: currentFilter().tagIds.filter((id) => id !== tagId) }),
    resetTags: () => update({ tagIds: [] }),
    /** 검색어나 태그가 걸려 있는지 — 결과가 없을 때 "검색된 공연이 없습니다." + 추천을 보일지(GUI `1184:33829`, #158) */
    hasConditions: filter.keyword !== '' || filter.tagIds.length > 0,
    setIncludePast: (includePast: boolean) => update({ includePast }),
    setSort: (sort: EventSort) => update({ sort }),
    tags: {
      status: queryStatus(tagsQuery),
      groups: tagPanel.groups,
      selectedCount: tagPanel.selectedCount,
      /** 고른 태그(패널 순서) — 패널 위쪽 칩 · 목록 위 태그 줄(#395 · #396) */
      selected: tagPanel.selectedTags,
      retry: () => void tagsQuery.refetch(),
    },
    events: {
      status,
      items: events,
      /** 다음 페이지 실패(`nextPageError`) — 기존 행은 두고 하단 재시도(patterns §12) */
      ...infiniteListControls(list),
    },
  } as const;
}
