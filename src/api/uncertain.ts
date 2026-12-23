import type {
  FetchQueryOptions,
  MutationFunction,
  MutationFunctionContext,
  QueryClient,
  QueryKey,
} from '@tanstack/react-query';

import { notifyError } from './error-toast';
import { isSessionLost, isUncertainChange } from './errors';

/**
 * 끊긴 변경(TIMEOUT · NETWORK) 뒤 상태 맞추기(patterns §4-5, 스테이징 테스트 2026-12-21). 응답을 못 받았을 뿐 서버에는 반영됐을 수 있다.
 * **다시 보내지 않는다** — 조회로만 확인한다.
 * - 화면이 성공을 판정할 수 있으면 훅이 `confirmLost`로 감싼다(초대 수락 · 선물받기 · 호스트 만들기 · 공연 취소)
 * - 그 밖의 모든 변경은 `query-client`의 `MutationCache`가 `rereadAfterLost`로 보이는 조회를 다시 읽는다
 */

export const CHECKING_MESSAGE = '결과를 확인하고 있어요. 잠시만 기다려 주세요.';

/** 확인 조회 사이 쉬는 시간. 스테이징이 10~30초 멈췄다 — 바로 한 번, 그 뒤 점점 늘려서 */
const CHECK_WAITS_MS = [0, 2_000, 4_000, 8_000];
/** 확인을 새로 시작하지 않는 시점 — 조회도 멈춰 있으면 끝없이 기다리게 하지 않는다 */
const CHECK_LIMIT_MS = 30_000;

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * 변경 함수를 감싼다. 응답을 잃으면 `check`(조회)로 반영됐는지 보고, 반영됐으면 그 값으로 성공한다 — 확인하는 동안 mutation은
 * `isPending`이라 버튼이 잠겨 있고, 옵션 `onSuccess`도 그대로 돈다. 확인하지 못하면 원래 에러를 던진다.
 * `check`는 반영됐으면 결과, 아니면(또는 모르면) `null`. 던지면 다시 확인한다.
 */
export function confirmLost<T, V>(
  send: MutationFunction<T, V> | undefined,
  check: (variables: V) => Promise<T | null>,
) {
  return async (variables: V, context?: MutationFunctionContext): Promise<T> => {
    try {
      return await send!(variables, context!);
    } catch (error) {
      if (!isUncertainChange(error)) throw error;
      notifyError(CHECKING_MESSAGE, 'mutation:CHECKING');
      const startedAt = performance.now();
      for (const ms of CHECK_WAITS_MS) {
        if (performance.now() - startedAt > CHECK_LIMIT_MS) break;
        if (ms > 0) await wait(ms);
        try {
          const applied = await check(variables);
          if (applied !== null) return applied;
        } catch (e) {
          if (isSessionLost(e)) throw e;
        }
      }
      throw error;
    }
  };
}

/** 확인용으로 지금 값을 한 번 읽는다. 따로 둔 키라 화면이 보고 있는 캐시(값 · 에러)를 건드리지 않는다 */
export function readNow<T>(
  queryClient: QueryClient,
  options: { queryKey: QueryKey; queryFn?: unknown },
): Promise<T> {
  return queryClient.fetchQuery({
    queryKey: ['lost-check', ...options.queryKey],
    queryFn: options.queryFn as FetchQueryOptions<T>['queryFn'],
    staleTime: 0,
    gcTime: 0,
    retry: false,
  });
}

/** 서버가 타임아웃 뒤에 끝낼 수 있어 한 번 더 읽는 시점 */
export const UNCERTAIN_REREAD_MS = 5_000;

/** 보이는 조회를 다시 읽고(나머지는 열 때 새로), 조금 뒤 한 번 더 */
export function rereadAfterLost(queryClient: QueryClient) {
  void queryClient.invalidateQueries();
  setTimeout(() => void queryClient.invalidateQueries(), UNCERTAIN_REREAD_MS);
}
