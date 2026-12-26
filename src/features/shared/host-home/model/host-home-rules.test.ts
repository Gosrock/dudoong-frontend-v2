import { describe, expect, it } from 'vitest';

import type { EventStatus } from '@/api/event/schema';
import type { HostRole } from '@/api/shared/common-schema';

import {
  contactIconsOf,
  hostContactPopupActionOf,
  hostContactTapOf,
  hostEventHref,
  hostEventsHref,
  hostManageActions,
  memberAvatarColor,
  parseHostIdParam,
} from './host-home-rules';

describe('호스트 id 주소 값', () => {
  it.each([
    ['11', '11'],
    ['011', '11'],
    ['1', '1'],
    ['0', null],
    ['-1', null],
    ['abc', null],
    ['1.5', null],
    ['', null],
    ['12345678901234567', null],
    ['9007199254740993', null],
  ])('%s → %s', (raw, expected) => {
    expect(parseHostIdParam(raw)).toBe(expected);
  });
});

describe('호스트 공연 카드 이동 대상', () => {
  it.each<[EventStatus, string]>([
    ['PREPARING', '/hosting/events/140'],
    ['OPEN', '/events/140'],
    ['CALCULATING', '/events/140'],
    ['CLOSED', '/events/140'],
    ['UNKNOWN', '/events/140'],
  ])('%s → %s', (status, href) => {
    expect(hostEventHref({ eventId: 140, status })).toBe(href);
  });
});

describe('호스트 홈 관리 버튼', () => {
  it.each<[string, HostRole | null, string[]]>([
    ['비멤버', null, []],
    ['모르는 역할', 'UNKNOWN', []],
    ['일반 멤버', 'GUEST', ['members']],
    ['매니저', 'MANAGER', ['settings', 'members', 'newEvent']],
    ['마스터', 'MASTER', ['settings', 'members', 'newEvent']],
  ])('%s → %j', (_, role, keys) => {
    expect(hostManageActions(11, role).map((a) => a.key)).toEqual(keys);
  });

  it('버튼 주소는 호스팅 센터의 설정·멤버·간편 공연 만들기다', () => {
    expect(hostManageActions('11', 'MASTER')).toEqual([
      { key: 'settings', href: '/hosting/hosts/11/settings' },
      { key: 'members', href: '/hosting/hosts/11/members' },
      { key: 'newEvent', href: '/hosting/new/events?hostId=11' },
    ]);
  });
});

describe('연락처 아이콘 줄(GUI 1481:7911 · 741:30896)', () => {
  it('4개 이하면 모두 보이고 ⋯가 없다', () => {
    expect(contactIconsOf([1, 2, 3, 4])).toEqual({ shown: [1, 2, 3, 4], more: false });
    expect(contactIconsOf([])).toEqual({ shown: [], more: false });
  });
  it('5개 이상이면 앞의 3개 + ⋯', () => {
    expect(contactIconsOf([1, 2, 3, 4, 5, 6])).toEqual({ shown: [1, 2, 3], more: true });
  });
  it('공연 리스트 주소', () => {
    expect(hostEventsHref(11)).toBe('/hosts/11/events');
  });
});

describe('연락처 아이콘 누르기 — 인스타그램(Design Sync #457)', () => {
  const insta = { type: 'INSTAGRAM', href: 'https://www.instagram.com/dudoong/', masked: false };
  it('호스트 홈은 바로 연다(#281)', () => {
    expect(hostContactTapOf(insta, false)).toBe('link');
  });
  it('공연 상세 호스트 연락처는 팝업', () => {
    expect(hostContactTapOf(insta, false, { instagramPopup: true })).toBe('popup');
    expect(hostContactTapOf(insta, true, { instagramPopup: true })).toBe('popup');
  });
  it('팝업 버튼은 [인스타그램 바로가기](새 탭)', () => {
    expect(hostContactPopupActionOf(insta)).toEqual({
      label: '인스타그램 바로가기',
      href: insta.href,
      external: true,
    });
  });
  it('주소를 못 만든 값은 [닫기]', () => {
    expect(hostContactPopupActionOf({ type: 'INSTAGRAM', href: null })).toBeNull();
  });
  it('유튜브 · 오픈채팅은 그대로 바로 연다', () => {
    const yt = { type: 'YOUTUBE', href: 'https://www.youtube.com/@dd', masked: false };
    expect(hostContactTapOf(yt, false, { instagramPopup: true })).toBe('link');
  });
});

describe('멤버 기본 캐릭터 색', () => {
  it('회원 번호로 네 색을 돌고, 같은 사람은 늘 같은 색', () => {
    expect([1, 2, 3, 4, 5].map(memberAvatarColor)).toEqual([
      'indigo',
      'orange',
      'grey',
      'teal',
      'indigo',
    ]);
  });
});
