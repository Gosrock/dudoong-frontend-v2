import { screen } from '@testing-library/react';
import { useState } from 'react';
import { expect, it } from 'vitest';

import { renderWithProviders } from '@/test/render';

import { DataTable } from './DataTable';

/** 화면처럼 렌더마다 새 칸 정의 — 칸의 state(고름)가 바뀔 때마다 표를 다시 그린다 */
function PickTable() {
  const [picked, setPicked] = useState<number[]>([]);
  const toggle = (id: number) =>
    setPicked((p) => (p.includes(id) ? p.filter((v) => v !== id) : [...p, id]));
  return (
    <DataTable
      caption="목록"
      data={[{ id: 1 }, { id: 2 }]}
      getRowId={(r) => String(r.id)}
      columns={[
        {
          id: 'pick',
          header: <button onClick={() => setPicked([1, 2])}>모두 {picked.length}</button>,
          cell: (r) => (
            <input
              type="checkbox"
              aria-label={`${r.id}번`}
              checked={picked.includes(r.id)}
              onChange={() => toggle(r.id)}
            />
          ),
        },
      ]}
    />
  );
}

it('6-8 칸을 조작해 표를 다시 그려도 키보드 포커스가 그 칸에 남는다', async () => {
  const { user } = renderWithProviders(<PickTable />);
  const box = screen.getByRole('checkbox', { name: '1번' });
  box.focus();
  await user.keyboard(' ');
  expect(screen.getByRole('checkbox', { name: '1번' })).toBeChecked();
  expect(box).toHaveFocus();
  const all = screen.getByRole('button', { name: '모두 1' });
  all.focus();
  await user.keyboard('{Enter}');
  expect(all).toHaveFocus();
  expect(all).toHaveTextContent('모두 2');
});
