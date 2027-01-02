import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { scrollToAndHold } from './scroll-pin';

/** 문서 안 자리 `docTop`에 있는 요소와, 부르면 그 자리로 바로 가는 `scrollIntoView` */
let docTop = 0;
let docHeight = 0;
let notifyResize: () => void = () => {};
const el = () => document.getElementById('target')!;
const setScrollY = (value: number) =>
  Object.defineProperty(window, 'scrollY', { value, configurable: true });
const grow = (px: number) => {
  docTop += px;
  docHeight += px;
  notifyResize();
};
const end = () => window.dispatchEvent(new Event('scrollend'));
const calls = () =>
  vi.mocked(el().scrollIntoView).mock.calls.map(([o]) => (o as ScrollIntoViewOptions).behavior);

describe('scrollToAndHold — 누른 요소를 사용자가 움직이기 전까지 붙든다', () => {
  let stop: () => void = () => {};
  beforeEach(() => {
    vi.useFakeTimers();
    docTop = 2000;
    docHeight = 5000;
    setScrollY(0);
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(cb: () => void) {
          notifyResize = cb;
        }
        observe() {}
        disconnect() {
          notifyResize = () => {};
        }
      },
    );
    Object.defineProperty(document.documentElement, 'scrollHeight', {
      get: () => docHeight,
      configurable: true,
    });
    const target = document.createElement('section');
    target.id = 'target';
    target.getBoundingClientRect = () => ({ top: docTop - window.scrollY }) as DOMRect;
    target.scrollIntoView = vi.fn(() => setScrollY(docTop));
    document.body.append(target);
  });
  afterEach(() => {
    stop();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    document.body.innerHTML = '';
  });

  it('옮기는 중 위쪽이 늘면 새 자리로 다시 부드럽게, 자리가 그대로면 건드리지 않는다', () => {
    stop = scrollToAndHold(el(), 'smooth', vi.fn());
    notifyResize();
    expect(calls()).toEqual(['smooth']);
    grow(85);
    expect(calls()).toEqual(['smooth', 'smooth']);
    expect(window.scrollY).toBe(2085);
  });

  it('도착하기 전에 온 끝 신호(앞 스크롤의 scrollend)에는 뛰지 않고 이어서 부드럽게 옮긴다', () => {
    const onMoving = vi.fn();
    vi.mocked(el().scrollIntoView).mockImplementation(() => {});
    setScrollY(600);
    stop = scrollToAndHold(el(), 'smooth', onMoving);
    end(); // 아직 움직이지 않았다 — 앞 스크롤의 것이라 그대로 둔다
    expect(calls()).toEqual(['smooth']);
    setScrollY(900);
    end(); // 가다가 끊겼다 — 이어서
    expect(calls()).toEqual(['smooth', 'smooth']);
    expect(onMoving.mock.calls).toEqual([[true]]);
    setScrollY(2000);
    end();
    expect(calls()).toHaveLength(2);
    expect(onMoving).toHaveBeenLastCalledWith(false);
  });

  it('멈춘 뒤 위쪽이 늘면 바로 맞추고, 맞추는 동안에도 옮기는 중으로 알린다', () => {
    const onMoving = vi.fn();
    stop = scrollToAndHold(el(), 'smooth', onMoving);
    end();
    expect(onMoving.mock.calls).toEqual([[true], [false]]);
    grow(85);
    expect(window.scrollY).toBe(2085);
    expect(calls().at(-1)).toBe('auto');
    expect(onMoving).toHaveBeenLastCalledWith(true);
    end();
    expect(onMoving).toHaveBeenLastCalledWith(false);
  });

  it.each(['wheel', 'pointerdown', 'keydown'])('%s 뒤에는 맞추지 않는다', (type) => {
    stop = scrollToAndHold(el(), 'smooth', vi.fn());
    window.dispatchEvent(new Event(type));
    setScrollY(700);
    end();
    grow(85);
    expect(window.scrollY).toBe(700);
  });

  it('입력 신호 없이 스크롤돼도(화면 읽기 도구) 높이가 그대로였으면 놓는다', () => {
    stop = scrollToAndHold(el(), 'smooth', vi.fn());
    end();
    setScrollY(1500);
    window.dispatchEvent(new Event('scroll'));
    grow(85);
    expect(window.scrollY).toBe(1500);
  });

  it('옮기는 중 입력 신호 없이 목적지에서 멀어지면(스크롤바 · iOS 상태 줄) 놓는다', () => {
    vi.mocked(el().scrollIntoView).mockImplementation(() => {});
    stop = scrollToAndHold(el(), 'smooth', vi.fn());
    for (const y of [400, 900, 300]) {
      setScrollY(y);
      window.dispatchEvent(new Event('scroll'));
    }
    end();
    grow(85);
    expect(calls()).toEqual(['smooth']);
  });

  it('그만두면 옮기는 중도 끝났다고 알리고 더는 맞추지 않는다', () => {
    const onMoving = vi.fn();
    stop = scrollToAndHold(el(), 'smooth', onMoving);
    stop();
    expect(onMoving).toHaveBeenLastCalledWith(false);
    grow(85);
    vi.advanceTimersByTime(2000);
    expect(window.scrollY).toBe(2000);
    expect(onMoving).toHaveBeenCalledTimes(2);
  });
});
