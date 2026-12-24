'use client';

import { useMutation, useQueryClient, useSuspenseQueries } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { type FieldPath, useFieldArray, useForm, useWatch } from 'react-hook-form';

import { handleError, handlersFrom } from '@/api/handle-error';
import { updateHostMutation } from '@/api/host/mutations';
import { hostMembersQuery, hostViewerQuery } from '@/api/host/queries';
import type { HostContactType } from '@/api/host/schema';
import { throwIfAccessLost } from '@/features/hosting/access/model/access-lost';
import { hostingAccessOfRole } from '@/features/hosting/access/model/hosting-access';
import { applyUpdatedHost } from '@/features/hosting/shared/model/host-cache';
import {
  canAddContact,
  canRemoveContact,
  emptyContact,
  HOST_CONTACT_OPTIONS,
} from '@/features/hosting/shared/model/host-fields';
import {
  dirtyKeysOf,
  EDIT_FORM_OPTIONS,
  resetToSaved,
  resolverFrom,
  serverErrorOf,
  useClearServerErrors,
  useFollowServer,
} from '@/features/hosting/shared/model/rhf-form';
import { uploadShrunkImage } from '@/features/shared/image-upload/upload';
import { can, superAdminOrRole } from '@/features/shared/permission/model/can';

import { HOST_IMAGE_SAVE_ERROR, HOST_IMAGE_UPLOAD_ERROR } from './host-image-rules';
import {
  hasHostSettingsErrors,
  HOST_IMAGE_SLOTS,
  HOST_SETTINGS_ERROR_MESSAGE,
  type HostImageSlot,
  type HostSettingsValues,
  hostSettingsValuesOf,
  isHostSettingsDirty,
  toUpdateHostBody,
  validateHostSettings,
} from './host-settings-form';

/** 서버 칸 → 그 칸을 이루는 값(고치면 서버 오류를 지운다) */
const SERVER_FIELDS = { contacts: ['contacts'] } as const;

/** PH-4가 받는 단위 — 저장 요청 중에 고친 칸은 남긴다(`resetToSaved`). 이미지는 칸마다(저장한 key를 다시 보내지 않게) */
const SAVED_FIELDS = [
  'name',
  'introduce',
  'contacts',
  'images.PROFILE',
  'images.COVER',
] as const satisfies readonly FieldPath<HostSettingsValues>[];

/** 칸 오류 — 같은 문구로 다시 실패한 것도 새 오류로 가려지게 객체로 둔다(저장 뒤 정리) */
type ImageError = { message: string };
const noImageErrors = (): Record<HostImageSlot, ImageError | null> => ({
  PROFILE: null,
  COVER: null,
});

/** 이미지 한 칸 올리기(PH-15 발급 → S3) */
function useSlotUpload(hostId: string, slot: HostImageSlot) {
  return useMutation({
    mutationKey: ['hosts', hostId, 'image-upload', slot],
    mutationFn: (file: File) =>
      uploadShrunkImage({ target: { kind: 'host', hostId: Number(hostId), purpose: slot }, file }),
  });
}

/**
 * 호스트 설정(`/hosting/hosts/[hostId]/settings`, PH-4 · PH-15, plan P10b). 값·칸 오류·이미지 업로드·저장만 돌려주고 UI 동작은 없다(plan §0).
 * `<AsyncBoundary rejected={HostingAccessRejected}>` 안에서 쓴다 — GH-3 viewer(쿠키, `myRole`·원문 연락처)와 GH-6(멤버 목록, G+)을
 * 함께 Suspense로 읽는다.
 *
 * - 접근: GH-3은 공개라 비멤버도 200 + `myRole: null`이다 — 그래서 G+ 조회 GH-6을 같이 읽는다. 비멤버는 GH-6이 403 → 경계가 공용 403.
 *   GH-6이 성공했는데 `myRole`이 null이면 멤버가 아닌 SUPER_ADMIN이라 매니저처럼 편집할 수 있다(`superAdminOrRole`, 사용자 결정
 *   2026-10-31). 모르는 역할은 `access: 'forbidden'`(P10a `hostingAccessOfRole`). 없는 호스트는 404 → 경계.
 *   일반 멤버는 읽기 전용(`canEdit: false` — patterns §22 "일반 멤버 = 읽기 전용", 저장하지 않는다)
 * - 폼: RHF(patterns §23 — 연락처 반복 · 이미지 2칸). 처음 받은 값을 `defaultValues`로 채우고, 손대지 않은 동안은 다시 온 값을 따라간다
 *   (`useFollowServer`, patterns §4-4 — 편집 중인 값은 덮지 않는다). 저장이 끝나면 응답이 새 기준이고, 요청 중에 고친 칸은 남는다(`resetToSaved`). 검증은 `validateHostSettings`를 resolver로(`rhf-form.ts`)
 * - 저장: 바뀐 필드만 PH-4(patterns §23 — `dirtyFields` → 공백 비교). 바뀐 것이 없거나 칸 오류가 있으면 요청하지 않는다. 성공하면 응답을 viewer 키에 넣고
 *   공개 GH-3·GH-1·GE-1·GM-1을 무효화한다(`applyUpdatedHost`)
 * - 이미지: `images.PROFILE|COVER.change(file)` = 브라우저에서 줄이기(#465) → PH-15 발급 → S3 PUT(`uploadShrunkImage`) → 폼 값에 `key`(저장 때 PH-4로).
 *   `reset()`은 기본 이미지(`''`), `retry()`는 마지막 파일로 발급부터 다시. 확장자·S3 실패는 그 자리 오류, 429 등은 공용 토스트(handleError)
 * - 에러(patterns §24 P10b): `HOST_400_16` → 연락처 영역 오류(`setError('root.contacts')` — 연락처를 고치면 지운다), `HOST_400_17` → 올린 이미지를 버리고
 *   그 자리 오류("다시 올려 주세요" — 업로드 처음부터). `FILE_400_2`·`3`·`4`(서버가 올린 파일을 확인하고 거절 — 백엔드 #1014)도 같은 처리에
 *   코드별 문구(`HOST_IMAGE_SAVE_ERROR`) — 지워진 key는 다시 보내지 않는다. 그 밖은 공용 토스트(handleError)
 */
export function useHostSettings(hostId: string) {
  const queryClient = useQueryClient();
  const [{ data: host }, { error: membersError }] = useSuspenseQueries({
    queries: [hostViewerQuery(hostId), hostMembersQuery(hostId)],
  });
  throwIfAccessLost(membersError);
  // GH-6(G+)이 함께 성공했다 — null이면 SUPER_ADMIN
  const role = superAdminOrRole(host.myRole);
  const access = hostingAccessOfRole(role);
  const canEdit = can(role, 'editHost');

  const form = useForm<HostSettingsValues>({
    ...EDIT_FORM_OPTIONS,
    defaultValues: hostSettingsValuesOf(host),
    resolver: resolverFrom((v) => validateHostSettings(base, v, dirtyKeys)),
  });
  const contactRows = useFieldArray({ control: form.control, name: 'contacts' });
  const values = useWatch({ control: form.control }) as HostSettingsValues;
  const { defaultValues, dirtyFields, isDirty, isSubmitted, errors: formErrors } = form.formState;
  const base = defaultValues as HostSettingsValues;
  const dirtyKeys = dirtyKeysOf(dirtyFields);
  useClearServerErrors(form, SERVER_FIELDS);

  const [imageErrors, setImageErrors] = useState(noImageErrors);
  const inflight = useRef(false);

  const errors = validateHostSettings(base, values, dirtyKeys);
  const dirty = isDirty && isHostSettingsDirty(base, values, dirtyKeys);

  // ─── 이미지(발급 → S3, 저장은 PH-4) ───
  // 칸마다 따로 올린다 — 하나로 묶으면 한 칸이 올리는 동안 고른 다른 칸의 이미지가 말없이 버려진다(전수 리뷰 7-2)
  const uploads: Record<HostImageSlot, ReturnType<typeof useSlotUpload>> = {
    PROFILE: useSlotUpload(hostId, 'PROFILE'),
    COVER: useSlotUpload(hostId, 'COVER'),
  };
  const uploading = HOST_IMAGE_SLOTS.some((slot) => uploads[slot].isPending);

  const changeImage = async (slot: HostImageSlot, file: File) => {
    if (!canEdit || uploads[slot].isPending) return;
    setImageErrors((prev) => ({ ...prev, [slot]: null }));
    try {
      const uploaded = await uploads[slot].mutateAsync(file);
      form.setValue(
        `images.${slot}`,
        { url: uploaded.url, key: uploaded.key },
        { shouldDirty: true },
      );
    } catch (e) {
      // 그 자리의 업로드 오류(GUI `1525:13546` — 형식 · S3 · 네트워크 · 시간 초과 · 429). 표에 없는 실패(403 등)는 공용 토스트
      handleError(
        e,
        handlersFrom(HOST_IMAGE_UPLOAD_ERROR, (message) =>
          setImageErrors((prev) => ({ ...prev, [slot]: { message } })),
        ),
      );
    }
  };
  const resetImage = (slot: HostImageSlot) => {
    if (!canEdit || uploads[slot].isPending) return;
    setImageErrors((prev) => ({ ...prev, [slot]: null }));
    form.setValue(`images.${slot}`, { url: null, key: '' }, { shouldDirty: true });
  };
  const retryImage = (slot: HostImageSlot) => {
    // 마지막으로 고른 파일 — 변경의 `variables`
    const file = uploads[slot].variables;
    return file ? changeImage(slot, file) : Promise.resolve();
  };

  // ─── 저장(PH-4) ───
  // 캐시 반영·무효화는 화면이 사라져도 해야 하므로 옵션의 onSuccess에 둔다
  const saveMutation = useMutation({
    ...updateHostMutation(hostId),
    onSuccess: (updated) => applyUpdatedHost(queryClient, hostId, updated),
  });

  // 손대지 않은 폼은 다시 온 서버 값을 따라간다(patterns §4-4)
  const { markSeen } = useFollowServer(hostSettingsValuesOf(host), {
    idle: !dirty && !uploading && !saveMutation.isPending,
    follow: (next) => form.reset(next),
  });

  /** 저장했으면 `true`. 읽기 전용·바뀐 것 없음·칸 오류·업로드 중·저장 중이면 요청하지 않고 `false` */
  const save = async () => {
    const done = await form.handleSubmit(async (valid) => {
      if (!canEdit || !dirty) return;
      if (uploading || inflight.current) return;
      inflight.current = true;
      const body = toUpdateHostBody(base, valid, dirtyKeys);
      try {
        const updated = await saveMutation.mutateAsync(body);
        inflight.current = false;
        return { saved: hostSettingsValuesOf(updated), sent: valid };
      } catch (e) {
        inflight.current = false;
        // 이번에 새로 올려 보낸 자리를 모두 버리고(지운 자리 `''`는 남긴다) 그 자리에 오류 — 어느 자리의 key인지 서버가 말하지 않는다.
        // 버린 자리는 저장 전 이미지로 돌아가 다시 고른다(서버가 지운 key는 다시 보내지 않는다 — #1014)
        const dropNewImages = (message: string) => {
          const failed = HOST_IMAGE_SLOTS.filter((slot) =>
            Boolean(slot === 'PROFILE' ? body.profileImageKey : body.coverImageKey),
          );
          for (const slot of failed) {
            form.setValue(`images.${slot}`, { url: base.images[slot].url }, { shouldDirty: true });
          }
          setImageErrors((prev) => {
            const next = { ...prev };
            for (const slot of failed) next[slot] = { message };
            return next;
          });
        };
        // 표에 없는 실패는 공용 토스트
        handleError(e, {
          HOST_400_16: () =>
            form.setError('root.contacts', { message: HOST_SETTINGS_ERROR_MESSAGE.HOST_400_16 }),
          HOST_400_17: () => dropNewImages(HOST_SETTINGS_ERROR_MESSAGE.HOST_400_17),
          ...handlersFrom(HOST_IMAGE_SAVE_ERROR, dropNewImages),
        });
      }
    })();
    if (!done) return false;
    // `handleSubmit`이 끝난 뒤에 새 기준으로 — 그래야 `isSubmitted`(칸 오류 표시)도 풀린다
    resetToSaved(form, { ...done, fields: SAVED_FIELDS });
    markSeen(done.saved);
    // 저장을 누를 때 있던 오류만 지운다 — 요청 중에 고른 이미지가 실패했으면 그 안내는 남긴다
    setImageErrors((now) => ({
      PROFILE: now.PROFILE === imageErrors.PROFILE ? null : now.PROFILE,
      COVER: now.COVER === imageErrors.COVER ? null : now.COVER,
    }));
    return true;
  };

  const image = (slot: HostImageSlot) => ({
    /** 미리보기 주소(저장 전에는 올린 이미지, 기본 이미지면 null) */
    url: values.images[slot].url,
    /** 저장하면 바뀌는지 */
    changed: values.images[slot].key !== undefined,
    uploading: uploads[slot].isPending,
    error: imageErrors[slot]?.message ?? null,
    change: (file: File) => changeImage(slot, file),
    reset: () => resetImage(slot),
    /** 마지막으로 고른 파일로 발급부터 다시(S3 실패·`HOST_400_17`·`FILE_400_2` 뒤) */
    retry: () => retryImage(slot),
    /** 올리기 전에 거절한 파일(형식 · HEIC — `hostImagePickOf`, 자르기 실패)의 칸 아래 오류. 올린 이미지는 그대로 둔다 */
    reject: (message: string) => setImageErrors((prev) => ({ ...prev, [slot]: { message } })),
  });

  return {
    /** 지금 저장된 호스트(GH-3 viewer) */
    host,
    /** 비멤버면 `forbidden` — 화면이 공용 403 안내를 그린다 */
    access,
    /** 매니저 이상만 저장한다. 일반 멤버는 읽기 전용 */
    canEdit,
    /** RHF 폼 — 이름·소개·연락처 값은 `register`(V) */
    form,
    /** 지금 값 */
    values,
    contacts: {
      /** 줄 키(`id`) — 값은 `values.contacts` */
      rows: contactRows.fields,
      /** 유형 고르기(드롭다운 — `register`가 닿지 않는 Radix 칸) */
      setType: (index: number, type: HostContactType) =>
        form.setValue(`contacts.${index}.type`, type, { shouldDirty: true }),
      add: () => {
        if (canAddContact(form.getValues('contacts'))) contactRows.append(emptyContact());
      },
      remove: (index: number) => {
        if (canRemoveContact(form.getValues('contacts'))) contactRows.remove(index);
      },
      canAdd: canEdit && canAddContact(values.contacts),
      canRemove: canEdit && canRemoveContact(values.contacts),
      /** 연락처 유형 6종(라벨·placeholder) — 호스트 만들기와 같다 */
      options: HOST_CONTACT_OPTIONS,
      /** 서버 `HOST_400_16`(어느 줄인지 모른다). 연락처를 고치면 지운다 */
      serverError: serverErrorOf(formErrors, 'contacts'),
    },
    images: { PROFILE: image('PROFILE'), COVER: image('COVER') },
    /** 바뀐 칸의 오류 */
    errors,
    /** [저장]을 한 번이라도 눌렀는지(`formState.isSubmitted`) — 칸 오류를 보일 시점의 기준 */
    attempted: isSubmitted,
    /** 저장하지 않은 변경이 있는지(`formState.isDirty` + 공백만 바꾼 칸 거름 — 이탈 확인은 V) */
    dirty,
    saving: saveMutation.isPending,
    /** 저장할 수 있는 상태(버튼 활성 기준) */
    canSave:
      canEdit && dirty && !hasHostSettingsErrors(errors) && !uploading && !saveMutation.isPending,
    save,
  };
}
