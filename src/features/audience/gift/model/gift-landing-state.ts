import type { GiftCancelReason, GiftViewState } from '@/api/gift/schema';

/**
 * 선물 랜딩 `viewState` 7종 + UNKNOWN → 화면 상태(patterns §18, tech-decisions §20).
 * Figma에는 AVAILABLE(`128:1784`)·CANCELED(`128:1811`)만 있어 나머지 5종은 design-requests §1 기본안
 * "상태마다 안내 문구 한 줄 + 티켓탭으로 가는 버튼, `OWN_LINK`·`EXPIRED`에서 보낸 사람이면 [선물 회수]"를 따른다.
 */

/** 화면이 둘 버튼. `ACCEPT`·`REJECT`는 AVAILABLE에만, `CANCEL_GIFT`는 보낸 사람(`giftId` 있음)에게만 */
export type GiftLandingAction = 'ACCEPT' | 'REJECT' | 'CANCEL_GIFT' | 'GO_TICKETS';

export type GiftLandingScreen = {
  viewState: GiftViewState;
  title: string;
  description: string | null;
  /** 공연·티켓 요약을 그리는지(서버는 대기 중일 때만 요약을 준다) */
  showSummary: boolean;
  actions: GiftLandingAction[];
};

export type GiftLandingViewer = {
  /** ALREADY_ACCEPTED일 때 보는 사람이 받은 본인인지 */
  isReceiver: boolean;
  /** 보는 사람이 보낸 사람이면 선물 id(회수) */
  giftId: number | null;
  /** CANCELED일 때 취소 이유(GG-3 `cancelReason`, Api 2.5.15). 없거나 모르는 값이면 공통 문구 */
  cancelReason?: GiftCancelReason | null;
};

/**
 * 취소된 선물 랜딩 설명 — 이유별(이슈 #274 §1-3, 백엔드 #957). `SENDER`만 GUI `2301:86907`(`2301:86880`) 원문이고, 나머지는 디자인이 없어
 * 🤖 문구(이유를 사실대로 · 정지 여부는 드러내지 않음). 모르는 값·이유 없음(2.5.14 이하 · 수락 중 취소 `Gift_400_6`)은 이슈 지정 문구
 */
export const GIFT_CANCELED_REASON_TEXT: Record<Exclude<GiftCancelReason, 'UNKNOWN'>, string> = {
  SENDER: '선물 보낸분이 선물을 취소했어요.', // GUI `2301:86907`(2026-12-12 Ready, #490)
  ORDER_CANCELED: '선물한 티켓의 주문이 취소되어 선물이 취소되었어요.',
  SENDER_WITHDRAWN: '선물 보낸분이 두둥을 더 이상 이용할 수 없어 선물이 취소되었어요.',
  EVENT_REMOVED: '공연이 삭제되거나 비공개로 바뀌어 선물이 취소되었어요.',
  ADMIN: '운영자가 선물을 회수해 선물이 취소되었어요.',
  ENTERED: '이미 입장 처리된 티켓이라 선물이 취소되었어요.', // 이슈 #582 3번
};
export const GIFT_CANCELED_FALLBACK_TEXT = '선물이 취소되었어요';

export function giftCanceledText(reason: GiftCancelReason | null | undefined): string {
  if (!reason || reason === 'UNKNOWN') return GIFT_CANCELED_FALLBACK_TEXT;
  return GIFT_CANCELED_REASON_TEXT[reason];
}

/**
 * 보낸 사람이 선물을 취소·회수한 뒤 완료 화면 설명(티켓탭 · 선물 랜딩 공통). GUI `2301:72564` 원문(Design Sync #562, 2026-12-20 —
 * 전에 🤖로 둔 문구(#521)의 디자이너 답). 선물 취소 알림은 기획상 없어 알림을 약속하지 않는다(이슈 #106 운영자 답 2026-11-01)
 */
export const GIFT_CANCELED_DESCRIPTION = '선물 링크는 만료되고, 티켓은 내 티켓으로 돌아와요.';

export function giftLandingScreen(
  viewState: GiftViewState,
  { isReceiver, giftId, cancelReason }: GiftLandingViewer,
): GiftLandingScreen {
  const sender = giftId !== null;
  const base = { viewState, showSummary: false, description: null };
  switch (viewState) {
    case 'AVAILABLE':
      return {
        ...base,
        title: '티켓 선물이 도착했어요',
        showSummary: true,
        actions: ['ACCEPT', 'REJECT'],
      };
    case 'ALREADY_ACCEPTED':
      return isReceiver
        ? {
            ...base,
            title: '이미 받은 선물이에요',
            description: '티켓탭에서 티켓을 확인해 주세요',
            actions: ['GO_TICKETS'],
          }
        : { ...base, title: '이미 다른 분이 받은 선물이에요', actions: ['GO_TICKETS'] };
    case 'REJECTED':
      return { ...base, title: '거절한 선물이에요', actions: ['GO_TICKETS'] };
    case 'RETURNED':
      return { ...base, title: '보낸 분에게 돌려준 선물이에요', actions: ['GO_TICKETS'] };
    case 'CANCELED':
      return {
        ...base,
        title: '취소된 선물이에요',
        description: giftCanceledText(cancelReason),
        actions: ['GO_TICKETS'],
      };
    case 'OWN_LINK':
      return {
        ...base,
        title: '내가 보낸 선물 링크예요',
        description: '받을 분에게 링크를 보내 주세요. 선물을 취소하면 링크를 쓸 수 없어요',
        showSummary: true,
        actions: sender ? ['CANCEL_GIFT', 'GO_TICKETS'] : ['GO_TICKETS'],
      };
    case 'EXPIRED':
      return sender
        ? {
            ...base,
            title: '공연이 끝나 받을 수 없는 선물이에요',
            description: '선물을 회수하면 티켓이 돌아와요',
            showSummary: true,
            actions: ['CANCEL_GIFT', 'GO_TICKETS'],
          }
        : {
            ...base,
            title: '공연이 끝나 받을 수 없는 선물이에요',
            showSummary: true,
            actions: ['GO_TICKETS'],
          };
    default:
      return {
        ...base,
        title: '선물 상태를 확인할 수 없어요',
        description: '잠시 후 다시 열어 주세요',
        actions: ['GO_TICKETS'],
      };
  }
}
