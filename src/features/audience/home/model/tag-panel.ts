import type { TagGroup } from '@/api/event/schema';
import { TAG_CATEGORY_LABEL } from '@/features/shared/event-labels';

/** 태그 분류 이름 — 호스팅 기본 정보와 같이 쓴다(`features/shared/event-labels`) */
export { TAG_CATEGORY_LABEL };

export type TagPanelGroup = {
  category: TagGroup['category'];
  label: string;
  tags: { tagId: number; name: string; selected: boolean }[];
  selectedCount: number;
};

/**
 * GE-11 응답 + 선택된 id → 태그 패널(분류별 칩 + 선택 수). 화면 값이 아니라 응답 순서대로 그린다(plan P5a).
 * 모르는 분류가 여럿이면 모두 UNKNOWN이라 순서(`index`)를 함께 둔다(렌더 key용).
 */
export function toTagPanel(groups: readonly TagGroup[], selected: readonly number[]) {
  const set = new Set(selected);
  const panel: (TagPanelGroup & { index: number })[] = groups.map((g, index) => {
    const tags = g.tags.map((t) => ({ ...t, selected: set.has(t.tagId) }));
    return {
      index,
      category: g.category,
      label: TAG_CATEGORY_LABEL[g.category],
      tags,
      selectedCount: tags.filter((t) => t.selected).length,
    };
  });
  return {
    groups: panel,
    /**
     * 고른 태그 — 패널 순서(분류 → 분류 안 순서, GE-11 응답 순). 패널 위쪽 칩 줄(#395)과 목록 위 태그 줄(#396)이 쓴다.
     * 🤖 Figma(`2168:5298` · `2168:5503`)는 고른 순서처럼 보이지만 주소(`tagIds`)는 정렬된 id라 고른 순서를 남기지 않는다 —
     * 데이터 계약(쿼리 모양)을 그대로 두려고 패널 순서로 둔다
     */
    selectedTags: panel.flatMap((g) =>
      g.tags.filter((t) => t.selected).map(({ tagId, name }) => ({ tagId, name })),
    ),
    /** 필터 칩 Badge 숫자(응답에 있는 태그 중 선택된 것) */
    selectedCount: panel.reduce((n, g) => n + g.selectedCount, 0),
  };
}
