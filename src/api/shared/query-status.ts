/** 화면이 그릴 조회 상태 — `queryStatus` */
export type QueryViewStatus = 'pending' | 'error' | 'success';

/**
 * 조회 결과를 화면 상태로(patterns §4-5): **데이터가 있으면 유지하고, 없을 때만 오류**.
 *
 * TanStack Query v5는 데이터가 남아 있어도 다시 읽기가 실패하면 `status`가 `error`다. 그 값을 그대로 화면 갈래에 쓰면 보던 목록 · 폼이
 * 오류 화면으로 바뀐다(코드 전수 리뷰 2026-12-24 패턴 2 · 6). 훅은 `query.status` 대신 이것을 돌려준다.
 * 조건을 바꾼 새 키의 첫 조회가 실패하면 `keepPreviousData`여도 `data`가 없어 `error`다. 404처럼 옛 값을 보이면 안 되는 코드는 훅이 먼저 가른다
 */
export function queryStatus(query: { data: unknown; isError: boolean }): QueryViewStatus {
  if (query.data !== undefined) return 'success';
  return query.isError ? 'error' : 'pending';
}
