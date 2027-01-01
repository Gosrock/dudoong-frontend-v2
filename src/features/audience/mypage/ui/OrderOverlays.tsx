'use client';

import { useQuery } from '@tanstack/react-query';
import { overlay } from 'overlay-kit';
import { type FormEvent, useEffect, useId, useState } from 'react';

import { banksQuery } from '@/api/bank/queries';
import type { RefundPolicy } from '@/api/shared/common-schema';
import { queryStatus } from '@/api/shared/query-status';
import {
  ContactIcons,
  HOST_CONTACTS_SHEET,
  HostContactsProfile,
} from '@/features/shared/host-home/ui/HostContactsSheet';
import { RefundPolicyText } from '@/features/shared/refund-policy/RefundPolicyText';
import { ResponsiveOverlay } from '@/ui/components/BottomSheet/ResponsiveOverlay';
import { Button } from '@/ui/components/Button/Button';
import { Dropdown } from '@/ui/components/Dropdown/Dropdown';
import { Input } from '@/ui/components/Input/Input';
import { Popup } from '@/ui/components/Popup/Popup';
import { toast } from '@/ui/components/Toast/Toast';
import { Flex } from '@/ui/primitives/Flex';
import { Txt } from '@/ui/primitives/Txt';

import type {
  RefundAccountFieldErrors,
  RefundAccountFormValues,
} from '../model/refund-account-form';
import { useCancelOrder, useRefundAccount } from '../model/useOrderDetail';
import { useOrderHostContacts } from '../model/useOrderHostContacts';
import * as p from './OrderDetail.css';

/** 환불 계좌 칸 길이(plan P9 — 예금주 20자 · 계좌번호 30자, 서버 P11/O-5와 같다) */
const ACCOUNT_HOLDER_MAX = 20;
const ACCOUNT_NUMBER_MAX = 30;

/** 취소 확인 문구 — legal-copy A-9(두둥) · A-10(무료). 빼거나 바꾸지 않는다. A-9 본문 둘째 문장은 운영 확정본(B28 · 백엔드 #928), 제목은 B42 · 백엔드 #938(2026-11-06). 취소 버튼은 둘 다 [주문 취소하기](사용자 결정 2027-01-01 — v1 [확인했어요, 취소할게요] · [취소할래요]) */
export const CANCEL_COPY = {
  paidTitle: '취소하면 입력한 계좌로 호스트가 환불해요',
  paidBody:
    '두둥티켓은 호스트 계좌로 입금한 티켓이라 자동으로 환불되지 않아요. 취소할 때 입력한 환불 계좌로 호스트가 환불합니다. 환불이 늦어지면 호스트에게 연락해 주세요. 호스트가 공연 상세에 별도 환불 기준을 안내했다면, 직접 취소할 때는 그 기준에 따라 환불이 제한될 수 있어요.',
  paidContacts: '호스트 연락처 확인하기',
  paidConfirm: '주문 취소하기',
  freeTitle: '예매를 취소할까요?',
  freeBody: '언제든 다시 예매할 수 있어요.',
  freeConfirm: '주문 취소하기',
  no: '아니요',
} as const;

/** 취소 성공 토스트 — legal-copy A-11. 두둥 문구 뒷부분은 운영 확정본(B28 · 백엔드 #928) */
export const CANCEL_TOAST = {
  refundRequested:
    '예매가 취소되었어요. 취소할 때 입력한 환불 계좌로 호스트가 환불합니다. 환불이 늦어지면 호스트에게 연락해 주세요.',
  canceled: '티켓이 정상적으로 취소되었습니다.',
} as const;

// ─── 환불 계좌 폼 ───

/**
 * 환불 계좌 칸 세 개 — 은행(서버 목록 `GET /api/v2/banks`에서 고름, `bankCode`) · 예금주 · 계좌번호. GUI·와이어에 환불 계좌 화면이 없어
 * DS `Dropdown`·`Input`만으로 만들었다(Figma 코멘트 — 디자인 없음). 제출 버튼은 시트 footer에 두고 `form` 속성으로 묶는다.
 */
export function RefundAccountFields({
  formId,
  defaults,
  errors,
  onSubmit,
}: {
  formId: string;
  defaults: RefundAccountFormValues;
  errors: RefundAccountFieldErrors;
  onSubmit: (values: RefundAccountFormValues) => void;
}) {
  const banks = useQuery(banksQuery());
  const [values, setValues] = useState(defaults);
  const set = (k: keyof RefundAccountFormValues) => (v: string) =>
    setValues((prev) => ({ ...prev, [k]: v }));
  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit(values);
  };
  return (
    <form id={formId} onSubmit={submit} aria-label="환불 계좌" noValidate>
      <Flex direction="column" gap={4}>
        <Dropdown
          label="은행"
          required
          placeholder={banks.isPending ? '은행 목록을 불러오는 중' : '은행 선택'}
          options={(banks.data ?? []).map((b) => ({ value: b.code, label: b.name }))}
          value={values.bankCode}
          onValueChange={set('bankCode')}
          error={
            errors.bankCode ??
            (queryStatus(banks) === 'error' ? '은행 목록을 불러오지 못했어요' : undefined)
          }
        />
        <Input
          label="예금주"
          required
          autoComplete="off"
          value={values.accountHolder}
          maxLength={ACCOUNT_HOLDER_MAX}
          onChange={(e) => set('accountHolder')(e.target.value)}
          error={errors.accountHolder}
        />
        <Input
          label="계좌번호"
          required
          autoComplete="off"
          inputMode="numeric"
          placeholder="숫자와 - 만 입력"
          value={values.accountNumber}
          maxLength={ACCOUNT_NUMBER_MAX}
          onChange={(e) => set('accountNumber')(e.target.value)}
          error={errors.accountNumber}
        />
      </Flex>
    </form>
  );
}

const EMPTY_ACCOUNT: RefundAccountFormValues = {
  bankCode: '',
  accountHolder: '',
  accountNumber: '',
};

// ─── 환불 계좌 입력 · 수정 시트 ───

/** [계좌 입력]·[계좌 수정] → P11/O-5. 입구는 화면이 `canEditRefundAccount`로만 연다. 저장하면 닫고 토스트 */
export function openRefundAccountSheet(orderUuid: string, mode: 'input' | 'edit') {
  overlay.open(({ isOpen, close, unmount }) => (
    <RefundAccountSheet
      orderUuid={orderUuid}
      mode={mode}
      open={isOpen}
      onClose={close}
      onExited={unmount}
    />
  ));
}

function RefundAccountSheet({
  orderUuid,
  mode,
  open,
  onClose,
  onExited,
}: {
  orderUuid: string;
  mode: 'input' | 'edit';
  open: boolean;
  onClose: () => void;
  onExited: () => void;
}) {
  const r = useRefundAccount(orderUuid);
  const formId = useId();
  useEffect(() => {
    if (!r.saved) return;
    toast('환불 계좌를 저장했어요', { id: 'order:refund-account' });
    onClose();
  }, [r.saved, onClose]);
  useEffect(() => {
    if (r.stale) onClose();
  }, [r.stale, onClose]);
  return (
    <ResponsiveOverlay
      open={open}
      onOpenChange={(o) => !o && !r.pending && onClose()}
      onExited={onExited}
      dismissible={!r.pending}
      title={mode === 'input' ? '환불 계좌 입력' : '환불 계좌 수정'}
      description={
        mode === 'edit'
          ? '보안을 위해 계좌번호는 다시 입력해 주세요.'
          : '환불받을 계좌를 입력해 주세요. 입력하신 계좌로 호스트가 환불해요.'
      }
      footer={
        <Button type="submit" form={formId} size="lg" fullWidth loading={r.pending}>
          저장
        </Button>
      }
    >
      <Flex direction="column" gap={4}>
        <RefundAccountFields
          formId={formId}
          defaults={r.defaults}
          errors={r.fieldErrors}
          onSubmit={(values) => void r.submit(values)}
        />
      </Flex>
    </ResponsiveOverlay>
  );
}

// ─── 주문 취소 ───

/**
 * [주문취소] → 유료(두둥)는 A-9 안내 + 환불 계좌 칸이 같이 있는 시트(유료 취소는 계좌가 있어야 요청된다 — `Order_400_25`),
 * 무료는 A-10 확인 팝업. 성공하면 닫고 A-11 토스트. 실패는 서버 문구 토스트.
 * 노출은 화면이 `canCancel`(`useOrderDetail().cancel.kind === 'cancel'`)로만 정한다.
 * 확인 창 계약(patterns §6)의 `openConfirm`을 쓰지 않는다 — 환불 계좌 칸 오류를 시트 안에 보여야 하는데 EasyOverlay `content`는 열 때 고정된
 * 노드라 훅 상태를 받지 못한다. 닫힘 규칙은 같다: 성공 · 이미 바뀐 주문이면 닫히고, 그 밖 실패면 열린 채.
 * `refundPolicy`는 주문할 때의 기준(#848) — 없으면(null) 그 상자를 그리지 않는다. 무료 주문은 서버가 늘 null이다
 */
export function openCancelOrder({
  orderUuid,
  eventId,
  paid,
  refundPolicy,
}: {
  orderUuid: string;
  eventId: number;
  paid: boolean;
  refundPolicy: RefundPolicy | null;
}) {
  overlay.open(({ isOpen, close, unmount }) =>
    paid ? (
      <PaidCancelSheet
        orderUuid={orderUuid}
        eventId={eventId}
        refundPolicy={refundPolicy}
        open={isOpen}
        onClose={close}
        onExited={unmount}
      />
    ) : (
      <FreeCancelPopup orderUuid={orderUuid} open={isOpen} onClose={close} onExited={unmount} />
    ),
  );
}

type CancelProps = { orderUuid: string; open: boolean; onClose: () => void; onExited: () => void };

function useCloseOnResult(
  { result, stale }: Pick<ReturnType<typeof useCancelOrder>, 'result' | 'stale'>,
  onClose: () => void,
) {
  // 취소할 수 없게 된 주문 — 이유는 훅이 토스트로 알렸다
  useEffect(() => {
    if (stale) onClose();
  }, [stale, onClose]);
  useEffect(() => {
    if (!result) return;
    toast(result === 'refundRequested' ? CANCEL_TOAST.refundRequested : CANCEL_TOAST.canceled, {
      id: 'order:cancel',
    });
    onClose();
  }, [result, onClose]);
}

function FreeCancelPopup({ orderUuid, open, onClose, onExited }: CancelProps) {
  const c = useCancelOrder(orderUuid);
  useCloseOnResult(c, onClose);
  return (
    <Popup
      open={open}
      onOpenChange={(o) => !o && !c.pending && onClose()}
      onExited={onExited}
      title={CANCEL_COPY.freeTitle}
      description={CANCEL_COPY.freeBody}
      confirmLabel={CANCEL_COPY.freeConfirm}
      intent="delete"
      cancelLabel={CANCEL_COPY.no}
      loading={c.pending}
      onConfirm={() => void c.cancel()}
    />
  );
}

function PaidCancelSheet({
  orderUuid,
  eventId,
  refundPolicy,
  open,
  onClose,
  onExited,
}: CancelProps & { eventId: number; refundPolicy: RefundPolicy | null }) {
  const c = useCancelOrder(orderUuid);
  const formId = useId();
  const [showContacts, setShowContacts] = useState(false);
  const contacts = useOrderHostContacts(eventId, { open: showContacts });
  useCloseOnResult(c, onClose);
  return (
    <ResponsiveOverlay
      open={open}
      onOpenChange={(o) => !o && !c.pending && onClose()}
      onExited={onExited}
      dismissible={!c.pending}
      title={CANCEL_COPY.paidTitle}
      description={CANCEL_COPY.paidBody}
      footer={
        <Flex gap={2} fullWidth>
          <Button variant="secondary" size="lg" fullWidth disabled={c.pending} onClick={onClose}>
            {CANCEL_COPY.no}
          </Button>
          <Button type="submit" form={formId} size="lg" fullWidth loading={c.pending}>
            {CANCEL_COPY.paidConfirm}
          </Button>
        </Flex>
      }
    >
      <Flex direction="column" gap={5}>
        {refundPolicy && (
          <Flex as="section" direction="column" gap={2} aria-label="주문할 때의 취소·환불 기준">
            <Txt typography="labelMd">주문할 때의 취소·환불 기준</Txt>
            <div className={p.policyBox}>
              <RefundPolicyText policy={refundPolicy} />
            </div>
          </Flex>
        )}
        {/* A-9 [호스트 연락처 확인하기] — v1은 공연 상세로 이동했다. 오버레이 안 이동을 피하려고 같은 시트 안에 연락처를 펼친다(🤖) */}
        <Flex direction="column" gap={3}>
          <span>
            <Button
              variant="secondary"
              size="sm"
              aria-expanded={showContacts}
              onClick={() => setShowContacts((v) => !v)}
            >
              {CANCEL_COPY.paidContacts}
            </Button>
          </span>
          {/* 호스트 연락처 시트와 같은 아이콘 줄. 적던 계좌를 잃지 않게 호스트 홈으로 나가는 아이콘은 두지 않는다(🤖) */}
          {showContacts && <ContactIcons contacts={contacts} align="start" />}
        </Flex>
        {/* 계좌 칸 위 임시 안내 줄(#105)은 A-9 확정본(B28)과 겹쳐 뺐다(백엔드 #928 — 빼도 된다) */}
        <Txt typography="labelMd">환불받을 계좌</Txt>
        <RefundAccountFields
          formId={formId}
          defaults={EMPTY_ACCOUNT}
          errors={c.fieldErrors}
          onSubmit={(values) => void c.cancel(values)}
        />
      </Flex>
    </ResponsiveOverlay>
  );
}

// ─── 호스트 문의 ───

/**
 * 주문상세 [호스트 문의] — 공연 상세 [문의하기] · 호스트 홈 [⋯]과 같은 시트(사용자 결정 2027-01-01). GP-3을 쿠키와 함께 시트를 열 때 한 번 읽는다
 * (`useOrderHostContacts` — 공개 GP-3은 부르지 않는다, patterns §20). 와이어 거절 사유 박스의 말풍선 버튼(`128:2583`)도 이 시트를 연다.
 */
export function openHostInquiry(eventId: number) {
  overlay.open(({ isOpen, close, unmount }) => (
    <ResponsiveOverlay
      {...HOST_CONTACTS_SHEET}
      open={isOpen}
      onOpenChange={(o) => !o && close()}
      onExited={unmount}
    >
      <HostInquiryBody eventId={eventId} />
    </ResponsiveOverlay>
  ));
}

function HostInquiryBody({ eventId }: { eventId: number }) {
  const contacts = useOrderHostContacts(eventId, { open: true });
  return <HostContactsProfile host={contacts.host} contacts={contacts} />;
}
