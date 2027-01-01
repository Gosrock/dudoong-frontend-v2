// @vitest-environment-options { "url": "https://staging.dudoong.com/" }
import { expect, it, vi } from 'vitest';

it('스테이징 도메인에서는 측정 ID가 있어도 켜지지 않는다(운영과 같은 이미지)', async () => {
  vi.stubEnv('NEXT_PUBLIC_GA_ID', 'G-UNIT');
  const ga = await import('./gtag');
  ga.trackPageView();
  expect(ga.isAnalyticsEnabled()).toBe(false);
  expect(window.dataLayer).toBeUndefined();
  vi.unstubAllEnvs();
});
