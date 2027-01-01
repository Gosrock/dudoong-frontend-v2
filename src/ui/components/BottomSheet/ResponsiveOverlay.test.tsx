import { act, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ResponsiveOverlay } from './ResponsiveOverlay';

/** 폭을 바꿀 수 있는 matchMedia — `(min-width: 1024px)` 하나만 본다 */
function fakeViewport(initialDesktop: boolean) {
  let desktop = initialDesktop;
  const listeners = new Set<() => void>();
  const mql = {
    get matches() {
      return desktop;
    },
    media: '',
    onchange: null,
    addEventListener: (_: string, l: () => void) => listeners.add(l),
    removeEventListener: (_: string, l: () => void) => listeners.delete(l),
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  };
  vi.spyOn(window, 'matchMedia').mockImplementation(() => mql as unknown as MediaQueryList);
  return {
    resize(toDesktop: boolean) {
      desktop = toDesktop;
      act(() => listeners.forEach((l) => l()));
    },
  };
}

function Form() {
  const [value, setValue] = useState('');
  return <input aria-label="예금주" value={value} onChange={(e) => setValue(e.target.value)} />;
}

beforeEach(() => {
  window.history.replaceState(null, '', '/');
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe('ResponsiveOverlay — 열린 채 화면 폭이 1024를 넘나들 때', () => {
  it('모바일 시트에서 입력한 값이 폭이 PC로 바뀌어도 남는다(태블릿 회전)', async () => {
    // Given: 모바일 폭에서 시트를 열고 입력
    const viewport = fakeViewport(false);
    render(
      <ResponsiveOverlay open onOpenChange={() => {}} title="환불받을 계좌">
        <Form />
      </ResponsiveOverlay>,
    );
    const input = await screen.findByRole('textbox', { name: '예금주' });
    act(() => {
      input.focus();
    });
    // React 제어 입력 — 값 바꾸기
    const { fireEvent } = await import('@testing-library/react');
    fireEvent.change(input, { target: { value: '홍길동' } });
    expect(screen.getByRole('textbox', { name: '예금주' })).toHaveValue('홍길동');

    // When: 열린 채 폭이 PC로(1024 이상)
    viewport.resize(true);

    // Then: 다시 그려져 입력이 지워지지 않는다
    expect(screen.getByRole('textbox', { name: '예금주' })).toHaveValue('홍길동');
  });

  it('닫혀 있을 때 폭이 바뀌면 다음에 열 때는 새 폭의 모양(PC 모달)으로 연다', async () => {
    const viewport = fakeViewport(false);
    function Harness({ open }: { open: boolean }) {
      return (
        <ResponsiveOverlay open={open} onOpenChange={() => {}} title="환불받을 계좌">
          <Form />
        </ResponsiveOverlay>
      );
    }
    const { rerender } = render(<Harness open={false} />);
    viewport.resize(true);
    rerender(<Harness open />);
    const dialog = await screen.findByRole('dialog');
    // PC Modal은 vaul 시트 표시(`data-vaul-drawer`)가 없다
    expect(dialog).not.toHaveAttribute('data-vaul-drawer');
  });
});

describe('ResponsiveOverlay — 보기만 하는 시트의 ✕(sheetShowClose)', () => {
  const view = (desktop: boolean) => {
    fakeViewport(desktop);
    render(
      <ResponsiveOverlay open onOpenChange={() => {}} title="공유하기" sheetShowClose={false}>
        <button type="button">링크 복사</button>
      </ResponsiveOverlay>,
    );
    return screen.findByRole('button', { name: '닫기' });
  };

  it('모바일은 ✕ 대신 화면 읽기용 숨은 [닫기]만 남는다', async () => {
    const close = await view(false);
    expect(close).toHaveTextContent('닫기'); // ✕는 글자 없이 aria-label만 있다
    expect(screen.getAllByRole('button', { name: '닫기' })).toHaveLength(1);
  });

  it('PC 모달의 ✕는 그대로다', async () => {
    const close = await view(true);
    expect(close).toHaveAttribute('aria-label', '닫기');
  });
});
