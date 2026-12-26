'use client';

import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useRef, useState } from 'react';

import { handleError, handlersFrom } from '@/api/handle-error';
import { addTicketOptionsMutation, deleteTicketOptionMutation } from '@/api/option/mutations';
import type { CreateOptionRequest } from '@/api/option/schema';
import { ticketItemsManageQuery } from '@/api/ticket-item/queries';
import { TICKET_OPTIONS_MAX } from '@/api/ticket-item/schema';
import { invalidateEventStatus } from '@/features/hosting/shared/model/event-cache';
import { EVENT_ENDED_MESSAGE } from '@/features/hosting/shared/model/event-scope';
import {
  applyTicketOptions,
  invalidateTickets,
} from '@/features/hosting/shared/model/ticket-cache';
import { useEventScope } from '@/features/hosting/shared/model/useEventScope';

import { optionPickRowsOf, remainingExamplesOf } from './example-options';
import {
  initialOptionFormValues,
  OPTION_FIELD_ERRORS,
  toCreateOptionBody,
  validateOptionForm,
} from './option-form';
import { canAttachMoreOptions, canChangeTicketOptions, isTicketLocked } from './ticket-rules';
import { useOptionForm } from './useOptionForm';

const LOCKED_MESSAGE = '판매되었거나 승인 대기 주문이 있는 티켓은 옵션을 바꿀 수 없어요';

/** 옵션 추가·삭제 오류 문구(patterns §24 P12 — 잠정) */
export const TICKET_OPTION_ERRORS = {
  /** O-6 잠긴 티켓 */
  Item_Option_Group_400_2: LOCKED_MESSAGE,
  /** O-8 잠긴 티켓 */
  Option_Group_400_2: LOCKED_MESSAGE,
  /** O-6 티켓당 10개 초과(그새 다른 멤버가 추가) */
  Item_Option_Group_400_5: `옵션은 티켓마다 ${TICKET_OPTIONS_MAX}개까지 추가할 수 있어요. 목록을 다시 불러왔어요`,
  Option_Group_404_1: '옵션을 찾을 수 없어요. 목록을 다시 불러왔어요',
  Ticket_Item_404_1: '티켓을 찾을 수 없어요. 목록을 다시 불러왔어요',
  Event_400_17: EVENT_ENDED_MESSAGE,
} as const;

/**
 * 옵션 삭제(O-8) 결과 — 성공 `true`, 표의 코드(안내 + 다시 읽은 화면이 답 — 잠김 · 없음 · 끝난 공연)는 `'reread'`, 그 밖 실패는 `false`.
 * 확인 창은 `false`에만 열린 채 둔다(patterns §6 확인 창 계약 — `useTicketList`의 `TicketActionResult`와 같은 규칙)
 */
export type TicketOptionsResult = boolean | 'reread';

/**
 * 한 티켓의 옵션(목록 카드 [티켓 옵션 추가] · 옵션 ✕ — GUI `767:50048`, plan P12). 티켓 단위 API(P10/O-6 · D10/O-8 — 백엔드 #1059,
 * Frontend #579)만 쓴다. 값·동작만 돌려준다(plan §0). 공연 스코프 레이아웃 안에서 쓴다.
 *
 * - 추가: 예시 질문 고르기(`addExamples`)와 새 옵션(`createOption`) 모두 O-6 한 번 — 전부 아니면 전무라 반쯤 된 상태가 없다
 * - 삭제(`remove`): 이 티켓에서만 지운다. 수정은 `useOptionEditor`(O-7)
 * - 잠긴 티켓(`isSold || hasPendingOrders`)은 추가·삭제를 하지 않는다(`canChange` false)
 * - 무료 티켓의 새 옵션은 추가금 0만 받는다. 티켓당 10개(`canAttachMore`)
 * - 새 옵션 칸은 RHF(`useOptionForm` — 칸별 서버 에러는 `setError('root.<칸>')`)
 * - 에러: 잠김 · 10개 초과 · 404 → 안내 + 티켓 목록 다시 읽기, `Event_400_17` → GE-3 다시 읽기(읽기 전용으로 — 코드 패턴 점검 A2),
 *   설명 · 추가금 → 새 옵션 칸 오류. 그 밖은 공용 토스트(handleError)
 */
export function useTicketOptions(eventId: string, ticketItemId: number) {
  const queryClient = useQueryClient();
  const scope = useEventScope(eventId);
  const { data: tickets } = useSuspenseQuery(ticketItemsManageQuery(eventId));
  const ticket = tickets.find((t) => t.ticketItemId === ticketItemId) ?? null;

  const [error, setError] = useState<string | null>(null);
  const inflight = useRef(false);

  const canChange = ticket !== null && canChangeTicketOptions(ticket, scope.canEdit);
  const canAttachMore = ticket !== null && canAttachMoreOptions(ticket);
  const freeTicket = ticket?.payType === 'FREE';
  const attached = ticket?.options ?? [];
  const examples = remainingExamplesOf(attached);
  const remainingSlots = Math.max(0, TICKET_OPTIONS_MAX - attached.length);
  const newOption = useOptionForm((v) => validateOptionForm(v, { freeTicket }), {
    fields: true,
    price: true,
  });

  const show =
    (code: keyof typeof TICKET_OPTION_ERRORS, reload = invalidateTickets) =>
    () => {
      setError(TICKET_OPTION_ERRORS[code]);
      void reload(queryClient, eventId);
    };
  /** 다시 읽은 화면이 답인 코드 */
  const rereadCodes = {
    Item_Option_Group_400_2: show('Item_Option_Group_400_2'),
    Option_Group_400_2: show('Option_Group_400_2'),
    Item_Option_Group_400_5: show('Item_Option_Group_400_5'),
    Option_Group_404_1: show('Option_Group_404_1'),
    Ticket_Item_404_1: show('Ticket_Item_404_1'),
    Event_400_17: show('Event_400_17', invalidateEventStatus),
  };

  const addMutation = useMutation({
    ...addTicketOptionsMutation(eventId),
    onSuccess: (t) => applyTicketOptions(queryClient, eventId, t),
  });
  const deleteMutation = useMutation({
    ...deleteTicketOptionMutation(eventId),
    onSuccess: (t) => applyTicketOptions(queryClient, eventId, t),
  });

  /** 옵션들을 이 티켓에 추가한다(O-6 한 번). 10개를 넘기면 보내지 않는다 */
  const add = async (options: CreateOptionRequest[]): Promise<boolean> => {
    if (!canChange || inflight.current) return false;
    if (options.length === 0 || options.length > remainingSlots) return false;
    inflight.current = true;
    setError(null);
    try {
      await addMutation.mutateAsync({ ticketItemId, body: { options } });
      return true;
    } catch (e) {
      handleError(e, {
        ...handlersFrom(OPTION_FIELD_ERRORS, ({ field, message }) =>
          newOption.setServerError(field, message),
        ),
        ...rereadCodes,
      });
      return false;
    } finally {
      inflight.current = false;
    }
  };

  /** 고른 예시 질문(이름)을 한 번에 추가한다(시트 "n개 추가하기" — GUI `931:1356`, #50). 이미 붙은 것은 뺀다 */
  const addExamples = (names: readonly string[]) =>
    add(examples.filter((o) => names.includes(o.name)));

  /** 새 옵션 칸의 값으로 추가한다 */
  const createOption = async (): Promise<boolean> => {
    let added = false;
    await newOption.form.handleSubmit(async (valid) => {
      added = await add([toCreateOptionBody(valid)]);
    })();
    // `handleSubmit`이 끝난 뒤에 비워야 `isSubmitted`(칸 오류 표시)도 풀린다
    if (added) newOption.form.reset(initialOptionFormValues());
    return added;
  };

  /**
   * 이 티켓에서 옵션을 지운다(O-8). 확인 창에서 부르므로 `TicketOptionsResult` — 그새 잠긴 티켓 등은 `'reread'`라 창이 닫히고
   * 카드의 안내 · 다시 읽은 목록이 보인다(창이 열린 채면 안내가 가려진다)
   */
  const remove = async (optionId: number): Promise<TicketOptionsResult> => {
    if (!canChange || inflight.current) return false;
    // 상세를 연 사이 다른 멤버가 지웠거나 나눠서 id가 바뀐 옵션 — 서버 404와 같은 답(창을 닫고 안내 + 다시 읽기)
    if (!attached.some((o) => o.optionId === optionId)) {
      rereadCodes.Option_Group_404_1();
      return 'reread';
    }
    inflight.current = true;
    setError(null);
    try {
      await deleteMutation.mutateAsync({ ticketItemId, optionId });
      return true;
    } catch (e) {
      let result: TicketOptionsResult = false;
      handleError(
        e,
        Object.fromEntries(
          Object.entries(rereadCodes).map(([code, handle]) => [
            code,
            () => {
              handle();
              result = 'reread';
            },
          ]),
        ),
      );
      return result;
    } finally {
      inflight.current = false;
    }
  };

  return {
    ticket,
    /** 추가·삭제를 할 수 있는지(쓰기 가능 + 잠기지 않은 티켓) */
    canChange,
    /** 공연은 쓸 수 있는데 티켓이 잠겨(판매 · 승인 대기) 추가·삭제를 못 하는지 */
    lockedOnly: ticket !== null && scope.canEdit && isTicketLocked(ticket),
    /** 붙은 옵션(id 순) */
    attached,
    /** 고를 수 있는 예시 질문(이미 붙은 것 제외) */
    examples,
    /** 추가 시트의 줄 — 붙은 옵션과 예시를 GUI 순서로 */
    pickRows: optionPickRowsOf(attached),
    canAttachMore,
    /** 더 추가할 수 있는 개수(티켓당 10개) */
    remainingSlots,
    addExamples,
    /** 새 옵션 칸(값 · 바꾸기 · 칸 오류 · 서버 오류 · attempted) */
    newOption: {
      ...newOption.api,
      /** 입력이 있는지(닫기 확인 — GUI `940:8060`) — `formState.isDirty` */
      dirty: newOption.isDirty,
      /** 처음 값으로(시트를 닫거나 고르기로 돌아갈 때) */
      reset: () => newOption.form.reset(initialOptionFormValues()),
    },
    createOption,
    remove,
    pending: addMutation.isPending || deleteMutation.isPending,
    /** 안내 — 서버가 거절한 이유, 없으면 추가하는 사이 더는 바꿀 수 없게 된 이유(시트가 말없이 멈춘 것처럼 보이지 않게) */
    error,
    blockedMessage:
      canChange || ticket === null ? null : scope.canEdit ? LOCKED_MESSAGE : scope.readOnlyMessage,
    dismissError: () => setError(null),
  };
}
