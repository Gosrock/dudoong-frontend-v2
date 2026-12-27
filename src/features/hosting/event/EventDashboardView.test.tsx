import { screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { saveStoredEvent, setStoredValidTicket, storedEvent } from '@/api/__mocks__/event-store';
import { dashboardOf } from '@/api/__mocks__/guest-store';
import { resetHostMockState } from '@/api/__mocks__/host.handlers';
import { resetHostingStore } from '@/api/__mocks__/hosting.handlers';
import { EVENT_ERROR_REASONS, hostingEventSets } from '@/api/__mocks__/hosting-event.handlers';
import { ok } from '@/api/__mocks__/respond';
import { server } from '@/api/__mocks__/server';
import { expectErrorToast } from '@/test/error-toast';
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

it('등록이 Event_400_7로 실패하면 확인 창이 닫히고 이유가 토스트로 뜬다(전수 리뷰 5-7)', async () => {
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
  expectErrorToast('Event_400_7', EVENT_ERROR_REASONS.Event_400_7);
});

it('통계를 기다리는 동안 판매 · 입장 카드는 스켈레톤, 값이 오면 바뀐다(GUI 1887:2127, #629)', async () => {
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  server.use(
    http.get('*/api/v2/events/101/dashboard', async () => {
      await held;
      return ok(dashboardOf(101));
    }),
  );
  renderWithProviders(<EventDashboardView eventId="101" />);

  const sales = await screen.findByRole('region', { name: '티켓 판매 정보' });
  const entrance = screen.getByRole('region', { name: '입장 현황' });
  for (const card of [sales, entrance]) expect(card).toHaveAttribute('aria-busy', 'true');
  // 읽히는 글자는 제목뿐 — 0 같은 임시 값도, [QR 체크인 열기]도 없다
  expect(sales).toHaveTextContent(/^티켓 판매 정보$/);
  expect(entrance).toHaveTextContent(/^입장 현황$/);
  expect(within(entrance).queryByRole('progressbar')).toBeNull();

  release();
  expect(await within(entrance).findByText('1/3')).toBeInTheDocument();
  expect(within(entrance).getByRole('link', { name: 'QR 체크인 열기' })).toBeInTheDocument();
  expect(within(sales).getByRole('list', { name: '티켓별 판매' })).toBeInTheDocument();
  for (const card of [sales, entrance]) expect(card).not.toHaveAttribute('aria-busy');
});
