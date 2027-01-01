import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { http } from 'msw';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { resetHostMockState } from '@/api/__mocks__/host.handlers';
import {
  meHandlers,
  resetMeStore,
  USER_ERROR_REASONS,
  userError,
} from '@/api/__mocks__/me.handlers';
import { errors, MOCK_IMAGE_ORIGIN } from '@/api/__mocks__/respond';
import { server } from '@/api/__mocks__/server';
import { fileError } from '@/api/__mocks__/upload-handlers';
import { userHandlers } from '@/api/__mocks__/user.handlers';
import { hostViewerQuery } from '@/api/host/queries';
import { followingHostsQuery, meQuery } from '@/api/me/queries';
import { UpdateMeRequestSchema } from '@/api/me/schema';
import { shouldToastQueryError } from '@/api/query-client';
import { readSessionFlag, startSession } from '@/api/session-flag';
import { browserLocation } from '@/features/shared/auth/model/browser-location';
import { sentEvents } from '@/test/analytics';
import { errorToast } from '@/test/error-toast';
import { installLoggedInFetch } from '@/test/login-fetch';
import { createTestQueryClient } from '@/test/render';
import { recordRequests } from '@/test/requests';

import { useArchive } from './useArchive';
import { FOLLOWING_SORT, useFollowingHosts } from './useFollowingHosts';
import { useMarketingSetting } from './useMarketingSetting';
import { useProfileEdit } from './useProfileEdit';
import { useWithdraw } from './useWithdraw';

vi.mock('@/utils/analytics/gtag', { spy: true });

let restore: () => void;
beforeEach(() => {
  resetMeStore();
  resetHostMockState();
  restore = installLoggedInFetch();
});
afterEach(() => {
  vi.restoreAllMocks();
  restore();
});

function setup() {
  const queryClient = createTestQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return { queryClient, wrapper };
}

const writes = async (sent: ReturnType<typeof recordRequests>) =>
  (await sent.list()).filter((r) => r.method !== 'GET');
const png = () => new File(['x'], 'me.png', { type: 'image/png' });

async function renderProfile() {
  const ctx = setup();
  await ctx.queryClient.fetchQuery(meQuery());
  const r = renderHook(() => useProfileEdit(), { wrapper: ctx.wrapper });
  await waitFor(() => expect(r.result.current.profile).toBeDefined());
  return { ...r, ...ctx };
}

describe('프로필 — useProfileEdit(GM-1 · PM-2 · PM-3)', () => {
  it('닉네임: 앞뒤 공백을 지워 PM-2 {name}, 응답으로 세션 키(GM-1)를 갱신한다', async () => {
    const sent = recordRequests();
    const { result, queryClient } = await renderProfile();
    await act(() => result.current.name.save(' 새닉네임 '));
    const patches = await writes(sent);
    expect(patches).toMatchObject([
      { method: 'PATCH', path: '/api/v2/me', body: { name: '새닉네임' } },
    ]);
    expect(UpdateMeRequestSchema.safeParse(patches[0]!.body).success).toBe(true);
    expect(queryClient.getQueryData(meQuery().queryKey)?.name).toBe('새닉네임');
    // 캐시 → 훅 재렌더는 TanStack notifyManager의 setTimeout(0) 뒤라 act가 기다려 주지 않는다(아래 「기본 이미지로」)
    await waitFor(() => expect(result.current.profile?.name).toBe('새닉네임'));
  });

  it.each([
    ['', '닉네임을 입력해 주세요'],
    // 서버 @Pattern(\p{javaWhitespace})과 같은 판정 — JS trim()이 지우지 않는 Java 공백(U+001C)도 막는다
    ['\u3000\u3000', '닉네임을 입력해 주세요'],
    ['\u001C\u001C', '닉네임을 입력해 주세요'],
    ['가', '닉네임은 2~7자로 입력해 주세요'],
    ['가나다라마바사아', '닉네임은 2~7자로 입력해 주세요'],
  ])('닉네임 %j는 요청 없이 칸 오류 "%s"', async (name, message) => {
    const sent = recordRequests();
    const { result } = await renderProfile();
    await act(() => result.current.name.save(name));
    expect(await writes(sent)).toEqual([]);
    expect(result.current.name.error).toBe(message);
  });

  it('400 BAD_REQUEST(본문 검증 — #884 이후 공백만은 이 코드) → 같은 칸 오류, 토스트 없음', async () => {
    server.use(http.patch('*/api/v2/me', ({ request }) => errors.badRequest(request)));
    const { result } = await renderProfile();
    await act(() => result.current.name.save('두둥두둥'));
    await waitFor(() =>
      expect(result.current.name.error).toBe('닉네임은 공백만으로 지을 수 없어요'),
    );
    expect(errorToast).not.toHaveBeenCalled();
  });

  it('에러 분기 USER_400_4(공백만) → 칸 오류, 토스트 없음', async () => {
    server.use(...meHandlers.updateFails('USER_400_4'));
    const { result } = await renderProfile();
    await act(() => result.current.name.save('두둥두둥'));
    await waitFor(() =>
      expect(result.current.name.error).toBe('닉네임은 공백만으로 지을 수 없어요'),
    );
    expect(errorToast).not.toHaveBeenCalled();
  });

  it('이미지: PM-3 발급 → S3 PUT → PM-2 {profileImageKey} → 세션 키의 profileImageUrl이 바뀐다', async () => {
    const sent = recordRequests();
    const { result, queryClient } = await renderProfile();
    await act(() => result.current.image.change(png()));
    const list = await writes(sent);
    expect(list.map((r) => r.method)).toEqual(['POST', 'PUT', 'PATCH']);
    expect(list[0]).toMatchObject({ path: '/api/v2/me/images', body: { extension: 'PNG' } });
    expect(list[1]).toMatchObject({ credentials: 'omit' });
    const key = (list[2]!.body as { profileImageKey: string }).profileImageKey;
    expect(key).toMatch(/^user\/1\/.+\.png$/);
    expect(list[1]!.path).toContain(key);
    // 서버는 확인한 이미지를 새 key로 옮겨 저장한다(#1014) — 세션 키는 올린 key가 아닌 응답 주소
    const saved = queryClient.getQueryData(meQuery().queryKey)?.profileImageUrl;
    expect(saved).toMatch(new RegExp(`^${MOCK_IMAGE_ORIGIN}/user/1/[0-9a-f-]{36}\\.png$`));
    expect(saved).not.toBe(`${MOCK_IMAGE_ORIGIN}/${key}`);
  });

  it('에러 분기 USER_400_5(본인 이미지 아님) → 안내, retry()는 같은 파일로 PM-3 발급부터 다시', async () => {
    server.use(
      http.patch('*/api/v2/me', ({ request }) => userError(request, 'USER_400_5'), { once: true }),
    );
    const sent = recordRequests();
    const { result } = await renderProfile();
    await act(() => result.current.image.change(png()));
    await waitFor(() => expect(result.current.image.error).toBe('이미지를 다시 올려 주세요'));
    expect(errorToast).not.toHaveBeenCalled();

    await act(() => result.current.image.retry());
    expect(
      (await writes(sent)).map((r) => `${r.method} ${r.path.startsWith('/api') ? r.path : 's3'}`),
    ).toEqual([
      'POST /api/v2/me/images',
      'PUT s3',
      'PATCH /api/v2/me',
      'POST /api/v2/me/images',
      'PUT s3',
      'PATCH /api/v2/me',
    ]);
    expect(result.current.image.error).toBeNull();
    expect(result.current.profile?.profileImageUrl).not.toBeNull();
  });

  it.each([
    ['FILE_400_2', '업로드한 이미지를 찾을 수 없어요. 다시 올려 주세요', true],
    ['FILE_400_3', '10MB 이하의 사진만 올릴 수 있어요', false],
    ['FILE_400_4', 'JPG·PNG 이미지만 올릴 수 있어요', false],
  ] as const)(
    '에러 분기 %s(PM-2가 올린 파일을 확인하고 거절 — #1014) → 코드별 안내, 3·4는 [다시 올리기] 없음(다시 고르게)',
    async (code, message, canRetry) => {
      server.use(
        http.patch('*/api/v2/me', ({ request }) => fileError(request, code), { once: true }),
      );
      const { result } = await renderProfile();
      const before = result.current.profile?.profileImageUrl;
      await act(() => result.current.image.change(png()));
      await waitFor(() => expect(result.current.image.error).toBe(message));
      expect(result.current.image.canRetry).toBe(canRetry);
      expect(result.current.profile?.profileImageUrl).toBe(before);
      expect(errorToast).not.toHaveBeenCalled();
    },
  );

  it('JPG·PNG가 아니면 요청 없이 안내', async () => {
    const sent = recordRequests();
    const { result } = await renderProfile();
    await act(() => result.current.image.change(new File(['x'], 'a.gif', { type: 'image/gif' })));
    expect(await writes(sent)).toEqual([]);
    expect(result.current.image.error).toBe('JPG·PNG 이미지만 올릴 수 있어요');
  });

  it('업로드 전 검사로 막힌 파일(형식 · 10MB)은 [다시 올리기] 없음 — 같은 파일은 또 막힌다(서버 FILE_400_3·4와 같게, 직접 써 보기 2026-12-19)', async () => {
    const { result } = await renderProfile();
    await act(() => result.current.image.change(new File(['x'], 'a.txt', { type: 'text/plain' })));
    expect(result.current.image.error).toBe('JPG·PNG 이미지만 올릴 수 있어요');
    expect(result.current.image.canRetry).toBe(false);
  });

  it('기본 이미지로: PM-2 {profileImageKey: ""} → profileImageUrl null', async () => {
    const sent = recordRequests();
    const { result, queryClient } = await renderProfile();
    await act(() => result.current.image.change(png()));
    // mutateAsync가 끝나도 훅에 isPending=false·새 프로필이 오는 것은 TanStack notifyManager가 setTimeout(0)으로 미룬
    // 알림 뒤다 — act는 그 매크로태스크를 기다리지 않는다. 낡은 렌더(pending)의 reset()은 아무것도 보내지 않으므로 기다린다
    await waitFor(() => expect(result.current.image.pending).toBe(false));
    await act(() => result.current.image.reset());
    expect((await writes(sent)).map((r) => r.method)).toEqual(['POST', 'PUT', 'PATCH', 'PATCH']);
    expect((await writes(sent)).at(-1)).toMatchObject({
      method: 'PATCH',
      body: { profileImageKey: '' },
    });
    expect(queryClient.getQueryData(meQuery().queryKey)?.profileImageUrl).toBeNull();
    await waitFor(() => expect(result.current.profile?.profileImageUrl).toBeNull());
  });
});

describe('마케팅 수신 설정 — useMarketingSetting(GM-1 · PM-2 marketingAgree, #888)', () => {
  // 2026-10-31 15:30 UTC = 2026-11-01 00:30 KST — 처리 일자는 KST로 적는다
  const at = () => new Date('2026-10-31T15:30:00Z');

  async function renderMarketing() {
    const ctx = setup();
    await ctx.queryClient.fetchQuery(meQuery());
    const r = renderHook(() => useMarketingSetting(at), { wrapper: ctx.wrapper });
    await waitFor(() => expect(r.result.current.value).toBe(false));
    return { ...r, ...ctx };
  }

  it('초기값은 GM-1 marketingAgree, 켜면 PM-2 {marketingAgree: true}(v1 API 없음) → 세션 키 갱신 + 처리 결과 통지', async () => {
    const sent = recordRequests();
    const { result, queryClient } = await renderMarketing();
    await act(() => result.current.set(true));
    const list = await writes(sent);
    expect(list).toMatchObject([
      { method: 'PATCH', path: '/api/v2/me', body: { marketingAgree: true } },
    ]);
    expect(UpdateMeRequestSchema.safeParse(list[0]!.body).success).toBe(true);
    expect((await sent.list()).some((r) => r.path.startsWith('/api/v1/users'))).toBe(false);
    expect(queryClient.getQueryData(meQuery().queryKey)?.marketingAgree).toBe(true);
    await waitFor(() => expect(result.current.value).toBe(true));
    expect(result.current.notice).toEqual({
      tone: 'success',
      message: '마케팅 정보 수신에 동의했어요 (2026.11.01, 두둥)',
    });
  });

  it('끄면 거부 통지, 같은 값은 보내지 않는다', async () => {
    const sent = recordRequests();
    const { result } = await renderMarketing();
    await act(() => result.current.set(false));
    expect(await writes(sent)).toEqual([]);
    await act(() => result.current.set(true));
    await waitFor(() => expect(result.current.pending).toBe(false));
    await act(() => result.current.set(false));
    expect((await writes(sent)).map((r) => r.body)).toEqual([
      { marketingAgree: true },
      { marketingAgree: false },
    ]);
    await waitFor(() =>
      expect(result.current.notice?.message).toBe(
        '마케팅 정보 수신을 거부했어요 (2026.11.01, 두둥)',
      ),
    );
  });

  it('실패하면 값은 그대로, 실패 문구(공용 토스트 없음)', async () => {
    server.use(http.patch('*/api/v2/me', ({ request }) => errors.serverError(request)));
    const { result } = await renderMarketing();
    await act(() => result.current.set(true));
    await waitFor(() =>
      expect(result.current.notice).toEqual({
        tone: 'error',
        message: '설정을 바꾸지 못했어요. 잠시 후 다시 시도해주세요.',
      }),
    );
    expect(result.current.value).toBe(false);
    expect(errorToast).not.toHaveBeenCalled();
  });
});

describe('관심 호스트 — useFollowingHosts(GM-4 · PH-13 DELETE)', () => {
  it('status=ALL 첫 페이지를 쿠키와 함께 읽고, 대표 공연 배지를 붙인다', async () => {
    const sent = recordRequests();
    const { wrapper } = setup();
    const { result } = renderHook(() => useFollowingHosts(), { wrapper });
    await waitFor(() => expect(result.current.listStatus).toBe('success'));
    expect((await sent.list()).find((r) => r.path === '/api/v2/me/following-hosts')).toMatchObject({
      // 화면 라벨 "공연임박순"(#533, 옛 "최신공연순") — GM-4 sort=LATEST_EVENT(#348 B68)
      query: { status: 'ALL', sort: 'LATEST_EVENT', page: '0' },
      credentials: 'include',
    });
    expect(result.current.hosts).toHaveLength(20);
    expect(result.current.hasNextPage).toBe(true);
    const byId = (id: number) => result.current.hosts.find((h) => h.hostId === id)!;
    expect(byId(12)).toMatchObject({ badge: 'D-7', href: '/hosts/12', eventHref: '/events/102' });
    expect(byId(42).badge).toBe('D-DAY');
    expect(byId(31).badge).toBe('공연 종료');
    expect(byId(32)).toMatchObject({ badge: null, eventHref: null });
  });

  it('공연임박순(sort=LATEST_EVENT) — 다가오는 공연이 있는 호스트가 앞, 없는 호스트(종료 · 대표 공연 없음)는 뒤', async () => {
    const { wrapper } = setup();
    const { result } = renderHook(() => useFollowingHosts(), { wrapper });
    await waitFor(() => expect(result.current.listStatus).toBe('success'));
    const upcoming = (b: string | null) => b !== null && /^D-|공연 중/.test(b);
    const flags = result.current.hosts.map((h) => upcoming(h.badge));
    const firstWithout = flags.indexOf(false);
    expect(firstWithout).toBeGreaterThan(0);
    expect(flags.slice(firstWithout).every((f) => !f)).toBe(true);
  });

  it('이름순(sort=NAME, #581) — 한글 이름순으로 다시 읽는다', async () => {
    const sent = recordRequests();
    const { wrapper } = setup();
    const { result } = renderHook(() => useFollowingHosts(), { wrapper });
    await waitFor(() => expect(result.current.listStatus).toBe('success'));
    expect(result.current.sortOptions.map((o) => o.label)).toEqual([
      '공연임박순',
      '최근저장순',
      '이름순',
    ]);
    act(() => result.current.setSort('NAME'));
    await waitFor(() => expect(result.current.hosts[0]?.name).toBe('밴드 파도'));
    expect(result.current.hosts.slice(0, 3).map((h) => h.name)).toEqual([
      '밴드 파도',
      '새벽세시',
      '소음공작소',
    ]);
    const queries = (await sent.list())
      .filter((r) => r.path === '/api/v2/me/following-hosts')
      .map((r) => r.query);
    expect(queries.at(-1)).toEqual({ status: 'ALL', sort: 'NAME', page: '0' });
  });

  it.each([
    ['ACTIVE', (b: string | null) => b !== null && /^D-|공연 중/.test(b)],
    ['ENDED', (b: string | null) => b === '공연 종료'],
  ] as const)('탭 %s → 그 status로 첫 페이지부터 다시 읽는다', async (status, isBadge) => {
    const sent = recordRequests();
    const { wrapper } = setup();
    const { result } = renderHook(() => useFollowingHosts(), { wrapper });
    await waitFor(() => expect(result.current.listStatus).toBe('success'));
    act(() => result.current.setStatus(status));
    await waitFor(() => expect(result.current.status).toBe(status));
    await waitFor(() => expect(result.current.hosts.length).toBeGreaterThan(0));
    await waitFor(() => expect(result.current.hosts.every((h) => isBadge(h.badge))).toBe(true));
    const queries = (await sent.list())
      .filter((r) => r.path === '/api/v2/me/following-hosts')
      .map((r) => r.query);
    expect(queries.at(-1)).toEqual({ status, sort: 'LATEST_EVENT', page: '0' });
  });

  it('해제하면 DELETE 뒤 모든 필터의 목록에서 빠지고, 목록을 다시 읽지 않는다', async () => {
    const sent = recordRequests();
    const { wrapper, queryClient } = setup();
    await queryClient.fetchInfiniteQuery(followingHostsQuery({ status: 'ENDED' }));
    const { result } = renderHook(() => useFollowingHosts(), { wrapper });
    await waitFor(() => expect(result.current.listStatus).toBe('success'));
    act(() => result.current.unfollow(31));
    expect(result.current.isUnfollowing(31)).toBe(true);
    await waitFor(() => expect(result.current.hosts.some((h) => h.hostId === 31)).toBe(false));
    expect(result.current.isUnfollowing(31)).toBe(false);
    expect(await writes(sent)).toMatchObject([
      { method: 'DELETE', path: '/api/v2/hosts/31/follow' },
    ]);
    const ended = queryClient.getQueryData(followingHostsQuery({ status: 'ENDED' }).queryKey);
    expect(ended?.pages.flatMap((p) => p.content).some((h) => h.hostId === 31)).toBe(false);
    // ENDED 미리 읽기 + ALL 첫 페이지 두 번뿐 — 해제 뒤 목록을 다시 읽지 않는다
    expect((await sent.list()).filter((r) => r.path === '/api/v2/me/following-hosts')).toHaveLength(
      2,
    );
    // 다시 들어와도 서버(mock) 목록에 없다
    const fresh = await createTestQueryClient().fetchInfiniteQuery(followingHostsQuery());
    expect(fresh.pages[0]!.content.some((h) => h.hostId === 31)).toBe(false);
  });

  it('호스트 홈 viewer 캐시가 있으면 isFollowing도 맞춘다', async () => {
    const { wrapper, queryClient } = setup();
    await queryClient.fetchQuery(hostViewerQuery('12'));
    expect(queryClient.getQueryData(hostViewerQuery('12').queryKey)?.isFollowing).toBe(true);
    const { result } = renderHook(() => useFollowingHosts(), { wrapper });
    await waitFor(() => expect(result.current.listStatus).toBe('success'));
    act(() => result.current.unfollow(12));
    await waitFor(() => expect(result.current.hosts.some((h) => h.hostId === 12)).toBe(false));
    expect(queryClient.getQueryData(hostViewerQuery('12').queryKey)?.isFollowing).toBe(false);
  });

  it('다음 페이지 실패는 기존 행을 두고 하단 재시도 — 전역 토스트 없음', async () => {
    server.use(...meHandlers.followingNextPageError);
    const { wrapper, queryClient } = setup();
    const { result } = renderHook(() => useFollowingHosts(), { wrapper });
    await waitFor(() => expect(result.current.listStatus).toBe('success'));
    act(() => result.current.loadMore());
    await waitFor(() => expect(result.current.nextPageError).toBe(true));
    expect(result.current.hosts).toHaveLength(20);
    const q = queryClient
      .getQueryCache()
      .find({ queryKey: followingHostsQuery({ sort: FOLLOWING_SORT }).queryKey })!;
    expect(shouldToastQueryError(q.state.error, q.state)).toBe(false);
    server.resetHandlers();
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.hosts).toHaveLength(25));
  });
});

describe('관람 공연 아카이빙 — useArchive(GM-5)', () => {
  it('전체(year 없음)로 읽고, 연도 탭은 응답 years, orderUuid=null이면 주문상세로 가지 않는다', async () => {
    const sent = recordRequests();
    const { wrapper } = setup();
    const { result } = renderHook(() => useArchive(), { wrapper });
    await waitFor(() => expect(result.current.listStatus).toBe('success'));
    expect((await sent.list()).find((r) => r.path === '/api/v2/me/archive')?.query).toEqual({
      page: '0',
    });
    expect(result.current.tabs.map((t) => t.label)).toEqual(['전체', '2026', '2025']);
    const byId = (id: number) => result.current.events.find((e) => e.eventId === id)!;
    expect(byId(91).orderHref).toBeNull();
    expect(byId(90).orderHref).toBe('/orders/mock-order-p9-past');
  });

  it('연도 탭을 바꾸면 그 year로 첫 페이지부터 읽고, 읽는 동안 탭을 유지한다', async () => {
    const sent = recordRequests();
    const { wrapper } = setup();
    const { result } = renderHook(() => useArchive(), { wrapper });
    await waitFor(() => expect(result.current.listStatus).toBe('success'));
    act(() => result.current.setYear(2025));
    expect(result.current.tabs).toHaveLength(3);
    await waitFor(() => expect(result.current.switching).toBe(false));
    expect(result.current.events.map((e) => e.eventId)).toEqual([80]);
    expect(
      (await sent.list()).filter((r) => r.path === '/api/v2/me/archive').at(-1)?.query,
    ).toEqual({
      page: '0',
      year: '2025',
    });
  });

  it('입장한 지난 공연이 없으면 빈 상태', async () => {
    server.use(...meHandlers.archiveEmpty);
    const { wrapper } = setup();
    const { result } = renderHook(() => useArchive(), { wrapper });
    await waitFor(() => expect(result.current.empty).toBe(true));
    expect(result.current.tabs).toEqual([{ year: null, label: '전체' }]);
  });
});

describe('회원 탈퇴 — useWithdraw(v1 DELETE /api/v1/auth/me)', () => {
  it('성공하면 캐시와 dd:session을 지우고 홈으로 하드 이동한다', async () => {
    const assign = vi.spyOn(browserLocation, 'assign').mockImplementation(() => {});
    startSession();
    const sent = recordRequests();
    const { wrapper, queryClient } = setup();
    await queryClient.fetchQuery(meQuery());
    const { result } = renderHook(() => useWithdraw(), { wrapper });
    await act(() => result.current.withdraw());
    expect(await writes(sent)).toMatchObject([
      { method: 'DELETE', path: '/api/v1/auth/me', credentials: 'include' },
    ]);
    expect(assign).toHaveBeenCalledWith('/');
    expect(readSessionFlag()).toBeNull();
    expect(queryClient.getQueryData(meQuery().queryKey)).toBeUndefined();
  });

  it('에러 분기 USER_400_6 → 서버 문구 토스트, 이동 없음', async () => {
    server.use(...userHandlers.masterBlocked);
    const assign = vi.spyOn(browserLocation, 'assign').mockImplementation(() => {});
    const { wrapper } = setup();
    const { result } = renderHook(() => useWithdraw(), { wrapper });
    await act(() => result.current.withdraw());
    expect(errorToast).toHaveBeenCalledWith(
      USER_ERROR_REASONS.USER_400_6[1],
      'mutation:USER_400_6',
    );
    expect(assign).not.toHaveBeenCalled();
    expect(sentEvents()).toEqual([]);
  });
});

describe('두 번 빨리 누르기(같은 틱 — 다시 그리기 전) — 요청은 한 번(직접 써 보기 2026-12-19)', () => {
  it('닉네임 [저장] — PM-2 한 번', async () => {
    const sent = recordRequests();
    const { result } = await renderProfile();
    const save = result.current.name.save;
    await act(async () => {
      await Promise.all([save('새닉네임'), save('새닉네임')]);
    });
    expect(await writes(sent)).toHaveLength(1);
  });

  it('프로필 이미지 고르기 — 업로드 · PM-2 한 벌', async () => {
    const sent = recordRequests();
    const { result } = await renderProfile();
    const reset = result.current.image.reset;
    await act(async () => {
      await Promise.all([reset(), reset()]);
    });
    expect(await writes(sent)).toHaveLength(1);
  });

  it('마케팅 수신 토글 — PM-2 한 번', async () => {
    const sent = recordRequests();
    const ctx = setup();
    await ctx.queryClient.fetchQuery(meQuery());
    const { result } = renderHook(() => useMarketingSetting(), { wrapper: ctx.wrapper });
    await waitFor(() => expect(result.current.value).toBe(false));
    const set = result.current.set;
    await act(async () => {
      await Promise.all([set(true), set(true)]);
    });
    expect(await writes(sent)).toHaveLength(1);
  });

  it('회원 탈퇴 — DELETE 한 번', async () => {
    vi.spyOn(browserLocation, 'assign').mockImplementation(() => {});
    startSession();
    const sent = recordRequests();
    const { wrapper, queryClient } = setup();
    await queryClient.fetchQuery(meQuery());
    const { result } = renderHook(() => useWithdraw(), { wrapper });
    const withdraw = result.current.withdraw;
    await act(async () => {
      await Promise.all([withdraw(), withdraw()]);
    });
    expect(await writes(sent)).toHaveLength(1);
    expect(sentEvents()).toEqual([['delete_account', {}]]);
  });
});

describe('관심 호스트 해제 두 번 빨리(같은 틱) — DELETE 한 번(직접 써 보기 2026-12-19)', () => {
  it('같은 행 [팔로잉] 두 번', async () => {
    const sent = recordRequests();
    const { wrapper } = setup();
    const { result } = renderHook(() => useFollowingHosts(), { wrapper });
    await waitFor(() => expect(result.current.listStatus).toBe('success'));
    const unfollow = result.current.unfollow;
    act(() => {
      unfollow(31);
      unfollow(31);
    });
    await waitFor(() => expect(result.current.isUnfollowing(31)).toBe(false));
    expect(await writes(sent)).toHaveLength(1);
    expect(sentEvents()).toEqual([['unfollow_host', {}]]);
  });
});
