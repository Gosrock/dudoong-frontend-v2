import { analyticsPage, isAnalyticsTitle } from './routes';

/**
 * GA로 나가는 값 가리기(이슈 #840) — 순수 함수만.
 * 주소는 경로(`routes.ts`)와 `utm_*`만 남긴다. 토큰 · `code` · `state` · 주문 UUID · 검색어는 어디에도 남지 않는다.
 */

const UTM_KEYS = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'utm_id',
] as const;

/** 이메일이나 전화번호(`010…` · `+82…`)로 보이는 utm 값은 버린다. 날짜 · 광고 번호는 캠페인 값이라 둔다 */
const looksPersonal = (value: string) =>
  /@|(?<!\d)(?:\+?82[\s.-]*\(?0?\)?|0)1[016-9][\s.-]*\d{3,4}[\s.-]*\d{4}(?!\d)/.test(value);

/** 카카오 로그인에서 돌아온 것은 유입이 아니다 — 그대로 두면 로그인한 사람의 유입이 전부 "카카오"가 된다 */
const LOGIN_HOSTS = new Set(['kauth.kakao.com', 'accounts.kakao.com', 'logins.kakao.com']);

function parse(raw: string, base?: string): URL | null {
  try {
    return new URL(raw, base);
  } catch {
    return null;
  }
}

const isHttp = (url: URL) => url.protocol === 'https:' || url.protocol === 'http:';

/** `page_location` — 우리 주소면 가린 경로 + `utm_*`, 남의 주소면 출처만 */
export function redactLocation(raw: string, origin: string): string {
  const url = parse(raw, origin);
  if (!url || !isHttp(url)) return '';
  if (url.origin !== origin) return `${url.origin}/`;
  const utm = new URLSearchParams();
  for (const key of UTM_KEYS) {
    const value = url.searchParams.get(key);
    if (value && !looksPersonal(value)) utm.set(key, value);
  }
  const query = utm.toString();
  return `${origin}${analyticsPage(url.pathname).path}${query && `?${query}`}`;
}

/** `page_referrer` — 우리 주소면 가린 경로, 남의 주소면 출처만. 카카오 로그인은 빈 값 */
export function redactReferrer(raw: string, origin: string): string {
  const url = raw ? parse(raw) : null;
  if (!url || !isHttp(url) || LOGIN_HOSTS.has(url.hostname)) return '';
  return url.origin === origin ? `${origin}${analyticsPage(url.pathname).path}` : `${url.origin}/`;
}

/** 향상된 측정이 붙이는 값 중 아예 보내지 않는 것: 검색어 · 링크 글자 · 파일 이름, 그리고 회원 식별자 · 이메일 · 전화번호 해시 */
const DROPPED = new Set(['ep.search_term', 'ep.link_text', 'ep.file_name', 'uid', 'em']);

/** 그 줄의 주소에 맞는 화면 이름. 주소가 없거나 우리 것이 아니면 `null` */
function titleOf(location: string | null, origin: string): string | null {
  const url = location ? parse(location) : null;
  return url?.origin === origin ? analyticsPage(url.pathname).title : null;
}

function redactParams(raw: string, origin: string): string {
  const out = new URLSearchParams();
  const params = new URLSearchParams(raw);
  for (const [key, value] of params) {
    if (DROPPED.has(key)) continue;
    if (key === 'dl' || key === 'ep.page_location' || key === 'ep.form_destination') {
      out.append(key, redactLocation(value, origin));
    } else if (key === 'dr' || key === 'ep.page_referrer') {
      out.append(key, redactReferrer(value, origin));
    } else if (key === 'dt' || key === 'ep.page_title') {
      // 브라우저 제목이면 화면 이름으로 바꾼다 — 선물 · 공연 · 공지 제목에는 사람이 쓴 글이 있다
      const title = isAnalyticsTitle(value) ? value : titleOf(params.get('dl'), origin);
      if (title) out.append(key, title);
    } else if (key.startsWith('ep.') && /^\s*[a-z][a-z\d+.-]*:/i.test(value)) {
      // `link_url` 등 — 바깥 링크는 어디로 갔는지만. 경로에는 호스트의 인스타그램 아이디 같은 것이 있다.
      // 웹 주소가 아니면 통째로 뺀다 — `supertoss://`에는 계좌 · 금액, `tel:` · `mailto:`에는 연락처가 있다
      const url = parse(value);
      if (url && isHttp(url)) out.append(key, `${url.origin}/`);
    } else {
      out.append(key, value);
    }
  }
  return out.toString();
}

/**
 * GA 수집 요청 하나를 가린다. 여러 이벤트를 묶으면 본문이 줄마다 이벤트 하나다.
 * `gtag('set')`으로 준 주소를 쓰지 않는 자동 이벤트가 있어(기록 변경 `page_view` · 사이트 검색 · 폼 — 2027-01-01 운영 속성의
 * 스크립트로 확인) 마지막에 한 번 더 거른다. 본문 줄에 이벤트 이름(`en`)이 없으면 읽을 수 없는 모양이라 던진다.
 */
export function redactHit(
  hit: { url: string; body: string | null },
  origin: string,
): { url: string; body: string | null } {
  const url = new URL(hit.url);
  url.search = redactParams(url.search, origin);
  return {
    url: url.href,
    body:
      hit.body &&
      hit.body
        .split(/\r?\n/)
        .filter(Boolean)
        .map((line) => {
          if (!new URLSearchParams(line).has('en')) throw new Error('unreadable hit');
          return redactParams(line, origin);
        })
        .join('\r\n'),
  };
}
