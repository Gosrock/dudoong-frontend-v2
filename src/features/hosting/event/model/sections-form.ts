import {
  EVENT_SECTION_CONTENT_MAX,
  EVENT_SECTION_TITLE_MAX,
  EVENT_SECTIONS_MAX,
  EVENT_SECTIONS_MIN,
  type EventSection,
  type UpdateEventSectionsRequest,
} from '@/api/event/schema';
import { renderSectionHtml } from '@/features/shared/section-viewer/model/render-section';
import { DEFAULT_SECTION_TITLES } from '@/features/shared/section-viewer/model/section-tabs';
import { formatCount } from '@/utils/money';

/**
 * 상세 정보(`/hosting/events/[eventId]/detail`, GE-5 · PE-6, plan P11) 섹션 폼. PE-6은 **전체 교체**다 —
 * 탭 하나를 고쳐도 모든 섹션을 보내고, 목록에서 뺀 섹션은 서버에서 지워진다(api-contract §1, patterns §23).
 * 형식: 1~10개, 제목 1~20자, 본문 20,000자(`Event_400_21` — `V2EventDomainService.replaceSections`, 432cce4).
 *
 * 새 공연은 서버에 섹션이 없다 — 관객 상세(P5b)와 같은 기본 4탭(`section-tabs.ts`의 `DEFAULT_SECTION_TITLES`)으로 시작한다.
 * v1에서 온 MARKDOWN 섹션은 관객 상세와 같은 변환(`renderSectionHtml` — marked + sanitize)으로 HTML로 바꿔 에디터에 넣되,
 * 본문을 고치기 전에는 받은 원문(`source`)을 그대로 돌려보낸다 — 에디터가 모르는 링크 · 글자색 · 표가 남는다(사용자 결정, Backend #1111).
 */

export type SectionInput = {
  /** 목록 안에서만 쓰는 키(서버 섹션 `section-{id}`, 새 섹션 `new-{n}`). 서버로 보내지 않는다 */
  key: string;
  title: string;
  /** 에디터 HTML. 비면 `''` */
  content: string;
  /** 고치지 않은 v1(MARKDOWN) 본문의 서버 원문. HTML 섹션 · 새 섹션 · 본문을 고친 뒤(`withEditedContent`)에는 `null` */
  source: { content: string | null } | null;
};

let seq = 0;
const newKey = () => `new-${++seq}`;

/** GE-5 → 폼 값(`sortOrder` 순). 섹션이 없으면 기본 4탭(본문 없음) */
export function sectionInputsOf(sections: readonly EventSection[]): SectionInput[] {
  if (sections.length === 0) {
    return DEFAULT_SECTION_TITLES.map((title) => ({
      key: newKey(),
      title,
      content: '',
      source: null,
    }));
  }
  return [...sections]
    .map((s, index) => ({ s, index }))
    .sort((a, b) => a.s.sortOrder - b.s.sortOrder || a.index - b.index)
    .map(({ s }) => ({
      key: s.sectionId === null ? newKey() : `section-${s.sectionId}`,
      title: s.title,
      content: s.contentFormat === 'HTML' ? (s.content ?? '') : (renderSectionHtml(s) ?? ''),
      // 모르는 형식은 돌려보낼 수 없다 — 바꾼 HTML로 저장한다
      source: s.contentFormat === 'MARKDOWN' ? { content: s.content } : null,
    }));
}

/** 본문을 고친 섹션 — 이때부터 HTML로 저장한다. 고쳤다가 되돌려도 원문으로 돌아가지 않는다 */
export const withEditedContent = (section: SectionInput, content: string): SectionInput => ({
  ...section,
  content,
  source: null,
});

/**
 * 저장 응답의 v1 원문으로 맞춘다 — 요청 중에 이어 쓴 폼은 `resetToSaved`가 지금 값을 남기는데, 서버가 저장하며 원문을 한 번 정리하므로
 * 고치지 않은 섹션의 원문은 응답 것이어야 한다. `saved`의 키는 `current`와 같다(`withKeysKept`)
 */
export const withSavedSources = (
  current: readonly SectionInput[],
  saved: readonly SectionInput[],
): SectionInput[] =>
  current.map((s) => {
    const next = s.source && saved.find((x) => x.key === s.key);
    return next?.source && next.source.content !== s.source?.content
      ? { ...s, content: next.content, source: next.source }
      : s;
  });

/**
 * `Event_400_32` 뒤 — 보낸 v1 원문이 서버에 더는 없는 섹션(다른 사람이 먼저 바꿈)만 최신 본문으로 바꾼다. 쓰던 본문 · 제목 · 순서 · 더하거나
 * 뺀 탭은 그대로다. 최신 섹션은 서버에서 받았던 제목(`base`)으로 찾고(저장마다 섹션 id가 바뀐다), 없으면 — 이름이 바뀌었거나 지워짐 —
 * 화면에 보이던 HTML로 남긴다. 어느 쪽이든 다시 저장할 수 있다
 */
export function withLatestSources(
  current: readonly SectionInput[],
  base: readonly SectionInput[],
  latest: readonly SectionInput[],
): SectionInput[] {
  // 서버는 MARKDOWN 본문을 하나에 하나씩 맞춰 본다 — 짝지은 최신 섹션은 다시 쓰지 않는다(이름 · 본문이 같은 탭이 둘일 수 있다)
  const left = [...latest];
  const matched = new Map<string, SectionInput>();
  const match = (same: (s: SectionInput, l: SectionInput) => boolean) => {
    for (const s of current) {
      if (!s.source || matched.has(s.key)) continue;
      const i = left.findIndex((l) => same(s, l));
      if (i >= 0) matched.set(s.key, left.splice(i, 1)[0]!);
    }
  };
  const sameSource = (s: SectionInput, l: SectionInput) =>
    l.source !== null && l.source.content === s.source?.content;
  const titles = new Map(base.map((b) => [b.key, b.title]));
  const sameTitle = (s: SectionInput, l: SectionInput) => l.title === titles.get(s.key);
  match((s, l) => sameSource(s, l) && sameTitle(s, l));
  match(sameSource);
  match(sameTitle);
  return current.map((s) => {
    const next = matched.get(s.key);
    if (!s.source || (next && sameSource(s, next))) return s;
    return { ...s, content: next?.content ?? s.content, source: next?.source ?? null };
  });
}

/**
 * 저장 응답을 폼에 넣을 때 지금 키를 자리대로 이어 쓴다 — PE-6은 보낸 순서 그대로 돌려주므로 개수가 같으면 같은 탭이다.
 * 새 탭(`new-n`)이 `section-{id}`로 바뀌면 화면이 고른 탭(키)을 잃어 첫 탭으로 튀고 에디터가 다시 만들어진다. 개수가 다르면 응답 키 그대로
 */
export function withKeysKept(
  current: readonly SectionInput[],
  next: readonly SectionInput[],
): SectionInput[] {
  if (current.length !== next.length) return [...next];
  return next.map((s, i) => ({ ...s, key: current[i]!.key }));
}

/** 태그를 지우고도 글자가 없고 이미지도 없으면 빈 본문(에디터의 빈 문단 `<p></p>`) */
export const isEmptyContent = (html: string) =>
  !/<img\b/i.test(html) &&
  html
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .trim() === '';

export const canAddSection = (sections: readonly SectionInput[]) =>
  sections.length < EVENT_SECTIONS_MAX;
export const canRemoveSection = (sections: readonly SectionInput[]) =>
  sections.length > EVENT_SECTIONS_MIN;

/**
 * 새 탭 이름 — GUI 탭 이름 변경 `1320:383` · `1336:1015`(#192)의 값 "새 탭"(3/20). 탭 이름 칸이 화면에서 빠져
 * (이름은 탭 메뉴 → 이름 바꾸기로만 고친다) 빈 이름으로 시작하면 저장이 막힌 이유가 안 보인다
 */
export const NEW_SECTION_TITLE = '새 탭';

/** 새 섹션 — 이름 "새 탭" · 본문 없음 */
export const emptySection = (): SectionInput => ({
  key: newKey(),
  title: NEW_SECTION_TITLE,
  content: '',
  source: null,
});

/** 섹션을 더한다(10개면 그대로) */
export const withAddedSection = (sections: readonly SectionInput[]): SectionInput[] =>
  canAddSection(sections) ? [...sections, emptySection()] : [...sections];

/** 섹션을 뺀다(1개면 그대로). 저장하면 서버에서도 지워진다 */
export const withoutSection = (sections: readonly SectionInput[], key: string): SectionInput[] =>
  canRemoveSection(sections) ? sections.filter((s) => s.key !== key) : [...sections];

/** 섹션 순서를 옮긴다(`to`는 옮긴 뒤 자리). 범위 밖이면 그대로 */
export function withMovedSection(sections: readonly SectionInput[], key: string, to: number) {
  const from = sections.findIndex((s) => s.key === key);
  if (from < 0 || to < 0 || to >= sections.length || from === to) return [...sections];
  const next = [...sections];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved!);
  return next;
}

export const SECTION_ERROR = {
  title: '탭 이름을 입력해 주세요',
  titleTooLong: `탭 이름은 ${EVENT_SECTION_TITLE_MAX}자까지 입력할 수 있어요`,
  contentTooLong: `본문이 너무 길어요(${formatCount(EVENT_SECTION_CONTENT_MAX)}자까지)`,
} as const;

export type SectionErrors = Record<string, { title: string | null; content: string | null }>;

export function validateSections(sections: readonly SectionInput[]): SectionErrors {
  return Object.fromEntries(
    sections.map((s) => {
      const title = s.title.trim();
      return [
        s.key,
        {
          title: !title
            ? SECTION_ERROR.title
            : title.length > EVENT_SECTION_TITLE_MAX
              ? SECTION_ERROR.titleTooLong
              : null,
          // 돌려보내는 v1 원문은 길이를 보지 않는다(v1에는 상한이 없었다)
          content:
            !s.source && s.content.length > EVENT_SECTION_CONTENT_MAX
              ? SECTION_ERROR.contentTooLong
              : null,
        },
      ];
    }),
  );
}

export const hasSectionErrors = (errors: SectionErrors) =>
  Object.values(errors).some((e) => e.title !== null || e.content !== null);

/**
 * 보내는 본문(PE-6) — 전체, 지금 순서대로 `sortOrder` 0부터. 빈 본문은 `null`, 제목은 앞뒤 공백을 지운다.
 * 고치지 않은 v1 본문은 비어 보여도 받은 값 그대로(`null`로 바꾸면 `Event_400_32`)
 */
export function toUpdateSectionsBody(
  sections: readonly SectionInput[],
): UpdateEventSectionsRequest {
  return {
    sections: sections.map((s, sortOrder) => ({
      title: s.title.trim(),
      ...(s.source
        ? { content: s.source.content, contentFormat: 'MARKDOWN' as const }
        : {
            content: isEmptyContent(s.content) ? null : s.content,
            contentFormat: 'HTML' as const,
          }),
      sortOrder,
    })),
  };
}

/** 저장하지 않은 변경 — 보낼 본문이 처음 값과 다른지(키는 보지 않는다) */
export const isSectionsDirty = (base: readonly SectionInput[], values: readonly SectionInput[]) =>
  JSON.stringify(toUpdateSectionsBody(base)) !== JSON.stringify(toUpdateSectionsBody(values));
