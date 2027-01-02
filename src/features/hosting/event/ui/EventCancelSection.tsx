'use client';

import { useState } from 'react';

import type { Dashboard } from '@/api/dashboard/schema';
import { EVENT_CANCEL_REASON_MAX } from '@/api/event/schema';
import { formatKstDotDate, formatKstTime } from '@/api/shared/date';
import { SUPPORT_CHANNEL_URL } from '@/features/shared/routes';
import { ResponsiveOverlay } from '@/ui/components/BottomSheet/ResponsiveOverlay';
import { Button } from '@/ui/components/Button/Button';
import { button } from '@/ui/components/Button/Button.css';
import { Checkbox } from '@/ui/components/Checkbox/Checkbox';
import { TextArea } from '@/ui/components/TextArea/TextArea';
import { toast } from '@/ui/components/Toast/Toast';
import { useCloseOnBack } from '@/ui/hooks/useCloseOnBack';
import { Flex } from '@/ui/primitives/Flex';
import { Txt } from '@/ui/primitives/Txt';
import { colors } from '@/ui/theme/colors';

import {
  CANCEL_CONFIRM_CHECK,
  CANCEL_EVENT_DONE_TOAST,
  CANCEL_REASON_PLACEHOLDER,
  CANCEL_SECTION_NOTICE,
  cancelConfirmNotice,
  cancelContactMessage,
  cancelLeftoverMessage,
  cancelOrderCounts,
} from '../model/event-cancel';
import { useEventCancel } from '../model/useEventCancel';
import { DashboardNotice } from './DashboardNotice';
import * as s from './EventCancelSection.css';

type EventCancel = ReturnType<typeof useEventCancel>;

/** 취소 일시 "2026.01.10 14:30"(GUI `1912:3661` "날짜: …") — 날짜 유틸로(patterns §9) */
const canceledAtLabel = (at: string) => `${formatKstDotDate(at)} ${formatKstTime(at)}`;

/*
 * 공연 취소 E-11(Api 2.5.8 — 이슈 #136 §7). GUI Ready(Design Sync #326 · #332, 2026-11-21 — 전에는 디자인이 없어 DS로만 그렸다, Q122~Q124):
 * - 대시보드 맨 아래 `공연 취소` 자리(`1912:3126` PC · `1913:37061` 모바일) — 안내 아이콘 + 제목 + 안내 + 빨간 [공연 취소하기](Design Sync #891 · #893)
 * - 확인 창(`1912:3581` · `1913:37541` PC 모달 / `1912:4413` · `1913:37303` 모바일 시트) — 분홍 안내 · 사유(필수 · 100자) · 확인 체크 · 돌아가기 / 취소하기
 * - 취소된 공연 안내(`1912:3661` · `1912:4037` PC / `1912:4466` 모바일) — 머리 아래 분홍 상자 · 날짜 · 사유 · 결과 · [주문 처리하기] 또는 [문의하기]
 */

/**
 * 대시보드 머리 아래 "취소된 공연" 안내 · 처리 결과(모든 멤버 — GE-3 `cancelResult`) + 마스터는 남은 주문 · [주문 처리하기] / [문의하기]. 취소 안 된 공연이면 응답을
 * 못 받은 경우의 [주문 처리하기]만. GUI `취소 안내`(`1912:3661`) — #FEEDEC · 모서리 20 · 패딩 16 · 간격 8
 */
export function CanceledEventNotice({ cancel }: { cancel: EventCancel }) {
  if (!cancel.canceled && !cancel.canRetry) return null;
  const { processed, contactCount } = cancel;
  const lines: string[] = [];
  if (processed) lines.push(processed);
  if (contactCount !== null) lines.push(cancelContactMessage(contactCount));
  else if (cancel.canRetry) lines.push(cancelLeftoverMessage(cancel.retryCount));
  return (
    <div className={s.canceledBox} data-testid="event-canceled">
      {cancel.canceled && (
        <Txt as="p" typography="headingSmEmphasized">
          취소된 공연이에요.
        </Txt>
      )}
      {cancel.canceled && (cancel.canceledAt || cancel.cancelReason) && (
        <Txt
          as="p"
          typography="bodyMd"
          color={colors.textSecondaryLabel}
          className={`${s.lines} ${s.canceledFacts}`}
        >
          {cancel.canceledAt && <>날짜: {canceledAtLabel(cancel.canceledAt)}</>}
          {cancel.canceledAt && cancel.cancelReason && <br />}
          {cancel.cancelReason && <>사유: {cancel.cancelReason}</>}
        </Txt>
      )}
      {lines.length > 0 && (
        <div data-testid="event-cancel-result">
          <Txt
            as="p"
            typography="labelMdEmphasized"
            color={colors.textDangerLabel}
            className={s.lines}
          >
            {lines.map((line, i) => (
              <span key={line} className={s.line}>
                {i > 0 && <br />}
                {line}
              </span>
            ))}
          </Txt>
        </div>
      )}
      {contactCount !== null ? (
        <div data-testid="event-cancel-contact" className={s.boxAction}>
          {/* FIGMA-CUSTOM: [문의하기] 목적지(gui 1912:4037 "Button") — Figma에 없어 두둥 카카오톡 채널(공연홈 푸터와 같은 곳) 🤖 Q166 */}
          <a
            href={SUPPORT_CHANNEL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={`${button({ variant: 'secondary', size: 'md' })} ${s.boxButton}`}
          >
            문의하기
          </a>
        </div>
      ) : (
        cancel.canRetry && (
          <div className={s.boxAction}>
            <Button
              variant="secondary"
              size="md"
              className={s.boxButton}
              loading={cancel.pending}
              disabled={cancel.pending}
              onClick={() => void cancel.retry()}
            >
              주문 처리하기
            </Button>
          </div>
        )
      )}
    </div>
  );
}

/**
 * 대시보드 맨 아래 `공연 취소`(마스터 · 시작 전 등록 공연만). [공연 취소하기]를 누르면 확인 창(PC 모달 · 모바일 시트 — 뒤로가기로 닫힘).
 * `dashboard` = 대시보드 통계(확인 창 안내의 "남은 주문 n건 · 결제한 주문 m건" — `cancelOrderCounts`). 없으면 수 없이 안내한다
 */
export function EventCancelSection({
  cancel,
  dashboard,
}: {
  cancel: EventCancel;
  dashboard: Dashboard | null;
}) {
  const [open, setOpen] = useState(false);
  const orders = dashboard && cancelOrderCounts(dashboard);
  const [checked, setChecked] = useState(false);
  // 확인하지 못해 열어 둔 사이 취소가 뒤늦게 보였다 — 닫고 위의 "취소된 공연" 안내가 결과를 보인다
  if (open && cancel.canceled && !cancel.pending) {
    setChecked(false);
    setOpen(false);
  }
  const close = () => {
    // 취소됐는지 모르는 채 닫으면 사유를 남긴다 — 대시보드 [주문 처리하기]가 그 사유로 이어서 처리한다
    // 그 밖에는 사유를 지운다 — 다시 연 창에 남지 않게
    if (!cancel.canRetry) cancel.setReason('');
    setChecked(false);
    setOpen(false);
  };
  // 뒤로가기는 여기서 맡는다 — 취소에 성공하면 닫힘과 아래 `return null`이 같은 렌더라, 창이 맡으면 기록이 남는다(patterns §6)
  // 요청 중에는 닫지 않는다 — 실패하면 이 창에서 다시 누른다
  useCloseOnBack(open, close, { hold: cancel.pending });
  // 취소에 성공하면 GE-3이 먼저 바뀌어 `canCancel`이 false가 된다 — 창이 닫힐 때까지는 붙여 둔다
  if (!cancel.canCancel && !open) return null;
  const submit = async () => {
    // 확인 창 계약(patterns §6) — 성공 · 더는 취소할 수 없음이면 닫고, 그 밖 실패 · 결과를 모르면 열린 채(안내는 훅의 토스트)
    const result = await cancel.cancel();
    if (result === false) return;
    if (result === true) toast(CANCEL_EVENT_DONE_TOAST, { id: 'event-canceled' });
    else cancel.setReason('');
    setChecked(false);
    setOpen(false);
  };
  // 🤖 확인 체크 + 사유가 있어야 누를 수 있다(GUI 체크 전 `1912:4413` 비활성 · 체크됨 `1913:37303` 빨강)
  const ready = checked && cancel.reason.trim() !== '' && !cancel.pending;
  return (
    <section className={s.section} aria-labelledby="event-cancel-title" data-testid="event-cancel">
      <DashboardNotice
        title="공연 취소"
        titleId="event-cancel-title"
        action={
          <Button variant="warning" size="sm" onClick={() => setOpen(true)}>
            공연 취소하기
          </Button>
        }
      >
        {CANCEL_SECTION_NOTICE}
      </DashboardNotice>
      <ResponsiveOverlay
        open={open}
        onOpenChange={(v) => (v ? setOpen(true) : close())}
        closeOnBack={false}
        dismissible={!cancel.pending}
        title="공연을 취소할까요?"
        // GUI `1912:3581` · `1912:4413`: 제목 18 · 모바일은 막대 손잡이 시트(DS Bottom sheet flat, ✕ 없음 — [돌아가기]로 닫는다) · 분홍 안내는 제목 묶음(설명 자리)
        titleSize="md2"
        sheetVariant="flat"
        sheetShowClose={false}
        descriptionStyle="body"
        description={
          <span className={s.warnBox}>
            <Txt typography="bodyMd" color={colors.textDangerLabel}>
              {cancelConfirmNotice(orders)}
            </Txt>
          </span>
        }
        footer={
          <Flex gap={2} fullWidth>
            <Button
              variant="secondary"
              size="lg"
              fullWidth
              disabled={cancel.pending}
              onClick={close}
            >
              돌아가기
            </Button>
            <Button
              variant="warning"
              size="lg"
              fullWidth
              loading={cancel.pending}
              disabled={!ready}
              onClick={() => void submit()}
            >
              취소하기
            </Button>
          </Flex>
        }
      >
        <Flex direction="column" gap={5} data-testid="event-cancel-overlay">
          <TextArea
            className={s.reasonField}
            label="취소 사유"
            required
            placeholder={CANCEL_REASON_PLACEHOLDER}
            value={cancel.reason}
            onChange={(e) => cancel.setReason(e.target.value)}
            maxLength={EVENT_CANCEL_REASON_MAX}
            showCount
            countPlacement="inside"
            rows={2}
            error={cancel.reasonError ?? undefined}
          />
          <div className={s.checkRow}>
            <Checkbox
              tone="brand"
              checked={checked}
              onCheckedChange={setChecked}
              label={
                <Txt typography="labelLgMedium" className={s.checkLabel}>
                  {CANCEL_CONFIRM_CHECK}
                </Txt>
              }
            />
          </div>
        </Flex>
      </ResponsiveOverlay>
    </section>
  );
}
