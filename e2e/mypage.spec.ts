import type { Page } from '@playwright/test';

import { MISSING_ORDER_UUID, P9_ORDER } from '@/api/__mocks__/fixtures/order';
import { resetMeStore } from '@/api/__mocks__/me.handlers';
import { resetOrderStore } from '@/api/__mocks__/order.handlers';
import { MOCK_S3_ORIGIN } from '@/api/__mocks__/upload-handlers';

import { setMockSession } from './support/auth';
import { expect, test } from './support/fixtures';

/**
 * 1×1 JPEG — 실제로 디코딩된다. 머리 · 꼬리만 있는 4바이트를 주면 `UploadedImage`가 디코딩 실패를 보고 자리표시로 바꿔,
 * 그 전에 이미지를 본 회차만 통과했다(main e2e가 가끔 실패한 원인, 2026-12-23)
 */
const POSTER_JPEG = Buffer.from(
  '/9j/wAARCAABAAEDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9sAQwAbGxsbGxsvGxsvQi8vL0JZQkJCQllwWVlZWVlwiHBwcHBwcIiIiIiIiIiIo6Ojo6Ojvr6+vr7V1dXV1dXV1dXV/9sAQwEhIyM2MjZdMjJd35d8l9/f39/f39/f39/f39/f39/f39/f39/f39/f39/f39/f39/f39/f39/f39/f39/f39/f/90ABAAB/9oADAMBAAIRAxEAPwCSiiivQJP/2Q==',
  'base64',
);

/**
 * P9-L 라우트 로직 — 마이페이지·주문내역·주문상세·관심 호스트·아카이빙(모두 보호, 브라우저 조회). 상태 코드·이동만 본다
 * (최소 마크업, 화면 모양은 V).
 */
test.beforeEach(() => {
  resetOrderStore();
  resetMeStore();
});

test.describe('마이페이지(보호)', () => {
  for (const path of ['/mypage', '/orders', '/mypage/following', '/mypage/archive']) {
    test(`비로그인으로 ${path}에 오면 로그인으로 가고 돌아올 곳이 남는다`, async ({ page }) => {
      await setMockSession(page, 'anonymous');
      await page.goto(path);
      await expect(page).toHaveURL(`/login?redirect=${encodeURIComponent(path)}`);
    });
  }

  test('마이페이지 → 관심 호스트 · 아카이빙 · 주문내역으로 이동한다(서버 조회 없음)', async ({
    page,
    mockApi,
  }, testInfo) => {
    await setMockSession(page, 'loggedIn');
    const res = await page.goto('/mypage');
    expect(res?.status()).toBe(200);
    await expect(page.getByTestId('profile-name')).toHaveText('두둥이');
    // PC는 화면 안 바로가기, 모바일은 햄버거 메뉴(#911 · #912)
    const shortcut = async (name: RegExp) => {
      if (testInfo.project.name === 'mobile') {
        await page.goto('/');
        await page.getByRole('button', { name: '메뉴 열기' }).click();
      }
      await page.getByRole('link', { name }).click();
    };
    await shortcut(/관심 호스트/);
    await expect(page).toHaveURL('/mypage/following');
    await expect(page.getByTestId('following-host').first()).toBeVisible();
    await page.goBack();
    await shortcut(/지난 .+ 아카이빙/);
    await expect(page).toHaveURL('/mypage/archive');
    await expect(page.getByTestId('archive-event').first()).toBeVisible();
    expect(
      mockApi
        .calls()
        .filter((c) => c.path.startsWith('/api/v2/me'))
        .every((c) => c.from === 'browser'),
    ).toBe(true);
  });
});

test.describe('주문내역 → 주문상세', () => {
  test('목록 행을 누르면 그 주문의 상세 주소로 가고, 상세는 O-3을 브라우저에서 한 번 읽는다', async ({
    page,
    mockApi,
  }) => {
    await setMockSession(page, 'loggedIn');
    const res = await page.goto('/orders');
    expect(res?.status()).toBe(200);
    const row = page
      .getByTestId('order-row')
      .filter({ has: page.locator(`a[href="/orders/${P9_ORDER.approvedPaid}"]`) });
    await expect(row.getByTestId('order-status')).toHaveText('승인완료');
    await row.getByRole('link').click();
    await expect(page).toHaveURL(`/orders/${P9_ORDER.approvedPaid}`);
    // 앞 화면(주문내역)은 숨긴 채 DOM에 남는다(Activity) — 상세 <main>으로 좁힌다
    const detail = page.locator('main', {
      has: page.getByRole('heading', { name: '주문상세' }),
    });
    await expect(detail.getByTestId('order-no')).toHaveText('R9000001');
    await expect(detail.getByTestId('order-status')).toHaveText('승인완료');
    await expect(detail.getByRole('button', { name: '주문취소' })).toBeVisible();
    const reads = mockApi
      .calls()
      .filter((c) => c.path === `/api/v2/me/orders/${P9_ORDER.approvedPaid}`);
    expect(reads.map((c) => [c.from, c.status])).toEqual([['browser', 200]]);
  });

  test('남의(없는) 주문 주소는 공용 404 안내', async ({ page }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto(`/orders/${MISSING_ORDER_UUID}`);
    await expect(page.getByText('주문을 찾을 수 없어요')).toBeVisible();
  });

  test('삭제된 공연의 주문상세는 공연 정보 없이 열리고 취소·문의 입구가 없다', async ({ page }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto(`/orders/${P9_ORDER.deletedEvent}`);
    await expect(page.getByTestId('event-removed')).toBeVisible();
    await expect(page.getByRole('button', { name: '주문취소' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: '호스트 문의' })).toHaveCount(0);
  });

  test('선물 대기 티켓이 있는 주문은 [주문취소] 대신 선물 안내', async ({ page }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto(`/orders/${P9_ORDER.giftPending}`);
    await expect(page.getByTestId('gift-blocks-cancel')).toHaveText(
      '선물을 먼저 취소하거나 돌려받아 주세요',
    );
    // 취소할 수 없는 진행 중 주문은 [주문취소 요청하기]를 비활성으로 둔다(GUI 2420:5508 — Design Sync #565)
    await expect(page.getByRole('button', { name: '주문취소 요청하기' })).toBeDisabled();
    await expect(page.getByRole('button', { name: '주문취소', exact: true })).toHaveCount(0);
  });

  test('호스트 문의는 열 때 GP-3을 쿠키와 함께(브라우저) 한 번 읽는다', async ({
    page,
    mockApi,
  }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto(`/orders/${P9_ORDER.approvedPaid}`);
    await expect(page.getByTestId('order-no')).toBeVisible();
    expect(mockApi.calls().filter((c) => c.path === '/api/v2/events/101')).toEqual([]);
    await page.getByRole('button', { name: '호스트 문의' }).click();
    // 공연 상세와 같은 호스트 연락처 시트 — 전화 아이콘 → 팝업에 원문
    await page
      .getByRole('dialog', { name: '호스트 연락처' })
      .getByRole('button', { name: '연락처 보기 — 전화' })
      .click();
    await expect(page.getByText('010-1234-5678')).toBeVisible();
    expect(
      mockApi
        .calls()
        .filter((c) => c.path === '/api/v2/events/101')
        .map((c) => c.from),
    ).toEqual(['browser']);
  });
});

test.describe('아카이빙', () => {
  test('orderUuid가 없는 공연은 주문상세로 가지 않고, 있는 공연은 그 주문상세로 간다', async ({
    page,
  }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto('/mypage/archive');
    const jazz = page.getByTestId('archive-event').filter({ hasText: '여름밤 재즈' });
    await expect(jazz).toBeVisible();
    await expect(jazz.getByRole('link')).toHaveCount(0);
    await page
      .getByTestId('archive-event')
      .filter({ hasText: '고스락 제36회 정기공연' })
      .getByRole('link')
      .click();
    await expect(page).toHaveURL(`/orders/${P9_ORDER.pastWithGift}`);
    await expect(page.getByTestId('order-no')).toHaveText('R9000005');
  });

  test('포스터를 누르면 크게 보기가 열리고 [이미지 저장]은 공연 이름으로 내려받는다 — 받지 못하면 새 탭으로 연다', async ({
    page,
  }) => {
    let fail = false;
    // 새 탭(noopener)도 받도록 컨텍스트에 건다
    await page.context().route(
      (url) => url.href.startsWith('https://image.mock.dudoong.test'),
      (route) =>
        fail
          ? route.fulfill({ status: 403, body: '' })
          : route.fulfill({
              status: 200,
              contentType: 'image/jpeg',
              headers: { 'access-control-allow-origin': '*' },
              body: POSTER_JPEG,
            }),
    );
    await setMockSession(page, 'loggedIn');
    await page.goto('/mypage/archive');
    // 포스터가 없는 공연은 버튼이 아니다
    await expect(
      page
        .getByTestId('archive-event')
        .filter({ hasText: '고스락 제35회 정기공연' })
        .getByRole('button'),
    ).toHaveCount(0);
    await page.getByRole('button', { name: '고스락 제36회 정기공연 포스터 크게 보기' }).click();
    const viewer = page.getByRole('dialog', { name: '고스락 제36회 정기공연' });
    await expect(viewer.getByRole('img', { name: '고스락 제36회 정기공연 포스터' })).toBeVisible();
    // 포스터를 눌러도 주문상세로 가지 않는다
    await expect(page).toHaveURL('/mypage/archive');
    const download = page.waitForEvent('download');
    await viewer.getByRole('button', { name: '이미지 저장' }).click();
    expect((await download).suggestedFilename()).toBe('고스락 제36회 정기공연.jpeg');

    fail = true;
    const popup = page.waitForEvent('popup');
    await viewer.getByRole('button', { name: '이미지 저장' }).click();
    expect((await popup).url()).toBe('https://image.mock.dudoong.test/event/90/poster.jpeg');
    // 뒤로가기가 닫는다(patterns §6)
    await page.goBack();
    await expect(viewer).toHaveCount(0);
    await expect(page).toHaveURL('/mypage/archive');
  });
});

/** JPEG 프레임 머리(SOF0 · SOF2)의 가로 · 세로 */
function jpegSizeOf(buf: Buffer): { width: number; height: number } | null {
  let i = 2;
  while (i + 9 < buf.length && buf[i] === 0xff) {
    const marker = buf[i + 1]!;
    if (marker === 0xc0 || marker === 0xc2) {
      return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    }
    i += 2 + buf.readUInt16BE(i + 2);
  }
  return null;
}

test.describe('프로필 이미지 — 올리기 전 브라우저에서 줄이기(#465)', () => {
  /** 가짜 S3 PUT을 받아 형식 · 크기 · 앞 바이트를 기록하고, 발급 요청 본문도 기록한다 */
  async function recordUpload(page: Page) {
    const issued: unknown[] = [];
    const puts: {
      contentType: string | undefined;
      size: number;
      head: string;
      jpegSize: { width: number; height: number } | null;
    }[] = [];
    await page.route('**/api/v2/me/images', async (route) => {
      issued.push(route.request().postDataJSON());
      await route.continue();
    });
    await page.route(`${MOCK_S3_ORIGIN}/**`, async (route) => {
      const req = route.request();
      if (req.method() === 'PUT') {
        const body = req.postDataBuffer() ?? Buffer.alloc(0);
        puts.push({
          contentType: req.headers()['content-type'],
          size: body.length,
          head: body.subarray(0, 4).toString('hex'),
          jpegSize: jpegSizeOf(body),
        });
      }
      await route.fulfill({
        status: 200,
        headers: {
          'access-control-allow-origin': '*',
          'access-control-allow-methods': 'PUT',
          'access-control-allow-headers': 'content-type',
        },
        body: '',
      });
    });
    return { issued, puts };
  }

  /** 브라우저 canvas로 PNG를 만들어 프로필 파일 칸에 넣는다 — 원본 크기(바이트)를 돌려준다 */
  async function pickCanvasPng(
    page: Page,
    opts: { width: number; height: number; transparent: boolean },
  ) {
    return page.locator('input[type=file]').evaluate(async (input: HTMLInputElement, o) => {
      const canvas = document.createElement('canvas');
      canvas.width = o.width;
      canvas.height = o.height;
      const ctx = canvas.getContext('2d')!;
      const img = ctx.createImageData(o.width, o.height);
      // 잡음 — PNG가 잘 줄지 않아 JPEG로 바꾸면 작아진다
      for (let i = 0; i < img.data.length; i += 4) {
        img.data[i] = (i * 7919) % 251;
        img.data[i + 1] = (i * 104729) % 241;
        img.data[i + 2] = (i * 15485863) % 239;
        img.data[i + 3] = o.transparent && (i / 4) % 10 === 0 ? 0 : 255;
      }
      ctx.putImageData(img, 0, 0);
      const blob = await new Promise<Blob>((r) => canvas.toBlob((b) => r(b!), 'image/png'));
      const file = new File([blob], 'scan.png', { type: 'image/png' });
      const dt = new DataTransfer();
      dt.items.add(file);
      input.files = dt.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
      return file.size;
    }, opts);
  }

  test('불투명 PNG(긴 변 2600)는 JPEG로 줄여 JPEG 발급 + image/jpeg PUT, 저장 응답 주소로 바뀐다', async ({
    page,
    mockApi,
  }) => {
    const { issued, puts } = await recordUpload(page);
    await setMockSession(page, 'loggedIn');
    await page.goto('/mypage');
    const original = await pickCanvasPng(page, { width: 2600, height: 1300, transparent: false });
    await expect.poll(() => mockApi.calls().filter((c) => c.method === 'PATCH').length).toBe(1);
    expect(issued).toEqual([{ extension: 'JPEG' }]);
    expect(puts).toHaveLength(1);
    expect(puts[0]!.contentType).toBe('image/jpeg');
    expect(puts[0]!.head.startsWith('ffd8')).toBe(true);
    // 긴 변 2000 · 비율 유지
    expect(puts[0]!.jpegSize).toEqual({ width: 2000, height: 1000 });
    expect(puts[0]!.size).toBeLessThan(original);
    expect(mockApi.calls().filter((c) => c.method === 'PATCH')[0]!.status).toBe(200);
  });

  test('실제 투명 픽셀이 있는 PNG는 PNG 그대로(PNG 발급 + image/png PUT)', async ({
    page,
    mockApi,
  }) => {
    const { issued, puts } = await recordUpload(page);
    await setMockSession(page, 'loggedIn');
    await page.goto('/mypage');
    await pickCanvasPng(page, { width: 300, height: 200, transparent: true });
    await expect.poll(() => mockApi.calls().filter((c) => c.method === 'PATCH').length).toBe(1);
    expect(issued).toEqual([{ extension: 'PNG' }]);
    expect(puts.map((p) => [p.contentType, p.head])).toEqual([['image/png', '89504e47']]);
  });
});
