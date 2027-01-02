/**
 * GA로 보낼 화면 목록(이슈 #840). 키는 `src/app`의 라우트 — 화면을 더하면 여기에도 더한다(`routes.test.ts`가 `src/app`을 훑어 막는다).
 * 목록에 없는 주소는 통째로 `/not-found`로 보낸다 — 새 토큰 주소가 생겨도 모르는 사이에 나가지 않는다.
 *
 * - `title`: 보낼 화면 이름. `document.title`은 쓰지 않는다 — 화면을 옮긴 직후에는 앞 화면 제목이고, 사람이 쓴 글이 들어갈 수 있다
 * - `path`: 토큰 · 주문 UUID가 주소에 있는 화면의 대신할 경로. 없으면 주소 그대로인데, 그때 `[…Id]` 자리는 숫자만 받는다
 */
type AnalyticsPage = { title: string; path?: string };

export const ANALYTICS_PAGES: Readonly<Record<string, AnalyticsPage>> = {
  '/': { title: '홈' },
  '/events': { title: '공연 둘러보기' },
  '/events/[eventId]': { title: '공연 상세' },
  '/events/[eventId]/checkout': { title: '주문하기' },
  '/hosts/[hostId]': { title: '호스트 홈' },
  '/hosts/[hostId]/events': { title: '호스트 공연 리스트' },
  '/notices': { title: '공지사항' },
  '/notices/[noticeId]': { title: '공지 상세' },
  '/gifts/[giftToken]': { title: '선물 받기', path: '/gifts' },
  '/check-in': { title: '셀프 체크인' },
  '/host-invitations': { title: '호스트 초대' },
  '/host-invitations/[token]': { title: '호스트 초대', path: '/host-invitations' },
  '/login': { title: '로그인' },
  '/login/expired': { title: '로그인 만료' },
  '/kakao/callback': { title: '카카오 로그인 처리' },
  '/tickets': { title: '티켓' },
  '/orders': { title: '주문내역' },
  '/orders/[orderUuid]': { title: '주문 상세', path: '/orders/detail' },
  '/mypage': { title: '마이페이지' },
  '/mypage/archive': { title: '관람 기록' },
  '/mypage/following': { title: '팔로잉' },
  '/mypage/notifications': { title: '알림' },
  '/hosting': { title: '호스팅 홈' },
  '/hosting/new/hosts': { title: '새 호스트 만들기' },
  '/hosting/new/events': { title: '새 공연 만들기' },
  '/hosting/hosts/[hostId]/members': { title: '호스트 멤버' },
  '/hosting/hosts/[hostId]/settings': { title: '호스트 설정' },
  '/hosting/notices': { title: '호스팅 공지사항' },
  '/hosting/notices/[noticeId]': { title: '호스팅 공지 상세' },
  '/hosting/events/[eventId]/dashboard': { title: '공연 대시보드' },
  '/hosting/events/[eventId]/detail': { title: '공연 상세 편집' },
  '/hosting/events/[eventId]/guests': { title: '예매자 관리' },
  '/hosting/events/[eventId]/info': { title: '공연 정보 편집' },
  '/hosting/events/[eventId]/qr': { title: '체크인' },
  '/hosting/events/[eventId]/tickets': { title: '티켓 관리' },
  '/hosting/events/[eventId]/tickets/new': { title: '새 티켓' },
  '/hosting/events/[eventId]/tickets/[ticketItemId]': { title: '티켓 편집' },
  // 정적 HTML(rewrite) — GA를 부르지 않지만 여기서 돌아오면 referrer가 된다
  '/meta/term': { title: '이용약관' },
  '/meta/privacy': { title: '개인정보 처리방침' },
};

const NOT_FOUND = { path: '/not-found', title: '찾을 수 없음' };

const matchers = Object.entries(ANALYTICS_PAGES).map(([route, page]) => ({
  ...page,
  // 대신할 경로가 있으면 그 자리는 무엇이든, 없으면 숫자 id만
  re: new RegExp(`^${route.replace(/\[\w+\]/g, page.path ? '[^/]+' : '\\d+')}$`),
}));

const TITLES = new Set([...Object.values(ANALYTICS_PAGES).map((p) => p.title), NOT_FOUND.title]);

/** 우리가 정한 화면 이름인지(브라우저 제목이 아니라) */
export const isAnalyticsTitle = (title: string) => TITLES.has(title);

/** 화면 경로 → GA로 보낼 경로와 이름. 이미 가린 경로를 다시 넣어도 같다 */
export function analyticsPage(pathname: string): { path: string; title: string } {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  const hit = matchers.find((m) => m.re.test(path) || m.path === path);
  return hit ? { path: hit.path ?? path, title: hit.title } : NOT_FOUND;
}
