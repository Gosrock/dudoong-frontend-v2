import { MyPageView } from '@/features/audience/mypage/MyPageView';
import { AudienceSubHeader } from '@/features/audience/shell/AudienceSubHeader';

/** 마이페이지(P9, 보호) — 모바일은 "프로필 설정"(#912). 프로필(GM-1 · PM-2 · PM-3)·바로가기·로그아웃·탈퇴. 조회는 브라우저에서 — 게이트가 세션을 확정한 뒤 */
export default function MyPage() {
  return (
    <>
      <AudienceSubHeader title="프로필 설정" />
      <MyPageView />
    </>
  );
}
