import fs from 'node:fs';
import path from 'node:path';

import { expect } from '@playwright/test';

import { stagingScenario } from '../scenario';

/**
 * `--keep`으로 미룬 full-cycle 정리 — 지난 실행의 `run-data.json`(공연 · 호스트 id)을 읽어 A가 화면으로 공연을 취소한다.
 * `pnpm staging:scenario cleanup` (다른 실행이면 `STAGING_CLEANUP_FROM=<리포트 폴더>`).
 */
const from =
  process.env.STAGING_CLEANUP_FROM ??
  path.resolve(__dirname, '..', '..', 'qa', 'reports', 'staging', 'full-cycle', 'latest');

stagingScenario(
  'STG-C',
  'full-cycle --keep 정리 — 대시보드 [공연 취소하기]',
  {
    summary: `지난 full-cycle(--keep)이 남긴 공연을 A가 대시보드에서 취소한다(사유 · 확인 체크). 읽는 곳: ${path.basename(fs.realpathSync(from))}`,
    basis: ['사용자 요청 2026-12-21 — 정리도 화면으로'],
  },
  async ({ member, step, note, leftover }) => {
    const run = JSON.parse(fs.readFileSync(path.join(from, 'run-data.json'), 'utf8')) as {
      eventId?: number;
      hostId?: number;
      bJoinedId?: number;
    };
    await step(
      '[A] 대시보드 [공연 취소하기] → 사유 · 확인 체크 → [취소하기]',
      { shot: 'A' },
      async () => {
        if (!run.eventId) throw new Error('run-data.json에 공연이 없다');
        const a = await member('A');
        await a.page.goto(`/hosting/events/${run.eventId}/dashboard`);
        await a.page.waitForLoadState('networkidle', { timeout: 45_000 }).catch(() => {});
        await a.page.getByRole('button', { name: '공연 취소하기' }).click();
        const dialog = a.page.getByRole('dialog', { name: '공연을 취소할까요?' });
        await dialog.getByRole('textbox', { name: '취소 사유' }).fill('[E2E] 시나리오 정리');
        await dialog.getByRole('checkbox').check();
        const canceled = a.page.waitForResponse(
          (r) => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/cancel'),
          { timeout: 60_000 },
        );
        await dialog.getByRole('button', { name: '취소하기', exact: true }).click();
        const body = (await (await canceled).json()) as {
          data?: { remaining: number; failed: number };
        };
        await note(
          `공연 ${run.eventId} 취소 — 남은 주문 ${body.data?.remaining ?? '?'} · 실패 ${body.data?.failed ?? '?'}`,
        );
        await expect(a.page.getByTestId('event-canceled')).toContainText('취소된 공연이에요.');
        await expect(dialog).toHaveCount(0);
        leftover(
          `공연 ${run.eventId} — 취소됨(삭제 불가: 등록 · 발급 티켓). 주문 · 티켓 · 알림 기록이 남는다`,
        );
        leftover(`호스트 ${String(run.hostId)} — 등록한 공연이 있어 지울 수 없다(HOST_400_22)`);
        if (run.bJoinedId) leftover(`호스트 ${String(run.hostId)}의 매니저 멤버십(B)`);
      },
    );
  },
);
