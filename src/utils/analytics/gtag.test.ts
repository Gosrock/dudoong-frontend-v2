// @vitest-environment-options { "url": "https://dudoong.com/gifts/tok-1?utm_source=insta&x=1" }
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.unmock('@/utils/analytics/gtag');

const FIRST = '/gifts/tok-1?utm_source=insta&x=1';
const COLLECT = 'https://www.google-analytics.com/g/collect?v=2';

const commands = () => (window.dataLayer ?? []).map((c) => [...(c as IArguments)]);
const pageViews = () => commands().filter((c) => c[0] === 'event' && c[1] === 'page_view').length;
const eventNames = () =>
  commands()
    .filter((c) => c[0] === 'event')
    .map((c) => c[1]);
const lastSet = () => commands().findLast((c) => c[0] === 'set')?.[1];

async function load(id = 'G-UNIT') {
  vi.resetModules();
  vi.stubEnv('NEXT_PUBLIC_GA_ID', id);
  return import('./gtag');
}

describe('gtag(운영 도메인)', () => {
  const sent = vi.fn<typeof fetch>(async () => new Response(null, { status: 204 }));
  const beacon = vi.fn<typeof navigator.sendBeacon>(() => true);

  beforeEach(() => {
    sent.mockClear();
    beacon.mockClear();
    window.history.replaceState(null, '', FIRST);
    vi.stubGlobal('fetch', sent);
    Object.defineProperty(navigator, 'sendBeacon', {
      value: beacon,
      configurable: true,
      writable: true,
    });
    delete window.dataLayer;
  });
  const imageSrc = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src')!;
  afterEach(() => {
    Object.defineProperty(HTMLImageElement.prototype, 'src', imageSrc);
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('측정 ID가 없으면 아무것도 하지 않는다', async () => {
    const ga = await load('');
    ga.trackPageView();
    expect(ga.isAnalyticsEnabled()).toBe(false);
    expect(window.dataLayer).toBeUndefined();
    expect(window.fetch).toBe(sent);
  });

  it('첫 화면 — 동의 기본값 · 가린 주소를 먼저 주고 page_view 한 번', async () => {
    const ga = await load();
    ga.trackPageView();
    ga.trackPageView();
    expect(commands().map((c) => c[0])).toEqual(['consent', 'set', 'js', 'config', 'event']);
    expect(commands()[0]![2]).toMatchObject({ ad_storage: 'denied', analytics_storage: 'granted' });
    expect(lastSet()).toEqual({
      page_location: 'https://dudoong.com/gifts?utm_source=insta',
      page_referrer: '',
      page_title: '선물 받기',
    });
    expect(commands()[3]![2]).toEqual({
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    });
  });

  it('화면을 옮기면 한 번 더, 앞 화면(가린 것)이 referrer다. 쿼리만 바뀌면 보내지 않는다', async () => {
    const ga = await load();
    ga.trackPageView();
    window.history.pushState(null, '', '/orders/uuid-1?created=1');
    ga.trackPageView();
    window.history.replaceState(null, '', '/orders/uuid-1');
    ga.trackPageView();
    expect(pageViews()).toBe(2);
    expect(lastSet()).toEqual({
      page_location: 'https://dudoong.com/orders/detail',
      page_referrer: 'https://dudoong.com/gifts',
      page_title: '주문 상세',
    });
    window.history.pushState(null, '', '/gifts/tok-1');
    ga.trackPageView();
    expect(pageViews()).toBe(3);
  });

  it('주소에서 토큰만 지우는 것은 새 화면이 아니다', async () => {
    window.history.replaceState(null, '', '/host-invitations/tok-1');
    const ga = await load();
    ga.trackPageView();
    window.history.replaceState(null, '', '/host-invitations');
    ga.trackPageView();
    expect(pageViews()).toBe(1);
  });

  it('가린 주소가 같아도 다른 주문으로 옮기면 새 화면이다', async () => {
    const { trackPageView } = await load();
    window.history.replaceState(null, '', '/orders/3f2b8c1e-aaaa');
    trackPageView();
    window.history.pushState(null, '', '/orders/3f2b8c1e-bbbb');
    trackPageView();
    trackPageView();
    expect(pageViews()).toBe(2);
    expect(JSON.stringify(window.dataLayer)).not.toContain('3f2b8c1e');
  });

  it('구글로 가는 fetch · sendBeacon만 가리고, 읽을 수 없으면 보내지 않는다', async () => {
    (await load()).trackPageView();
    await window.fetch('/api/v2/events?keyword=kim');
    expect(sent).toHaveBeenLastCalledWith('/api/v2/events?keyword=kim', undefined);

    await window.fetch(`${COLLECT}&ep.search_term=kim`, { method: 'POST', body: 'en=a&uid=1' });
    expect(sent).toHaveBeenLastCalledWith(COLLECT, { method: 'POST', body: 'en=a' });
    navigator.sendBeacon(`${COLLECT}&ep.search_term=kim`);
    expect(beacon).toHaveBeenLastCalledWith(COLLECT, null);

    sent.mockClear();
    beacon.mockClear();
    const res = await window.fetch(COLLECT, { method: 'POST', body: new Blob(['x']) });
    expect(res.status).toBe(204);
    expect(navigator.sendBeacon(COLLECT, new Blob(['x']))).toBe(true);
    expect(sent).not.toHaveBeenCalled();
    expect(beacon).not.toHaveBeenCalled();
  });

  it('이미지로 보내는 길(fetch · sendBeacon이 없을 때)도 가린다', async () => {
    (await load()).trackPageView();
    const image = new Image();
    image.src = `${COLLECT}&dl=https%3A%2F%2Fdudoong.com%2Fgifts%2Ftok-1&ep.search_term=kim`;
    expect(image.src).toBe(`${COLLECT}&dl=https%3A%2F%2Fdudoong.com%2Fgifts`);
    image.src = 'https://example.com/a.png?token=1';
    expect(image.src).toBe('https://example.com/a.png?token=1');
  });

  it('GA 수집이 아닌 구글 요청(진단 픽셀 · 광고)은 보내지 않는다', async () => {
    (await load()).trackPageView();
    sent.mockClear();
    const image = new Image();
    image.src = 'https://www.googletagmanager.com/a?id=G-UNIT&dl=secret';
    expect(image.src).toMatch(/^data:/);
    await window.fetch('https://stats.g.doubleclick.net/g/collect?v=2');
    await window.fetch('https://www.google.com/ccm/collect?dl=secret');
    expect(sent).not.toHaveBeenCalled();
  });

  it('fetch · sendBeacon이 없는 브라우저에서도 던지지 않는다', async () => {
    vi.stubGlobal('fetch', undefined);
    Object.defineProperty(navigator, 'sendBeacon', { value: undefined, configurable: true });
    (await load()).trackPageView();
    expect(pageViews()).toBe(1);
  });

  it('이벤트는 그 화면의 page_view 뒤에 나간다 — 화면 effect가 먼저 돌아도', async () => {
    (await load()).trackEvent('create_host', {});
    expect(eventNames()).toEqual(['page_view', 'create_host']);
  });

  it('화면 이벤트는 page_view 하나에 한 번 — 다시 그리기 · 쿼리 변경은 세지 않고, 다시 들어오면 센다', async () => {
    const { trackOncePerScreen, trackPageView } = await load();
    const view = () =>
      trackOncePerScreen('view_item', {
        items: [{ item_id: '1' }],
        event_status: 'upcoming',
        ticketing: 'yes',
      });
    const go = (path: string) => window.history.pushState(null, '', path);
    go('/events/1');
    view();
    view();
    go('/events/1?tab=info');
    view();
    expect(eventNames()).toEqual(['page_view', 'view_item']);
    go('/events');
    trackPageView();
    go('/events/1');
    view();
    expect(eventNames().filter((n) => n === 'view_item')).toHaveLength(2);
  });

  it('여러 번 눌러도 값마다 한 번(kind)', async () => {
    const { trackOncePerScreen } = await load();
    const open = (method: 'auto' | 'button') => trackOncePerScreen('open_toss', { method }, method);
    open('auto');
    open('button');
    open('button');
    expect(eventNames()).toEqual(['page_view', 'open_toss', 'open_toss']);
  });

  it('탭에 한 번 — 새로고침해도 다시 보내지 않고, 잊으면 다시 보낸다', async () => {
    const start = async () => {
      const ga = await load();
      ga.trackOncePerTab('sign_up_start', { method: 'kakao' });
      return ga;
    };
    await start();
    await start();
    expect(eventNames().filter((n) => n === 'sign_up_start')).toHaveLength(1);
    (await load()).forgetOncePerTab('sign_up_start');
    await start();
    expect(eventNames().filter((n) => n === 'sign_up_start')).toHaveLength(2);
    sessionStorage.clear();
  });

  it('하드 이동 직전 이벤트는 다음 화면이 page_view 뒤에 한 번 보낸다', async () => {
    (await load()).trackAfterReload('login', { method: 'kakao' });
    expect(eventNames()).toEqual([]);
    (await load()).trackPageView();
    expect(eventNames()).toEqual(['page_view', 'login']);
    delete window.dataLayer;
    (await load()).trackPageView();
    expect(eventNames()).toEqual(['page_view']);
  });

  it('탭 저장소를 못 쓰면 바로 보낸다', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
      throw new DOMException('denied');
    });
    (await load()).trackAfterReload('login', { method: 'kakao' });
    expect(eventNames()).toEqual(['page_view', 'login']);
  });

  it('측정 ID가 없으면 이벤트도 보내지 않고 저장하지 않는다', async () => {
    const { trackEvent, trackOncePerScreen, trackAfterReload } = await load('');
    trackEvent('create_host', {});
    trackOncePerScreen('search', {});
    trackAfterReload('login', { method: 'kakao' });
    expect(window.dataLayer).toBeUndefined();
    expect(sessionStorage.length).toBe(0);
  });

  it('gtag가 던져도 화면으로 번지지 않는다', async () => {
    const ga = await load();
    window.dataLayer = {
      push: () => {
        throw new Error('blocked');
      },
    } as unknown as unknown[];
    expect(() => ga.trackPageView()).not.toThrow();
  });
});
