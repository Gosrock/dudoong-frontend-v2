/**
 * `path` 화면 → 로그인 → `path`로 돌아오는 길 위의 화면인지. 로그인 동안 탭 저장소에 둔 토큰(호스트 초대 · 셀프 체크인)을
 * 언제 지울지 정한다 — 길을 벗어나면 로그인을 그만둔 것이다(보안 전수 검토 I6 · L7).
 */
export function isOnLoginRoundTrip(path: string, pathname: string, search: string): boolean {
  if (pathname === path || pathname.startsWith(`${path}/`)) return true;
  if (pathname === '/kakao/callback') return true;
  return (
    (pathname === '/login' || pathname === '/login/expired') &&
    new URLSearchParams(search).get('redirect') === path
  );
}
