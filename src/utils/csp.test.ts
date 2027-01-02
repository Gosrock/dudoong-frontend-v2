import { describe, expect, it } from 'vitest';

import { contentSecurityPolicy, CSP_REPORT_PATH, cspHeaderName } from './csp';

const directive = (policy: string, name: string) =>
  policy
    .split('; ')
    .find((d) => d.startsWith(`${name} `))
    ?.split(' ')
    .slice(1);

describe('contentSecurityPolicy', () => {
  const prod = contentSecurityPolicy({ dev: false });

  it('외부 스크립트는 카카오 · 구글 태그 · PostHog 출처만 — jsdelivr 없음(zxing 자체 호스팅)', () => {
    expect(directive(prod, 'script-src')).toEqual([
      "'self'",
      "'unsafe-inline'",
      "'wasm-unsafe-eval'",
      'https://t1.kakaocdn.net',
      'https://dapi.kakao.com',
      'https://www.googletagmanager.com',
      'https://eu-assets.i.posthog.com',
    ]);
    expect(prod).not.toContain('jsdelivr');
  });

  it('운영에는 eval이 없고 개발에만 있다', () => {
    expect(directive(prod, 'script-src')).not.toContain("'unsafe-eval'");
    expect(directive(contentSecurityPolicy({ dev: true }), 'script-src')).toContain(
      "'unsafe-eval'",
    );
  });

  it('object · base · 폼 전송 · iframe 삽입을 막고 보고 주소를 둔다', () => {
    expect(directive(prod, 'object-src')).toEqual(["'none'"]);
    expect(directive(prod, 'base-uri')).toEqual(["'self'"]);
    expect(directive(prod, 'frame-ancestors')).toEqual(["'none'"]);
    expect(directive(prod, 'report-uri')).toEqual([CSP_REPORT_PATH]);
  });

  it('카카오톡 공유 창으로의 폼 전송만 더 연다(보안 전수 검토 — 강제하면 공유가 막혔다)', () => {
    expect(directive(prod, 'form-action')).toEqual(["'self'", 'https://sharer.kakao.com']);
  });

  it('S3 업로드는 서울 리전 버킷만, 우편번호 창은 카카오만', () => {
    expect(directive(prod, 'connect-src')).toContain('https://*.s3.ap-northeast-2.amazonaws.com');
    expect(directive(prod, 'connect-src')).not.toContain('https://*.amazonaws.com');
    expect(directive(prod, 'frame-src')).toEqual(['https://*.kakao.com']);
    expect(prod).not.toContain('daum');
  });

  it('GA 수집 출처 — 광고 출처는 열지 않는다', () => {
    expect(directive(prod, 'connect-src')).toEqual(
      expect.arrayContaining([
        'https://www.googletagmanager.com',
        'https://*.google-analytics.com',
        'https://*.google.com',
      ]),
    );
    expect(prod).not.toMatch(/doubleclick|googlesyndication/);
  });

  it('PostHog는 EU 수집 주소만', () => {
    expect(directive(prod, 'connect-src')).toContain('https://eu.i.posthog.com');
    expect(prod).not.toMatch(/\*\.posthog|us\.i\.posthog/);
  });

  it('헤더 이름 — 기본 Report-Only, 강제는 플래그로', () => {
    expect(cspHeaderName(false)).toBe('Content-Security-Policy-Report-Only');
    expect(cspHeaderName(true)).toBe('Content-Security-Policy');
  });
});
