/* global window, document, location, history, fetch, navigator */
/**
 * e2e용 가짜 gtag.js. 진짜 스크립트에서 확인한 동작(2027-01-01, 운영 속성 — 수집 요청은 가로챔)만 흉내 낸다:
 * - `dataLayer`의 명령을 순서대로 처리하고, `event`는 그때까지의 `set` 값으로 보낸다
 * - 향상된 측정의 자동 이벤트는 `set` 값을 믿지 않고 진짜 주소를 읽는다 — 사이트 검색(`keyword` …) · 기록 변경 `page_view`
 *   (`dl` · `dr` 모두 원래 주소. `dt`는 혹시 모를 브라우저 제목으로) · `form_start`(`form_destination`) · 바깥 링크 `click`(`link_url` — 앱 주소 `supertoss://`도 잡힌다고 보고 엄하게)
 * - 보내는 길: `fetch` → 없으면 `sendBeacon` → 없으면 이미지
 * 여러 이벤트를 본문에 묶는 것은 `redact.test.ts`가 본다.
 */
(() => {
  const params = {};
  const send = (en, extra) => {
    const q = new URLSearchParams({
      v: '2',
      tid: 'G-E2E0000000',
      dl: params.page_location ?? location.href,
      dr: params.page_referrer ?? document.referrer,
      dt: params.page_title ?? document.title,
      en,
      ...extra,
    });
    const url = `https://www.google-analytics.com/g/collect?${q}`;
    if (window.fetch) void fetch(url, { method: 'POST' });
    else if (navigator.sendBeacon) navigator.sendBeacon(url);
    else new Image().src = url;
  };
  const run = (command) => {
    const [name, ...args] = command;
    if (name === 'set') Object.assign(params, args[0]);
    if (name === 'event') {
      const own = {};
      for (const [k, v] of Object.entries(args[1] ?? {})) {
        own[`${typeof v === 'number' ? 'epn' : 'ep'}.${k}`] =
          typeof v === 'object' ? JSON.stringify(v) : String(v);
      }
      send(args[0], own);
    }
  };
  const queue = window.dataLayer ?? [];
  const search = new URLSearchParams(location.search);
  const term = ['q', 's', 'search', 'query', 'keyword'].map((k) => search.get(k)).find(Boolean);
  queue.forEach(run);
  if (term) send('view_search_results', { 'ep.search_term': term });
  const push = queue.push.bind(queue);
  queue.push = (command) => {
    run(command);
    return push(command);
  };

  let url = location.href;
  const onHistory = () => {
    if (url === location.href) return;
    send('page_view', { dl: location.href, dr: url, dt: document.title, 'ep.auto': 'history' });
    url = location.href;
  };
  for (const method of ['pushState', 'replaceState']) {
    const original = history[method].bind(history);
    history[method] = (...args) => {
      original(...args);
      onHistory();
    };
  }
  window.addEventListener('popstate', onHistory);
  document.addEventListener('focusin', (e) => {
    if (e.target.form) send('form_start', { 'ep.form_destination': e.target.form.action });
  });
  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('a[href]');
    if (a && a.hostname !== location.hostname) send('click', { 'ep.link_url': a.href });
  });
})();
