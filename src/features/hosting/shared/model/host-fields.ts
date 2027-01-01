import {
  HOST_CONTACT_VALUE_MAX,
  HOST_CONTACTS_MAX,
  HOST_CONTACTS_MIN,
  HOST_INTRODUCE_MAX,
  HOST_NAME_MAX,
  HOST_PHONE_VALUE_MAX,
  type HostContactType,
} from '@/api/host/schema';
import type { Contact } from '@/api/shared/common-schema';
import { contactLink } from '@/features/shared/contact/model/contact-link';

/**
 * 호스트 이름·소개·대표 연락처 칸 규칙 — 호스트 만들기(PH-2, P10a)와 호스트 설정(PH-4, P10b)이 같이 쓴다.
 * 이름 1~15자, 소개 255자(Figma 100자는 서버 255자를 따른다), 연락처 1~10개(값 200자, 전화 15자) — api-contract §4 "호스트".
 * 서버 검증과 같은 값이다(`V2CreateHostRequest`·`V2UpdateHostRequest`·`V2HostDomainService.validateContacts`, 432cce4).
 */

/**
 * 연락처 유형 6종 — 서버 enum 순서. GUI 드롭다운(`748:33557`)은 5종이고 서버의 `YOUTUBE`를 더한다(design-requests Q8 기본안).
 * 라벨은 GUI 드롭다운 문구, placeholder는 GUI `748:33564`~`748:33573`과 plan P10a("유튜브 URL").
 * 이메일 placeholder "example@dudoong.com"은 Ready 기본 정보 `748:33351`·와이어 `495:14815`와 같다(design-requests Q49 닫힘 — P10a-V에서 반영).
 * `null`이면 V가 placeholder 없이 그린다.
 */
export const HOST_CONTACT_OPTIONS: readonly {
  type: HostContactType;
  label: string;
  placeholder: string | null;
}[] = [
  { type: 'PHONE', label: '전화번호', placeholder: '-없이 입력해 주세요' },
  { type: 'EMAIL', label: '이메일', placeholder: 'example@dudoong.com' },
  { type: 'INSTAGRAM', label: '인스타그램', placeholder: '@dudoong' },
  { type: 'OPEN_CHAT', label: '오픈채팅방', placeholder: 'URL' },
  { type: 'YOUTUBE', label: '유튜브', placeholder: 'URL' },
  { type: 'ETC', label: '기타', placeholder: 'URL 혹은 텍스트 입력' },
];

export const contactPlaceholder = (type: HostContactType | null) =>
  HOST_CONTACT_OPTIONS.find((o) => o.type === type)?.placeholder ?? null;

/** 호스트 연락처 값 칸의 글자 수 상한(전화 15 · 그 밖 200) */
export const hostContactMaxLength = (type: HostContactType | null) =>
  type === 'PHONE' ? HOST_PHONE_VALUE_MAX : HOST_CONTACT_VALUE_MAX;

/** 연락처 한 줄. 유형을 고르기 전에는 `type: null` */
export type HostContactInput = { type: HostContactType | null; value: string };

/** 빈 연락처 한 줄(유형 미선택) */
export const emptyContact = (): HostContactInput => ({ type: null, value: '' });

/**
 * 서버 연락처(GH-3) → 폼 줄. 모르는 유형(`UNKNOWN`)은 다시 보낼 수 없어 유형 미선택으로 둔다(값은 남긴다 — 고르면 저장된다).
 * 연락처가 없으면(v1 연락처도 없는 호스트) 빈 한 줄 — 연락처는 1개 이상이어야 한다.
 */
export function contactInputsOf(contacts: readonly Contact[]): HostContactInput[] {
  if (contacts.length === 0) return [emptyContact()];
  return contacts.map((c) => ({ type: c.type === 'UNKNOWN' ? null : c.type, value: c.value }));
}

export const canAddContact = (contacts: readonly HostContactInput[]) =>
  contacts.length < HOST_CONTACTS_MAX;
export const canRemoveContact = (contacts: readonly HostContactInput[]) =>
  contacts.length > HOST_CONTACTS_MIN;

// ─── 칸 오류 ─────────────────────────────────────────────────

export function nameError(raw: string): string | null {
  const name = raw.trim();
  if (!name) return '호스트 이름을 입력해 주세요';
  if (name.length > HOST_NAME_MAX) return `호스트 이름은 ${HOST_NAME_MAX}자까지 입력할 수 있어요`;
  return null;
}

export function introduceError(raw: string): string | null {
  if (raw.trim().length > HOST_INTRODUCE_MAX) {
    return `소개는 ${HOST_INTRODUCE_MAX}자까지 입력할 수 있어요`;
  }
  return null;
}

/**
 * 형식을 보는 유형과 오류 문구(🤖 링크 세 유형 문구 — 규칙은 디자이너 답 2026-12-27, design-requests Q242. 전화 · 이메일은 이슈 #864).
 * 기타는 보지 않는다
 */
const FORMAT_ERROR: Partial<Record<HostContactType, string>> = {
  PHONE: '전화번호를 확인해 주세요',
  EMAIL: '이메일 주소를 확인해 주세요',
  INSTAGRAM: '인스타그램 주소나 @아이디를 입력해 주세요',
  YOUTUBE: '유튜브 주소를 입력해 주세요',
  OPEN_CHAT: '오픈채팅방 주소를 입력해 주세요',
};

/**
 * 기타 말고는 링크로 열리는 값만 받는다 — 판정은 보여 주는 쪽과 같은 `contactLink`(`@아이디` · 유튜브 `@핸들` 포함).
 * 서버도 같은 규칙으로 막는다(백엔드 `ContactFormat`, Backend #1098) — `contact-link.ts`를 고치면 백엔드에도 알린다.
 * `initial`(폼의 처음 값)에 유형 · 값이 같은 줄이 있으면 보지 않는다 — 규칙이 생기기 전에 저장된 값이 다른 줄 저장을 막지 않게(순서는 상관없다).
 * 호스트 연락처와 공연 문의처가 같이 쓴다
 */
export function contactFormatError(
  { type, value }: HostContactInput,
  initial: readonly HostContactInput[] = [],
): string | null {
  const message = type && FORMAT_ERROR[type];
  if (!type || !message || contactLink({ type, value }).href !== null) return null;
  const kept = initial.some((c) => c.type === type && c.value.trim() === value.trim());
  return kept ? null : message;
}

/** 연락처 한 줄의 오류. `initial`은 고치는 폼의 처음 값(`contactFormatError`) */
export function contactError(
  contact: HostContactInput,
  initial?: readonly HostContactInput[],
): string | null {
  if (contact.type === null) return '연락처 유형을 골라 주세요';
  const value = contact.value.trim();
  if (!value) return '연락처를 입력해 주세요';
  if (contact.type === 'PHONE' && value.length > HOST_PHONE_VALUE_MAX) {
    return `전화번호는 ${HOST_PHONE_VALUE_MAX}자까지 입력할 수 있어요`;
  }
  if (value.length > HOST_CONTACT_VALUE_MAX) {
    return `연락처는 ${HOST_CONTACT_VALUE_MAX}자까지 입력할 수 있어요`;
  }
  return contactFormatError(contact, initial);
}

/** 보내는 연락처(PH-2·PH-4). 값의 앞뒤 공백을 지운다. 칸 오류가 없을 때만 부른다 — 유형 미선택 줄이 있으면 던진다 */
export function toContactsBody(contacts: readonly HostContactInput[]) {
  return contacts.map((c) => {
    if (c.type === null) throw new Error('연락처 유형이 없다 — 칸 오류를 먼저 본다');
    return { type: c.type, value: c.value.trim() };
  });
}

/**
 * 연락처 형식 서버 오류(`HOST_400_16`). 백엔드 `V2HostDomainService.validateContacts` — 0개·11개 이상, 빈 값,
 * 길이 초과(전화 15·그 밖 200)(432cce4), 유형별 형식(Backend #1098). 서버가 어느 줄인지 알려 주지 않아 연락처 영역 전체 오류로 둔다(PH-2·PH-4 공통)
 */
export const HOST_CONTACTS_SERVER_ERROR = '연락처 형식을 확인해 주세요';
