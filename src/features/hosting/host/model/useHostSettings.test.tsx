import { type QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { Component, type ReactNode, Suspense } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { resetHostMockState } from '@/api/__mocks__/host.handlers';
import { actAsRole, editHostProfile, membersOf } from '@/api/__mocks__/host-store';
import { resetHostingStore } from '@/api/__mocks__/hosting.handlers';
import { errors, ok } from '@/api/__mocks__/respond';
import { server } from '@/api/__mocks__/server';
import { fileError, MOCK_S3_ORIGIN } from '@/api/__mocks__/upload-handlers';
import { hostDetailQuery, hostViewerQuery, MY_HOSTS_KEY } from '@/api/host/queries';
import { UpdateHostRequestSchema } from '@/api/host/schema';
import { meQuery } from '@/api/me/queries';
import { hostingAccessOfError } from '@/features/hosting/access/model/hosting-access';
import { typeInto } from '@/features/hosting/shared/model/rhf-test';
import { errorToast } from '@/test/error-toast';
import { installLoggedInFetch } from '@/test/login-fetch';
import { holdResponse } from '@/test/lost-response';
import { createTestQueryClient } from '@/test/render';
import { recordRequests } from '@/test/requests';

import { useHostSettings } from './useHostSettings';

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
});

/** 경계(`AsyncBoundary rejected`) 대신 — 조회 에러를 받아 둔다 */
class Catch extends Component<
  { children: ReactNode; onError: (e: unknown) => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    this.props.onError(error);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function setup(hostId = '11', queryClient: QueryClient = createTestQueryClient()) {
  const onError = vi.fn();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <Catch onError={onError}>
        <Suspense fallback="불러오는 중">{children}</Suspense>
      </Catch>
    </QueryClientProvider>
  );
  return { ...renderHook(() => useHostSettings(hostId), { wrapper }), queryClient, onError };
}

type Hook = ReturnType<typeof setup>['result'];
const loaded = (result: Hook) => waitFor(() => expect(result.current).not.toBeNull());
const writes = async (sent: ReturnType<typeof recordRequests>) =>
  (await sent.list()).filter((r) => r.method !== 'GET');
const png = () => new File([new Uint8Array([0x89, 0x50])], 'logo.png', { type: 'image/png' });

describe('호스트 설정 — 접근(비멤버 403 · 일반 멤버 읽기 전용)', () => {
  it('마스터: GH-3 viewer(쿠키)로 채우고 편집할 수 있다 — 연락처는 원문', async () => {
    const sent = recordRequests();
    const { result } = setup();
    await loaded(result);
    expect(result.current.access).toBe('ok');
    expect(result.current.canEdit).toBe(true);
    expect(result.current.values.name).toBe('고스락');
    expect(result.current.values.contacts.map((c) => c.value)).toContain('gosrock@example.com');
    // GH-3은 공개라 비멤버도 200이다 — G+ 조회 GH-6을 같이 읽어 접근을 가린다(SUPER_ADMIN 판정, 2026-10-31)
    expect(
      (await sent.list())
        .map((r) => [r.method, r.path, r.credentials])
        .sort((a, b) => String(a[1]).localeCompare(String(b[1]))),
    ).toEqual([
      ['GET', '/api/v2/hosts/11', 'include'],
      ['GET', '/api/v2/hosts/11/members', 'include'],
    ]);
  });

  it('비멤버: GH-3은 200 + myRole null이지만 GH-6이 403 → 경계가 공용 403', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { onError } = setup('12');
    await waitFor(() => expect(onError).toHaveBeenCalled());
    expect(hostingAccessOfError(onError.mock.calls[0]![0])).toBe('forbidden');
  });

  it('SUPER_ADMIN(비멤버인데 GH-6 성공 + myRole null): 매니저처럼 편집할 수 있다', async () => {
    server.use(http.get('*/api/v2/hosts/12/members', () => ok(membersOf(12))));
    const { result } = setup('12');
    await loaded(result);
    expect(result.current.access).toBe('ok');
    expect(result.current.canEdit).toBe(true);
  });

  it('일반 멤버: 읽기 전용 — 저장하지 않는다', async () => {
    actAsRole(11, 'GUEST');
    const sent = recordRequests();
    const { result } = setup();
    await loaded(result);
    expect(result.current.access).toBe('ok');
    expect(result.current.canEdit).toBe(false);
    typeInto(result.current.form, 'name', '바꾼 이름');
    expect(result.current.canSave).toBe(false);
    let saved: boolean | undefined;
    await act(async () => {
      saved = await result.current.save();
    });
    expect(saved).toBe(false);
    expect(await writes(sent)).toEqual([]);
  });

  it('매니저: 편집할 수 있다', async () => {
    actAsRole(11, 'MANAGER');
    const { result } = setup();
    await loaded(result);
    expect(result.current.canEdit).toBe(true);
  });
});

describe('호스트 설정 — 저장(PH-4, 바뀐 필드만)', () => {
  it('바뀐 것이 없으면 요청하지 않는다', async () => {
    const sent = recordRequests();
    const { result } = setup();
    await loaded(result);
    expect(result.current.dirty).toBe(false);
    await act(() => result.current.save());
    expect(await writes(sent)).toEqual([]);
  });

  it('이름·연락처를 바꾸면 그 두 필드만 PATCH — 응답을 viewer 키에 넣고 공개 GH-3·GH-1·GM-1을 무효화, 폼은 새 기준', async () => {
    const sent = recordRequests();
    const { result, queryClient } = setup();
    await loaded(result);
    typeInto(result.current.form, 'name', ' 고스락 밴드 ');
    act(() => result.current.contacts.add());
    act(() => result.current.contacts.setType(3, 'PHONE'));
    typeInto(result.current.form, 'contacts.3.value', '01012345678');
    expect(result.current.dirty).toBe(true);
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    let saved: boolean | undefined;
    await act(async () => {
      saved = await result.current.save();
    });
    expect(saved).toBe(true);
    const [patch] = await writes(sent);
    expect(patch).toMatchObject({ method: 'PATCH', path: '/api/v2/hosts/11' });
    expect(Object.keys(patch!.body as object).sort()).toEqual(['contacts', 'name']);
    expect(UpdateHostRequestSchema.parse(patch!.body)).toEqual({
      name: '고스락 밴드',
      contacts: [
        { type: 'INSTAGRAM', value: '@gosrock_official' },
        { type: 'YOUTUBE', value: 'https://www.youtube.com/@gosrock' },
        { type: 'EMAIL', value: 'gosrock@example.com' },
        { type: 'PHONE', value: '01012345678' },
      ],
    });
    expect(queryClient.getQueryData(hostViewerQuery('11').queryKey)).toMatchObject({
      name: '고스락 밴드',
      myRole: 'MASTER',
    });
    expect(result.current.dirty).toBe(false);
    expect(result.current.values.name).toBe('고스락 밴드');
    const keys = invalidate.mock.calls.map(([f]) => f?.queryKey);
    expect(keys).toEqual(
      expect.arrayContaining([hostDetailQuery('11').queryKey, MY_HOSTS_KEY, meQuery().queryKey]),
    );
  });

  it('소개를 비우면 introduce ""를 보낸다', async () => {
    const sent = recordRequests();
    const { result } = setup();
    await loaded(result);
    typeInto(result.current.form, 'introduce', '');
    await act(() => result.current.save());
    expect((await writes(sent))[0]!.body).toEqual({ introduce: '' });
    expect(result.current.host.introduce).toBeNull();
  });

  it('칸 오류가 있으면 요청하지 않고 attempted만 켠다', async () => {
    const sent = recordRequests();
    const { result } = setup();
    await loaded(result);
    typeInto(result.current.form, 'name', '  ');
    await act(() => result.current.save());
    expect(await writes(sent)).toEqual([]);
    expect(result.current.attempted).toBe(true);
    expect(result.current.errors.name).toBe('호스트 이름을 입력해 주세요');
  });

  it('에러 분기 HOST_400_16(연락처 형식) → 연락처 영역 오류, 토스트 없음 — 연락처를 고치면 지운다', async () => {
    server.use(
      http.patch('*/api/v2/hosts/11', () =>
        HttpResponse.json(
          {
            success: false,
            status: 400,
            code: 'HOST_400_16',
            reason: '연락처 형식을 다시 확인해 주세요.',
          },
          { status: 400 },
        ),
      ),
    );
    const { result } = setup();
    await loaded(result);
    typeInto(result.current.form, 'contacts.0.value', '@changed');
    await act(() => result.current.save());
    expect(result.current.contacts.serverError).toBe('연락처 형식을 확인해 주세요');
    expect(errorToast).not.toHaveBeenCalled();
    typeInto(result.current.form, 'contacts.0.value', '@changed2');
    expect(result.current.contacts.serverError).toBeNull();
  });

  it('표에 없는 실패(5xx)는 공용 토스트로 간다', async () => {
    server.use(http.patch('*/api/v2/hosts/11', ({ request }) => errors.serverError(request)));
    const { result } = setup();
    await loaded(result);
    typeInto(result.current.form, 'name', '새 이름');
    await act(() => result.current.save());
    expect(errorToast).toHaveBeenCalledWith(
      '일시적인 오류가 발생했어요. 문제가 계속되면 고객센터로 문의해 주세요.',
      'mutation:GLOBAL_500_1',
    );
    expect(result.current.dirty).toBe(true);
  });
});

describe('호스트 이미지 — PH-15 발급 → S3 PUT → PH-4', () => {
  it('프로필 이미지를 올리면 폼에 key, 저장하면 profileImageKey로 PH-4 — 응답 이미지 주소가 새 기준', async () => {
    const sent = recordRequests();
    const { result } = setup();
    await loaded(result);
    await act(() => result.current.images.PROFILE.change(png()));
    expect(result.current.images.PROFILE.changed).toBe(true);
    const lines = (await sent.lines()).filter((l) => !l.startsWith('GET'));
    expect(lines[0]).toBe('POST /api/v2/hosts/11/images');
    expect(lines[1]).toMatch(/^PUT \/host\/11\/[0-9a-f-]{36}\.png$/);
    const [issue] = await writes(sent);
    expect(issue!.body).toEqual({ purpose: 'PROFILE', extension: 'PNG' });
    await act(() => result.current.save());
    const patch = (await writes(sent)).find((r) => r.method === 'PATCH')!;
    expect(patch.body).toEqual({
      profileImageKey: expect.stringMatching(/^host\/11\/[0-9a-f-]{36}\.png$/),
    });
    // 서버는 확인한 이미지를 새 key로 옮겨 저장한다(#1014) — 새 기준은 올린 key가 아닌 응답 주소
    expect(result.current.host.profileImageUrl).toMatch(/\/host\/11\/[0-9a-f-]{36}\.png$/);
    expect(result.current.host.profileImageUrl).not.toContain(
      (patch.body as { profileImageKey: string }).profileImageKey,
    );
    expect(result.current.images.PROFILE.url).toBe(result.current.host.profileImageUrl);
    expect(result.current.images.PROFILE.changed).toBe(false);
  });

  it('기본 이미지로 되돌리면 coverImageKey ""', async () => {
    const sent = recordRequests();
    const { result } = setup();
    await loaded(result);
    act(() => result.current.images.COVER.reset());
    expect(result.current.images.COVER.url).toBeNull();
    await act(() => result.current.save());
    expect((await writes(sent)).at(-1)!.body).toEqual({ coverImageKey: '' });
    expect(result.current.host.coverImageUrl).toBeNull();
  });

  it('S3 PUT 실패 → 그 자리 오류(토스트 없음), retry()는 같은 파일로 발급부터 다시', async () => {
    let puts = 0;
    server.use(
      http.put(`${MOCK_S3_ORIGIN}/*`, () => {
        puts += 1;
        return new HttpResponse(null, { status: puts === 1 ? 403 : 200 });
      }),
    );
    const sent = recordRequests();
    const { result } = setup();
    await loaded(result);
    await act(() => result.current.images.COVER.change(png()));
    expect(result.current.images.COVER.error).toBe('이미지를 올리지 못했어요. 다시 시도해 주세요.');
    expect(result.current.images.COVER.changed).toBe(false);
    expect(errorToast).not.toHaveBeenCalled();
    await act(() => result.current.images.COVER.retry());
    expect(result.current.images.COVER.error).toBeNull();
    expect(result.current.images.COVER.changed).toBe(true);
    expect((await sent.lines()).filter((l) => l.startsWith('POST'))).toEqual([
      'POST /api/v2/hosts/11/images',
      'POST /api/v2/hosts/11/images',
    ]);
  });

  it('JPG·PNG가 아니면 요청 없이 그 자리 오류', async () => {
    const sent = recordRequests();
    const { result } = setup();
    await loaded(result);
    await act(() =>
      result.current.images.PROFILE.change(new File(['x'], 'a.gif', { type: 'image/gif' })),
    );
    expect(result.current.images.PROFILE.error).toBe('JPG, JPEG, PNG 파일만 올릴 수 있어요.');
    expect(await writes(sent)).toEqual([]);
  });

  it('에러 분기 HOST_400_17(이 호스트의 이미지가 아님) → 올린 이미지를 버리고 그 자리 "다시 올려 주세요", 토스트 없음', async () => {
    server.use(
      http.patch('*/api/v2/hosts/11', () =>
        HttpResponse.json(
          {
            success: false,
            status: 400,
            code: 'HOST_400_17',
            reason: '이미지를 다시 올려 주세요.',
          },
          { status: 400 },
        ),
      ),
    );
    const { result } = setup();
    await loaded(result);
    const before = result.current.images.PROFILE.url;
    await act(() => result.current.images.PROFILE.change(png()));
    typeInto(result.current.form, 'name', '새 이름');
    await act(() => result.current.save());
    expect(result.current.images.PROFILE).toMatchObject({
      url: before,
      changed: false,
      error: '이미지를 다시 올려 주세요',
    });
    // 다른 칸 변경은 남는다
    expect(result.current.values.name).toBe('새 이름');
    expect(errorToast).not.toHaveBeenCalled();
  });

  it.each([
    ['FILE_400_2', '업로드한 이미지를 찾을 수 없어요. 다시 올려 주세요.'],
    ['FILE_400_3', '10MB 이하의 사진만 올릴 수 있어요.'],
    ['FILE_400_4', 'JPG, JPEG, PNG 파일만 올릴 수 있어요.'],
  ] as const)(
    '에러 분기 %s(서버가 올린 파일을 확인하고 거절 — #1014) → 새로 올린 자리만 버리고 코드별 문구, 토스트 없음',
    async (code, message) => {
      server.use(
        http.patch('*/api/v2/hosts/11', ({ request }) => fileError(request, code), { once: true }),
      );
      const sent = recordRequests();
      const { result } = setup();
      await loaded(result);
      const before = result.current.images.PROFILE.url;
      await act(() => result.current.images.PROFILE.change(png()));
      act(() => result.current.images.COVER.reset());
      await act(() => result.current.save());
      expect(result.current.images.PROFILE).toMatchObject({
        url: before,
        changed: false,
        error: message,
      });
      // 지운 자리(`''`)는 남는다 — 그 자리에는 오류를 달지 않는다
      expect(result.current.images.COVER).toMatchObject({ url: null, changed: true, error: null });
      expect(errorToast).not.toHaveBeenCalled();
      // 서버가 지운 key는 다시 보내지 않는다 — 다시 저장하면 커버만
      await act(() => result.current.save());
      const patches = (await writes(sent)).filter((r) => r.method === 'PATCH');
      expect(patches.at(-1)!.body).toEqual({ coverImageKey: '' });
    },
  );

  it('mock: 이미 저장한 업로드 key를 다시 보내면 FILE_400_2(서버가 새 key로 옮기고 원본을 지운다 — #1014)', async () => {
    const issue = await fetch('http://localhost:8080/api/v2/hosts/11/images', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ purpose: 'PROFILE', extension: 'PNG' }),
    });
    const { key } = ((await issue.json()) as { data: { key: string } }).data;
    const patch = () =>
      fetch('http://localhost:8080/api/v2/hosts/11', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ profileImageKey: key }),
      }).then((r) => r.json() as Promise<{ data?: { profileImageUrl: string }; code?: string }>);
    const first = await patch();
    expect(first.data!.profileImageUrl).toMatch(/\/host\/11\/[0-9a-f-]{36}\.png$/);
    expect(first.data!.profileImageUrl).not.toContain(key);
    expect(await patch()).toMatchObject({ code: 'FILE_400_2' });
  });

  it('mock도 다른 호스트에 발급한 key는 HOST_400_17로 막는다', async () => {
    const res = await fetch('http://localhost:8080/api/v2/hosts/11', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ profileImageKey: 'host/12/00000000-0000-4000-8000-000000000001.png' }),
    });
    expect(await res.json()).toMatchObject({ code: 'HOST_400_17' });
  });
});

describe('호스트 설정 — 다시 읽은 서버 값(코드 리뷰 5-2)', () => {
  const renameByOther = () => editHostProfile(11, { name: '다른 매니저가 바꾼 이름' });

  it('손대지 않았으면 따라가고, 편집 중이면 쓰던 값을 덮지 않는다', async () => {
    const { result, queryClient } = setup();
    await loaded(result);
    renameByOther();
    await act(() => queryClient.refetchQueries(hostViewerQuery('11')));
    await waitFor(() => expect(result.current.values.name).toBe('다른 매니저가 바꾼 이름'));
    expect(result.current.dirty).toBe(false);

    act(() => result.current.form.setValue('name', '쓰는 중', { shouldDirty: true }));
    editHostProfile(11, { name: '또 바꾼 이름' });
    await act(() => queryClient.refetchQueries(hostViewerQuery('11')));
    expect(result.current.values.name).toBe('쓰는 중');
  });
});

describe('호스트 설정 — 요청 중에 한 일(전수 리뷰 5-5 · 7-2)', () => {
  it('저장 요청 중에 고친 칸은 남고, 저장한 이미지 key는 다시 보내지 않는다(5-5)', async () => {
    const { result } = setup();
    await loaded(result);
    await act(() => result.current.images.COVER.change(png()));
    const gate = holdResponse('patch', '*/api/v2/hosts/:hostId');
    let saving: Promise<unknown> = Promise.resolve();
    act(() => void (saving = result.current.save()));
    await gate.arrived;
    typeInto(result.current.form, 'introduce', '이어서 쓴 소개');
    act(() => result.current.images.PROFILE.reset());
    gate.release();
    await act(() => saving);
    expect(result.current.values.introduce).toBe('이어서 쓴 소개');
    expect(result.current.images.COVER.changed).toBe(false);
    expect(result.current.dirty).toBe(true);
    const sent = recordRequests();
    await act(() => result.current.save());
    expect((await writes(sent))[0]!.body).toEqual({
      introduce: '이어서 쓴 소개',
      profileImageKey: '',
    });
    expect(result.current.dirty).toBe(false);
  });

  it('프로필을 올리는 동안 고른 커버도 올라간다(7-2)', async () => {
    const { result } = setup();
    await loaded(result);
    const gate = holdResponse('put', `${MOCK_S3_ORIGIN}/*`);
    let profile: Promise<unknown> = Promise.resolve();
    act(() => void (profile = result.current.images.PROFILE.change(png())));
    await gate.arrived;
    expect(result.current.images.PROFILE.uploading).toBe(true);
    expect(result.current.images.COVER.uploading).toBe(false);
    await act(() => result.current.images.COVER.change(png()));
    expect(result.current.images.COVER.changed).toBe(true);
    // 하나라도 올리는 중이면 저장하지 않는다
    expect(result.current.canSave).toBe(false);
    expect(result.current.images.PROFILE.uploading).toBe(true);
    gate.release();
    await act(() => profile);
    expect(result.current.images.PROFILE.changed).toBe(true);
    expect(result.current.canSave).toBe(true);
  });
});

it('저장 요청 중에 [다시 시도]가 같은 문구로 또 실패하면 안내가 남는다(#600 리뷰)', async () => {
  const { result } = setup();
  await loaded(result);
  server.use(http.put(`${MOCK_S3_ORIGIN}/*`, () => new HttpResponse(null, { status: 403 })));
  await act(() => result.current.images.COVER.change(png()));
  const message = result.current.images.COVER.error;
  expect(message).not.toBeNull();
  typeInto(result.current.form, 'introduce', '새 소개');
  const gate = holdResponse('patch', '*/api/v2/hosts/:hostId');
  let saving: Promise<unknown> = Promise.resolve();
  act(() => void (saving = result.current.save()));
  await gate.arrived;
  await act(() => result.current.images.COVER.retry());
  gate.release();
  await act(() => saving);
  expect(result.current.values.introduce).toBe('새 소개');
  expect(result.current.images.COVER.error).toBe(message);
});
