import {
  isServer,
  MutationCache,
  QueryCache,
  QueryClient,
  type QueryKey,
} from '@tanstack/react-query';

import { log } from '@/utils/log';

import { errorMessageOf, notifyError } from './error-toast';
import { trackErrorShown } from './error-tracking';
import { ApiError, isApiError, isForbidden, isSessionLost, isUncertainChange } from './errors';
import { rereadAfterLost } from './uncertain';

/**
 * 5xx와 네트워크 오류에서만 1회 재시도한다(tech-decisions §4 QueryClient 기본 옵션).
 * 파싱 실패(`PARSE_ERROR`)는 다시 불러도 같으니 재시도하지 않는다.
 */
function shouldRetry(failureCount: number, error: unknown) {
  if (failureCount >= 1) return false;
  // 네트워크·타임아웃은 http.ts가 ApiError(0, 'NETWORK' | 'TIMEOUT')로 바꿔 던진다
  if (error instanceof ApiError) {
    return (error.status >= 500 || error.status === 0) && error.code !== 'PARSE_ERROR';
  }
  return false;
}

// ─── 전역 에러 처리 ──────────────────────────────────────────

const logFields = (e: unknown) =>
  isApiError(e)
    ? { status: e.status, code: e.code, route: e.route }
    : { name: e instanceof Error ? e.name : typeof e };

/**
 * 조회 실패: 배경 재조회 실패(`data`가 이미 있음)만 토스트. 첫 로딩 실패는 화면 상태(`{status, retry}`)·`<AsyncBoundary>`·공용 404 화면,
 * 무한 목록 다음 페이지 실패는 목록 하단 재시도가 맡는다(patterns §4-5, §12). 세션 상실은 띄우지 않는다.
 * `meta.silent`인 조회(벨처럼 사용자가 할 일이 없는 배경 조회)도 띄우지 않는다.
 */
export function shouldToastQueryError(
  error: unknown,
  state: { data: unknown; fetchMeta: unknown },
  meta?: Record<string, unknown>,
): boolean {
  if (isSessionLost(error)) return false;
  if (meta?.silent === true) return false;
  if (state.data === undefined) return false;
  const fetchMore = (state.fetchMeta as { fetchMore?: unknown } | null)?.fetchMore;
  return fetchMore === undefined;
}

/**
 * 공연 관리 조회(`eventManageKey` 아래 — 예매자 · 티켓 …)가 403이면 권한을 잃었을 수 있다 → GE-3을 다시 읽는다. GE-3도 403이면
 * 공연 스코프가 화면을 바꾸고 받은 값을 비운다(`useEventScope`, 보안 전수 검토 I7).
 * 키 모양은 `src/api/event/queries.ts`와 같다 — import하면 공연 스키마가 모든 라우트 첫 로드에 실린다.
 */
function recheckEventAccess(client: QueryClient, error: unknown, key: QueryKey) {
  if (!isForbidden(error) || key[0] !== 'events' || key[2] !== 'manage' || key.length <= 3) return;
  void client.invalidateQueries({ queryKey: key.slice(0, 3), exact: true });
}

function makeQueryClient() {
  const client = new QueryClient({
    queryCache: new QueryCache({
      onError: (error, query) => {
        if (isSessionLost(error)) return;
        log('warn', 'query.failed', logFields(error));
        recheckEventAccess(client, error, query.queryKey);
        if (!shouldToastQueryError(error, query.state, query.meta)) return;
        trackErrorShown(error);
        // 같은 쿼리가 한꺼번에 실패해도 하나만 뜨게 queryKey 해시를 id로
        notifyError(errorMessageOf(error), `query:${query.queryHash}`);
      },
    }),
    // 응답을 못 받은 변경은 서버에 반영됐을 수 있어 보이는 조회를 다시 읽는다(`meta.rereadOnLost: false`면 화면이 맡는다).
    // 그 밖의 변경 실패는 로그만 남긴다. 화면 반응(토스트·안내·이동)은 호출 쪽이 try/catch(연쇄면 `tryCatch`) + `handleError`로 한다(tech-decisions §4)
    mutationCache: new MutationCache({
      onError: (error, _variables, _result, mutation) => {
        if (isSessionLost(error)) return;
        log('warn', 'mutation.failed', logFields(error));
        if (isUncertainChange(error) && mutation.meta?.rereadOnLost !== false) {
          rereadAfterLost(client);
        }
      },
    }),
    defaultOptions: {
      queries: {
        // 조작 화면·viewer 쿼리 기준 0. 공개 프리페치 쿼리는 queryOptions에서 30초를 준다(tech-decisions §4).
        staleTime: 0,
        retry: shouldRetry,
      },
      // 기본('online')은 오프라인에서 누른 변경을 멈춰 두었다가 연결되면 보낸다 — 이미 떠난 화면의 주문 · 승인이 늦게 나간다.
      // 바로 실패시키고 다시 누르게 한다(보안 전수 검토 I11)
      mutations: { retry: false, networkMode: 'always' },
    },
  });
  return client;
}

let browserQueryClient: QueryClient | undefined;

/**
 * Next 공식 가이드 방식. 서버 렌더마다 새로 만들고 브라우저에서는 하나를 재사용한다.
 * 컴포넌트는 이 함수가 아니라 `useQueryClient()`를 쓴다(tech-decisions §4).
 */
export function getQueryClient() {
  if (isServer) return makeQueryClient();
  browserQueryClient ??= makeQueryClient();
  return browserQueryClient;
}
