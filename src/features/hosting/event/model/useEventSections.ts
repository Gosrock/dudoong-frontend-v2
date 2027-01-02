'use client';

import {
  useIsMutating,
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from '@tanstack/react-query';
import { useCallback, useRef, useState } from 'react';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';

import { toastError } from '@/api/error-toast';
import { updateEventSectionsMutation } from '@/api/event/mutations';
import { eventSectionsManageQuery } from '@/api/event/queries';
import { handleError, handlersFrom } from '@/api/handle-error';
import {
  applySavedSections,
  invalidateEventStatus,
} from '@/features/hosting/shared/model/event-cache';
import {
  EDIT_FORM_OPTIONS,
  resetToSaved,
  resolverFrom,
  useFieldChange,
  useFollowServer,
} from '@/features/hosting/shared/model/rhf-form';
import { useEventScope } from '@/features/hosting/shared/model/useEventScope';
import { uploadShrunkImage } from '@/features/shared/image-upload/upload';
import { UPLOAD_ERROR_MESSAGE } from '@/features/shared/image-upload/upload-errors';
import { trackEvent } from '@/utils/analytics/gtag';

import {
  canAddSection,
  canRemoveSection,
  emptySection,
  hasSectionErrors,
  isSectionsDirty,
  type SectionInput,
  sectionInputsOf,
  toUpdateSectionsBody,
  validateSections,
  withEditedContent,
  withKeysKept,
  withLatestSources,
  withSavedSources,
} from './sections-form';
import type { SavedNotice } from './useEventBasicInfo';

type SectionsValues = { sections: SectionInput[] };

/** 칸 오류를 RHF 경로(`sections.<i>.title`)로 — resolver용 */
const sectionFieldErrors = ({ sections }: SectionsValues) => {
  const errors = validateSections(sections);
  return { sections: sections.map((s) => errors[s.key]!) };
};

/**
 * 공연 상세 정보(`/hosting/events/[eventId]/detail`, GE-5 · PE-6 · PE-10 `SECTION`, plan P11). 값·칸 오류·동작만 — 탭·에디터(Tiptap)는 V.
 * 공연 스코프 레이아웃 안에서 쓴다. 섹션은 쿠키를 싣는 GE-5(`eventSectionsManageQuery` — 준비중 공연은 멤버만 보인다)를 RHF
 * `defaultValues`로 한 번만 채운다(patterns §4-4 — 손대지 않은 동안은 다시 온 값을 따라간다, `useFollowServer`). 폼은 RHF(patterns §23 — 섹션 탭 반복, `useFieldArray`), 검증은 `validateSections`를 resolver로.
 *
 * - 저장(PE-6)은 **전체 교체**: 지금 목록 전부를 순서대로 보내고, 뺀 섹션은 서버에서 지워진다. 성공하면 응답을 편집용 키에 넣고
 *   GE-7·GE-3(체크리스트 ②)·관객 공연 상세 공개 키를 무효화. 등록된 공연이면 `savedNotice: 'registeredChanged'`
 * - 본문 이미지: `uploadImage(file)` = 브라우저에서 줄이기(#465) → PE-10 발급(SECTION) → S3 PUT(`uploadShrunkImage`) → 받은 `url`(에디터가 HTML에 넣는다). 실패하면 `null` + `imageError`
 * - 읽기 전용(일반 멤버·정산중·지난 공연)은 저장·업로드하지 않는다
 * - v1(MARKDOWN) 본문은 고치기 전까지 원문 그대로 돌려보낸다(`SectionInput.source`). `setContent`는 **사용자가 고쳤을 때만** 부른다
 * - 에러: 서버 문구 토스트. `Event_400_17`은 GE-3을 다시 읽어 읽기 전용으로, `Event_400_32`(그새 다른 사람이 v1 본문을 바꿈)는 섹션을
 *   다시 읽어 그 본문만 최신으로 — 쓰던 내용은 남는다(`withLatestSources`)
 */
export function useEventSections(eventId: string) {
  const queryClient = useQueryClient();
  const scope = useEventScope(eventId);
  const canEdit = scope.canEdit;
  const { data: saved } = useSuspenseQuery(eventSectionsManageQuery(eventId));

  const form = useForm<SectionsValues>({
    ...EDIT_FORM_OPTIONS,
    defaultValues: { sections: sectionInputsOf(saved) },
    resolver: resolverFrom(sectionFieldErrors),
  });
  const rows = useFieldArray({ control: form.control, name: 'sections' });
  const { sections } = useWatch({ control: form.control }) as SectionsValues;
  const { defaultValues, isDirty, isSubmitted } = form.formState;
  const base = (defaultValues as SectionsValues).sections;

  const [imageError, setImageError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<SavedNotice | null>(null);
  const inflight = useRef(false);

  // 칸을 고치면 지난 저장 안내를 내린다(`reset`은 이름이 없어 걸리지 않는다)
  useFieldChange(form, () => setSavedNotice(null));

  const errors = validateSections(sections);
  const dirty = isDirty && isSectionsDirty(base, sections);

  const indexOf = (key: string) => form.getValues('sections').findIndex((s) => s.key === key);
  const edit = (key: string, change: (section: SectionInput) => SectionInput) => {
    const i = indexOf(key);
    if (!canEdit || i < 0) return;
    form.setValue(`sections.${i}`, change(form.getValues(`sections.${i}`)), { shouldDirty: true });
  };

  // ─── 본문 이미지 ───
  const imageKey = ['events', eventId, 'section-image-upload'];
  const imageMutation = useMutation({
    mutationKey: imageKey,
    mutationFn: (file: File) =>
      uploadShrunkImage({
        target: { kind: 'event', eventId: Number(eventId), purpose: 'SECTION' },
        file,
      }),
  });
  // `isPending`은 마지막에 고른 것만 본다 — 끌어 놓기 · 탭 바꾸기로 여럿이 돌 수 있어 센다(먼저 고른 것이 도는 중에 저장하지 않게)
  const uploading = useIsMutating({ mutationKey: imageKey }) > 0;
  /** 올린 이미지 주소(에디터가 `<img src>`로 넣는다). 실패·읽기 전용이면 `null` */
  const uploadSectionImage = useCallback(
    async (file: File): Promise<string | null> => {
      if (!canEdit) return null;
      setImageError(null);
      try {
        const uploaded = await imageMutation.mutateAsync(file);
        return uploaded.url;
      } catch (e) {
        // 공용 업로드 문구(A10). 표에 없는 실패는 공용 토스트
        handleError(e, handlersFrom(UPLOAD_ERROR_MESSAGE, setImageError));
        return null;
      }
    },
    [canEdit, imageMutation],
  );

  // ─── 저장(PE-6) ───
  const saveMutation = useMutation({
    ...updateEventSectionsMutation(eventId),
    onSuccess: (next) => {
      trackEvent('save_event_info', { event_id: eventId, section: 'detail' });
      applySavedSections(queryClient, eventId, next);
    },
  });

  // 저장은 전체 교체라, 손대지 않은 폼은 다시 온 서버 값을 따라간다. 에디터는 `content` 변경을 받지 않아 새로 만든다(`revision`)
  const [revision, setRevision] = useState(0);
  const { markSeen } = useFollowServer(sectionInputsOf(saved), {
    idle: !dirty && !saveMutation.isPending && !uploading,
    same: (a, b) => !isSectionsDirty(a, b),
    follow: (next) => {
      form.reset({ sections: withKeysKept(form.getValues('sections'), next) });
      setRevision((n) => n + 1);
    },
  });

  /**
   * `Event_400_32` — 최신 섹션을 읽어, 서버에 더는 없는 v1 원문만 바꾼다. 읽지 못했거나 그사이 이미지를 올리기 시작했으면 폼은 그대로
   * (다시 저장하면 다시 온다). 에디터는 본문이 바뀐 섹션만 새로 만든다 — 쓰던 탭의 커서 · 올리는 이미지를 잃지 않게
   */
  const [replaced, setReplaced] = useState<Readonly<Record<string, number>>>({});
  const adoptLatestSources = async () => {
    const latest = await queryClient
      .fetchQuery({ ...eventSectionsManageQuery(eventId), staleTime: 0 })
      .catch(() => null);
    if (!latest || queryClient.isMutating({ mutationKey: imageKey }) > 0) return;
    const current = form.getValues('sections');
    const next = withLatestSources(current, base, sectionInputsOf(latest));
    form.setValue('sections', next, { shouldDirty: true });
    const changed = next.filter((s, i) => s.content !== current[i]!.content);
    setReplaced((prev) => ({
      ...prev,
      ...Object.fromEntries(changed.map((s) => [s.key, (prev[s.key] ?? 0) + 1])),
    }));
  };

  const blocked = !canEdit || uploading || saveMutation.isPending;

  /** 저장했으면 `true`. 읽기 전용·바뀐 것 없음·칸 오류·업로드·저장 중이면 요청하지 않고 `false` */
  const save = async () => {
    const wasRegistered = scope.registered;
    const result = await form.handleSubmit(async (valid) => {
      if (blocked || !dirty || inflight.current) return;
      inflight.current = true;
      try {
        const next = await saveMutation.mutateAsync(toUpdateSectionsBody(valid.sections));
        inflight.current = false;
        return { next: sectionInputsOf(next), sent: valid };
      } catch (e) {
        inflight.current = false;
        handleError(e, {
          Event_400_17: (error) => {
            toastError(error);
            void invalidateEventStatus(queryClient, eventId);
          },
          Event_400_32: (error) => {
            toastError(error);
            void adoptLatestSources();
          },
        });
      }
    })();
    if (!result) return false;
    // `handleSubmit`이 끝난 뒤에 새 기준으로 — 그래야 `isSubmitted`(칸 오류 표시)도 풀린다
    // 고른 탭·에디터가 그대로 남게 지금 키를 잇는다(`withKeysKept`)
    // 요청 중에 이어 쓴 본문 · 더하거나 뺀 탭은 남는다(전수 리뷰 5-5)
    const next = withKeysKept(result.sent.sections, result.next);
    resetToSaved(form, { saved: { sections: next }, sent: result.sent, fields: ['sections'] });
    const current = form.getValues('sections');
    const synced = withSavedSources(current, next);
    if (synced.some((s, i) => s !== current[i])) {
      form.setValue('sections', synced, { shouldDirty: true });
    }
    markSeen(result.next);
    setSavedNotice(wasRegistered ? 'registeredChanged' : 'saved');
    return true;
  };

  const dismissSavedNotice = useCallback(() => setSavedNotice(null), []);
  const canSave = !blocked && dirty;

  return {
    /** RHF 폼 — 탭 이름은 `register('sections.<i>.title')`(V) */
    form,
    canEdit,
    /** 지금 섹션(순서대로) */
    sections,
    /** 서버 값을 따라가 본문이 바뀔 때마다 는다 */
    revision,
    /** 에디터 `key` — 서버 본문으로 바뀐 섹션의 에디터만 새로 만든다 */
    editorKeyOf: (key: string) => `${key}:${revision}:${replaced[key] ?? 0}`,
    /** 탭 고치기 — 섹션 키로. 읽기 전용이면 무시 */
    tabs: {
      setTitle: (key: string, title: string) => edit(key, (s) => ({ ...s, title })),
      setContent: (key: string, content: string) => edit(key, (s) => withEditedContent(s, content)),
      add: () => {
        if (canEdit && canAddSection(form.getValues('sections'))) rows.append(emptySection());
      },
      remove: (key: string) => {
        const i = indexOf(key);
        if (canEdit && i >= 0 && canRemoveSection(form.getValues('sections'))) rows.remove(i);
      },
      move: (key: string, to: number) => {
        const from = indexOf(key);
        const length = form.getValues('sections').length;
        if (canEdit && from >= 0 && to >= 0 && to < length && from !== to) rows.move(from, to);
      },
      canAdd: canEdit && canAddSection(sections),
      canRemove: canEdit && canRemoveSection(sections),
    },
    image: {
      upload: uploadSectionImage,
      uploading,
      error: imageError,
    },
    /** 섹션 키 → 칸 오류 */
    errors,
    status: {
      /** [저장]을 한 번이라도 눌렀는지(`formState.isSubmitted`) */
      attempted: isSubmitted,
      dirty,
      saving: saveMutation.isPending,
      /** 버튼을 누를 수 있는지 — 칸 오류는 누른 뒤 보이므로(`attempted`) 막지 않는다(전수 리뷰 5-3) */
      canSave,
      /** [미리보기]는 저장할 수 있을 때만(plan P11 V) */
      canPreview: canSave && !hasSectionErrors(errors),
    },
    save,
    savedNotice: { kind: savedNotice, dismiss: dismissSavedNotice },
  };
}
