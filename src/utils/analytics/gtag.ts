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

export const isAnalyticsEnabled = () =>
  Boolean(MEASUREMENT_ID) &&
  typeof window !== 'undefined' &&
  window.location.hostname === PRODUCTION_HOST;

export const analyticsScriptSrc = () =>
  `https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}`;

/** gtag.js는 배열이 아니라 `arguments` 객체만 명령으로 읽는다 */
const gtag: (...command: unknown[]) => void = function () {
  // eslint-disable-next-line prefer-rest-params
  (window.dataLayer ??= []).push(arguments);
};

const GOOGLE_HOST =
  /(^|\.)(google-analytics\.com|googletagmanager\.com|google\.com|doubleclick\.net|googlesyndication\.com)$/;

/** 구글로 가는 요청이면 가린 것, 읽을 수 없는 모양이면 `'drop'`, 상관없는 요청이면 `null` */
function guard(url: unknown, body: unknown): ReturnType<typeof redactHit> | 'drop' | null {
  const raw = url instanceof Request ? url.url : String(url);
  let host: string;
  try {
    host = new URL(raw, window.location.href).hostname;
  } catch {
    return null;
  }
  if (!GOOGLE_HOST.test(host)) return null;
  if (url instanceof Request || (body != null && typeof body !== 'string')) return 'drop';
  try {
    return redactHit({ url: raw, body: body ?? null }, window.location.origin);
  } catch {
    return 'drop';
  }
}

/**
 * gtag.js가 보내는 길(`fetch`, 떠날 때 `sendBeacon`)을 감싸 구글로 가는 요청만 가린다. 향상된 측정의 자동 이벤트는 우리가 준
 * `page_location`을 쓰지 않고 진짜 주소를 읽는다 — 끌 수 있는 곳은 GA 관리 화면뿐이라, 거기 설정과 상관없이 여기서 막는다.
 * 읽을 수 없으면 보내지 않는다.
 */
function installGuard() {
  const originalFetch = window.fetch;
  window.fetch = function guardedFetch(input, init) {
    const hit = guard(input, init?.body);
    if (hit === null) return originalFetch.call(window, input, init);
    if (hit === 'drop') return Promise.resolve(new Response(null, { status: 204 }));
    return originalFetch.call(window, hit.url, { ...init, body: hit.body });
  };
  const originalBeacon = navigator.sendBeacon?.bind(navigator);
  if (!originalBeacon) return;
  navigator.sendBeacon = (url, data) => {
    const hit = guard(url, data);
    if (hit === null) return originalBeacon(url, data);
    return hit === 'drop' ? true : originalBeacon(hit.url, hit.body);
  };
}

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
    if (current === location) return;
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
    gtag('event', 'page_view');
  } catch {
    // 통계 때문에 화면이 멈추지 않는다
  }
}
