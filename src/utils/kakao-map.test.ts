import { describe, expect, it } from 'vitest';

import { kakaoMapLinks, type MapPlace } from './kakao-map';

const place = (p: Partial<MapPlace>): MapPlace => ({
  name: '홍대 롤링홀',
  address: '서울 마포구 어울마당로 35',
  latitude: 37.5509,
  longitude: 126.9219,
  ...p,
});
const enc = encodeURIComponent;

describe('카카오맵 링크(이슈 #573)', () => {
  it('좌표가 있으면 지도보기 link/map · 길찾기 link/to(이름,위도,경도)', () => {
    expect(kakaoMapLinks(place({}))).toEqual({
      map: `https://map.kakao.com/link/map/${enc('홍대 롤링홀')},37.5509,126.9219`,
      directions: `https://map.kakao.com/link/to/${enc('홍대 롤링홀')},37.5509,126.9219`,
    });
  });

  it('이름의 쉼표 · 슬래시는 인코딩해 좌표 자리와 섞이지 않는다', () => {
    const { map } = kakaoMapLinks(place({ name: 'A/B홀, 2관' }));
    expect(map).toBe(`https://map.kakao.com/link/map/${enc('A/B홀, 2관')},37.5509,126.9219`);
    expect(new URL(map!).pathname.split(',')).toHaveLength(3);
  });

  it('이름이 없으면 "공연장"', () => {
    expect(kakaoMapLinks(place({ name: null })).map).toContain(`/map/${enc('공연장')},37.5509`);
  });

  it.each([
    ['위도 없음', { latitude: null }],
    ['경도 없음', { longitude: null }],
  ])('좌표가 다 있지 않으면(%s) 주소 검색 · 길찾기 없음', (_, patch) => {
    expect(kakaoMapLinks(place(patch))).toEqual({
      map: `https://map.kakao.com/link/search/${enc('서울 마포구 어울마당로 35')}`,
      directions: null,
    });
  });

  it('좌표 · 주소가 없으면 이름으로 검색', () => {
    expect(kakaoMapLinks(place({ latitude: null, longitude: null, address: null })).map).toBe(
      `https://map.kakao.com/link/search/${enc('홍대 롤링홀')}`,
    );
  });

  it.each([
    ['장소 없음(null)', null],
    ['값이 하나도 없음', place({ name: null, address: null, latitude: null, longitude: null })],
  ])('%s → 링크 없음', (_, p) => {
    expect(kakaoMapLinks(p)).toEqual({ map: null, directions: null });
  });
});
