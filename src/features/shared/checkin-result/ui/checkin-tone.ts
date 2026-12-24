import { colors } from '@/ui/theme/colors';

import type { CheckInTone } from '../model/checkin-result';

/**
 * 체크인 결과 톤 → DS 아이콘 · 상태 색. 관객 셀프 체크인(`SelfCheckInView`)과 호스트 스캔 결과(`ScanResult` · `TicketNoCheckIn`)가
 * 같이 쓴다. 경고는 노랑 `status/warning 2`(호스트 `1362:1229` · 관객 `2488:7493`).
 */
export const CHECKIN_TONE = {
  success: { icon: 'circle-check', color: colors.statusSuccess },
  warning: { icon: 'circle-request', color: colors.statusWarning2 },
  error: { icon: 'circle-reject', color: colors.statusError },
} as const satisfies Record<CheckInTone, { icon: string; color: string }>;
