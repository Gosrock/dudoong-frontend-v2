import { style } from '@vanilla-extract/css';

/**
 * 호스트 홈 가로 줄의 카드 칸 — 카드 모양은 DS `ConcertCard`. 폭 163(모바일 GUI `741:30947` · PC `1495:8993` 같은 폭, #290)
 */
export const item = style({
  flexShrink: 0,
  width: 163,
  scrollSnapAlign: 'start',
});

/** 로딩 자리 포스터 — DS ConcertCard 포스터 비율(163:231). `Skeleton height="auto"`와 같이 쓴다 — 기본 100%면 칸을 다 채워 글자 줄이 밖으로 밀린다 */
export const skeletonPoster = style({ width: '100%', aspectRatio: '163 / 231' });
