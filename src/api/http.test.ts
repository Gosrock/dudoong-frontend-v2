import { delay, http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { server } from './__mocks__/server';
import { requestLogout } from './auth/calls';
import { ApiError } from './errors';
import { api } from './http';
import { withdrawAccount } from './user/calls';

const Echo = z.object({ value: z.number() });

describe('api', () => {
  it('성공 래퍼를 벗기고 zod로 파싱한다', async () => {
    server.use(
      http.get('*/api/v2/echo', () =>
        HttpResponse.json({ success: true, status: 200, data: { value: 1 }, timeStamp: '' }),
      ),
    );
    await expect(api.get('echo', Echo)).resolves.toEqual({ value: 1 });
  });

  it('에러 본문을 ApiError(HTTP 상태, code, reason)로 바꾼다', async () => {
    server.use(
      http.get('*/api/v2/echo', () =>
        HttpResponse.json(
          { success: false, status: 401, code: 'AUTH_401_2', reason: '토큰 없음', timeStamp: '' },
          { status: 401 },
        ),
      ),
    );
    await expect(api.get('echo', Echo)).rejects.toMatchObject({
      status: 401,
      code: 'AUTH_401_2',
      reason: '토큰 없음',
    });
  });

  it('본문 status가 HTTP 상태와 달라도 HTTP 상태를 쓴다(#808 전 토큰 없음 = HTTP 401 + 본문 403 같은 응답)', async () => {
    server.use(
      http.get('*/api/v2/echo', () =>
        HttpResponse.json(
          { success: false, status: 403, code: 'AUTH_403_2', reason: '', timeStamp: '' },
          { status: 401 },
        ),
      ),
    );
    await expect(api.get('echo', Echo)).rejects.toMatchObject({ status: 401, code: 'AUTH_403_2' });
  });

  it('본문이 JSON이 아니면(nginx HTML 502) NON_JSON', async () => {
    server.use(
      http.get('*/api/v2/echo', () => new HttpResponse('<html>502</html>', { status: 502 })),
    );
    const error = await api.get('echo', Echo).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 502, code: 'NON_JSON' });
  });

  it('모르는 enum 값은 UNKNOWN으로 받는다', async () => {
    const { TagGroupsSchema } = await import('./event/schema');
    server.use(
      http.get('*/api/v2/tags', () =>
        HttpResponse.json({
          success: true,
          status: 200,
          data: [{ category: 'NEW_ONE', tags: [] }],
          timeStamp: '',
        }),
      ),
    );
    await expect(api.get('tags', TagGroupsSchema)).resolves.toEqual([
      { category: 'UNKNOWN', tags: [] },
    ]);
  });
});

describe('요청 시간 제한', () => {
  const slowEcho = (ms: number) =>
    http.post('*/api/v2/echo', async () => {
      await delay(ms);
      return HttpResponse.json({ success: true, status: 200, data: { value: 1 }, timeStamp: '' });
    });

  it('timeout을 넘기면 TIMEOUT(status 0)', async () => {
    server.use(slowEcho(300));
    await expect(api.post('echo', Echo, {}, { timeout: 50 })).rejects.toMatchObject({
      status: 0,
      code: 'TIMEOUT',
    });
  });

  it('timeout을 늘린 요청은 그 안의 응답을 받는다(주문 생성 — 이슈 #92-4)', async () => {
    server.use(slowEcho(100));
    await expect(api.post('echo', Echo, {}, { timeout: 1_000 })).resolves.toEqual({ value: 1 });
  });
});

describe('본문이 늦는 응답(헤더만 먼저 온다)', () => {
  // 코드 전수 리뷰 1-2 — 읽는 중(잠긴) 본문의 `cancel()`은 거절되고 연결도 끊지 못한다
  it.each([
    ['api.post', () => api.post('echo', Echo, {}, { timeout: 30 })],
    [
      'api.get(호출자 신호도 있음)',
      () => api.get('echo', Echo, { timeout: 30, signal: new AbortController().signal }),
    ],
  ])('%s — TIMEOUT으로 끝나고 요청이 끊기며 처리 안 된 거절이 없다', async (_, call) => {
    const unhandled = vi.fn();
    process.on('unhandledRejection', unhandled);
    let sent: AbortSignal | undefined;
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      sent = init?.signal ?? (input as Request).signal;
      const body = new ReadableStream({
        start: (c) => sent?.addEventListener('abort', () => c.error(sent?.reason)),
      });
      return new Response(body, { headers: { 'content-type': 'application/json' } });
    });
    try {
      await expect(call()).rejects.toMatchObject({ status: 0, code: 'TIMEOUT' });
      await new Promise((r) => setTimeout(r, 20));
      expect(sent?.aborted).toBe(true);
      expect(unhandled).not.toHaveBeenCalled();
    } finally {
      process.off('unhandledRejection', unhandled);
      vi.restoreAllMocks();
    }
  });

  it('본문을 읽는 중에 호출자가 취소하면 그 사유를 던지고 요청도 끊는다', async () => {
    const caller = new AbortController();
    let sent: AbortSignal | undefined;
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      sent = init?.signal ?? (input as Request).signal;
      const body = new ReadableStream({
        start: (c) => sent?.addEventListener('abort', () => c.error(sent?.reason)),
      });
      setTimeout(() => caller.abort(new Error('그만')), 10);
      return new Response(body, { headers: { 'content-type': 'application/json' } });
    });
    try {
      await expect(api.get('echo', Echo, { signal: caller.signal })).rejects.toThrow('그만');
      expect(sent?.aborted).toBe(true);
    } finally {
      vi.restoreAllMocks();
    }
  });
});

describe('api 엣지 케이스', () => {
  it('Void 응답(로그아웃 · 탈퇴)은 래퍼에 data null — 운영에서 받은 바이트 그대로 성공(백엔드 #905 §2-4)', async () => {
    const VOID_BODY =
      '{"status":200,"data":null,"success":true,"timeStamp":"2026-11-01T18:38:27.305486563"}';
    server.use(
      http.post('*/api/v1/auth/logout', () =>
        HttpResponse.text(VOID_BODY, { headers: { 'Content-Type': 'application/json' } }),
      ),
      http.delete('*/api/v1/auth/me', () =>
        HttpResponse.text(VOID_BODY, { headers: { 'Content-Type': 'application/json' } }),
      ),
    );
    await expect(requestLogout()).resolves.toBeNull();
    await expect(withdrawAccount()).resolves.toBeNull();
  });

  it('본문이 null이면 BAD_ENVELOPE(TypeError가 새지 않는다)', async () => {
    server.use(http.get('*/api/v2/echo', () => HttpResponse.json(null)));
    await expect(api.get('echo', Echo)).rejects.toMatchObject({
      status: 200,
      code: 'BAD_ENVELOPE',
    });
  });

  it('스키마와 맞지 않으면 PARSE_ERROR', async () => {
    server.use(
      http.get('*/api/v2/echo', () =>
        HttpResponse.json({ success: true, status: 200, data: { value: 'x' }, timeStamp: '' }),
      ),
    );
    await expect(api.get('echo', Echo)).rejects.toMatchObject({ code: 'PARSE_ERROR' });
  });

  it('enum 필드가 없으면 UNKNOWN으로 삼키지 않고 PARSE_ERROR', async () => {
    const { TagGroupsSchema } = await import('./event/schema');
    server.use(
      http.get('*/api/v2/tags', () =>
        HttpResponse.json({ success: true, status: 200, data: [{ tags: [] }], timeStamp: '' }),
      ),
    );
    await expect(api.get('tags', TagGroupsSchema)).rejects.toMatchObject({ code: 'PARSE_ERROR' });
  });
});
