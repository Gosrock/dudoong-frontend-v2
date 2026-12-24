import { screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

import { renderWithProviders } from '@/test/render';

import { RefuseOverlay } from './OrderBulk';

it('거절 요청 중에는 [돌아가기] · Esc로 닫히지 않는다 — 실패하면 고른 사유가 남아 있어야 한다(전수 리뷰 5-9와 같은 꼴)', async () => {
  const onClose = vi.fn();
  const { user } = renderWithProviders(
    <RefuseOverlay
      open
      count={1}
      dudoong={false}
      pending
      onClose={onClose}
      onSubmit={() => Promise.resolve(false)}
    />,
  );
  expect(await screen.findByRole('button', { name: '돌아가기' })).toBeDisabled();
  await user.keyboard('{Escape}');
  expect(onClose).not.toHaveBeenCalled();
});
