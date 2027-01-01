'use client';

import { overlay } from 'overlay-kit';

import type { EventDetail } from '@/api/event/schema';
import {
  HOST_CONTACTS_SHEET,
  HostContactsProfile,
} from '@/features/shared/host-home/ui/HostContactsSheet';
import { ResponsiveOverlay } from '@/ui/components/BottomSheet/ResponsiveOverlay';

import { useEventContacts } from '../model/useEventContacts';

/**
 * 공연 상세 [문의하기] — 호스트 연락처(GUI `759:22611` · PC `1989:28614`). 모양은 공용 `HostContactsProfile`.
 * 연 동안만 `useEventContacts`가 로그인 사용자의 원문을 읽는다(A안 — 익명은 요청 없이 가린 값).
 */
export function openEventContacts(eventId: string, host: EventDetail['host']) {
  overlay.open(({ isOpen, close, unmount }) => (
    <ResponsiveOverlay
      {...HOST_CONTACTS_SHEET}
      open={isOpen}
      onOpenChange={(o) => !o && close()}
      onExited={unmount}
    >
      <EventContactsBody eventId={eventId} host={host} open={isOpen} />
    </ResponsiveOverlay>
  ));
}

function EventContactsBody({
  eventId,
  host,
  open,
}: {
  eventId: string;
  host: EventDetail['host'];
  open: boolean;
}) {
  return <HostContactsProfile host={host} contacts={useEventContacts(eventId, { open })} />;
}
