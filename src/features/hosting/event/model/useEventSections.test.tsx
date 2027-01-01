import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { http } from 'msw';
import { type ReactNode, Suspense } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { saveStoredEvent, storedEvent } from '@/api/__mocks__/event-store';
import { v1RichContent } from '@/api/__mocks__/fixtures/v1-sections';
import { resetHostMockState } from '@/api/__mocks__/host.handlers';
import { actAsRole } from '@/api/__mocks__/host-store';
import { resetHostingStore } from '@/api/__mocks__/hosting.handlers';
import { EVENT_ERROR_REASONS, hostingEventSets } from '@/api/__mocks__/hosting-event.handlers';
import { ok } from '@/api/__mocks__/respond';
import { server } from '@/api/__mocks__/server';
import {
  eventChecklistQuery,
  eventManageQuery,
  eventSectionsManageQuery,
  eventSectionsQuery,
} from '@/api/event/queries';
import { type EventSection, UpdateEventSectionsRequestSchema } from '@/api/event/schema';
import { sentEvents } from '@/test/analytics';
import { expectErrorToast } from '@/test/error-toast';
import { installLoggedInFetch } from '@/test/login-fetch';
import { holdResponse } from '@/test/lost-response';
import { createTestQueryClient } from '@/test/render';
import { recordRequests } from '@/test/requests';

import { useEventSections } from './useEventSections';

vi.mock('@/utils/analytics/gtag', { spy: true });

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

function setup(eventId: string) {
  const queryClient = createTestQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <Suspense fallback="불러오는 중">{children}</Suspense>
    </QueryClientProvider>
  );
  return { ...renderHook(() => useEventSections(eventId), { wrapper }), queryClient };
}
type Hook = ReturnType<typeof setup>['result'];
const loaded = (result: Hook) => waitFor(() => expect(result.current).not.toBeNull());
const writes = async (sent: ReturnType<typeof recordRequests>) =>
  (await sent.list()).filter((r) => r.method !== 'GET');
async function save(result: Hook) {
  let ok = false;
  await act(async () => {
    ok = await result.current.save();
  });
  return ok;
}

describe('상세 정보 — 섹션 전체 교체(PE-6)', () => {
  it('준비중 공연: 쿠키를 싣는 GE-5로 읽고, 섹션이 없으면 기본 4탭(본문 없음)', async () => {
    const sent = recordRequests();
    const { result } = setup('140');
    await loaded(result);
    expect(result.current.sections.map((s) => s.title)).toEqual([
      '공연소개',
      '예매안내',
      '세트리스트',
      '유의사항',
    ]);
    expect(result.current.status.dirty).toBe(false);
    expect(result.current.status.canSave).toBe(false);
    expect((await sent.list()).find((r) => r.path.endsWith('/sections'))).toMatchObject({
      credentials: 'include',
    });
  });

  it('탭 하나만 고쳐도 모든 섹션을 보낸다(빈 본문은 null) — 응답을 편집용 키에, GE-7·GE-3·공개 GE-5를 무효화', async () => {
    const { result, queryClient } = setup('140');
    await loaded(result);
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    const first = result.current.sections[0]!.key;
    act(() => result.current.tabs.setContent(first, '<p>신입 환영 공연이에요</p>'));
    const sent = recordRequests();
    expect(await save(result)).toBe(true);
    const [put] = await writes(sent);
    expect(put).toMatchObject({
      method: 'PUT',
      path: '/api/v2/events/140/sections',
      body: {
        sections: [
          { title: '공연소개', content: '<p>신입 환영 공연이에요</p>', sortOrder: 0 },
          { title: '예매안내', content: null, sortOrder: 1 },
          { title: '세트리스트', content: null, sortOrder: 2 },
          { title: '유의사항', content: null, sortOrder: 3 },
        ],
      },
    });
    expect(UpdateEventSectionsRequestSchema.safeParse(put!.body).success).toBe(true);
    expect(invalidate.mock.calls.map(([f]) => f?.queryKey)).toEqual(
      expect.arrayContaining([
        eventChecklistQuery('140').queryKey,
        eventManageQuery('140').queryKey,
        eventSectionsQuery('140').queryKey,
      ]),
    );
    expect(result.current.status.dirty).toBe(false);
    expect(result.current.savedNotice.kind).toBe('saved');
    expect(sentEvents()).toEqual([['save_event_info', { event_id: '140', section: 'detail' }]]);
  });

  it('새 공연의 첫 저장 뒤에도 탭 키가 그대로 — 고른 탭이 첫 탭으로 튀지 않는다', async () => {
    const { result } = setup('140');
    await loaded(result);
    const keys = result.current.sections.map((s) => s.key);
    expect(keys.every((k) => k.startsWith('new-'))).toBe(true);
    act(() => result.current.tabs.setContent(keys[2]!, '<p>세트리스트 1번</p>'));
    expect(await save(result)).toBe(true);
    expect(result.current.sections.map((s) => s.key)).toEqual(keys);
    expect(result.current.sections[2]!.content).toBe('<p>세트리스트 1번</p>');
    expect(result.current.status.dirty).toBe(false);
  });

  it('뺀 섹션은 본문에 없다(서버에서 지워진다) — 등록된 공연이면 registeredChanged, 관객 GE-5에 바로 반영', async () => {
    const { result, queryClient } = setup('101');
    await loaded(result);
    expect(result.current.sections).toHaveLength(4);
    const [, setlist] = [result.current.sections[0]!, result.current.sections[2]!];
    act(() => result.current.tabs.remove(setlist.key));
    const sent = recordRequests();
    await save(result);
    const body = (await writes(sent))[0]!.body as { sections: { title: string }[] };
    expect(body.sections.map((s) => s.title)).toEqual(['공연 소개', '예매안내', '유의사항']);
    expect(result.current.savedNotice.kind).toBe('registeredChanged');
    const pub = await queryClient.fetchQuery(eventSectionsQuery('101'));
    expect(pub.map((s) => s.title)).toEqual(['공연 소개', '예매안내', '유의사항']);
  });

  it('1~10개: 10개면 더하지 않고 1개면 빼지 않는다, 새 탭은 "새 탭", 빈 제목은 칸 오류로 요청하지 않는다', async () => {
    const { result } = setup('140');
    await loaded(result);
    for (let i = 0; i < 7; i += 1) act(() => result.current.tabs.add());
    expect(result.current.sections).toHaveLength(10);
    expect(result.current.tabs.canAdd).toBe(false);
    act(() => result.current.tabs.add());
    expect(result.current.sections).toHaveLength(10);
    expect(result.current.sections.at(-1)!.title).toBe('새 탭');
    const blank = result.current.sections.at(-1)!.key;
    act(() => result.current.tabs.setTitle(blank, ' '));
    const sent = recordRequests();
    expect(await save(result)).toBe(false);
    expect(result.current.errors[blank]!.title).toBe('탭 이름을 입력해 주세요');
    expect(await writes(sent)).toEqual([]);
  });

  it('본문 이미지: PE-10(SECTION) → S3 → url을 돌려준다', async () => {
    const { result } = setup('140');
    await loaded(result);
    const sent = recordRequests();
    let url: string | null = null;
    await act(async () => {
      url = await result.current.image.upload(
        new File([new Uint8Array([1])], 'a.jpg', { type: 'image/jpeg' }),
      );
    });
    expect(url).toMatch(/^https:\/\/image\.mock\.dudoong\.test\/event\/140\/.+\.jpeg$/);
    expect((await sent.list())[0]).toMatchObject({
      path: '/api/v2/events/140/images',
      body: { purpose: 'SECTION', extension: 'JPEG' },
    });
  });

  it('일반 멤버: 읽기 전용 — 고치지도 올리지도 않는다', async () => {
    actAsRole(11, 'GUEST');
    const { result } = setup('101');
    await loaded(result);
    expect(result.current.canEdit).toBe(false);
    const key = result.current.sections[0]!.key;
    act(() => result.current.tabs.setTitle(key, '바꿈'));
    expect(result.current.sections[0]!.title).toBe('공연 소개');
    expect(result.current.tabs.canAdd).toBe(false);
    const sent = recordRequests();
    await act(() => result.current.image.upload(new File([], 'a.png', { type: 'image/png' })));
    expect(await sent.list()).toEqual([]);
  });

  it('에러 분기 Event_400_21 → 서버 문구 토스트', async () => {
    server.use(...hostingEventSets.sectionsFails(140, 'Event_400_21'));
    const { result } = setup('140');
    await loaded(result);
    act(() => result.current.tabs.setContent(result.current.sections[0]!.key, '<p>x</p>'));
    expect(await save(result)).toBe(false);
    expectErrorToast('Event_400_21', EVENT_ERROR_REASONS.Event_400_21);
  });
});

describe('상세 정보 — 다시 읽은 서버 값(코드 리뷰 5-2)', () => {
  const othersSection = {
    sectionId: 9001,
    title: '공연소개',
    content: '<p>다른 매니저가 쓴 소개</p>',
    contentFormat: 'HTML' as const,
    sortOrder: 0,
  };
  const saveByOther = () => saveStoredEvent({ ...storedEvent(140)!, sections: [othersSection] });

  it('손대지 않았으면 따라가고(에디터도 새로), 이어서 저장해도 그 내용을 지우지 않는다', async () => {
    const { result, queryClient } = setup('140');
    await loaded(result);
    const revision = result.current.revision;
    saveByOther();
    await act(() => queryClient.refetchQueries(eventSectionsManageQuery('140')));
    await waitFor(() => expect(result.current.sections).toHaveLength(1));
    expect(result.current.sections[0]!.content).toBe('<p>다른 매니저가 쓴 소개</p>');
    expect(result.current.revision).toBe(revision + 1);
    expect(result.current.status.dirty).toBe(false);
  });

  it('편집 중이면 쓰던 값을 덮지 않는다', async () => {
    const { result, queryClient } = setup('140');
    await loaded(result);
    act(() => result.current.tabs.setContent(result.current.sections[0]!.key, '<p>쓰는 중</p>'));
    saveByOther();
    await act(() => queryClient.refetchQueries(eventSectionsManageQuery('140')));
    expect(result.current.sections).toHaveLength(4);
    expect(result.current.sections[0]!.content).toBe('<p>쓰는 중</p>');
  });
});

describe('상세 정보 — 저장(전수 리뷰 5-3 · 5-5)', () => {
  it('칸 오류가 있어도 [저장하기]를 누를 수 있고, 누르면 요청 없이 오류가 보인다(5-3)', async () => {
    const { result } = setup('140');
    await loaded(result);
    act(() => result.current.tabs.setTitle(result.current.sections[0]!.key, ' '));
    expect(result.current.status.canSave).toBe(true);
    expect(result.current.status.canPreview).toBe(false);
    const sent = recordRequests();
    expect(await save(result)).toBe(false);
    expect(await writes(sent)).toEqual([]);
    expect(result.current.status.attempted).toBe(true);
  });

  it('저장 요청 중에 이어 쓴 본문 · 더한 탭은 남고 저장하지 않은 변경으로 본다(5-5)', async () => {
    const { result } = setup('140');
    await loaded(result);
    const key = result.current.sections[0]!.key;
    act(() => result.current.tabs.setContent(key, '<p>처음 글</p>'));
    const gate = holdResponse('put', '*/api/v2/events/:eventId/sections');
    let saving: Promise<unknown> = Promise.resolve();
    act(() => void (saving = result.current.save()));
    await gate.arrived;
    act(() => result.current.tabs.setContent(key, '<p>처음 글 이어서</p>'));
    act(() => result.current.tabs.add());
    gate.release();
    await act(() => saving);
    expect(result.current.sections[0]).toMatchObject({ key, content: '<p>처음 글 이어서</p>' });
    expect(result.current.sections).toHaveLength(5);
    expect(result.current.status.dirty).toBe(true);
    expect(result.current.status.canSave).toBe(true);
    expect(await save(result)).toBe(true);
    expect(storedEvent(140)!.sections!.map((s) => s.content)[0]).toBe('<p>처음 글 이어서</p>');
    expect(result.current.status.dirty).toBe(false);
  });
});

describe('상세 정보 — v1(MARKDOWN) 본문은 원문 그대로(Backend #1111)', () => {
  const v1 = (over: Partial<EventSection> = {}): EventSection => ({
    sectionId: 1,
    title: '공연소개',
    content: v1RichContent,
    contentFormat: 'MARKDOWN',
    sortOrder: 0,
    ...over,
  });
  const html = (over: Partial<EventSection> = {}): EventSection => ({
    sectionId: 2,
    title: '예매안내',
    content: '<p>안내</p>',
    contentFormat: 'HTML',
    sortOrder: 1,
    ...over,
  });
  const store = (sections: EventSection[]) => saveStoredEvent({ ...storedEvent(140)!, sections });
  const stored = () =>
    storedEvent(140)!.sections!.map((s) => [s.title, s.contentFormat, s.content]);
  const KEPT = ['공연소개', 'MARKDOWN', v1RichContent];

  async function open(sections: EventSection[]) {
    store(sections);
    const hook = setup('140');
    await loaded(hook.result);
    expect(hook.result.current.status.dirty).toBe(false);
    return hook;
  }
  const keyOf = (result: Hook, title: string) =>
    result.current.sections.find((s) => s.title === title)!.key;

  it('다른 섹션을 고쳐 저장해도 원문 · 형식이 남고, 저장 뒤 다시 고쳐도 그대로다', async () => {
    const { result } = await open([v1(), html()]);
    for (const text of ['<p>한 번</p>', '<p>두 번</p>']) {
      act(() => result.current.tabs.setContent(keyOf(result, '예매안내'), text));
      expect(await save(result)).toBe(true);
      expect(stored()).toEqual([KEPT, ['예매안내', 'HTML', text]]);
      expect(result.current.status.dirty).toBe(false);
    }
  });

  it('제목 · 순서 바꾸기, 새 섹션, 다른 섹션 삭제에도 원문이 남는다', async () => {
    const { result } = await open([v1(), html(), html({ sectionId: 3, title: '뺄 것' })]);
    act(() => result.current.tabs.setTitle(keyOf(result, '공연소개'), '소개'));
    act(() => result.current.tabs.move(keyOf(result, '소개'), 1));
    act(() => result.current.tabs.remove(keyOf(result, '뺄 것')));
    act(() => result.current.tabs.add());
    expect(await save(result)).toBe(true);
    expect(stored()).toEqual([
      ['예매안내', 'HTML', '<p>안내</p>'],
      ['소개', 'MARKDOWN', v1RichContent],
      ['새 탭', 'HTML', null],
    ]);
  });

  it('고친 v1 본문은 HTML로 저장된다', async () => {
    const { result } = await open([v1(), html()]);
    act(() => result.current.tabs.setContent(keyOf(result, '공연소개'), '<p>새로 씀</p>'));
    expect(await save(result)).toBe(true);
    expect(stored()[0]).toEqual(['공연소개', 'HTML', '<p>새로 씀</p>']);
  });

  it('저장 중에 이어 써도, 고치지 않은 섹션의 원문은 서버가 정리한 응답 값이 된다', async () => {
    const { result } = await open([v1(), html()]);
    act(() => result.current.tabs.setContent(keyOf(result, '예매안내'), '<p>글</p>'));
    let release = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    let arrived = false;
    server.use(
      http.put('*/api/v2/events/140/sections', async () => {
        arrived = true;
        await gate;
        return ok([v1({ content: '<p>정리됨</p>' }), html({ content: '<p>글</p>' })]);
      }),
    );
    let saving: Promise<unknown> = Promise.resolve();
    act(() => void (saving = result.current.save()));
    await waitFor(() => expect(arrived).toBe(true));
    act(() => result.current.tabs.setContent(keyOf(result, '예매안내'), '<p>글 이어서</p>'));
    release();
    await act(() => saving);
    expect(result.current.sections).toMatchObject([
      { source: { content: '<p>정리됨</p>' } },
      { content: '<p>글 이어서</p>', source: null },
    ]);
    expect(result.current.status.dirty).toBe(true);
  });

  it('Event_400_32(그새 다른 사람이 바꿈): 서버 문구 토스트, 그 본문만 최신으로 — 쓰던 글은 남고 다시 저장된다', async () => {
    const { result } = await open([v1(), html()]);
    act(() => result.current.tabs.setContent(keyOf(result, '예매안내'), '<p>쓰던 글</p>'));
    store([v1({ content: '<p>다른 매니저</p>', contentFormat: 'HTML' }), html()]);
    const editorKeys = () => result.current.sections.map((s) => result.current.editorKeyOf(s.key));
    const [replacedKey, writingKey] = editorKeys();
    expect(await save(result)).toBe(false);
    expectErrorToast('Event_400_32', EVENT_ERROR_REASONS.Event_400_32);
    await waitFor(() => expect(result.current.sections[0]!.source).toBeNull());
    // 바뀐 본문의 에디터만 새로 만든다 — 쓰던 탭의 에디터는 그대로
    expect(editorKeys()[0]).not.toBe(replacedKey);
    expect(editorKeys()[1]).toBe(writingKey);
    expect(result.current.sections).toMatchObject([
      { title: '공연소개', content: '<p>다른 매니저</p>', source: null },
      { title: '예매안내', content: '<p>쓰던 글</p>' },
    ]);
    expect(result.current.status.dirty).toBe(true);
    expect(await save(result)).toBe(true);
    expect(stored()).toEqual([
      ['공연소개', 'HTML', '<p>다른 매니저</p>'],
      ['예매안내', 'HTML', '<p>쓰던 글</p>'],
    ]);
  });

  it('Event_400_32인데 그 섹션이 서버에서 사라졌으면 보이던 HTML로 남아 다시 저장된다', async () => {
    const { result } = await open([v1({ content: '**굵게**' }), html()]);
    act(() => result.current.tabs.setContent(keyOf(result, '예매안내'), '<p>쓰던 글</p>'));
    store([html()]);
    expect(await save(result)).toBe(false);
    await waitFor(() => expect(result.current.sections[0]!.source).toBeNull());
    expect(await save(result)).toBe(true);
    expect(stored()[0]).toEqual([
      '공연소개',
      'HTML',
      expect.stringContaining('<strong>굵게</strong>'),
    ]);
  });

  it.each([
    ['이름이 같은 탭', ['같음', '<p>가</p>'], ['같음', '<p>나</p>']],
    ['본문이 같은 탭', ['하나', '<p>가</p>'], ['둘', '<p>가</p>']],
  ])('Event_400_32 — %s이 둘이어도 바뀐 쪽만 최신으로, 한 번에 다시 저장된다', async (_, a, b) => {
    const first = v1({ title: a[0], content: a[1] });
    const second = v1({ sectionId: 3, title: b[0], content: b[1], sortOrder: 1 });
    for (const changed of [0, 1]) {
      const { result, unmount } = await open([first, second, html({ sortOrder: 2 })]);
      act(() => result.current.tabs.setContent(keyOf(result, '예매안내'), '<p>쓰던 글</p>'));
      const latest = [first, second].map((s, i) =>
        i === changed ? { ...s, content: '<p>다른 매니저</p>', contentFormat: 'HTML' as const } : s,
      );
      store([...latest, html({ sortOrder: 2 })]);
      expect(await save(result)).toBe(false);
      await waitFor(() => expect(result.current.sections[changed]!.source).toBeNull());
      expect(await save(result)).toBe(true);
      expect(stored()).toEqual([
        ...latest.map((s) => [s.title, s.contentFormat, s.content]),
        ['예매안내', 'HTML', '<p>쓰던 글</p>'],
      ]);
      unmount();
    }
  });

  it('Event_400_32 — 그사이 이미지를 올리기 시작했으면 에디터를 새로 만들지 않고, 다음 저장 때 최신으로 바꾼다', async () => {
    const { result, queryClient } = await open([v1(), html()]);
    act(() => result.current.tabs.setContent(keyOf(result, '예매안내'), '<p>쓰던 글</p>'));
    store([v1({ content: '<p>다른 매니저</p>', contentFormat: 'HTML' }), html()]);
    const editorKeys = () => result.current.sections.map((s) => result.current.editorKeyOf(s.key));
    const before = editorKeys();
    const put = holdResponse('put', '*/api/v2/events/:eventId/sections');
    const image = holdResponse('post', '*/api/v2/events/:eventId/images');
    const fetchLatest = vi.spyOn(queryClient, 'fetchQuery');
    let saving: Promise<unknown> = Promise.resolve();
    act(() => void (saving = result.current.save()));
    await put.arrived;
    let uploading: Promise<unknown> = Promise.resolve();
    act(() => {
      uploading = result.current.image.upload(
        new File([new Uint8Array([1])], 'a.jpg', { type: 'image/jpeg' }),
      );
    });
    await image.arrived;
    put.release();
    await act(() => saving);
    await act(() => fetchLatest.mock.results[0]!.value as Promise<unknown>);
    expect(editorKeys()).toEqual(before);
    image.release();
    await act(() => uploading);
    // 올리는 중 표시는 한 박자 늦게 꺼진다 — 켜진 채 저장하면 요청 없이 false라 최신을 읽지 않는다
    await waitFor(() => expect(result.current.image.uploading).toBe(false));
    expect(await save(result)).toBe(false);
    await waitFor(() => expect(result.current.sections[0]!.content).toBe('<p>다른 매니저</p>'));
    expect(await save(result)).toBe(true);
  });
});
