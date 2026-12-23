import { log } from '@/utils/log';

import { summarizeCspReport } from './summarize';

/** 보고 하나가 이보다 크면 받지 않는다(누구나 보낼 수 있는 주소 — 메모리 · 로그를 키우지 않게) */
const MAX_BYTES = 16 * 1024;

/**
 * 본문을 `MAX_BYTES`까지만 읽는다. 넘으면 그 자리에서 끊고 `null`. `content-length`는 없을 수 있어(chunked) 읽은 바이트로 센다
 * (보안 점검 2026-12-23 — 예전에는 끝까지 받은 뒤에 크기를 봤다).
 */
async function readLimited(body: ReadableStream<Uint8Array> | null): Promise<string | null> {
  if (!body) return '';
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let bytes = 0;
  let text = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text + decoder.decode();
    bytes += value.byteLength;
    if (bytes > MAX_BYTES) {
      // 끊는 것이 실패해도 응답은 같다
      void reader.cancel().catch(() => {});
      return null;
    }
    text += decoder.decode(value, { stream: true });
  }
}

/**
 * CSP 위반 보고 받기(`report-uri`, `src/utils/csp.ts`). 구조화 로그 `csp.violation`만 남기고 204.
 * 주소·토큰은 남기지 않는다(`summarize.ts`). 읽을 수 없는 보고도 204 — 보고하는 브라우저에 아무것도 알려 주지 않는다.
 * 16KB를 넘는 본문만 413.
 */
export async function POST(request: Request) {
  const tooLarge = () => new Response(null, { status: 413 });
  if (Number(request.headers.get('content-length') ?? 0) > MAX_BYTES) return tooLarge();
  let body: unknown;
  try {
    const text = await readLimited(request.body);
    if (text === null) return tooLarge();
    body = JSON.parse(text);
  } catch {
    return new Response(null, { status: 204 });
  }
  for (const v of summarizeCspReport(body)) log('warn', 'csp.violation', v);
  return new Response(null, { status: 204 });
}
