'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef, useState } from 'react';

import { hostCheckInMutation } from '@/api/check-in/mutations';
import { handleError } from '@/api/handle-error';
import { cancelEntranceMutation, exportIssuedTicketsMutation } from '@/api/issued-ticket/mutations';
import { hostIssuedTicketQuery, hostIssuedTicketsQuery } from '@/api/issued-ticket/queries';
import type { EntranceFilter, IssuedTicketSearchType } from '@/api/issued-ticket/schema';
import { queryStatus } from '@/api/shared/query-status';
import { invalidateEventStatus } from '@/features/hosting/shared/model/event-cache';
import { invalidateAfterScan } from '@/features/hosting/shared/model/qr-cache';
import {
  EVENT_NOT_CHECKABLE_MESSAGE,
  HOST_SCAN_BLOCK_MESSAGE,
  hostScanBlockOf,
} from '@/features/hosting/shared/model/qr-check-in-rules';
import { useEventScope } from '@/features/hosting/shared/model/useEventScope';
import {
  type CheckInResultView,
  checkInResultView,
} from '@/features/shared/checkin-result/model/checkin-result';
import { can } from '@/features/shared/permission/model/can';

import { invalidateGuestLists } from './guest-cache';
import {
  BUYER_INFO_MASKED_NOTICE,
  CANCEL_ENTRANCE_ERROR_MESSAGE,
  ENTRANCE_FILTER_OPTIONS,
  searchEmptyMessageOf,
  searchHintOf,
  searchPlaceholderOf,
  TICKET_MISSING_MESSAGE,
  TICKET_SEARCH_TYPE_OPTIONS,
} from './guest-rules';
import { useBuyerInfoMasked } from './useBuyerInfoMasked';
import { useGuestExport } from './useGuestExport';
import { useMissingDetail } from './useMissingDetail';
import { useClampPage, useLastCounts, useTableQueryState } from './useTableQueryState';

/**
 * 예매자 관리 발급된 티켓 탭(GI-1 · GI-2 · GI-3, plan P13a). 입장 필터·검색(현재 소유자 기준 — 이름·연락처)·페이지 번호,
 * 티켓 상세(주소에 남기지 않는다 — tech-decisions §3), 엑셀(매니저 이상).
 *
 * - 건수(`counts`)는 검색어 반영·입장 필터 무시. 취소 티켓은 목록에 없다
 * - 상세 404 `IssuedTicket_404_1`(다른 공연·없는 티켓): 닫고 목록 다시 읽기 + `missingNotice`
 * - 일반 멤버의 연락처 검색은 완전 일치 안내, 상세 연락처는 가린 값을 그대로
 */
/** 입장 취소 결과 — 성공 `true` · 표의 코드(안내 + 다시 읽기, 확인 창을 닫는다) `'reread'` · 그 밖 실패 `false` */
export type EntranceCancelResult = boolean | 'reread';

export function useIssuedTicketList(eventId: string) {
  const queryClient = useQueryClient();
  const scope = useEventScope(eventId);
  const table = useTableQueryState<EntranceFilter, IssuedTicketSearchType>('ALL', 'NAME');
  const { filter: entrance, page, searchType, applied } = table;
  const query = useQuery({
    ...hostIssuedTicketsQuery(eventId, { entrance, ...applied, page }),
    placeholderData: keepPreviousData,
  });
  const data = query.data;
  const counts = useLastCounts(eventId, data?.counts);
  useClampPage(page, data?.tickets.totalPages ?? null, table.setPage);
  const rows = data?.tickets.content ?? [];
  const masked = useBuyerInfoMasked(
    eventId,
    scope.role,
    rows.map((t) => ({ names: [t.buyerName, t.ownerName] })),
  );

  // ─── 상세(GI-2) ───
  const [selected, setSelected] = useState<string | null>(null);
  const detailQuery = useQuery({
    ...hostIssuedTicketQuery(eventId, selected ?? ''),
    enabled: selected !== null,
  });
  const [missingNotice, setMissingNotice] = useState<string | null>(null);
  // 닫고 목록을 다시 읽는다 — 상태는 렌더 중에, 무효화는 이펙트에서(`useMissingDetail`)
  useMissingDetail({
    id: selected,
    error: detailQuery.error,
    code: 'IssuedTicket_404_1',
    onNotFound: () => {
      setSelected(null);
      setMissingNotice(TICKET_MISSING_MESSAGE);
    },
    afterNotFound: () => void invalidateGuestLists(queryClient, eventId),
  });

  // ─── 수동 입장 처리(PQ-2 — QR 값 = 티켓 uuid, 스테이징 QA #106 §5) ───
  // 카메라 고장·QR이 안 읽힐 때 상세에서 바로 입장. 스캔과 같은 API·권한(일반 멤버 이상)·공연 상태(OPEN·정산중)
  const checkInM = useMutation(hostCheckInMutation(eventId));
  const [checkInResult, setCheckInResult] = useState<CheckInResultView | null>(null);
  const checkInBlock = hostScanBlockOf(scope.event.status);
  const canManualCheckIn = can(scope.role, 'checkIn');
  // 확인 없이 바로 보내는 버튼이라 두 번 빨리 누르면 `isPending`이 바뀌기(다시 그리기) 전에 둘째 요청이 갔다
  // ("이미 입장한 티켓이에요" 토스트가 겹침 — 직접 써 보기 2026-12-19). ref로 막는다
  const checkInBusy = useRef(false);
  const manualCheckIn = useCallback(
    async (ticketUuid: string) => {
      if (!canManualCheckIn || checkInBlock !== null || checkInBusy.current) return null;
      checkInBusy.current = true;
      setCheckInResult(null);
      try {
        const res = await checkInM.mutateAsync({ ticketUuid });
        const view = checkInResultView(res, 'host');
        setCheckInResult(view);
        // 결과와 상관없이 다시 읽는다 — 이미 입장 · 취소됨으로 끝났으면 표가 옛 값이다(코드 전수 리뷰 6-7)
        void invalidateAfterScan(queryClient, eventId, 'ENTERED');
        return view;
      } catch (e) {
        handleError(e, {
          Event_400_27: () => {
            setMissingNotice(EVENT_NOT_CHECKABLE_MESSAGE);
            void invalidateEventStatus(queryClient, eventId);
          },
        });
        return null;
      } finally {
        checkInBusy.current = false;
      }
    },
    [canManualCheckIn, checkInBlock, checkInM, eventId, queryClient],
  );

  // ─── 입장 취소(Q-3 — 매니저 이상, 백엔드 #929 B37) ───
  // 입장 완료 티켓 상세에서 입장 전으로 되돌린다. 공연 상태는 스캔과 같다(OPEN·정산중). 응답(GI-2 상세)을 상세 키에 넣고
  // 발급 티켓 목록 · 대시보드 · 체크인 통계를 다시 읽는다(`invalidateAfterScan('ENTERED')`와 같은 범위)
  const cancelEntranceM = useMutation(cancelEntranceMutation(eventId));
  const canCancelEntrance = can(scope.role, 'cancelEntrance') && checkInBlock === null;
  const cancelEntrance = useCallback(
    async (ticketUuid: string): Promise<EntranceCancelResult> => {
      if (!canCancelEntrance || cancelEntranceM.isPending) return false;
      const reread = (message: string) => {
        setMissingNotice(message);
        void invalidateAfterScan(queryClient, eventId, 'ENTERED');
      };
      try {
        const detail = await cancelEntranceM.mutateAsync(ticketUuid);
        queryClient.setQueryData(hostIssuedTicketQuery(eventId, ticketUuid).queryKey, detail);
        void invalidateAfterScan(queryClient, eventId, 'ENTERED');
        return true;
      } catch (e) {
        // 표의 코드는 안내 + 다시 읽은 화면이 답이라 확인 창을 닫는다(`'reread'`, patterns §6) — 그 밖 실패만 `false`(열린 채)
        let result: EntranceCancelResult = false;
        handleError(e, {
          IssuedTicket_400_9: () => {
            reread(CANCEL_ENTRANCE_ERROR_MESSAGE.IssuedTicket_400_9);
            result = 'reread';
          },
          IssuedTicket_400_3: () => {
            reread(CANCEL_ENTRANCE_ERROR_MESSAGE.IssuedTicket_400_3);
            result = 'reread';
          },
          IssuedTicket_404_1: () => {
            setSelected(null);
            reread(TICKET_MISSING_MESSAGE);
            result = 'reread';
          },
          Event_400_27: () => {
            setMissingNotice(EVENT_NOT_CHECKABLE_MESSAGE);
            void invalidateEventStatus(queryClient, eventId);
            result = 'reread';
          },
        });
        return result;
      }
    },
    [canCancelEntrance, cancelEntranceM, eventId, queryClient],
  );

  const exporter = useGuestExport(
    eventId,
    scope.role,
    exportIssuedTicketsMutation(eventId),
    `issued-tickets-${eventId}.xlsx`,
  );

  const listStatus = queryStatus(query);
  return {
    status: listStatus,
    retry: () => void query.refetch(),
    fetching: query.isFetching,
    /** 입장 상태별 건수(검색어 반영) */
    counts,
    entranceFilters: ENTRANCE_FILTER_OPTIONS.map((f) => ({
      ...f,
      count: counts ? counts[f.count] : null,
      selected: f.key === entrance,
    })),
    entrance,
    setEntrance: table.setFilter,
    /** 검색 — 기준 · 입력(50자) · 적용 · 지우기 */
    search: {
      types: TICKET_SEARCH_TYPE_OPTIONS,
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
      /** 검색 결과가 없을 때 문구(완전 일치 칸이면 전체 값 안내) */
      emptyMessage: searchEmptyMessageOf(scope.role, applied.searchType, masked),
    },
    /** 가림 기간이 지난 공연 안내(#447) */
    maskedNotice: masked ? BUYER_INFO_MASKED_NOTICE : null,
    rows,
    empty: listStatus === 'success' && data?.tickets.content.length === 0,
    pagination: {
      page,
      totalPages: data?.tickets.totalPages ?? null,
      hasNext: data?.tickets.hasNext ?? false,
      setPage: table.setPage,
    },
    /** 티켓 상세 */
    selectedTicketUuid: selected,
    openTicket: (ticketUuid: string) => {
      setMissingNotice(null);
      setCheckInResult(null);
      setSelected(ticketUuid);
    },
    closeTicket: () => {
      setSelected(null);
      setCheckInResult(null);
    },
    /**
     * [수동 입장 처리] — 일반 멤버 이상, 입장 전(`BEFORE`) 티켓만 보인다. 공연이 OPEN·정산중이 아니면 버튼 대신 `checkInBlockMessage`
     */
    checkIn: {
      can: canManualCheckIn,
      blockMessage: checkInBlock ? HOST_SCAN_BLOCK_MESSAGE[checkInBlock] : null,
      run: manualCheckIn,
      pending: checkInM.isPending,
      /** 마지막 수동 입장 결과(상세를 닫으면 지운다) */
      result: checkInResult,
    },
    /** [입장 취소] — 매니저 이상 + 공연 OPEN·정산중, 입장 완료(`DONE`) 티켓 상세에만. 취소했으면 `true`, 표의 코드면 `'reread'`, 그 밖 실패 `false` */
    entranceCancel: {
      can: canCancelEntrance,
      run: cancelEntrance,
      pending: cancelEntranceM.isPending,
    },
    /** 티켓 상세 조회 — 실패(`error`)면 그 자리 안내 + `retryDetail` */
    detailStatus: selected === null ? ('idle' as const) : queryStatus(detailQuery),
    retryDetail: () => void detailQuery.refetch(),
    detail: selected !== null ? (detailQuery.data ?? null) : null,
    missingNotice,
    dismissMissingNotice: () => setMissingNotice(null),
    /** 엑셀 — 매니저 이상만 */
    excel: {
      can: exporter.canExport,
      pending: exporter.exporting,
      error: exporter.error,
      dismissError: exporter.dismissError,
      download: () => exporter.download({ entrance, ...applied }),
    },
  };
}

export type IssuedTicketListState = ReturnType<typeof useIssuedTicketList>;
