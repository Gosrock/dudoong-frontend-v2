import { FollowingHostsView } from '@/features/audience/mypage/FollowingHostsView';
import { AudienceSubHeader } from '@/features/audience/shell/AudienceSubHeader';

/** 관심 호스트(P9, 보호). GM-4 + 해제 PH-13 DELETE. 조회는 브라우저에서 */
export default function FollowingHostsPage() {
  return (
    <>
      {/* 머리 제목은 Ready `1175:20346`대로 붙여 쓴 "관심호스트"(드로어 · 아바타 메뉴 항목은 "관심 호스트" 그대로 — Figma 각 프레임대로) */}
      <AudienceSubHeader title="관심호스트" />
      <FollowingHostsView />
    </>
  );
}
