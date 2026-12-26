'use client';

import { isSessionLost } from '@/api/errors';
import { AsyncBoundary } from '@/ui/components/AsyncBoundary/AsyncBoundary';

import { useNotificationPopoverInbox } from './model/useNotificationInbox';
import { NotificationInbox } from './NotificationInbox';

/**
 * PC 벨 팝오버 안(GUI `2615:12730` · `2633:7060`, Design Sync #721). 셸 첫 묶음에 들지 않게 `ShellBellPopover`가 벨을 누를 때 불러온다.
 * 열 때마다 새로 그린다 — 열 때마다 한 번의 방문이다(붉은 점은 다음에 열 때 사라진다)
 */
export function NotificationPopover({ onNavigate }: { onNavigate: () => void }) {
  return (
    <AsyncBoundary holdOn={isSessionLost}>
      <PopoverInbox onNavigate={onNavigate} />
    </AsyncBoundary>
  );
}

function PopoverInbox({ onNavigate }: { onNavigate: () => void }) {
  return (
    <NotificationInbox
      inbox={useNotificationPopoverInbox()}
      variant="popover"
      onNavigate={onNavigate}
    />
  );
}
