import { beforeEach, expect, vi } from 'vitest';

import type { AnalyticsEventName } from '@/utils/analytics/events';
import * as gtag from '@/utils/analytics/gtag';

/**
 * 훅이 GA로 보낸 이벤트. 테스트 파일이 `vi.mock('@/utils/analytics/gtag', { spy: true })`를 불러야 한다.
 * 읽을 때마다 개인정보가 들어갈 수 없는 모양인지도 본다 — 글자 값은 정해 둔 말(소문자 · `_`) · 번호 · `KRW`뿐이다.
 */
const senders = () =>
  [gtag.trackEvent, gtag.trackOncePerScreen, gtag.trackAfterReload].map((f) => vi.mocked(f));

beforeEach(() => senders().forEach((f) => f.mockClear()));

export function sentEvents(...names: AnalyticsEventName[]) {
  const calls = senders()
    .flatMap((f) => f.mock.calls.map((call, i) => ({ call, at: f.mock.invocationCallOrder[i]! })))
    .toSorted((a, b) => a.at - b.at)
    .map(({ call }) => call as [AnalyticsEventName, object])
    .filter(([name]) => names.length === 0 || names.includes(name));
  for (const [name, params] of calls) {
    const strings = JSON.stringify(params).match(/(?<=:)"[^"]*"/g) ?? [];
    for (const value of strings) expect(value, name).toMatch(/^"([a-z_]+|\d+|KRW)"$/);
  }
  return calls;
}
