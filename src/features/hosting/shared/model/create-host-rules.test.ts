import { describe, expect, it } from 'vitest';

import { CreateHostRequestSchema } from '@/api/host/schema';
import { CONTACT_TYPES } from '@/api/shared/common-schema';

import {
  type CreateHostValues,
  hasCreateHostErrors,
  initialCreateHostValues,
  isCreateHostFilled,
  isCreateHostTouched,
  toCreateHostBody,
  validateCreateHost,
} from './create-host-form';
import {
  canAddContact,
  canRemoveContact,
  contactError,
  contactPlaceholder,
  HOST_CONTACT_OPTIONS,
  introduceError,
  nameError,
} from './host-fields';

describe('쓰다 만 내용이 있는지 — 나가기 확인 기준(이슈 #784-2)', () => {
  const initial = initialCreateHostValues();
  it.each<[string, Partial<CreateHostValues>, boolean]>([
    ['처음 폼', {}, false],
    ['빈 연락처 줄만 늘림', { contacts: [...initial.contacts, ...initial.contacts] }, false],
    ['공백만', { name: '  ' }, false],
    ['이름', { name: '밴드' }, true],
    ['소개글', { introduce: '안녕' }, true],
    ['연락처 유형만 고름', { contacts: [{ type: 'EMAIL', value: '' }] }, true],
    ['연락처 값만 씀', { contacts: [{ type: null, value: 'a' }] }, true],
  ])('%s', (_, patch, expected) => {
    expect(isCreateHostTouched({ ...initial, ...patch })).toBe(expected);
  });
});

describe('연락처 유형 6종과 유형별 placeholder(plan P10a, Q8)', () => {
  it('서버 enum 6종(YOUTUBE 포함)을 모두, 서버 순서로', () => {
    expect(HOST_CONTACT_OPTIONS.map((o) => o.type)).toEqual([...CONTACT_TYPES]);
  });

  it.each([
    ['PHONE', '전화번호', '-없이 입력해 주세요'],
    ['INSTAGRAM', '인스타그램', '@dudoong'],
    ['OPEN_CHAT', '오픈채팅방', 'URL'],
    ['ETC', '기타', 'URL 혹은 텍스트 입력'],
    ['YOUTUBE', '유튜브', 'URL'],
    // 문서·GUI에 없다 — design-requests 확인 요청
    ['EMAIL', '이메일', 'example@dudoong.com'],
  ] as const)('%s — 라벨 "%s", placeholder %j', (type, label, placeholder) => {
    const option = HOST_CONTACT_OPTIONS.find((o) => o.type === type);
    expect(option).toEqual({ type, label, placeholder });
    expect(contactPlaceholder(type)).toBe(placeholder);
  });

  it('유형을 고르기 전에는 placeholder가 없다', () => {
    expect(contactPlaceholder(null)).toBeNull();
  });
});

describe('칸 오류 — 이름 1~15자 · 소개 255자 · 연락처 값 200자(전화 15자)', () => {
  it.each([
    ['', '호스트 이름을 입력해 주세요'],
    ['   ', '호스트 이름을 입력해 주세요'],
    ['가'.repeat(15), null],
    [` ${'가'.repeat(15)} `, null],
    ['가'.repeat(16), '호스트 이름은 15자까지 입력할 수 있어요'],
  ])('이름 %j → %j', (name, error) => {
    expect(nameError(name)).toBe(error);
  });

  it.each([
    ['', null],
    ['가'.repeat(255), null],
    ['가'.repeat(256), '소개는 255자까지 입력할 수 있어요'],
  ])('소개 %j자 → %j', (introduce, error) => {
    expect(introduceError(introduce)).toBe(error);
  });

  it.each([
    [{ type: null, value: '010' }, '연락처 유형을 골라 주세요'],
    [{ type: 'PHONE', value: '  ' }, '연락처를 입력해 주세요'],
    [{ type: 'PHONE', value: '0'.repeat(15) }, null],
    [{ type: 'PHONE', value: '0'.repeat(16) }, '전화번호는 15자까지 입력할 수 있어요'],
    [{ type: 'ETC', value: '가'.repeat(200) }, null],
    [{ type: 'ETC', value: '가'.repeat(201) }, '연락처는 200자까지 입력할 수 있어요'],
  ] as const)('연락처 %j → %j', (contact, error) => {
    expect(contactError(contact)).toBe(error);
  });

  // 링크로 열리는 값만 받는다(디자이너 답 2026-12-27, Q242). 판정은 contactLink — 도메인별 자세한 표는 contact-link.test.ts
  const PHONE = '전화번호를 확인해 주세요';
  const EMAIL = '이메일 주소를 확인해 주세요';
  const INSTAGRAM = '인스타그램 주소나 @아이디를 입력해 주세요';
  const YOUTUBE = '유튜브 주소를 입력해 주세요';
  const OPEN_CHAT = '오픈채팅방 주소를 입력해 주세요';
  it.each([
    ['INSTAGRAM', '@dudoong', null],
    ['INSTAGRAM', ' dudoong ', null],
    ['INSTAGRAM', 'https://www.instagram.com/dudoong/', null],
    ['INSTAGRAM', '두둥 검색', INSTAGRAM],
    ['INSTAGRAM', 'https://evil.example/dudoong', INSTAGRAM],
    ['YOUTUBE', '@dudoong', null],
    ['YOUTUBE', 'youtube.com/@dudoong', null],
    ['YOUTUBE', '@고스락밴드', null],
    ['YOUTUBE', '고스락 밴드', YOUTUBE],
    ['YOUTUBE', '두둥 채널', YOUTUBE],
    ['YOUTUBE', 'https://instagram.com/dudoong', YOUTUBE],
    ['OPEN_CHAT', 'open.kakao.com/o/abc', null],
    ['OPEN_CHAT', '두둥 문의방', OPEN_CHAT],
    ['OPEN_CHAT', 'https://open.kakao.com.evil.example/o/abc', OPEN_CHAT],
    // 전화 · 이메일(#864)
    ['PHONE', '010-1234-5678', null],
    ['PHONE', '+82 (10) 12', null],
    ['PHONE', '02.123.4567', null],
    ['PHONE', '12', PHONE],
    ['PHONE', '문자 주세요', PHONE],
    ['PHONE', '010-1234-567a', PHONE],
    ['EMAIL', ' band@example.com ', null],
    ['EMAIL', 'band at example', EMAIL],
    ['EMAIL', 'band@example', EMAIL],
    ['EMAIL', 'a@b.co, c@d.co', EMAIL],
    // 기타는 보지 않는다
    ['ETC', '현장 부스', null],
  ] as const)('%s %j → %j', (type, value, error) => {
    expect(contactError({ type, value })).toBe(error);
  });

  it('호스트 만들기는 모든 줄에 새 규칙을 적용한다(처음 값 예외 없음)', () => {
    const contacts = [
      { type: 'ETC', value: '글' },
      { type: 'YOUTUBE', value: '두둥 채널' },
    ] as const;
    expect(
      validateCreateHost({ name: '밴드', introduce: '', contacts: [...contacts] }).contacts,
    ).toEqual([null, YOUTUBE]);
  });

  it('처음 값은 연락처 한 줄(유형 미선택)이라 그대로는 낼 수 없다', () => {
    const errors = validateCreateHost(initialCreateHostValues());
    expect(errors).toEqual({
      name: '호스트 이름을 입력해 주세요',
      introduce: null,
      contacts: ['연락처 유형을 골라 주세요'],
    });
    expect(hasCreateHostErrors(errors)).toBe(true);
  });

  it('연락처는 1~10줄 — 1줄이면 지울 수 없고 10줄이면 더할 수 없다', () => {
    const row = { type: 'ETC', value: 'x' } as const;
    expect(canRemoveContact([row])).toBe(false);
    expect(canRemoveContact([row, row])).toBe(true);
    expect(canAddContact(Array(9).fill(row))).toBe(true);
    expect(canAddContact(Array(10).fill(row))).toBe(false);
  });
});

describe('보내는 본문(PH-2)', () => {
  it('앞뒤 공백을 지우고 빈 소개는 null — 요청 스키마를 통과한다', () => {
    const values: CreateHostValues = {
      name: ' 새 밴드 ',
      introduce: '  ',
      contacts: [
        { type: 'PHONE', value: ' 01012345678 ' },
        { type: 'YOUTUBE', value: 'https://youtube.com/@band' },
      ],
    };
    expect(hasCreateHostErrors(validateCreateHost(values))).toBe(false);
    const body = toCreateHostBody(values);
    expect(body).toEqual({
      name: '새 밴드',
      introduce: null,
      contacts: [
        { type: 'PHONE', value: '01012345678' },
        { type: 'YOUTUBE', value: 'https://youtube.com/@band' },
      ],
    });
    expect(CreateHostRequestSchema.safeParse(body).success).toBe(true);
  });
});

describe('[만들기] 누를 수 있음 — 필수 칸이 다 찼는지(GUI 61:3484 빈 폼 Disabled)', () => {
  const filled: CreateHostValues = {
    name: '고스락',
    introduce: '',
    contacts: [{ type: 'EMAIL', value: 'a@b.c' }],
  };
  it('처음 값은 못 누른다', () => {
    expect(isCreateHostFilled(initialCreateHostValues())).toBe(false);
  });
  it('이름 · 연락처 값이 있으면 누른다(소개는 선택, 형식은 누른 뒤 본다)', () => {
    expect(isCreateHostFilled(filled)).toBe(true);
    expect(isCreateHostFilled({ ...filled, contacts: [{ type: null, value: 'x' }] })).toBe(true);
  });
  it('이름이 공백뿐이거나 연락처 값이 하나도 없으면 못 누른다', () => {
    expect(isCreateHostFilled({ ...filled, name: '  ' })).toBe(false);
    expect(isCreateHostFilled({ ...filled, contacts: [{ type: 'PHONE', value: ' ' }] })).toBe(
      false,
    );
  });
  it('늘린 빈 줄은 막지 않는다 — 누르면 그 줄 오류가 보인다', () => {
    expect(
      isCreateHostFilled({
        ...filled,
        contacts: [...filled.contacts, { type: 'PHONE', value: '' }],
      }),
    ).toBe(true);
  });
});
