import { screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CHECK_IN_TOKEN, resetTicketStore } from '@/api/__mocks__/fixtures/my-ticket';
import { resetSessionFlagStateForTest } from '@/api/session-flag';
import { installLoggedInFetch } from '@/test/login-fetch';
import { renderWithProviders } from '@/test/render';
import { recordRequests } from '@/test/requests';

import { dropCheckInTokenOutsideLogin } from './model/check-in-token';
import { SelfCheckInEntry } from './SelfCheckInEntry';

const router = { replace: vi.fn(), push: vi.fn(), back: vi.fn() };
vi.mock('next/navigation', () => ({
  useRouter: () => router,
  usePathname: () => '/check-in',
  useSearchParams: () => new URLSearchParams(),
}));

const TOKEN = CHECK_IN_TOKEN.single;
let restore: (() => void) | null = null;
beforeEach(() => {
  resetTicketStore();
  resetSessionFlagStateForTest();
  localStorage.clear();
  sessionStorage.clear();
  window.history.replaceState(null, '', `/check-in?token=${TOKEN}`);
});
afterEach(() => {
  restore?.();
  restore = null;
  vi.clearAllMocks();
});

const stored = () => JSON.stringify({ ...sessionStorage });

describe('셀프 체크인 토큰 보호(보안 전수 검토 L7)', () => {
  it('로그인했으면 주소에서 토큰을 지우고 탭 저장소에도 남기지 않은 채 체크인한다', async () => {
    restore = installLoggedInFetch();
    const sent = recordRequests();
    const { user } = renderWithProviders(<SelfCheckInEntry token={TOKEN} />);
    await user.click(await screen.findByRole('button', { name: '입장하기' }));
    await screen.findByRole('region', { name: '체크인 결과' });
    expect(window.location.pathname + window.location.search).toBe('/check-in');
    expect(stored()).not.toContain(TOKEN);
    const post = (await sent.list()).find((r) => r.path === '/api/v2/check-ins/self');
    expect(post).toMatchObject({ body: { token: TOKEN } });
  });

  it('비로그인이면 토큰 없는 주소로 로그인에 보내고 토큰은 탭 저장소에 둔다', async () => {
    renderWithProviders(<SelfCheckInEntry token={TOKEN} />);
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/login?redirect=%2Fcheck-in'));
    expect(window.location.search).toBe('');
    expect(stored()).toContain(TOKEN);
  });

  it('로그인에서 돌아오면 저장소에서 꺼내면서 지운다', async () => {
    const first = renderWithProviders(<SelfCheckInEntry token={TOKEN} />);
    await waitFor(() => expect(router.replace).toHaveBeenCalled());
    first.unmount();
    restore = installLoggedInFetch();
    renderWithProviders(<SelfCheckInEntry token={null} />);
    expect(await screen.findByRole('button', { name: '입장하기' })).toBeInTheDocument();
    expect(stored()).not.toContain(TOKEN);
  });

  it('로그인을 그만두고 다른 화면으로 가면 지우고, 로그인하는 동안은 남긴다', async () => {
    renderWithProviders(<SelfCheckInEntry token={TOKEN} />);
    await waitFor(() => expect(router.replace).toHaveBeenCalled());
    dropCheckInTokenOutsideLogin('/login', '?redirect=%2Fcheck-in');
    dropCheckInTokenOutsideLogin('/kakao/callback', '?code=c');
    expect(stored()).toContain(TOKEN);
    dropCheckInTokenOutsideLogin('/events', '');
    expect(stored()).not.toContain(TOKEN);
  });

  it('토큰이 없으면 요청 없이 "잘못된 QR"', async () => {
    restore = installLoggedInFetch();
    window.history.replaceState(null, '', '/check-in');
    renderWithProviders(<SelfCheckInEntry token={null} />);
    expect(await screen.findByText('잘못된 체크인 QR이에요')).toBeInTheDocument();
  });

  it('모양이 틀린 토큰을 열면 예전에 남은 토큰을 쓰지 않는다', async () => {
    const first = renderWithProviders(<SelfCheckInEntry token={TOKEN} />);
    await waitFor(() => expect(router.replace).toHaveBeenCalled());
    first.unmount();
    restore = installLoggedInFetch();
    window.history.replaceState(null, '', '/check-in?token=a%20b');
    renderWithProviders(<SelfCheckInEntry token={null} />);
    expect(await screen.findByText('잘못된 체크인 QR이에요')).toBeInTheDocument();
    expect(stored()).not.toContain(TOKEN);
    expect(window.location.search).toBe('');
  });
});
