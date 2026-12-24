import { getKakaoLoginLink } from '@/api/auth/calls';

const KAKAO_AUTH_ORIGIN = 'https://kauth.kakao.com';

/**
 * 서버에서 카카오 인가 주소를 받아 도메인을 확인한다(보안 전수 검토 I3) — 카카오가 아니면 throw해 이동하지 않는다.
 * 우리 출처도 받는다: 가짜 백엔드(e2e · dev:mock)의 인증 화면이 같은 출처에 있다.
 */
export async function getCheckedKakaoLink(): Promise<string> {
  const link = await getKakaoLoginLink();
  const { origin } = new URL(link);
  if (origin !== KAKAO_AUTH_ORIGIN && origin !== window.location.origin) {
    throw new Error('kakao link is not a kakao URL');
  }
  return link;
}
