'use client';

import * as s from './SelectedTagBar.css';
import { ResetTagsButton, SelectedTagChip } from './TagPanel';

/**
 * 목록 위 고른 태그 줄(GUI `2168:5596` "선택된 태그", Design Sync #396). 칩이 많으면 가로 스크롤,
 * 오른쪽 끝은 흰색으로 흐려진다(`2168:5622` 16px 그라데이션). [초기화]는 스크롤 밖 오른쪽에 붙어 있다.
 * 고른 태그가 없으면 그리지 않는다. 태그 목록(GE-11)을 못 읽어 이름을 모르지만 주소에 태그가 걸려 있으면(`hasHiddenTags`)
 * 칩 없이 [초기화]만 둔다 — 걸린 필터를 풀 길을 남긴다(tap-review #413).
 */
export function SelectedTagBar({
  tags,
  onRemove,
  onReset,
  hasHiddenTags = false,
}: {
  tags: readonly { tagId: number; name: string }[];
  onRemove: (tagId: number) => void;
  onReset: () => void;
  /** 이름을 그릴 수 없지만 주소에 걸린 태그가 있다(태그 목록 실패) */
  hasHiddenTags?: boolean;
}) {
  if (tags.length === 0 && !hasHiddenTags) return null;
  return (
    <div className={s.root}>
      {tags.length > 0 ? (
        <ul className={s.scroller} aria-label="고른 태그">
          {tags.map((t) => (
            <li key={t.tagId} className={s.item}>
              <SelectedTagChip name={t.name} onRemove={() => onRemove(t.tagId)} />
            </li>
          ))}
        </ul>
      ) : null}
      <ResetTagsButton onReset={onReset} />
    </div>
  );
}
