import { isProductionHost } from './gtag';
import { analyticsPage } from './routes';

/**
 * 히트맵(PostHog, `.claude/docs/heatmap.md`). **PostHog를 만지는 곳은 이 파일뿐이다.**
 *
 * - 프로젝트 키(`NEXT_PUBLIC_POSTHOG_KEY`)가 있고 **운영 도메인일 때만**, 공개 화면 네 곳에서만 켠다
 * - 나가는 것은 누른 자리 · 마우스 자리 · 스크롤 깊이와 가린 주소뿐이다. 화면의 글자 · 입력값 · 링크 · 제목은 보내지 않는다
 * - 쿠키 · 브라우저 저장소를 쓰지 않고, 회원과 잇지 않는다(`identify`를 부르지 않는다)
 * - **처리방침을 시행하기 전에는 키를 넣지 않는다**(백엔드 답 2027-01-02)
 */

const PROJECT_KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY;

/**
 * 판을 올리면 셋을 함께 바꾼다: 이 번호, 아래 해시(`…/static/<판>/integrity.json`), `e2e/support/posthog-<판>.js.gz`.
 * 그리고 `e2e/heatmap.spec.ts`로 나가는 값을 다시 본다. `no-external`은 녹화 · 설문 · 툴바를 더 받아 오지 못하는 판이다.
 */
export const HEATMAP_SCRIPT = {
  src: 'https://eu-assets.i.posthog.com/static/1.469.0/array.no-external.js',
  integrity: 'sha384-W3xqDrsZex5mvN0nl1Hd5wbf2pjs188YZU5g1AdCZ+Ko99N2ZpyH1kb238c21DtC',
};

type HeatmapEvent = {
  uuid: string;
  event: string;
  timestamp?: Date;
  properties: Record<string, unknown>;
};

type Point = { x: number; y: number; target_fixed: boolean; type: string };

declare global {
  interface Window {
    posthog?: { init: (key: string, config: Record<string, unknown>) => unknown };
  }
}

const PUBLIC_PAGE = /^\/(events(\/\d+)?|hosts\/\d+)?$/;

/** 히트맵을 그리는 화면이면 보낼 경로, 아니면 `null` — 공연홈 · 공연 목록 · 공연 상세(티켓 선택 포함) · 호스트 홈 */
export function heatmapPath(pathname: string): string | null {
  const { path } = analyticsPage(pathname);
  return PUBLIC_PAGE.test(path) ? path : null;
}

export const isHeatmapEnabled = () => Boolean(PROJECT_KEY) && isProductionHost();

/** 그대로 보내는 값. 여기 없는 것은 나가지 않는다 — 새 판이 값을 더 모아도 마찬가지다 */
const KEPT = [
  'token',
  'distinct_id',
  '$session_id',
  '$insert_id',
  '$time',
  '$lib',
  '$lib_version',
  '$process_person_profile',
  '$viewport_width',
  '$viewport_height',
];

/** 앞 화면의 스크롤 깊이. 앞 화면도 공개 화면일 때만 보낸다 */
const SCROLL = [
  '$prev_pageview_max_scroll',
  '$prev_pageview_max_scroll_percentage',
  '$prev_pageview_max_content',
  '$prev_pageview_max_content_percentage',
];

/** 주소 → 쿼리 없이 가린 주소. 히트맵을 그리는 화면이 아니면 `null` */
function publicUrl(raw: unknown): string | null {
  const url = new URL(String(raw));
  const path = heatmapPath(url.pathname);
  return path && `${url.origin}${path}`;
}

/** 나가기 직전의 이벤트를 보낼 값만으로 다시 만든다. 보낼 것이 없으면 `null`(버림). 던져도 PostHog가 버린다 */
export function redactHeatmapEvent(event: HeatmapEvent): HeatmapEvent | null {
  const from = event.properties;
  const properties: Record<string, unknown> = { $geoip_disable: true };
  for (const key of KEPT) if (from[key] !== undefined) properties[key] = from[key];

  if (event.event === '$$heatmap') {
    const points: Record<string, Point[]> = {};
    for (const [raw, list] of Object.entries(from.$heatmap_data as Record<string, Point[]>)) {
      const url = publicUrl(raw);
      if (!url) continue;
      (points[url] ??= []).push(
        ...list.map(({ x, y, target_fixed, type }) => ({ x, y, target_fixed, type })),
      );
    }
    if (Object.keys(points).length === 0) return null;
    properties.$heatmap_data = points;
  } else if (event.event === '$pageview' || event.event === '$pageleave') {
    const url = publicUrl(from.$current_url);
    if (!url) return null;
    properties.$current_url = url;
    const previous = from.$prev_pageview_pathname;
    const path = typeof previous === 'string' ? heatmapPath(previous) : null;
    if (path) {
      properties.$prev_pageview_pathname = path;
      for (const key of SCROLL) if (from[key] !== undefined) properties[key] = from[key];
    }
  } else {
    return null;
  }
  return { uuid: event.uuid, event: event.event, timestamp: event.timestamp, properties };
}

/** 스크립트가 온 뒤 한 번 */
export function startHeatmap() {
  if (!isHeatmapEnabled()) return;
  try {
    window.posthog?.init(PROJECT_KEY!, {
      api_host: 'https://eu.i.posthog.com',
      before_send: redactHeatmapEvent,
      capture_heatmaps: true,
      capture_pageview: 'history_change',
      capture_pageleave: true,
      // `/flags`는 `before_send`를 거치지 않고 첫 주소를 그대로 보낸다. 끄면 관리 화면에서 녹화 등을 켜도 따르지 않는다
      advanced_disable_flags: true,
      autocapture: false,
      capture_dead_clicks: false,
      capture_exceptions: false,
      capture_performance: false,
      disable_session_recording: true,
      disable_surveys: true,
      disable_external_dependency_loading: true,
      persistence: 'memory',
      person_profiles: 'never',
      save_referrer: false,
      save_campaign_params: false,
      // 주소에 `__posthog_debug=true`를 붙여도 켜지지 않게 — 켜지면 localStorage에 쓴다
      debug: false,
      // 브라우저의 추적 거부(DNT · GPC)를 켠 사람은 모으지 않는다
      respect_dnt: true,
    });
  } catch {
    // 통계 때문에 화면이 멈추지 않는다
  }
}
