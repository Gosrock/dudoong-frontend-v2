import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Suspense } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { setStoredEndAt, setStoredStatus } from '@/api/__mocks__/event-store';
import { resetHostMockState } from '@/api/__mocks__/host.handlers';
import { actAsRole } from '@/api/__mocks__/host-store';
import { resetHostingStore } from '@/api/__mocks__/hosting.handlers';
import { parseKstDateTime } from '@/api/shared/date';
import { installLoggedInFetch } from '@/test/login-fetch';
import { renderWithProviders } from '@/test/render';
import { recordRequests } from '@/test/requests';

import { CheckInClosingNotice } from './CheckInClosingNotice';

const push = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, replace: vi.fn(), bfcacheId: '0' }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => '/',
}));

const reset = () => {
  resetHostMockState();
  resetHostingStore();
};
let restore: () => void;
beforeEach(() => {
  reset();
  push.mockClear();
  restore = installLoggedInFetch();
});
afterEach(() => {
  restore();
  reset();
});

const setNow = (kst: string) => vi.setSystemTime(parseKstDateTime(kst));
/** 시계 훅이 다음 1초 틱에서 따라잡는다 */
const TICK = { timeout: 5000 };

async function setup(now: string, endAt: string) {
  setNow(now);
  setStoredEndAt(101, endAt);
  renderWithProviders(
    <Suspense fallback="불러오는 중">
      <CheckInClosingNotice eventId="101" />
    </Suspense>,
  );
  return screen.findByRole('status');
}

describe('체크인 마감 임박 안내(#769)', () => {
  it('화면을 켜 둔 채 종료 1시간 전이 되면 나타나고, 버튼은 기본 정보로 간다', async () => {
    const region = await setup('2026.11.18 21:20', '2026.11.18 22:30');
    expect(region).toBeEmptyDOMElement();
    act(() => setNow('2026.11.18 21:30'));
    await waitFor(() => expect(region).toHaveTextContent('오늘 23:00에 체크인이 마감돼요.'), TICK);
    await userEvent.click(screen.getByRole('button', { name: '종료 시각 변경' }));
    expect(push).toHaveBeenCalledWith('/hosting/events/101/info');
  });

  it('일반 멤버는 요청 안내만 — 버튼 없음', async () => {
    actAsRole(11, 'GUEST');
    const region = await setup('2026.11.18 22:10', '2026.11.18 22:30');
    expect(region).toHaveTextContent('마스터나 매니저에게 종료 시각 변경을 요청해 주세요.');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('마감이 지나면 감추고 공연 상태를 한 번 다시 읽는다', async () => {
    const region = await setup('2026.11.18 21:50', '2026.11.18 21:30');
    expect(region).toHaveTextContent('오늘 22:00에');
    const sent = recordRequests();
    setStoredStatus(101, 'CLOSED');
    act(() => setNow('2026.11.18 22:01'));
    await waitFor(() => expect(region).toBeEmptyDOMElement(), TICK);
    act(() => setNow('2026.11.18 22:05'));
    const reads = async () =>
      (await sent.list()).filter((r) => r.path.endsWith('/events/101/manage')).length;
    await waitFor(async () => expect(await reads()).toBe(1), TICK);
    expect(region).toBeEmptyDOMElement();
  });
});
