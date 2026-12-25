import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { checkInHandlers } from '@/api/__mocks__/check-in.handlers';
import { CHECK_IN_TOKEN, resetTicketStore } from '@/api/__mocks__/fixtures/my-ticket';
import { server } from '@/api/__mocks__/server';
import { installLoggedInFetch } from '@/test/login-fetch';
import { renderWithProviders } from '@/test/render';

import { SelfCheckInView } from './SelfCheckInView';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  usePathname: () => '/check-in',
  useSearchParams: () => new URLSearchParams(),
}));

let restore: () => void;
beforeEach(() => {
  resetTicketStore();
  restore = installLoggedInFetch();
});
afterEach(() => {
  vi.restoreAllMocks();
  restore();
});

async function openSelect() {
  const r = renderWithProviders(<SelfCheckInView token={CHECK_IN_TOKEN.multi} />);
  await r.user.click(screen.getByRole('button', { name: '입장하기' }));
  await screen.findByRole('heading', { name: '입장할 티켓을 골라 주세요' });
  return r;
}

describe('셀프 체크인 — 여러 장(Design Sync #608 · #609)', () => {
  it('고른 수만큼 "N장 입장하기", 누르면 확인 창 없이 바로 입장해 줄마다 결과를 보여 준다', async () => {
    const { user } = await openSelect();
    expect(screen.getByRole('button', { name: '입장하기' })).toBeDisabled();
    for (const box of screen.getAllByRole('checkbox')) await user.click(box);
    await user.click(screen.getByRole('button', { name: '2장 입장하기' }));
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(await screen.findByRole('heading', { name: '2장 모두 입장했어요' })).toBeVisible();
    const rows = within(screen.getByRole('region', { name: '체크인 결과' })).getAllByRole(
      'listitem',
    );
    expect(rows).toHaveLength(2);
    for (const row of rows) expect(row).toHaveTextContent('입장 완료');
    expect(screen.queryByRole('button', { name: '다시 시도' })).toBeNull();
  });

  it('한 장만 고르면 기존 "입장이 완료됐어요"', async () => {
    const { user } = await openSelect();
    await user.click(screen.getAllByRole('checkbox')[1]!);
    await user.click(screen.getByRole('button', { name: '1장 입장하기' }));
    expect(await screen.findByRole('heading', { name: '입장이 완료됐어요' })).toBeVisible();
  });

  it('남의 티켓이면 [티켓 다시 고르기]로 고르는 화면', async () => {
    const { user } = await openSelect();
    server.use(...checkInHandlers.fails('IssuedTicket_400_1'));
    await user.click(screen.getAllByRole('checkbox')[0]!);
    await user.click(screen.getByRole('button', { name: '1장 입장하기' }));
    await user.click(await screen.findByRole('button', { name: '티켓 다시 고르기' }));
    expect(screen.getAllByRole('checkbox')).toHaveLength(2);
    expect(screen.getByRole('button', { name: '입장하기' })).toBeDisabled();
  });
});
