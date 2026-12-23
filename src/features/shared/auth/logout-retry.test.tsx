import { screen, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

import { authHandlers } from '@/api/__mocks__/auth.handlers';
import { server } from '@/api/__mocks__/server';
import { readSessionFlag, startSession } from '@/api/session-flag';
import { errorToast } from '@/test/error-toast';
import { renderWithProviders } from '@/test/render';
import { recordRequests } from '@/test/requests';

import { logoutOrRetry } from './logout-retry';
import { browserLocation } from './model/browser-location';
import { useLogout } from './model/useLogout';

function LogoutButton() {
  const { logout, disabled } = useLogout();
  return (
    <button onClick={() => void logoutOrRetry(logout)} disabled={disabled}>
      로그아웃
    </button>
  );
}

it('로그아웃이 실패하면 이동하지 않고 창을 띄운다 — 다시 실패하면 열린 채, 성공하면 정리하고 / 로', async () => {
  const assign = vi.spyOn(browserLocation, 'assign').mockImplementation(() => {});
  const flag = startSession();
  server.use(...authHandlers.logoutServerError);
  const sent = recordRequests();
  const { user } = renderWithProviders(<LogoutButton />);

  // 두 번 빨리 눌러도 창은 하나
  await user.dblClick(screen.getByRole('button', { name: '로그아웃' }));
  const popup = () => screen.queryAllByRole('alertdialog', { name: '로그아웃하지 못했어요' });
  await waitFor(() => expect(popup()).toHaveLength(1));
  expect(errorToast).toHaveBeenCalledTimes(1);
  expect(assign).not.toHaveBeenCalled();
  expect(readSessionFlag()).toBe(flag);

  await user.click(screen.getByRole('button', { name: '다시 시도' }));
  await waitFor(async () => expect(await sent.list()).toHaveLength(2));
  await waitFor(() => expect(screen.getByRole('button', { name: '다시 시도' })).toBeEnabled());
  expect(popup()).toHaveLength(1);
  expect(errorToast).toHaveBeenCalledTimes(2);
  expect(assign).not.toHaveBeenCalled();

  server.use(...authHandlers.byCookie);
  // 이동은 창이 기록 항목을 돌려놓은 뒤 — 먼저 이동하면 history.back()이 이동을 취소한다
  const markAtLeave = vi.fn();
  assign.mockImplementation(() => markAtLeave(window.history.state?.ddOverlay));
  await user.click(screen.getByRole('button', { name: '다시 시도' }));
  await waitFor(() => expect(assign).toHaveBeenCalledWith('/'));
  expect(markAtLeave).toHaveBeenCalledExactlyOnceWith(undefined);
  expect(readSessionFlag()).toBeNull();
  vi.restoreAllMocks();
});
