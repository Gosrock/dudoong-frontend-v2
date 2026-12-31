'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { useCreateHost } from '@/features/hosting/shared/model/useCreateHost';
import { HOSTING_HOME_HOSTS_HREF } from '@/features/hosting/shared/routes';
import { CreateHostForm } from '@/features/hosting/shared/ui/CreateHostForm';
import * as frame from '@/features/hosting/shared/ui/CreatePageFrame.css';
import { useLeaveGuard } from '@/features/hosting/shared/ui/EditorParts';
import { SHELL_IMMERSIVE_ATTR } from '@/features/shared/shell/shell.css';
import { Header } from '@/ui/components/Header/Header';
import { useActivityMarker } from '@/ui/hooks/useActivityMarker';

import * as s from './CreateHostView.css';

/**
 * `/hosting/new/hosts` 호스트 만들기(plan P10a V) — 모바일 **GUI 근거** `61:3484`(공연준비_홈_새 호스트 만들기_모바일, Design Sync #427).
 * 셸 로고 헤더 없이 DS Top app bar `no title`(← 만 — 공연준비 홈 호스트 탭으로) → 폼(`CreateHostForm` — 간편 공연 만들기와 같이 쓴다).
 * CTA는 "완료"(Design Sync #494 — 옛 "만들기" Q19), 만든 뒤 공연준비 홈 호스트 탭 + 토스트.
 * PC는 GUI `2331:55316` · `2332:4048`(Design Sync #513) — 셸 상단 바 아래 가운데 960 · 안쪽 24 · 칸 520 · 아래 바 [완료] md 342.
 */
export function CreateHostView() {
  // 다시 들어오면 새 폼(뒤로 · 앞으로 가기는 이어서) — patterns §6 `bfcacheId`
  const { bfcacheId } = useRouter();
  return <CreateHost key={bfcacheId} />;
}

function CreateHost() {
  const host = useCreateHost();
  useLeaveGuard(host.unsaved);
  return (
    <main className={`${s.page} ${frame.page}`}>
      <CreateHostHeader />
      <CreateHostForm host={host} submitLabel="완료" titleAs="h1" desktopButton="md" />
    </main>
  );
}

/** 모바일 맨 위 ←(DS Top app bar `no title` `2260:55942`). 셸 로고 헤더는 숨긴다(`SHELL_IMMERSIVE_ATTR` — Ready 프레임에 로고 헤더가 없다) */
function CreateHostHeader() {
  const ref = useActivityMarker<HTMLDivElement>();
  return (
    <div ref={ref} className={s.headerRow} {...{ [SHELL_IMMERSIVE_ATTR]: '' }}>
      <Header backHref={HOSTING_HOME_HOSTS_HREF} backLabel="공연준비 홈으로" linkAs={Link} />
    </div>
  );
}
