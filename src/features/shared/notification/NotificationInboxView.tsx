'use client';

import { useRouter } from 'next/navigation';

import { isSessionLost } from '@/api/errors';
import { AsyncBoundary } from '@/ui/components/AsyncBoundary/AsyncBoundary';
import { ScrollTopButton } from '@/ui/components/ScrollTopButton/ScrollTopButton';
import { useMediaQueries } from '@/ui/hooks/useMediaQueries';
import { Txt } from '@/ui/primitives/Txt';

import { useNotificationInbox } from './model/useNotificationInbox';
import { NotificationInbox } from './NotificationInbox';
import * as s from './NotificationInboxView.css';

/**
 * 알림함(`/mypage/notifications`) — GUI 관객 창 `1047:4070` · 호스트 창 `2025:1471`(모바일 390, 2026-12-27 카드형 #718 · #719) ·
 * 빈 상태 `2370:1544`. 모바일 · 드로어의 벨과 로그인 뒤 돌아오는 길이 여기로 온다.
 * PC는 벨이 팝오버를 연다(#721 — `NotificationPopover`). 이 주소로 바로 들어오면 카드 2열 화면을 그린다 — 1440 · 1024 프레임이 모두
 * 팝오버로 바뀌어 이 화면의 시안은 없다(🤖 — 옛 2열 틀에 새 카드, design-requests Q337).
 */
export function NotificationInboxView() {
  // 다시 들어오면 새 방문 — 앞 방문의 붉은 점을 이어 보이지 않는다. 뒤로 · 앞으로 가기는 같은 방문(patterns §6 `bfcacheId`)
  const { bfcacheId } = useRouter();
  return (
    <main className={s.page}>
      {/* PC 제목(Heading/lg-emphasized 24, 옛 gui `2394:2172` #551). 모바일은 하위 헤더가 제목이라 숨김 */}
      <Txt as="h1" typography="headingLgEmphasized" className={s.title}>
        알림함
      </Txt>
      <AsyncBoundary holdOn={isSessionLost}>
        <InboxPage key={bfcacheId} />
      </AsyncBoundary>
    </main>
  );
}

function InboxPage() {
  const inbox = useNotificationInbox();
  const viewport = useMediaQueries();
  return (
    <>
      <NotificationInbox inbox={inbox} variant="page" />
      {/* 맨 위로 — PC에만(#551 · #556), 모바일 프레임에는 없다. 모바일에서 CSS로만 숨기면 `data-fab`가 남아 토스트를 위로 올리므로(Toast I-h2) 마운트 뒤 PC일 때만 그린다 */}
      {viewport === 'desktop' && <ScrollTopButton className={s.scrollTop} />}
    </>
  );
}
