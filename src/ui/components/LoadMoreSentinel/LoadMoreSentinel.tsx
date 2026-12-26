'use client';

import { useEffect, useRef } from 'react';

import type { InfiniteListControls } from '@/api/shared/page';

import { Flex } from '../../primitives/Flex';
import { Txt } from '../../primitives/Txt';
import { colors } from '../../theme/colors';
import { Button } from '../Button/Button';
import { Spinner } from '../Loader/Loader';

/** 문서가 아니라 자기 안에서 스크롤하는 상자에 단다 — 안의 `LoadMoreSentinel`이 이 상자를 기준으로 본다 */
export const SCROLL_ROOT_ATTR = 'data-scroll-root';

/** 무한 목록 훅이 `infiniteListControls(query)`(`src/api/shared/page.ts`)로 만든다 */
export type LoadMoreState = InfiniteListControls;

/**
 * 무한 목록 하단(patterns §12) — 화면에 들어오면 다음 페이지를 읽는다. 읽는 중엔 스피너, 실패하면 기존 행을 둔 채 하단 재시도.
 * 공연준비 홈(P10a)과 공연 리스트(P5a)가 같이 쓴다 — 2026-11-01 P5a-V에서 `features/hosting/home/ui`에서 올렸다.
 */
export function LoadMoreSentinel({ list }: { list: LoadMoreState }) {
  const ref = useRef<HTMLDivElement>(null);
  const { hasNextPage, nextPageError, loadMore } = list;

  useEffect(() => {
    const el = ref.current;
    if (!el || !hasNextPage || nextPageError) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) loadMore();
      },
      // 상자 안에서 스크롤하는 목록(PC 알림함 팝오버)은 그 상자를 기준으로 — 화면 기준이면 상자에 가려져 200 앞에서 미리 읽지 못한다
      { root: el.closest(`[${SCROLL_ROOT_ATTR}]`), rootMargin: '200px 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasNextPage, nextPageError, loadMore]);

  if (list.nextPageError) {
    return (
      <div role="alert">
        <Flex direction="column" align="center" gap={2} paddingY={4}>
          <Txt typography="bodyMd" color={colors.textSecondary}>
            더 불러오지 못했어요.
          </Txt>
          <Button variant="secondary" size="sm" onClick={list.retry}>
            다시 시도
          </Button>
        </Flex>
      </div>
    );
  }
  if (!list.hasNextPage) return null;
  return (
    <div ref={ref}>
      <Flex justify="center" paddingY={4}>
        {list.isFetchingNextPage && <Spinner label="더 불러오는 중" />}
      </Flex>
    </div>
  );
}
