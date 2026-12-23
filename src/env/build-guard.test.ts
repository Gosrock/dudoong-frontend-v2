import { describe, expect, it } from 'vitest';

import { assertNoScanInjectionInImage } from './build-guard';

describe('배포 이미지 빌드에는 QR 판독 주입을 켤 수 없다(보안 점검 2026-12-23)', () => {
  it('GIT_SHA가 있는 빌드에서 플래그가 1이면 던진다', () => {
    expect(() =>
      assertNoScanInjectionInImage({ GIT_SHA: 'abc123', NEXT_PUBLIC_QR_SCAN_INJECTION: '1' }),
    ).toThrow(/NEXT_PUBLIC_QR_SCAN_INJECTION/);
  });

  it.each([
    ['운영 · 스테이징 이미지(플래그 없음)', { GIT_SHA: 'abc123' }],
    ['e2e · QA · dev:mock(GIT_SHA 없음)', { NEXT_PUBLIC_QR_SCAN_INJECTION: '1' }],
    ['GIT_SHA가 빈 값', { GIT_SHA: '', NEXT_PUBLIC_QR_SCAN_INJECTION: '1' }],
    ['PR 게이트', {}],
  ])('%s은 그대로 된다', (_, env) => {
    expect(() => assertNoScanInjectionInImage(env)).not.toThrow();
  });
});
