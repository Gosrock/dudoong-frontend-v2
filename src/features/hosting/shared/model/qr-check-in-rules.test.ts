import { describe, expect, it } from 'vitest';

import { ApiError } from '@/api/errors';
import { parseKstDateTime } from '@/api/shared/date';

import {
  checkInClosingMessage,
  checkInClosingOf,
  hostScanBlockOf,
  hostScanErrorOutcome,
  isRepeatedScan,
  markSeen,
  nextClosingAfter,
  normalizeScanValue,
  normalizeTicketNoInput,
  SCAN_COOLDOWN_MS,
  SELF_CHECK_IN_BLOCK_MESSAGE,
  selfCheckInBlockOf,
  selfCheckInUrl,
} from './qr-check-in-rules';

describe('공연 상태별 안내', () => {
  it.each([
    ['OPEN', null],
    ['CALCULATING', null],
    ['PREPARING', 'notRegistered'],
    ['CLOSED', 'ended'],
    ['DELETED', 'ended'],
    ['UNKNOWN', 'unknown'],
  ] as const)('[호스트가 스캔] %s → %s(OPEN·정산중만 — 그 밖은 Event_400_27)', (status, block) => {
    expect(hostScanBlockOf(status)).toBe(block);
  });

  it.each([
    ['OPEN', null],
    ['CALCULATING', 'ended'],
    ['CLOSED', 'ended'],
    ['DELETED', 'ended'],
    ['PREPARING', 'notRegistered'],
    ['UNKNOWN', 'unknown'],
  ] as const)('[관객이 스캔] %s → %s(셀프 체크인은 OPEN만)', (status, block) => {
    expect(selfCheckInBlockOf(status)).toBe(block);
  });

  it('정산중(셀프만 막힘)은 GUI 문구로 안내한다(`1447:24001`, #246)', () => {
    expect(SELF_CHECK_IN_BLOCK_MESSAGE.ended).toBe(
      '정산중인 공연은 셀프 체크인을 할 수 없어요. 호스트 스캔을 이용해 주세요.',
    );
  });
});

describe('셀프 체크인 QR 주소 = origin + qrPath', () => {
  it.each([
    ['https://dudoong.com', '/check-in?token=abc', 'https://dudoong.com/check-in?token=abc'],
    [
      'http://localhost:3000',
      '/check-in?token=a%2Bb',
      'http://localhost:3000/check-in?token=a%2Bb',
    ],
    ['https://dudoong.com', '//evil.test/check-in', null],
    ['https://dudoong.com', '/\\evil.test', null],
    ['https://dudoong.com', 'https://evil.test/check-in', null],
    ['https://dudoong.com', '/check-in?token=a b', null],
    ['', '/check-in?token=abc', null],
    ['https://dudoong.com/', '/check-in?token=abc', null],
    ['javascript:alert(1)', '/check-in', null],
  ])('%s + %s → %s', (origin, path, url) => {
    expect(selfCheckInUrl(origin, path)).toBe(url);
  });
});

describe('스캔 값', () => {
  it.each([
    ['  mock-ticket-a1 ', { kind: 'ticket', ticketUuid: 'mock-ticket-a1' }],
    ['', { kind: 'empty' }],
    ['   ', { kind: 'empty' }],
    ['a'.repeat(64), { kind: 'ticket', ticketUuid: 'a'.repeat(64) }],
    ['a'.repeat(65), { kind: 'invalid' }],
    ['https://dudoong.com/check-in?token=' + 'x'.repeat(43), { kind: 'invalid' }],
  ])('%j → %j', (raw, expected) => {
    expect(normalizeScanValue(raw)).toEqual(expected);
  });
});

describe('연속 스캔 스로틀', () => {
  it.each([
    ['처음', [], 0, false],
    ['같은 값, 쿨다운 안', [['a', 1000]], 1000 + SCAN_COOLDOWN_MS - 1, true],
    ['같은 값, 쿨다운 경계', [['a', 1000]], 1000 + SCAN_COOLDOWN_MS, false],
    ['다른 값', [['b', 1000]], 1001, false],
    [
      '다른 값을 처리한 뒤에도 아직 보이는 값',
      [
        ['a', 1000],
        ['b', 1500],
      ],
      1600,
      true,
    ],
  ] as const)('%s → 무시 %s', (_, seen, now, ignored) => {
    expect(isRepeatedScan('a', new Map(seen), now)).toBe(ignored);
  });

  it('markSeen은 시각을 새로 적고 쿨다운이 지난 값을 지운다', () => {
    const seen = new Map([
      ['a', 1000],
      ['b', 3000],
    ]);
    markSeen(seen, 'b', 1000 + SCAN_COOLDOWN_MS);
    expect([...seen]).toEqual([['b', 1000 + SCAN_COOLDOWN_MS]]);
  });
});

describe('PQ-2 실패 분류', () => {
  it.each([
    [new ApiError(400, 'Event_400_27', ''), { kind: 'eventNotCheckable' }],
    [new ApiError(400, 'BAD_REQUEST', '{}'), { kind: 'invalidQr' }],
    [
      new ApiError(0, 'NETWORK', ''),
      { kind: 'failed', failure: { kind: 'network', canRetry: true } },
    ],
    [
      new ApiError(0, 'TIMEOUT', ''),
      { kind: 'failed', failure: { kind: 'network', canRetry: true } },
    ],
    [
      new ApiError(500, 'GLOBAL_500_1', ''),
      { kind: 'failed', failure: { kind: 'server', canRetry: true } },
    ],
    [
      new ApiError(200, 'PARSE_ERROR', ''),
      { kind: 'failed', failure: { kind: 'server', canRetry: true } },
    ],
    [
      new ApiError(403, 'HOST_400_2', ''),
      { kind: 'failed', failure: { kind: 'forbidden', canRetry: false } },
    ],
    [
      new ApiError(404, 'Event_404_1', ''),
      { kind: 'failed', failure: { kind: 'notFound', canRetry: false } },
    ],
    [new Error('x'), { kind: 'failed', failure: { kind: 'server', canRetry: true } }],
  ])('%s', (e, expected) => {
    expect(hostScanErrorOutcome(e)).toMatchObject(expected);
  });
});

describe('티켓 번호 입력(PQ-2b) — T + 숫자만 보낸다(P13b-GUI 번호 형식 오류 `1368:6774`)', () => {
  it.each([
    [' T1000118 ', { kind: 'ticketNo', ticketNo: 'T1000118' }],
    ['t1000118', { kind: 'ticketNo', ticketNo: 't1000118' }],
    ['1000118', { kind: 'ticketNo', ticketNo: '1000118' }],
    ['   ', { kind: 'empty' }],
    ['abc', { kind: 'invalid' }],
    ['T10-001', { kind: 'invalid' }],
    ['TT1000118', { kind: 'invalid' }],
    ['T', { kind: 'invalid' }],
    ['T'.padEnd(21, '1'), { kind: 'invalid' }],
  ] as const)('%j', (raw, expected) => {
    expect(normalizeTicketNoInput(raw)).toEqual(expected);
  });
});

describe('체크인 마감 임박 안내(#769)', () => {
  const at = parseKstDateTime;
  const open = (endAt: string | null) => ({ status: 'OPEN' as const, endAt });
  /** 방금 읽은 상태로 판정 */
  const closing = (endAt: string, now: string) => checkInClosingOf(open(endAt), at(now), at(now));

  it.each([
    ['2026.12.29 21:59', '2026.12.29 22:00'],
    ['2026.12.29 22:00', '2026.12.29 23:00'],
    ['2026.12.29 22:30', '2026.12.29 23:00'],
    ['2026.12.29 23:00', '2026.12.30 22:00'],
    ['2026.12.29 23:30', '2026.12.30 22:00'],
    ['2026.12.30 01:00', '2026.12.30 22:00'],
    ['2026.12.31 23:30', '2027.01.01 22:00'],
  ])('종료 %s → 마감 %s', (endAt, expected) => {
    expect(nextClosingAfter(at(endAt))).toEqual(at(expected));
  });

  it('종료 1시간 전부터 마감 직전까지 보인다', () => {
    expect(closing('2026.12.29 21:30', '2026.12.29 20:29')).toEqual({ kind: 'hidden' });
    const soon = { kind: 'soon', closesAt: at('2026.12.29 22:00') };
    expect(closing('2026.12.29 21:30', '2026.12.29 20:30')).toEqual(soon);
    expect(closing('2026.12.29 21:30', '2026.12.29 21:59')).toEqual(soon);
  });

  it.each(['PREPARING', 'CALCULATING', 'CLOSED', 'DELETED', 'UNKNOWN'] as const)(
    '%s 공연에는 없다',
    (status) => {
      const now = at('2026.12.29 21:00');
      expect(checkInClosingOf({ status, endAt: '2026.12.29 21:30' }, now, now)).toEqual({
        kind: 'hidden',
      });
    },
  );

  it('종료 시각이 없으면 없다', () => {
    const now = at('2026.12.29 21:00');
    expect(checkInClosingOf(open(null), now, now)).toEqual({ kind: 'hidden' });
    const canceled = { ...open('2026.12.29 21:30'), canceledAt: '2026.12.28 10:00' };
    expect(checkInClosingOf(canceled, now, now)).toEqual({ kind: 'hidden' });
  });

  it('마감이 지났는데 그 전에 읽은 상태면 지난 시각도 다음 시각도 말하지 않고 5분 뒤 다시 읽는다', () => {
    const readBefore = at('2026.12.29 21:00');
    const passed = { kind: 'passed', recheckAt: at('2026.12.29 22:05') };
    expect(checkInClosingOf(open('2026.12.29 21:30'), readBefore, at('2026.12.29 22:00'))).toEqual(
      passed,
    );
    // 배치가 도는 중(5분 안)에 읽은 OPEN도 믿지 않는다
    expect(closing('2026.12.29 21:30', '2026.12.29 22:04')).toEqual(passed);
  });

  it('마감 뒤에 다시 읽어도 OPEN이면 다음 배치로 넘긴다', () => {
    expect(closing('2026.12.29 21:30', '2026.12.29 22:05')).toEqual({
      kind: 'soon',
      closesAt: at('2026.12.29 23:00'),
    });
    expect(closing('2026.12.29 21:30', '2026.12.29 23:05')).toEqual({
      kind: 'soon',
      closesAt: at('2026.12.30 22:00'),
    });
  });

  it('문구 — 오늘 · 내일, 수정 가능 · 불가', () => {
    const closesAt = at('2026.12.29 23:00');
    expect(checkInClosingMessage(closesAt, at('2026.12.29 22:10'), true)).toBe(
      '오늘 23:00에 체크인이 마감돼요. 마감 뒤에는 입장 처리를 할 수 없어요. 공연이 늦어지면 종료 시각을 늦춰 주세요.',
    );
    expect(checkInClosingMessage(at('2026.12.30 22:00'), at('2026.12.29 23:10'), false)).toBe(
      '내일 22:00에 체크인이 마감돼요. 마감 뒤에는 입장 처리를 할 수 없어요. 공연이 늦어지면 마스터나 매니저에게 종료 시각 변경을 요청해 주세요.',
    );
    // 자정을 넘기면 같은 마감이 오늘이 된다
    expect(checkInClosingMessage(at('2026.12.30 22:00'), at('2026.12.30 00:00'), true)).toMatch(
      /^오늘 22:00에/,
    );
  });
});
