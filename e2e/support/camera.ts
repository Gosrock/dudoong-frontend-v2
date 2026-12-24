import { createRequire } from 'node:module';
import path from 'node:path';

import type { Page } from '@playwright/test';

/**
 * 가짜 카메라 — `getUserMedia`만 캔버스 영상으로 바꾼다. 그 뒤(영상 → `@yudiel/react-qr-scanner` → zxing wasm → `onScan`)는
 * 실제와 같은 길이다. 판독 값 주입(`dd:qr-scan`)은 라이브러리를 거치지 않아 라이브러리의 중복 제거 문제를 보지 못한다
 * (코드 전수 리뷰 2026-12-24, 6-1 · 6-2).
 */

type QrFactory = (
  type: 0,
  level: 'M',
) => {
  addData(v: string): void;
  make(): void;
  getModuleCount(): number;
  isDark(row: number, col: number): boolean;
};

// `qr-code-styling`이 쓰는 `qrcode-generator` — pnpm은 끌어올리지 않아 그 패키지 자리에서 찾는다
const fromStyling = createRequire(
  createRequire(path.join(process.cwd(), 'package.json')).resolve('qr-code-styling'),
);

function qrRows(value: string): string[] {
  const qr = (fromStyling('qrcode-generator') as QrFactory)(0, 'M');
  qr.addData(value);
  qr.make();
  const n = qr.getModuleCount();
  return Array.from({ length: n }, (_, r) =>
    Array.from({ length: n }, (_, c) => (qr.isDark(r, c) ? '1' : '0')).join(''),
  );
}

type CameraWindow = Window & { __ddCameraCodes?: string[][] };

/** 페이지를 열기 전에 부른다 */
export async function installQrCamera(page: Page) {
  await page.addInitScript(() => {
    if (!navigator.mediaDevices) return;
    navigator.mediaDevices.getUserMedia = async () => {
      const c = document.createElement('canvas');
      c.width = 1000;
      c.height = 500;
      const ctx = c.getContext('2d')!;
      setInterval(() => {
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.fillStyle = '#000';
        ((window as CameraWindow).__ddCameraCodes ?? []).forEach((rows, i) => {
          const px = Math.floor(400 / rows.length);
          rows.forEach((row, y) =>
            [...row].forEach((dark, x) => {
              if (dark === '1') ctx.fillRect(50 + i * 500 + x * px, 50 + y * px, px, px);
            }),
          );
        });
      }, 50);
      return c.captureStream(20);
    };
  });
}

/** 카메라 앞에 QR을 놓는다(최대 2개, 왼쪽부터). 빈 배열이면 치운다 */
export async function showQr(page: Page, values: string[]) {
  await page.evaluate((codes) => {
    (window as CameraWindow).__ddCameraCodes = codes;
  }, values.map(qrRows));
}
