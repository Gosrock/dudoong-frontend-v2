// 확인 창은 실패했을 때 `import()`로 불러온다. 이 파일이 그 모듈을 처음 읽으면 변환 · 실행 시간이 `waitFor`의 1초에 들어가,
// 다른 테스트와 같이 돌아 느릴 때 창이 뜨기 전에 끝났다. 미리 읽어 두면 1초는 창이 뜨는 동작만 잰다
import '@/ui/components/EasyOverlay/EasyOverlay';

import { act, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import { authHandlers } from '@/api/__mocks__/auth.handlers';
import { server } from '@/api/__mocks__/server';
import { readSessionFlag, startSession } from '@/api/session-flag';
import { errorToast } from '@/test/error-toast';
import { holdResponse } from '@/test/lost-response';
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

afterEach(() => {
  vi.restoreAllMocks();
});

const popup = () => screen.queryAllByRole('alertdialog', { name: '로그아웃하지 못했어요' });

it('로그아웃이 실패하면 이동하지 않고 창을 띄운다 — 다시 실패하면 열린 채, 성공하면 정리하고 / 로', async () => {
  const assign = vi.spyOn(browserLocation, 'assign').mockImplementation(() => {});
  const flag = startSession();
  server.use(...authHandlers.logoutServerError);
  // 응답을 붙잡아 둘째 누름이 늘 요청 중에 들어가게 한다(창이 뜨기 직전의 누름은 아래 테스트)
  const held = holdResponse('post', '*/api/v1/auth/logout');
  const sent = recordRequests();
  const { user } = renderWithProviders(<LogoutButton />);

  // 두 번 빨리 눌러도 창은 하나
  await user.dblClick(screen.getByRole('button', { name: '로그아웃' }));
  held.release();
  await waitFor(() => expect(popup()).toHaveLength(1));
  expect(await sent.list()).toHaveLength(1);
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
});

it('실패한 뒤 창이 그려지기 전에 또 눌러도 요청 · 창은 하나 — 닫으면 다시 누를 수 있다', async () => {
  server.use(...authHandlers.logoutServerError);
  const sent = recordRequests();
  const { user } = renderWithProviders(<LogoutButton />);
  // overlay-kit은 다음 프레임에 창을 연다 — 프레임을 붙잡아 그 틈을 벌린다
  const frames: FrameRequestCallback[] = [];
  const raf = vi
    .spyOn(window, 'requestAnimationFrame')
    .mockImplementation((frame) => frames.push(frame));

  const button = screen.getByRole('button', { name: '로그아웃' });
  await user.click(button);
  await waitFor(() => expect(frames).toHaveLength(1));
  expect(button).toBeEnabled();
  await user.click(button);
  expect(popup()).toHaveLength(0);

  raf.mockRestore();
  act(() => frames.forEach((frame) => frame(performance.now())));
  await waitFor(() => expect(popup()).toHaveLength(1));
  expect(await sent.list()).toHaveLength(1);
  expect(errorToast).toHaveBeenCalledTimes(1);

  await user.click(screen.getByText('닫기')); // ✕도 이름이 '닫기'라 글자로 찾는다
  await waitFor(() => expect(popup()).toHaveLength(0));
  await user.click(screen.getByRole('button', { name: '로그아웃' }));
  await waitFor(() => expect(popup()).toHaveLength(1));
  expect(await sent.list()).toHaveLength(2);
});
