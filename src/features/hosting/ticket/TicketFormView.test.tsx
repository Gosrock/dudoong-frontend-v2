import { screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { resetHostMockState } from '@/api/__mocks__/host.handlers';
import { resetHostingStore } from '@/api/__mocks__/hosting.handlers';
import { installLoggedInFetch } from '@/test/login-fetch';
import { renderWithProviders } from '@/test/render';
import { recordRequests } from '@/test/requests';

import { TicketFormView } from './TicketFormView';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), bfcacheId: '0' }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => '/',
}));

let restore: () => void;
beforeEach(() => {
  resetHostMockState();
  resetHostingStore();
  restore = installLoggedInFetch();
});
afterEach(() => {
  restore();
  resetHostMockState();
  resetHostingStore();
});

it('칸 오류가 있어도 [저장하기]를 누를 수 있고, 누르면 요청 없이 이유가 보인다(5-3과 같은 증상이 없는지)', async () => {
  const { user } = renderWithProviders(<TicketFormView eventId="101" ticketItemId="503" />);
  await user.clear(await screen.findByDisplayValue('초대권'));
  const save = screen.getByRole('button', { name: '저장하기' });
  expect(save).toBeEnabled();
  const sent = recordRequests();
  await user.click(save);
  expect(await screen.findByRole('alert')).toHaveTextContent(/이름/);
  expect((await sent.list()).filter((r) => r.method !== 'GET')).toEqual([]);
});

it('판매 기간을 켜면 시작 · 종료 칸의 자리 글자가 "날짜 선택" · "시간 선택"이다(디자이너 답, Figma 2036118517)', async () => {
  const { user } = renderWithProviders(<TicketFormView eventId="140" />);
  await user.click(await screen.findByRole('switch', { name: '판매 기간 설정' }));
  expect(screen.getByRole('checkbox', { name: '공연 등록 즉시 판매 시작' })).not.toBeChecked();
  expect(screen.getAllByText('날짜 선택')).toHaveLength(2);
  expect(screen.getAllByText('시간 선택')).toHaveLength(2);
});

it('무제한이면 수량 칸이 막혀 있고, "수량 지정"을 고르면 열린다(Design Sync #755)', async () => {
  const { user } = renderWithProviders(<TicketFormView eventId="140" />);
  const count = await screen.findByRole('textbox', { name: '판매 수량' });
  expect(screen.getByRole('radio', { name: '무제한' })).toBeChecked();
  expect(count).toBeDisabled();
  await user.click(screen.getByRole('radio', { name: '수량 지정' }));
  expect(count).toBeEnabled();
  await user.type(count, '30');
  expect(count).toHaveValue('30');
  await user.click(screen.getByRole('radio', { name: '무제한' }));
  expect(count).toBeDisabled();
  expect(count).toHaveValue('');
});
