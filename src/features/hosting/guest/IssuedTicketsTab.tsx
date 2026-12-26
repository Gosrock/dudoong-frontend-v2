'use client';

import type { HostIssuedTicket } from '@/api/issued-ticket/schema';
import { Button } from '@/ui/components/Button/Button';
import { Chip } from '@/ui/components/Chip/Chip';
import { DataTable } from '@/ui/components/DataTable/DataTable';
import { openConfirm } from '@/ui/components/EasyOverlay/EasyOverlay';
import { toast } from '@/ui/components/Toast/Toast';

import * as s from './GuestsView.css';
import { CANCEL_ENTRANCE_CONFIRM, GIFT_PENDING_CHECK_IN_CONFIRM } from './model/guest-rules';
import type { BuyerInfoMask } from './model/useBuyerInfoMasked';
import { useIssuedTicketList } from './model/useIssuedTicketList';
import { DetailCell } from './ui/DetailCell';
import { NameWithGift } from './ui/GiftIcon';
import { dateTimeText, entranceChipOf, text } from './ui/guest-labels';
import {
  Empty,
  ExportButton,
  FilterRow,
  ListError,
  ListLoading,
  NoticeLine,
  nowrapColumns,
  SearchBar,
  StopRowClick,
  Toolbar,
} from './ui/GuestParts';
import { IssuedTicketDetailOverlay } from './ui/IssuedTicketDetailOverlay';

/**
 * 발급된 티켓 탭(GI-1 · GI-2 · GI-3 · 수동 입장 PQ-2) — GUI `1030:8054`(PC) · `1003:3143`(모바일) · 입장 처리 완료 `1030:8448` ·
 * 검색 기준 열림 `1030:8703` · 티켓 상세 입장 전 `1030:8955` · 입장 완료 `1030:9136`.
 * 입장 취소(`1030:9318`)는 티켓 상세 [입장 취소](Q-3, 백엔드 #929 B37) → 토스트 "입장 처리를 취소했어요."(#161 `1228:10719` · `1228:10669`).
 * 검색 기준 "주문 번호 · 입금자명 · 티켓 번호"도 #929(B36). 선물 티켓(#160): 티켓 이름 옆 선물 아이콘, 선물 대기도 [입장 처리] — 서버가 입장시키고
 * 선물을 취소한다(Api 2.5.28, #582). FIGMA-CUSTOM: GUI `1182:9802`의 입장 전 칩과 다르다
 */
export function IssuedTicketsTab({
  eventId,
  mask,
}: {
  eventId: string;
  /** 구매자 정보 가림 여부(`useGuestsNotice`) */
  mask: BuyerInfoMask;
}) {
  const list = useIssuedTicketList(eventId, mask);
  const canCheckIn = list.checkIn.can && list.checkIn.blockMessage === null;

  // GUI(`1030:8448`)대로 확인 없이 바로 처리하고 토스트 — 잘못 누르면 매니저가 [입장 취소](Q-3)로 되돌린다(백엔드 #929 B37
  // "수동 [입장 처리]의 확인 팝업은 GUI대로 빼도 돼요"). 예전 확인 팝업(#106 §5)은 뺐다.
  // 선물 대기 티켓만 확인한다 — 선물 취소는 [입장 취소]로 되돌아오지 않는다. 실패는 목록 위 안내가 답이라 창은 늘 닫는다
  const checkIn = async (
    ticket: Pick<HostIssuedTicket, 'ticketUuid' | 'ownerName' | 'giftState'>,
  ) => {
    const uuid = ticket.ticketUuid;
    if (!uuid) return;
    const run = async () => {
      const result = await list.checkIn.run(uuid);
      if (result?.kind !== 'result') return;
      toast(result.tone === 'success' ? '입장 처리했어요.' : result.title);
    };
    if (ticket.giftState !== 'PENDING') return run();
    await openConfirm({ ...GIFT_PENDING_CHECK_IN_CONFIRM, onConfirm: run });
  };

  const cancelEntrance = async (ticketUuid: string) => {
    // 확인 창 계약(patterns §6): 실패면(`false`) 열린 채, 성공하면 닫히고 토스트. 표의 코드(`'reread'` — 이미 입장 전 ·
    // 취소된 티켓 · 없는 티켓 · 공연 상태)는 목록 위 안내와 다시 읽은 목록이 답이라 토스트 없이 닫는다.
    // 티켓 상세도 닫고 목록 위에 토스트(GUI #161 `1228:10719` · `1228:10669` — 목록만 보이고 아래 토스트)
    const ok = await openConfirm({
      // [입장 취소]는 보라(GUI `1030:9318` · `1023:4661`) — 다시 입장 처리할 수 있는 동작이다
      ...CANCEL_ENTRANCE_CONFIRM,
      cancelLabel: '돌아가기',
      onConfirm: async () => {
        const result = await list.entranceCancel.run(ticketUuid);
        if (result === true) toast('입장 처리를 취소했어요.');
        return result !== false;
      },
    });
    if (ok) list.closeTicket();
  };

  const columns = nowrapColumns<HostIssuedTicket>([
    // 모바일은 주문자 · 티켓 · 체크인(`1003:3143`) — 주문자가 남은 폭, 티켓 88 · 체크인 92 · 상세 20 고정(`1003:3142`,
    // `mobileWidth`는 칸 사이 8 · 끝 8을 더한 값, I-h5). PC는 티켓 번호 · 티켓 · 주문자 · 주문 번호 · 발급 일시 · 체크인(`1030:8054`).
    { id: 'buyerMobile', header: '주문자', display: 'mobile', cell: (r) => text(r.buyerName) },
    {
      id: 'no',
      header: '티켓 번호',
      display: 'desktop',
      // GUI 칸 112 + 앞 16 + 뒤 8(첫 칸)
      width: 136,
      cell: (r) => text(r.issuedTicketNo),
    },
    // 티켓 이름 옆 선물 아이콘(GUI #160 `1182:9802` · `1182:9618` — 모바일 · PC가 같이 쓰는 칸이라 DOM에 한 번만)
    {
      id: 'name',
      header: '티켓',
      mobileWidth: 96,
      cell: (r) => <NameWithGift name={text(r.ticketName)} giftState={r.giftState} />,
    },
    {
      id: 'buyer',
      header: '주문자',
      display: 'desktop',
      width: 156,
      cell: (r) => text(r.buyerName),
    },
    {
      id: 'orderNo',
      header: '주문 번호',
      display: 'desktop',
      width: 136,
      cell: (r) => text(r.orderNo),
    },
    {
      id: 'issuedAt',
      header: '발급 일시',
      display: 'desktop',
      width: 192,
      cell: (r) => dateTimeText(r.issuedAt),
    },
    {
      id: 'entrance',
      header: '체크인',
      // GUI 칸 120 + 칸 간격 16
      width: 136,
      mobileWidth: 100,
      cell: (r) => {
        if (r.entrance === 'BEFORE' && canCheckIn && r.ticketUuid) {
          return (
            <StopRowClick>
              <Button
                variant="secondary"
                size="sm"
                loading={list.checkIn.pending}
                onClick={() => void checkIn(r)}
              >
                입장 처리
              </Button>
            </StopRowClick>
          );
        }
        const chip = entranceChipOf(r.entrance, 'weak');
        return (
          <Chip shape="round" color={chip.color} theme={chip.theme}>
            <span data-testid="ticket-entrance">{chip.label}</span>
          </Chip>
        );
      },
    },
    {
      id: 'detail',
      header: <span className={s.srOnly}>상세</span>,
      // PC 칸 24(`1026:4561`) + 앞 간격 8 + 끝 16
      width: 48,
      mobileWidth: 32,
      cell: () => <DetailCell />,
    },
  ]);

  const failed = list.status === 'error';
  const empty = list.status === 'success' && list.rows.length === 0;

  return (
    <div className={s.tab}>
      <Toolbar
        filters={
          <FilterRow
            label="입장 상태"
            options={list.entranceFilters}
            onSelect={list.setEntrance}
            testIdPrefix="entrance"
          />
        }
        search={
          <SearchBar
            label="티켓 검색어"
            types={list.search.types}
            type={list.search.type}
            onTypeChange={list.search.setType}
            keyword={list.search.input}
            onKeywordChange={list.search.setInput}
            keywordMax={list.search.max}
            placeholder={list.search.placeholder}
            onSubmit={list.search.submit}
            onClear={list.search.clear}
          />
        }
        hint={list.search.hint}
      />
      {list.excel.error && (
        <NoticeLine onDismiss={list.excel.dismissError}>{list.excel.error}</NoticeLine>
      )}
      {list.missingNotice && (
        <NoticeLine onDismiss={list.dismissMissingNotice}>{list.missingNotice}</NoticeLine>
      )}
      <DataTable
        caption="발급 티켓 목록"
        columns={columns}
        data={failed ? [] : list.rows}
        getRowId={(r, i) => r.ticketUuid ?? r.issuedTicketNo ?? String(i)}
        rowTestId="ticket-row"
        onRowClick={(r) => r.ticketUuid && list.openTicket(r.ticketUuid)}
        getRowLabel={(r) => `티켓 ${text(r.issuedTicketNo)} ${text(r.buyerName)} 상세`}
        pageIndex={list.pagination.page}
        pageCount={list.pagination.totalPages ?? 1}
        onPageChange={list.pagination.setPage}
        // 행이 있을 때만 페이지 줄(빈 · 결과 없음 · 실패에는 없다 — GUI `1029:4849` · `1029:5135` · `1031:9948`, Figma 전수조사 2026-11-07)
        alwaysShowPagination={!failed && list.rows.length > 0}
        loading={list.status === 'pending' ? <ListLoading /> : undefined}
        empty={
          failed ? (
            <ListError what="티켓" onRetry={list.retry} />
          ) : (
            <Empty>{list.search.applied ? list.search.emptyMessage : '발급된 티켓이 없어요'}</Empty>
          )
        }
        footerEnd={
          list.excel.can ? (
            <ExportButton
              label="티켓 엑셀로 다운로드"
              exporting={list.excel.pending}
              disabled={failed || empty}
              onExport={() => void list.excel.download()}
            />
          ) : undefined
        }
      />
      <IssuedTicketDetailOverlay
        list={list}
        onCheckIn={checkIn}
        onCancelEntrance={cancelEntrance}
      />
    </div>
  );
}
