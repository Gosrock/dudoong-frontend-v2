'use client';

import type { ReactNode } from 'react';

import { eventManageKey } from '@/api/event/queries';
import { HostingNotFound } from '@/features/hosting/access/HostingAccessRejected';
import { HostingBoundary } from '@/features/hosting/access/HostingBoundary';
import { usePurgeOnAccessLost } from '@/features/hosting/access/model/access-lost';
import { parseEventIdParam } from '@/features/hosting/shared/model/event-scope';
import { useEventScope } from '@/features/hosting/shared/model/useEventScope';
import { EventScopeFrame } from '@/features/hosting/shared/ui/EventScopeFrame';

import { EventMobileHeader, EventSidebar, ReadOnlyNotice } from './ui/EventScopeNav';

/**
 * `/hosting/events/[eventId]/…` 공연 스코프. 3단 틀(사이드바 268 자리 + 가운데)은 P4s-V `EventScopeFrame`,
 * PC 공연 사이드바·모바일 "대시보드 ▾ / 공연명" 헤더는 P11-V `ui/EventScopeNav`(활성 메뉴는 세그먼트 말단 + 자체 Suspense). 주소의 id가 숫자가 아니면 요청 없이 공용 404,
 * 비멤버는 공용 403, 없는·지운 공연은 공용 404(호스팅 센터는 서버 조회가 없어 상태 코드는 200).
 */
export function EventScopeView({ eventId, children }: { eventId: string; children: ReactNode }) {
  const id = parseEventIdParam(eventId);
  if (id === null) {
    return (
      <main>
        <HostingNotFound />
      </main>
    );
  }
  return <EventBoundary eventId={id}>{children}</EventBoundary>;
}

function EventBoundary({ eventId, children }: { eventId: string; children: ReactNode }) {
  const onError = usePurgeOnAccessLost(eventManageKey(eventId));
  return (
    <HostingBoundary resetKeys={[eventId]} onError={onError}>
      <EventScope eventId={eventId}>{children}</EventScope>
    </HostingBoundary>
  );
}

function EventScope({ eventId, children }: { eventId: string; children: ReactNode }) {
  const scope = useEventScope(eventId);
  return (
    <EventScopeFrame sidebar={<EventSidebar scope={scope} />}>
      <EventMobileHeader scope={scope} />
      {scope.readOnlyMessage && <ReadOnlyNotice message={scope.readOnlyMessage} />}
      <main>
        <HostingBoundary resetKeys={[eventId]}>{children}</HostingBoundary>
      </main>
    </EventScopeFrame>
  );
}
