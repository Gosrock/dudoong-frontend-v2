import type { Page } from '@playwright/test';

import {
  markTicketCanceled,
  resetTicketStore as resetMyTicketStore,
  TICKET_UUID,
} from '@/api/__mocks__/fixtures/my-ticket';
import { resetHostMockState } from '@/api/__mocks__/host.handlers';
import { resetHostingStore } from '@/api/__mocks__/hosting.handlers';

import { setMockSession } from './support/auth';
import { installQrCamera, showQr } from './support/camera';
import { expect, test } from './support/fixtures';

/**
 * [호스트가 스캔]을 라이브러리 판독까지 거쳐 본다(코드 전수 리뷰 6-1 · 6-2 · 6-3). 카메라 영상만 가짜다(`support/camera.ts`).
 * 판독 값 주입으로 보는 상태 · 요청은 `hosting-checkin.spec.ts`.
 */
const resetStores = () => {
  resetHostMockState();
  resetHostingStore();
  resetMyTicketStore();
};
test.beforeEach(async ({ page }) => {
  resetStores();
  await installQrCamera(page);
  await setMockSession(page, 'loggedIn');
});
test.afterEach(resetStores);

const A = TICKET_UUID.approved;
const B = TICKET_UUID.received;
const result = (page: Page) => page.getByRole('region', { name: '스캔 결과' });

async function open(page: Page) {
  await page.goto('/hosting/events/101/qr');
  await expect(page.getByTestId('host-scan')).toHaveAttribute('data-camera', 'live');
}
const bodies = (page: Page) => {
  const sent: string[] = [];
  page.on('request', (r) => {
    if (r.method() === 'POST' && r.url().endsWith('/check-ins'))
      sent.push((r.postDataJSON() as { ticketUuid: string }).ticketUuid);
  });
  return sent;
};

test('6-1 같은 QR을 치웠다가 다시 비추면 다시 읽는다 — 이미 입장', async ({ page }) => {
  const sent = bodies(page);
  await open(page);
  await showQr(page, [A]);
  await expect(result(page)).toHaveAttribute('data-result', 'ENTERED');
  await showQr(page, []);
  await page.waitForTimeout(3_800);
  await showQr(page, [A]);
  await expect(result(page)).toHaveAttribute('data-result', 'ALREADY_ENTERED');
  expect(sent).toEqual([A, A]);
});

test('6-1 계속 비추고 있는 QR은 쿨다운이 지나도 다시 보내지 않는다', async ({ page }) => {
  const sent = bodies(page);
  await open(page);
  await showQr(page, [A]);
  await expect(result(page)).toHaveAttribute('data-result', 'ENTERED');
  await page.waitForTimeout(5_000);
  await expect(result(page)).toHaveAttribute('data-result', 'ENTERED');
  expect(sent).toEqual([A]);
});

test('6-2 QR 두 개가 같이 잡히면 둘 다 한 번씩 처리한다', async ({ page }) => {
  const sent = bodies(page);
  await open(page);
  await showQr(page, [A, B]);
  await expect.poll(() => [...sent].sort()).toEqual([A, B].sort());
  await page.waitForTimeout(4_000);
  expect(sent).toHaveLength(2);
});

test('옆에 걸린 포스터 QR은 티켓 결과를 덮거나 스캔을 멈추지 않는다', async ({ page }) => {
  const poster = 'https://dudoong.com/e/1';
  const sent = bodies(page);
  await open(page);
  await showQr(page, [A, poster]);
  await expect(result(page)).toHaveAttribute('data-result', 'ENTERED');
  await showQr(page, [poster]);
  await page.waitForTimeout(4_000);
  await expect(result(page)).toHaveAttribute('data-result', 'ENTERED');
  await showQr(page, [B, poster]);
  await expect.poll(() => sent).toEqual([A, B]);
  await expect(result(page)).toHaveAttribute('data-result', 'ENTERED');
});

test('6-3 취소된 티켓 뒤에 바로 다음 티켓을 비춰도 취소 결과가 남고, [다음 스캔]을 눌러야 넘어간다', async ({
  page,
}) => {
  markTicketCanceled(B);
  await open(page);
  await page.route('**/api/v2/events/101/check-ins', async (route) => {
    await new Promise((r) => setTimeout(r, 1_500));
    await route.continue();
  });
  await showQr(page, [B]);
  await expect(result(page)).toHaveAttribute('data-status', 'checking');
  await showQr(page, [A]);
  await expect(result(page)).toHaveAttribute('data-result', 'CANCELED');
  await page.waitForTimeout(2_500);
  await expect(result(page)).toHaveAttribute('data-result', 'CANCELED');
  await result(page).getByRole('button', { name: '다음 스캔' }).click();
  await expect(result(page)).toHaveAttribute('data-result', 'ENTERED');
});
