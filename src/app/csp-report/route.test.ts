// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { log } from '@/utils/log';

import { POST } from './route';

vi.mock('@/utils/log', () => ({ log: vi.fn() }));

const LIMIT = 16 * 1024;
const report = (pad = '') =>
  JSON.stringify({
    'csp-report': {
      'document-uri': 'https://dudoong.com/',
      'effective-directive': 'img-src',
      'blocked-uri': 'https://x.example/a.png',
      pad,
    },
  });

/** `content-length` 없이 조각으로 보내는 요청(chunked). `pulled`는 실제로 읽어 간 바이트 */
function chunked(chunks: Iterable<Uint8Array>) {
  const it = chunks[Symbol.iterator]();
  const seen = { pulled: 0, cancelled: false };
  const body = new ReadableStream<Uint8Array>(
    {
      pull(controller) {
        const { value, done } = it.next();
        if (done) return controller.close();
        seen.pulled += value.byteLength;
        controller.enqueue(value);
      },
      cancel() {
        seen.cancelled = true;
      },
    },
    { highWaterMark: 0 },
  );
  const request = new Request('http://localhost/csp-report', {
    method: 'POST',
    body,
    duplex: 'half',
  } as RequestInit);
  return { request, seen };
}

beforeEach(() => vi.mocked(log).mockClear());
afterEach(() => vi.restoreAllMocks());

describe('POST /csp-report — 본문은 16KB까지만 읽는다(보안 점검 2026-12-23)', () => {
  it('content-length 없는 끝없는 본문은 16KB를 넘는 순간 끊고 413', async () => {
    function* endless() {
      for (;;) yield new Uint8Array(4096).fill(97);
    }
    const { request, seen } = chunked(endless());
    expect(request.headers.get('content-length')).toBeNull();
    const res = await POST(request);
    expect(res.status).toBe(413);
    expect(seen.pulled).toBeLessThanOrEqual(LIMIT + 4096);
    expect(seen.cancelled).toBe(true);
    expect(log).not.toHaveBeenCalled();
  });

  it('content-length가 크면 본문을 읽지 않고 413', async () => {
    const request = new Request('http://localhost/csp-report', {
      method: 'POST',
      headers: { 'content-length': String(LIMIT + 1) },
      body: '{}',
    });
    expect((await POST(request)).status).toBe(413);
    expect(request.bodyUsed).toBe(false);
  });

  it('글자 수가 아니라 바이트로 센다(한글 6000자 = 18KB)', async () => {
    const { request } = chunked([new TextEncoder().encode(report('가'.repeat(6000)))]);
    expect((await POST(request)).status).toBe(413);
  });

  it('조각으로 와도(글자 중간에서 잘려도) 16KB 안이면 읽어 로그를 남기고 204', async () => {
    const bytes = new TextEncoder().encode(report('가나다'));
    const { request } = chunked(Array.from(bytes, (b) => Uint8Array.of(b)));
    expect((await POST(request)).status).toBe(204);
    expect(log).toHaveBeenCalledTimes(1);
    expect(log).toHaveBeenCalledWith(
      'warn',
      'csp.violation',
      expect.objectContaining({ directive: 'img-src', blocked: 'https://x.example' }),
    );
  });

  it('꼭 16KB는 받는다', async () => {
    const pad = 'a'.repeat(LIMIT - report().length);
    const { request } = chunked([new TextEncoder().encode(report(pad))]);
    expect((await POST(request)).status).toBe(204);
    expect(log).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['빈 본문', undefined],
    ['JSON 아님', 'not json'],
  ])('%s은 로그 없이 204', async (_, body) => {
    const request = new Request('http://localhost/csp-report', { method: 'POST', body });
    expect((await POST(request)).status).toBe(204);
    expect(log).not.toHaveBeenCalled();
  });
});
