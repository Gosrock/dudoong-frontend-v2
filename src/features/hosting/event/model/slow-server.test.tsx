import { useInfiniteQuery } from '@tanstack/react-query';
import { act } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createStoredEvent, saveStoredEvent, storedEvent } from '@/api/__mocks__/event-store';
import { HOST_GOSROCK } from '@/api/__mocks__/fixtures/event';
import { resetHostMockState } from '@/api/__mocks__/host.handlers';
import { resetHostingStore } from '@/api/__mocks__/hosting.handlers';
import { resetMeStore } from '@/api/__mocks__/me.handlers';
import { myEventsQuery } from '@/api/event/queries';
import { typeInto } from '@/features/hosting/shared/model/rhf-test';
import { installLoggedInFetch } from '@/test/login-fetch';
import { open, run } from '@/test/slow-server';

import { useEventBasicInfo } from './useEventBasicInfo';
import { useEventDashboard } from './useEventDashboard';
import { useEventSections } from './useEventSections';
import { useNewEventWizard } from './useNewEventWizard';

const nav = vi.hoisted(() => ({
  router: { replace: vi.fn(), push: vi.fn() },
  search: { value: '' },
}));
vi.mock('next/navigation', () => ({
  useRouter: () => nav.router,
  useSearchParams: () => new URLSearchParams(nav.search.value),
}));

let restore: () => void;
const resetStores = () => {
  resetHostMockState();
  resetHostingStore();
  resetMeStore();
};
beforeEach(() => {
  resetStores();
  nav.search.value = '';
  restore = installLoggedInFetch();
});
afterEach(() => {
  vi.restoreAllMocks();
  nav.router.replace.mockReset();
  nav.router.push.mockReset();
  restore();
  resetStores();
});

const EVENT = '101';

describe('공연 — 느린 서버(patterns §6)', () => {
  it('등록(PE-8) — 바로 등록 후 모드로', async () => {
    const e = createStoredEvent({
      host: HOST_GOSROCK,
      name: '느린 공연',
      startAt: '2030.05.01 19:00',
      endAt: '2030.05.01 21:00',
      hasTicket: false,
    });
    saveStoredEvent({
      ...storedEvent(e.eventId)!,
      posterImageKey: `event/${e.eventId}/poster.png`,
      place: { name: '롤링홀', address: '서울', detailAddress: null, latitude: 1, longitude: 2 },
      contacts: [{ type: 'INSTAGRAM', value: '@band' }],
      sections: [
        {
          sectionId: 1,
          title: '공연 소개',
          content: '<p>소개</p>',
          contentFormat: 'HTML',
          sortOrder: 0,
        },
      ],
    });
    const { result, stall } = await open(() => useEventDashboard(String(e.eventId)));
    expect(result.current.canRegister).toBe(true);
    stall();
    expect(await run(() => result.current.register())).toBe(true);
    expect(result.current.registering).toBe(false);
    expect(result.current.mode).toBe('registered');
  });

  it('기본 정보 저장(PE-4)', async () => {
    const { result, stall } = await open(() => {
      useInfiniteQuery(myEventsQuery());
      return useEventBasicInfo(EVENT, {
        geocode: async () => null,
        now: () => new Date('2026-10-26T03:00:00Z'),
      });
    });
    act(() => result.current.edit('name', '느린 서버 공연'));
    stall();
    expect(await run(() => result.current.save())).toBe(true);
    expect(result.current.status.dirty).toBe(false);
  });

  it('상세 정보 저장(PE-6)', async () => {
    const { result, stall } = await open(() => useEventSections('140'));
    act(() => result.current.tabs.setContent(result.current.sections[0]!.key, '<p>소개</p>'));
    stall();
    expect(await run(() => result.current.save())).toBe(true);
    expect(result.current.status.dirty).toBe(false);
  });

  const useWizard = () => useNewEventWizard({ now: () => new Date('2026-10-26T03:00:00Z') });

  it('간편 공연 만들기(PE-2) — 바로 대시보드로', async () => {
    nav.search.value = 'step=2&hostId=11';
    const { result, stall } = await open(useWizard);
    act(() => {
      result.current.setName('겨울 공연');
      result.current.setSchedule({ date: '2027-01-15', startTime: '19:00', endTime: '21:00' });
      result.current.setHasTicket(false);
    });
    stall();
    expect(await run(() => result.current.submit())).not.toBe('waiting');
    expect(nav.router.replace).toHaveBeenCalledWith('/hosting/events/7001/dashboard?created=1');
  });

  it('간편 공연 만들기 Step1의 호스트 만들기(PH-2) — 만든 호스트가 골라진 채 Step2로', async () => {
    const { result, stall } = await open(useWizard);
    act(() => result.current.startCreateHost());
    const { form } = result.current.createHost;
    typeInto(form, 'name', ' 느린 밴드 ');
    typeInto(form, 'contacts.0.type', 'INSTAGRAM');
    typeInto(form, 'contacts.0.value', '@slow');
    stall();
    expect(await run(() => result.current.createHost.submit())).not.toBe('waiting');
    expect(nav.router.push).toHaveBeenCalledWith('/hosting/new/events?step=2&hostId=9001');
    expect(result.current.selectedHost).toMatchObject({ hostId: 9001, name: '느린 밴드' });
  });
});
