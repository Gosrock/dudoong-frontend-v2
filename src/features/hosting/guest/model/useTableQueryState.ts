'use client';

import { useCallback, useEffect, useState } from 'react';

import { OPERATION_KEYWORD_MAX } from '@/api/order/schema';

/**
 * 운영 표의 필터 + 페이지 번호(예매자 관리 주문 · 발급된 티켓 · 환불 탭, 코드 패턴 점검 A16).
 * 필터를 바꾸면 첫 페이지부터. 주소에 남기지 않는다(탭 안의 값 — useOrderList 주석).
 */
export function useTableFilter<F>(initialFilter: F) {
  const [filter, setFilterState] = useState<F>(initialFilter);
  const [page, setPage] = useState(0);
  const setFilter = useCallback((next: F) => {
    setFilterState(next);
    setPage(0);
  }, []);
  return { filter, setFilter, page, setPage };
}

/**
 * 운영 표의 필터 · 검색 · 페이지 번호(주문 · 발급된 티켓 탭 — A16). 검색은 기준 + 입력 초안(`OPERATION_KEYWORD_MAX`자에서 자름)을
 * `submitSearch()`로 적용하고 첫 페이지부터 — 적용된 값(`applied`)만 조회 키에 들어간다. `clearSearch()`는 입력·적용 모두 비운다.
 * 조회(`keepPreviousData`)와 엑셀은 호출 쪽 훅이 맡는다.
 */
export function useTableQueryState<F, S>(initialFilter: F, initialSearchType: S) {
  const { filter, setFilter, page, setPage } = useTableFilter(initialFilter);
  const [searchType, setSearchType] = useState<S>(initialSearchType);
  const [keywordInput, setKeywordInputState] = useState('');
  const [applied, setApplied] = useState<{ searchType: S; keyword: string }>({
    searchType: initialSearchType,
    keyword: '',
  });

  const setKeywordInput = useCallback(
    (v: string) => setKeywordInputState(v.slice(0, OPERATION_KEYWORD_MAX)),
    [],
  );
  const submitSearch = useCallback(() => {
    setApplied({ searchType, keyword: keywordInput.trim() });
    setPage(0);
  }, [keywordInput, searchType, setPage]);
  const clearSearch = useCallback(() => {
    setKeywordInputState('');
    setApplied({ searchType, keyword: '' });
    setPage(0);
  }, [searchType, setPage]);

  return {
    filter,
    setFilter,
    page,
    setPage,
    searchType,
    setSearchType,
    keywordInput,
    setKeywordInput,
    keywordMax: OPERATION_KEYWORD_MAX,
    submitSearch,
    clearSearch,
    /** 조회 키에 들어가는 적용된 검색(기준 · 검색어) */
    applied,
  };
}

/**
 * 지금 페이지가 서버 페이지 수를 넘으면 마지막 페이지로 당긴다. 2페이지의 마지막 행을 승인 · 거절 · 환불 완료해 다시 읽으면
 * `totalPages`가 줄어 빈 페이지에 남는데, 빈 목록에서는 페이지 줄도 숨어(`alwaysShowPagination`) 앞으로 갈 길이 없다(리뷰 #147).
 * `totalPages`가 0(목록이 아예 빔)이면 첫 페이지로.
 */
export function useClampPage(
  page: number,
  totalPages: number | null,
  setPage: (n: number) => void,
) {
  useEffect(() => {
    if (totalPages === null) return;
    const last = Math.max(totalPages - 1, 0);
    if (page > last) setPage(last);
  }, [page, totalPages, setPage]);
}

/**
 * 마지막으로 받은 상태별 건수. 목록이 실패해도(필터 · 페이지 · 다시 시도 중 500) 칩 숫자를 지우지 않는다 — 건수가 목록 응답에 실려 와서
 * 실패하면 `data`가 비기 때문(GUI `1029:5135` · `987:790` 실패에도 숫자 유지, Ready 전수조사 2026-12-06 ⑤). 첫 조회부터 실패하면 숫자 없음.
 * `scope`(공연 id)가 바뀌면 버린다 — 다른 공연의 숫자를 보이지 않게. `counts`는 TanStack Query가 참조를 유지하는 값을 넘긴다
 */
export function useLastCounts<T>(scope: string, counts: T | undefined): T | null {
  const [last, setLast] = useState<{ scope: string; counts: T } | null>(
    counts === undefined ? null : { scope, counts },
  );
  if (counts !== undefined && (last?.counts !== counts || last.scope !== scope)) {
    setLast({ scope, counts });
  }
  return counts ?? (last?.scope === scope ? last.counts : null);
}
