import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { type ReactNode, Suspense } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { resetHostMockState } from '@/api/__mocks__/host.handlers';
import { resetHostingStore } from '@/api/__mocks__/hosting.handlers';
import { hostingTicketSets, TICKET_ERROR_REASONS } from '@/api/__mocks__/hosting-ticket.handlers';
import { server } from '@/api/__mocks__/server';
import { saveTicket, setTicketSold, storedTicket } from '@/api/__mocks__/ticket-store';
import { addTicketOptionsMutation } from '@/api/option/mutations';
import { UpdateOptionRequestSchema } from '@/api/option/schema';
import { eventTicketItemsQuery, ticketItemsManageQuery } from '@/api/ticket-item/queries';
import { errorToast, expectErrorToast } from '@/test/error-toast';
import { installLoggedInFetch } from '@/test/login-fetch';
import { holdResponse } from '@/test/lost-response';
import { createTestQueryClient } from '@/test/render';
import { recordRequests } from '@/test/requests';

import { EXAMPLE_OPTIONS } from './example-options';
import { useOptionEditor } from './useOptionEditor';
import { useTicketOptions } from './useTicketOptions';

let restore: () => void;
beforeEach(() => {
  resetHostMockState();
  resetHostingStore();
  restore = installLoggedInFetch();
});
afterEach(() => {
  vi.restoreAllMocks();
  restore();
  resetHostMockState();
  resetHostingStore();
});

function wrap() {
  const queryClient = createTestQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <Suspense fallback="불러오는 중">{children}</Suspense>
    </QueryClientProvider>
  );
  return { queryClient, wrapper };
}
function setupOptions(eventId: string, ticketItemId: number) {
  const { queryClient, wrapper } = wrap();
  return {
    ...renderHook(() => useTicketOptions(eventId, ticketItemId), { wrapper }),
    queryClient,
  };
}
function setupEditor(eventId: string, ticketItemId: number, optionId: number) {
  const { queryClient, wrapper } = wrap();
  return {
    ...renderHook(() => useOptionEditor(eventId, ticketItemId, optionId), { wrapper }),
    queryClient,
  };
}
const writes = async (sent: ReturnType<typeof recordRequests>) =>
  (await sent.list()).filter((r) => r.method !== 'GET');
const loaded = (result: { current: unknown }) =>
  waitFor(() => expect(result.current).not.toBeNull());

const [STUDENT_NO, DEPOSITOR, REFUND_ACCOUNT, TEAM, AFTER_PARTY] = EXAMPLE_OPTIONS;
const BEFORE_TEAM = [STUDENT_NO!.name, DEPOSITOR!.name, REFUND_ACCOUNT!.name];
const OPTIONS_503 = '/api/v2/events/101/ticket-items/503/options';
const names = (list: { name: string | null }[]) => list.map((o) => o.name);

describe('티켓 옵션 — 예시 질문 추가(P10/O-6)', () => {
  it('고른 것을 POST 한 번으로 추가 → 목록 반영 · GP-5 무효화, 추가한 예시는 선택지에서 빠진다', async () => {
    const { result, queryClient } = setupOptions('101', 503);
    await loaded(result);
    expect(result.current.canChange).toBe(true);
    expect(names(result.current.examples)).toEqual(names([...EXAMPLE_OPTIONS]));
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    const sent = recordRequests();
    expect(await act(() => result.current.addExamples([TEAM!.name, AFTER_PARTY!.name]))).toBe(true);
    expect((await writes(sent)).map((r) => [r.method, r.path, r.body])).toEqual([
      ['POST', OPTIONS_503, { options: [TEAM, AFTER_PARTY] }],
    ]);
    await waitFor(() =>
      expect(names(result.current.attached)).toEqual([TEAM!.name, AFTER_PARTY!.name]),
    );
    expect(result.current.attached[0]!.description).toBe(TEAM!.description);
    expect(names(result.current.examples)).toEqual(BEFORE_TEAM);
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: eventTicketItemsQuery('101').queryKey,
      exact: true,
    });
  });

  it('잠긴 티켓(501)은 추가 · 삭제를 하지 않는다', async () => {
    const { result } = setupOptions('101', 501);
    await loaded(result);
    expect(result.current.canChange).toBe(false);
    const sent = recordRequests();
    expect(await act(() => result.current.addExamples([TEAM!.name]))).toBe(false);
    expect(await act(() => result.current.remove(701))).toBe(false);
    expect(await writes(sent)).toEqual([]);
  });

  it.each(['Item_Option_Group_400_2', 'Item_Option_Group_400_5', 'Ticket_Item_404_1'] as const)(
    '%s → 안내 + 티켓 목록 다시 읽기, 실패(false)',
    async (code) => {
      server.use(...hostingTicketSets.addOptionsFails(101, code));
      const { result, queryClient } = setupOptions('101', 503);
      await loaded(result);
      const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
      expect(await act(() => result.current.addExamples([TEAM!.name]))).toBe(false);
      expectErrorToast(code, TICKET_ERROR_REASONS[code]);
      expect(invalidate).toHaveBeenCalledWith({
        queryKey: ticketItemsManageQuery('101').queryKey,
        exact: true,
      });
    },
  );
});

describe('티켓 옵션 — 삭제(D10/O-8)', () => {
  const withOption = async () => {
    const setup = setupOptions('101', 503);
    await loaded(setup.result);
    await act(() => setup.result.current.addExamples([TEAM!.name]));
    await waitFor(() => expect(setup.result.current.attached).toHaveLength(1));
    return { ...setup, optionId: setup.result.current.attached[0]!.optionId };
  };

  it('이 티켓의 옵션을 DELETE → 목록에서 빠지고 예시로 다시 고를 수 있다', async () => {
    const { result, optionId } = await withOption();
    // 고르지 않은 예시는 남아 있다
    expect(names(result.current.examples)).toEqual([...BEFORE_TEAM, AFTER_PARTY!.name]);
    const sent = recordRequests();
    expect(await act(() => result.current.remove(optionId))).toBe(true);
    expect((await writes(sent)).map((r) => [r.method, r.path])).toEqual([
      ['DELETE', `${OPTIONS_503}/${optionId}`],
    ]);
    await waitFor(() => expect(result.current.attached).toEqual([]));
    expect(names(result.current.examples)).toContain(TEAM!.name);
  });

  it.each(['Option_Group_400_2', 'Option_Group_404_1'] as const)(
    "%s이면 'reread' — 안내 + 목록 다시 읽기, 확인 창은 닫힌다(patterns §6)",
    async (code) => {
      const { result, queryClient, optionId } = await withOption();
      server.use(...hostingTicketSets.deleteOptionFails(101, code));
      const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
      expect(await act(() => result.current.remove(optionId))).toBe('reread');
      expectErrorToast(code, TICKET_ERROR_REASONS[code]);
      expect(invalidate).toHaveBeenCalled();
    },
  );

  it("상세를 연 사이 목록에서 사라진 옵션이면 보내지 않고 'reread' — 안내 + 다시 읽기(#588 리뷰)", async () => {
    const { result, queryClient } = await withOption();
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    const sent = recordRequests();
    expect(await act(() => result.current.remove(999_999))).toBe('reread');
    expect(errorToast).toHaveBeenLastCalledWith(
      '옵션을 찾을 수 없어요. 목록을 다시 불러왔어요',
      'mutation:Option_Group_404_1',
    );
    expect(invalidate).toHaveBeenCalled();
    expect(await writes(sent)).toEqual([]);
  });

  it('다시 읽어도 답이 아닌 실패(5xx)면 false — 확인 창은 열린 채', async () => {
    const { result, optionId } = await withOption();
    server.use(...hostingTicketSets.deleteOptionFails(101, 'serverError'));
    expect(await act(() => result.current.remove(optionId))).toBe(false);
  });
});

describe('새 옵션 — 만들기(O-6)', () => {
  const fill = (
    result: ReturnType<typeof setupOptions>['result'],
    name: string,
    description: string,
  ) =>
    act(() => {
      result.current.newOption.set.name(name);
      result.current.newOption.set.description(description);
    });

  it('한 번 호출로 이 티켓에 추가하고 칸을 비운다', async () => {
    const { result } = setupOptions('101', 503);
    await loaded(result);
    fill(result, '응원 문구', '짧게 적어 주세요');
    const sent = recordRequests();
    expect(await act(() => result.current.createOption())).toBe(true);
    expect((await writes(sent)).map((r) => [r.method, r.path, r.body])).toEqual([
      [
        'POST',
        OPTIONS_503,
        { options: [{ name: '응원 문구', description: '짧게 적어 주세요', type: 'SUBJECTIVE' }] },
      ],
    ]);
    await waitFor(() => expect(names(result.current.attached)).toEqual(['응원 문구']));
    expect(result.current.newOption.values.name).toBe('');
    expect(result.current.newOption.attempted).toBe(false);
  });

  it('실패(5xx)하면 아무것도 추가되지 않고 입력이 남아 다시 누를 수 있다', async () => {
    server.use(...hostingTicketSets.addOptionsFails(101, 'serverError'));
    const { result } = setupOptions('101', 503);
    await loaded(result);
    fill(result, '뒤풀이', '참석하나요?');
    expect(await act(() => result.current.createOption())).toBe(false);
    expect(result.current.newOption.values.name).toBe('뒤풀이');
    expect(result.current.attached).toEqual([]);
    server.resetHandlers();
    expect(await act(() => result.current.createOption())).toBe(true);
    await waitFor(() => expect(names(result.current.attached)).toEqual(['뒤풀이']));
  });

  it('서버의 설명 오류(Option_Group_400_6)는 설명 칸에 붙는다', async () => {
    server.use(...hostingTicketSets.addOptionsFails(101, 'Option_Group_400_6'));
    const { result } = setupOptions('101', 503);
    await loaded(result);
    fill(result, 'a', 'b');
    expect(await act(() => result.current.createOption())).toBe(false);
    expect(result.current.newOption.serverErrors.description).toEqual(expect.any(String));
  });

  it('설명 50자 초과는 칸 오류 — 요청하지 않는다', async () => {
    const { result } = setupOptions('101', 503);
    await loaded(result);
    fill(result, 'a', '가'.repeat(51));
    expect(result.current.newOption.errors.description).toEqual(expect.any(String));
    const sent = recordRequests();
    expect(await act(() => result.current.createOption())).toBe(false);
    expect(await writes(sent)).toEqual([]);
  });

  it('무료 티켓의 새 옵션은 추가금이 있으면 막는다', async () => {
    const { result } = setupOptions('101', 503);
    await loaded(result);
    fill(result, '뒤풀이', '참석?');
    act(() => {
      result.current.newOption.set.type('YES_NO');
      result.current.newOption.set.yesAdditionalPrice('5000');
    });
    expect(result.current.newOption.errors.yesAdditionalPrice).toBe(
      '무료 티켓에는 추가 금액이 있는 옵션을 붙일 수 없어요',
    );
  });
});

describe('옵션 상세 — 수정(O-7)', () => {
  it('잠긴 티켓의 옵션(701): 추가금 칸 잠금, 이름만 바꾸면 본문에 이름만(형식 없음) → T-1 다시 읽기', async () => {
    const { result, queryClient } = setupEditor('101', 501, 701);
    await loaded(result);
    expect(result.current.type).toBe('YES_NO');
    expect(result.current.fields.values.description).not.toBe('');
    expect(result.current.priceLocked).toBe(true);
    act(() => result.current.fields.set.yesAdditionalPrice('1'));
    expect(result.current.fields.values.yesAdditionalPrice).toBe('10000');
    act(() => result.current.fields.set.name('뒤풀이 2차'));
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    const sent = recordRequests();
    expect(await act(() => result.current.save())).toBe(true);
    const [patch] = await writes(sent);
    expect(patch).toMatchObject({
      method: 'PATCH',
      path: '/api/v2/events/101/ticket-items/501/options/701',
      body: { name: '뒤풀이 2차' },
    });
    expect(UpdateOptionRequestSchema.parse(patch!.body)).toEqual(patch!.body);
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: ticketItemsManageQuery('101').queryKey,
      exact: true,
    });
    expect(result.current.dirty).toBe(false);
  });

  it('같이 쓰던 옵션이면 optionId가 바뀐다 — 목록은 새 id, 열린 상세는 "찾을 수 없어요"가 되지 않는다', async () => {
    saveTicket({ ...storedTicket(503)!, optionIds: [702] });
    const { result, queryClient } = setupEditor('101', 503, 702);
    await loaded(result);
    act(() => result.current.fields.set.name('응원팀'));
    expect(await act(() => result.current.save())).toBe(true);
    const optionsOf = (id: number) =>
      queryClient
        .getQueryData(ticketItemsManageQuery('101').queryKey)
        ?.find((t) => t.ticketItemId === id)
        ?.options.map((o) => [o.optionId, o.name]);
    await waitFor(() => expect(optionsOf(503)).toEqual([[8701, '응원팀']]));
    // 잠긴 티켓(501)의 원본은 그대로
    expect(optionsOf(501)).toContainEqual([702, expect.not.stringContaining('응원팀')]);
    expect(result.current.missing).toBe(false);
    expect(result.current.fields.values.name).toBe('응원팀');
  });

  it('그새 잠겼으면(Option_Group_400_5) 안내 + 티켓 목록 다시 읽기', async () => {
    saveTicket({ ...storedTicket(503)!, payType: 'DUDOONG' });
    const t = await addTicketOptionsMutation(101).mutationFn!(
      {
        ticketItemId: 503,
        body: {
          options: [
            { name: '뒤풀이', description: '참석?', type: 'YES_NO', yesAdditionalPrice: 0 },
          ],
        },
      },
      {} as never,
    );
    const { result } = setupEditor('101', 503, t.options.at(-1)!.optionId);
    await loaded(result);
    expect(result.current.priceLocked).toBe(false);
    act(() => result.current.fields.set.yesAdditionalPrice('3000'));
    setTicketSold(503, 1);
    expect(await act(() => result.current.save())).toBe(false);
    expectErrorToast('Option_Group_400_5', TICKET_ERROR_REASONS.Option_Group_400_5);
    await waitFor(() => expect(result.current.priceLocked).toBe(true));
  });

  it('칸 오류가 있어도 [저장]을 누를 수 있고, 누르면 요청 없이 이유가 보인다(5-3과 같은 꼴)', async () => {
    saveTicket({ ...storedTicket(503)!, optionIds: [702] });
    const { result } = setupEditor('101', 503, 702);
    await loaded(result);
    expect(result.current.canSave).toBe(false);
    act(() => result.current.fields.set.name(''));
    expect(result.current.canSave).toBe(true);
    const sent = recordRequests();
    expect(await act(() => result.current.save())).toBe(false);
    expect(await writes(sent)).toEqual([]);
    expect(result.current.fields.attempted).toBe(true);
    expect(result.current.fields.errors.name).toEqual(expect.any(String));
  });

  it('이 티켓에 없는 옵션이면 missing', async () => {
    const { result } = setupEditor('101', 503, 701);
    await loaded(result);
    expect(result.current.missing).toBe(true);
    expect(result.current.canEdit).toBe(false);
  });
});

describe('요청 중에는 옵션 칸을 바꾸지 않는다(전수 리뷰 5-5와 같은 꼴) — 끝나면 시트가 닫혀 이어 쓴 내용이 말없이 사라진다', () => {
  it('새 옵션: 추가하는 중의 입력은 받지 않고, 실패하면 보낸 값이 남아 다시 고칠 수 있다', async () => {
    const { result } = setupOptions('101', 503);
    await loaded(result);
    act(() => {
      result.current.newOption.set.name('좋은 자리');
      result.current.newOption.set.description('앞자리를 드려요');
    });
    server.use(http.post(`*${OPTIONS_503}`, () => new HttpResponse(null, { status: 500 })));
    const held = holdResponse('post', `*${OPTIONS_503}`);
    let done!: Promise<boolean>;
    act(() => void (done = result.current.createOption()));
    await act(() => held.arrived);
    act(() => result.current.newOption.set.name('좋은 자리 이어서'));
    expect(result.current.newOption.values.name).toBe('좋은 자리');
    held.release();
    expect(await act(() => done)).toBe(false);
    act(() => result.current.newOption.set.name('좋은 자리 다시'));
    expect(result.current.newOption.values.name).toBe('좋은 자리 다시');
  });
});
