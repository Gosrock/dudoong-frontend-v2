import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { OverlayProvider } from 'overlay-kit';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { openImageCrop } from './ImageCropSheet';

/** 칸 폭 342(GUI) — jsdom은 배치가 없어 정해 준다 */
beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(342);
  URL.createObjectURL = vi.fn(() => 'blob:mock');
  URL.revokeObjectURL = vi.fn();
});
afterEach(() => {
  vi.restoreAllMocks();
});

async function openCrop(size: { width: number; height: number }) {
  render(<OverlayProvider>{null}</OverlayProvider>);
  act(() => void openImageCrop(new File(['x'], 'a.png', { type: 'image/png' }), 'PROFILE'));
  await screen.findByRole('dialog', { name: '이미지 위치 조정' });
  const img = document.querySelector<HTMLImageElement>('img[src="blob:mock"]')!;
  Object.defineProperties(img, {
    naturalWidth: { value: size.width },
    naturalHeight: { value: size.height },
  });
  fireEvent.load(img);
  await waitFor(() => expect(img.style.transform).not.toBe(''));
  const at = () => /translate\((-?[\d.]+)px, (-?[\d.]+)px\)$/.exec(img.style.transform)!.slice(1);
  return { at: () => at().map(Number) };
}

describe('이미지 자르기 — 키보드로 위치 옮기기(코드 전수 리뷰 7-9)', () => {
  it('자를 영역에 포커스하고 화살표 키로 옮긴다 — 빈 곳이 생기지 않는 데까지만', async () => {
    // 가로로 긴 사진 — 확대 1에서는 좌우로만 움직인다(가이드 290, 사진 580 → 최대 ±145)
    const { at } = await openCrop({ width: 800, height: 400 });
    const user = userEvent.setup();
    const area = screen.getByLabelText(/자를 영역/);
    act(() => area.focus());
    expect(area).toHaveFocus();
    expect(at()).toEqual([0, 0]);
    await user.keyboard('{ArrowRight}');
    const [step] = at();
    expect(step).toBeGreaterThan(0);
    await user.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(at()).toEqual([-step!, 0]);
    await user.keyboard('{ArrowDown}');
    expect(at()).toEqual([-step!, 0]);
    await user.keyboard('{ArrowLeft>60/}');
    expect(at()[0]).toBeCloseTo(-145);
  });
});
