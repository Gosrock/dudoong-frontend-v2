/** 장소에서 지도 링크에 쓰는 값(`Place`와 같은 모양) */
export type MapPlace = {
  name: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
};

const BASE = 'https://map.kakao.com/link';

/**
 * 카카오맵 [지도보기] 링크(이슈 #573) — 앱 키 없이 새 탭으로 연다(`rel="noopener noreferrer"`).
 * - 좌표가 있으면 `link/map/이름,위도,경도`, 없으면 `link/search/주소`(주소가 없으면 이름)
 * - 장소가 없거나(null) 좌표 · 주소 · 이름이 모두 없으면 null — 링크를 그리지 않는다
 * [길찾기](`link/to`)는 디자이너가 뺐다(Design Sync #673).
 */
export function kakaoMapLink(place: MapPlace | null): string | null {
  if (!place) return null;
  const { latitude, longitude } = place;
  if (latitude !== null && longitude !== null) {
    return `${BASE}/map/${encodeURIComponent(place.name || '공연장')},${latitude},${longitude}`;
  }
  const query = place.address || place.name;
  return query ? `${BASE}/search/${encodeURIComponent(query)}` : null;
}
