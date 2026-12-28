'use client';

import { type ReactNode, useId, useState } from 'react';
import { Controller } from 'react-hook-form';

import { Checkbox } from '@/ui/components/Checkbox/Checkbox';
import { Icon } from '@/ui/icons/Icon';
import { Txt } from '@/ui/primitives/Txt';
import { colors } from '@/ui/theme/colors';

import { refundPolicyItems } from '../model/refund-policy';
import { ALL_AGREE_LABEL, useAllAgreed } from '../model/useAllAgreed';
import type { CheckoutState } from '../model/useCheckout';
import { bodyList, collapseTopLine, grayBox } from './checkout.css';
import { HOST_PROVISION_LABEL, hostProvisionItems, REFUND_AGREE_LABEL } from './CheckoutAgreements';
import {
  DudoongNotice,
  RefundDeadline,
  RefundPolicyList,
  RefundPolicyNotice,
} from './RefundPolicy';
import * as s from './SaleInfoAgreements.css';

// ─── 모바일 판매정보 동의(Design Sync #415 — GUI `564:4156` · `567:9316` · `567:9159` · `567:8532`, 2026-12-06) ─────────

/**
 * 판매정보 동의 세 줄(DS list `second-radio` · `drop down/up` — `2251:12608` · `1952:51389` · `2251:12614`): ○ 전체 동의* ·
 * ○ 호스트에게 개인정보 제공 동의* · ○ DUDOONG 구매 및 환불/취소 규정 동의*. 체크는 왼쪽, 아래 두 줄은 오른쪽 ⌄로 내용을 편다 — **처음엔 모두 닫힘**(#415).
 * 동의 칸 글자는 운영 승인 확정 문구 그대로(`HOST_PROVISION_LABEL` "(필수) …" · `REFUND_AGREE_LABEL` "주문내용과 …") — GUI 글자와 의도된 차이(운영 답 B76-2: "(필수)"를 남긴다).
 * 전체 동의 줄은 체크만 — ⌄ 없음(디자이너 Figma 코멘트 `2036079117` "전체동의에서 드롭다운 기능 빼기", 2026-12-06).
 *
 * 중개자 문장(legal-copy A-5)은 약관상 결제 화면에 늘 보여야 해 접히는 영역 밖 — 규정 줄 아래 회색 상자에 둔다(GUI는 규정 상자 끝).
 * 취소 기한은 한 줄 "{공연 시작 일시} 이전까지"(운영 답 B76-1, Backend #969)
 */
export function SaleInfoAgreements({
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
  const hostShown = c.agreementFields.hostProvision;
  const refundItems = refundPolicyItems(c.ticket.payType);
  const [open, setOpen] = useState({ host: false, refund: false });
  const hostBoxId = useId();
  const refundBoxId = useId();

  const [allAgreed, setAll] = useAllAgreed(c);

  return (
    <>
      {/* 전체 동의는 체크만(⌄ 없음 — 디자이너 코멘트 `2036079117`) */}
      <AgreementRow
        label={ALL_AGREE_LABEL}
        checkbox={(label) => (
          <Checkbox
            checked={allAgreed}
            onCheckedChange={setAll}
            disabled={c.locked}
            label={label}
          />
        )}
      />

      {hostShown && (
        <Controller
          control={c.form.control}
          name="hostProvisionAgreed"
          render={({ field, fieldState }) => (
            <AgreementRow
              label={HOST_PROVISION_LABEL}
              checkbox={(label, errorId) => (
                <Checkbox
                  ref={field.ref}
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  onBlur={field.onBlur}
                  disabled={c.locked}
                  aria-invalid={fieldState.error ? true : undefined}
                  aria-describedby={fieldState.error ? errorId : undefined}
                  label={label}
                />
              )}
              error={fieldState.error?.message}
              expand={{
                label: '호스트에게 개인정보 제공 동의 내용',
                open: open.host,
                controls: hostBoxId,
                onOpenChange: (next) => setOpen((o) => ({ ...o, host: next })),
              }}
            />
          )}
        />
      )}
      {/* 닫히면 그리지 않는다(회색 상자가 display:flex라 hidden 속성이 안 먹는다) */}
      {hostShown && open.host && (
        <div id={hostBoxId} className={grayBox}>
          <ol className={bodyList}>
            {hostProvisionItems(eventName, c.ticket.payType === 'DUDOONG').map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ol>
        </div>
      )}

      <Controller
        control={c.form.control}
        name="agreeRefundPolicy"
        render={({ field, fieldState }) => (
          <AgreementRow
            label={REFUND_AGREE_LABEL}
            checkbox={(label, errorId) => (
              <Checkbox
                ref={field.ref}
                checked={field.value}
                onCheckedChange={field.onChange}
                onBlur={field.onBlur}
                disabled={c.locked}
                aria-invalid={fieldState.error ? true : undefined}
                aria-describedby={fieldState.error ? errorId : undefined}
                label={label}
              />
            )}
            error={fieldState.error?.message}
            expand={
              refundItems
                ? {
                    label: 'DUDOONG 구매 및 환불/취소 규정 내용',
                    open: open.refund,
                    controls: refundBoxId,
                    onOpenChange: (next) => setOpen((o) => ({ ...o, refund: next })),
                  }
                : undefined
            }
          />
        )}
      />
      {refundItems && open.refund && (
        <div id={refundBoxId} className={`${grayBox} ${s.boxHead}`}>
          <RefundDeadline startAt={eventStartAt} />
          <RefundPolicyList items={refundItems} />
        </div>
      )}
      {/* 두둥티켓 고지 · 중개자 문장(A-5) · 링크 — 접어도 보인다. 펼치면 위 상자와 한 판으로 이어진다 */}
      <div className={`${grayBox} ${open.refund && refundItems ? s.boxTail : ''}`}>
        <DudoongNotice payType={c.ticket.payType} />
        <RefundPolicyNotice eventId={eventId} />
      </div>
    </>
  );
}

/**
 * 동의 한 줄 — 왼쪽 체크 20 + 8 + 글자(`Label/md` · 빨간 `*` 장식) · 오른쪽 ⌄ 24(펼침 단추). 체크와 펼침은 따로 누른다.
 * FIGMA-CUSTOM: DS list `second-radio` `drop down/up`(`2251:12608` 등 — 체크 왼쪽 + 오른쪽 ⌄)은 코드 `InfoRow`·`Accordion`에 없는 조합이라
 * 화면 css로 그렸다(공용 수정은 `ready-fix-ds-1206` 몫 — 그쪽 변형이 생기면 바꾼다)
 */
function AgreementRow({
  label,
  checkbox,
  error,
  expand,
}: {
  label: string;
  checkbox: (label: ReactNode, errorId: string) => ReactNode;
  error?: string;
  /** ⌄ 펼침 — 넷이 한 묶음. 없으면 펼칠 내용이 없다(⌄ 없음 — 전체 동의 줄) */
  expand?: {
    /** ⌄ 단추 이름 — 동의 문구와 따로(GUI 줄 이름). 동의 문구는 확정 문구라 길다 */
    label: string;
    open: boolean;
    controls: string;
    onOpenChange: (open: boolean) => void;
  };
}) {
  const errorId = useId();
  return (
    <>
      <div className={`${s.row} ${collapseTopLine}`}>
        {checkbox(
          <span className={s.label}>
            {label}
            <span aria-hidden className={s.requiredMark}>
              *
            </span>
          </span>,
          errorId,
        )}
        {expand && (
          <button
            type="button"
            className={s.toggle}
            aria-expanded={expand.open}
            // 닫히면 내용을 그리지 않으므로 열려 있을 때만 잇는다
            aria-controls={expand.open ? expand.controls : undefined}
            aria-label={expand.label}
            onClick={() => expand.onOpenChange(!expand.open)}
            data-state={expand.open ? 'open' : 'closed'}
          >
            <Icon name="chevron-down" />
          </button>
        )}
      </div>
      {error && (
        <div className={s.errorRow}>
          <Txt typography="labelSm" color={colors.textDangerLabel}>
            <span role="alert" id={errorId}>
              {error}
            </span>
          </Txt>
        </div>
      )}
    </>
  );
}
