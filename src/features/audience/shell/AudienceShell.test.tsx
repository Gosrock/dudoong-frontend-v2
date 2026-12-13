import { screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { meHandlers } from '@/api/__mocks__/me.handlers';
import { server } from '@/api/__mocks__/server';
import { renderWithProviders } from '@/test/render';

import { AudienceShell } from './AudienceShell';

const router = { replace: vi.fn(), push: vi.fn(), prefetch: vi.fn() };
vi.mock('next/navigation', () => ({ useRouter: () => router }));

beforeEach(() => {
  window.history.replaceState(null, '', '/');
});
afterEach(() => {
  vi.clearAllMocks();
  window.history.replaceState(null, '', '/');
});

describe('관객 셸 — PC 상단 바 [로그인]', () => {
  it('셸이 다시 그려지지 않은 채 다른 화면으로 옮겨도, 누를 때의 주소로 돌아오는 로그인으로 간다', async () => {
    server.use(...meHandlers.anonymous);
    const { user } = renderWithProviders(
      <AudienceShell>
        <p>본문</p>
      </AudienceShell>,
    );
    const login = await screen.findByRole('link', { name: '로그인' });
    // 클라이언트 이동 — 셸은 레이아웃이라 그대로 남는다
    window.history.pushState(null, '', '/events/3?x=1');
    await user.click(login);
    expect(router.push).toHaveBeenCalledWith('/login?redirect=%2Fevents%2F3%3Fx%3D1');
  });
});
