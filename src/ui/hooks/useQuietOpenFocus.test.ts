import { describe, expect, it } from 'vitest';

import { useQuietOpenFocus } from './useQuietOpenFocus';

/** 판을 열 때 Radix가 넘기는 이벤트처럼 currentTarget이 판인 이벤트 */
function openEvent(content: HTMLElement) {
  const e = new Event('focus.autoFocusOnMount');
  content.addEventListener(e.type, () => undefined);
  Object.defineProperty(e, 'currentTarget', { value: content });
  return e;
}

describe('useQuietOpenFocus', () => {
  it('누르거나 탭해서 열면 첫 포커스 테두리를 감추고, 판 안에서 키를 누르면 다시 보인다', () => {
    const quiet = useQuietOpenFocus();
    const content = document.createElement('div');
    window.dispatchEvent(new Event('pointerdown'));
    quiet.onOpenAutoFocus(openEvent(content));
    expect(content).toHaveAttribute('data-quiet-focus', 'true');

    quiet.onKeyDownCapture({ currentTarget: content } as never);
    expect(content).not.toHaveAttribute('data-quiet-focus');
  });

  it('키보드로 열면 테두리를 그대로 둔다', () => {
    const quiet = useQuietOpenFocus();
    const content = document.createElement('div');
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    quiet.onOpenAutoFocus(openEvent(content));
    expect(content).not.toHaveAttribute('data-quiet-focus');
  });
});
