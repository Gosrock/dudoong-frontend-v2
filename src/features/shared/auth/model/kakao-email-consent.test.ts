import { describe, expect, it } from 'vitest';

import { KAKAO_EMAIL_CONSENT_SCOPE, withEmailConsentScope } from './kakao-email-consent';

describe('카카오 이메일 재동의 링크(#444 — USER_400_9)', () => {
  it('서버 링크에 scope=openid,account_email을 단다 — 다른 값은 그대로', () => {
    const to = new URL(
      withEmailConsentScope(
        'https://kauth.kakao.com/oauth/authorize?client_id=k&redirect_uri=https%3A%2F%2Fdudoong.com%2Fkakao%2Fcallback&response_type=code&state=s1',
      ),
    );
    expect(to.origin + to.pathname).toBe('https://kauth.kakao.com/oauth/authorize');
    expect(Object.fromEntries(to.searchParams)).toEqual({
      client_id: 'k',
      redirect_uri: 'https://dudoong.com/kakao/callback',
      response_type: 'code',
      state: 's1',
      scope: KAKAO_EMAIL_CONSENT_SCOPE,
    });
  });

  it('이미 scope가 있으면 바꾼다(id_token이 나오게 openid는 늘 들어간다)', () => {
    const to = new URL(
      withEmailConsentScope('https://kauth.kakao.com/oauth/authorize?scope=profile_nickname'),
    );
    expect(to.searchParams.getAll('scope')).toEqual(['openid,account_email']);
  });
});
