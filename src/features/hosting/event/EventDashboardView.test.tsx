import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { saveStoredEvent, setStoredValidTicket, storedEvent } from '@/api/__mocks__/event-store';
import { resetHostMockState } from '@/api/__mocks__/host.handlers';
import { resetHostingStore } from '@/api/__mocks__/hosting.handlers';
import { hostingEventSets } from '@/api/__mocks__/hosting-event.handlers';
import { server } from '@/api/__mocks__/server';
import { installLoggedInFetch } from '@/test/login-fetch';
import { renderWithProviders } from '@/test/render';

import { EventDashboardView } from './EventDashboardView';

vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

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

it('등록이 Event_400_7로 실패하면 확인 창이 닫히고 이유가 화면에 보인다(전수 리뷰 5-7)', async () => {
  saveStoredEvent({
    ...storedEvent(140)!,
    posterImageKey: 'event/140/poster.png',
    place: { name: '롤링홀', address: '서울', detailAddress: null, latitude: 1, longitude: 2 },
    contacts: [{ type: 'INSTAGRAM', value: '@band' }],
    sections: [
      { sectionId: 1, title: '소개', content: '<p>소개</p>', contentFormat: 'HTML', sortOrder: 0 },
    ],
  });
  setStoredValidTicket(140, true);
  server.use(...hostingEventSets.openFails(140, 'Event_400_7'));
  const { user } = renderWithProviders(<EventDashboardView eventId="140" />);
  const open = await screen.findByRole('button', { name: '공연 등록하기' });
  await waitFor(() => expect(open).toBeEnabled());
  await user.click(open);
  const confirm = await screen.findByRole('alertdialog', { name: '공연을 등록할까요?' });
  await user.click(within(confirm).getByRole('button', { name: '등록하기' }));
  await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
  expect(screen.getByRole('alert')).toHaveTextContent('아직 채우지 않은 항목이 있어요');
});
