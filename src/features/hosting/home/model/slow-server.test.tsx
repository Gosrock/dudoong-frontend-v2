import { useInfiniteQuery } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { resetHostMockState } from '@/api/__mocks__/host.handlers';
import { resetHostingStore } from '@/api/__mocks__/hosting.handlers';
import { resetMeStore } from '@/api/__mocks__/me.handlers';
import { myEventsQuery } from '@/api/event/queries';
import { flattenPages } from '@/api/shared/page';
import { installLoggedInFetch } from '@/test/login-fetch';
import { open, run } from '@/test/slow-server';

import { useDeleteEvent } from './useDeleteEvent';

let restore: () => void;
const resetStores = () => {
  resetHostMockState();
  resetHostingStore();
  resetMeStore();
};
beforeEach(() => {
  resetStores();
  restore = installLoggedInFetch();
});
afterEach(() => {
  vi.restoreAllMocks();
  restore();
  resetStores();
});

describe('공연준비 홈 — 느린 서버(patterns §6)', () => {
  it('삭제(DE-9) — 공연준비 홈 목록에서 바로 빠진다', async () => {
    const { result, stall } = await open(() => ({
      del: useDeleteEvent(),
      events: useInfiniteQuery(myEventsQuery({ size: 50 })),
    }));
    const ids = () =>
      flattenPages(result.current.events.data, (e) => e.eventId).map((e) => e.eventId);
    expect(ids()).toContain(140);
    stall();
    expect(
      await run(() =>
        result.current.del.deleteEvent({ eventId: 140, status: 'PREPARING', myRole: 'MASTER' }),
      ),
    ).toBe(true);
    expect(result.current.del.deletingId).toBeNull();
    expect(ids()).not.toContain(140);
  });
});
