/** 장소에서 지도 링크에 쓰는 값(`Place`와 같은 모양) */
export type MapPlace = {
  name: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
};

const BASE = 'https://map.kakao.com/link';

/**
 * 카카오맵 링크(이슈 #573) — 앱 키 없이 새 탭으로 연다(`rel="noopener noreferrer"`).
 * - 좌표가 있으면 [지도보기] `link/map/이름,위도,경도` · [길찾기] `link/to/이름,위도,경도`
 * - 좌표가 없으면 [지도보기]만 `link/search/주소`(주소가 없으면 이름). 검색으로는 길찾기를 열 수 없어 `directions`는 null
 * - 장소가 없거나(null) 좌표 · 주소 · 이름이 모두 없으면 둘 다 null — 링크를 그리지 않는다
 */
export function kakaoMapLinks(place: MapPlace | null): {
  map: string | null;
  directions: string | null;
} {
  if (!place) return { map: null, directions: null };
  const { latitude, longitude } = place;
  if (latitude !== null && longitude !== null) {
    const point = `${encodeURIComponent(place.name || '공연장')},${latitude},${longitude}`;
    return { map: `${BASE}/map/${point}`, directions: `${BASE}/to/${point}` };
  }
  const query = place.address || place.name;
  return {
    map: query ? `${BASE}/search/${encodeURIComponent(query)}` : null,
    directions: null,
  };
}
