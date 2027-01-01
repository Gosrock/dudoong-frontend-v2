import { CHECK_IN_TICKET_NO_MAX, CHECK_IN_TICKET_UUID_MAX } from '@/api/check-in/schema';
import { getErrorCode, getErrorStatus, isValidationError } from '@/api/errors';
import { type EventStatus, isEventCanceled } from '@/api/event/schema';
import { formatKstDateTime, formatKstTime, kstDayDiff, parseKstDateTime } from '@/api/shared/date';

/**
 * QR 체크인(`/hosting/events/[eventId]/qr`, plan P13b) 규칙 — 공연 상태별 안내, 스캔 값 정리, 연속 스캔 스로틀, PQ-2 실패 분류,
 * 셀프 체크인 QR 주소. 근거: 백엔드 `V2CheckInDomainService`(호스트 스캔 OPEN·CALCULATING, 셀프 OPEN만)·`V2CheckInUseCase.qr`
 * (`qrPath`, origin은 프론트)·`V2OperationRequests.kt`(uuid 64자), patterns §19(연속 스캔)·§24 P13b 행. 문구는 모두 잠정(V에서 디자인 문구로).
 */

// ─── 공연 상태별 안내 ────────────────────────────────────────

/** 입장 처리를 막는 이유. `notRegistered` 준비중, `ended` 지난 공연·지운 공연, `unknown` 모르는 상태 */
export type CheckInBlock = 'notRegistered' | 'ended' | 'unknown';

/**
 * [호스트가 스캔] — 등록(OPEN)·정산중(CALCULATING, 공연 종료 직후 지각 입장)만 된다. 그 밖은 서버가 `Event_400_27`.
 * 모르는 상태(`UNKNOWN`)도 막는다(서버가 상태를 늘려도 요청을 보내 400을 받지 않게 — 공연 스코프 읽기 전용과 같은 규칙)
 */
export function hostScanBlockOf(status: EventStatus): CheckInBlock | null {
  if (status === 'OPEN' || status === 'CALCULATING') return null;
  if (status === 'PREPARING') return 'notRegistered';
  if (status === 'CLOSED' || status === 'DELETED') return 'ended';
  return 'unknown';
}

export const HOST_SCAN_BLOCK_MESSAGE: Record<CheckInBlock, string> = {
  notRegistered: '공연을 등록해야 입장 처리를 할 수 있어요',
  ended: '지난 공연은 입장 처리를 할 수 없어요',
  unknown: '지금은 입장 처리를 할 수 없는 공연 상태예요',
};

/** `Event_400_27`(스캔 사이에 공연 상태가 바뀜) 안내 */
export const EVENT_NOT_CHECKABLE_MESSAGE = '준비중이거나 지난 공연은 입장 처리를 할 수 없어요';

/**
 * [관객이 스캔] — 셀프 체크인(PQ-5)은 OPEN 공연만 된다(시작 전에도). 정산중·지난 공연이면 관객이 찍어도 `Event_400_5`라
 * QR을 띄우지 않고 안내한다. 판정은 표시 상태가 아니라 `status` — 종료 시각이 지났어도 아직 OPEN이면 서버는 받는다
 */
export function selfCheckInBlockOf(status: EventStatus): CheckInBlock | null {
  if (status === 'OPEN') return null;
  if (status === 'PREPARING') return 'notRegistered';
  if (status === 'CALCULATING' || status === 'CLOSED' || status === 'DELETED') return 'ended';
  return 'unknown';
}

/**
 * 셀프 체크인만 막혔을 때의 안내. 지난 공연·준비중은 호스트 스캔도 막혀 [관객이 스캔]도 `HOST_SCAN_BLOCK_MESSAGE`를 쓰므로,
 * `ended`가 화면에 나오는 것은 정산중뿐이다 — 문구는 GUI `1447:24001`(정산중 관객 스캔, #246) 그대로(다음 행동까지 한 문단)
 */
export const SELF_CHECK_IN_BLOCK_MESSAGE: Record<CheckInBlock, string> = {
  notRegistered: '공연을 등록해야 셀프 체크인을 할 수 있어요',
  ended: '정산중인 공연은 셀프 체크인을 할 수 없어요. 호스트 스캔을 이용해 주세요.',
  unknown: '지금은 셀프 체크인을 할 수 없는 공연 상태예요',
};

// ─── 체크인 마감 임박 안내(#769 · #665) ───────────────────────

const HOUR_MS = 60 * 60 * 1000;

/** 백엔드 `이벤트_자동만료` 배치가 도는 시각(매일, KST) — `endAt < 실행 시각`인 OPEN 공연을 CLOSED로 닫는다 */
const CLOSING_TIMES = ['22:00', '23:00'] as const;

/** 종료 시각 이만큼 전부터 안내한다(디자이너에게 제안한 값, Q335) */
const NOTICE_LEAD_MS = HOUR_MS;

/** 배치가 늦게 끝날 수 있는 여유 🤖 — 배치 시각 뒤 이만큼 지나 읽은 상태가 아직 OPEN이어야 "그 배치는 지나갔다"고 본다 */
export const CLOSING_GRACE_MS = 5 * 60 * 1000;

/** `after`보다 **뒤인**(같으면 아님) 첫 배치 시각 */
export function nextClosingAfter(after: Date): Date {
  // 23:00 이후면 다음 날 22:00이라 이틀이면 충분하다
  for (const day of [0, 1]) {
    const date = formatKstDateTime(new Date(after.getTime() + day * 24 * HOUR_MS)).slice(0, 10);
    for (const time of CLOSING_TIMES) {
      const at = parseKstDateTime(`${date} ${time}`);
      if (at > after) return at;
    }
  }
  throw new RangeError('잘못된 Date');
}

export type CheckInClosing =
  | { kind: 'hidden' }
  /** 안내를 보인다 */
  | { kind: 'soon'; closesAt: Date }
  /** 마감 시각이 지났는데 아는 상태는 그 전 것이다 — 안내하지 않고 `recheckAt`에 공연 상태를 다시 읽는다 */
  | { kind: 'passed'; recheckAt: Date };

/**
 * 체크인 마감 안내를 보일지. 마감 = 종료 시각 뒤 첫 배치. 종료 1시간 전부터 마감까지, OPEN 공연만(취소된 공연은 종료 시각을 늦출 수 없어 뺀다 — #804).
 * `statusAt`은 `status`를 서버에서 읽은 시각이다: 마감 뒤에 다시 읽어도 OPEN이면(배치를 걸렀다) 다음 배치 시각으로 넘기고,
 * 다시 읽기 전에는 이미 닫혔을 수 있어 아무 시각도 말하지 않는다 🤖
 */
export function checkInClosingOf(
  event: { status: EventStatus; endAt: string | null; canceledAt?: string | null },
  statusAt: Date,
  now: Date,
): CheckInClosing {
  if (event.status !== 'OPEN' || event.endAt === null || isEventCanceled(event)) {
    return { kind: 'hidden' };
  }
  const endAt = parseKstDateTime(event.endAt);
  if (now.getTime() < endAt.getTime() - NOTICE_LEAD_MS) return { kind: 'hidden' };
  const settledUntil = new Date(statusAt.getTime() - CLOSING_GRACE_MS);
  const closesAt = nextClosingAfter(settledUntil > endAt ? settledUntil : endAt);
  if (now < closesAt) return { kind: 'soon', closesAt };
  return { kind: 'passed', recheckAt: new Date(closesAt.getTime() + CLOSING_GRACE_MS) };
}

/** 안내 문구 — GUI `2696:7748`(수정 가능) · `2696:7847`(수정 불가) 그대로, 날짜 말만 바뀐다. 마감은 늘 하루 안이라 오늘 · 내일뿐이다 */
export function checkInClosingMessage(closesAt: Date, now: Date, canEditEndAt: boolean): string {
  const at = formatKstDateTime(closesAt);
  const day = kstDayDiff(at, now) === 0 ? '오늘' : '내일';
  const next = canEditEndAt
    ? '종료 시각을 늦춰 주세요.'
    : '마스터나 매니저에게 종료 시각 변경을 요청해 주세요.';
  return `${day} ${formatKstTime(at)}에 체크인이 마감돼요. 마감 뒤에는 입장 처리를 할 수 없어요. 공연이 늦어지면 ${next}`;
}

// ─── 셀프 체크인 QR 주소(GQ-4) ────────────────────────────────

/**
 * QR에 넣을 주소 = 프론트 origin + `qrPath`(`/check-in?token=…`). `qrPath`가 같은 출처 상대 경로(`/`로 시작, `//`·`/\` 아님)가
 * 아니거나 origin이 http(s)가 아니면 `null` — 남의 주소로 가는 QR을 만들지 않는다
 */
export function selfCheckInUrl(origin: string, qrPath: string): string | null {
  if (!/^https?:\/\/[^/?#\s]+$/.test(origin)) return null;
  if (!qrPath.startsWith('/') || qrPath.startsWith('//') || qrPath.startsWith('/\\')) return null;
  if ([...qrPath].some((c) => c.charCodeAt(0) <= 0x20 || c === '\u007f')) return null;
  return `${origin}${qrPath}`;
}

// ─── 스캔 값 ────────────────────────────────────────────────

export type ScanValue =
  /** 빈 값(앞뒤 공백 제외) — 무시 */
  | { kind: 'empty' }
  /** 티켓 QR이 아니다(64자 넘음 — 서버도 400 `BAD_REQUEST`). 요청하지 않는다 */
  | { kind: 'invalid' }
  | { kind: 'ticket'; ticketUuid: string };

/**
 * 카메라·입력 값 → PQ-2 `ticketUuid`. QR 값 = 티켓 uuid(G11/T-2 `qrValue`). 64자 이하면 모양을 따지지 않고 보낸다 —
 * 없는 uuid·다른 공연 티켓은 서버가 200 + `OTHER_EVENT`로 판정한다
 */
export function normalizeScanValue(raw: string): ScanValue {
  const value = raw.trim();
  if (!value) return { kind: 'empty' };
  if (value.length > CHECK_IN_TICKET_UUID_MAX) return { kind: 'invalid' };
  return { kind: 'ticket', ticketUuid: value };
}

/**
 * 여러 QR이 같이 잡혔을 때 티켓을 고르는 기준 — 보낼 수 있는 값이면서 주소(`https:` 등)가 아닌 것. 티켓 QR 값은 uuid라 주소일 수
 * 없다. 하나만 잡힌 값의 판정은 지금처럼 서버가 한다(`normalizeScanValue`)
 */
export const looksLikeTicket = (raw: string): boolean =>
  normalizeScanValue(raw).kind === 'ticket' && !/^\s*[a-z][a-z\d+.-]*:/i.test(raw);

// ─── 티켓 번호 입력(PQ-2b — 백엔드 #926) ─────────────────────

export type TicketNoInput =
  | { kind: 'empty' }
  /** 20자 넘음(서버 400 `BAD_REQUEST`) — 보내지 않는다 */
  | { kind: 'invalid' }
  | { kind: 'ticketNo'; ticketNo: string };

/** 발급 티켓 번호 모양 — `T` + 숫자(api-contract 식별자 `issuedTicketNo`), 숫자만이면 서버가 `T`를 붙인다. 대소문자 무시 */
export const TICKET_NO_PATTERN = /^T?\d+$/i;

/**
 * 입력 → PQ-2b `ticketNo`. 앞뒤 공백만 뺀다 — 대소문자 · 숫자만 입력(`1000118` → `T1000118`)은 서버가 맞춘다.
 * 번호 모양(`T?숫자`)이 아니면 보내지 않고 칸 오류(P13b-GUI `_7_번호 형식 오류` `1368:6774` — 관제탑 검증 #241).
 * 모양이 맞는데 없는 번호는 서버가 200 + `OTHER_EVENT`로 판정한다
 */
export function normalizeTicketNoInput(raw: string): TicketNoInput {
  const value = raw.trim();
  if (!value) return { kind: 'empty' };
  if (value.length > CHECK_IN_TICKET_NO_MAX || !TICKET_NO_PATTERN.test(value)) {
    return { kind: 'invalid' };
  }
  return { kind: 'ticketNo', ticketNo: value };
}

/** 번호 입력 칸 오류(빈 값 · 너무 김 · 서버 400). 🤖 문구 */
export const TICKET_NO_INVALID_MESSAGE = '티켓 번호를 확인해 주세요 (예: T1000118)';

// ─── 연속 스캔 스로틀(patterns §19) ──────────────────────────

/** 같은 값이 이만큼 안 보여야 다시 비춘 것으로 본다(ms). 잠정 */
export const SCAN_COOLDOWN_MS = 3000;

/** 이미 처리한 값 → 마지막으로 보인 시각(요청이 끝난 때가 더 늦으면 그때) */
export type SeenScans = Map<string, number>;

/**
 * 이미 처리한 값이 아직 카메라 앞에 있는지 — 카메라는 보이는 QR을 0.5초마다 다시 넘긴다. 쿨다운은 처리한 때가 아니라
 * **마지막으로 보인 때**부터 센다: 계속 비추는 티켓은 한 번만 보내고, 치웠다가 다시 비추면 다시 보낸다(코드 전수 리뷰 6-1).
 * 값마다 따로 기억한다 — 하나만 기억하면 같이 잡힌 QR 두 개를 번갈아 다시 보낸다(6-2).
 */
export const isRepeatedScan = (
  value: string,
  seen: ReadonlyMap<string, number>,
  now: number,
  cooldownMs = SCAN_COOLDOWN_MS,
) => {
  const at = seen.get(value);
  return at !== undefined && now - at < cooldownMs;
};

/** 값이 방금 보였다고 적는다. 쿨다운이 지난 값은 지운다 */
export function markSeen(
  seen: SeenScans,
  value: string,
  now: number,
  cooldownMs = SCAN_COOLDOWN_MS,
) {
  for (const [v, at] of seen) if (now - at >= cooldownMs) seen.delete(v);
  seen.set(value, now);
}

// ─── PQ-2 실패 분류 ──────────────────────────────────────────

export type HostScanFailureKind = 'network' | 'server' | 'forbidden' | 'notFound';

export type HostScanFailure = {
  kind: HostScanFailureKind;
  message: string;
  /** 같은 값을 다시 보낼 수 있는지 */
  canRetry: boolean;
};

export const HOST_SCAN_FAILURES: Record<HostScanFailureKind, HostScanFailure> = {
  network: {
    kind: 'network',
    message:
      '네트워크에 연결되지 않아 입장 처리를 하지 못했어요. 연결을 확인하고 다시 시도해 주세요',
    canRetry: true,
  },
  server: {
    kind: 'server',
    message: '입장 처리를 하지 못했어요. 잠시 후 다시 시도해 주세요',
    canRetry: true,
  },
  forbidden: {
    kind: 'forbidden',
    message: '공연의 입장 처리 권한이 없어요',
    canRetry: false,
  },
  notFound: {
    kind: 'notFound',
    message: '공연을 찾을 수 없어요',
    canRetry: false,
  },
};

/** PQ-2 에러 → 화면 분기. 결과(`result`)는 200이라 여기 오지 않는다 */
export type HostScanErrorOutcome =
  | { kind: 'eventNotCheckable' }
  | { kind: 'invalidQr' }
  | { kind: 'failed'; failure: HostScanFailure };

export function hostScanErrorOutcome(e: unknown): HostScanErrorOutcome {
  const code = getErrorCode(e);
  const status = getErrorStatus(e);
  if (code === 'Event_400_27') return { kind: 'eventNotCheckable' };
  if (isValidationError(e)) return { kind: 'invalidQr' };
  if (status === 0) return { kind: 'failed', failure: HOST_SCAN_FAILURES.network };
  if (status === 403) return { kind: 'failed', failure: HOST_SCAN_FAILURES.forbidden };
  if (status === 404) return { kind: 'failed', failure: HOST_SCAN_FAILURES.notFound };
  return { kind: 'failed', failure: HOST_SCAN_FAILURES.server };
}
