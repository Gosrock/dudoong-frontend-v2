import { http, HttpResponse } from 'msw';

import { fail } from './respond';

/** 가짜 S3. 실제 presigned URL처럼 다른 출처다 */
export const MOCK_S3_ORIGIN = 'https://s3.mock.dudoong.test';

/**
 * presigned URL에 쓰는 S3 출처. 기본은 `MOCK_S3_ORIGIN`(테스트 · e2e가 가로챈다).
 * `pnpm dev:mock`은 브라우저가 가짜 도메인에 닿지 못해 업로드가 늘 실패하므로(직접 써 보기 2026-12-19) 같은 출처 경로
 * (`/api/__mock/s3` — dev rewrite로 가짜 백엔드)로 바꾼다. 그 경로의 PUT은 `scripts/dev-mock.mjs`가 받는다
 */
let s3Origin = MOCK_S3_ORIGIN;
export const setMockS3Origin = (origin: string) => {
  s3Origin = origin;
};
const MOCK_IMAGE_ORIGIN = 'https://image.mock.dudoong.test';

const ok = <T>(data: T) => HttpResponse.json({ success: true, status: 200, data, timeStamp: '' });

let seq = 0;
const uuidOf = () => {
  seq += 1;
  return `00000000-0000-4000-8000-${String(seq).padStart(12, '0')}`;
};

/** 이 mock이 발급한 업로드 key → 저장(옮김)이 끝났는지 */
const uploads = new Map<string, { moved: boolean }>();

/** 백엔드처럼 `{prefix}/{uuid}.{jpeg|png}` key를 만든다(JPG도 jpeg) */
function issue(prefix: string, extension: unknown) {
  const ext = extension === 'PNG' ? 'png' : 'jpeg';
  const key = `${prefix}/${uuidOf()}.${ext}`;
  uploads.set(key, { moved: false });
  return {
    presignedUrl: `${s3Origin}/${key}?X-Amz-Expires=180&X-Amz-Signature=mock`,
    key,
    url: `${MOCK_IMAGE_ORIGIN}/${key}`,
  };
}

/** 이미지 저장 확인 실패(백엔드 `GlobalErrorCode` #1014) */
export const FILE_ERROR_REASON = {
  FILE_400_2: '업로드한 이미지를 찾을 수 없어요. 다시 올려 주세요.',
  FILE_400_3: '10MB 이하의 이미지만 올릴 수 있어요.',
  FILE_400_4: 'JPG, JPEG, PNG 이미지만 올릴 수 있어요.',
} as const;
export type FileErrorCode = keyof typeof FILE_ERROR_REASON;
export const fileError = (request: Request, code: FileErrorCode) =>
  fail(request, 400, code, FILE_ERROR_REASON[code]);

/**
 * 저장 API(PM-2 · PH-4 · PE-4)가 새 이미지 key를 받을 때(백엔드 `UploadedImageVerifier.accept`, #1014).
 * 이 mock이 발급한 key면 같은 경로의 **새 UUID key로 옮긴 key**를 돌려주고 `commit()`에서 원본을 지운다(저장이 성공했을 때만 —
 * 롤백되면 원본이 남아 같은 key로 다시 저장할 수 있다). 이미 옮긴 원본을 다시 보내면 `FILE_400_2`.
 * S3 PUT은 브라우저 쪽(가짜 S3)이라 mock은 크기 · 형식을 모른다 — `FILE_400_3`·`4`는 테스트가 응답을 바꿔 흉내 낸다.
 * 이 mock이 발급하지 않은 key(테스트가 만든 key · 이미 저장된 key)는 확인하지 않고 그대로 둔다.
 */
export function acceptUploadedKey(
  key: string,
): { error: FileErrorCode } | { key: string; commit: () => void } {
  const upload = uploads.get(key);
  if (!upload) return { key, commit: () => {} };
  if (upload.moved) return { error: 'FILE_400_2' };
  const moved = key.replace(/[0-9a-f-]{36}(\.[a-z]+)$/, `${uuidOf()}$1`);
  return { key: moved, commit: () => (upload.moved = true) };
}

async function readBody(request: Request) {
  return (await request.json().catch(() => ({}))) as { purpose?: unknown; extension?: unknown };
}

/**
 * 이미지 업로드 발급 3종(PH-15 · PE-10 · PM-3) + S3 PUT.
 * 기본 `handlers`(handlers.ts)에 포함된다.
 */
export const uploadHandlers = [
  http.post('*/api/v2/hosts/:hostId/images', async ({ request, params }) => {
    const body = await readBody(request);
    return ok({ purpose: body.purpose, ...issue(`host/${String(params.hostId)}`, body.extension) });
  }),
  http.post('*/api/v2/events/:eventId/images', async ({ request, params }) => {
    const body = await readBody(request);
    return ok({
      purpose: body.purpose,
      ...issue(`event/${String(params.eventId)}`, body.extension),
    });
  }),
  http.post('*/api/v2/me/images', async ({ request }) => {
    const body = await readBody(request);
    return ok(issue('user/1', body.extension));
  }),
  http.put(`${MOCK_S3_ORIGIN}/*`, () => new HttpResponse(null, { status: 200 })),
];
