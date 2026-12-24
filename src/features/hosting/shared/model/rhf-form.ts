'use client';

import { useEffect, useEffectEvent, useRef } from 'react';
import type { FieldErrors, FieldPath, FieldValues, Resolver, UseFormReturn } from 'react-hook-form';

/**
 * 호스팅 복잡한 폼(patterns §23 "⑥" 7개)의 RHF 공용 부품. 원칙(patterns §4-4 · §23):
 *
 * - 처음 값은 `defaultValues`로 한 번만. 다시 온 쿼리가 편집 중인 값을 덮지 않는다(`values`·`resetOptions`를 쓰지 않는다).
 *   저장이 성공하면 `resetToSaved` — 그때 `defaultValues`가 새 기준이 되고, 요청 중에 고친 칸은 남는다. **손대지 않은** 폼은 다시 온 서버 값을 따라간다
 *   (`useFollowServer` — 다른 매니저가 저장한 값을 옛 값으로 덮어쓰지 않게)
 * - 검증은 기존 순수 함수(`validateX`)를 `resolverFrom`으로 감싼다 — 오류가 있으면 `handleSubmit`이 저장 함수를 부르지 않는다.
 *   화면에 보이는 칸 오류는 같은 순수 함수를 **지금 값**으로 다시 계산해 `formState.isSubmitted`(= 한 번 눌렀다) 뒤에 보인다.
 *   규칙이 칸끼리 얽혀 있어(바뀐 칸만 검사 · 무제한 ↔ 재고 등) RHF의 칸 단위 재검증으로는 옆 칸 오류가 남는다 — 그래서
 *   `reValidateMode: 'onSubmit'`으로 두고 표시만 순수 함수로 한다(`EDIT_FORM_OPTIONS`)
 * - 칸별 서버 에러는 `setError('root.<칸>')`. `handleSubmit`이 다음 제출 때 비우고, 그 칸을 고치면 `useClearServerErrors`가 지운다
 * - PATCH 본문은 `dirtyFields`(어느 칸을 건드렸나) → 순수 함수(공백 · 순서만 다른 "같은 값" 거르기) 두 단계(`dirtyKeysOf`)
 */

/** 순수 검증 결과 — 문구 · `null`(오류 없음) · 그 배열/객체 */
export type ErrorTree =
  string | null | undefined | readonly ErrorTree[] | { readonly [key: string]: ErrorTree };

function toFieldErrors(tree: ErrorTree): unknown {
  if (tree === null || tree === undefined) return undefined;
  if (typeof tree === 'string') return { type: 'validate', message: tree };
  if (Array.isArray(tree)) {
    const items = tree.map(toFieldErrors);
    return items.some((e) => e !== undefined) ? items : undefined;
  }
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(tree)) {
    const e = toFieldErrors(value);
    if (e !== undefined) out[key] = e;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

/**
 * 순수 검증 → resolver. 결과 트리의 문구를 RHF 오류로 옮긴다(경로는 값과 같은 모양 — `contacts.0`).
 * 하나라도 있으면 `handleSubmit`이 저장 함수를 부르지 않는다. `useForm`은 렌더마다 옵션을 새로 받으므로 지금 기준값을 그대로 닫아 둔다
 */
export function resolverFrom<V extends FieldValues>(
  validate: (values: V) => ErrorTree,
): Resolver<V> {
  return (values) => {
    const errors = toFieldErrors(validate(values)) as FieldErrors<V> | undefined;
    return errors ? { values: {}, errors } : { values, errors: {} };
  };
}

/**
 * 편집 폼 공통 옵션. 칸 오류 표시는 순수 함수가 맡아(위) RHF 재검증을 끄고, 오류 칸으로 초점을 옮기지 않는다
 * (전환 전 화면은 [저장]을 눌러도 초점이 버튼에 남았다 — 동작을 바꾸지 않는다)
 */
export const EDIT_FORM_OPTIONS = {
  mode: 'onSubmit',
  reValidateMode: 'onSubmit',
  shouldFocusError: false,
} as const;

/** `dirtyFields`(true/배열/객체 트리)에서 하나라도 건드린 맨 위 칸 이름 */
export function dirtyKeysOf(dirtyFields: object): ReadonlySet<string> {
  const touched = (node: unknown): boolean =>
    node === true ||
    (Array.isArray(node) && node.some(touched)) ||
    (typeof node === 'object' && node !== null && Object.values(node).some(touched));
  return new Set(Object.keys(dirtyFields).filter((key) => touched((dirtyFields as never)[key])));
}

/** 모든 칸을 건드린 것으로 본다 — 순수 함수를 RHF 없이 부를 때(테스트 · 만들기 폼)의 기본값 */
export const ALL_DIRTY: ReadonlySet<string> = {
  has: () => true,
} as unknown as ReadonlySet<string>;

/**
 * 칸 값이 바뀔 때마다 그 이름(`contacts.0.value` · 줄 추가/삭제는 `contacts`)으로 부른다 — 사용자 입력 · `setValue` · `useFieldArray`
 * 모두 같은 길. `reset`(이름 없음)은 부르지 않는다 — reset이 오류를 함께 비운다
 */
export function useFieldChange<V extends FieldValues>(
  form: Pick<UseFormReturn<V>, 'subscribe'>,
  onChange: (name: string) => void,
) {
  const { subscribe } = form;
  const changed = useEffectEvent(onChange);
  useEffect(
    () =>
      subscribe({
        formState: { values: true },
        callback: ({ name }) => {
          if (name) changed(name);
        },
      }),
    [subscribe],
  );
}

/**
 * 값이 바뀌면 그 칸에 붙은 서버 오류(`root.<서버 칸>`)를 지운다. `fields`는 서버 칸 → 그 칸을 이루는 값 이름(맨 위 이름)
 */
export function useClearServerErrors<V extends FieldValues>(
  form: Pick<UseFormReturn<V>, 'subscribe' | 'clearErrors'>,
  fields: Readonly<Record<string, readonly string[]>>,
) {
  useFieldChange(form, (name) => {
    const top = name.split('.')[0]!;
    for (const [serverField, names] of Object.entries(fields)) {
      if (names.includes(top)) form.clearErrors(`root.${serverField}`);
    }
  });
}

/** `root.<칸>` 서버 오류 문구(없으면 null) */
export const serverErrorOf = (errors: FieldErrors, field: string): string | null => {
  const root = errors.root as Record<string, { message?: string } | undefined> | undefined;
  return root?.[field]?.message ?? null;
};

const sameJson = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/**
 * 저장에 성공한 뒤 응답(`saved`)을 새 기준으로 — 요청 중에 고친 칸(`sent` = 보낸 값과 지금 값이 다른 `fields`)은 지금 값을 남기고
 * 바뀐 칸으로 둔다. 통째로 `reset(saved)`하면 이어서 쓴 내용이 "저장했어요"와 함께 사라진다(전수 리뷰 5-5). `fields`는 함께 저장되는
 * 단위로 준다 — 이미지처럼 칸마다 따로 보내는 것은 칸마다(저장한 업로드 key를 다시 보내지 않게)
 */
export function resetToSaved<V extends FieldValues>(
  form: Pick<UseFormReturn<V>, 'getValues' | 'setValue' | 'reset'>,
  { saved, sent, fields }: { saved: V; sent: V; fields: readonly FieldPath<V>[] },
) {
  const now = structuredClone(form.getValues());
  const at = (values: V, path: string) =>
    path
      .split('.')
      .filter(Boolean)
      .reduce<unknown>((v, key) => (v as Record<string, unknown>)[key], values);
  const kept = fields.filter((path) => !sameJson(at(now, path), at(sent, path)));
  if (kept.length === 0) {
    form.reset(saved);
    return;
  }
  // 반복 줄(`useFieldArray`)은 `reset`의 값으로 줄을 만든다 — 남길 값으로 한 번 더 맞춘 뒤 기준만 응답으로 되돌린다
  const merged = structuredClone(saved);
  for (const path of kept) {
    const keys = path.split('.');
    const last = keys.pop()!;
    (at(merged, keys.join('.')) as Record<string, unknown>)[last] = at(now, path);
  }
  form.reset(merged);
  form.reset(saved, { keepValues: true });
  for (const path of kept) form.setValue(path, at(now, path) as never, { shouldDirty: true });
}

/**
 * 손대지 않은 폼은 최신 서버 값을 따라간다 — 다시 들어온 화면은 캐시의 옛 값으로 먼저 그려지고 배경 재조회가 뒤따른다. 옛 값으로 남으면
 * 전체 교체 저장(상세 정보)이 그사이 다른 매니저가 저장한 내용을 지운다. 서버 값이 **바뀌었을 때만** `follow(새 값)`를 부르고,
 * `idle`이 아니면(편집 중 · 저장 중 · 업로드 중) 부르지 않는다 — 고친 값을 되돌려 다시 `idle`이 되면 그때 따라간다.
 *
 * 저장에 성공해 `resetToSaved`하는 곳에서 `markSeen(saved)`도 부른다 — 저장 응답을 바깥에서 온 변경으로 보지 않게
 */
export function useFollowServer<T>(
  server: T,
  {
    idle,
    follow,
    same = sameJson,
  }: { idle: boolean; follow: (server: T) => void; same?: (a: T, b: T) => boolean },
): { markSeen: (value: T) => void } {
  const seen = useRef(server);
  const sync = useEffectEvent(() => {
    if (!idle || same(seen.current, server)) return;
    seen.current = server;
    follow(server);
  });
  useEffect(() => sync(), [server, idle]);
  return {
    markSeen: (value) => {
      seen.current = value;
    },
  };
}
