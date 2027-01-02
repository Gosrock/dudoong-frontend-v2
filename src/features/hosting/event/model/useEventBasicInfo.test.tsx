import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { http } from 'msw';
import { type ReactNode, Suspense } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { saveStoredEvent, setStoredValidTicket, storedEvent } from '@/api/__mocks__/event-store';
import { resetHostMockState } from '@/api/__mocks__/host.handlers';
import { actAsRole } from '@/api/__mocks__/host-store';
import { resetHostingStore } from '@/api/__mocks__/hosting.handlers';
import {
  EVENT_ERROR_REASONS,
  type EventErrorCode,
  hostingEventSets,
} from '@/api/__mocks__/hosting-event.handlers';
import { server } from '@/api/__mocks__/server';
import { fileError } from '@/api/__mocks__/upload-handlers';
import {
  eventChecklistQuery,
  eventDetailQuery,
  eventManageQuery,
  MY_EVENTS_KEY,
} from '@/api/event/queries';
import { type EventManage, UpdateEventBasicRequestSchema } from '@/api/event/schema';
import { sentEvents } from '@/test/analytics';
import { errorToast, expectErrorToast } from '@/test/error-toast';
import { installLoggedInFetch } from '@/test/login-fetch';
import { holdResponse } from '@/test/lost-response';
import { createTestQueryClient } from '@/test/render';
import { recordRequests } from '@/test/requests';

import { type Geocoder, GeocoderUnavailableError, PLACE_ERROR } from './place';
import { useEventBasicInfo } from './useEventBasicInfo';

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

const NOW = () => new Date('2026-10-26T03:00:00Z');
const ROLLING_HALL = { latitude: 37.5509, longitude: 126.9219 };
/** 가짜 Geocoder — "없는 주소"만 못 찾는다 */
const fakeGeocode: Geocoder = vi.fn(async (address: string) =>
  address.includes('없는 주소') ? null : ROLLING_HALL,
);

/** 고스락(mock 사용자 마스터) 준비중 공연(장소 없음) */
const PREPARING = '140';
/** 등록된 공연(장소·상세주소 있음) */
const OPEN = '101';
/** 준비중 공연(140)은 문의처가 비어 있어 고스락(호스트 11) 대표 연락처로 미리 채운다(Q76) — 다른 칸을 저장하면 같이 간다 */
const GOSROCK_CONTACTS = [
  { type: 'INSTAGRAM', value: '@gosrock_official' },
  { type: 'YOUTUBE', value: 'https://www.youtube.com/@gosrock' },
  { type: 'EMAIL', value: 'gosrock@example.com' },
];

function setup(eventId: string, geocode: Geocoder = fakeGeocode) {
  const queryClient = createTestQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <Suspense fallback="불러오는 중">{children}</Suspense>
    </QueryClientProvider>
  );
  return {
    ...renderHook(() => useEventBasicInfo(eventId, { geocode, now: NOW }), {
      wrapper,
    }),
    queryClient,
  };
}
type Hook = ReturnType<typeof setup>['result'];
const loaded = (result: Hook) => waitFor(() => expect(result.current).not.toBeNull());
const writes = async (sent: ReturnType<typeof recordRequests>) =>
  (await sent.list()).filter((r) => r.method !== 'GET' && !r.path.endsWith('/images'));
const png = () => new File([new Uint8Array([0x89, 0x50])], 'poster.png', { type: 'image/png' });

async function save(result: Hook) {
  let ok: Awaited<ReturnType<Hook['current']['save']>> = false;
  await act(async () => {
    ok = await result.current.save();
  });
  return ok;
}

describe('기본 정보 — 장소(주소 → 좌표 → 공연장 이름·상세주소)', () => {
  it('주소를 고르면 좌표를 얻고, 저장 본문에 장소 4필드 + 상세주소를 모두 채운다 → 체크리스트 ①에 반영', async () => {
    const { result, queryClient } = setup(PREPARING);
    await loaded(result);
    await act(() => result.current.place.selectAddress(' 서울 마포구 어울마당로 35 '));
    expect(fakeGeocode).toHaveBeenCalledWith('서울 마포구 어울마당로 35');
    expect(result.current.values.place).toMatchObject({
      address: '서울 마포구 어울마당로 35',
      ...ROLLING_HALL,
    });
    act(() => {
      result.current.edit('place.name', '롤링홀');
      result.current.edit('place.detailAddress', '지하 1층');
    });
    const sent = recordRequests();
    expect(await save(result)).toBe(true);
    const [patch] = await writes(sent);
    expect(patch).toMatchObject({
      method: 'PATCH',
      path: '/api/v2/events/140/basic',
      body: {
        place: {
          name: '롤링홀',
          address: '서울 마포구 어울마당로 35',
          latitude: 37.5509,
          longitude: 126.9219,
          detailAddress: '지하 1층',
        },
      },
    });
    // 장소 + 미리 채운 문의처(Q76 — 서버에는 아직 없다)
    expect(Object.keys(patch!.body as object)).toEqual(['place', 'contacts']);
    expect((patch!.body as { contacts: unknown }).contacts).toEqual(GOSROCK_CONTACTS);
    expect(UpdateEventBasicRequestSchema.safeParse(patch!.body).success).toBe(true);
    // 응답(GE-3 모양)을 GE-3 키에 넣었다
    expect(
      queryClient.getQueryData<EventManage>(eventManageQuery(PREPARING).queryKey)?.place,
    ).toMatchObject({
      name: '롤링홀',
      detailAddress: '지하 1층',
    });
    expect(result.current.savedNotice.kind).toBe('saved');
    expect(result.current.status.dirty).toBe(false);
  });

  it('좌표를 못 얻으면 다른 주소를 고르게 하고 저장하지 않는다', async () => {
    const { result } = setup(PREPARING);
    await loaded(result);
    await act(() => result.current.place.selectAddress('없는 주소 1'));
    expect(result.current.place.lookupError).toBe(
      '이 주소의 위치를 찾지 못했어요. 다른 주소를 골라 주세요',
    );
    act(() => result.current.edit('place.name', '어딘가'));
    const sent = recordRequests();
    expect(await save(result)).toBe(false);
    expect(result.current.errors.place).toBe(
      '이 주소의 위치를 찾지 못했어요. 다른 주소를 골라 주세요',
    );
    expect(await writes(sent)).toEqual([]);
  });

  it('좌표를 찾는 중에 주소를 지우면 찾기도 끝나고, 늦게 온 좌표는 버린다(#894 주소 지우기)', async () => {
    let answer: (v: Awaited<ReturnType<Geocoder>>) => void = () => {};
    const slow: Geocoder = () => new Promise((resolve) => (answer = resolve));
    const { result } = setup(PREPARING, slow);
    await loaded(result);
    await act(async () => void result.current.place.selectAddress('서울 마포구 어울마당로 35'));
    expect(result.current.place.geocoding).toBe(true);
    await act(async () => void result.current.place.selectAddress(''));
    expect(result.current.place.geocoding).toBe(false);
    await act(async () => answer({ latitude: 37.5509, longitude: 126.9219 }));
    expect(result.current.values.place).toMatchObject({
      address: '',
      latitude: null,
      longitude: null,
    });
  });

  it('지도 SDK를 불러오지 못하면 주소 탓이 아닌 서비스 오류로 안내하고 저장하지 않는다(#92-1)', async () => {
    const unavailable: Geocoder = vi.fn(async () => {
      throw new GeocoderUnavailableError('Kakao Maps SDK load failed');
    });
    const { result } = setup(PREPARING, unavailable);
    await loaded(result);
    await act(() => result.current.place.selectAddress('서울 마포구 어울마당로 65'));
    expect(result.current.place.lookupError).toBe(PLACE_ERROR.mapUnavailable);
    expect(result.current.place.lookupError).not.toBe(PLACE_ERROR.geocode);
    act(() => result.current.edit('place.name', '어딘가'));
    const sent = recordRequests();
    expect(await save(result)).toBe(false);
    expect(await writes(sent)).toEqual([]);
  });

  it('장소 수정 시 상세주소만 바꿔도 detailAddress를 포함한 장소 전체를 보낸다', async () => {
    const { result } = setup(OPEN);
    await loaded(result);
    act(() => result.current.edit('place.detailAddress', '2층'));
    const sent = recordRequests();
    await save(result);
    expect((await writes(sent))[0]!.body).toEqual({
      place: {
        name: '홍대 롤링홀',
        address: '서울 마포구 어울마당로 35',
        latitude: 37.5509,
        longitude: 126.9219,
        detailAddress: '2층',
      },
    });
  });
});

describe('기본 정보 — 포스터 · 저장 · 등록된 공연', () => {
  it('포스터: PE-10(POSTER) 발급 → S3 PUT → 저장하면 posterImageKey로 PE-4', async () => {
    const { result } = setup(PREPARING);
    await loaded(result);
    const all = recordRequests();
    await act(() => result.current.poster.change(png()));
    expect(result.current.poster.changed).toBe(true);
    expect(result.current.poster.url).toMatch(/event\/140\//);
    await save(result);
    const list = await all.list();
    expect(list.map((r) => `${r.method} ${r.path.replace(/\/event\/.*$/, '/event/…')}`)).toEqual([
      'POST /api/v2/events/140/images',
      'PUT /event/…',
      'PATCH /api/v2/events/140/basic',
    ]);
    expect(list[0]!.body).toEqual({ purpose: 'POSTER', extension: 'PNG' });
    expect((list[2]!.body as { posterImageKey: string }).posterImageKey).toMatch(
      /^event\/140\/.+\.png$/,
    );
  });

  it('바뀐 것이 없으면 요청하지 않는다', async () => {
    const { result } = setup(OPEN);
    await loaded(result);
    const sent = recordRequests();
    expect(await save(result)).toBe(false);
    expect(await sent.list()).toEqual([]);
    expect(sentEvents()).toEqual([]);
  });

  it('저장 뒤 GE-7·GE-1·관객 공연 상세 공개 키를 무효화한다 — 공연 상세를 열면 바로 반영', async () => {
    const { result, queryClient } = setup(OPEN);
    await loaded(result);
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    act(() => result.current.edit('name', '고스락 제37회 정기공연(수정)'));
    await save(result);
    const keys = invalidate.mock.calls.map(([f]) => f?.queryKey);
    expect(keys).toEqual(
      expect.arrayContaining([
        eventChecklistQuery(OPEN).queryKey,
        MY_EVENTS_KEY,
        eventDetailQuery(OPEN).queryKey,
        ['events', OPEN, 'viewer'],
        ['events', OPEN, 'sections'],
      ]),
    );
    const detail = await queryClient.fetchQuery(eventDetailQuery(OPEN));
    expect(detail.name).toBe('고스락 제37회 정기공연(수정)');
  });

  it('등록된 공연을 저장하면 안내가 필요하다는 상태(registeredChanged), 티켓 여부는 잠겨 있다', async () => {
    const { result } = setup(OPEN);
    await loaded(result);
    expect(result.current.registered).toBe(true);
    expect(result.current.hasTicket.locked).toBe(true);
    act(() => result.current.hasTicket.set(false));
    expect(result.current.values.hasTicket).toBe(true);
    act(() => result.current.edit('name', '바꾼 이름'));
    await save(result);
    expect(result.current.savedNotice.kind).toBe('registeredChanged');
  });

  it('등록된 공연의 시작을 지금 이전으로 바꾸면 칸 오류 — 요청하지 않는다', async () => {
    const { result } = setup(OPEN);
    await loaded(result);
    act(() => result.current.edit('schedule.date', '2026-10-01'));
    const sent = recordRequests();
    expect(await save(result)).toBe(false);
    expect(result.current.errors.schedule).toBe('시작 시각은 지금 이후로 정해 주세요');
    expect(await writes(sent)).toEqual([]);
  });

  it('일정: 날짜 1칸 + 시각 — 종료 ≤ 시작이면 다음 날로 보낸다', async () => {
    const { result } = setup(PREPARING);
    await loaded(result);
    act(() => {
      result.current.edit('schedule.startTime', '23:00');
      result.current.edit('schedule.endTime', '01:00');
    });
    expect(result.current.schedule.range).toEqual({
      startAt: '2027.03.20 23:00',
      endAt: '2027.03.21 01:00',
      overnight: true,
    });
    const sent = recordRequests();
    await save(result);
    expect((await writes(sent))[0]!.body).toEqual({
      startAt: '2027.03.20 23:00',
      endAt: '2027.03.21 01:00',
      contacts: GOSROCK_CONTACTS,
    });
    expect(sentEvents()).toEqual([['save_event_info', { event_id: PREPARING, section: 'basic' }]]);
  });
});

describe('기본 정보 — 문의처 미리 채우기(Q76)', () => {
  it('문의처가 빈 공연은 호스트 대표 연락처로 채우고, 이탈 경고는 서지 않는다(저장하지 않음)', async () => {
    const sent = recordRequests();
    const { result } = setup(PREPARING);
    await waitFor(() => expect(result.current.values.contacts).toEqual(GOSROCK_CONTACTS));
    expect(result.current.status.dirty).toBe(false);
    expect(result.current.status.canSave).toBe(false);
    expect(await writes(sent)).toEqual([]);
  });

  it('미리 채운 문의처를 모두 지우면 빈 채로 저장되고, 저장 뒤 다시 채우지 않는다', async () => {
    const { result, queryClient } = setup(PREPARING);
    await waitFor(() => expect(result.current.values.contacts).toHaveLength(3));
    act(() => {
      result.current.contacts.remove(2);
      result.current.contacts.remove(1);
      result.current.contacts.remove(0);
    });
    expect(result.current.status.dirty).toBe(true);
    const sent = recordRequests();
    expect(await save(result)).toBe(true);
    expect((await writes(sent))[0]!.body).toEqual({ contacts: [] });
    expect(
      queryClient.getQueryData<EventManage>(eventManageQuery(PREPARING).queryKey)?.contacts,
    ).toEqual([]);
    expect(result.current.values.contacts).toEqual([{ type: null, value: '' }]);
    expect(result.current.status.dirty).toBe(false);
  });

  it('문의처가 있는 공연은 그대로 둔다(호스트를 읽지 않는다)', async () => {
    const sent = recordRequests();
    const { result, queryClient } = setup(OPEN);
    await loaded(result);
    const event = queryClient.getQueryData<EventManage>(eventManageQuery(OPEN).queryKey)!;
    expect(event.contacts.length).toBeGreaterThan(0);
    expect(result.current.values.contacts).toEqual(
      event.contacts.map((c) => ({ type: c.type, value: c.value })),
    );
    expect((await sent.list()).some((r) => r.path === `/api/v2/hosts/${event.hostId}`)).toBe(false);
  });

  it('문의처가 있던 공연에서 모두 지워 저장해도 호스트 대표 연락처로 다시 채우지 않는다(리뷰 #183)', async () => {
    const { result, queryClient } = setup(OPEN);
    await loaded(result);
    const count = result.current.values.contacts.length;
    act(() => {
      for (let i = count - 1; i >= 0; i -= 1) result.current.contacts.remove(i);
    });
    expect(await save(result)).toBe(true);
    expect(
      queryClient.getQueryData<EventManage>(eventManageQuery(OPEN).queryKey)?.contacts,
    ).toEqual([]);
    const sent = recordRequests();
    // 저장 뒤에도 호스트를 읽지 않고, 빈 칸 그대로(이탈 경고 없음)
    await new Promise((r) => setTimeout(r, 50));
    expect(result.current.values.contacts).toEqual([{ type: null, value: '' }]);
    expect(result.current.status.dirty).toBe(false);
    expect((await sent.list()).some((r) => /\/api\/v2\/hosts\/\d+$/.test(r.path))).toBe(false);
  });

  it('일반 멤버(읽기 전용)에게는 채우지 않는다', async () => {
    actAsRole(11, 'GUEST');
    const { result } = setup(PREPARING);
    await loaded(result);
    expect(result.current.values.contacts).toEqual([{ type: null, value: '' }]);
  });
});

describe('기본 정보 — 읽기 전용', () => {
  it('일반 멤버: 읽기 전용(role) — 바꾸지도 저장하지도 않는다', async () => {
    actAsRole(11, 'GUEST');
    const { result } = setup(PREPARING);
    await loaded(result);
    expect(result.current.canEdit).toBe(false);
    expect(result.current.readOnly?.reason).toBe('role');
    act(() => result.current.edit('name', '바꿈'));
    expect(result.current.values.name).toBe('고스락 신입 환영 공연(준비중)');
    const sent = recordRequests();
    await act(() => result.current.poster.change(png()));
    expect(await save(result)).toBe(false);
    expect(await sent.list()).toEqual([]);
  });

  it('지난 공연: 읽기 전용(ended)', async () => {
    const { result } = setup('90');
    await loaded(result);
    expect(result.current.readOnly?.reason).toBe('ended');
    expect(result.current.readOnly?.message).toBe('끝난 공연은 수정할 수 없어요');
  });
});

describe('기본 정보 — 에러 분기(patterns §24 P11)', () => {
  it.each<[EventErrorCode, 'schedule' | 'contacts' | 'tags', (r: Hook) => void]>([
    ['Event_400_2', 'schedule', (r) => r.current.edit('schedule.endTime', '21:00')],
    ['Event_400_24', 'schedule', (r) => r.current.edit('schedule.endTime', '21:00')],
    ['Event_400_20', 'contacts', (r) => r.current.edit('contacts.0.value', '@x')],
    ['Event_400_23', 'tags', (r) => r.current.tags.toggle(5)],
  ])('%s → %s 칸 오류, 토스트 없음 — 그 칸을 고치면 지운다', async (code, field, fix) => {
    server.use(...hostingEventSets.basicFails(140, code));
    const { result } = setup(PREPARING);
    await loaded(result);
    act(() => {
      result.current.edit('name', '바꾼 이름');
      result.current.contacts.setType(0, 'INSTAGRAM');
      result.current.edit('contacts.0.value', '@gosrock');
      result.current.tags.toggle(1);
      result.current.edit('schedule.endTime', '20:30');
    });
    // 안내가 칸에 붙었다 — 확인 창은 닫는다(patterns §6)
    expect(await save(result)).toBe('shown');
    expect(result.current.serverErrors[field]).toBeTruthy();
    expect(errorToast).not.toHaveBeenCalled();
    act(() => fix(result));
    expect(result.current.serverErrors[field]).toBeUndefined();
  });

  it('표에 없는 실패는 공용 토스트 + false — 등록된 공연의 저장 확인 창은 열린 채(patterns §6)', async () => {
    server.use(...hostingEventSets.basicFails(140, 'Event_400_21'));
    const { result } = setup(PREPARING);
    await loaded(result);
    act(() => result.current.edit('name', '바꾼 이름'));
    expect(await save(result)).toBe(false);
    expect(errorToast).toHaveBeenCalled();
  });

  it('Event_400_25(유효 티켓이 있는데 티켓 없음으로) → 티켓 여부 칸 오류', async () => {
    setStoredValidTicket(140, true);
    const { result } = setup(PREPARING);
    await loaded(result);
    act(() => result.current.hasTicket.set(false));
    expect(await save(result)).toBe('shown');
    expect(result.current.serverErrors.hasTicket).toBe(
      '티켓이 있는 공연은 티켓 없음으로 바꿀 수 없어요',
    );
  });

  it('Event_400_22(이 공연 포스터 key가 아님) → 올린 포스터를 버리고 "다시 올려 주세요"', async () => {
    server.use(...hostingEventSets.basicFails(140, 'Event_400_22'));
    const { result } = setup(PREPARING);
    await loaded(result);
    await act(() => result.current.poster.change(png()));
    expect(await save(result)).toBe('shown');
    expect(result.current.poster.changed).toBe(false);
    expect(result.current.poster.url).toBeNull();
    expect(result.current.poster.error).toBe('포스터를 다시 올려 주세요');
  });

  it.each([
    ['FILE_400_2', '업로드한 이미지를 찾을 수 없어요. 다시 올려 주세요', true],
    ['FILE_400_3', '10MB 이하의 사진만 올릴 수 있어요', false],
    ['FILE_400_4', 'JPG·PNG 이미지만 올릴 수 있어요', false],
  ] as const)(
    '%s(서버가 올린 포스터를 확인하고 거절 — #1014) → 올린 포스터를 버리고 코드별 문구, 3·4는 [다시 시도] 없음',
    async (code, message, canRetry) => {
      server.use(
        http.patch('*/api/v2/events/140/basic', ({ request }) => fileError(request, code), {
          once: true,
        }),
      );
      const { result } = setup(PREPARING);
      await loaded(result);
      await act(() => result.current.poster.change(png()));
      expect(result.current.poster.canRetry).toBe(true);
      expect(await save(result)).toBe('shown');
      expect(result.current.poster).toMatchObject({
        changed: false,
        url: null,
        error: message,
        canRetry,
      });
      expect(errorToast).not.toHaveBeenCalled();
      // 다시 고르면 [다시 시도]도 돌아온다
      await act(() => result.current.poster.change(png()));
      expect(result.current.poster.canRetry).toBe(true);
    },
  );

  it('Event_400_17(정산중·지난 공연) → 서버 문구 토스트 + GE-3을 다시 읽는다', async () => {
    server.use(...hostingEventSets.basicFails(140, 'Event_400_17'));
    const { result, queryClient } = setup(PREPARING);
    await loaded(result);
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    act(() => result.current.edit('name', '바꿈'));
    expect(await save(result)).toBe('shown');
    expectErrorToast('Event_400_17', EVENT_ERROR_REASONS.Event_400_17);
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: eventManageQuery(PREPARING).queryKey,
      exact: true,
    });
  });

  it('S3 PUT 실패 → 포스터 자리 오류, retry()는 같은 파일로 발급부터 다시', async () => {
    const { http, HttpResponse } = await import('msw');
    const { MOCK_S3_ORIGIN } = await import('@/api/__mocks__/upload-handlers');
    server.use(
      http.put(`${MOCK_S3_ORIGIN}/*`, () => new HttpResponse(null, { status: 403 }), {
        once: true,
      }),
    );
    const { result } = setup(PREPARING);
    await loaded(result);
    const sent = recordRequests();
    await act(() => result.current.poster.change(png()));
    expect(result.current.poster.error).toBe('이미지를 올리지 못했어요. 다시 시도해 주세요');
    await act(() => result.current.poster.retry());
    expect(result.current.poster.error).toBeNull();
    expect(result.current.poster.changed).toBe(true);
    expect((await sent.list()).filter((r) => r.path.endsWith('/images'))).toHaveLength(2);
  });
});

describe('기본 정보 — 다시 읽은 서버 값(코드 리뷰 5-2)', () => {
  const renameByOther = () =>
    saveStoredEvent({ ...storedEvent(140)!, name: '다른 매니저가 바꾼 이름' });

  it('손대지 않았으면 따라가고, 미리 채운 문의처는 그대로다', async () => {
    const { result, queryClient } = setup(PREPARING);
    await waitFor(() => expect(result.current?.values.contacts).toHaveLength(3));
    renameByOther();
    await act(() => queryClient.refetchQueries(eventManageQuery(PREPARING)));
    await waitFor(() => expect(result.current.values.name).toBe('다른 매니저가 바꾼 이름'));
    expect(result.current.values.contacts).toHaveLength(3);
    expect(result.current.status.dirty).toBe(false);
  });

  it('편집 중이면 쓰던 값을 덮지 않는다', async () => {
    const { result, queryClient } = setup(PREPARING);
    await loaded(result);
    act(() => result.current.edit('name', '쓰는 중'));
    renameByOther();
    await act(() => queryClient.refetchQueries(eventManageQuery(PREPARING)));
    expect(result.current.values.name).toBe('쓰는 중');
  });
});

describe('기본 정보 — 저장(전수 리뷰 5-3 · 5-4 · 5-5)', () => {
  /** 다시 읽은 값이 훅에 닿을 때까지(구독 알림은 setTimeout 0) */
  const rendered = () => act(() => new Promise((resolve) => setTimeout(resolve, 20)));

  it('칸 오류가 있어도 [저장하기]를 누를 수 있고, 누르면 요청 없이 오류가 보인다(5-3)', async () => {
    const { result } = setup(PREPARING);
    await loaded(result);
    act(() => result.current.edit('name', ''));
    expect(result.current.status.canSave).toBe(true);
    expect(result.current.status.valid).toBe(false);
    expect(result.current.status.canPreview).toBe(false);
    const sent = recordRequests();
    expect(await save(result)).toBe(false);
    expect(await writes(sent)).toEqual([]);
    expect(result.current.status.attempted).toBe(true);
    expect(result.current.errors.name).toEqual(expect.any(String));
  });

  it('여는 사이 다른 매니저가 문의처를 바꿨으면 이름만 고친 저장에 옛 문의처를 싣지 않는다(5-4)', async () => {
    const { result, queryClient } = setup(OPEN);
    await loaded(result);
    act(() => result.current.edit('name', '이름만 바꿈'));
    saveStoredEvent({
      ...storedEvent(101)!,
      contacts: [{ type: 'EMAIL', value: 'other@example.com' }],
    });
    await act(() => queryClient.refetchQueries(eventManageQuery(OPEN)));
    await rendered();
    const sent = recordRequests();
    expect(await save(result)).toBe(true);
    expect((await writes(sent))[0]!.body).toEqual({ name: '이름만 바꿈' });
    expect(storedEvent(101)!.contacts).toEqual([{ type: 'EMAIL', value: 'other@example.com' }]);
  });

  it('미리 채운 뒤 다른 매니저가 문의처를 넣었으면 미리 채운 값으로 덮지 않는다(5-4)', async () => {
    const { result, queryClient } = setup(PREPARING);
    await waitFor(() => expect(result.current?.values.contacts).toHaveLength(3));
    act(() => result.current.edit('name', '이름만 바꿈'));
    saveStoredEvent({
      ...storedEvent(140)!,
      contacts: [{ type: 'EMAIL', value: 'other@example.com' }],
    });
    await act(() => queryClient.refetchQueries(eventManageQuery(PREPARING)));
    await rendered();
    const sent = recordRequests();
    expect(await save(result)).toBe(true);
    expect((await writes(sent))[0]!.body).toEqual({ name: '이름만 바꿈' });
  });

  it('저장 요청 중에 고친 칸은 남고, 다음 저장에 그 칸만 보낸다(5-5)', async () => {
    const { result } = setup(OPEN);
    await loaded(result);
    act(() => result.current.edit('name', '첫 이름'));
    const gate = holdResponse('patch', '*/api/v2/events/:eventId/basic');
    let saving: Promise<unknown> = Promise.resolve();
    act(() => void (saving = result.current.save()));
    await gate.arrived;
    act(() => {
      result.current.edit('name', '이어서 고친 이름');
      result.current.contacts.add();
    });
    const last = result.current.values.contacts.length - 1;
    act(() => {
      result.current.contacts.setType(last, 'EMAIL');
      result.current.edit(`contacts.${last}.value`, 'more@example.com');
    });
    gate.release();
    await act(() => saving);
    expect(result.current.values.name).toBe('이어서 고친 이름');
    expect(result.current.values.contacts.at(-1)!.value).toBe('more@example.com');
    expect(result.current.contacts.rows).toHaveLength(result.current.values.contacts.length);
    expect(result.current.status.dirty).toBe(true);
    const sent = recordRequests();
    expect(await save(result)).toBe(true);
    const body = (await writes(sent))[0]!.body as Record<string, unknown>;
    expect(Object.keys(body).sort()).toEqual(['contacts', 'name']);
    expect(result.current.status.dirty).toBe(false);
  });
});

describe('기본 정보 — 취소·환불 기준(#848)', () => {
  it('고치면 그 칸만 보내고, 비우면 ""를 보낸다', async () => {
    const { result } = setup(OPEN);
    await loaded(result);
    expect(result.current.values.refundPolicy).toBe('');
    act(() => result.current.edit('refundPolicy', '3일 전까지 전액\n당일 불가'));
    const sent = recordRequests();
    expect(await save(result)).toBe(true);
    expect((await writes(sent))[0]!.body).toEqual({ refundPolicy: '3일 전까지 전액\n당일 불가' });
    expect(result.current.status.dirty).toBe(false);
    act(() => result.current.edit('refundPolicy', ''));
    expect(await save(result)).toBe(true);
    expect((await writes(sent)).at(-1)!.body).toEqual({ refundPolicy: '' });
    expect(storedEvent(101)!.refundPolicy.hostPolicy).toBeNull();
  });
});
