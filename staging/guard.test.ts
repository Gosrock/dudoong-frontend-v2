import { describe, expect, it } from 'vitest';

import { assertStagingOrigin, assertTestMember, redactSecrets } from './guard';
import { DEFAULT_MEMBERS, describeMembers, resolveMembers } from './members';

describe('assertTestMember', () => {
  it.each([85, 100, 144])('%i번은 통과', (n) => expect(assertTestMember(n)).toBe(n));
  it.each([0, 84, 145, 88.5, Number.NaN, 1])('%s번은 던진다', (n) => {
    expect(() => assertTestMember(n)).toThrow(/85~144/);
  });
});

describe('assertStagingOrigin', () => {
  it('스테이징이면 origin을 돌려준다', () => {
    expect(assertStagingOrigin('https://staging.dudoong.com/hosting')).toBe(
      'https://staging.dudoong.com',
    );
  });
  it.each([
    'https://dudoong.com',
    'https://www.dudoong.com',
    'http://staging.dudoong.com',
    'http://127.0.0.1:4100',
    'https://staging.dudoong.com.evil.com',
  ])('%s는 던진다', (u) => expect(() => assertStagingOrigin(u)).toThrow(/스테이징/));
  it.each([undefined, '', 'nope'])('주소가 아니면(%s) 던진다', (u) => {
    expect(() => assertStagingOrigin(u)).toThrow();
  });
});

describe('resolveMembers', () => {
  it('덮을 것이 없으면 기본값', () => {
    expect(resolveMembers(undefined)).toEqual(DEFAULT_MEMBERS);
    expect(describeMembers(resolveMembers(''))).toBe('A=85 · B=86 · C=90 · D=91');
  });
  it('쉼표 · 여러 인자 · 소문자 역할을 받는다', () => {
    expect(resolveMembers('a=87, C=92')).toMatchObject({ A: 87, C: 92, B: 86, D: 91 });
    expect(resolveMembers(['B=100', 'D=101'])).toMatchObject({ B: 100, D: 101 });
  });
  it('범위 밖 번호는 던진다', () => {
    expect(() => resolveMembers('A=12')).toThrow(/85~144/);
  });
  it('같은 번호를 두 역할에 쓰면 던진다', () => {
    expect(() => resolveMembers('C=85')).toThrow(/두 역할/);
  });
  it('모르는 역할 · 형식 오류는 던진다', () => {
    expect(() => resolveMembers('Z=90')).toThrow(/모르는 역할/);
    expect(() => resolveMembers('A:90')).toThrow(/형식/);
  });
});

describe('redactSecrets', () => {
  it('쿠키 · 인증 헤더 줄을 지운다', () => {
    const log =
      'apiRequestContext.get: Timeout\n  - → GET /x\n    - cookie: accessToken=abc; refreshToken=def\n    - Authorization: Bearer xyz\n    - accept: */*';
    const out = redactSecrets(log);
    expect(out).not.toMatch(/abc|def|xyz/);
    expect(out).toContain('accept: */*');
  });
  it('JWT 모양과 토큰 쿼리 값을 가린다', () => {
    expect(redactSecrets('t=eyJhbGciOiJIUzM4NCJ9.eyJzdWIiOiIxOSJ9.sig-_123 끝')).toBe(
      't=[가림] 끝',
    );
    expect(redactSecrets('"accessToken=abc.def"')).toBe('"accessToken=[가림]"');
  });
  it('평범한 글은 그대로', () => {
    expect(redactSecrets('공연 134 취소 — 남은 주문 0')).toBe('공연 134 취소 — 남은 주문 0');
  });
});
