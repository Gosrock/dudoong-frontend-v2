import { describe, expect, it } from 'vitest';

import {
  type EventManage,
  type EventStatus,
  UpdateEventSectionsRequestSchema,
} from '@/api/event/schema';
import type { HostRole } from '@/api/shared/common-schema';
import {
  canDeleteEvent,
  eventMenuOf,
  eventPublicHref,
  isHasTicketLocked,
  parseEventIdParam,
  readOnlyReasonOf,
} from '@/features/hosting/shared/model/event-scope';
import { editInRhf } from '@/features/hosting/shared/model/rhf-test';
import type { ActorRole } from '@/features/shared/permission/model/can';

import {
  basicInfoDefaultsOf,
  type BasicInfoValues,
  basicInfoValuesOf,
  changedBasicFields,
  eventContactError,
  hasBasicInfoErrors,
  isBasicInfoDirty,
  toggleTag,
  toUpdateEventBasicBody,
  validateBasicInfo,
} from './basic-info-form';
import { checklistItemsOf, checklistProgress } from './checklist';
import {
  createdEventHref,
  initialCreateEventValues,
  isCreateEventFilled,
  parsePreselectedHostId,
  parseWizardStep,
  selectableHostsOf,
  toCreateEventBody,
  validateCreateEvent,
} from './create-event-form';
import { emptyPlace, placeError, toPlaceRequest } from './place';
import { scheduleError, scheduleInputOf, toScheduleRange } from './schedule';
import {
  isEmptyContent,
  isSectionsDirty,
  sectionInputsOf,
  toUpdateSectionsBody,
  validateSections,
  withAddedSection,
  withEditedContent,
  withKeysKept,
  withMovedSection,
  withoutSection,
} from './sections-form';

const NOW = new Date('2026-10-26T03:00:00Z'); // 2026.10.26 12:00 KST

const manage = (patch: Partial<EventManage> = {}): EventManage => ({
  eventId: 140,
  hostId: 11,
  hostName: '고스락',
  myRole: 'MASTER',
  posterImageKey: null,
  posterImageUrl: null,
  name: '공연',
  startAt: '2027.03.20 18:00',
  endAt: '2027.03.20 20:00',
  runTime: 120,
  place: null,
  contacts: [],
  hasTicket: true,
  tags: [],
  status: 'PREPARING',
  displayStatus: 'PREPARING',
  dDay: null,
  openedAt: null,
  checklist: {
    isBasicFilled: false,
    isDetailFilled: false,
    hasValidTicket: false,
    ticketRequired: true,
    canOpen: false,
  },
  cancelResult: null,
  refundPolicy: null,
  ...patch,
});

describe('공연 스코프 — 메뉴 · 읽기 전용 · 잠금 · 삭제', () => {
  it('등록 전 4개(대시보드·기본 정보·상세 정보·티켓 관리), 등록 후 6개(+ 예매자 관리·QR 체크인)', () => {
    expect(eventMenuOf('140', 'PREPARING').map((m) => m.label)).toEqual([
      '대시보드',
      '기본 정보',
      '상세 정보',
      '티켓 관리',
    ]);
    for (const status of ['OPEN', 'CALCULATING', 'CLOSED'] as const) {
      expect(eventMenuOf('101', status).map((m) => m.key)).toEqual([
        'dashboard',
        'info',
        'detail',
        'tickets',
        'guests',
        'qr',
      ]);
    }
    expect(eventMenuOf('140', 'PREPARING')[1]!.href).toBe('/hosting/events/140/info');
  });

  it('"공연 페이지 보기"는 등록 후만', () => {
    expect(eventPublicHref(140, 'PREPARING')).toBeNull();
    expect(eventPublicHref(101, 'OPEN')).toBe('/events/101');
  });

  it.each<[HostRole | null, EventStatus, 'role' | 'ended' | null]>([
    ['MASTER', 'PREPARING', null],
    ['MANAGER', 'OPEN', null],
    ['GUEST', 'PREPARING', 'role'],
    ['GUEST', 'CLOSED', 'role'],
    // GE-3(G+) 성공 + myRole null = 멤버가 아닌 SUPER_ADMIN(사용자 결정 2026-10-31) — 편집할 수 있다
    [null, 'OPEN', null],
    [null, 'CLOSED', 'ended'],
    ['UNKNOWN', 'OPEN', 'role'],
    ['MASTER', 'CALCULATING', 'ended'],
    ['MANAGER', 'CLOSED', 'ended'],
    ['MASTER', 'UNKNOWN', 'ended'],
  ])('읽기 전용: %s · %s → %s', (myRole, status, expected) => {
    expect(readOnlyReasonOf({ myRole, status })).toBe(expected);
  });

  it('취소된 공연은 상태가 OPEN이어도 읽기 전용 — 일반 멤버 · 끝난 공연이면 그 이유를 먼저 말한다(#804)', () => {
    const canceledAt = '2026.10.20 10:00';
    expect(readOnlyReasonOf({ myRole: 'MASTER', status: 'OPEN', canceledAt })).toBe('canceled');
    expect(readOnlyReasonOf({ myRole: 'GUEST', status: 'OPEN', canceledAt })).toBe('role');
    expect(readOnlyReasonOf({ myRole: 'MASTER', status: 'CLOSED', canceledAt })).toBe('ended');
  });

  it.each<[EventStatus, boolean]>([
    ['PREPARING', false],
    ['OPEN', true],
    ['CALCULATING', true],
    ['CLOSED', true],
  ])('티켓 여부 잠금: %s → %s', (status, locked) => {
    expect(isHasTicketLocked(status)).toBe(locked);
  });

  it.each<[EventStatus, ActorRole | null, boolean]>([
    ['PREPARING', 'MASTER', true],
    ['PREPARING', 'MANAGER', true],
    ['PREPARING', 'GUEST', false],
    ['PREPARING', null, false],
    ['PREPARING', 'SUPER_ADMIN', true],
    ['OPEN', 'MASTER', false],
    ['CLOSED', 'MANAGER', false],
  ])('삭제(카드 ⋮): %s · %s → %s', (status, myRole, expected) => {
    expect(canDeleteEvent({ status, myRole })).toBe(expected);
  });

  it.each([
    ['140', '140'],
    ['abc', null],
    ['1.5', null],
    ['', null],
    ['99999999999999999999', null],
  ])('주소 id %s → %s', (raw, expected) => {
    expect(parseEventIdParam(raw)).toBe(expected);
  });
});

describe('일정 — 날짜 1칸 + 시작·종료 시각, 종료 ≤ 시작이면 다음 날', () => {
  it.each([
    [
      { date: '2027-03-20', startTime: '18:00', endTime: '20:00' },
      '2027.03.20 18:00',
      '2027.03.20 20:00',
      false,
    ],
    [
      { date: '2027-03-20', startTime: '22:00', endTime: '01:30' },
      '2027.03.20 22:00',
      '2027.03.21 01:30',
      true,
    ],
    [
      { date: '2027-03-20', startTime: '18:00', endTime: '18:00' },
      '2027.03.20 18:00',
      '2027.03.21 18:00',
      true,
    ],
    // 달·해 넘김
    [
      { date: '2027-12-31', startTime: '23:00', endTime: '00:30' },
      '2027.12.31 23:00',
      '2028.01.01 00:30',
      true,
    ],
    [
      { date: '2028-02-28', startTime: '23:00', endTime: '01:00' },
      '2028.02.28 23:00',
      '2028.02.29 01:00',
      true,
    ],
  ])('%o → %s ~ %s(다음 날 %s)', (input, startAt, endAt, overnight) => {
    expect(toScheduleRange(input)).toEqual({ startAt, endAt, overnight });
  });

  it.each([
    [{ date: '', startTime: '18:00', endTime: '20:00' }],
    [{ date: '2027-02-30', startTime: '18:00', endTime: '20:00' }],
    [{ date: '2027-03-20', startTime: '24:00', endTime: '20:00' }],
    [{ date: '2027-03-20', startTime: '18:00', endTime: '' }],
  ])('칸이 비었거나 틀리면 null — %o', (input) => {
    expect(toScheduleRange(input)).toBeNull();
  });

  it('서버 일시 → 칸 값(종료가 다음 날이어도 시각만)', () => {
    expect(scheduleInputOf('2027.03.20 22:00', '2027.03.21 01:30')).toEqual({
      date: '2027-03-20',
      startTime: '22:00',
      endTime: '01:30',
    });
    expect(scheduleInputOf(null, null)).toEqual({ date: '', startTime: '', endTime: '' });
  });

  it.each([
    [{ date: '', startTime: '', endTime: '' }, true, '공연 날짜를 골라 주세요'],
    [{ date: '2027-03-20', startTime: '', endTime: '' }, true, '시작 시각을 입력해 주세요'],
    [{ date: '2027-03-20', startTime: '18:00', endTime: '' }, true, '종료 시각을 입력해 주세요'],
    [
      { date: '2026-10-26', startTime: '12:00', endTime: '13:00' },
      true,
      '시작 시각은 지금 이후로 정해 주세요',
    ],
    [{ date: '2026-10-26', startTime: '12:01', endTime: '13:00' }, true, null],
    [{ date: '2026-10-26', startTime: '11:00', endTime: '13:00' }, false, null],
  ])('칸 오류 %o (지금 이후 %s) → %s', (input, requireFuture, expected) => {
    expect(scheduleError(input, { requireFuture, now: NOW })).toBe(expected);
  });
});

describe('장소 — 주소 → 좌표 → 공연장 이름 · 상세주소', () => {
  const full = {
    address: '서울 마포구 어울마당로 35',
    latitude: 37.55,
    longitude: 126.92,
    name: ' 롤링홀 ',
    detailAddress: '  ',
  };
  it('4필드를 채우면 상세주소를 늘 함께(빈 값은 null) 보낸다', () => {
    expect(toPlaceRequest(full)).toEqual({
      name: '롤링홀',
      address: '서울 마포구 어울마당로 35',
      latitude: 37.55,
      longitude: 126.92,
      detailAddress: null,
    });
  });
  it.each([
    [emptyPlace(), null],
    [
      { ...full, latitude: null, longitude: null },
      '이 주소의 위치를 찾지 못했어요. 다른 주소를 골라 주세요',
    ],
    [{ ...emptyPlace(), name: '롤링홀' }, '주소를 검색해 골라 주세요'],
    [{ ...full, name: '' }, '공연장 이름을 입력해 주세요'],
    [full, null],
  ])('칸 오류 %o → %s', (input, expected) => {
    expect(placeError(input)).toBe(expected);
  });
});

describe('기본 정보 — 문의처 미리 채우기(Q76)', () => {
  const HOST = [
    { type: 'PHONE' as const, value: '01012345678' },
    { type: 'UNKNOWN' as const, value: '알 수 없음' },
    { type: 'EMAIL' as const, value: 'a@b.c' },
  ];

  it('문의처가 비었으면 호스트 연락처로 채운다 — 유형을 모르는 것은 뺀다', () => {
    expect(basicInfoDefaultsOf(manage({ contacts: [] }), HOST).contacts).toEqual([
      { type: 'PHONE', value: '01012345678' },
      { type: 'EMAIL', value: 'a@b.c' },
    ]);
  });

  it('문의처가 있거나 호스트 연락처가 없으면 GE-3 값 그대로', () => {
    const own = manage({ contacts: [{ type: 'INSTAGRAM', value: '@x' }] });
    expect(basicInfoDefaultsOf(own, HOST)).toEqual(basicInfoValuesOf(own));
    const empty = manage({ contacts: [] });
    expect(basicInfoDefaultsOf(empty, [])).toEqual(basicInfoValuesOf(empty));
    expect(basicInfoDefaultsOf(empty, [{ type: 'UNKNOWN', value: '?' }])).toEqual(
      basicInfoValuesOf(empty),
    );
  });

  it('공연 문의처 상한(10개)까지만 채운다', () => {
    const many = Array.from({ length: 12 }, (_, i) => ({ type: 'PHONE' as const, value: `0${i}` }));
    expect(basicInfoDefaultsOf(manage({ contacts: [] }), many).contacts).toHaveLength(10);
  });

  it('미리 채운 값이 기준 — 그대로면 dirty 아님, 다른 칸을 저장하면 문의처도 같이 보낸다', () => {
    const event = manage({ contacts: [] });
    const saved = basicInfoValuesOf(event);
    const base = basicInfoDefaultsOf(event, HOST);
    expect(isBasicInfoDirty(base, base)).toBe(false);
    expect(toUpdateEventBasicBody(base, base, undefined, saved)).toEqual({
      contacts: [
        { type: 'PHONE', value: '01012345678' },
        { type: 'EMAIL', value: 'a@b.c' },
      ],
    });
    const renamed = { ...base, name: '새 이름' };
    expect(toUpdateEventBasicBody(base, renamed, new Set(['name']), saved)).toMatchObject({
      name: '새 이름',
      contacts: [{ type: 'PHONE' }, { type: 'EMAIL' }],
    });
  });

  it('링크로 열리지 않는 호스트 연락처로 채워도 저장할 수 있고, 고치면 거절한다(Q242)', () => {
    const event = manage({ contacts: [] });
    const ctx = { registered: false, now: NOW, saved: basicInfoValuesOf(event) };
    const base = basicInfoDefaultsOf(event, [{ type: 'INSTAGRAM', value: '두둥 검색' }, HOST[2]!]);
    const errorsOf = (values: BasicInfoValues) => validateBasicInfo(base, values, ctx).contacts;
    // 이름만 고쳐도 미리 채운 문의처가 같이 간다
    expect(errorsOf({ ...base, name: '새 이름' })).toEqual([null, null]);
    expect(errorsOf({ ...base, contacts: [...base.contacts].reverse() })).toEqual([null, null]);
    expect(errorsOf({ ...base, contacts: [{ type: 'INSTAGRAM', value: '두둥 찾기' }] })).toEqual([
      '인스타그램 주소나 @아이디를 입력해 주세요',
    ]);
  });

  it('미리 채운 문의처를 지우면 서버 값과 같아 보내지 않는다(빈 채로)', () => {
    const event = manage({ contacts: [] });
    const saved = basicInfoValuesOf(event);
    const base = basicInfoDefaultsOf(event, HOST);
    const cleared = { ...base, name: '새 이름', contacts: [] };
    expect(isBasicInfoDirty(base, cleared)).toBe(true);
    expect(toUpdateEventBasicBody(base, cleared, new Set(['name']), saved)).toEqual({
      name: '새 이름',
    });
  });
});

describe('기본 정보 — 바뀐 필드만 PE-4', () => {
  const base = basicInfoValuesOf(
    manage({
      place: {
        name: '롤링홀',
        address: '서울',
        detailAddress: '지하 1층',
        latitude: 1,
        longitude: 2,
      },
      contacts: [{ type: 'PHONE', value: '01012345678' }],
      tags: [{ tagId: 1, category: 'EVENT_TYPE', name: '정기공연' }],
    }),
  );

  it('아무것도 바꾸지 않으면 빈 본문', () => {
    expect(toUpdateEventBasicBody(base, base)).toEqual({});
  });

  it('상세주소만 고쳐도 장소 전체(4필드 + 상세주소)를 보낸다', () => {
    const values = { ...base, place: { ...base.place, detailAddress: '2층' } };
    expect(toUpdateEventBasicBody(base, values)).toEqual({
      place: { name: '롤링홀', address: '서울', latitude: 1, longitude: 2, detailAddress: '2층' },
    });
  });

  it('일정은 시작·종료를 함께, 문의처·태그는 전체, 빈 문의처 줄은 뺀다', () => {
    const values = {
      ...base,
      schedule: { date: '2027-03-21', startTime: '23:00', endTime: '01:00' },
      contacts: [
        ...base.contacts,
        { type: null, value: '' },
        { type: 'INSTAGRAM' as const, value: ' @a ' },
      ],
      tagIds: [1, 2],
    };
    expect(toUpdateEventBasicBody(base, values)).toEqual({
      startAt: '2027.03.21 23:00',
      endAt: '2027.03.22 01:00',
      contacts: [
        { type: 'PHONE', value: '01012345678' },
        { type: 'INSTAGRAM', value: '@a' },
      ],
      tagIds: [1, 2],
    });
  });

  it('포스터: 새 key는 posterImageKey, 지우면 ""', () => {
    expect(
      toUpdateEventBasicBody(base, { ...base, poster: { url: 'u', key: 'event/140/a.png' } }),
    ).toEqual({
      posterImageKey: 'event/140/a.png',
    });
    expect(toUpdateEventBasicBody(base, { ...base, poster: { url: null, key: '' } })).toEqual({
      posterImageKey: '',
    });
  });

  it('취소·환불 기준(#848): 바뀌었을 때만, 지우면 "", 앞뒤 공백만 다르면 보내지 않는다, 1,000자까지', () => {
    const saved = basicInfoValuesOf(manage({ refundPolicy: '당일 불가' }));
    const body = (refundPolicy: string) =>
      toUpdateEventBasicBody(saved, { ...saved, refundPolicy });
    expect(body('당일 불가')).toEqual({});
    expect(body(' 당일 불가\n')).toEqual({});
    expect(body('3일 전까지\n전액')).toEqual({ refundPolicy: '3일 전까지\n전액' });
    expect(body('')).toEqual({ refundPolicy: '' });
    const errorOf = (refundPolicy: string) =>
      validateBasicInfo(saved, { ...saved, refundPolicy }, { registered: false, now: NOW })
        .refundPolicy;
    expect(errorOf('가'.repeat(1000))).toBeNull();
    expect(errorOf('가'.repeat(1001))).toBe('취소·환불 기준은 1,000자까지 입력할 수 있어요');
  });

  it('바뀐 칸만 검사한다 — 손대지 않은 빈 이름이 다른 칸 저장을 막지 않는다', () => {
    const noName = basicInfoValuesOf(manage({ name: null }));
    const values = { ...noName, hasTicket: false };
    expect(
      hasBasicInfoErrors(validateBasicInfo(noName, values, { registered: false, now: NOW })),
    ).toBe(false);
    expect(changedBasicFields(noName, values)).toMatchObject({ hasTicket: true, name: false });
  });

  it('등록된 공연: 시작을 지금 이전으로 바꾸면 칸 오류, 시작을 그대로 두고 종료만 바꾸면 통과', () => {
    const past = basicInfoValuesOf(
      manage({ status: 'OPEN', startAt: '2026.10.01 18:00', endAt: '2026.10.01 20:00' }),
    );
    const moved = { ...past, schedule: { ...past.schedule, date: '2026-10-02' } };
    expect(validateBasicInfo(past, moved, { registered: true, now: NOW }).schedule).toBe(
      '시작 시각은 지금 이후로 정해 주세요',
    );
    const endOnly = { ...past, schedule: { ...past.schedule, endTime: '21:00' } };
    expect(validateBasicInfo(past, endOnly, { registered: true, now: NOW }).schedule).toBeNull();
  });

  it('장소 칸을 모두 비우면 보내지 않는다(서버는 장소를 지우는 수정을 받지 않는다)', () => {
    expect(changedBasicFields(base, { ...base, place: emptyPlace() }).place).toBe(false);
  });

  it('있던 장소를 모두 비우면 칸 오류로 알린다 — 처음부터 없었으면 오류가 아니다', () => {
    const ctx = { registered: false, now: NOW };
    const placed = {
      ...base,
      place: { ...emptyPlace(), address: '서울 마포구 어울마당로 35', name: '롤링홀' },
    };
    const emptied = { ...base, place: emptyPlace() };
    expect(validateBasicInfo(placed, emptied, ctx).place).toBe('주소를 검색해 골라 주세요');
    expect(validateBasicInfo(emptied, emptied, ctx).place).toBeNull();
  });

  it.each([
    [{ type: null, value: '' }, null],
    [{ type: null, value: 'x' }, '문의처 유형을 골라 주세요'],
    [{ type: 'PHONE' as const, value: ' ' }, '문의처를 입력해 주세요'],
    [{ type: 'ETC' as const, value: 'a'.repeat(201) }, '문의처는 200자까지 입력할 수 있어요'],
    // 공연 문의처는 글자 수가 아니라 숫자 15자리까지다(호스트 연락처는 글자 15자)
    [{ type: 'PHONE' as const, value: '+82 (10) 1234-5678' }, null],
    [{ type: 'PHONE' as const, value: '0'.repeat(16) }, '전화번호를 확인해 주세요'],
    [{ type: 'PHONE' as const, value: '문자 주세요' }, '전화번호를 확인해 주세요'],
    [{ type: 'EMAIL' as const, value: 'band@example.com' }, null],
    [{ type: 'EMAIL' as const, value: 'band at example' }, '이메일 주소를 확인해 주세요'],
    // 링크로 열리는 값만(Q242)
    [{ type: 'INSTAGRAM' as const, value: '@dudoong' }, null],
    [
      { type: 'INSTAGRAM' as const, value: '두둥 검색' },
      '인스타그램 주소나 @아이디를 입력해 주세요',
    ],
    [{ type: 'YOUTUBE' as const, value: '@dudoong' }, null],
    [{ type: 'YOUTUBE' as const, value: '@고스락밴드' }, null],
    [{ type: 'YOUTUBE' as const, value: '고스락 밴드' }, '유튜브 주소를 입력해 주세요'],
    [{ type: 'YOUTUBE' as const, value: 'https://x.example/a' }, '유튜브 주소를 입력해 주세요'],
    [{ type: 'OPEN_CHAT' as const, value: 'https://open.kakao.com/o/a' }, null],
    [{ type: 'OPEN_CHAT' as const, value: '문의방' }, '오픈채팅방 주소를 입력해 주세요'],
  ])('문의처 줄 %o → %s', (row, expected) => {
    expect(eventContactError(row)).toBe(expected);
  });

  it('태그는 10개에서 더 켜지지 않는다', () => {
    const ten = Array.from({ length: 10 }, (_, i) => i + 1);
    expect(toggleTag(ten, 11)).toEqual(ten);
    expect(toggleTag(ten, 3)).toHaveLength(9);
  });
});

describe('기본 정보 — RHF 경로(dirtyFields → 값 비교) — 같은 입력이면 같은 본문', () => {
  const base = basicInfoValuesOf(
    manage({
      place: {
        name: '롤링홀',
        address: '서울',
        detailAddress: '지하 1층',
        latitude: 1,
        longitude: 2,
      },
      contacts: [{ type: 'PHONE', value: '01012345678' }],
      tags: [
        { tagId: 1, category: 'EVENT_TYPE', name: '정기공연' },
        { tagId: 2, category: 'EVENT_TYPE', name: '연합공연' },
      ],
    }),
  );

  it.each<[string, Parameters<typeof editInRhf<BasicInfoValues>>[1]]>([
    ['이름', { name: '바꾼 이름' }],
    ['이름 앞뒤 공백(이름은 공백까지 비교한다 — 다듬어 보낸다)', { name: ` ${base.name} ` }],
    ['상세주소만 — 장소 전체', { 'place.detailAddress': '2층' }],
    ['일정 종료만', { 'schedule.endTime': '23:30' }],
    ['문의처 값', { 'contacts.0.value': '01099998888' }],
    [
      '빈 문의처 줄 추가만 — RHF는 dirty지만 보내지 않는다',
      { contacts: [...base.contacts, { type: null, value: '' }] },
    ],
    ['태그 순서만 — RHF는 dirty지만 보내지 않는다', { tagIds: [2, 1] }],
    ['같은 일정으로 되돌림', { 'schedule.date': base.schedule.date }],
    ['포스터 올림 + 티켓 여부', { poster: { url: 'u', key: 'event/140/a.png' }, hasTicket: false }],
    ['장소를 모두 비움 — 보내지 않는다', { place: emptyPlace() }],
  ])('%s', (_, patch) => {
    const { values, dirty } = editInRhf(base, patch);
    const ctx = { registered: false, now: NOW };
    expect(toUpdateEventBasicBody(base, values, dirty)).toEqual(
      toUpdateEventBasicBody(base, values),
    );
    expect(isBasicInfoDirty(base, values, dirty)).toBe(isBasicInfoDirty(base, values));
    expect(validateBasicInfo(base, values, ctx, dirty)).toEqual(
      validateBasicInfo(base, values, ctx),
    );
  });

  it('태그 순서만 바꾸면: RHF dirtyFields에는 있지만 본문 · 변경 여부에는 없다', () => {
    const { values, dirty } = editInRhf(base, { tagIds: [2, 1] });
    expect(dirty.has('tagIds')).toBe(true);
    expect(toUpdateEventBasicBody(base, values, dirty)).toEqual({});
    expect(isBasicInfoDirty(base, values, dirty)).toBe(false);
  });

  it('건드리지 않은 칸은 값이 달라도 보내지 않는다(dirtyFields가 1차)', () => {
    const values = { ...base, name: '다른 이름' };
    expect(toUpdateEventBasicBody(base, values, new Set())).toEqual({});
  });
});

describe('상세 정보 섹션 — 전체 교체', () => {
  it('서버 섹션이 없으면 기본 4탭(본문 없음)으로 시작한다', () => {
    expect(sectionInputsOf([]).map((s) => [s.title, s.content])).toEqual([
      ['공연소개', ''],
      ['예매안내', ''],
      ['세트리스트', ''],
      ['유의사항', ''],
    ]);
  });

  it('v1 MARKDOWN 섹션은 HTML로 바꿔 에디터에 넣는다, sortOrder 순', () => {
    const inputs = sectionInputsOf([
      { sectionId: 2, title: 'b', content: '<p>b</p>', contentFormat: 'HTML', sortOrder: 1 },
      { sectionId: null, title: 'a', content: '**굵게**', contentFormat: 'MARKDOWN', sortOrder: 0 },
    ]);
    expect(inputs.map((s) => s.title)).toEqual(['a', 'b']);
    expect(inputs[0]!.content).toContain('<strong>굵게</strong>');
  });

  it('보내는 본문은 지금 목록 전부(뺀 섹션 없음), 순서대로 sortOrder 0부터, 빈 본문은 null', () => {
    const start = sectionInputsOf([]);
    const removed = withoutSection(start, start[2]!.key);
    const moved = withMovedSection(removed, removed[2]!.key, 0);
    const filled = moved.map((s, i) => (i === 1 ? { ...s, content: '<p>소개</p>' } : s));
    expect(toUpdateSectionsBody(filled)).toEqual({
      sections: [
        { title: '유의사항', content: null, contentFormat: 'HTML', sortOrder: 0 },
        { title: '공연소개', content: '<p>소개</p>', contentFormat: 'HTML', sortOrder: 1 },
        { title: '예매안내', content: null, contentFormat: 'HTML', sortOrder: 2 },
      ],
    });
    expect(isSectionsDirty(start, filled)).toBe(true);
    expect(isSectionsDirty(start, start)).toBe(false);
  });

  it.each([['**굵게** [링크](https://a.b)'], [''], ['  \n'], [null], ['<script>1</script>']])(
    'v1 원문 %j는 고치기 전까지 받은 그대로 MARKDOWN, 고치면 HTML(비면 null)',
    (content) => {
      const [s] = sectionInputsOf([
        { sectionId: 1, title: 'a', content, contentFormat: 'MARKDOWN', sortOrder: 0 },
      ]);
      const sent = (x: typeof s) => toUpdateSectionsBody([x!]).sections[0];
      expect(sent({ ...s!, title: '새 제목' })).toEqual({
        title: '새 제목',
        content,
        contentFormat: 'MARKDOWN',
        sortOrder: 0,
      });
      expect(sent(withEditedContent(s!, '<p>새 글</p>'))).toMatchObject({
        content: '<p>새 글</p>',
        contentFormat: 'HTML',
      });
      expect(sent(withEditedContent(s!, '<p></p>'))).toMatchObject({
        content: null,
        contentFormat: 'HTML',
      });
      // 보이는 HTML이 같아도 형식이 바뀌면 바뀐 것이다
      expect(isSectionsDirty([s!], [withEditedContent(s!, s!.content)])).toBe(true);
    },
  );

  it('20,000자 검사는 HTML로 보낼 섹션에만 — 고친 v1 본문은 검사한다', () => {
    const [s] = sectionInputsOf([
      {
        sectionId: 1,
        title: 'a',
        content: `<p>${'가'.repeat(20_001)}</p>`,
        contentFormat: 'MARKDOWN',
        sortOrder: 0,
      },
    ]);
    expect(validateSections([s!])[s!.key]!.content).toBeNull();
    expect(UpdateEventSectionsRequestSchema.safeParse(toUpdateSectionsBody([s!])).success).toBe(
      true,
    );
    const edited = withEditedContent(s!, s!.content);
    expect(validateSections([edited])[s!.key]!.content).toMatch(/본문이 너무 길어요/);
    expect(UpdateEventSectionsRequestSchema.safeParse(toUpdateSectionsBody([edited])).success).toBe(
      false,
    );
  });

  it('저장 응답을 넣을 때 개수가 같으면 지금 키를 자리대로 잇고, 다르면 응답 키 그대로', () => {
    const current = sectionInputsOf([]);
    const saved = current.map((s, i) => ({
      ...s,
      key: `section-${i + 1}`,
      content: `<p>${i}</p>`,
    }));
    const kept = withKeysKept(current, saved);
    expect(kept.map((s) => s.key)).toEqual(current.map((s) => s.key));
    expect(kept.map((s) => s.content)).toEqual(saved.map((s) => s.content));
    expect(withKeysKept(current.slice(1), saved).map((s) => s.key)).toEqual(
      saved.map((s) => s.key),
    );
  });

  it('1~10개 — 10개면 더하지 않고 1개면 빼지 않는다', () => {
    let s = sectionInputsOf([]);
    for (let i = 0; i < 8; i += 1) s = withAddedSection(s);
    expect(s).toHaveLength(10);
    expect(withAddedSection(s)).toHaveLength(10);
    const one = [s[0]!];
    expect(withoutSection(one, one[0]!.key)).toHaveLength(1);
  });

  it('칸 오류: 빈 제목 · 21자 · 본문 20,001자', () => {
    const [a, b, c] = sectionInputsOf([]);
    const errors = validateSections([
      { ...a!, title: ' ' },
      { ...b!, title: 'ㄱ'.repeat(21) },
      { ...c!, content: 'a'.repeat(20_001) },
    ]);
    expect(errors[a!.key]!.title).toBe('탭 이름을 입력해 주세요');
    expect(errors[b!.key]!.title).toBe('탭 이름은 20자까지 입력할 수 있어요');
    expect(errors[c!.key]!.content).toMatch(/본문이 너무 길어요/);
  });

  it.each([
    ['<p></p>', true],
    ['<p>&nbsp;</p>', true],
    ['<p><img src="x"></p>', false],
    ['<p>글</p>', false],
  ])('빈 본문 판정 %s → %s', (html, empty) => {
    expect(isEmptyContent(html)).toBe(empty);
  });
});

describe('체크리스트 행', () => {
  it('티켓 없음 공연은 ③ 행을 뺀다(두 줄)', () => {
    const items = checklistItemsOf(7001, {
      isBasicFilled: true,
      isDetailFilled: false,
      hasValidTicket: false,
      ticketRequired: false,
      canOpen: false,
    });
    // 티켓 없는 공연은 ③ 행을 뺀다(GUI 1929:6909 · 1913:39649 — #333 · #334)
    expect(items.map((i) => [i.key, i.done, i.href])).toEqual([
      ['basic', true, '/hosting/events/7001/info'],
      ['detail', false, '/hosting/events/7001/detail'],
    ]);
    expect(checklistProgress(items)).toEqual({ done: 1, total: 2 });
  });
});

describe('간편 만들기', () => {
  it('일반 멤버인 호스트는 고를 수 없다', () => {
    const hosts = selectableHostsOf([
      { hostId: 11, name: 'a', profileImageUrl: null, myRole: 'MASTER', eventCount: 0 },
      { hostId: 12, name: 'b', profileImageUrl: null, myRole: 'GUEST', eventCount: 0 },
      { hostId: 13, name: 'c', profileImageUrl: null, myRole: 'MANAGER', eventCount: 0 },
    ]);
    expect(hosts.map((h) => h.selectable)).toEqual([true, false, true]);
  });

  it('처음 값은 "티켓 있음", [완료]는 이름 · 날짜 · 시작 · 종료가 모두 차야 누른다(GUI 55:3164 · 82:2978)', () => {
    const empty = initialCreateEventValues();
    expect(empty.hasTicket).toBe(true);
    expect(isCreateEventFilled(empty)).toBe(false);
    const filled = {
      ...empty,
      name: '고스락 30회 정기공연',
      schedule: { date: '2027-09-15', startTime: '18:30', endTime: '21:00' },
    };
    expect(isCreateEventFilled(filled)).toBe(true);
    expect(isCreateEventFilled({ ...filled, name: '  ' })).toBe(false);
    expect(isCreateEventFilled({ ...filled, schedule: { ...filled.schedule, endTime: '' } })).toBe(
      false,
    );
  });

  it('?step= · ?hostId= 읽기', () => {
    expect(parseWizardStep(new URLSearchParams('step=2'))).toBe(2);
    expect(parseWizardStep(new URLSearchParams('step=3'))).toBe(1);
    expect(parseWizardStep(new URLSearchParams(''))).toBe(1);
    expect(parsePreselectedHostId(new URLSearchParams('hostId=11'))).toBe(11);
    expect(parsePreselectedHostId(new URLSearchParams('hostId=x'))).toBeNull();
  });

  it('PE-2 본문 — 종료 ≤ 시작이면 다음 날, 만든 뒤 대시보드(?created=1)', () => {
    const values = {
      name: ' 새 공연 ',
      schedule: { date: '2027-03-20', startTime: '23:00', endTime: '02:00' },
      hasTicket: false,
    };
    expect(validateCreateEvent(values, NOW)).toEqual({
      name: null,
      schedule: null,
      hasTicket: null,
    });
    expect(toCreateEventBody(11, values)).toEqual({
      hostId: 11,
      name: '새 공연',
      startAt: '2027.03.20 23:00',
      endAt: '2027.03.21 02:00',
      hasTicket: false,
    });
    expect(createdEventHref(7001)).toBe('/hosting/events/7001/dashboard?created=1');
  });

  it('칸 오류 — 이름 26자, 지난 시작, 티켓 여부 미선택', () => {
    expect(
      validateCreateEvent(
        {
          name: 'ㄱ'.repeat(26),
          schedule: { date: '2026-10-25', startTime: '18:00', endTime: '20:00' },
          hasTicket: null,
        },
        NOW,
      ),
    ).toEqual({
      name: '공연 이름은 25자까지 입력할 수 있어요',
      schedule: '시작 시각은 지금 이후로 정해 주세요',
      hasTicket: '티켓 여부를 골라 주세요',
    });
  });
});
