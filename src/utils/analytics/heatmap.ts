import { isProductionHost } from './gtag';
import { redactReferrer } from './redact';
import { analyticsPage } from './routes';

/**
 * 히트맵(Microsoft Clarity, `.claude/docs/heatmap.md`). **Clarity를 만지는 곳은 이 파일뿐이다.**
 *
 * - 프로젝트 ID(`NEXT_PUBLIC_CLARITY_ID`)가 있고 **운영 도메인일 때만**, 공개 화면 네 곳에서만 켠다
 * - 공식 로더(`www.clarity.ms/tag/…`)를 쓰지 않는다. 본체를 판과 해시로 못 박아 부르고, 보내는 일은 `send`가 한다 —
 *   Clarity는 주소 경로를 가리지 못해 나가기 직전에 우리가 가린다
 * - 화면의 글자 · 이미지 · 입력값은 Clarity가 모두 가린다(`content: false`). 쿠키 · 저장소를 쓰지 않는다(`track: false`)
 * - **처리방침을 시행하기 전에는 ID를 넣지 않는다**(백엔드 답 2027-01-02)
 */

const PROJECT_ID = process.env.NEXT_PUBLIC_CLARITY_ID;

/** 판을 올리면 주소 · 해시 · `e2e/support/clarity-<판>.js.gz`를 함께 바꾸고 `e2e/heatmap.spec.ts`로 나가는 값을 다시 본다 */
export const HEATMAP_SCRIPT = {
  src: 'https://scripts.clarity.ms/0.8.78/clarity.js',
  integrity: 'sha384-+F4Me9/MZMEERlybzOIu37rTFdxURtOQFLgd5UBdXFbmMdItJRelu/auKgVus9Ns',
};

/** 공식 로더가 주는 주소는 `a`~`z.clarity.ms` 중 하나다(부하 분산). 하나로 정해 CSP도 그것만 연다 */
export const HEATMAP_UPLOAD = 'https://n.clarity.ms/collect';

type Clarity = {
  (method: 'start' | 'stop', config?: Record<string, unknown>): void;
  /** 판. 멈춘 동안에는 없다 */
  v?: string;
};

declare global {
  interface Window {
    clarity?: Clarity;
    /** 아직 lib.dom에 없다 */
    navigation?: EventTarget;
  }
}

const PUBLIC_PAGE = /^\/(events(\/\d+)?|hosts\/\d+)?$/;

/** 히트맵을 그리는 화면이면 보낼 경로, 아니면 `null` — 공연홈 · 공연 목록 · 공연 상세(티켓 선택 포함) · 호스트 홈 */
export function heatmapPath(pathname: string): string | null {
  const { path } = analyticsPage(pathname);
  return PUBLIC_PAGE.test(path) ? path : null;
}

/** 브라우저의 추적 거부(GPC · DNT) */
const optedOut = () =>
  (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl === true ||
  navigator.doNotTrack === '1';

export const isHeatmapEnabled = () => Boolean(PROJECT_ID) && isProductionHost() && !optedOut();

/**
 * 보내는 이벤트 번호(clarity-js `types/data.d.ts` `Event`). 화면 구조 · 누름 · 스크롤 · 마우스 · 크기 · 수치뿐이다.
 * 입력(27 · 42) · 선택 · 복사 · 제출 · 스크립트 에러(31) · 기록(33) · 변수(34) · 본문 추출(40) 등은 버린다
 */
const EVENTS = new Set([
  0, 1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 22, 23, 25, 26, 28, 29, 35,
  36, 44, 45, 46, 47, 51, 53,
]);
const DIMENSION = 1;
const [DISCOVER, MUTATION] = [5, 6];
const CLICK = 9;
/** 이벤트 1에서 보내는 항목(`Dimension`) — 기기 · 언어 · 시간대 · 화면. 제목 · 본문 · JSON-LD에서 읽은 것은 버린다 */
const DIMENSIONS = new Set([
  0, 1, 2, 3, 9, 15, 16, 17, 22, 23, 24, 25, 26, 28, 29, 31, 32, 34, 35, 36, 38, 41,
]);
const [REFERRER, PAGE_TITLE] = [2, 3];
/** 이벤트 9에서 비우는 자리 — 누른 것의 글자 · 링크 · 요소 id */
const CLICK_CLEARED = new Set([10, 11, 19]);

const HANGUL = /[\u1100-\u11ff\u3130-\u318f\uac00-\ud7a3]/g;
/** 다 가린 뒤에도 남아 있으면 통째로 버린다 */
const SECRET_PATH = /(\/|%2F)(gifts|host-invitations|orders)(\/|%2F)(?!detail\b)/i;

/** `<link>`의 주소는 Clarity가 가리지 않는다 — 스타일 파일만 두고 비운다(포스터 preload가 여기로 나간다) */
const LINK_URL = /^(href|imagesrcset)=(?!\/_next\/static\/).*$/s;

/** 우리 주소는 GA와 같은 목록으로 가리고 쿼리를 뗀다. 빌드 파일은 모양을 그리는 데 필요해 그대로 둔다 */
const maskPath = (path: string) =>
  path.startsWith('/_next/static/') ? path : analyticsPage(path.split(/[?#]/)[0] || '/').path;

function clean(value: unknown, origin: string): unknown {
  if (Array.isArray(value)) return value.map((item) => clean(item, origin));
  if (typeof value !== 'string') return value;
  return value
    .replace(LINK_URL, '$1=')
    .split(origin)
    .map((part, i) =>
      i === 0 ? part : origin + part.replace(/^[^\s"'()<>,]*/, (path) => maskPath(path)),
    )
    .join('')
    .replace(/^([\w:-]+=)(\/(?!\/)\S*)$/, (_, name: string, path: string) => name + maskPath(path))
    .replace(HANGUL, '•');
}

/**
 * 화면 구조(이벤트 5 · 6)에 남은 글자를 가린다. Clarity는 `<title>`의 글자를 늘 그대로 보낸다. 글자 조각은 `*T` 바로 뒤에 오고,
 * 이미 가린 것은 그 앞의 번호가 음수다. 되풀이되는 값은 앞자리를 가리키는 배열(`[3, 7]`)로 온다(clarity-js `data/token.ts`)
 */
function maskText(event: unknown[]): unknown[] {
  let id = 0;
  let idNext = true;
  let isText = false;
  return event.map((token, i) => {
    if (i < 2) return token;
    if (typeof token === 'number') {
      if (idNext) id = token;
      idNext = false;
      return token;
    }
    idNext = true;
    const masked =
      isText && id > 0 && typeof token === 'string' ? token.replace(/\S/g, '•') : token;
    isText = (Array.isArray(token) ? event[token.at(-1) as number] : token) === '*T';
    return masked;
  });
}

function cleanEvent(event: unknown[], page: { origin: string; title: string }): unknown[] {
  if (event[1] === DIMENSION) {
    const kept = event.slice(0, 2);
    for (let i = 2; i < event.length; i += 2) {
      const key = event[i] as number;
      if (!DIMENSIONS.has(key)) continue;
      const values = event[i + 1] as string[];
      kept.push(
        key,
        key === REFERRER
          ? values.map((v) => redactReferrer(v, page.origin))
          : key === PAGE_TITLE
            ? [page.title]
            : values,
      );
    }
    return kept;
  }
  if (event[1] === DISCOVER || event[1] === MUTATION) return maskText(event);
  if (event[1] === CLICK) return event.map((value, i) => (CLICK_CLEARED.has(i) ? '' : value));
  return event;
}

/** Clarity가 만든 묶음(`{ e: 머리, a: 이벤트, p: 화면 구조 }`)을 보낼 값만으로 다시 만든다. 보낼 수 없으면 `null` */
export function redactHeatmap(
  raw: string,
  origin: string,
): { body: string; path: string; last: boolean } | null {
  const { e, a, p } = JSON.parse(raw) as { e: unknown[]; a: unknown[][]; p?: unknown[][] };
  // 머리의 11번이 지금 주소, 9번이 마지막 묶음인지
  const { pathname } = new URL(String(e[11]));
  const path = heatmapPath(pathname);
  if (path === null) return null;
  const page = { origin, title: analyticsPage(pathname).title };
  // 주소 · 글자를 먼저 가리고, 이벤트마다 남은 것을 거른다
  const events = (list: unknown[][]) =>
    (clean(list, origin) as unknown[][])
      .filter((event) => EVENTS.has(event[1] as number))
      .map((event) => cleanEvent(event, page));
  const body = JSON.stringify({ e: clean(e, origin), a: events(a), ...(p && { p: events(p) }) });
  return SECRET_PATH.test(body) ? null : { body, path, last: e[9] === 1 };
}

/** React가 지금 그린 경로. 뒤로가기는 주소가 먼저 바뀌고 화면은 준비될 때까지 앞의 것이 남는다 */
let shown: string | null = null;
/** 지금 기록하는 화면. 막은 화면이면 `null` — 그동안 온 것은 보내지 않는다 */
let recording: string | null = null;
/** 서버가 그만 보내라고 했다 */
let ended = false;
let listening = false;

async function send(raw: string) {
  try {
    if (ended || recording === null) return;
    const hit = redactHeatmap(raw, window.location.origin);
    // 옮긴 뒤에 멈추면 머리에 새 주소가 적힌다 — 다른 화면의 것으로 보내지 않는다
    if (hit?.path !== recording) return;
    // 마지막 묶음은 화면을 떠나는 중이라 압축을 기다리지 않는다
    const zip = !hit.last && 'CompressionStream' in window;
    const response = await fetch(HEATMAP_UPLOAD, {
      method: 'POST',
      credentials: 'omit',
      referrerPolicy: 'origin',
      // 64KB가 넘으면 브라우저가 거절한다
      keepalive: hit.last && hit.body.length < 20_000,
      ...(zip
        ? {
            headers: { Accept: 'application/x-clarity-gzip' },
            body: await new Response(
              new Blob([hit.body]).stream().pipeThrough(new CompressionStream('gzip')),
            ).arrayBuffer(),
          }
        : { body: hit.body }),
    });
    ended =
      (response.status >= 400 && response.status < 500) || /^END/m.test(await response.text());
    if (ended) stop();
  } catch {
    // 통계 때문에 화면이 멈추지 않는다
  }
}

/** 이미 멈춰 있을 때 부르면 줄을 섰다가 다음 `start` 바로 뒤에 돈다 — 도는 중일 때만 부른다 */
function halt() {
  if (window.clarity?.v) window.clarity('stop');
}

/** 멈추면서 마지막 묶음을 `send`로 넘긴다 */
function stop() {
  halt();
  recording = null;
}

/**
 * 주소가 바뀌기 **전에** 멈춰 마지막 누름까지 그 화면의 것으로 보낸다. 쿼리만 바뀌어도 Clarity는 스스로 멈추므로, 잠시 뒤 지금
 * 화면을 보고 다시 켠다. 이 API가 없는 브라우저는 마지막 묶음과 쿼리가 바뀐 뒤의 것을 잃는다
 */
function stopBeforeLeaving(event: Event) {
  const { url } = (event as Event & { destination: { url: string } }).destination;
  if (url.split('#')[0] === window.location.href.split('#')[0]) return;
  stop();
  setTimeout(resumeHeatmap, 250);
}

/** 화면을 그린 뒤에 부른다 */
export function startHeatmap(pathname: string) {
  shown = pathname;
  resumeHeatmap();
}

/** 스크립트가 온 뒤, 쿼리가 바뀐 뒤에 부른다. 같은 화면을 기록하는 중이면 아무것도 하지 않는다 */
export function resumeHeatmap() {
  try {
    if (!isHeatmapEnabled() || ended || !window.clarity) return;
    // 주소만 바뀌고 앞 화면이 남아 있으면 켜지 않는다. 새 화면을 그리면 다시 불린다
    const path = shown === window.location.pathname ? heatmapPath(shown) : null;
    if (path === recording) return;
    // 막은 화면에서는 먼저 비워 마지막 묶음이 나가지 않게 한다
    recording = null;
    halt();
    if (path === null) return;
    if (!listening) {
      listening = true;
      window.navigation?.addEventListener('navigate', stopBeforeLeaving);
    }
    recording = path;
    window.clarity('start', {
      projectId: PROJECT_ID,
      upload: send,
      content: false,
      track: false,
      delay: 3_000,
      // 주소가 바뀌면 250ms 뒤 스스로 다시 켠다 — 막은 화면에서 켜지지 않게 사실상 끄고 우리가 켠다
      restart: 2 ** 31 - 1,
    });
  } catch {
    // 통계 때문에 화면이 멈추지 않는다
  }
}
