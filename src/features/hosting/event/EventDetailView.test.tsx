import { screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { saveStoredEvent, storedEvent } from '@/api/__mocks__/event-store';
import { resetHostMockState } from '@/api/__mocks__/host.handlers';
import { resetHostingStore } from '@/api/__mocks__/hosting.handlers';
import { installLoggedInFetch } from '@/test/login-fetch';
import { renderWithProviders } from '@/test/render';

import { EventDetailView } from './EventDetailView';
import { SECTION_ERROR } from './model/sections-form';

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

it('고르지 않은 탭에 칸 오류가 있으면 [저장하기]가 그 탭을 열어 이유를 보인다(#600 리뷰)', async () => {
  saveStoredEvent({
    ...storedEvent(140)!,
    sections: [
      {
        sectionId: 1,
        title: '소개',
        content: `<p>${'가'.repeat(20_001)}</p>`,
        contentFormat: 'HTML',
        sortOrder: 0,
      },
    ],
  });
  const { user } = renderWithProviders(<EventDetailView eventId="140" />);
  await user.click(await screen.findByRole('button', { name: '탭 추가' }));
  expect(screen.queryByText(SECTION_ERROR.contentTooLong)).toBeNull();
  await user.click(screen.getByRole('button', { name: '저장하기' }));
  expect(await screen.findByText(SECTION_ERROR.contentTooLong)).toBeVisible();
});

it('고정 "판매정보" 탭 — 이름에 읽기 전용, 고르면 안내와 본문(#622)', async () => {
  const { user } = renderWithProviders(<EventDetailView eventId="101" />);
  const tab = await screen.findByRole('tab', { name: '판매정보 (읽기 전용)' });
  // 자물쇠는 장식
  expect(tab.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  await user.click(tab);
  expect(
    screen.getByText(
      '판매정보는 두둥이 모든 공연 상세 마지막에 자동으로 넣는 탭이에요. 수정하거나 삭제할 수 없어요.',
    ),
  ).toBeVisible();
  expect(screen.getByTestId('sale-info-preview')).toHaveTextContent('두둥 서비스 티켓 종류 안내');
});
