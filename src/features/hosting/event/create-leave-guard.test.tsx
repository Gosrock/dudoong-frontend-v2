import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { resetHostMockState } from '@/api/__mocks__/host.handlers';
import { resetHostingStore } from '@/api/__mocks__/hosting.handlers';
import { installLoggedInFetch } from '@/test/login-fetch';
import { renderWithProviders } from '@/test/render';

import { NewEventView } from './NewEventView';

const nav = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn(), search: '' }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: nav.push, replace: nav.replace, back: vi.fn(), bfcacheId: '0' }),
  useSearchParams: () => new URLSearchParams(nav.search),
  usePathname: () => '/hosting/new/events',
}));

let restore: () => void;
const reset = () => {
  resetHostMockState();
  resetHostingStore();
};
beforeEach(() => {
  reset();
  nav.search = '';
  nav.push.mockClear();
  nav.replace.mockClear();
  restore = installLoggedInFetch();
});
afterEach(() => {
  restore();
  reset();
});

const leaveDialog = () => screen.findByRole('alertdialog', { name: '저장하지 않고 이동할까요?' });
/** 새로고침 · 탭 닫기 — 막으면 브라우저가 기본 창을 띄운다 */
const blocksUnload = () => {
  const e = new Event('beforeunload', { cancelable: true });
  window.dispatchEvent(e);
  return e.defaultPrevented;
};

describe('새 공연 작성 중 나가기(이슈 #784-2)', () => {
  it('아무것도 안 썼으면 ←로 바로 나간다', async () => {
    const { user } = renderWithProviders(<NewEventView />);
    await screen.findByRole('button', { name: '새 호스트 추가' });
    expect(blocksUnload()).toBe(false);
    await user.click(screen.getByRole('button', { name: '뒤로' }));
    await waitFor(() => expect(nav.push).toHaveBeenCalledWith('/hosting'));
  });

  it('새 호스트 폼에 쓰다가 호스트 고르기로 돌아오는 것은 묻지 않고, 화면을 나가면 묻는다', async () => {
    const { user } = renderWithProviders(<NewEventView />);
    await user.click(await screen.findByRole('button', { name: '새 호스트 추가' }));
    await user.type(screen.getByRole('textbox', { name: /호스트 이름/ }), '새 밴드');
    expect(blocksUnload()).toBe(true);
    await user.click(screen.getByRole('button', { name: '뒤로' }));
    // 돌아갔다 다시 열면 쓴 값이 남아 있다 — 그래서 묻지 않는다
    await user.click(await screen.findByRole('button', { name: '새 호스트 추가' }));
    expect(screen.getByRole('textbox', { name: /호스트 이름/ })).toHaveValue('새 밴드');
    await user.click(screen.getByRole('button', { name: '뒤로' }));

    await screen.findByRole('button', { name: '새 호스트 추가' });
    await user.click(screen.getByRole('button', { name: '뒤로' }));
    await user.click(within(await leaveDialog()).getByRole('button', { name: '계속 작성' }));
    expect(nav.push).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: '뒤로' }));
    await user.click(within(await leaveDialog()).getByRole('button', { name: '이동하기' }));
    await waitFor(() => expect(nav.push).toHaveBeenCalledWith('/hosting'));
  });
});
