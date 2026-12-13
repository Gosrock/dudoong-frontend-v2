import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { renderWithProviders } from '@/test/render';

import { useTableQueryState } from '../model/useTableQueryState';
import { SearchBar } from './GuestParts';

const TYPES = [{ key: 'NAME', label: '주문자' }] as const;

/** 탭처럼 `useTableQueryState`와 `SearchBar`를 잇고, 적용된 검색어를 화면에 보인다 */
function Harness() {
  const table = useTableQueryState('ALL', 'NAME' as const);
  return (
    <>
      <SearchBar
        label="주문 검색어"
        types={TYPES}
        type={table.searchType}
        onTypeChange={table.setSearchType}
        keyword={table.keywordInput}
        onKeywordChange={table.setKeywordInput}
        keywordMax={table.keywordMax}
        onSubmit={table.submitSearch}
        onClear={table.clearSearch}
      />
      <output aria-label="적용된 검색어">{table.applied.keyword}</output>
    </>
  );
}

describe('SearchBar', () => {
  it('지우기 버튼은 입력과 적용된 검색을 함께 푼다 — 직전 검색어를 다시 적용하지 않는다(tap-review 2026-12-13)', async () => {
    const user = userEvent.setup();
    renderWithProviders(<Harness />);
    const input = screen.getByRole('searchbox', { name: '주문 검색어' });
    await user.type(input, '김철수{Enter}');
    expect(screen.getByRole('status', { name: '적용된 검색어' })).toHaveTextContent('김철수');

    await user.click(screen.getByRole('button', { name: '검색어 지우기' }));
    expect(input).toHaveValue('');
    expect(screen.getByRole('status', { name: '적용된 검색어' })).toHaveTextContent('');
  });
});
