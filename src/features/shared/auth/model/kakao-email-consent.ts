import { getKakaoLoginLink } from '@/api/auth/calls';

import { browserLocation } from './browser-location';

/**
 * 카카오 이메일 제공 동의를 다시 받는 이동(Frontend #444 — Backend #991 `USER_400_9`).
 *
 * 가입은 카카오 id_token의 이메일만 저장한다(본문 `email`은 무시 — Backend #991). id_token에 이메일이 없으면 가입이 400 `USER_400_9`다.
 * 그때 로그인 링크(1 `GET /oauth/kakao/link` — `oauth_state` 쿠키도 새로 받는다)에 카카오 "추가 항목 동의 받기" `scope`를 붙여 보낸다:
 * 이미 동의를 마친 계정이라도 이메일 동의 화면이 다시 뜬다. OIDC를 쓰므로 `scope`에 `openid`를 같이 넣어야 id_token이 다시 나온다.
 * 돌아올 곳(`login-redirect`)은 처음 로그인 때 보관한 것이 그대로 남아 있다(가입·로그인을 마칠 때 지운다).
 *
 * 🤖 Claude 판단(Q311): 서버 링크에 `scope`를 덧붙인다(서버에 재동의 링크 API가 없다). 되돌리려면 `withEmailConsentScope`를 빼고
 * 링크를 그대로 쓴다(그러면 카카오가 동의 화면 없이 바로 돌려보낼 수 있다).
 */
export const KAKAO_EMAIL_CONSENT_SCOPE = 'openid,account_email';

/** 서버가 준 카카오 인가 주소에 이메일 동의 `scope`를 단다. 이미 `scope`가 있으면 바꾼다 */
export function withEmailConsentScope(link: string): string {
  const url = new URL(link);
  url.searchParams.set('scope', KAKAO_EMAIL_CONSENT_SCOPE);
  return url.toString();
}

/** 이메일 동의를 받으러 카카오로 하드 이동. 링크를 못 받으면 throw(부르는 쪽이 실패 문구를 보인다) */
export async function startKakaoEmailConsent(): Promise<void> {
  const link = await getKakaoLoginLink();
  if (!/^https?:\/\//.test(link)) throw new Error('kakao link is not an absolute URL');
  browserLocation.assign(withEmailConsentScope(link));
}
