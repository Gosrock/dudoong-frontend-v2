import { UPLOAD_INVALID_EXTENSION, UPLOAD_PUT_FAILED, UPLOAD_TOO_LARGE } from '@/api/upload';

/**
 * 이미지 업로드 실패 문구(코드 패턴 점검 A10, 2026-11-02 — directory-structure `features/shared/image-upload/`).
 * 코드는 `src/api/upload.ts`가 만든다. 발급의 429·네트워크 등 표에 없는 실패는 공용 토스트(handleError).
 * 공연 포스터 · 섹션 이미지 · 관객 프로필이 쓴다. 호스트 설정은 GUI 문구(`host-image-rules.ts`)를 쓴다.
 */
export const UPLOAD_ERROR_MESSAGE = {
  [UPLOAD_INVALID_EXTENSION]: 'JPG·PNG 이미지만 올릴 수 있어요',
  // 🤖 문구 — 호스트 설정 GUI(`1525:13546`) "10MB 이하의 사진만 올릴 수 있어요."와 같은 말(#465 — 줄인 뒤 크기로 검사)
  [UPLOAD_TOO_LARGE]: '10MB 이하의 사진만 올릴 수 있어요',
  [UPLOAD_PUT_FAILED]: '이미지를 올리지 못했어요. 다시 시도해 주세요',
} as const;

/**
 * 이미지 저장(PM-2 · PH-4 · PE-4)이 올린 파일을 S3에서 확인하고 거절한 코드(백엔드 #1014 — api-contract §1 "저장 때 서버 확인").
 * 받으면 올린 key를 버리고(서버가 지웠거나 없다) 그 자리 오류. 🤖 문구 — `FILE_400_2`는 서버 `reason`과 같은 말,
 * `3`·`4`는 업로드 전 검사와 같은 말(같은 일이라 같은 문구)
 */
export const SAVED_IMAGE_ERROR_MESSAGE = {
  FILE_400_2: '업로드한 이미지를 찾을 수 없어요. 다시 올려 주세요',
  FILE_400_3: UPLOAD_ERROR_MESSAGE[UPLOAD_TOO_LARGE],
  FILE_400_4: UPLOAD_ERROR_MESSAGE[UPLOAD_INVALID_EXTENSION],
} as const;
export type SavedImageErrorCode = keyof typeof SAVED_IMAGE_ERROR_MESSAGE;

/**
 * 같은 파일로 다시 올려도 되는지 — `FILE_400_2`(없음: S3 PUT 전에 저장 · 업로드 실패)는 같은 파일로 다시 올리면 된다.
 * `3`(10MB 초과)·`4`(JPG·PNG 아님)는 파일 탓이라 다시 고르게 한다([다시 시도]를 감춘다)
 */
export const canRetrySameFile = (code: SavedImageErrorCode) => code === 'FILE_400_2';
