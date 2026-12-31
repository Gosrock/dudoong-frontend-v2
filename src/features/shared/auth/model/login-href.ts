import { safeRedirect } from '@/utils/redirect';

import { EXPIRED_NOTICE_PARAM, type ExpiredNotice } from './expired-notice';

/** 로그인 화면 주소(게이트, 익명 사용자의 사용자별 버튼). 돌아올 곳이 로그인 화면 자체면 붙이지 않는다 */
export function loginHref(returnTo?: string | null) {
  const to = safeRedirect(returnTo, '');
  return to && to !== '/' ? `/login?redirect=${encodeURIComponent(to)}` : '/login';
}

/** 세션 만료 안내 화면 주소. `handleSessionLost`만 보낸다(게이트는 보내지 않는다). `notice`는 더할 안내의 코드(#783) */
export function expiredHref(returnTo?: string | null, notice?: ExpiredNotice) {
  const to = safeRedirect(returnTo, '');
  const query = [
    to && to !== '/' ? `redirect=${encodeURIComponent(to)}` : '',
    notice ? `${EXPIRED_NOTICE_PARAM}=${notice}` : '',
  ].filter(Boolean);
  return query.length > 0 ? `/login/expired?${query.join('&')}` : '/login/expired';
}
