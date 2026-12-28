'use client';

import { useSyncExternalStore } from 'react';

const MINUTE_MS = 60_000;

// 1초마다 보지만 분이 바뀔 때만 다시 그린다 — 기기가 잠들었다 깨어나도 1초 안에 따라잡는다
const subscribe = (onChange: () => void) => {
  const timer = setInterval(onChange, 1000);
  return () => clearInterval(timer);
};
const readMinute = () => Math.floor(Date.now() / MINUTE_MS);

/**
 * 지금 시각(분 단위로 내림). 분이 바뀌면 다시 그린다 — 화면을 켜 둔 채 시각이 되면 나타나는 안내용. 큰 화면이 매 분 다시 그려지지
 * 않게 말단 컴포넌트에서 쓴다. 서버 렌더와 하이드레이션 첫 렌더는 `null`(서버와 같은 DOM — `useIsClient`와 같은 규칙)
 */
export function useNowMinute(): Date | null {
  const minute = useSyncExternalStore(subscribe, readMinute, () => null);
  return minute === null ? null : new Date(minute * MINUTE_MS);
}
