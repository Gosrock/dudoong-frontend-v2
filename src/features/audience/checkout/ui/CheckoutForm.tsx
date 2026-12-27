'use client';

import Link from 'next/link';
import { type ReactNode, type RefObject, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Controller } from 'react-hook-form';

import type { Checkout } from '@/api/order/schema';
import { Accordion } from '@/ui/components/Accordion/Accordion';
import { Button } from '@/ui/components/Button/Button';
import { button } from '@/ui/components/Button/Button.css';
import { Checkbox } from '@/ui/components/Checkbox/Checkbox';
import { Chip } from '@/ui/components/Chip/Chip';
import { openConfirm } from '@/ui/components/EasyOverlay/EasyOverlay';
import { InfoRow } from '@/ui/components/InfoRow/InfoRow';
import { Popup } from '@/ui/components/Popup/Popup';
import { useCloseOnBack } from '@/ui/hooks/useCloseOnBack';
import { useMediaQueries } from '@/ui/hooks/useMediaQueries';
import { OVERLAY_EXIT_MS } from '@/ui/hooks/useOnExited';
import { Divider } from '@/ui/primitives/Divider';
import { Flex } from '@/ui/primitives/Flex';
import { Spacing } from '@/ui/primitives/Spacing';
import { Txt } from '@/ui/primitives/Txt';
import { colors } from '@/ui/theme/colors';
import { formatSignedWon, formatWon } from '@/utils/money';

import { CHECKOUT_ERROR_TABLE } from '../model/checkout-errors';
import { firstInvalidTicket } from '../model/option-form';
import { type CheckoutHold, type CheckoutState, useCheckout } from '../model/useCheckout';
import { collapseTopLine } from './checkout.css';
import { REFUND_AGREE_LABEL } from './CheckoutAgreements';
import * as s from './CheckoutForm.css';
import { AmountInfo, DepositSummary, PaymentChannelField, PaymentInfo } from './CheckoutPayment';
import { CheckoutAmountPanel, CheckoutSaleInfoPanel } from './CheckoutSidePanel';
import { OptionFields } from './OptionFields';
import { SaleInfoAgreements } from './SaleInfoAgreements';

/**
 * 체크아웃 폼 — 순서(GUI `564:4156` · `567:9159`, 2026-11-22 Design Sync #349~#352): 폼 위 안내 / 옵션 적용 / 예매정보(예매자명 · 승인방식 · 티켓 줄) /
 * 결제정보 · 결제금액 · 결제방식(두둥만) / 판매정보(전체 동의 · 호스트 제공 동의 · 환불/취소 규정 동의 — 처음 닫힘, #415 2026-12-06) / 하단 CTA. 두둥은 CTA 뒤 주문 확인 다이얼로그(요약)를 거친다.
 */
export function CheckoutForm({
  eventName,
  eventStartAt,
  summary,
  ...props
}: {
  /** 맨 위 공연 요약(PC는 왼쪽 열 맨 위) */
  summary?: ReactNode;
  eventId: number;
  checkout: Checkout;
  depositorName: string | null;
  quantity: number;
  onHoldChange?: (hold: CheckoutHold | null) => void;
  eventName: string;
  eventStartAt: string | null;
}) {
  const c = useCheckout(props);

  // 티켓 아코디언 — 처음에는 1번만 펼친다(GUI). "모든 티켓에 동일 옵션 적용"을 끄면 모두 편다(GUI `567:8532`)
  const [openTickets, setOpenTickets] = useState<Record<number, boolean>>({ 0: true });
  const setTicketOpen = (i: number, open: boolean) =>
    setOpenTickets((prev) => ({ ...prev, [i]: open }));
  const openAllTickets = () =>
    setOpenTickets(Object.fromEntries(Array.from({ length: c.quantity }, (_, i) => [i, true])));

  // 주문 확인 다이얼로그(두둥만). 뒤로가기가 닫는다(patterns §6) — 요청 중에는 잡아 둔다
  const [confirming, setConfirming] = useState(false);
  const { release } = useCloseOnBack(confirming, () => setConfirming(false), {
    hold: c.submission.pending,
  });

  // PC 판매정보 패널 펼침(처음 펼침) — 동의 오류면 다시 펼쳐 칸이 보이고 포커스가 가게
  const [saleOpen, setSaleOpen] = useState(true);
  const formRef = useRef<HTMLFormElement>(null);

  const focusFirstError = () => {
    // 방금 검사한 오류는 `getFieldState`로 읽는다 — `formState`는 다시 그려진 뒤에야 바뀌어 첫 클릭에는 비어 있다
    const errorOf = (
      name: 'options' | 'options.tickets' | 'hostProvisionAgreed' | 'agreeRefundPolicy',
    ) => c.form.getFieldState(name).error;
    if (errorOf('hostProvisionAgreed') || errorOf('agreeRefundPolicy')) setSaleOpen(true);
    // 첫 오류 티켓의 아코디언을 열고(tech-decisions §18) 다음 프레임에 포커스 — 닫힌 Collapsible 안 칸은 그려져 있지 않다
    const ticket =
      c.options.mode === 'individual'
        ? firstInvalidTicket({ options: { tickets: errorOf('options.tickets') } })
        : null;
    const target = ticket ?? (errorOf('options') ? 0 : null);
    if (target !== null) setTicketOpen(target, true);
    // 다음 틱에(펼친 칸이 그려진 뒤) **화면 순서로** 첫 오류 칸에 포커스한다. RHF의 `shouldFocus`는 칸이 등록된 순서를 따르는데,
    // 주관식(`register`)이 예/아니오(`Controller`)보다 먼저 등록되고 개별 옵션 칸은 모드를 바꿀 때 결제방식보다 늦게 등록돼
    // 화면 아래 칸으로 갔다(직접 써 보기 2026-12-19). 오류 칸은 모두 `aria-invalid`를 단다. 못 찾으면 RHF에 맡긴다
    window.setTimeout(() => {
      const first = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
      if (!first) return void c.form.trigger(undefined, { shouldFocus: true });
      // 예/아니오 · 결제방식 묶음은 고른 버튼(없으면 첫 버튼)으로
      const radio =
        first.getAttribute('role') === 'radiogroup'
          ? (first.querySelector<HTMLElement>('[role="radio"][data-state="checked"]') ??
            first.querySelector<HTMLElement>('[role="radio"]:not([disabled])'))
          : null;
      (radio ?? first).focus();
    }, 0);
  };

  const onCta = async () => {
    if (c.locked) return;
    if (!(await c.submission.validate())) return focusFirstError();
    if (!c.needsOrderConfirm) return void c.submission.submit();
    setConfirming(true);
  };

  const onConfirmOrder = async () => {
    // 다이얼로그가 넣은 기록을 먼저 소비한다 — 성공하면 훅이 완료 주소로 replace하므로 뒤로가기가 체크아웃으로 돌아오지 않는다
    await release();
    await c.submission.submit();
    // 실패하면 다이얼로그를 닫고 폼 위 안내를 보인다(성공이면 화면이 바뀐다)
    setConfirming(false);
  };

  // 결과를 모르면 폼이 잠기고 할 일은 맨 위 [다시 시도]뿐이다 — 창이 닫힌 뒤 거기로 보낸다(CTA는 화면 아래라 안내가 안 보인다)
  const retryRef = useRef<HTMLButtonElement>(null);
  const awaitingRetry =
    !confirming && !c.submission.pending && Boolean(c.submission.error?.retrySameKey);
  useEffect(() => {
    if (!awaitingRetry) return;
    // 다이얼로그가 포커스를 돌려놓은 다음에
    const timer = window.setTimeout(() => {
      retryRef.current?.focus({ preventScroll: true });
      retryRef.current?.scrollIntoView?.({ block: 'center' });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [awaitingRetry]);

  // 금액이 바뀌면 [결제하기] 자리에서는 안내도 새 금액도 안 보인다 — 맨 위 안내로 올린다
  const bannerRef = useRef<HTMLDivElement>(null);
  const amountChanged = !confirming && c.submission.error?.kind === 'AMOUNT_CHANGED';
  useEffect(() => {
    if (!amountChanged) return;
    const timer = window.setTimeout(
      () => bannerRef.current?.scrollIntoView?.({ block: 'center' }),
      0,
    );
    return () => window.clearTimeout(timer);
  }, [amountChanged]);

  // 서버가 동의를 거절하면 창이 닫힌 뒤 풀린 판매정보 체크로 보낸다 — 안내는 맨 위라 칸에도 오류가 떠 있다(`onKnownError`)
  const { form } = c;
  const hostShown = c.agreementFields.hostProvision;
  const hasPopup = c.needsOrderConfirm;
  const agreementError =
    !confirming && c.submission.error?.kind === 'AGREEMENT' ? c.submission.error : null;
  // 거절 한 번에 한 번만 — 오류는 다음 제출까지 남아, 확인 창을 열었다 그냥 닫을 때 이미 체크한 칸으로 또 끌고 가지 않게
  const handledRejection = useRef<typeof agreementError>(null);
  useEffect(() => {
    if (!agreementError || handledRejection.current === agreementError) return;
    // 확인 창은 닫힘 애니메이션 뒤에 [결제하기]로 포커스를 돌려놓는다 — 그다음에(무료는 창이 없어 바로). PC 패널을 접어 두었으면 먼저 편다
    const timer = window.setTimeout(
      () => {
        handledRejection.current = agreementError;
        flushSync(() => setSaleOpen(true));
        form.setFocus(hostShown ? 'hostProvisionAgreed' : 'agreeRefundPolicy');
      },
      hasPopup ? OVERLAY_EXIT_MS : 0,
    );
    return () => window.clearTimeout(timer);
  }, [agreementError, form, hostShown, hasPopup]);

  const isTransfer = c.kind === 'TRANSFER';

  // PC(1024~)는 두 열(GUI `[WEB] 공연결제` `1999:2832` — #363): 왼쪽 본문 · 오른쪽 최종 결제정보 + 판매정보 패널.
  // 마운트 뒤에 판정한다(patterns §1-4) — 첫 그림은 모바일 한 열이고, 입력 값은 폼 상태라 바뀌어도 남는다
  const desktop = useMediaQueries() === 'desktop';

  const main = (
    <>
      {summary}
      <SubmitBanners c={c} bannerRef={bannerRef} retryRef={retryRef} />
      {c.options.canChooseMode && <OptionModeSection c={c} onIndividual={openAllTickets} />}
      <TicketsSection c={c} openTickets={openTickets} setTicketOpen={setTicketOpen} />

      {isTransfer && (
        <>
          <Divider variant="section" />
          <PaymentInfo c={c} />
          {!desktop && (
            <>
              <Divider variant="section" />
              <AmountInfo c={c} />
            </>
          )}
          <Divider variant="section" />
          <PaymentChannelField c={c} />
        </>
      )}
    </>
  );

  return (
    <form
      ref={formRef}
      className={desktop ? s.formDesktop : s.form}
      onSubmit={(e) => {
        e.preventDefault();
        void onCta();
      }}
      noValidate
    >
      {desktop ? (
        <>
          <div className={s.mainColumn}>{main}</div>
          <div className={s.sideColumn}>
            <CheckoutAmountPanel c={c} isTransfer={isTransfer} />
            <CheckoutSaleInfoPanel
              c={c}
              eventId={props.eventId}
              eventName={eventName}
              eventStartAt={eventStartAt}
              agreeField={<AgreeRefundPolicyField c={c} />}
              open={saleOpen}
              onOpenChange={setSaleOpen}
            />
          </div>
        </>
      ) : (
        <>
          {main}
          <SaleInfoSection
            c={c}
            eventId={props.eventId}
            eventName={eventName}
            eventStartAt={eventStartAt}
          />

          {/* 하단 바는 CTA만 — 환불/취소 규정 동의는 판매정보 안으로 옮겼다(#415 "결제하기 버튼 위 동의 방식 수정") */}
          <div className={s.bottomBarSpace} aria-hidden />
          <div className={s.bottomBar}>
            <Button type="submit" size="lg" fullWidth disabled={c.locked}>
              {c.ctaLabel}
            </Button>
          </div>
        </>
      )}

      {isTransfer && (
        <OrderConfirmPopup
          c={c}
          open={confirming}
          onClose={() => setConfirming(false)}
          onConfirm={() => void onConfirmOrder()}
        />
      )}
    </form>
  );
}

/** 폼 위 안내 — 제출 실패(+ 결과를 모르면 [다시 시도] · [주문내역 확인]) · 수량을 줄였다는 알림 */
function SubmitBanners({
  c,
  bannerRef,
  retryRef,
}: {
  c: CheckoutState;
  bannerRef: RefObject<HTMLDivElement | null>;
  retryRef: RefObject<HTMLButtonElement | null>;
}) {
  const error = c.submission.error;
  return (
    <>
      {error && (
        <div ref={bannerRef} className={s.errorBanner} role="alert">
          <Txt typography="labelMd" color={colors.textDangerLabel}>
            {error.message}
          </Txt>
          {/* 🤖 안내와 새 금액을 한자리에(디자인 없음 — 결제금액 칸은 화면 아래) */}
          {error === CHECKOUT_ERROR_TABLE.Order_400_31 && (
            <Txt as="p" typography="labelMdEmphasized">
              총 결제금액 {formatWon(c.amount)}
            </Txt>
          )}
          {/* 주문이 생겼는지 모르는 실패(이슈 #92-4 · #914) — [다시 시도]는 같은 Idempotency-Key로 보내 서버가 앞 주문을 돌려준다(#923).
              FIGMA-CUSTOM: 디자인 없음 — DS Button 둘(다시 시도 · 주문내역 확인). 🤖 Claude 판단(2026-11-02), design-requests Q98. Figma 코멘트 2026-11-02 */}
          {error.retrySameKey && (
            <>
              <Spacing size={2} />
              <Flex gap={2}>
                <Button
                  ref={retryRef}
                  type="button"
                  variant="primary"
                  size="sm"
                  disabled={c.submission.pending}
                  onClick={() => void c.submission.submit()}
                >
                  다시 시도
                </Button>
                <Link href="/orders" className={button({ variant: 'secondary', size: 'sm' })}>
                  주문내역 확인
                </Link>
              </Flex>
            </>
          )}
        </div>
      )}
      {c.quantityAdjusted && (
        <div className={s.errorBanner} role="status">
          <Txt typography="labelMd" color={colors.textSecondaryLabel}>
            남은 수량에 맞춰 {c.quantity}매로 줄였어요.
          </Txt>
        </div>
      )}
    </>
  );
}

/** 옵션 적용 — "모든 티켓에 동일 옵션 적용"(수량 2 이상 + 옵션이 있을 때) */
function OptionModeSection({ c, onIndividual }: { c: CheckoutState; onIndividual: () => void }) {
  const onToggleSame = async (same: boolean) => {
    if (!same) {
      c.options.setMode('individual');
      return onIndividual();
    }
    if (c.options.setMode('same') === 'ok') return;
    // 티켓별 답이 서로 다르면 어느 답으로 맞출지 — 1번 티켓 답으로(잠정, 디자인 없음)
    const ok = await openConfirm({
      title: '모든 티켓에 같은 옵션을 적용할까요?',
      description: '1번 티켓에 입력한 옵션으로 나머지 티켓을 맞춰요.',
      confirmLabel: '적용',
    });
    if (ok) c.options.setMode('same', 0);
  };
  return (
    <section aria-label="옵션 적용">
      <InfoRow hierarchy="first" label="옵션 적용" />
      <InfoRow
        hierarchy="second"
        className={collapseTopLine}
        label={<label htmlFor="checkout-same-options">모든 티켓에 동일 옵션 적용</label>}
        value={
          <Checkbox
            id="checkout-same-options"
            checked={c.options.mode === 'same'}
            onCheckedChange={(v) => void onToggleSame(v)}
            disabled={c.locked}
          />
        }
      />
      <Divider variant="section" />
    </section>
  );
}

/**
 * 예매정보 — 예매자명 · 승인방식은 제목 바로 아래 한 번만, 그 아래 티켓 목록(GUI `567:9159` · `564:4156` · PC `1999:2832`,
 * Design Sync #694 · #695 · #696). 티켓 줄은 옵션 칸이 있을 때만 아코디언이다.
 */
function TicketsSection({
  c,
  openTickets,
  setTicketOpen,
}: {
  c: CheckoutState;
  openTickets: Record<number, boolean>;
  setTicketOpen: (i: number, open: boolean) => void;
}) {
  const errors = c.form.formState.errors;
  const approvalLabel = c.kind === 'FREE_FCFS' ? '신청 즉시 확정' : '호스트 승인 후 확정';
  const ticketName = c.ticket.name ?? '티켓';
  const same = c.options.mode === 'same';
  return (
    <section aria-labelledby="checkout-tickets">
      <InfoRow hierarchy="first" label={<span id="checkout-tickets">예매정보</span>} />
      <InfoRow label="예매자명" value={c.depositorName ?? '—'} />
      <InfoRow label="승인방식" value={approvalLabel} />
      {Array.from({ length: c.quantity }, (_, t) => {
        const meta = `(${t + 1}/${c.quantity})`;
        const optionAmount = c.ticketOptionAmounts[t];
        // GUI 567:9316 — 유료 옵션을 고른 티켓 줄의 금액 칩(DS tag_v2 small · square · violet · fill)
        const amountChip = optionAmount ? (
          <Chip color="violet" theme="fill">
            {formatSignedWon(optionAmount)}
          </Chip>
        ) : undefined;

        // 🤖 펼쳐도 보일 것이 없는 줄(무옵션 · 동일 옵션의 2번째 티켓부터)은 ⌄ 없이 이름과 번호만 — 시안은 ⌄를 그려 두었다
        if (!c.options.has || (same && t > 0)) {
          return (
            <InfoRow
              key={t}
              hierarchy="second"
              className={s.plainTicketRow}
              label={ticketName}
              value={
                <>
                  {amountChip}
                  <Txt typography="labelMd" color={colors.textSecondaryLabel}>
                    {meta}
                  </Txt>
                </>
              }
            />
          );
        }
        return (
          <Accordion
            key={t}
            className={s.optionTicketRow}
            label={ticketName}
            meta={meta}
            trailing={amountChip}
            open={openTickets[t] ?? false}
            onOpenChange={(open) => setTicketOpen(t, open)}
          >
            <div className={s.optionInset}>
              <div className={s.optionBox}>
                <OptionFields
                  c={c}
                  base={same ? 'options.same' : `options.tickets.${t}`}
                  errors={same ? errors.options?.same : errors.options?.tickets?.[t]}
                  idPrefix={`t${t}`}
                />
              </div>
            </div>
          </Accordion>
        );
      })}
    </section>
  );
}

/**
 * 판매정보(GUI `564:4156` "판매정보" — Design Sync #415): 머리 줄 + 동의 세 줄(전체 · 호스트 제공 · 환불/취소 규정, 처음 닫힘).
 * 환불/취소 규정 동의는 모든 주문에 필수라 늘 그린다
 */
function SaleInfoSection({
  c,
  eventId,
  eventName,
  eventStartAt,
}: {
  c: CheckoutState;
  eventId: number;
  eventName: string;
  eventStartAt: string | null;
}) {
  return (
    <>
      <Divider variant="section" />
      <section aria-labelledby="checkout-sale-info">
        <InfoRow hierarchy="first" label={<span id="checkout-sale-info">판매정보</span>} />
        <SaleInfoAgreements
          c={c}
          eventId={eventId}
          eventName={eventName}
          eventStartAt={eventStartAt}
        />
      </section>
    </>
  );
}

/** PC 판매정보 패널 안 환불/취소 규정 동의(GUI `1999:3036` — `Body/sm` 회색 + 빨간 `*` 장식). 모바일은 `SaleInfoAgreements` */
function AgreeRefundPolicyField({ c }: { c: CheckoutState }) {
  return (
    <Controller
      control={c.form.control}
      name="agreeRefundPolicy"
      render={({ field, fieldState }) => (
        <Flex direction="column" align="flex-start" gap={1}>
          <Checkbox
            ref={field.ref}
            checked={field.value}
            onCheckedChange={field.onChange}
            onBlur={field.onBlur}
            disabled={c.locked}
            aria-invalid={fieldState.error ? true : undefined}
            label={
              <Txt typography="bodySm" color={colors.textSecondaryLabel}>
                {REFUND_AGREE_LABEL}
                <span aria-hidden className={s.requiredMark}>
                  *
                </span>
              </Txt>
            }
          />
          {fieldState.error && (
            <Txt typography="labelSm" color={colors.textDangerLabel}>
              <span role="alert">{fieldState.error.message}</span>
            </Txt>
          )}
        </Flex>
      )}
    />
  );
}

/** 주문 확인 다이얼로그(두둥) — 결제 요약 → [입금완료](주문 생성). 고지 · 동의는 판매정보에서 이미 받았다(#682 · #584 3번) */
function OrderConfirmPopup({
  c,
  open,
  onClose,
  onConfirm,
}: {
  c: CheckoutState;
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <Popup
      open={open}
      onOpenChange={(next) => {
        if (!next && !c.submission.pending) onClose();
      }}
      closeOnBack={false}
      // 모양 = 입금 확인 창(R1e — GUI `567:9756`): 342 · ✕ · 흰 카드 둘 · 버튼 하나(✕가 취소). 문구 · 버튼 이름은 U11 유지.
      // 판은 Ready `567:9468`대로 흰 판 · 안쪽 24(`s.depositBody`가 화면 css로 덮는다 — Ready 전수조사 2026-12-06)
      variant="summary"
      title="주문 완료하기"
      // 설명 · 버튼 이름은 GUI `567:9814` · `567:9810` 글자 그대로(Design Sync #353, 2026-11-22). 버튼이 주문을 만든다(B23 — 주문 먼저)
      // FIGMA-CUSTOM: 설명 글자(gui 567:9468 `2251:13532` — `Label/sm` 12/500 보조색 한 문단). 공용 Popup `summary`는 설명을
      // `Label/md` 진한색으로 그리고 글자 prop을 넘기지 않아 이 창만 안쪽 Txt로 덮는다(Ready 다시 2026-12-12 RF2-A4)
      description={
        <Txt typography="labelSm" color={colors.textSecondary} className={s.depositDescription}>
          아래 버튼을 누르면 즉시 호스트에게 주문이 전달됩니다. 화면에서 안내하는 계좌로
          입금해주세요.
        </Txt>
      }
      confirmLabel="입금완료"
      onConfirm={onConfirm}
      loading={c.submission.pending}
    >
      <Flex direction="column" gap={4} className={s.depositBody}>
        <DepositSummary c={c} />
      </Flex>
    </Popup>
  );
}
