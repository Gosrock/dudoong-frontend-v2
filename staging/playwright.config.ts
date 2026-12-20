import path from 'node:path';

import { defineConfig, devices } from '@playwright/test';

import { STAGING_ORIGIN } from './guard';

/**
 * 스테이징 시나리오(`pnpm staging:scenario <이름>` → staging/run.mjs가 STAGING_SCENARIO·QA_REPORT_DIR를 넣어 부른다).
 * 가짜 백엔드도 앱 빌드도 없다 — 실제 스테이징(https://staging.dudoong.com)에 붙는다.
 * e2e(`playwright.config.ts` — testDir ./e2e)와 QA(`qa/playwright.config.ts` — ./scenarios)는 이 폴더를 집지 않는다.
 * PR CI(`pr-gate.yml`)도 돌리지 않는다.
 */
const scenario = process.env.STAGING_SCENARIO ?? 'all';
const reportDir = path.resolve(
  process.env.QA_REPORT_DIR ??
    path.join(__dirname, '..', 'qa', 'reports', 'staging', scenario, 'latest'),
);

export default defineConfig({
  testDir: './scenarios',
  testMatch: scenario === 'all' ? '**/*.staging.ts' : `${scenario}.staging.ts`,
  // all에는 정리(cleanup — 지난 --keep 실행을 취소)를 넣지 않는다
  testIgnore: scenario === 'all' ? '**/cleanup.staging.ts' : undefined,
  outputDir: path.join(reportDir, 'test-results'),
  // 회원 세션 · 만든 데이터가 서로 기대므로 한 줄로
  workers: 1,
  fullyParallel: false,
  retries: 0,
  // 전체 사이클은 단계가 많다(회원 4명 로그인 · 단계 30여 개)
  timeout: 30 * 60_000,
  expect: { timeout: 20_000 },
  use: {
    ...devices['Desktop Chrome'],
    baseURL: STAGING_ORIGIN,
    locale: 'ko-KR',
    timezoneId: 'Asia/Seoul',
    actionTimeout: 30_000,
    navigationTimeout: 30_000,
    headless: process.env.STAGING_HEADED !== '1',
    // QR 체크인 화면이 카메라를 연다 — 가짜 장치로 권한 창 없이
    permissions: ['camera'],
    launchOptions: {
      args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
    },
  },
  projects: [{ name: 'staging' }],
  reporter: [['list'], ['../qa/reporter.ts']],
});
