'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { exportRefundsMutation } from '@/api/order/mutations';
import { refundCountsQuery, refundsQuery } from '@/api/order/queries';
import type { OrderSearchType, RefundStatusFilter } from '@/api/order/schema';
import { queryStatus } from '@/api/shared/query-status';
import { useEventScope } from '@/features/hosting/shared/model/useEventScope';
import { can } from '@/features/shared/permission/model/can';

import {
  BUYER_INFO_MASKED_NOTICE,
  ORDER_SEARCH_TYPE_OPTIONS,
  REFUND_FILTER_OPTIONS,
  searchEmptyMessageOf,
  searchHintOf,
  searchPlaceholderOf,
} from './guest-rules';
import { useBuyerInfoMasked } from './useBuyerInfoMasked';
import { useGuestExport } from './useGuestExport';
import { useClampPage, useTableQueryState } from './useTableQueryState';

/**
 * 예매자 관리 환불 탭(GF-1 · GF-1b · GF-3, plan P13a — GUI `1031:9189`). 상태 필터(건수 칩)·검색·페이지 번호·엑셀.
 *
 * - 검색(주문 탭과 같은 기준 — 이름 · 주문 번호 · 연락처 · 입금자명)과 건수(GF-1b)·엑셀(GF-3, 매니저 이상)은 백엔드 #929(B36 — 2.5.7).
 *   운영 2.5.3에는 없다 — 건수가 실패하면 칩 숫자 없이, 검색 기준 `ORDER_NO`는 400(목록 "불러오지 못했어요")
 *
 * - 계좌는 매니저 이상에게만 값이 온다(`canSeeRefundAccount` — 일반 멤버는 서버가 null)
 * - [환불 완료](PF-2)는 주문 상세에만 있다(`useOrderDetail`) — 누르면 이 목록의 행도 응답 값으로 바로 바뀐다(`patchRefundRows`)
 */
export function useRefundList(eventId: string) {
  const scope = useEventScope(eventId);
  const table = useTableQueryState<RefundStatusFilter, OrderSearchType>('ALL', 'NAME');
  const { filter: status, setFilter: setStatus, page, setPage, searchType, applied } = table;
  const query = useQuery({
    ...refundsQuery(eventId, { status, ...applied, page }),
    placeholderData: keepPreviousData,
  });
  useClampPage(page, query.data?.totalPages ?? null, setPage);
  const countsQuery = useQuery({
    ...refundCountsQuery(eventId, applied),
    placeholderData: keepPreviousData,
  });
  const counts = countsQuery.data ?? null;
  const exporter = useGuestExport(
    eventId,
    scope.role,
    exportRefundsMutation(eventId),
    `refunds-${eventId}.xlsx`,
  );
  const masked = useBuyerInfoMasked(
    eventId,
    scope.role,
    (query.data?.content ?? []).map((r) => ({
      names: [r.buyerName],
      contacts: [r.refundAccount?.accountNumber, r.refundAccount?.accountHolder],
    })),
  );
  const rows = (query.data?.content ?? []).map((r) => ({ refund: r }));

  const listStatus = queryStatus(query);
  return {
    status: listStatus,
    retry: () => void query.refetch(),
    fetching: query.isFetching,
    /** 상태 칩(건수는 GF-1b — 검색어 반영. 받지 못하면 null) */
    filters: REFUND_FILTER_OPTIONS.map((f) => ({
      key: f.key,
      label: f.label,
      count: counts ? counts[f.count] : null,
      selected: f.key === status,
    })),
    statusFilter: status,
    setStatus,
    /** 검색 — 기준 · 입력(50자) · 적용 · 지우기 */
    search: {
      types: ORDER_SEARCH_TYPE_OPTIONS,
      type: searchType,
      setType: table.setSearchType,
      input: table.keywordInput,
      setInput: table.setKeywordInput,
      max: table.keywordMax,
      submit: table.submitSearch,
      clear: table.clearSearch,
      applied: applied.keyword,
      hint: searchHintOf(scope.role, searchType, masked),
      placeholder: searchPlaceholderOf(scope.role, searchType, masked),
      emptyMessage: searchEmptyMessageOf(scope.role, applied.searchType, masked),
    },
    /** 가림 기간이 지난 공연 안내(#447) */
    maskedNotice: masked ? BUYER_INFO_MASKED_NOTICE : null,
    rows,
    empty: listStatus === 'success' && rows.length === 0,
    /** 엑셀(GF-3) — 매니저 이상만. 지금 상태·검색 필터로 받는다 */
    excel: {
      can: exporter.canExport,
      pending: exporter.exporting,
      error: exporter.error,
      dismissError: exporter.dismissError,
      download: () => exporter.download({ status, ...applied }),
    },
    pagination: {
      page,
      totalPages: query.data?.totalPages ?? null,
      hasNext: query.data?.hasNext ?? false,
      setPage,
    },
    /** 환불 계좌 전체 보기(매니저 이상) */
    canSeeRefundAccount: can(scope.role, 'viewRefundAccount'),
  };
}
