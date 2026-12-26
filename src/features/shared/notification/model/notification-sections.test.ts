import { describe, expect, it } from 'vitest';

import { groupNotifications, notificationSectionOf } from './notification-sections';

// 2026.10.25 00:10 KST
const NOW = new Date('2026-10-24T15:10:00Z');
const labels = (createdAts: (string | null)[]) =>
  groupNotifications(
    createdAts.map((createdAt, i) => ({ i, createdAt })),
    NOW,
  ).map((s) => [s.label, s.items.map((x) => x.i)]);

describe('알림함 구역(#718)', () => {
  it.each([
    ['2026.10.25 00:00', 'today'],
    ['2026.10.25 23:59', 'today'],
    ['2026.10.26 00:01', 'today'], // 시계 차이로 뒤인 값
    ['2026.10.24 23:59', 'week'], // 11분 전이어도 어제 날짜
    ['2026.10.18 00:00', 'week'], // 7일 전 날짜
    ['2026.10.17 23:59', 'older'],
    [null, null],
    ['2026-10-25', null],
  ])('%s → %s', (at, key) => {
    expect(notificationSectionOf(at, NOW)).toBe(key);
  });

  it('최신순은 오늘 → 지난 7일 → 이전, 오래된순은 거꾸로. 빈 구역은 없다', () => {
    const latest = ['2026.10.25 00:05', '2026.10.20 10:00', '2026.10.19 10:00', '2026.09.01 10:00'];
    expect(labels(latest)).toEqual([
      ['오늘', [0]],
      ['지난 7일', [1, 2]],
      ['이전', [3]],
    ]);
    expect(labels([...latest].reverse())).toEqual([
      ['이전', [0]],
      ['지난 7일', [1, 2]],
      ['오늘', [3]],
    ]);
    expect(labels(['2026.10.25 00:05', '2026.09.01 10:00']).map(([l]) => l)).toEqual([
      '오늘',
      '이전',
    ]);
    expect(labels([])).toEqual([]);
  });

  it('다음 페이지가 같은 구역에서 이어져도 구역은 하나다', () => {
    const page1 = ['2026.10.25 00:05', '2026.10.20 10:00'];
    const page2 = ['2026.10.20 09:00', '2026.09.01 10:00'];
    expect(labels([...page1, ...page2])).toEqual([
      ['오늘', [0]],
      ['지난 7일', [1, 2]],
      ['이전', [3]],
    ]);
  });

  it('날짜가 없으면 앞 알림의 구역, 맨 앞이면 처음 나오는 구역, 모두 없으면 이전', () => {
    expect(labels([null, '2026.10.25 00:05', null, '2026.09.01 10:00', null])).toEqual([
      ['오늘', [0, 1, 2]],
      ['이전', [3, 4]],
    ]);
    expect(labels([null, null])).toEqual([['이전', [0, 1]]]);
  });
});
