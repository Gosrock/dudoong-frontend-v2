import { readdirSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { ANALYTICS_PAGES, analyticsPage } from './routes';

/** `src/app`의 화면 라우트 전부(그룹 폴더 이름은 주소에 없다) */
const routes = readdirSync('src/app', { recursive: true, encoding: 'utf8' })
  .filter((file) => /(^|\/)page\.tsx$/.test(file))
  .map((file) => `/${file.replace(/\(\w+\)\/|\/?page\.tsx$/g, '')}`)
  .sort();

describe('ANALYTICS_PAGES', () => {
  it('src/app의 모든 화면이 목록에 있고, 없는 화면은 목록에 없다', () => {
    const listed = Object.keys(ANALYTICS_PAGES).filter((r) => !r.startsWith('/meta/'));
    expect(listed.sort()).toEqual(routes);
  });

  it('숫자 id가 아닌 주소 자리(토큰 · UUID)에는 대신할 경로가 있다', () => {
    for (const [route, page] of Object.entries(ANALYTICS_PAGES)) {
      const secret = [...route.matchAll(/\[(\w+)\]/g)].some((m) => !m[1]!.endsWith('Id'));
      expect(Boolean(page.path), route).toBe(secret);
    }
  });
});

describe('analyticsPage', () => {
  it.each([
    ['/', '/'],
    ['/events/101', '/events/101'],
    ['/events/101/', '/events/101'],
    ['/host-invitations/tok-1', '/host-invitations'],
    ['/gifts/tok-1', '/gifts'],
    ['/orders/0190-uuid', '/orders/detail'],
    ['/hosting/events/1/tickets/new', '/hosting/events/1/tickets/new'],
    // 목록에 없거나 숫자 자리가 숫자가 아니면 경로를 남기지 않는다
    ['/gifts/tok-1/more', '/not-found'],
    ['/events/secret-token', '/not-found'],
    ['/unknown/secret', '/not-found'],
  ])('%s → %s (다시 넣어도 같다)', (raw, path) => {
    expect(analyticsPage(raw).path).toBe(path);
    expect(analyticsPage(path).path).toBe(path);
  });
});
