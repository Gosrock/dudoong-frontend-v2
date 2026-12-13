/**
 * 업로드 전 브라우저에서 이미지 줄이기(백엔드 요청 #465, 2026-12-12 — api-contract §1 이미지 업로드).
 * 포스터 · 호스트 · 프로필 · 섹션 본문 업로드가 모두 이 함수를 지난다(`uploadShrunkImage`).
 *
 * - 긴 변이 `SHRINK_MAX_EDGE`(2000px)를 넘으면 2000으로(비율 유지 · 확대 없음)
 * - EXIF 회전을 반영해 그린다(`createImageBitmap(file, { imageOrientation: 'from-image' })`)
 * - 불투명 → JPEG 품질 0.8. **실제 투명 픽셀이 있는 PNG만** PNG로 둔다(크기만 줄임)
 * - 줄인 결과가 원본보다 크면 원본(원본이 JPEG·PNG가 아니면 — Safari가 읽는 HEIC 등 — 바꾼 결과)
 * - 브라우저가 못 읽거나 그리기에 실패하면 원본 그대로 — 형식 · 크기 검사는 `uploadImage`가 한다
 *
 * 줄인 파일의 `type`이 발급 `extension`과 PUT `Content-Type`을 정한다(`uploadImage` — PNG를 JPEG로 바꿨으면 `JPEG` 발급 + `image/jpeg` PUT).
 */

export const SHRINK_MAX_EDGE = 2000;
/** JPEG 품질 — 자르기 시트(`ImageCropSheet`)도 같은 값으로 저장한다(두 번 눌러 담지 않게) */
export const SHRINK_JPEG_QUALITY = 0.8;

export type ShrinkSize = { width: number; height: number };
export type ShrinkOutputType = 'image/jpeg' | 'image/png';

/** 줄일 크기 — 긴 변이 상한을 넘을 때만 줄인다(늘리지 않는다) */
export function shrinkSizeOf(size: ShrinkSize, maxEdge = SHRINK_MAX_EDGE): ShrinkSize {
  const ratio = Math.min(1, maxEdge / Math.max(size.width, size.height));
  return {
    width: Math.max(1, Math.round(size.width * ratio)),
    height: Math.max(1, Math.round(size.height * ratio)),
  };
}

const UPLOADABLE = new Set(['image/jpeg', 'image/png']);

/** 원본이 PNG인지(MIME이 비면 이름으로) — 투명을 볼지 정한다 */
export function isPngFile(file: Pick<File, 'type' | 'name'>): boolean {
  if (file.type) return file.type.toLowerCase() === 'image/png';
  return /\.png$/i.test(file.name);
}

/** 원본을 그대로 올릴 수 있는 형식인지(MIME이 비면 이름으로 — `imageExtensionOf`와 같은 기준) */
function isUploadableFile(file: Pick<File, 'type' | 'name'>): boolean {
  if (file.type) return UPLOADABLE.has(file.type.toLowerCase()) || file.type === 'image/jpg';
  return /\.(jpe?g|png)$/i.test(file.name);
}

/** 바꾼 파일 이름 — 확장자를 형식에 맞춘다(`a.png` → `a.jpg`) */
export function shrunkNameOf(name: string, type: ShrinkOutputType): string {
  const ext = type === 'image/png' ? 'png' : 'jpg';
  const base = name.replace(/\.[^./]+$/, '') || 'image';
  return `${base}.${ext}`;
}

/** 원본과 줄인 결과 중 올릴 것 — 결과가 크면 원본. 원본을 올릴 수 없는 형식이면 결과 */
export function pickSmaller(original: File, shrunk: File): File {
  if (!isUploadableFile(original)) return shrunk;
  return shrunk.size < original.size ? shrunk : original;
}

/** 브라우저 쪽 그리기 — 테스트는 가짜를 넣는다 */
export type ShrinkCodec = {
  /** EXIF 회전을 반영해 읽는다. 못 읽으면 `null` */
  decode: (file: File) => Promise<DecodedImage | null>;
};
export type DecodedImage = ShrinkSize & {
  /**
   * `size`로 그려 인코딩한다. `keepAlpha`면 투명 픽셀이 실제로 있을 때만 PNG, 아니면 흰 바탕 JPEG.
   * 실패하면 `null`
   */
  encode: (size: ShrinkSize, keepAlpha: boolean) => Promise<Blob | null>;
  close: () => void;
};

/** 고른 파일 → 올릴 파일. 실패하지 않는다(못 줄이면 원본) */
export async function shrinkImage(file: File, codec: ShrinkCodec = browserCodec): Promise<File> {
  let image: DecodedImage | null = null;
  try {
    image = await codec.decode(file);
    if (!image) return file;
    const blob = await image.encode(shrinkSizeOf(image), isPngFile(file));
    if (!blob) return file;
    const type: ShrinkOutputType = blob.type === 'image/png' ? 'image/png' : 'image/jpeg';
    const shrunk = new File([blob], shrunkNameOf(file.name, type), {
      type,
      lastModified: file.lastModified,
    });
    return pickSmaller(file, shrunk);
  } catch {
    return file;
  } finally {
    image?.close();
  }
}

// ─── 브라우저 구현(canvas) ───────────────────────────────────

/** 투명 픽셀이 하나라도 있는지 — 4바이트마다 알파 */
export function hasTransparentPixel(data: Uint8ClampedArray): boolean {
  for (let i = 3; i < data.length; i += 4) if (data[i]! < 255) return true;
  return false;
}

const toBlob = (canvas: HTMLCanvasElement, type: ShrinkOutputType, quality?: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

const browserCodec: ShrinkCodec = {
  decode: async (file) => {
    if (typeof createImageBitmap !== 'function' || typeof document === 'undefined') return null;
    let bitmap: ImageBitmap;
    try {
      bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    } catch {
      return null;
    }
    return {
      width: bitmap.width,
      height: bitmap.height,
      close: () => bitmap.close(),
      encode: async (size, keepAlpha) => {
        const canvas = document.createElement('canvas');
        canvas.width = size.width;
        canvas.height = size.height;
        const ctx = canvas.getContext('2d', { willReadFrequently: keepAlpha });
        if (!ctx) return null;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(bitmap, 0, 0, size.width, size.height);
        if (
          keepAlpha &&
          hasTransparentPixel(ctx.getImageData(0, 0, size.width, size.height).data)
        ) {
          return toBlob(canvas, 'image/png');
        }
        // JPEG은 투명이 없다 — 흰 바탕 위에 다시 그린다(투명 없는 PNG는 결과가 같다)
        ctx.globalCompositeOperation = 'destination-over';
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, size.width, size.height);
        return toBlob(canvas, 'image/jpeg', SHRINK_JPEG_QUALITY);
      },
    };
  },
};
