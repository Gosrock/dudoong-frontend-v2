import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { browserLocation } from './browser-location';
import { finishLogin } from './finish-login';

const CALLBACK = '/kakao/callback?code=used-code&state=s';

beforeEach(() => {
  window.history.replaceState(null, '', CALLBACK);
  sessionStorage.setItem('dd:loginRedirect', '/orders');
});
afterEach(() => {
  vi.restoreAllMocks();
  sessionStorage.clear();
});

describe('finishLogin — 콜백 주소를 기록에 남기지 않는다', () => {
  it('가입 오버레이가 넣은 기록(ddOverlay)이 맨 위면 먼저 소비하고, 인가 코드가 든 콜백 항목 자체를 바꾼다(직접 써 보기 2026-12-19)', async () => {
    // Given: 콜백 화면에서 가입 오버레이가 열려 같은 주소로 기록 하나를 더 넣었다
    window.history.pushState({ ddOverlay: 'dd-overlay-1' }, '', window.location.href);
    const replaced: { url: string; overlayOnTop: boolean }[] = [];
    vi.spyOn(browserLocation, 'replace').mockImplementation((url) => {
      replaced.push({
        url,
        overlayOnTop: (window.history.state as { ddOverlay?: string } | null)?.ddOverlay != null,
      });
    });

    // When: 가입 성공
    finishLogin('login');

    // Then: 오버레이 항목을 뒤로 소비한 뒤(맨 위가 콜백 항목일 때) 돌아올 곳으로 바꾼다 — 뒤로가기가 콜백(쓴 코드)으로 오지 않게
    await vi.waitFor(() => expect(replaced).toHaveLength(1));
    expect(replaced[0]).toEqual({ url: '/orders', overlayOnTop: false });
  });

  it('오버레이 기록이 없으면(기존 사용자 로그인) 바로 바꾼다', () => {
    const replace = vi.spyOn(browserLocation, 'replace').mockImplementation(() => {});
    finishLogin('login');
    expect(replace).toHaveBeenCalledWith('/orders');
  });
});
