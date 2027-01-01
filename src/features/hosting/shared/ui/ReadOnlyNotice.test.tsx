import { screen, waitFor } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { Suspense } from 'react';
import { afterEach, beforeEach, expect, it } from 'vitest';

import { resetHostMockState } from '@/api/__mocks__/host.handlers';
import { actAsRole } from '@/api/__mocks__/host-store';
import { resetHostingStore } from '@/api/__mocks__/hosting.handlers';
import { installLoggedInFetch } from '@/test/login-fetch';
import { renderWithProviders } from '@/test/render';

import { ReadOnlyNotice } from './ReadOnlyNotice';

let restore: () => void;
const reset = () => {
  resetHostMockState();
  resetHostingStore();
};
beforeEach(() => {
  reset();
  restore = installLoggedInFetch();
});
afterEach(() => {
  restore();
  reset();
});

const render = (eventId: string, only?: ComponentProps<typeof ReadOnlyNotice>['only']) =>
  renderWithProviders(
    <Suspense fallback="불러오는 중">
      <p>화면</p>
      <ReadOnlyNotice eventId={eventId} only={only} />
    </Suspense>,
  );

it('일반 멤버와 끝난 공연에 같은 상자로 알린다', async () => {
  const ended = render('90');
  expect(await screen.findByTestId('read-only')).toHaveTextContent('끝난 공연은 수정할 수 없어요.');
  ended.unmount();
  actAsRole(11, 'GUEST');
  render('101');
  expect(await screen.findByTestId('read-only')).toHaveTextContent(
    '일반 멤버는 공연 정보를 볼 수만 있어요.',
  );
});

it.each([
  ['고칠 수 있는 공연', '101', undefined],
  ['일반 멤버만 알리는 화면의 끝난 공연', '90', ['role']],
] as const)('%s에는 없다', async (_, eventId, only) => {
  render(eventId, only);
  await waitFor(() => expect(screen.queryByText('불러오는 중')).not.toBeInTheDocument());
  expect(screen.getByText('화면')).toBeVisible();
  expect(screen.queryByTestId('read-only')).not.toBeInTheDocument();
});
