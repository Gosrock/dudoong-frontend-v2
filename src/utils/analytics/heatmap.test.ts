// @vitest-environment-options { "url": "https://dudoong.com/events/101" }
import { afterEach, describe, expect, it, vi } from 'vitest';

import { heatmapPath, redactHeatmap } from './heatmap';

vi.unmock('@/utils/analytics/gtag');

const ORIGIN = 'https://dudoong.com';
const SECRET = [
  '/gifts/GIFT-TOKEN',
  '/host-invitations/INVITE-TOKEN',
  '/orders/0b6f2c1e-order-uuid',
  '/check-in?token=CHECKIN-TOKEN',
];

describe('heatmapPath', () => {
  it.each([
    ['/', '/'],
    ['/events', '/events'],
    ['/events/101/', '/events/101'],
    ['/hosts/12', '/hosts/12'],
  ])('%s에서는 켠다', (from, to) => expect(heatmapPath(from)).toBe(to));

  it.each([
    '/gifts/GIFT-TOKEN',
    '/host-invitations/INVITE-TOKEN',
    '/host-invitations',
    '/orders',
    '/orders/0b6f2c1e-order-uuid',
    '/events/101/checkout',
    '/events/GIFT-TOKEN',
    '/login',
    '/kakao/callback',
    '/check-in',
    '/tickets',
    '/mypage',
    '/hosting',
    '/hosting/events/101/guests',
    '/new-secret/TOKEN',
  ])('%s에서는 켜지 않는다', (path) => expect(heatmapPath(path)).toBeNull());
});

describe('redactHeatmap', () => {
  const head = (path: string, last = 0) => [
    '0.8.78',
    1,
    0,
    100,
    'unit',
    'u',
    's',
    1,
    1,
    last,
    0,
    ORIGIN + path,
  ];
  const redact = (a: unknown[][], p?: unknown[][], path = '/events/101') => {
    const hit = redactHeatmap(JSON.stringify({ e: head(path), a, p }), ORIGIN);
    return hit && (JSON.parse(hit.body) as { e: unknown[]; a: unknown[][]; p?: unknown[][] });
  };

  it('머리의 주소는 쿼리를 떼고, 막은 화면의 묶음은 버린다', () => {
    expect(redact([], undefined, '/events?keyword=홍길동')?.e[11]).toBe(`${ORIGIN}/events`);
    for (const path of SECRET) expect(redact([], undefined, path)).toBeNull();
  });

  it('마지막 묶음인지 알려 준다', () => {
    const last = (flag: number) =>
      redactHeatmap(JSON.stringify({ e: head('/events', flag), a: [] }), ORIGIN)?.last;
    expect([last(0), last(1)]).toEqual([false, true]);
  });

  it('입력 · 에러 · 변수 · 본문 추출과 모르는 이벤트는 버린다', () => {
    const dropped = [21, 24, 27, 31, 33, 34, 38, 39, 40, 42, 48, 50, 54, 999];
    expect(redact([...dropped.map((type) => [1, type, 'x']), [1, 10, 5]])?.a).toEqual([[1, 10, 5]]);
  });

  it('누른 것은 자리만 — 글자 · 링크 · 요소 id를 비운다', () => {
    const click = [
      5,
      9,
      77,
      10,
      20,
      1,
      2,
      0,
      1,
      0,
      'Hong',
      `${ORIGIN}${SECRET[0]}`,
      'h',
      1,
      1,
      30,
      40,
      'a',
      'cls',
      'order-1',
      0,
      1,
    ];
    expect(redact([click])?.a[0]).toEqual([
      5,
      9,
      77,
      10,
      20,
      1,
      2,
      0,
      1,
      0,
      '',
      '',
      'h',
      1,
      1,
      30,
      40,
      'a',
      'cls',
      '',
      0,
      1,
    ]);
  });

  it('제목은 우리가 정한 이름, referrer는 가린 경로, 본문에서 읽은 항목은 없음', () => {
    const dimensions = [
      1,
      1,
      1,
      [`${ORIGIN}/events/101?utm_source=a`],
      2,
      [ORIGIN + SECRET[2]],
      3,
      ['Hong 공연'],
      10,
      ['JSON-LD name'],
      20,
      ['og title'],
      40,
      ['heading'],
      9,
      ['ko'],
    ];
    expect(redact([dimensions])?.a[0]).toEqual([
      1,
      1,
      1,
      [`${ORIGIN}/events/101`],
      2,
      [`${ORIGIN}/orders/detail`],
      3,
      ['공연 상세'],
      9,
      ['ko'],
    ]);
    expect(redact([[1, 1, 2, ['https://naver.com/search?q=hong']]])?.a[0]).toEqual([
      1,
      1,
      2,
      ['https://naver.com/'],
    ]);
  });

  it('화면 구조 안의 우리 주소는 가리고 한글은 지운다. 빌드 파일 주소는 둔다', () => {
    const css = 'src=/_next/static/a.js?v=1';
    const sent = redact(
      [],
      [
        [
          1,
          5,
          3,
          'A',
          `action=${SECRET[0]}`,
          css,
          'href=/_next/static/b.css',
          `*B=${ORIGIN}/orders/X-UUID`,
          'id=홍길동',
          `url(${ORIGIN}/events?keyword=a)`,
        ],
      ],
    );
    expect(sent?.p?.[0]).toEqual([
      1,
      5,
      3,
      'A',
      'action=/gifts',
      css,
      'href=/_next/static/b.css',
      `*B=${ORIGIN}/orders/detail`,
      'id=•••',
      `url(${ORIGIN}/events)`,
    ]);
  });

  it('가리지 못한 비밀 주소가 남으면 통째로 버린다', () => {
    for (const left of [
      'x /gifts/GIFT-TOKEN',
      'redirect=%2Forders%2FX-UUID',
      'see /host-invitations/T',
    ])
      expect(redact([], [[1, 6, 3, left]])).toBeNull();
  });

  it('링크 주소는 스타일 파일만 남긴다 — 포스터 preload도 없다', () => {
    const links = [
      'href=/_next/static/a.css',
      'href=https://asset.dudoong.com/poster.png',
      'href=/_next/image?url=poster',
      'imagesrcset=/_next/image?url=poster 1x',
    ];
    expect(redact([], [[1, 5, 3, 'LINK', ...links]])?.p?.[0]?.slice(4)).toEqual([
      'href=/_next/static/a.css',
      'href=',
      'href=',
      'imagesrcset=',
    ]);
  });

  it('제목 글자를 가린다. 되풀이된 `*T`도 알아본다', () => {
    const dom = [
      1,
      5,
      2,
      1,
      'TITLE',
      3,
      2,
      '*T',
      'Hong Live 2027',
      -4,
      1,
      [7],
      'e',
      5,
      2,
      [7],
      'Kim',
    ];
    expect(redact([], [dom])?.p?.[0]).toEqual([
      1,
      5,
      2,
      1,
      'TITLE',
      3,
      2,
      '*T',
      '•••• •••• ••••',
      -4,
      1,
      [7],
      'e',
      5,
      2,
      [7],
      '•••',
    ]);
  });
});

describe('켜고 끄기', () => {
  const load = async (id: string) => {
    vi.resetModules();
    vi.stubEnv('NEXT_PUBLIC_CLARITY_ID', id);
    const clarity = vi.fn();
    window.clarity = Object.assign(clarity, { v: '0.8.78' });
    return { clarity, heatmap: await import('./heatmap') };
  };
  const starts = (clarity: ReturnType<typeof vi.fn>) =>
    clarity.mock.calls.filter(([method]) => method === 'start');
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    window.history.replaceState(null, '', '/events/101');
    delete window.clarity;
  });

  it('ID가 없으면 켜지 않는다', async () => {
    const { clarity, heatmap } = await load('');
    expect(heatmap.isHeatmapEnabled()).toBe(false);
    heatmap.startHeatmap('/events/101');
    expect(clarity).not.toHaveBeenCalled();
  });

  it.each([{ doNotTrack: '1' }, { globalPrivacyControl: true }])(
    '추적 거부(%o)면 켜지 않는다',
    async (signal) => {
      vi.stubGlobal('navigator', signal);
      const { heatmap } = await load('unit');
      expect(heatmap.isHeatmapEnabled()).toBe(false);
    },
  );

  it('글자를 가리고 쿠키 없이 한 번만 켠다', async () => {
    const { clarity, heatmap } = await load('unit');
    heatmap.startHeatmap('/events/101');
    heatmap.startHeatmap('/events/101');
    expect(starts(clarity)).toEqual([
      ['start', expect.objectContaining({ projectId: 'unit', content: false, track: false })],
    ]);
  });

  it('주소와 그린 화면이 다르면 켜지 않는다', async () => {
    const { clarity, heatmap } = await load('unit');
    heatmap.startHeatmap('/orders/X-UUID');
    expect(starts(clarity)).toEqual([]);
  });

  it('켜다가 던져도 화면은 그대로', async () => {
    const { clarity, heatmap } = await load('unit');
    clarity.mockImplementation(() => {
      throw new Error('boom');
    });
    expect(() => heatmap.startHeatmap('/events/101')).not.toThrow();
  });
});
