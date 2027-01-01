import { analyticsErrorCode } from '@/utils/analytics/events';
import { trackEvent } from '@/utils/analytics/gtag';

import { getErrorCode, isSessionLost } from './errors';

/** 이미 센 에러. 한 실패가 `handleError`와 `toastError`를 차례로 지나도 같은 객체라 한 번만 센다 */
const counted = new WeakSet<object>();

/**
 * 서버 · 네트워크 실패를 사용자에게 알렸다(`error_shown`). `handleError` · `toastError` · 조회 실패 토스트가 부르고, 그 길을 거치지 않고
 * 화면이 직접 알리는 곳(가입 폼 · 주문 결과 모름 · 체크인)만 따로 부른다. 세션 상실은 세지 않는다. 서버 문구(`reason`)는 보내지 않는다
 */
export function trackErrorShown(e: unknown) {
  if (isSessionLost(e)) return;
  if (typeof e === 'object' && e !== null) {
    if (counted.has(e)) return;
    counted.add(e);
  }
  trackEvent('error_shown', { error_code: analyticsErrorCode(getErrorCode(e)) });
}
