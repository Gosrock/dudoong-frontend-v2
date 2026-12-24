import { afterEach, describe, expect, it } from 'vitest';

import {
  dropInviteTokenOutsideLogin,
  keepInviteTokenForLogin,
  takeInviteToken,
} from './invite-token';

const TOKEN = 'invite-token-1234';
afterEach(() => sessionStorage.clear());

describe('로그인을 그만둔 초대 토큰(보안 I6)', () => {
  it.each([
    ['/host-invitations', ''],
    ['/login', '?redirect=%2Fhost-invitations'],
    ['/login/expired', '?redirect=%2Fhost-invitations'],
    ['/kakao/callback', '?code=c&state=s'],
  ])('로그인 길(%s%s)에서는 남긴다', (pathname, search) => {
    keepInviteTokenForLogin(TOKEN);
    dropInviteTokenOutsideLogin(pathname, search);
    expect(takeInviteToken()).toBe(TOKEN);
  });

  it.each([
    ['/', ''],
    ['/events/101', ''],
    ['/login', ''],
    ['/login', '?redirect=%2Forders'],
    ['/host-invitations-other', ''],
  ])('다른 화면(%s%s)으로 가면 지운다', (pathname, search) => {
    keepInviteTokenForLogin(TOKEN);
    dropInviteTokenOutsideLogin(pathname, search);
    expect(takeInviteToken()).toBeNull();
  });
});
