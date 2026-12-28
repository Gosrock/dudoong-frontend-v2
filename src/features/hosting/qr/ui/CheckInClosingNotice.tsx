'use client';

import { useRouter } from 'next/navigation';

import { eventHref } from '@/features/hosting/shared/model/event-scope';
import { NoticeBox } from '@/features/hosting/shared/ui/NoticeBox';
import { Button } from '@/ui/components/Button/Button';

import { useCheckInClosing } from '../model/useCheckInClosing';
import * as s from './QrCheckIn.css';

/**
 * 체크인 마감 임박 안내(#769) — 모바일 `2696:7746` · `2696:7845`, PC `2696:8144` · `2696:8360`. 두 탭에 모두 보인다.
 * 알림 영역은 비어 있을 때도 두어, 새로 나타날 때 한 번 읽힌다(문구가 그대로면 매 분 다시 그려도 읽지 않는다)
 */
export function CheckInClosingNotice({ eventId }: { eventId: string }) {
  const router = useRouter();
  const closing = useCheckInClosing(eventId);
  return (
    <div role="status" className={s.closingNotice} data-testid="checkin-closing">
      {closing && (
        <NoticeBox
          icon="important"
          action={
            closing.canEditEndAt && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => router.push(eventHref(eventId, 'info'))}
              >
                종료 시각 변경
              </Button>
            )
          }
        >
          {closing.message}
        </NoticeBox>
      )}
    </div>
  );
}
