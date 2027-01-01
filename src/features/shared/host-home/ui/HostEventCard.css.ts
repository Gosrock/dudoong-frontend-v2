import { style } from '@vanilla-extract/css';

import { vars } from '@/ui/theme/tokens.css';

/**
 * 호스트 홈 가로 줄의 카드 칸 — 카드 모양은 DS `ConcertCard`. 폭 163(모바일 GUI `741:30947` · PC `1495:8993` 같은 폭, #290)
 */
export const item = style({
  flexShrink: 0,
  width: 163,
  scrollSnapAlign: 'start',
});

/** 로딩 자리 — 실제 카드와 높이가 같다(포스터 230 + 10 + 날짜 18.2 + 한 줄 제목 23.4, DS `121:1063`). 읽고 나서 아래가 밀리지 않게 */
export const skeleton = style({ display: 'flex', flexDirection: 'column', gap: 10 });

export const skeletonMeta = style({
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'center',
  gap: vars.space[2],
  height: 18.2 + 23.4,
});

/** 로딩 자리 포스터 — DS ConcertCard 포스터 비율(163:230). `Skeleton height="auto"`와 같이 쓴다 — 기본 100%면 칸을 다 채워 글자 줄이 밖으로 밀린다 */
export const skeletonPoster = style({ width: '100%', aspectRatio: '163 / 230' });
