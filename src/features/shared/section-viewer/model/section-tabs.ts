import type { EventSection } from '@/api/event/schema';

import { renderSectionHtml } from './render-section';

/**
 * 공연 상세 섹션 탭 규칙(plan P5b, patterns §14) — 관객 화면.
 * 서버 섹션(GE-5)을 `sortOrder` 순서대로, **내용이 있는 것만** 쓴다(이슈 #782-2, 사용자 결정 2027-01-01 "숨겨"). 모두 비면 빈 배열.
 * 호스트의 편집 화면 · 미리보기는 이 규칙을 쓰지 않아 빈 탭도 그대로 보인다(`sections-form.ts`).
 */

/** 새 공연의 기본 4탭 라벨 — 호스트 편집 화면이 쓴다(GUI `29:1017`·plan P5b) */
export const DEFAULT_SECTION_TITLES = ['공연소개', '예매안내', '세트리스트', '유의사항'] as const;

export type SectionTab = {
  /** 탭 키. 서버 섹션은 `section-{sectionId}`, v1 대체 섹션은 `section-at-{순서}` */
  key: string;
  title: string;
  /** sanitize를 거친 HTML */
  html: string;
};

/** 눈에 보이는 것이 있는지 — 에디터는 빈 본문을 `<p></p>`로 남길 수 있다 */
const hasVisibleContent = (html: string) =>
  /<(?:img|hr)\b/i.test(html) ||
  html.replace(/<[^>]*>|&nbsp;|&#160;|&#xa0;|[\s\u200b\ufeff]/gi, '') !== '';

export function toSectionTabs(sections: readonly EventSection[]): SectionTab[] {
  return sections
    .map((section, index) => ({ section, index }))
    .sort((a, b) => a.section.sortOrder - b.section.sortOrder || a.index - b.index)
    .flatMap(({ section }, i) => {
      const html = renderSectionHtml(section);
      if (html === null || !hasVisibleContent(html)) return [];
      const key = section.sectionId === null ? `section-at-${i}` : `section-${section.sectionId}`;
      return [{ key, title: section.title, html }];
    });
}
