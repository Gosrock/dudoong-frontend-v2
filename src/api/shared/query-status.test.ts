import { expect, it } from 'vitest';

import { queryStatus } from './query-status';

it.each([
  [{ data: undefined, isError: false }, 'pending'],
  [{ data: undefined, isError: true }, 'error'],
  [{ data: [], isError: false }, 'success'],
  // 다시 읽기 실패 — 받아 둔 값을 유지한다
  [{ data: [], isError: true }, 'success'],
  // null도 받은 값이다
  [{ data: null, isError: true }, 'success'],
])('데이터가 있으면 유지, 없을 때만 오류 %o → %s', (query, status) => {
  expect(queryStatus(query)).toBe(status);
});
