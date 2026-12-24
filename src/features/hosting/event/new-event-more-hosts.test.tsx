import { screen, within } from '@testing-library/react';
import { getResponse, http, HttpResponse } from 'msw';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { handlers } from '@/api/__mocks__/handlers';
import { resetHostMockState } from '@/api/__mocks__/host.handlers';
import { resetHostingStore } from '@/api/__mocks__/hosting.handlers';
import { errors } from '@/api/__mocks__/respond';
import { server } from '@/api/__mocks__/server';
import { installLoggedInFetch } from '@/test/login-fetch';
import { renderWithProviders } from '@/test/render';

import { NewEventView } from './NewEventView';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), bfcacheId: '0' }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => '/',
}));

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

it('5-10 공연 만들기 Step1: [더 보기]가 실패하면 안내와 [다시 시도]', async () => {
  server.use(
    http.get('*/api/v2/me/hosts', async ({ request }) => {
      if (new URL(request.url).searchParams.get('page') === '1') return errors.serverError(request);
      const body = (await (await getResponse(handlers, request.clone()))!.json()) as {
        data: { hasNext: boolean };
      };
      body.data.hasNext = true;
      return HttpResponse.json(body);
    }),
  );
  const { user } = renderWithProviders(<NewEventView />);
  await user.click(await screen.findByRole('button', { name: '더 보기' }));
  const alert = await screen.findByRole('alert');
  expect(alert).toHaveTextContent('더 불러오지 못했어요.');
  expect(within(alert).getByRole('button', { name: '다시 시도' })).toBeEnabled();
});
