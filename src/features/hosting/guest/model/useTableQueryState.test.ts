import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useClampPage, useLastCounts } from './useTableQueryState';

describe('useClampPage — 페이지 수가 줄면 마지막 페이지로(리뷰 #147)', () => {
  it('2페이지(1)에서 다시 읽은 페이지 수가 1이면 첫 페이지(0)로', () => {
    const setPage = vi.fn();
    const { rerender } = renderHook(({ total }) => useClampPage(1, total, setPage), {
      initialProps: { total: 2 as number | null },
    });
    expect(setPage).not.toHaveBeenCalled();
    rerender({ total: 1 });
    expect(setPage).toHaveBeenCalledWith(0);
  });

  it('목록이 아예 비면(0) 첫 페이지로, 페이지 수를 모르면(null) 그대로', () => {
    const setPage = vi.fn();
    renderHook(() => useClampPage(3, null, setPage));
    expect(setPage).not.toHaveBeenCalled();
    renderHook(() => useClampPage(3, 0, setPage));
    expect(setPage).toHaveBeenCalledWith(0);
  });

  it('범위 안이면 건드리지 않는다', () => {
    const setPage = vi.fn();
    renderHook(() => useClampPage(2, 3, setPage));
    renderHook(() => useClampPage(0, 0, setPage));
    expect(setPage).not.toHaveBeenCalled();
  });
});

describe('useLastCounts — 목록이 실패해도 칩 숫자를 지우지 않는다(Ready 전수조사 2026-12-06 ⑤)', () => {
  it('받은 건수를 두었다가 응답이 비면(실패) 그대로 돌려준다', () => {
    const a = { all: 6 };
    const b = { all: 4 };
    const { result, rerender } = renderHook(({ counts }) => useLastCounts(counts), {
      initialProps: { counts: undefined as { all: number } | undefined },
    });
    expect(result.current).toBeNull();
    rerender({ counts: a });
    expect(result.current).toBe(a);
    rerender({ counts: undefined });
    expect(result.current).toBe(a);
    rerender({ counts: b });
    expect(result.current).toBe(b);
  });
});
