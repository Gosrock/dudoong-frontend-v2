'use client';

import { usePathname } from 'next/navigation';
import Script from 'next/script';
import { useEffect } from 'react';

import { useIsClient } from '@/ui/hooks/useIsClient';
import {
  HEATMAP_SCRIPT,
  heatmapPath,
  isHeatmapEnabled,
  resumeHeatmap,
  startHeatmap,
} from '@/utils/analytics/heatmap';

/**
 * 히트맵(Clarity) 스크립트 — 공개 화면에 처음 닿았을 때 한 번 부른다. 켜는 조건 · 보내는 값은 `src/utils/analytics/heatmap.ts`.
 * `usePathname`을 쓰는 말단이라 layout.tsx가 `<Suspense fallback={null}>`로 감싼다(patterns §6).
 */
export function Heatmap() {
  const pathname = usePathname();
  const enabled = useIsClient() && isHeatmapEnabled() && heatmapPath(pathname) !== null;
  useEffect(() => startHeatmap(pathname), [pathname]);
  return enabled ? (
    <Script
      {...HEATMAP_SCRIPT}
      crossOrigin="anonymous"
      strategy="afterInteractive"
      onReady={resumeHeatmap}
    />
  ) : null;
}
