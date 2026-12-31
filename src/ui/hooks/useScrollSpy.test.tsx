import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useScrollSpy, useStickyOffset } from './useScrollSpy';

/** IntersectionObserver 흉내 — 만든 관찰자를 모아 두고 테스트가 직접 항목을 넘긴다 */
class FakeObserver {
  static all: FakeObserver[] = [];
  readonly targets = new Set<Element>();
  constructor(
    readonly callback: IntersectionObserverCallback,
    readonly options?: IntersectionObserverInit,
  ) {
    FakeObserver.all.push(this);
  }
  observe(el: Element) {
    this.targets.add(el);
  }
  unobserve(el: Element) {
    this.targets.delete(el);
  }
  disconnect() {
    this.targets.clear();
  }
  takeRecords() {
    return [];
  }
  /** 띠에 들어온(true) · 나간(false) 섹션 */
  fire(changes: Record<string, boolean>) {
    const entries = Object.entries(changes).map(
      ([id, isIntersecting]) =>
        ({
          target: document.getElementById(id)!,
          isIntersecting,
        }) as unknown as IntersectionObserverEntry,
    );
    this.callback(entries, this as unknown as IntersectionObserver);
  }
}

const IDS = ['a', 'b', 'c'];
const latest = () => FakeObserver.all[FakeObserver.all.length - 1]!;

function setScroll(scrollY: number, scrollHeight = 3000, innerHeight = 800) {
  Object.defineProperty(window, 'scrollY', { value: scrollY, configurable: true });
  Object.defineProperty(window, 'innerHeight', { value: innerHeight, configurable: true });
  Object.defineProperty(document.documentElement, 'scrollHeight', {
    value: scrollHeight,
    configurable: true,
  });
}

describe('useScrollSpy — 스크롤 따라 지금 섹션(공연 상세, 사용자 요청 2026-12-20)', () => {
  beforeEach(() => {
    FakeObserver.all = [];
    vi.stubGlobal('IntersectionObserver', FakeObserver);
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      cb(0);
      return 1;
    });
    for (const id of IDS) {
      const el = document.createElement('section');
      el.id = id;
      el.tabIndex = -1;
      el.scrollIntoView = vi.fn();
      document.body.append(el);
    }
    setScroll(0);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('처음은 첫 섹션 · 관찰 띠는 가리는 높이(+1) 아래부터', () => {
    const { result } = renderHook(() => useScrollSpy(IDS, { offset: 108 }));
    expect(result.current.active).toBe('a');
    expect(latest().options?.rootMargin).toBe('-109px 0px -50% 0px');
    expect(latest().targets.size).toBe(3);
  });

  it('띠에 걸친 섹션 중 문서 순서로 첫 번째, 틈에서는 앞의 값을 둔다', () => {
    const { result } = renderHook(() => useScrollSpy(IDS, { offset: 100 }));
    setScroll(500);
    act(() => latest().fire({ b: true, c: true }));
    expect(result.current.active).toBe('b');
    act(() => latest().fire({ b: false }));
    expect(result.current.active).toBe('c');
    act(() => latest().fire({ c: false }));
    expect(result.current.active).toBe('c');
  });

  it('끝까지 내리면 마지막 섹션(짧아서 띠에 못 올라와도)', () => {
    const { result } = renderHook(() => useScrollSpy(IDS, { offset: 100 }));
    setScroll(2200); // 2200 + 800 = 3000 = 바닥
    act(() => {
      window.dispatchEvent(new Event('scroll'));
    });
    expect(result.current.active).toBe('c');
  });

  it('스크롤하지 않은 짧은 페이지는 바닥이어도 첫 섹션', () => {
    setScroll(0, 800, 800);
    const { result } = renderHook(() => useScrollSpy(IDS, { offset: 100 }));
    act(() => latest().fire({ a: true, b: true, c: true }));
    expect(result.current.active).toBe('a');
  });

  it('탭을 누르면 바로 고르고 옮기는 동안 관찰 결과에 깜빡이지 않는다 — 끝나면 다시 따라간다', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useScrollSpy(IDS, { offset: 100 }));
    const c = document.getElementById('c')!;

    act(() => result.current.scrollTo('c'));
    expect(result.current.active).toBe('c');
    expect(c.scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
    expect(document.activeElement).toBe(c);

    // 지나가는 b — 무시
    setScroll(400);
    act(() => latest().fire({ b: true }));
    expect(result.current.active).toBe('c');

    // 스크롤이 끝난 뒤(scrollend)에는 다시 따라간다
    act(() => {
      window.dispatchEvent(new Event('scrollend'));
    });
    act(() => latest().fire({ a: true }));
    expect(result.current.active).toBe('a');
  });

  it('scrollend가 없어도 스크롤이 이어지는 동안은 붙잡고, 150ms 멈추면 푼다', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useScrollSpy(IDS, { offset: 100 }));
    act(() => result.current.scrollTo('c'));
    for (let i = 0; i < 10; i++) {
      act(() => {
        window.dispatchEvent(new Event('scroll'));
        vi.advanceTimersByTime(140); // 1.4초 동안 부드러운 스크롤
      });
      act(() => latest().fire({ b: true }));
      expect(result.current.active).toBe('c');
    }
    act(() => vi.advanceTimersByTime(150));
    act(() => latest().fire({ a: true }));
    expect(result.current.active).toBe('a');
  });

  it('맨 위로 한 번에 올라와 첫 섹션이 띠 아래에 있으면 첫 섹션', () => {
    const { result } = renderHook(() => useScrollSpy(IDS, { offset: 100 }));
    setScroll(2200);
    act(() => {
      window.dispatchEvent(new Event('scroll'));
    });
    expect(result.current.active).toBe('c');
    setScroll(0);
    document.getElementById('a')!.getBoundingClientRect = () => ({ top: 600 }) as DOMRect;
    act(() => latest().fire({ c: false }));
    expect(result.current.active).toBe('a');
  });

  it('scrollend가 없으면 1초 뒤 풀린다', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useScrollSpy(IDS, { offset: 100 }));
    act(() => result.current.scrollTo('b'));
    act(() => latest().fire({ a: true }));
    expect(result.current.active).toBe('b');
    act(() => vi.advanceTimersByTime(1000));
    act(() => latest().fire({ a: true }));
    expect(result.current.active).toBe('a');
  });

  it('움직임 줄이기면 바로 옮긴다', () => {
    vi.stubGlobal(
      'matchMedia',
      (q: string) => ({ matches: q.includes('reduce') }) as unknown as MediaQueryList,
    );
    const { result } = renderHook(() => useScrollSpy(IDS, { offset: 100 }));
    act(() => result.current.scrollTo('b'));
    expect(document.getElementById('b')!.scrollIntoView).toHaveBeenCalledWith({
      behavior: 'auto',
      block: 'start',
    });
  });

  it('섹션 목록이 바뀌어 지금 섹션이 없어지면 첫 섹션 · offset이 바뀌면 관찰을 다시 건다', () => {
    const { result, rerender } = renderHook(({ ids, offset }) => useScrollSpy(ids, { offset }), {
      initialProps: { ids: IDS, offset: 100 },
    });
    act(() => result.current.scrollTo('c'));
    rerender({ ids: ['a', 'b'], offset: 100 });
    expect(result.current.active).toBe('a');
    const before = FakeObserver.all.length;
    rerender({ ids: ['a', 'b'], offset: 106 });
    expect(FakeObserver.all.length).toBe(before + 1);
    expect(latest().options?.rootMargin).toBe('-107px 0px -50% 0px');
  });
});

describe('useStickyOffset — 붙어 있는 요소가 가리는 높이', () => {
  afterEach(() => {
    document.documentElement.style.removeProperty('--notice-banner-measured');
    vi.restoreAllMocks();
  });

  it('요소가 나중에 그려져도 잰다(`present`)', () => {
    const ref: { current: HTMLElement | null } = { current: null };
    const { result, rerender } = renderHook(({ on }) => useStickyOffset(ref, on), {
      initialProps: { on: false },
    });
    expect(result.current).toBe(0);
    const el = document.createElement('div');
    el.style.top = '56px';
    Object.defineProperty(el, 'offsetHeight', { value: 44 });
    document.body.append(el);
    ref.current = el;
    rerender({ on: true });
    expect(result.current).toBe(100);
    el.remove();
  });

  it('top + 높이, 공지 배너가 끼어들거나 닫혀 문서 변수가 바뀌면 다시 잰다(사용자 요청 2026-12-20)', async () => {
    const el = document.createElement('div');
    document.body.append(el);
    Object.defineProperty(el, 'offsetHeight', { value: 44, configurable: true });
    // jsdom은 calc(var())를 풀지 못한다 — 문서 변수가 있으면 배너 48을 더한 값을 돌려주게 흉내
    vi.spyOn(window, 'getComputedStyle').mockImplementation(
      () =>
        ({
          top: document.documentElement.style.getPropertyValue('--notice-banner-measured')
            ? '112px'
            : '64px',
        }) as CSSStyleDeclaration,
    );
    const ref = { current: el };
    const { result } = renderHook(() => useStickyOffset(ref));
    expect(result.current).toBe(108);

    document.documentElement.style.setProperty('--notice-banner-measured', '48px');
    await vi.waitFor(() => expect(result.current).toBe(156));
    document.documentElement.style.removeProperty('--notice-banner-measured');
    await vi.waitFor(() => expect(result.current).toBe(108));
    el.remove();
  });
});
