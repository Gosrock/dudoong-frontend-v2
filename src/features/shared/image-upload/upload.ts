import { type UploadedImage, uploadImage } from '@/api/upload';

import { shrinkImage } from './shrink-image';

/**
 * 고른 파일을 브라우저에서 줄인 뒤(`shrinkImage` — #465) 올린다(`uploadImage` — 발급 → S3 PUT).
 * 포스터 · 호스트 · 프로필 · 섹션 본문 업로드가 모두 이 함수를 쓴다 — 10MB 검사도 줄인 뒤 크기로 한다.
 */
export async function uploadShrunkImage(
  args: Parameters<typeof uploadImage>[0],
): Promise<UploadedImage> {
  const file = await shrinkImage(args.file);
  return uploadImage({ ...args, file });
}
