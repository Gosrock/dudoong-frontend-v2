'use client';

import { usePathname } from 'next/navigation';
import Script from 'next/script';
import { useEffect, useSyncExternalStore } from 'react';

import { analyticsScriptSrc, isAnalyticsEnabled, trackPageView } from '@/utils/analytics/gtag';

const noSubscribe = () => () => {};

/**
 * Google Analytics(이슈 #840) — 스크립트를 부르고 화면을 옮길 때마다 `page_view`를 한 번 보낸다. 켜는 조건 · 주소 가리기는
 * `src/utils/analytics`. 운영 도메인인지는 브라우저만 알아 마운트 뒤에 정한다(서버 HTML에는 없다).
 * `usePathname`을 쓰는 말단이라 layout.tsx가 자체 `<Suspense fallback={null}>`로 감싼다(patterns §6).
 */
export function Analytics() {
  const pathname = usePathname();
  const enabled = useSyncExternalStore(noSubscribe, isAnalyticsEnabled, () => false);
  useEffect(() => trackPageView(), [pathname]);
  return enabled ? <Script src={analyticsScriptSrc()} strategy="afterInteractive" /> : null;
}
