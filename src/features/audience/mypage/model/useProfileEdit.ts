'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef, useState } from 'react';

import { handleError, handlersFrom } from '@/api/handle-error';
import { updateMeMutation } from '@/api/me/mutations';
import { meQuery } from '@/api/me/queries';
import type { Me } from '@/api/me/schema';
import { UPLOAD_PUT_FAILED } from '@/api/upload';
import { useSession } from '@/features/shared/auth/model/useSession';
import { uploadShrunkImage } from '@/features/shared/image-upload/upload';
import {
  canRetrySameFile,
  SAVED_IMAGE_ERROR_MESSAGE,
  type SavedImageErrorCode,
  UPLOAD_ERROR_MESSAGE,
} from '@/features/shared/image-upload/upload-errors';

import { nicknameError, PROFILE_ERROR_MESSAGE } from './profile';

/**
 * 프로필 편집(`/mypage` 안, GM-1 · PM-2 · PM-3). 보호 화면이라 세션(`Me`)은 이미 있다.
 * 성공 응답(`Me`, GM-1과 같은 모양)을 세션 키(`['me']`)에 바로 넣는다 — 헤더·햄버거가 같은 키를 읽는다(tech-decisions §4).
 *
 * - `name.save(값)` — 2~7자(앞뒤 공백 제거) 검증 뒤 PM-2 `{name}`. `USER_400_4`·400 `BAD_REQUEST` → 칸 오류. 저장했으면 `true`
 * - `image.change(file)` — 브라우저에서 줄이기(#465) → PM-3 발급 → S3 PUT → PM-2 `{profileImageKey}` 한 흐름(`uploadShrunkImage`). `USER_400_5`(본인 이미지가
 *   아님)·업로드 실패는 `image.error`, `image.retry()`가 같은 파일로 **발급부터 다시** 한다. 확장자가 틀리거나 줄인 뒤 10MB를 넘으면 요청 없이 오류.
 *   PM-2가 올린 파일을 S3에서 확인하고 거절하면(`FILE_400_2`·`3`·`4` — 백엔드 #1014) 코드별 오류. `3`·`4`는 파일 탓이라 `canRetry: false`(다시 고르게)
 * - `image.reset()` — PM-2 `{profileImageKey: ''}`(기본 이미지)
 *   셋 다 바꿨으면 `true`
 */
export function useProfileEdit() {
  const queryClient = useQueryClient();
  const session = useSession();
  const profile: Me | undefined = session.status === 'session' ? session.me : undefined;
  const applyProfile = useCallback(
    (me: Me) => queryClient.setQueryData(meQuery().queryKey, me),
    [queryClient],
  );

  // ─── 닉네임 ───
  const [nameError, setNameError] = useState<string | null>(null);
  // 세션 키 반영은 화면이 사라져도 해야 하므로 옵션의 onSuccess에 둔다
  const nameMutation = useMutation({ ...updateMeMutation(), onSuccess: applyProfile });
  // `isPending`은 다시 그린 뒤에야 바뀌어 같은 틱의 둘째 호출이 요청을 또 보냈다 — ref로 막는다(직접 써 보기 2026-12-19)
  const nameBusy = useRef(false);
  const saveName = useCallback(
    async (raw: string): Promise<boolean> => {
      const local = nicknameError(raw);
      setNameError(local);
      if (local || nameBusy.current) return false;
      nameBusy.current = true;
      try {
        await nameMutation.mutateAsync({ name: raw.trim() });
        return true;
      } catch (e) {
        handleError(e, {
          USER_400_4: () => setNameError(PROFILE_ERROR_MESSAGE.USER_400_4),
          // 닉네임만 보내므로 본문 검증 실패(공백만·길이 — #884 이후 공백만은 이 코드)는 닉네임 칸 오류다
          BAD_REQUEST: () => setNameError(PROFILE_ERROR_MESSAGE.USER_400_4),
        });
        return false;
      } finally {
        nameBusy.current = false;
      }
    },
    [nameMutation],
  );

  // ─── 이미지 ───
  const [imageError, setImageError] = useState<string | null>(null);
  const lastFile = useRef<File | null>(null);
  // [다시 올리기]로 같은 파일을 다시 올려도 되는지 — 서버가 파일 탓으로 거절했으면(`FILE_400_3`·`4`) 다시 고르게 한다
  const [retryable, setRetryable] = useState(true);
  const imageMutation = useMutation({
    mutationKey: ['me', 'profile-image'],
    mutationFn: async (file: File | null, context) => {
      const profileImageKey =
        file === null ? '' : (await uploadShrunkImage({ target: { kind: 'profile' }, file })).key;
      return updateMeMutation().mutationFn!({ profileImageKey }, context);
    },
    onSuccess: applyProfile,
  });
  const imageBusy = useRef(false);
  const runImage = useCallback(
    async (file: File | null): Promise<boolean> => {
      if (imageBusy.current) return false;
      imageBusy.current = true;
      setImageError(null);
      setRetryable(true);
      lastFile.current = file;
      try {
        await imageMutation.mutateAsync(file);
        return true;
      } catch (e) {
        const show = (code: keyof typeof PROFILE_ERROR_MESSAGE) => () =>
          setImageError(PROFILE_ERROR_MESSAGE[code]);
        // 표에 없는 실패(429·네트워크 등)는 공용 토스트
        handleError(e, {
          USER_400_5: show('USER_400_5'),
          // 업로드 전 검사(형식 · 10MB)는 파일 탓이라 같은 파일로 다시 올려도 또 막힌다 — 서버 `FILE_400_3`·`4`처럼 다시 고르게
          ...handlersFrom(UPLOAD_ERROR_MESSAGE, (message, code) => {
            setImageError(message);
            setRetryable(code === UPLOAD_PUT_FAILED);
          }),
          ...handlersFrom(SAVED_IMAGE_ERROR_MESSAGE, (message, code) => {
            setImageError(message);
            setRetryable(canRetrySameFile(code as SavedImageErrorCode));
          }),
        });
        return false;
      } finally {
        imageBusy.current = false;
      }
    },
    [imageMutation],
  );

  return {
    profile,
    name: { save: saveName, pending: nameMutation.isPending, error: nameError },
    image: {
      change: (file: File) => runImage(file),
      reset: () => runImage(null),
      /** 마지막으로 고른 파일로 발급부터 다시(`USER_400_5`·S3 실패·`FILE_400_2` 뒤) */
      retry: () => (lastFile.current ? runImage(lastFile.current) : Promise.resolve(false)),
      pending: imageMutation.isPending,
      error: imageError,
      /** 같은 파일로 [다시 올리기]해도 되는지 — 서버가 10MB 초과 · 형식으로 거절했으면(`FILE_400_3`·`4`) 다시 고르게 한다 */
      canRetry: retryable,
    },
  };
}
