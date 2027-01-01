import { fireEvent, screen, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

import type { MyTicketDetail } from '@/api/my-ticket/schema';
import { sentEvents } from '@/test/analytics';
import { renderWithProviders } from '@/test/render';
import { copyText } from '@/utils/copy-text';

import { GiftLinkView } from './GiftActionSections';

vi.mock('@/utils/analytics/gtag', { spy: true });
vi.mock('@/utils/copy-text', () => ({ copyText: vi.fn(async () => true) }));

it('선물 링크 공유 — 메시지 · 링크 복사마다 share 한 번, 복사가 안 되면 보내지 않는다(토큰은 싣지 않는다)', async () => {
  const detail = {
    event: null,
    ticketName: '일반',
    ticketUuid: 'ticket-1',
  } as MyTicketDetail;
  const link = { giftId: 1, linkPath: '/gifts/SECRET-TOKEN', memo: null, existing: false };
  renderWithProviders(<GiftLinkView link={link} detail={detail} onDone={() => {}} />);

  fireEvent.click(screen.getByRole('link', { name: '메시지' }));
  fireEvent.click(screen.getByRole('button', { name: '링크복사' }));
  const sent = [
    ['share', { method: 'sms', content_type: 'gift' }],
    ['share', { method: 'copy_link', content_type: 'gift' }],
  ];
  await waitFor(() => expect(sentEvents()).toEqual(sent));

  vi.mocked(copyText).mockResolvedValueOnce(false);
  fireEvent.click(screen.getByRole('button', { name: '링크복사' }));
  await waitFor(() => expect(copyText).toHaveBeenCalledTimes(2));
  expect(sentEvents()).toEqual(sent);
});
