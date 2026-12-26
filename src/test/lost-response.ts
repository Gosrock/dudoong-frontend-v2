import { delay, getResponse, http, type HttpHandler, HttpResponse } from 'msw';
import { vi } from 'vitest';

import { handlers } from '@/api/__mocks__/handlers';
import { server } from '@/api/__mocks__/server';

type Method = 'post' | 'patch' | 'put' | 'delete';

/**
 * 끊긴 변경 재현(스테이징 2026-12-21 — 10초 타임아웃에 끊겼는데 서버에는 반영됨).
 * - `applied: true` — 기본 핸들러가 가짜 저장소를 바꾼 뒤 응답만 잃는다
 * - `applied: false` — 서버에 닿지 않았다
 */
export function loseResponse(method: Method, path: string, { applied }: { applied: boolean }) {
  const handler: HttpHandler = http[method](path, async ({ request }) => {
    if (applied) await getResponse(handlers, request.clone());
    return HttpResponse.error();
  });
  server.use(handler);
}

/** 이 GET은 답하지 않는다(서버가 멈춤) — 앞선 조회가 끝난 뒤 부른다 */
export function stallGets(path: string) {
  server.use(
    http.get(path, async () => {
      await delay('infinite');
      return HttpResponse.error();
    }),
  );
}

/** `run`이 1초 안에 끝나면 그 결과, 아니면 `'waiting'` — 멈춘 조회(`stallGets`)를 기다리는지 본다 */
export const settled = <T>(run: () => Promise<T>): Promise<T | 'waiting'> =>
  Promise.race([
    run(),
    new Promise<'waiting'>((resolve) => setTimeout(() => resolve('waiting'), 1000)),
  ]);

/**
 * 확인 조회 사이 쉬는 시간(모두 14초)을 빨리 감으며 `run`을 끝까지 돌린다. 요청은 진짜 이벤트 루프가 처리하므로 한 걸음(50ms)마다 잠깐
 * 실제로 쉰다
 */
export async function fastForward<T>(run: () => Promise<T>): Promise<T> {
  const realSetTimeout = globalThis.setTimeout;
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  try {
    let settled = false;
    const result = run().finally(() => (settled = true));
    result.catch(() => {});
    while (!settled) {
      await vi.advanceTimersByTimeAsync(50);
      await new Promise((resolve) => realSetTimeout(resolve, 2));
    }
    // 끝난 직후의 구독 알림(react-query가 setTimeout 0으로 미룬다)까지 흘려보낸다
    await vi.advanceTimersByTimeAsync(50);
    return await result;
  } finally {
    vi.useRealTimers();
  }
}

/**
 * 요청 하나를 붙잡아 둔다 — `arrived`는 요청이 닿은 때, `release()`를 부르면 그때의 핸들러(테스트가 `server.use`로 바꾼 것 포함)로
 * 답한다. 응답을 기다리는 동안 사용자가 한 일을 재현한다(전수 리뷰 5-5 · 6-6 · 7-2). 처음 한 번만 붙잡는다
 */
export function holdResponse(method: Method | 'get', path: string) {
  const arrived = Promise.withResolvers<void>();
  const gate = Promise.withResolvers<void>();
  server.use(
    http[method](
      path,
      async () => {
        arrived.resolve();
        await gate.promise;
        // 아무것도 돌려주지 않으면 MSW가 다음 핸들러로 넘긴다
      },
      { once: true },
    ),
  );
  return { arrived: arrived.promise, release: () => gate.resolve() };
}
