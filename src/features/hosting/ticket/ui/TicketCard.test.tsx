import { act, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { resetHostMockState } from '@/api/__mocks__/host.handlers';
import { actAsRole } from '@/api/__mocks__/host-store';
import { resetHostingStore } from '@/api/__mocks__/hosting.handlers';
import { TICKET_ERROR_REASONS } from '@/api/__mocks__/hosting-ticket.handlers';
import { saveTicket, setTicketPendingOrders, storedTicket } from '@/api/__mocks__/ticket-store';
import { ticketItemsManageQuery } from '@/api/ticket-item/queries';
import { expectErrorToast } from '@/test/error-toast';
import { installLoggedInFetch } from '@/test/login-fetch';
import { renderWithProviders } from '@/test/render';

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
    // 뜬 직후 잠깐은 Radix가 이 창을 맨 위 레이어로 올리기 전이라(`pointer-events: none`) Esc가 뒤 시트로 가서 묻는 창이 겹친다
    await waitFor(() => expect(confirm).toHaveStyle({ pointerEvents: 'auto' }));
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
    // 묻는 창이 떠 있는 동안 시트는 aria-hidden이라 역할로 찾으면 늘 없다고 나온다 — 시트 안 입력칸이 사라졌는지 본다
    await waitFor(() => expect(screen.queryByLabelText('옵션 이름')).toBeNull());
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });
});

describe('옵션 삭제 — 카드 ✕ · 상세 [옵션 삭제](GUI `934:2034` · `943:2200` · `943:2398`, #653)', () => {
  async function openDetail(ticketName: string) {
    const view = renderWithProviders(<TicketListView eventId="101" />);
    const card = (await screen.findByRole('heading', { name: ticketName })).closest('li')!;
    await view.user.click(within(card).getAllByRole('button', { name: /옵션 상세$/ })[0]!);
    return { ...view, card, detail: await screen.findByTestId('option-detail') };
  }
  const findConfirm = () => screen.findByRole('alertdialog', { name: '옵션을 삭제할까요?' });

  it('바꿀 수 있는 티켓: ✕와 상세 [옵션 삭제]가 같은 확인 창을 연다', async () => {
    saveTicket({ ...storedTicket(INVITE)!, optionIds: [702] });
    const { user, card, detail } = await openDetail('초대권');
    await user.click(within(detail).getByRole('button', { name: '옵션 삭제' }));
    const fromDetail = await findConfirm();
    expect(fromDetail).toHaveTextContent('이 티켓에서 옵션이 삭제되고, 되돌릴 수 없어요.');
    const text = fromDetail.textContent;
    await user.click(within(fromDetail).getByRole('button', { name: '취소' }));
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    // 취소하면 상세는 그대로다
    expect(detail).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '닫기' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await user.click(within(card).getByRole('button', { name: /옵션 삭제$/ }));
    expect((await findConfirm()).textContent).toBe(text);
  });

  it('판매된 티켓: ✕도 상세 [옵션 삭제]도 없다', async () => {
    const { card, detail } = await openDetail('일반 예매');
    expect(within(detail).queryByRole('button', { name: /옵션 삭제/ })).toBeNull();
    expect(within(detail).queryByText(/삭제할 수 없어요/)).toBeNull();
    expect(within(card).queryByRole('button', { name: /옵션 삭제$/, hidden: true })).toBeNull();
  });

  it('상세를 연 사이 잠기면: [삭제]가 거절되고 창 · 상세가 닫히고 토스트로 알린다', async () => {
    saveTicket({ ...storedTicket(INVITE)!, optionIds: [702] });
    const { user, card, detail } = await openDetail('초대권');
    setTicketPendingOrders(INVITE, 1);
    await user.click(within(detail).getByRole('button', { name: '옵션 삭제' }));
    await user.click(within(await findConfirm()).getByRole('button', { name: '삭제' }));
    // 확인 창이 떠 있는 동안 상세는 aria-hidden이라 역할로 찾으면 열려 있어도 없다고 나온다 — DOM에서 사라졌는지 본다
    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).toBeNull();
      expect(screen.queryByTestId('option-detail')).toBeNull();
    });
    expectErrorToast('Option_Group_400_2', TICKET_ERROR_REASONS.Option_Group_400_2);
    expect(screen.queryByText('옵션을 삭제했어요.')).toBeNull();
    await waitFor(() =>
      expect(within(card).queryByRole('button', { name: /옵션 삭제$/ })).toBeNull(),
    );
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
    await user.click(within(dialog).getByRole('button', { name: '추가하기' }));
    expect(
      await within(dialog).findByText(
        '판매되었거나 승인 대기 주문이 있는 티켓은 옵션을 바꿀 수 없어요',
      ),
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
      await within(dialog).findByText(
        '판매되었거나 승인 대기 주문이 있는 티켓은 옵션을 바꿀 수 없어요',
      ),
    ).toBeInTheDocument();
  });
});
