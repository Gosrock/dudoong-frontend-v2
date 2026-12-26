'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { Button } from '@/ui/components/Button/Button';
import { Chip, type ChipColor } from '@/ui/components/Chip/Chip';
import { DropdownMenu } from '@/ui/components/DropdownMenu/DropdownMenu';
import { openConfirm } from '@/ui/components/EasyOverlay/EasyOverlay';
import { toast } from '@/ui/components/Toast/Toast';
import { useMediaQueries } from '@/ui/hooks/useMediaQueries';
import { Icon } from '@/ui/icons/Icon';
import { formatCount, formatWon } from '@/utils/money';

import type { TicketSaleChip } from '../model/ticket-rules';
import type { TicketActionResult, TicketCard as Card } from '../model/useTicketList';
import { useTicketOptions } from '../model/useTicketOptions';
import { AddOptionsOverlay } from './AddOptionsOverlay';
import { OptionDetailOverlay } from './OptionDetailOverlay';
import * as s from './TicketCard.css';
import { OptionRow } from './TicketParts';

/** 판매 상태 칩 색(GUI tag_v2 round border — 판매 중 green · 판매 예정 cyan · 판매 종료 grey). 판매 중단 red는 GUI `958:20841`과 같다(2026-11-07 확인) */
const CHIP_COLOR: Record<TicketSaleChip, ChipColor> = {
  onSale: 'green',
  upcoming: 'cyan',
  ended: 'grey',
  suspended: 'red',
};

/** `yyyy.MM.dd HH:mm` → `yy.MM.dd HH:mm`(GUI "26.10.28 12:00 ~ 26.11.08 23:59") */
const short = (v: string) => v.slice(2);

/**
 * 판매 기간 줄 — 기간을 정하지 않아도 실제로 살 수 있는 때까지 적는다(디자이너 답 2026-11-11, Figma 코멘트 `910:3358`).
 * 시작이 없으면 "등록 즉시", 끝이 없으면 공연 시작 전까지(`ticketSaleChipOf`와 같은 규칙 — 판매 종료 = 공연 시작)라
 * "공연 시작 전(26.11.20 19:00)"(🤖 공연 시작 일시가 아직 없으면 "공연 시작 전")
 */
export function salePeriodText(
  start: string | null,
  end: string | null,
  eventStartAt: string | null,
) {
  return `${start ? short(start) : '등록 즉시'} ~ ${saleUntilText(end, eventStartAt)}`;
}

/** 판매 기간 끝 칸 — 끝을 정했으면 그 시각, 아니면 공연 시작 전까지 */
function saleUntilText(end: string | null, eventStartAt: string | null) {
  if (end) return short(end);
  if (eventStartAt) return `공연 시작 전(${short(eventStartAt)})`;
  return '공연 시작 전';
}

/** 완료 토스트 — GUI #55 `958:20680` · #56 `958:20841` · #57 `958:21517` */
const ACTION_DONE_TOAST = {
  delete: '티켓을 삭제했어요.',
  suspend: '티켓의 판매를 중단했어요.',
  resume: '티켓을 다시 판매하기 시작했어요.',
} as const;

/** 재고 칩 — "무제한 (공개)" · 수량이면 "남은/전체 (공개)"(GUI `767:50048` "42/100 (공개)" — "매" 없음, Ready 전수조사 2026-12-06) */
export function stockText(t: Card['ticket']) {
  const open = t.isQuantityPublic ? '공개' : '비공개';
  return t.supplyCount === null
    ? `무제한 (${open})`
    : `${formatCount(t.remaining ?? 0)}/${formatCount(t.supplyCount)} (${open})`;
}

// FIGMA-CUSTOM: 티켓 카드(gui 910:3335 "티켓 행_모바일" · 910:3433 "티켓 행_데스크탑" 로컬 컴포넌트) 커스텀 → 커스텀 TicketCard.css.ts. DS 후보(design-system §3)
/**
 * 티켓 카드 — GUI `767:50048`·`913:949`(모바일) · `767:46943`·`955:2980`(PC). 이름 + 판매 상태 칩, 설명, "인당 n매 제한 / 호스트 승인 후 확정",
 * 판매 기간 | 가격 + 재고 칩, ⋮ 메뉴(수정·삭제·판매 중단·재개 — L), 붙은 옵션 행, [티켓 옵션 추가].
 * #46: 판매가 일어난(잠긴) 티켓과 판매 종료 티켓에는 [티켓 옵션 추가]가 없다. #48: 바꿀 수 있는 티켓의 옵션은 ✕(이 티켓에서 빼기), 아니면 ›(상세)
 */
export function TicketCard({
  eventId,
  eventStartAt,
  card,
  pending,
  onAction,
}: {
  eventId: string;
  /** 공연 시작(GE-3) — 판매 기간을 정하지 않은 티켓의 끝 */
  eventStartAt: string | null;
  card: Card;
  /** 다른 동작이 도는 중 */
  pending: boolean;
  onAction: (action: 'delete' | 'suspend' | 'resume') => Promise<TicketActionResult>;
}) {
  const router = useRouter();
  const viewport = useMediaQueries();
  const t = card.ticket;
  const name = t.name ?? '이름 없는 티켓';
  const [adding, setAdding] = useState(false);
  // 상세는 닫힌 뒤에도 잠깐 그 옵션을 그린다(닫히는 전환)
  const [detail, setDetail] = useState<{ id: number; open: boolean; seq: number } | null>(null);
  const options = useTicketOptions(eventId, t.ticketItemId);
  const changeable = card.canManageOptions && card.chip !== 'ended';
  const period = salePeriodText(t.saleStartAt, t.saleEndAt, eventStartAt);
  const meta = [
    t.purchaseLimit !== null ? `인당 ${t.purchaseLimit}매 제한` : null,
    t.approvalRequired ? '호스트 승인 후 확정' : null,
  ].filter(Boolean);

  /** 확인 창 · 완료 토스트 — GUI #55 `958:20537`·`958:20680`, #56 `958:20860`·`958:20841`, #57 `958:21375`·`958:21517` */
  // 확인 창 계약(patterns §6): 서버 호출은 확인 창 안에서 — 실패(`false`)면 열린 채, 성공하면 닫히고 토스트.
  // 표의 코드(`'reread'` — 그새 팔림 · 없음 · 끝난 공연)는 목록 위 안내와 다시 읽은 목록이 답이라 토스트 없이 닫는다
  const confirmThen = (action: 'delete' | 'suspend' | 'resume') =>
    void openConfirm({
      // PC는 DS `다이얼로그_데스크탑`(#187) — 옛 R1f 520(GUI `975:8593` · `975:9484` · `975:10426`)에서 바꿈. 삭제만 Warning
      ...(action === 'delete'
        ? {
            intent: 'delete' as const,
            title: `[${name}] 티켓을 삭제할까요?`,
            description: '삭제한 티켓은 복구할 수 없어요.',
            confirmLabel: '삭제',
          }
        : action === 'suspend'
          ? {
              title: `[${name}] 티켓의 판매를 중단할까요?`,
              description: '추후 다시 판매를 재개할 수 있어요.',
              confirmLabel: '중단',
            }
          : { title: `[${name}] 티켓을 다시 판매할까요?`, confirmLabel: '확인' }),
      onConfirm: async () => {
        const result = await onAction(action);
        if (result === true) toast(ACTION_DONE_TOAST[action]);
        return result !== false;
      },
    });

  /**
   * 옵션 삭제(✕ · 상세 [옵션 삭제]) — 이 티켓에서만 지운다(O-8). 확인 창 문구는 GUI PC `956:6693` · 토스트 `934:2127`. 모바일 `934:2034`는
   * 문구가 달라(이 티켓에서 옵션을 뺄까요?) 디자이너에게 확인 중(Figma 코멘트 2026-12-23) — 답이 올 때까지 그대로.
   * 돌려주는 값은 확인 창이 [삭제]로 닫혔는지
   */
  const removeOption = (optionId: number) => {
    // 그새 잠김 · 없음은 `'reread'` — 창을 닫아 카드 안내를 보이고 토스트는 성공(`true`)에만(patterns §6)
    return openConfirm({
      intent: 'delete',
      title: '티켓 옵션을 삭제할까요?',
      description: '삭제한 옵션은 되돌릴 수 없어요.',
      confirmLabel: '삭제',
      onConfirm: async () => {
        const result = await options.remove(optionId);
        if (result === true) toast('옵션을 삭제했어요.');
        return result !== false;
      },
    });
  };

  return (
    <li className={s.card} data-testid="ticket-card" data-locked={card.locked}>
      <div className={s.top}>
        <div className={s.info}>
          <div className={s.nameRow}>
            <h2 className={s.name}>{name}</h2>
            <span data-testid="ticket-chip">
              <Chip shape="round" theme="border" color={CHIP_COLOR[card.chip]} className={s.chipLg}>
                {card.chipLabel}
              </Chip>
            </span>
          </div>
          {t.description && <p className={s.line}>{t.description}</p>}
          {meta.length > 0 && <p className={s.line}>{meta.join(' / ')}</p>}
          <p className={s.line} data-testid="ticket-period">
            {period}
          </p>
        </div>
        <div className={s.side}>
          <p className={s.price}>{t.payType === 'FREE' ? '무료' : formatWon(t.price)}</p>
          <span data-testid="ticket-stock">
            <Chip className={s.chipLg}>{stockText(t)}</Chip>
          </span>
        </div>
      </div>
      {card.menu.length > 0 && (
        <DropdownMenu
          // 카드 오른쪽 위 44 버튼 기준 — 모바일은 카드 위에서 31 · 오른쪽 끝에서 10(GUI `958:20819`), PC는 48 · 0(`975:9190`)
          sideOffset={viewport === 'mobile' ? -13 : 4}
          alignOffset={viewport === 'mobile' ? 10 : 0}
          trigger={
            <button
              type="button"
              className={s.menuButton}
              aria-label={`${name} 메뉴`}
              disabled={pending}
            >
              <Icon name="more" size={16} />
            </button>
          }
          items={card.menu.map((m) => ({
            label: m.label,
            onSelect: () =>
              m.action === 'edit' ? router.push(card.editHref) : void confirmThen(m.action),
          }))}
        />
      )}
      {t.options.length > 0 && (
        <ul className={s.options} aria-label={`${name} 옵션`}>
          {t.options.map((o) => (
            <li key={o.optionId}>
              <OptionRow
                name={o.name ?? '이름 없는 옵션'}
                type={o.type}
                yesAdditionalPrice={o.yesAdditionalPrice}
                onOpen={() =>
                  setDetail((prev) => ({ id: o.optionId, open: true, seq: (prev?.seq ?? 0) + 1 }))
                }
                onDetach={changeable ? () => void removeOption(o.optionId) : undefined}
                detachDisabled={options.pending}
              />
            </li>
          ))}
        </ul>
      )}
      {changeable && (
        <Button
          variant="secondary"
          size="sm"
          fullWidth
          className={s.addOption}
          onClick={() => setAdding(true)}
        >
          티켓 옵션 추가
        </Button>
      )}
      {options.error && !adding && (
        <p role="alert" className={s.line}>
          {options.error}
        </p>
      )}
      {/* `changeable`로 떼지 않는다 — 추가하는 사이 티켓이 잠기면 시트가 이유 없이 사라지고, 풀리면 저절로 열렸다(전수 리뷰 7-7).
          판매가 끝난 티켓에는 옵션을 추가하지 않으므로(#46) 그때는 닫는다 */}
      <AddOptionsOverlay
        eventId={eventId}
        ticketItemId={t.ticketItemId}
        open={adding && card.chip !== 'ended'}
        onClose={() => setAdding(false)}
      />
      {detail && (
        <OptionDetailOverlay
          // 열 때마다 새로 — 폼은 연 때의 옵션 값으로 시작한다(`useOptionEditor`)
          key={detail.seq}
          eventId={eventId}
          ticketItemId={t.ticketItemId}
          optionId={detail.id}
          open={detail.open}
          allowEdit={card.chip !== 'ended'}
          onRemove={changeable ? () => removeOption(detail.id) : undefined}
          removeLocked={options.lockedOnly}
          onClose={() => setDetail({ ...detail, open: false })}
        />
      )}
    </li>
  );
}
