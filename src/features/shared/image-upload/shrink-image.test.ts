import { describe, expect, it, vi } from 'vitest';

import {
  type DecodedImage,
  hasTransparentPixel,
  isPngFile,
  pickSmaller,
  SHRINK_MAX_EDGE,
  shrinkImage,
  shrinkSizeOf,
  shrunkNameOf,
} from './shrink-image';

const file = (bytes: number, name: string, type: string) =>
  new File([new Uint8Array(bytes)], name, { type });

/** 가짜 브라우저 — 읽은 크기와 인코딩 결과(크기 · 형식)를 정한다 */
function fakeCodec(
  size: { width: number; height: number } | null,
  out: (keepAlpha: boolean) => Blob | null,
) {
  const encode = vi.fn(async (_size: { width: number; height: number }, keepAlpha: boolean) =>
    out(keepAlpha),
  );
  const close = vi.fn();
  const decode = vi.fn(async (): Promise<DecodedImage | null> =>
    size ? { ...size, encode, close } : null,
  );
  return { codec: { decode }, encode, close };
}

describe('shrinkSizeOf — 긴 변 2000px', () => {
  it('긴 변이 2000을 넘으면 2000으로, 비율 유지', () => {
    expect(SHRINK_MAX_EDGE).toBe(2000);
    expect(shrinkSizeOf({ width: 6000, height: 4000 })).toEqual({ width: 2000, height: 1333 });
    expect(shrinkSizeOf({ width: 3000, height: 9000 })).toEqual({ width: 667, height: 2000 });
  });
  it('2000 이하는 그대로 — 늘리지 않는다', () => {
    expect(shrinkSizeOf({ width: 2000, height: 1000 })).toEqual({ width: 2000, height: 1000 });
    expect(shrinkSizeOf({ width: 10, height: 5 })).toEqual({ width: 10, height: 5 });
  });
  it('아주 가는 이미지도 1px은 남긴다', () => {
    expect(shrinkSizeOf({ width: 40000, height: 1 })).toEqual({ width: 2000, height: 1 });
  });
});

describe('규칙 함수', () => {
  it('PNG 판별 — MIME, 비었으면 이름', () => {
    expect(isPngFile({ type: 'image/png', name: 'a.jpg' })).toBe(true);
    expect(isPngFile({ type: 'image/jpeg', name: 'a.png' })).toBe(false);
    expect(isPngFile({ type: '', name: 'a.PNG' })).toBe(true);
  });
  it('바꾼 이름은 형식에 맞는 확장자', () => {
    expect(shrunkNameOf('poster.png', 'image/jpeg')).toBe('poster.jpg');
    expect(shrunkNameOf('IMG_0001.HEIC', 'image/jpeg')).toBe('IMG_0001.jpg');
    expect(shrunkNameOf('logo.png', 'image/png')).toBe('logo.png');
    expect(shrunkNameOf('noext', 'image/jpeg')).toBe('noext.jpg');
  });
  it('투명 픽셀 — 알파가 255 아닌 픽셀이 하나라도 있으면', () => {
    expect(hasTransparentPixel(new Uint8ClampedArray([0, 0, 0, 255, 9, 9, 9, 255]))).toBe(false);
    expect(hasTransparentPixel(new Uint8ClampedArray([0, 0, 0, 255, 9, 9, 9, 254]))).toBe(true);
  });
  it('줄인 결과가 원본보다 크면 원본 — 원본을 올릴 수 없는 형식(HEIC)이면 결과', () => {
    const shrunk = file(500, 'a.jpg', 'image/jpeg');
    const small = file(100, 'a.jpg', 'image/jpeg');
    const big = file(900, 'a.png', 'image/png');
    expect(pickSmaller(small, shrunk)).toBe(small);
    expect(pickSmaller(big, shrunk)).toBe(shrunk);
    expect(pickSmaller(file(100, 'a.heic', 'image/heic'), shrunk)).toBe(shrunk);
  });
});

describe('shrinkImage', () => {
  it('큰 JPEG → 긴 변 2000으로 그려 JPEG(투명 검사 안 함)', async () => {
    const { codec, encode, close } = fakeCodec(
      { width: 8000, height: 6000 },
      () => new Blob([new Uint8Array(300)], { type: 'image/jpeg' }),
    );
    const out = await shrinkImage(file(5000, 'big.jpeg', 'image/jpeg'), codec);
    expect(encode).toHaveBeenCalledWith({ width: 2000, height: 1500 }, false);
    expect(out).toMatchObject({ name: 'big.jpg', type: 'image/jpeg', size: 300 });
    expect(close).toHaveBeenCalled();
  });

  it('불투명 PNG → JPEG로 바뀐다(이름 · 형식 — 발급 extension과 PUT Content-Type이 이것을 따른다)', async () => {
    const { codec, encode } = fakeCodec(
      { width: 2400, height: 1200 },
      () => new Blob([new Uint8Array(200)], { type: 'image/jpeg' }),
    );
    const out = await shrinkImage(file(4000, 'scan.png', 'image/png'), codec);
    expect(encode).toHaveBeenCalledWith({ width: 2000, height: 1000 }, true);
    expect(out).toMatchObject({ name: 'scan.jpg', type: 'image/jpeg' });
  });

  it('투명 PNG → PNG 그대로(크기만)', async () => {
    const { codec } = fakeCodec({ width: 3000, height: 3000 }, (keepAlpha) =>
      keepAlpha ? new Blob([new Uint8Array(700)], { type: 'image/png' }) : null,
    );
    const out = await shrinkImage(file(4000, 'logo.png', 'image/png'), codec);
    expect(out).toMatchObject({ name: 'logo.png', type: 'image/png', size: 700 });
  });

  it('줄인 결과가 원본보다 크면 원본을 올린다', async () => {
    const original = file(100, 'tiny.png', 'image/png');
    const { codec } = fakeCodec(
      { width: 10, height: 10 },
      () => new Blob([new Uint8Array(400)], { type: 'image/jpeg' }),
    );
    expect(await shrinkImage(original, codec)).toBe(original);
  });

  it('브라우저가 읽은 HEIC(Safari)는 더 커져도 JPEG — 원본은 올릴 수 없다', async () => {
    const { codec } = fakeCodec(
      { width: 4032, height: 3024 },
      () => new Blob([new Uint8Array(900)], { type: 'image/jpeg' }),
    );
    const out = await shrinkImage(file(500, 'IMG_1.HEIC', 'image/heic'), codec);
    expect(out).toMatchObject({ name: 'IMG_1.jpg', type: 'image/jpeg' });
  });

  it('못 읽거나 그리기에 실패하면 원본 그대로 — 형식 · 크기 검사는 uploadImage가 한다', async () => {
    const original = file(100, 'broken.jpg', 'image/jpeg');
    expect(await shrinkImage(original, fakeCodec(null, () => null).codec)).toBe(original);
    const noBlob = fakeCodec({ width: 10, height: 10 }, () => null);
    expect(await shrinkImage(original, noBlob.codec)).toBe(original);
    expect(noBlob.close).toHaveBeenCalled();
    const throws = {
      decode: async (): Promise<DecodedImage> => {
        throw new Error('decode');
      },
    };
    expect(await shrinkImage(original, throws)).toBe(original);
  });

  it('jsdom처럼 createImageBitmap이 없으면 원본 그대로(기본 브라우저 구현)', async () => {
    const original = file(100, 'a.png', 'image/png');
    expect(await shrinkImage(original)).toBe(original);
  });
});
