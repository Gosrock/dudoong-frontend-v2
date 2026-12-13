import { z } from 'zod';

/**
 * 서버 날짜 `yyyy.MM.dd HH:mm`(Asia/Seoul, 초 없음 — api-contract §1) ↔ `Date`.
 * 한국은 서머타임이 없어 UTC+9 고정으로 계산한다. 실행 환경의 시간대(`TZ`)를 쓰지 않는다 —
 * `Date`의 로컬 메서드(`getHours` 등)와 `new Date(y, m, …)`를 쓰지 않고 UTC 메서드만 쓴다.
 *
 * 스키마는 문자열을 그대로 두고(`kstDateTime`), 표시 직전에만 변환한다(patterns §11).
 * 표시용 포맷(날짜만, 요일 포함 등)은 화면 Phase에서 이 파일에 더한다.
 */

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const PATTERN = /^(\d{4})\.(\d{2})\.(\d{2}) (\d{2}):(\d{2})$/;

const pad = (n: number, width = 2) => String(n).padStart(width, '0');

/** 형식과 달력 값(2월 30일, 24시 등)이 맞으면 KST 벽시계 값을 돌려준다. */
function readParts(value: string) {
  const m = PATTERN.exec(value);
  if (!m) return null;
  const [year, month, day, hour, minute] = m.slice(1).map(Number) as [
    number,
    number,
    number,
    number,
    number,
  ];
  if (month < 1 || month > 12 || hour > 23 || minute > 59) return null;
  // Date.UTC는 넘치는 값을 다음 달로 넘긴다 — 되돌려 비교해 2월 30일 같은 값을 거른다
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day, hour, minute };
}

/** 서버 날짜 문자열인지. 형식뿐 아니라 실제 있는 날짜·시각인지도 본다. */
export const isKstDateTime = (value: string) => readParts(value) !== null;

/**
 * 응답 스키마용. 값은 문자열 그대로 두고 형식만 검사한다 — 틀리면 `PARSE_ERROR`(계약 위반).
 * `LocalDateTime?` 필드는 `kstDateTime.nullable()`.
 */
export const kstDateTime = z.string().refine(isKstDateTime, { message: 'yyyy.MM.dd HH:mm' });

/**
 * `'2026.10.17 19:30'`(KST) → `Date`. 형식이 틀리면 `RangeError`를 던진다.
 * 응답 값은 스키마(`kstDateTime`)를 이미 통과했으므로 여기서 던지면 호출부 버그다.
 * 사용자 입력처럼 틀릴 수 있는 값은 먼저 `isKstDateTime`으로 거른다.
 */
export function parseKstDateTime(value: string): Date {
  const p = readParts(value);
  if (!p) throw new RangeError('날짜 형식이 yyyy.MM.dd HH:mm이 아니다');
  return new Date(Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - KST_OFFSET_MS);
}

/** `Date` → `'yyyy.MM.dd HH:mm'`(KST). 초 이하는 버린다. 잘못된 Date(`NaN`)면 `RangeError`. */
export function formatKstDateTime(date: Date): string {
  const time = date.getTime();
  if (Number.isNaN(time)) throw new RangeError('잘못된 Date');
  const k = new Date(time + KST_OFFSET_MS);
  const year = k.getUTCFullYear();
  if (year < 0 || year > 9999) throw new RangeError('연도가 0~9999 밖이다');
  return `${pad(year, 4)}.${pad(k.getUTCMonth() + 1)}.${pad(k.getUTCDate())} ${pad(k.getUTCHours())}:${pad(k.getUTCMinutes())}`;
}

/** 요일 한 글자(일요일부터) — `Date.getUTCDay()` 순서. 화면에서 요일 배열을 다시 만들지 않는다 */
export const KOREAN_WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'] as const;

/**
 * `'2026.05.11 19:30'`(KST) → `'2026년 5월 11일 (월)'` — 공연준비 홈 카드 날짜 줄(plan P10a, GUI 카드 문구 2026-10-25).
 * `weekday: false`면 `'2026년 5월 11일'`(초대 링크 만료일 — GUI `1427:4357` · `1427:4596`)
 */
export function formatKstKoreanDate(value: string, { weekday: withWeekday = true } = {}): string {
  const p = readParts(value);
  if (!p) throw new RangeError('날짜 형식이 yyyy.MM.dd HH:mm이 아니다');
  if (!withWeekday) return `${p.year}년 ${p.month}월 ${p.day}일`;
  const weekday = KOREAN_WEEKDAYS[new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay()];
  return `${p.year}년 ${p.month}월 ${p.day}일 (${weekday})`;
}

/** `'2026.10.30 18:00'`(KST) → `'2026.10.30'` — 공지 목록 날짜(P9c-V) */
export function formatKstDotDate(value: string): string {
  const p = readParts(value);
  if (!p) throw new RangeError('날짜 형식이 yyyy.MM.dd HH:mm이 아니다');
  return `${pad(p.year, 4)}.${pad(p.month)}.${pad(p.day)}`;
}

/** `'2026.05.11 19:30'`(KST) → `'19:30'` */
export function formatKstTime(value: string): string {
  const p = readParts(value);
  if (!p) throw new RangeError('날짜 형식이 yyyy.MM.dd HH:mm이 아니다');
  return `${pad(p.hour)}:${pad(p.minute)}`;
}

/** `'2026.01.15 18:00'`(KST) → `'2026.01.15 목요일'` — 공연 대시보드 머리 "일자"(GUI `727:23257`) */
export function formatKstDotDateWeekday(value: string): string {
  const p = readParts(value);
  if (!p) throw new RangeError('날짜 형식이 yyyy.MM.dd HH:mm이 아니다');
  const weekday = KOREAN_WEEKDAYS[new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay()];
  return `${pad(p.year, 4)}.${pad(p.month)}.${pad(p.day)} ${weekday}요일`;
}

/**
 * `'2026.01.02 18:00'`(KST) → `'1월 2일'`, `weekday`면 `'1월 2일 (금)'` — 대시보드 일정 패널 단계 날짜(DS `일정` `605:1848`, P13a-V)
 */
export function formatKstMonthDay(value: string, { weekday = false } = {}): string {
  const p = readParts(value);
  if (!p) throw new RangeError('날짜 형식이 yyyy.MM.dd HH:mm이 아니다');
  const base = `${p.month}월 ${p.day}일`;
  if (!weekday) return base;
  return `${base} (${KOREAN_WEEKDAYS[new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay()]})`;
}

const WEEKDAY_CODES = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'] as const;

/**
 * `now`가 든 주(일~토, KST) — 대시보드 일정 패널 주간 줄(DS `날짜` `605:1875`, P13a-V). 머리는 오늘의 `'yy년 M월'`.
 * 어느 주·어느 날을 강조할지는 Figma에 규칙이 없어 오늘이 든 주 + 오늘 강조로 정했다(design-requests Q39 — Claude 판단)
 */
export function kstWeekOf(now: Date) {
  const k = new Date(now.getTime() + KST_OFFSET_MS);
  const today = Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate());
  const sunday = today - k.getUTCDay() * 24 * 60 * 60 * 1000;
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(sunday + i * 24 * 60 * 60 * 1000);
    const at = d.getTime();
    return {
      weekday: WEEKDAY_CODES[i]!,
      day: d.getUTCDate(),
      state:
        at < today ? ('past' as const) : at === today ? ('today' as const) : ('future' as const),
      label: `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 ${KOREAN_WEEKDAYS[i]}요일`,
    };
  });
  return { month: `${pad(k.getUTCFullYear() % 100)}년 ${k.getUTCMonth() + 1}월`, days };
}

/** `'2026.01.01 18:00'`(KST) → `'2026.01.01.목 18:00'` — 티켓탭 카드 아래 공연 일시(GUI `2301:69515`, P8-V) */
export function formatKstDotDateWeekdayTime(value: string): string {
  const p = readParts(value);
  if (!p) throw new RangeError('날짜 형식이 yyyy.MM.dd HH:mm이 아니다');
  const weekday = KOREAN_WEEKDAYS[new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay()];
  return `${pad(p.year, 4)}.${pad(p.month)}.${pad(p.day)}.${weekday} ${pad(p.hour)}:${pad(p.minute)}`;
}

/** `'2026.03.22 10:05'`(KST) → `'2026.03.22 (일) 10:05'` — 예매자 관리 표 주문·발급·체크인 일시(와이어 `424:11710`, P13a-V) */
export function formatKstDotDateTimeWeekday(value: string): string {
  const p = readParts(value);
  if (!p) throw new RangeError('날짜 형식이 yyyy.MM.dd HH:mm이 아니다');
  const weekday = KOREAN_WEEKDAYS[new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay()];
  return `${pad(p.year, 4)}.${pad(p.month)}.${pad(p.day)} (${weekday}) ${pad(p.hour)}:${pad(p.minute)}`;
}

/**
 * 상대 시간 — 알림함 행 오른쪽(와이어 `128:2827`: "7분 전" · "1일 전" · "4월 25일", P9b-V).
 * 1분 안 `'방금 전'` · 1시간 안 `'N분 전'` · 하루 안 `'N시간 전'` · 7일 안 `'N일 전'` · 그 밖은 `'M월 D일'`(올해가 아니면 `'yyyy.MM.dd'`).
 * 시간·7일 경계는 와이어에 없어 정했다(implementation-log P9b-V 결정). `now`보다 뒤의 값(시계 차이)은 `'방금 전'`.
 */
export function formatKstRelative(value: string, now: Date): string {
  const at = parseKstDateTime(value);
  const minutes = Math.floor((now.getTime() - at.getTime()) / 60_000);
  if (minutes < 1) return '방금 전';
  if (minutes < 60) return `${minutes}분 전`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}시간 전`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}일 전`;
  const p = readParts(value)!;
  const thisYear = new Date(now.getTime() + KST_OFFSET_MS).getUTCFullYear();
  return p.year === thisYear
    ? `${p.month}월 ${p.day}일`
    : `${pad(p.year, 4)}.${pad(p.month)}.${pad(p.day)}`;
}

// ─── 계산·변환(코드 패턴 점검 A19, 2026-11-02) — KST 오프셋·요일·입력칸 변환을 화면에서 다시 짜지 않는다 ───

const DAY_MS = 24 * 60 * 60 * 1000;

/** KST 벽시계 값 + 요일. `'2026.10.17 19:30'` → `{ year: 2026, month: 10, day: 17, hour: 19, minute: 30, weekday: '토' }` */
export function kstParts(value: string) {
  const p = readParts(value);
  if (!p) throw new RangeError('날짜 형식이 yyyy.MM.dd HH:mm이 아니다');
  const weekday = KOREAN_WEEKDAYS[new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay()]!;
  return { ...p, weekday };
}

/** KST 날짜 번호(1970-01-01부터 며칠째) — 자정 기준 날짜 차이 계산용 */
const kstDayIndexOf = (date: Date) => Math.floor((date.getTime() + KST_OFFSET_MS) / DAY_MS);

/**
 * `value`(KST)의 날짜가 `now`의 KST 날짜보다 며칠 뒤인지. 같은 날 0, 지난 날은 음수. 시각은 보지 않는다
 * (서버 `V2EventDisplayRule.dDayOf`와 같은 규칙 — design-requests Q29)
 */
export function kstDayDiff(value: string, now: Date): number {
  return kstDayIndexOf(parseKstDateTime(value)) - kstDayIndexOf(now);
}

/**
 * 서버 일시 → 입력칸 값. `'2026.10.17 19:30'` → `{ date: '2026-10-17', time: '19:30' }`(`<input type="date">`·`"time"` 형식).
 * `null`·형식이 틀린 값은 빈 칸
 */
export function splitKstDateTime(value: string | null): { date: string; time: string } {
  const p = value === null ? null : readParts(value);
  if (!p) return { date: '', time: '' };
  return {
    date: `${pad(p.year, 4)}-${pad(p.month)}-${pad(p.day)}`,
    time: `${pad(p.hour)}:${pad(p.minute)}`,
  };
}

/** 입력칸 값 → 서버 일시. `('2026-10-17', '19:30')` → `'2026.10.17 19:30'`. 칸이 비었거나 형식·달력 값이 틀리면 `null` */
export function joinKstDateTime(date: string, time: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return null;
  const value = `${date.replaceAll('-', '.')} ${time}`;
  return isKstDateTime(value) ? value : null;
}

/** `'2026.10.17 19:30'`(KST) → `'2026-10-17T19:30:00+09:00'`(ISO 8601 — JSON-LD 등) */
export function toKstIso(value: string): string {
  const p = kstParts(value);
  return `${pad(p.year, 4)}-${pad(p.month)}-${pad(p.day)}T${pad(p.hour)}:${pad(p.minute)}:00+09:00`;
}
