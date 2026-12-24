import type { Metadata } from 'next';

import { parseCheckInToken } from '@/features/audience/checkin/model/check-in-params';
import { SelfCheckInEntry } from '@/features/audience/checkin/SelfCheckInEntry';

/**
 * 관객 셀프 체크인(P8c, 로그인 필요). 공연장 QR(GQ-4 `qrPath`)이 이 주소다. `(protected)` 밖이다 — 화면이 진입 직후 주소에서
 * 토큰을 지운 뒤 게이트를 그린다(`SelfCheckInEntry`, 보안 전수 검토 L7). 비로그인이면 `/login?redirect=/check-in`으로 갔다가 돌아온다.
 * `referrer: no-referrer` — 토큰이 주소에 있는 동안 나가는 요청에도 Referer가 없다.
 */
export const metadata: Metadata = { referrer: 'no-referrer' };

export default async function CheckInPage({ searchParams }: PageProps<'/check-in'>) {
  const { token } = await searchParams;
  return <SelfCheckInEntry token={parseCheckInToken(token)} />;
}
