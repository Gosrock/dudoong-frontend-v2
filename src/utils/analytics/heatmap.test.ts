// @vitest-environment-options { "url": "https://dudoong.com/events/101" }
import { afterEach, describe, expect, it, vi } from 'vitest';

import { heatmapPath, redactHeatmapEvent } from './heatmap';

vi.unmock('@/utils/analytics/gtag');

const ORIGIN = 'https://dudoong.com';
const SECRET = [
  '/gifts/GIFT-TOKEN',
  '/host-invitations/INVITE-TOKEN',
  '/orders/0b6f2c1e-order-uuid',
  '/check-in?token=CHECKIN-TOKEN',
];
const event = (name: string, properties: Record<string, unknown>) => ({
  uuid: 'u-1',
  event: name,
  properties: { token: 'phc_unit', distinct_id: 'd-1', ...properties },
});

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

describe('redactHeatmapEvent', () => {
  it('히트맵은 공개 화면의 점만, 쿼리를 떼어 합친다', () => {
    const at = (x: number) => ({ x, y: 1, target_fixed: false, type: 'click' });
    const sent = redactHeatmapEvent(
      event('$$heatmap', {
        $heatmap_data: {
          [`${ORIGIN}/events?keyword=홍길동`]: [{ ...at(1), text: '홍길동' }],
          [`${ORIGIN}/events`]: [at(2)],
          ...Object.fromEntries(SECRET.map((path) => [ORIGIN + path, [at(3)]])),
        },
      }),
    );
    expect(sent?.properties.$heatmap_data).toEqual({ [`${ORIGIN}/events`]: [at(1), at(2)] });
  });

  it.each(SECRET)('%s의 이벤트는 통째로 버린다', (path) => {
    const url = ORIGIN + path;
    expect(redactHeatmapEvent(event('$pageview', { $current_url: url }))).toBeNull();
    expect(redactHeatmapEvent(event('$pageleave', { $current_url: url }))).toBeNull();
    expect(
      redactHeatmapEvent(event('$$heatmap', { $heatmap_data: { [url]: [{ x: 1 }] } })),
    ).toBeNull();
  });

  it('목록에 없는 값은 보내지 않는다 — 제목 · referrer · 막은 앞 화면 · 사람 속성', () => {
    const sent = redactHeatmapEvent({
      ...event('$pageview', {
        $current_url: `${ORIGIN}/events/101?utm_source=insta#x`,
        $prev_pageview_pathname: '/gifts/GIFT-TOKEN',
        $prev_pageview_max_scroll: 320,
        $referrer: ORIGIN + SECRET[0],
        $session_entry_url: ORIGIN + SECRET[1],
        title: '홍길동님의 선물',
        $raw_user_agent: 'UA',
      }),
      ...{ $set_once: { $initial_current_url: ORIGIN + SECRET[2] }, $set: { name: '홍길동' } },
    });
    expect(sent).toEqual({
      uuid: 'u-1',
      event: '$pageview',
      timestamp: undefined,
      properties: {
        token: 'phc_unit',
        distinct_id: 'd-1',
        $geoip_disable: true,
        $current_url: `${ORIGIN}/events/101`,
      },
    });
  });

  it('스크롤 깊이는 앞 화면도 공개 화면일 때만 보낸다', () => {
    const scrolled = (previous: string) =>
      redactHeatmapEvent(
        event('$pageview', {
          $current_url: `${ORIGIN}/events`,
          $prev_pageview_pathname: previous,
          $prev_pageview_max_scroll: 320,
          $prev_pageview_max_content: 900,
        }),
      )?.properties;
    expect(scrolled('/events/101')).toMatchObject({
      $prev_pageview_pathname: '/events/101',
      $prev_pageview_max_scroll: 320,
      $prev_pageview_max_content: 900,
    });
    expect(Object.keys(scrolled('/orders/0b6f2c1e-order-uuid')!)).toEqual([
      '$geoip_disable',
      'token',
      'distinct_id',
      '$current_url',
    ]);
  });

  it.each(['$autocapture', '$snapshot', '$exception', '$identify', '$rageclick', 'custom'])(
    '%s는 보내지 않는다',
    (name) =>
      expect(
        redactHeatmapEvent(event(name, { $current_url: `${ORIGIN}/events`, $el_text: '홍길동' })),
      ).toBeNull(),
  );
});

describe('켜는 조건', () => {
  const load = async (key: string) => {
    vi.resetModules();
    vi.stubEnv('NEXT_PUBLIC_POSTHOG_KEY', key);
    return import('./heatmap');
  };
  afterEach(() => {
    vi.unstubAllEnvs();
    delete window.posthog;
  });

  it('키가 없으면 켜지 않는다', async () => {
    const init = vi.fn();
    window.posthog = { init };
    const heatmap = await load('');
    expect(heatmap.isHeatmapEnabled()).toBe(false);
    heatmap.startHeatmap();
    expect(init).not.toHaveBeenCalled();
  });

  it('키가 있고 운영 도메인이면 좁은 설정으로 켠다 — init이 던져도 화면은 그대로', async () => {
    const init = vi.fn(() => {
      throw new Error('boom');
    });
    window.posthog = { init };
    const heatmap = await load('phc_unit');
    expect(() => heatmap.startHeatmap()).not.toThrow();
    expect(init).toHaveBeenCalledWith(
      'phc_unit',
      expect.objectContaining({
        before_send: heatmap.redactHeatmapEvent,
        advanced_disable_flags: true,
        disable_session_recording: true,
        autocapture: false,
        persistence: 'memory',
        person_profiles: 'never',
        respect_dnt: true,
      }),
    );
  });
});
