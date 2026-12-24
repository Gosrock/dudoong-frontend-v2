import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { leaveOverlayEntry, useCloseOnBack } from './useCloseOnBack';

/** 오버레이를 열기 전 맨 위 항목인지 — 닫은 뒤 여기로 돌아와야 뒤로가기가 헛돌지 않는다 */
const atPage = () => (window.history.state as { page?: number } | null)?.page === current;
const onMark = () => (window.history.state as { ddOverlay?: string } | null)?.ddOverlay != null;
let current = 0;

beforeEach(() => {
  current += 1;
  window.history.pushState({ page: current }, '', '/tickets');
});
afterEach(() => vi.restoreAllMocks());

/** 표시를 펼쳐 넣으므로(`page`도 남는다) 표시가 없는 것까지 본다 */
const backOnPage = () => waitFor(() => expect([atPage(), onMark()]).toEqual([true, false]));
/** 기다리는 뒤로가기가 없을 때까지 */
const settle = () => act(() => new Promise((r) => setTimeout(r, 60)));
const goBack = async () => {
  act(() => window.history.back());
  await settle();
};

type Props = { open: boolean; hold?: boolean; confirmsClose?: boolean };
const mount = (onClose = vi.fn(), initialProps: Props = { open: true }) => ({
  onClose,
  ...renderHook(
    ({ open, hold, confirmsClose }: Props) =>
      useCloseOnBack(open, onClose, { hold, confirmsClose }),
    { initialProps },
  ),
});

describe('useCloseOnBack', () => {
  it('뒤로가기 → onClose 한 번, UI로 닫으면 항목을 걷는다', async () => {
    const a = mount();
    expect(onMark()).toBe(true);
    await goBack();
    expect(a.onClose).toHaveBeenCalledTimes(1);
    a.rerender({ open: false });
    await backOnPage();

    a.rerender({ open: true });
    expect(onMark()).toBe(true);
    a.rerender({ open: false });
    await backOnPage();
    await settle();
    expect(a.onClose).toHaveBeenCalledTimes(1);
  });

  it('hold면 몇 번을 눌러도 닫지 않고 항목이 남는다(2-3)', async () => {
    const a = mount(vi.fn(), { open: true, hold: true });
    await goBack();
    await goBack();
    expect(a.onClose).not.toHaveBeenCalled();
    expect(onMark()).toBe(true);
  });

  it('confirmsClose면 묻는 동안 항목을 다시 넣어, 거절한 뒤의 뒤로가기도 다시 묻는다(2-3)', async () => {
    const a = mount(vi.fn(), { open: true, confirmsClose: true });
    await goBack();
    expect(a.onClose).toHaveBeenCalledTimes(1);
    expect(onMark()).toBe(true);
    await goBack();
    expect(a.onClose).toHaveBeenCalledTimes(2);
    a.rerender({ open: false });
    await backOnPage();
  });

  it('확인 창과 그 아래 시트가 같이 닫혀도 두 항목을 모두 걷는다', async () => {
    const sheet = mount();
    const confirm = mount();
    act(() => {
      confirm.rerender({ open: false });
      sheet.rerender({ open: false });
    });
    await backOnPage();
    expect(sheet.onClose).not.toHaveBeenCalled();
  });

  it('안쪽 시트가 떼어지면서 바깥이 닫히고 결과 화면이 열려도, 결과 화면은 열린 채 — 닫으면 한 번에 앞 화면(2-2)', async () => {
    const layer = mount();
    const sheet = mount();
    const done = mount(vi.fn(), { open: false });
    act(() => {
      sheet.unmount();
      layer.rerender({ open: false });
      done.rerender({ open: true });
    });
    await settle();
    expect(done.onClose).not.toHaveBeenCalled();
    expect(onMark()).toBe(true);
    await goBack();
    expect(done.onClose).toHaveBeenCalledTimes(1);
    await backOnPage();
  });

  it('세 겹에서 맨 위를 닫아도 맨 아래는 닫히지 않는다', async () => {
    const [a, b, c] = [mount(), mount(), mount()];
    await goBack();
    expect(c.onClose).toHaveBeenCalledTimes(1);
    expect(b.onClose).not.toHaveBeenCalled();
    expect(a.onClose).not.toHaveBeenCalled();
  });

  it('열린 채 떼어지면 back()을 부르지 않는다 — 화면 이동을 되돌리지 않게', async () => {
    const back = vi.spyOn(window.history, 'back');
    const a = mount();
    a.unmount();
    await settle();
    expect(back).not.toHaveBeenCalled();
  });

  it('걷는 중에 다른 오버레이가 열리면 끝난 뒤에 항목을 넣는다', async () => {
    const a = mount();
    a.rerender({ open: false });
    await Promise.resolve(); // 걷기 시작(popstate 전)
    const b = mount();
    await settle();
    expect(b.onClose).not.toHaveBeenCalled();
    expect(onMark()).toBe(true);
    await goBack();
    expect(b.onClose).toHaveBeenCalledTimes(1);
    await backOnPage();
  });

  it('leaveOverlayEntry — 열린 오버레이를 닫으며 항목을 소비한다. 없으면 바로 끝난다', async () => {
    const a = mount();
    await act(() => leaveOverlayEntry());
    expect(a.onClose).toHaveBeenCalledTimes(1);
    await backOnPage();
    const back = vi.spyOn(window.history, 'back');
    await leaveOverlayEntry();
    expect(back).not.toHaveBeenCalled();
  });
});

describe('빠르게 두 번 눌러도 한 번만 뒤로 간다(PR #596 리뷰 55)', () => {
  it('leaveOverlayEntry — 둘째 호출은 첫째와 같이 끝난다', async () => {
    const back = vi.spyOn(window.history, 'back');
    mount();
    await act(() => Promise.all([leaveOverlayEntry(), leaveOverlayEntry()]));
    await settle();
    expect(back).toHaveBeenCalledTimes(1);
    expect([atPage(), onMark()]).toEqual([true, false]);
  });

  it('release — 둘째 호출도 항목이 빠진 뒤에 끝난다', async () => {
    const back = vi.spyOn(window.history, 'back');
    const a = mount();
    const { release } = a.result.current;
    void release();
    await act(() => release());
    expect(onMark()).toBe(false);
    await settle();
    expect(back).toHaveBeenCalledTimes(1);
    expect(atPage()).toBe(true);
  });

  it('leaveOverlayEntry와 release가 겹쳐도 한 화면만 뒤로 간다', async () => {
    const back = vi.spyOn(window.history, 'back');
    const a = mount();
    await act(() => Promise.all([leaveOverlayEntry(), a.result.current.release()]));
    await settle();
    expect(back).toHaveBeenCalledTimes(1);
    expect([atPage(), onMark()]).toEqual([true, false]);
  });

  it('위 확인 창을 걷는 뒤로가기가 도는 중이면 끝난 뒤에 아래 시트를 뺀다', async () => {
    mount();
    const confirm = mount();
    confirm.rerender({ open: false });
    await act(async () => {
      await Promise.resolve();
      await leaveOverlayEntry();
    });
    await settle();
    expect([atPage(), onMark()]).toEqual([true, false]);
  });

  it('위 항목을 걷는 중에 leaveOverlayEntry와 release가 함께 기다려도 한 번씩만 뒤로 간다', async () => {
    const back = vi.spyOn(window.history, 'back');
    const sheet = mount();
    const confirm = mount();
    confirm.rerender({ open: false });
    await act(async () => {
      await Promise.resolve();
      await Promise.all([leaveOverlayEntry(), sheet.result.current.release()]);
    });
    await settle();
    // 확인 창 하나 + 시트 하나
    expect(back).toHaveBeenCalledTimes(2);
    expect([atPage(), onMark()]).toEqual([true, false]);
  });
});
