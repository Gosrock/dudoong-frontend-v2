'use client';

import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useRef, useState } from 'react';

import { handleError, handlersFrom } from '@/api/handle-error';
import { updateTicketOptionMutation } from '@/api/option/mutations';
import { ticketItemsManageQuery } from '@/api/ticket-item/queries';
import { invalidateEventStatus } from '@/features/hosting/shared/model/event-cache';
import { EVENT_ENDED_MESSAGE } from '@/features/hosting/shared/model/event-scope';
import {
  applyUpdatedOption,
  invalidateTickets,
} from '@/features/hosting/shared/model/ticket-cache';
import { useEventScope } from '@/features/hosting/shared/model/useEventScope';

import {
  hasOptionFormErrors,
  initialOptionFormValues,
  OPTION_FIELD_ERRORS,
  optionFormValuesOf,
  toUpdateOptionBody,
  validateOptionForm,
} from './option-form';
import { isTicketLocked } from './ticket-rules';
import { useOptionForm } from './useOptionForm';

/** 옵션 상세 오류 문구(patterns §24 P12 — 잠정) */
export const OPTION_EDITOR_ERRORS = {
  Option_Group_400_5: '판매되었거나 승인 대기 주문이 있는 티켓의 옵션은 이름·설명만 고칠 수 있어요',
  Option_Group_404_1: '옵션을 찾을 수 없어요. 목록을 다시 불러왔어요',
  Event_400_17: EVENT_ENDED_MESSAGE,
} as const;

/**
 * 티켓 옵션 상세 · 수정(P10/O-7 — 백엔드 #1059, Frontend #579, plan P12). 값·동작만 돌려준다(plan §0). 옵션은 T-1의 그 티켓에서 읽는다.
 * 삭제(O-8)는 `useTicketOptions.remove`.
 *
 * - **응답 형식은 읽기 전용**(`type` — 수정 본문에 없다, 서버가 막는다). 객관식(v1) 옵션도 보여 주기만 한다
 * - 잠긴 티켓(판매 · 승인 대기)의 옵션은 이름·설명만(`priceLocked`)
 * - 폼: RHF(`useOptionForm` — 칸별 서버 에러). **연 때의 옵션 값으로 시작한다** — 열 때마다 새로 마운트한다(부르는 쪽 `key`).
 *   저장하면 서버가 옵션을 나눠 `optionId`가 바뀔 수 있어(T-1을 다시 읽는다) 연 때의 옵션을 들고 있는다 — 닫히는 동안 "찾을 수 없어요"가
 *   보이지 않게
 * - 설명은 필수, 50자는 바뀐 때만 검사(v1의 긴 설명은 그대로 둘 수 있다)
 * - 에러: `Option_Group_400_6` 설명 · `400_3`·`Item_Option_Group_400_4` 추가금 → 칸 오류(`setError('root.<칸>')`), `Option_Group_400_5` 잠김 ·
 *   404 → 안내 + 티켓 목록 다시 읽기, `Event_400_17` → 안내 + GE-3 다시 읽기(읽기 전용으로 — A2). 그 밖은 공용 토스트(handleError)
 */
export function useOptionEditor(eventId: string, ticketItemId: number, optionId: number) {
  const queryClient = useQueryClient();
  const scope = useEventScope(eventId);
  const { data: tickets } = useSuspenseQuery(ticketItemsManageQuery(eventId));
  const ticket = tickets.find((t) => t.ticketItemId === ticketItemId) ?? null;
  const current = ticket?.options.find((o) => o.optionId === optionId) ?? null;
  const [opened] = useState(current);
  const option = current ?? opened;

  // 목록에서 사라진 옵션(그새 삭제)은 고치지 않는다
  const canEdit = scope.canEdit && current !== null;
  const locked = ticket !== null && isTicketLocked(ticket);
  const yesNo = option?.type === 'YES_NO';
  const freeTicket = ticket?.payType === 'FREE';

  const [error, setError] = useState<string | null>(null);
  const inflight = useRef(false);

  const fields = useOptionForm(
    (v, base) => validateOptionForm(v, { base, freeTicket }),
    { fields: canEdit, price: !locked && yesNo },
    () => (opened ? optionFormValuesOf(opened) : initialOptionFormValues()),
  );
  const { form, base, dirtyKeys } = fields;

  const show =
    (code: keyof typeof OPTION_EDITOR_ERRORS, reload = invalidateTickets) =>
    () => {
      setError(OPTION_EDITOR_ERRORS[code]);
      void reload(queryClient, eventId);
    };
  const codes = {
    ...handlersFrom(OPTION_FIELD_ERRORS, ({ field, message }) =>
      fields.setServerError(field, message),
    ),
    Option_Group_400_5: show('Option_Group_400_5'),
    Option_Group_404_1: show('Option_Group_404_1'),
    Event_400_17: show('Event_400_17', invalidateEventStatus),
  };

  const updateMutation = useMutation({
    ...updateTicketOptionMutation(eventId),
    onSuccess: (saved) => applyUpdatedOption(queryClient, eventId, saved),
  });

  const values = fields.api.values;
  const body = toUpdateOptionBody(base, values, { locked, yesNo }, dirtyKeys);
  const busy = updateMutation.isPending;
  // 칸 오류가 있어도 누를 수 있다 — 누르면 `handleSubmit`이 요청 없이 이유를 보인다(전수 리뷰 5-3과 같은 꼴)
  const canSave = canEdit && !busy && (body !== null || hasOptionFormErrors(fields.api.errors));

  const save = async () => {
    let saved = false;
    await form.handleSubmit(async () => {
      if (!canSave || !body || inflight.current) return;
      inflight.current = true;
      setError(null);
      try {
        await updateMutation.mutateAsync({ ticketItemId, optionId, body });
        saved = true;
      } catch (e) {
        handleError(e, codes);
      } finally {
        inflight.current = false;
      }
    })();
    // `handleSubmit`이 끝난 뒤에 저장한 값을 새 기준으로 — 그래야 `isSubmitted`(칸 오류 표시)도 풀린다
    if (saved) form.reset(form.getValues());
    return saved;
  };

  return {
    /** 연 때부터 이 티켓에 없는 옵션 */
    missing: option === null,
    option,
    canEdit,
    /** 옵션 칸(값 · 바꾸기 · 칸 오류 · 서버 오류 · attempted) */
    fields: fields.api,
    /** 응답 형식(읽기 전용) */
    type: option?.type ?? null,
    /** 잠긴 티켓의 옵션 — 추가금 칸 비활성 */
    priceLocked: locked,
    dirty: body !== null,
    /** 고친 값을 버리고 처음 값으로(수정 시트를 닫을 때 — GUI `944:2455` 닫기 확인 뒤) */
    reset: () => {
      form.reset();
      setError(null);
    },
    canSave,
    save,
    busy,
    error,
  };
}
