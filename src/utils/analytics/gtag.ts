import type { AnalyticsEventName, AnalyticsEvents } from './events';
import { redactHit, redactLocation, redactReferrer } from './redact';
import { analyticsPage } from './routes';

/**
 * Google Analytics(GA4, 이슈 #840). **`gtag` · `dataLayer`를 만지는 곳은 이 파일뿐이다** — 화면은 여기서 내보낸 함수만 쓴다.
 *
 * - 측정 ID(`NEXT_PUBLIC_GA_ID`)가 있고 **운영 도메인일 때만** 켠다. 스테이징 이미지를 그대로 운영에 올려(`release.yml` 승격)
 *   ID만으로는 둘을 가를 수 없다. 꺼져 있으면 스크립트를 부르지 않고 함수는 아무것도 하지 않는다
 * - `page_view`는 직접 보낸다(`send_page_view: false`). GA 관리 화면의 "브라우저 기록 이벤트에 따른 페이지 변경"은 꺼야 두 번 잡히지 않는다
 * - 광고 신호 · 개인 맞춤 광고 · `user_id`는 쓰지 않는다
 * - 실패해도 화면 동작을 막지 않는다
 */

const MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_ID;
const PRODUCTION_HOST = 'dudoong.com';

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

export const isProductionHost = () =>
  typeof window !== 'undefined' && window.location.hostname === PRODUCTION_HOST;

export const isAnalyticsEnabled = () => Boolean(MEASUREMENT_ID) && isProductionHost();

export const analyticsScriptSrc = () =>
  `https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}`;

/** gtag.js는 배열이 아니라 `arguments` 객체만 명령으로 읽는다 */
const gtag: (...command: unknown[]) => void = function () {
  // eslint-disable-next-line prefer-rest-params
  (window.dataLayer ??= []).push(arguments);
};

const GOOGLE_HOST =
  /(^|\.)(google-analytics\.com|googletagmanager\.com|google\.com|doubleclick\.net|googlesyndication\.com)$/;
/** GA 수집 주소. 이 밖의 구글 요청(광고 · 진단 픽셀)은 모두 보내지 않는다 */
const COLLECT = /^https:\/\/([\w-]+\.)*(google-analytics|google)\.com\/g\/collect$/;

/** 구글로 가는 요청이면 가린 것, 보내지 않을 것이면 `'drop'`, 상관없는 요청이면 `null` */
function guard(input: unknown, body: unknown): ReturnType<typeof redactHit> | 'drop' | null {
  let url: URL;
  try {
    url = new URL(input instanceof Request ? input.url : String(input), window.location.href);
  } catch {
    return null;
  }
  if (!GOOGLE_HOST.test(url.hostname)) return null;
  // 본문을 읽을 수 없는 모양도 보내지 않는다
  if (input instanceof Request || (body != null && typeof body !== 'string')) return 'drop';
  if (!COLLECT.test(url.origin + url.pathname)) return 'drop';
  try {
    return redactHit({ url: url.href, body: body ?? null }, window.location.origin);
  } catch {
    return 'drop';
  }
}

const EMPTY_GIF = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';

/**
 * gtag.js가 보내는 길을 감싸 구글로 가는 요청만 가린다. 향상된 측정의 자동 이벤트는 우리가 준 `page_location`을 쓰지 않고 진짜
 * 주소를 읽는다 — 끌 수 있는 곳은 GA 관리 화면뿐이라, 거기 설정과 상관없이 여기서 막는다.
 *
 * 길은 셋이다(2027-01-01 진짜 스크립트로 확인): `fetch` → 없으면 `sendBeacon` → 둘 다 없거나 실패하면 `new Image().src`.
 * `XMLHttpRequest`는 있는지만 보고 보내는 데는 쓰지 않는다.
 */
function installGuard() {
  const originalFetch = window.fetch;
  if (originalFetch) {
    window.fetch = function guardedFetch(input, init) {
      const hit = guard(input, init?.body);
      if (hit === null) return originalFetch.call(window, input, init);
      if (hit === 'drop') return Promise.resolve(new Response(null, { status: 204 }));
      return originalFetch.call(window, hit.url, { ...init, body: hit.body });
    };
  }

  const originalBeacon = navigator.sendBeacon?.bind(navigator);
  if (originalBeacon) {
    navigator.sendBeacon = (url, data) => {
      const hit = guard(url, data);
      if (hit === null) return originalBeacon(url, data);
      return hit === 'drop' ? true : originalBeacon(hit.url, hit.body);
    };
  }

  const src = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
  if (src?.set) {
    const setSrc = src.set;
    Object.defineProperty(HTMLImageElement.prototype, 'src', {
      ...src,
      set(this: HTMLImageElement, value: string) {
        const hit = guard(value, null);
        setSrc.call(this, hit === null ? value : hit === 'drop' ? EMPTY_GIF : hit.url);
      },
    });
  }
}

/** 이번 화면에서 이미 보낸 것(`trackOncePerScreen`) */
const sentOnScreen = new Set<string>();
/** 마지막으로 본 진짜 경로 — 비교에만 쓰고 보내지 않는다. 가린 주소로 견주면 주문 → 다른 주문이 같은 화면이 된다 */
let seenPath: string | null = null;
/** 마지막으로 `page_view`를 보낸 화면(가린 주소). 처음이면 `null` */
let current: string | null = null;

function start() {
  installGuard();
  gtag('consent', 'default', {
    analytics_storage: 'granted',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  });
}

/**
 * 지금 화면의 `page_view`. 같은 화면이면 보내지 않는다 — 다시 부르거나, 쿼리(필터 · 탭)만 바뀌거나, 진입 직후 주소에서 토큰을
 * 지우는 것(`/host-invitations/{token}` → `/host-invitations`)은 새 화면이 아니다.
 */
export function trackPageView() {
  if (!isAnalyticsEnabled()) return;
  try {
    const { origin, pathname, href } = window.location;
    const page = analyticsPage(pathname);
    const location = `${origin}${page.path}`;
    if (pathname === seenPath) return;
    const tokenErased = current === location && pathname === page.path;
    seenPath = pathname;
    if (tokenErased) return;
    const first = current === null;
    if (first) start();
    gtag('set', {
      page_location: redactLocation(href, origin),
      page_referrer: current ?? redactReferrer(document.referrer, origin),
      page_title: page.title,
    });
    if (first) {
      gtag('js', new Date());
      gtag('config', MEASUREMENT_ID, {
        send_page_view: false,
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
      });
    }
    current = location;
    sentOnScreen.clear();
    gtag('event', 'page_view');
    if (first) sendKept();
  } catch {
    // 통계 때문에 화면이 멈추지 않는다
  }
}

/**
 * 이벤트 하나. 서버가 성공한 뒤(`useMutation` 옵션의 `onSuccess`)에 부른다 — 요청마다 한 번이고, 화면을 떠나도 돈다.
 * 실패해도 던지지 않는다.
 */
export function trackEvent<K extends AnalyticsEventName>(name: K, params: AnalyticsEvents[K]) {
  if (!isAnalyticsEnabled()) return;
  // 화면의 effect는 `Analytics`의 것보다 먼저 돈다 — 그 화면의 page_view · 주소가 앞서게 한다(같은 화면이면 아무것도 하지 않는다)
  trackPageView();
  try {
    gtag('event', name, params);
  } catch {
    // 통계 때문에 화면이 멈추지 않는다
  }
}

/**
 * `page_view` 하나에 이름마다 한 번. 다시 그리기 · StrictMode · 쿼리 변경 · 여러 번 누름에는 다시 보내지 않는다.
 * 값마다 한 번이면 `kind`로 가른다(결제 방식 등)
 */
export function trackOncePerScreen<K extends AnalyticsEventName>(
  name: K,
  params: AnalyticsEvents[K],
  kind = '',
) {
  if (!isAnalyticsEnabled()) return;
  trackPageView();
  const key = `${name}:${kind}`;
  if (sentOnScreen.has(key)) return;
  sentOnScreen.add(key);
  trackEvent(name, params);
}

const onceKey = (name: AnalyticsEventName) => `dd:analytics-once:${name}`;

/**
 * 이 탭에서 `forgetOncePerTab`을 부를 때까지 한 번 — 새로고침하거나 바깥(카카오)에 다녀와도 다시 보내지 않는다.
 * 탭 저장소를 못 쓰면 화면마다 한 번
 */
export function trackOncePerTab<K extends AnalyticsEventName>(name: K, params: AnalyticsEvents[K]) {
  if (!isAnalyticsEnabled()) return;
  try {
    if (sessionStorage.getItem(onceKey(name))) return;
    sessionStorage.setItem(onceKey(name), '1');
  } catch {
    // 아래에서 화면마다 한 번
  }
  trackOncePerScreen(name, params);
}

export function forgetOncePerTab(name: AnalyticsEventName) {
  if (!isAnalyticsEnabled()) return;
  try {
    sessionStorage.removeItem(onceKey(name));
  } catch {
    // 통계 때문에 화면이 멈추지 않는다
  }
}

const KEPT_KEY = 'dd:analytics-kept';

/**
 * 곧바로 하드 이동하는 동작(로그인 · 가입 · 탈퇴) — 다음 화면이 뜬 뒤에 보낸다. gtag.js가 아직 안 왔으면 쌓아 둔 이벤트가 이동과 함께
 * 사라진다. 탭 저장소를 못 쓰면 바로 보낸다.
 */
export function trackAfterReload<K extends AnalyticsEventName>(
  name: K,
  params: AnalyticsEvents[K],
) {
  if (!isAnalyticsEnabled()) return;
  try {
    sessionStorage.setItem(KEPT_KEY, JSON.stringify([name, params]));
  } catch {
    trackEvent(name, params);
  }
}

function sendKept() {
  const kept = sessionStorage.getItem(KEPT_KEY);
  if (!kept) return;
  sessionStorage.removeItem(KEPT_KEY);
  const [name, params] = JSON.parse(kept) as [AnalyticsEventName, object];
  gtag('event', name, params);
}
