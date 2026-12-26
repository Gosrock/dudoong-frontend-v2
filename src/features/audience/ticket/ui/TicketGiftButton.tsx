'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import type { MyTicketDetail } from '@/api/my-ticket/schema';
import { SendGiftSheet } from '@/features/audience/gift/GiftActionSections';
import {
  type GiftLink,
  useCancelGift,
  useReturnGift,
} from '@/features/audience/gift/model/useGiftActions';
import { BottomSheet } from '@/ui/components/BottomSheet/BottomSheet';
import { Button } from '@/ui/components/Button/Button';
import { Icon } from '@/ui/icons/Icon';
import { Flex } from '@/ui/primitives/Flex';
import { Txt } from '@/ui/primitives/Txt';
import { colors } from '@/ui/theme/colors';

import type { TicketDetailView } from '../model/useTicketDetail';
import * as s from './TicketTab.css';

type Sheet = 'send' | 'cancel' | 'return' | null;
type GiftButtonMode = Exclude<Sheet, null> | 'sent' | 'none';

/** 버튼 모양 — 대기 중 선물이 먼저, 선물완료(꺼짐), 그다음 반환 · 보내기(둘 다 uuid가 있어야) */
function giftButtonMode(view: TicketDetailView | null, ticketUuid: string | null): GiftButtonMode {
  if (view?.pendingGift) return 'cancel';
  if (view?.detail.state === 'GIFT_SENT') return 'sent';
  if (!ticketUuid) return 'none';
  if (view?.canReturn) return 'return';
  if (view?.canGift) return 'send';
  return 'none';
}

const GIFT_BUTTON_ICON = {
  cancel: 'gift-cancel',
  sent: 'gift-cancel',
  return: 'gift-return',
  send: 'gift',
  none: 'gift',
} as const satisfies Record<GiftButtonMode, string>;

function giftButtonLabel(mode: GiftButtonMode, verb: string): string {
  if (mode === 'cancel' || mode === 'sent') return `선물 ${verb}`;
  if (mode === 'return') return '선물 반환';
  return '선물하기';
}

/** 선물 동작이 끝난 뒤 티켓탭이 띄울 결과 화면(GUI `908:13105` 링크 생성 완료 · `2301:72564` 취소 완료 · `2301:75256` 반송 완료) */
export type GiftDone =
  | { kind: 'linked'; link: GiftLink; detail: MyTicketDetail }
  | { kind: 'canceled'; verb: string }
  | { kind: 'returned' };

/**
 * 입장 QR 층 왼쪽 위 선물 버튼(GUI `2301:70415` 등 — DS Button Secondary medium 아이콘만).
 * - `canGift` → 선물(`2301:70415`) → 선물하기 시트(`2316:1871`, #19) → 링크가 생기면 `onDone({ kind: 'linked' })`
 * - 대기 중 선물 → 선물 취소(`2301:72336`) → 확인 시트(`2301:72442`). 공연이 끝난 선물은 "회수"
 * - `canReturn` → 선물 반환(`2301:70074`) → 확인 시트(`2301:75077`)
 * - 선물완료 → 꺼진 선물 취소(`2569:20217` — 흰 바탕 · 회색 아이콘, #685)
 * - 그 밖(입장 완료·취소·불러오는 중) → 꺼진 선물 버튼(`2301:72670` — Interaction=Disabled)
 *
 * 시트는 버튼 모양이 바뀌어도(보낸 뒤 T-2가 다시 와서 "선물 취소"가 됨) 열린 채 남는다 — 링크가 올 때까지.
 * 취소·반환이 끝나면 `onDone`으로 결과 화면을 띄운다(층은 연 쪽이 닫는다).
 */
export function TicketGiftButton({
  view,
  onSheetOpenChange,
  onGone,
  onDone,
}: {
  view: TicketDetailView | null;
  /** 시트가 열리고 닫힘(`useState` setter처럼 바뀌지 않는 함수) */
  onSheetOpenChange: (open: boolean) => void;
  /** 티켓이 없어짐(반환 중 `gone`) — 층을 닫는다 */
  onGone: () => void;
  onDone: (done: GiftDone) => void;
}) {
  const [sheet, setSheet] = useState<Sheet>(null);
  const sheetOpen = sheet !== null;
  useEffect(() => {
    onSheetOpenChange(sheetOpen);
    return () => onSheetOpenChange(false);
  }, [sheetOpen, onSheetOpenChange]);
  const [sendTarget, setSendTarget] = useState<MyTicketDetail | null>(null);
  /** 연 순간의 대기 중 선물 — 취소가 끝나 T-2가 다시 와서 `pendingGift`가 없어져도 시트가 끝까지 남아 결과를 알린다 */
  const [cancelTarget, setCancelTarget] = useState<{
    giftId: number;
    verb: string;
    /** 다시 보기(이슈 #106 §1) — 대기 중 선물의 링크·메모와 그 티켓 */
    relink: { link: GiftLink; detail: MyTicketDetail } | null;
  } | null>(null);

  /** 연 순간의 받은 티켓 — 그사이 입장 처리돼 T-2가 바뀌어도 시트가 남아 실패 안내를 보인다(`Gift_400_7`) */
  const [returnTarget, setReturnTarget] = useState<string | null>(null);

  const pending = view?.pendingGift ?? null;
  const ticketUuid = view?.detail.ticketUuid ?? null;
  const mode = giftButtonMode(view, ticketUuid);
  const verb = view?.detail.isGiftExpired ? '회수' : '취소';
  const onLinked = useCallback(
    (link: GiftLink) => {
      setSheet(null);
      if (sendTarget) onDone({ kind: 'linked', link, detail: sendTarget });
    },
    [sendTarget, onDone],
  );

  const icon = <Icon name={GIFT_BUTTON_ICON[mode]} variant="filled" />;
  const label = giftButtonLabel(mode, verb);
  const disabled = mode === 'none' || mode === 'sent';

  return (
    <>
      <Button
        variant="secondary"
        size="md"
        aria-label={label}
        icon={icon}
        // FIGMA-CUSTOM: 꺼진 선물 취소 버튼(gui 2569:20217 "Button" — Normal에 아이콘 색만 회색) DS Button Disabled와 달리 흰 바탕 · 테두리를 둔다
        className={mode === 'sent' ? s.giftSentButton : undefined}
        disabled={disabled}
        data-keep-open
        onClick={() => {
          if (mode === 'send' && view) setSendTarget(view.detail);
          if (mode === 'cancel' && pending && view) {
            setCancelTarget({
              giftId: pending.giftId,
              verb,
              relink:
                pending.linkPath && !view.detail.isGiftExpired
                  ? {
                      link: {
                        giftId: pending.giftId,
                        linkPath: pending.linkPath,
                        memo: pending.memo,
                        existing: true,
                      },
                      detail: view.detail,
                    }
                  : null,
            });
          }
          if (mode === 'return') setReturnTarget(ticketUuid);
          if (mode !== 'none' && mode !== 'sent') setSheet(mode);
        }}
      />
      {sendTarget?.ticketUuid && (
        <SendGiftSheet
          open={sheet === 'send'}
          onOpenChange={(next) => !next && setSheet(null)}
          ticketUuid={sendTarget.ticketUuid}
          onLinked={onLinked}
        />
      )}
      {cancelTarget && (
        <CancelGiftSheet
          open={sheet === 'cancel'}
          onClose={() => setSheet(null)}
          giftId={cancelTarget.giftId}
          ticketUuid={ticketUuid}
          verb={cancelTarget.verb}
          memo={cancelTarget.relink?.link.memo ?? null}
          onDone={() => onDone({ kind: 'canceled', verb: cancelTarget.verb })}
          onRelink={
            cancelTarget.relink
              ? () => {
                  const relink = cancelTarget.relink!;
                  setSheet(null);
                  onDone({ kind: 'linked', ...relink });
                }
              : null
          }
        />
      )}
      {returnTarget && (
        <ReturnGiftSheet
          open={sheet === 'return'}
          onClose={() => setSheet(null)}
          ticketUuid={returnTarget}
          onDone={(returned) => (returned ? onDone({ kind: 'returned' }) : onGone())}
        />
      )}
    </>
  );
}

/**
 * 선물 취소·회수 · 반환 확인 시트. 확인 창 계약(patterns §6)의 `openConfirm`을 쓰지 않는다 — 실패 문구(이미 수락됨 · 티켓이 바뀜)를
 * 시트 안에 보여야 하는데 EasyOverlay `content`는 열 때 고정된 노드라 훅 상태를 받지 못하고, 취소 시트는 [선물 링크 다시 보기]로
 * 같은 화면의 다른 단계로 넘어간다(코드 패턴 점검 A1 — 이유를 적고 그대로). 실패하면 열린 채, 성공하면 닫힘은 같다.
 */
function CancelGiftSheet({
  open,
  onClose,
  giftId,
  ticketUuid,
  verb,
  memo,
  onDone,
  onRelink,
}: {
  open: boolean;
  onClose: () => void;
  giftId: number;
  ticketUuid: string | null;
  verb: string;
  memo: string | null;
  onDone: () => void;
  /** 링크 다시 보기 — 링크 생성 완료 화면(`908:13105`)을 다시 띄운다. 링크가 없거나 공연이 끝난 선물(회수)은 null */
  onRelink: (() => void) | null;
}) {
  const cancel = useCancelGift(giftId, { ticketUuid });
  const fired = useRef(false);
  useEffect(() => {
    if (cancel.done && !fired.current) {
      fired.current = true;
      onClose();
      onDone();
    }
  }, [cancel.done, onClose, onDone]);
  // 선물 취소 확인 시트 — GUI `2301:72552`(2026-12-12 Ready, #475): DS Bottom sheet raised · [선물 취소하기] 하나(바깥 · 막대로 닫음).
  // 옛 판에 이슈 #106 §1로 더했던 [아니요](🤖 Q81)는 Ready 판이 버튼 하나라 뺐다
  return (
    <BottomSheet
      variant="raised"
      open={open}
      onOpenChange={(next) => !next && !cancel.pending && onClose()}
      dismissible={!cancel.pending}
      title={`선물을 ${verb}할까요?`}
      description={`확인을 누르시면 해당 티켓 선물이 ${verb}돼요.`}
      footer={
        <Button
          variant="primary"
          size="lg"
          fullWidth
          loading={cancel.pending}
          onClick={() => void cancel.cancel()}
        >
          {`선물 ${verb}하기`}
        </Button>
      }
    >
      {/* 대기 중 선물의 링크·메모를 다시 볼 곳(이슈 #106 §1 ⭐ — 링크 화면을 벗어나면 되찾을 수 없었다). 디자인 없음 → DS Button. 🤖 Q80 */}
      {onRelink && (
        <Flex direction="column" gap={2} align="flex-start">
          {memo && (
            <Txt typography="bodyMd" color={colors.textSecondaryLabel}>
              선물 대상 메모: {memo}
            </Txt>
          )}
          <Button
            variant="secondary"
            size="sm"
            icon={<Icon name="link" />}
            disabled={cancel.pending}
            onClick={onRelink}
          >
            선물 링크 다시 보기
          </Button>
        </Flex>
      )}
      {cancel.error && (
        <p role="alert">
          <Txt typography="bodyMd" color={colors.textDangerLabel}>
            {cancel.error.message}
          </Txt>
        </p>
      )}
    </BottomSheet>
  );
}

function ReturnGiftSheet({
  open,
  onClose,
  ticketUuid,
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  ticketUuid: string;
  /** true = 반환됨(반송 완료 화면), false = 티켓이 이미 없어짐 */
  onDone: (returned: boolean) => void;
}) {
  const giveBack = useReturnGift(ticketUuid);
  const fired = useRef(false);
  useEffect(() => {
    if ((giveBack.done || giveBack.gone) && !fired.current) {
      fired.current = true;
      onClose();
      onDone(giveBack.done);
    }
  }, [giveBack.done, giveBack.gone, onClose, onDone]);
  // 선물 반환 확인 시트 — GUI `2301:75244`(2026-12-12 Ready, #480): DS Bottom sheet raised · [선물 돌려주기] 하나
  return (
    <BottomSheet
      variant="raised"
      open={open}
      onOpenChange={(next) => !next && !giveBack.pending && onClose()}
      dismissible={!giveBack.pending}
      title="선물을 돌려주시겠어요?"
      description="아래 버튼을 누르면 해당 티켓 선물이 되돌아가요."
      footer={
        <Button
          variant="primary"
          size="lg"
          fullWidth
          loading={giveBack.pending}
          onClick={() => void giveBack.giveBack()}
        >
          선물 돌려주기
        </Button>
      }
    >
      {giveBack.error && (
        <p role="alert">
          <Txt typography="bodyMd" color={colors.textDangerLabel}>
            {giveBack.error.message}
          </Txt>
        </p>
      )}
    </BottomSheet>
  );
}
