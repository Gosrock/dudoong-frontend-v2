import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { type ReactNode, Suspense } from 'react';
import { expect } from 'vitest';

import { settled, stallGets } from './lost-response';
import { createTestQueryClient } from './render';

/**
 * 느린 서버 재현(2026-12-24, #591 버그 4의 나머지 화면) — 변경은 끝났는데 뒤이은 다시 읽기가 답하지 않는 경우. 확인 창 · 버튼은 변경이
 * 끝나면 풀리고(patterns §6) 화면은 응답 값으로 먼저 바뀌어야 한다.
 *
 * 훅을 띄우고 처음 조회가 모두 끝날 때까지 기다린다. 그 뒤 `stall()`을 부르면 모든 GET이 멈춘다. 실제 화면처럼 레이아웃 · 헤더가 여는
 * 조회(GE-3 · GM-1 등)를 같이 띄운다 — 열려 있지 않은 조회는 무효화해도 다시 읽지 않아 기다림이 드러나지 않는다
 */
export async function open<T>(useHook: () => T) {
  const queryClient = createTestQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <Suspense fallback="불러오는 중">{children}</Suspense>
    </QueryClientProvider>
  );
  const hook = renderHook(useHook, { wrapper });
  await waitFor(() => {
    expect(hook.result.current).not.toBeNull();
    expect(queryClient.isFetching()).toBe(0);
  });
  return { ...hook, queryClient, stall: () => stallGets('*/api/v2/*') };
}

/** 누르고 1초 안에 끝난 결과. 다시 읽기를 기다리면 `'waiting'` */
export const run = <T,>(call: () => Promise<T>): Promise<T | 'waiting'> => act(() => settled(call));
