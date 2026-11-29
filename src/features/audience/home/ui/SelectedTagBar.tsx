'use client';

import * as s from './SelectedTagBar.css';
import { ResetTagsButton, SelectedTagChip } from './TagPanel';

/**
 * 목록 위 고른 태그 줄(GUI `2168:5596` "선택된 태그", Design Sync #396). 칩이 많으면 가로 스크롤,
 * 오른쪽 끝은 흰색으로 흐려진다(`2168:5622` 16px 그라데이션). [초기화]는 스크롤 밖 오른쪽에 붙어 있다.
 * 고른 태그가 없으면 그리지 않는다.
 */
export function SelectedTagBar({
  tags,
  onRemove,
  onReset,
}: {
  tags: readonly { tagId: number; name: string }[];
  onRemove: (tagId: number) => void;
  onReset: () => void;
}) {
  if (tags.length === 0) return null;
  return (
    <div className={s.root}>
      <ul className={s.scroller} aria-label="고른 태그">
        {tags.map((t) => (
          <li key={t.tagId} className={s.item}>
            <SelectedTagChip name={t.name} onRemove={() => onRemove(t.tagId)} />
          </li>
        ))}
      </ul>
      <ResetTagsButton onReset={onReset} />
    </div>
  );
}
