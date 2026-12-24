import { type QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { http } from 'msw';
import { type ReactNode, Suspense } from 'react';

import { errors } from '@/api/__mocks__/respond';
import { server } from '@/api/__mocks__/server';

import { createTestQueryClient } from './render';

/** 이 GET은 이제부터 5xx */
export const failGets = (path: string) =>
  server.use(http.get(path, ({ request }) => errors.serverError(request)));

/**
 * 보이는 채로 다시 읽기가 실패(코드 전수 리뷰 2026-12-24 패턴 2 · 6) — 창에 돌아온 순간 서버가 5xx인 경우.
 * TanStack Query v5는 데이터가 남아 있어도 `status`가 `error`가 된다. 화면은 받아 둔 값을 그대로 보여야 한다(`queryStatus`)
 */
export async function refetchFails(queryClient: QueryClient, ...paths: string[]) {
  paths.forEach(failGets);
  await act(() => queryClient.refetchQueries({ type: 'active' }));
  // 구독 알림(react-query가 setTimeout 0으로 미룬다)과 다시 그리기까지
  await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
}

/** 쿼리 훅 하나를 띄운다 — 공연 스코프(`useEventScope`)처럼 suspend하는 훅도 된다. 첫 렌더가 멈추면 `result.current`는 null이다 */
export function renderQueryHook<T>(
  hook: () => T,
  queryClient: QueryClient = createTestQueryClient(),
) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <Suspense fallback={null}>{children}</Suspense>
    </QueryClientProvider>
  );
  return { ...renderHook(hook, { wrapper }), queryClient };
}
