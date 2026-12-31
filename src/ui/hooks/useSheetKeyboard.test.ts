import { describe, expect, it } from 'vitest';

import { sheetFrame } from './useSheetKeyboard';

describe('sheetFrame — 키보드가 올라온 화면에서 시트 자리', () => {
  it('키보드가 없으면 null', () => {
    expect(sheetFrame(740, { height: 740, offsetTop: 0, scale: 1 })).toBeNull();
  });

  it('키보드 높이만큼 올린다', () => {
    expect(sheetFrame(740, { height: 404, offsetTop: 0, scale: 1 })).toEqual({
      bottom: 336,
      height: 404,
    });
  });

  it('사파리가 화면을 민 만큼은 덜 올린다 — 두 번 올리지 않는다', () => {
    expect(sheetFrame(740, { height: 404, offsetTop: 200, scale: 1 })?.bottom).toBe(136);
    expect(sheetFrame(740, { height: 404, offsetTop: 336, scale: 1 })?.bottom).toBe(0);
  });

  it('확대된 채 키보드가 올라와도 보이는 범위의 아래 끝에 맞춘다', () => {
    expect(sheetFrame(740, { height: 353, offsetTop: 387, scale: 1.143 })?.bottom).toBe(0);
  });

  it('손가락으로 확대만 한 것은 키보드로 보지 않는다', () => {
    expect(sheetFrame(740, { height: 370, offsetTop: 100, scale: 2 })).toBeNull();
  });

  it('키보드에 맞춰 기준 높이도 줄면 키보드 없는 높이와 견준다 — 시트는 이미 제자리', () => {
    const viewport = { height: 336, offsetTop: 48, scale: 1.142 };
    expect(sheetFrame(384, viewport)).toBeNull();
    expect(sheetFrame(384, viewport, 714)).toEqual({ bottom: 0, height: 336 });
  });

  it('주소창이 접히고 펴진 만큼은 키보드로 보지 않는다', () => {
    expect(sheetFrame(640, { height: 640, offsetTop: 0, scale: 1 }, 740)).toBeNull();
  });
});
