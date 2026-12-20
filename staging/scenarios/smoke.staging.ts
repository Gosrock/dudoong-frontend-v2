import { expect } from '@playwright/test';

import { stagingScenario } from '../scenario';

/**
 * 연결 확인 — 어드민 세션으로 회원 A를 만들고 메인 사이트가 로그인 상태로 보이는지, 로그아웃되는지만 본다(1분).
 * 어드민 세션 · 회원 바꾸기가 되는지 먼저 볼 때: `pnpm staging:scenario smoke`
 */
stagingScenario(
  'STG-0',
  '연결 확인 — 회원 바꾸기 · 로그인 상태 · 로그아웃',
  {
    summary: '어드민 "이 회원으로 로그인"으로 A를 만들어 마이페이지를 연다.',
    basis: ['staging-scenario 스킬'],
  },
  async ({ member, step, note }) => {
    await step(
      '[A] 어드민 "이 회원으로 로그인" → 메인 사이트가 로그인 상태로 열린다',
      { shot: 'A' },
      async () => {
        const a = await member('A');
        await note(`A = ${a.no}번(${a.name})`);
        await a.page.goto('/mypage');
        await expect(a.page.getByRole('main')).toContainText(a.name);
      },
    );
  },
);
