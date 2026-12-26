'use client';

import { Fragment } from 'react';

import { RemovableChip } from '@/ui/components/Chip/Chip';
import { InlineError } from '@/ui/components/InlineError/InlineError';
import { Spinner } from '@/ui/components/Loader/Loader';
import { Divider } from '@/ui/primitives/Divider';
import { Flex } from '@/ui/primitives/Flex';
import { Txt } from '@/ui/primitives/Txt';
import { colors } from '@/ui/theme/colors';

import type { useEventList } from '../model/useEventList';
import * as s from './TagPanel.css';

type EventListState = ReturnType<typeof useEventList>;

/**
 * 태그 패널 내용(GUI `2170:3574` "예매하기 - 태그선택" #394 — 분류 4개 · 분류 사이 구분선. 옛 판 `759:11869`의 첫 분류 머리 "초기화"는 없어졌다).
 * 고르면 맨 위에 고른 태그 칩 + [초기화](GUI `2168:5298` "선택 칩" #395).
 * 분류·태그는 GE-11 응답 순서대로 그린다(화면 값 아님, plan P5a). 칩을 누르면 바로 주소에 반영된다(L `toggleTag`).
 */
export function TagPanel({
  tags,
  onToggle,
  onReset,
}: {
  tags: EventListState['tags'];
  onToggle: (tagId: number) => void;
  onReset: () => void;
}) {
  if (tags.status === 'pending') {
    return (
      <div className={s.root}>
        <Flex justify="center" paddingY={4}>
          <Spinner label="태그를 불러오는 중" />
        </Flex>
      </div>
    );
  }
  if (tags.status === 'error') {
    return (
      <InlineError className={s.root} message="태그를 불러오지 못했어요." onRetry={tags.retry} />
    );
  }
  if (tags.groups.length === 0) {
    return (
      <div className={s.root}>
        <Txt typography="bodySm" color={colors.textSecondary}>
          고를 수 있는 태그가 없어요.
        </Txt>
      </div>
    );
  }
  return (
    <div className={s.root}>
      {tags.selected.length > 0 && (
        // 고른 태그(GUI `2168:5701` "선택된 태그", #395) — 칩은 줄바꿈, 오른쪽 위 [초기화]
        <div className={s.selectedRow}>
          <ul className={s.selectedList} aria-label="고른 태그">
            {tags.selected.map((t) => (
              <li key={t.tagId}>
                <SelectedTagChip name={t.name} onRemove={() => onToggle(t.tagId)} />
              </li>
            ))}
          </ul>
          <ResetTagsButton onReset={onReset} />
        </div>
      )}
      {tags.groups.map((g, i) => (
        <Fragment key={`${g.category}-${g.index}`}>
          {i > 0 && <Divider className={s.rule} />}
          <div className={s.group} role="group" aria-label={g.label}>
            <Txt typography="labelSm" color={colors.textPrimary} className={s.groupLabel}>
              {g.label}
            </Txt>
            <div className={s.tags}>
              {g.tags.map((t) => (
                <button
                  key={t.tagId}
                  type="button"
                  className={s.tag}
                  aria-pressed={t.selected}
                  onClick={() => onToggle(t.tagId)}
                >
                  <Txt typography="labelSm" className={s.tagText}>
                    {t.name}
                  </Txt>
                </button>
              ))}
            </div>
          </div>
        </Fragment>
      ))}
    </div>
  );
}

/**
 * 고른 태그 칩 하나 — DS `tag_v2 - removable`(`2299:4002`, color=violet · theme=weak — 연보라 바탕 · 보라 글자 · ✕,
 * GUI `2168:5298` · `2168:5503` · `2301:32176`, Design Sync #458 · #459 · #460 — 12-06 코멘트 "디스에이블드 같음"의 결과)
 */
export function SelectedTagChip({ name, onRemove }: { name: string; onRemove: () => void }) {
  return (
    <RemovableChip
      label={name}
      removeLabel={`${name} 태그 빼기`}
      onRemove={onRemove}
      color="violet"
    />
  );
}

/** [초기화](GUI `2168:5717` · `2168:5612` — 11 Regular tertiary, 밑줄, 좌우 8) */
export function ResetTagsButton({ onReset }: { onReset: () => void }) {
  return (
    <button type="button" className={s.reset} onClick={onReset} aria-label="태그 선택 초기화">
      <Txt typography="labelXs">초기화</Txt>
    </button>
  );
}
