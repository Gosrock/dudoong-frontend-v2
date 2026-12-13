import type { EventDetail } from '@/api/event/schema';

/**
 * 장소 지도 링크 — 카카오맵 검색(새 탭). 주소가 있으면 주소, 없으면 장소 이름으로.
 * 공연 상세 모바일 장소 › · PC [지도보기](#461) · 체크아웃 PC [지도보기](#463)가 같이 쓴다
 */
export function kakaoMapSearchHref(
  place: Pick<NonNullable<EventDetail['place']>, 'address' | 'name'>,
) {
  const q = place.address || place.name;
  return q ? `https://map.kakao.com/link/search/${encodeURIComponent(q)}` : null;
}
