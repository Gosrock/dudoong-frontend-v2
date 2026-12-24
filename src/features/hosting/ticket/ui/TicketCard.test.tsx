import { act, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { resetHostMockState } from '@/api/__mocks__/host.handlers';
import { actAsRole } from '@/api/__mocks__/host-store';
import { resetHostingStore } from '@/api/__mocks__/hosting.handlers';
import { saveTicket, setTicketPendingOrders, storedTicket } from '@/api/__mocks__/ticket-store';
import { ticketItemsManageQuery } from '@/api/ticket-item/queries';
import { installLoggedInFetch } from '@/test/login-fetch';
import { renderWithProviders } from '@/test/render';

import { TICKET_OPTION_ERRORS } from '../model/useTicketOptions';
import { TicketListView } from '../TicketListView';

vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

/** 101 '초대권' — 판매 전이라 옵션을 바꿀 수 있다 */
const INVITE = 503;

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

vi.setConfig({ testTimeout: 30_000 });

async function openAddSheet() {
  const view = renderWithProviders(<TicketListView eventId="101" />);
  const card = (await screen.findByRole('heading', { name: '초대권' })).closest('li')!;
  await view.user.click(within(card).getByRole('button', { name: '티켓 옵션 추가' }));
  await screen.findByRole('dialog', { name: '티켓 옵션 추가하기' });
  return view;
}

describe('옵션 만들기를 그만둘지 묻는 창(전수 리뷰 7-5)', () => {
  async function typeAndAsk() {
    const { user } = await openAddSheet();
    await user.click(screen.getByRole('button', { name: '새 옵션 직접 만들기' }));
    await user.type(screen.getByLabelText('옵션 이름'), '좋은 자리');
    await user.keyboard('{Escape}');
    const confirm = await screen.findByRole('alertdialog', { name: '옵션 만들기를 그만둘까요?' });
    return { user, confirm };
  }
  const kept = async () => {
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    expect(screen.getByLabelText('옵션 이름')).toHaveValue('좋은 자리');
  };

  it('Esc는 묻는 창만 닫고 입력은 남는다', async () => {
    const { user } = await typeAndAsk();
    await user.keyboard('{Escape}');
    await kept();
  });

  it('뒤로가기는 묻는 창만 닫고 입력은 남는다', async () => {
    await typeAndAsk();
    act(() => window.history.back());
    await kept();
  });

  it('[닫기]를 누르면 시트까지 닫힌다', async () => {
    const { user, confirm } = await typeAndAsk();
    // 아래 버튼 줄의 [닫기] — PC의 ✕도 이름이 "닫기"라 글자로 고른다
    await user.click(within(confirm).getByText('닫기'));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});

describe('옵션 상세의 [옵션 삭제](GUI `943:2200` · `943:2398`)', () => {
  async function openDetail(ticketName: string) {
    const view = renderWithProviders(<TicketListView eventId="101" />);
    const card = (await screen.findByRole('heading', { name: ticketName })).closest('li')!;
    await view.user.click(within(card).getAllByRole('button', { name: /옵션 상세$/ })[0]!);
    return { ...view, detail: await screen.findByTestId('option-detail') };
  }

  it('바꿀 수 있는 티켓: 누르면 확인 창이 뜬다', async () => {
    saveTicket({ ...storedTicket(INVITE)!, optionIds: [702] });
    const { user, detail } = await openDetail('초대권');
    expect(within(detail).queryByText('판매된 옵션은 삭제할 수 없어요.')).toBeNull();
    await user.click(within(detail).getByRole('button', { name: /^옵션 삭제/ }));
    expect(
      await screen.findByRole('alertdialog', { name: '티켓 옵션을 삭제할까요?' }),
    ).toBeInTheDocument();
  });

  it('판매된 티켓: 비활성으로 남고 이유가 붙는다', async () => {
    const { detail } = await openDetail('일반 예매');
    const remove = within(detail).getByRole('button', { name: /^옵션 삭제/ });
    expect(remove).toBeDisabled();
    expect(remove).toHaveAccessibleDescription('판매된 옵션은 삭제할 수 없어요.');
  });

  it('일반 멤버에게는 없다', async () => {
    actAsRole(11, 'GUEST');
    const { detail } = await openDetail('일반 예매');
    expect(within(detail).queryByRole('button', { name: /^옵션 삭제/ })).toBeNull();
  });
});

describe('옵션을 추가하는 사이 티켓이 잠김(전수 리뷰 7-7)', () => {
  it('[추가하기]가 거절되면 시트가 남아 이유를 보이고, 닫은 뒤 잠금이 풀려도 저절로 열리지 않는다', async () => {
    const { user, queryClient } = await openAddSheet();
    const dialog = screen.getByRole('dialog', { name: '티켓 옵션 추가하기' });
    await user.click(within(dialog).getAllByRole('checkbox', { checked: false })[0]!);
    setTicketPendingOrders(INVITE, 1);
    await user.click(within(dialog).getByRole('button', { name: '1개 추가하기' }));
    expect(
      await within(dialog).findByText(TICKET_OPTION_ERRORS.Item_Option_Group_400_2),
    ).toBeInTheDocument();
    const refetch = () => act(() => queryClient.refetchQueries(ticketItemsManageQuery('101')));
    await refetch();
    expect(dialog).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: '닫기' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    setTicketPendingOrders(INVITE, 0);
    await refetch();
    await screen.findByRole('button', { name: '티켓 옵션 추가' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('다시 읽기로 잠긴 것을 알았을 때도 시트에 이유가 보인다', async () => {
    const { queryClient } = await openAddSheet();
    setTicketPendingOrders(INVITE, 1);
    await act(() => queryClient.refetchQueries(ticketItemsManageQuery('101')));
    const dialog = screen.getByRole('dialog', { name: '티켓 옵션 추가하기' });
    expect(
      await within(dialog).findByText(TICKET_OPTION_ERRORS.Item_Option_Group_400_2),
    ).toBeInTheDocument();
  });
});
