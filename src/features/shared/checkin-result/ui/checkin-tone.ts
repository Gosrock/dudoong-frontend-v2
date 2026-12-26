import { colors } from '@/ui/theme/colors';

import type { CheckInTone } from '../model/checkin-result';

/**
 * 체크인 결과 톤 → DS 아이콘 · 상태 색. 관객 셀프 체크인(`SelfCheckInView`)과 호스트 스캔 결과(`ScanResult` · `TicketNoCheckIn`)가
 * 같이 쓴다. 경고는 노랑 `status/warning 2`(호스트 `1362:1229` · 관객 `2488:7493`).
 * `icon`은 카드 · 티켓 줄의 매끈한 원(DS `ic` 세트), `heroIcon`은 셀프 체크인 맨 위 48(gui `2488:7055` · `2488:7183` · `2488:7439` —
 * DS `ic_circle-*` 세트, 손그림 원). 두 그림은 Figma에서도 다르다.
 */
export const CHECKIN_TONE = {
  success: { icon: 'circle-check', heroIcon: 'circle-check-v2', color: colors.statusSuccess },
  warning: { icon: 'circle-request', heroIcon: 'circle-request-v2', color: colors.statusWarning2 },
  error: { icon: 'circle-reject', heroIcon: 'circle-reject-v2', color: colors.statusError },
} as const satisfies Record<CheckInTone, { icon: string; heroIcon: string; color: string }>;
