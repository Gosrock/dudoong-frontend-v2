import fs from 'node:fs';
import path from 'node:path';

import { type Browser, type Page, type Request, test, type TestInfo } from '@playwright/test';

import { QA, type StepLog } from '../qa/scenario';
import { adminContext, asMember, type MemberSession } from './as-member';
import { redactSecrets } from './guard';
import { describeMembers, type Members, resolveMembers, type Role } from './members';

/**
 * 스테이징 시나리오 DSL(`staging/scenarios/<이름>.staging.ts`). 스킬: .claude/skills/staging-scenario/SKILL.md
 *
 * qa/scenario.ts와 다른 점:
 * - **실패해도 끝까지 간다.** 단계가 던지면 실패로 적고 다음 단계로 간다. 시나리오 전체는 끝에 실패로 표시한다.
 * - 단계가 `needs`로 앞 단계 결과(`data` 키)에 기대는데 그 값이 없으면 **건너뜀**으로 적는다.
 * - 회원은 `member('A')`로 처음 부를 때 어드민 "이 회원으로 로그인"으로 만들고(회원마다 새 브라우저 컨텍스트),
 *   시나리오가 끝나면 모두 로그아웃한다(서버 세션 상한 10개 — api-contract §9).
 * 리포트는 qa/reporter.ts를 그대로 쓴다(qa/reports/staging/<이름>/).
 */

export type Data = Record<string, unknown>;

/** 관객은 모바일, 호스트 쪽은 PC(관객 · 호스팅 모두 1024부터 PC — patterns §1) */
const VIEWPORT: Record<Role, { viewport: { width: number; height: number }; isMobile: boolean }> = {
  A: { viewport: { width: 1280, height: 900 }, isMobile: false },
  B: { viewport: { width: 1280, height: 900 }, isMobile: false },
  C: { viewport: { width: 390, height: 844 }, isMobile: true },
  D: { viewport: { width: 390, height: 844 }, isMobile: true },
};

export type StagingStepOptions = {
  /** 이 단계가 기대는 앞 단계 결과(`data` 키). 하나라도 없으면 건너뛴다 */
  needs?: string[];
  /** 끝난 뒤(실패해도) 이 회원 화면을 찍는다. 없으면 찍지 않는다 */
  shot?: Role;
  /** 페이지 전체를 찍는다. 기본 false(스테이징 화면은 길다) */
  fullPage?: boolean;
  /**
   * 스테이징이 멈춰(요청이 프론트 10초 타임아웃에 끊김 — `ERR_ABORTED`) 실패하면 15초 뒤 한 번 더 한다.
   * 다시 해도 같은 결과인 단계(화면 열기 · 확인 · 같은 값 저장)에만 켠다 — 만들기 · 보내기는 서버에 이미 반영됐을 수 있어 켜지 않는다
   */
  retry?: boolean;
};

export type StagingContext = {
  browser: Browser;
  members: Members;
  testInfo: TestInfo;
  /** 단계 사이에 넘기는 값(만든 호스트 id 등). 리포트에는 나가지 않는다 */
  data: Data;
  /** 그 역할의 회원 세션. 처음 부르면 로그인한다(실패하면 던진다 — 단계 안에서 부른다) */
  member: (role: Role) => Promise<MemberSession>;
  /** 단계 하나. 제목은 "[역할] 무엇을 하면 무엇이 보인다" */
  step: (title: string, options: StagingStepOptions, body: () => Promise<void>) => Promise<void>;
  /** 리포트에 남길 줄(값 · 상태). 토큰 · 쿠키 · 계좌번호 · 입금자명은 넣지 않는다 */
  note: (text: string) => Promise<void>;
  /** 시나리오가 만들었는데 지우지 못한 데이터 — 리포트 끝 "남은 데이터"에 모인다 */
  leftover: (text: string) => void;
};

type Meta = { summary: string; basis: string[] };

/** 이 이름표 옆 값은 캡처에서 가린다(계좌 · 입금자 — 규칙: 리포트에 남기지 않는다) */
const SENSITIVE_LABELS = ['입금자명', '예금주', '계좌번호', '결제계좌', '환불 계좌'];

/**
 * 캡처 전에 민감한 값에 `data-stg-mask`를 단다 — 이름표(위 목록)와 같은 줄의 나머지 칸, 숫자 8자리 이상이 이어진 글자,
 * 입력칸(예금주 · 계좌번호). Playwright `mask`가 그 자리를 칠한다.
 */
async function markSensitive(page: Page) {
  await page
    .evaluate((labels) => {
      const mark = (el: Element | null | undefined) => el?.setAttribute('data-stg-mask', '');
      const leaves = Array.from(document.querySelectorAll('body *')).filter(
        (el) => el.children.length === 0 && (el.textContent ?? '').trim() !== '',
      );
      for (const el of leaves) {
        const text = (el.textContent ?? '').trim();
        // 숫자 10자리 이상(계좌 · 전화). 주문 · 티켓 번호(R1001712 · T1002057)와 날짜는 남긴다
        if (/^[\d -]+$/.test(text) && text.replace(/\D/g, '').length >= 10) mark(el);
        if (labels.includes(text)) {
          // 이름표에서 위로 올라가 형제가 있는 칸을 찾고, 그 다음 칸(값)을 가린다
          let node: Element = el;
          while (node.parentElement && node.parentElement.children.length === 1)
            node = node.parentElement;
          mark(node.nextElementSibling);
        }
      }
      for (const input of Array.from(document.querySelectorAll('input'))) {
        const names = [
          input.getAttribute('aria-label') ?? '',
          ...Array.from(input.labels ?? []).map((l) =>
            (l.textContent ?? '').replace('*', '').trim(),
          ),
        ];
        if (names.some((n) => labels.includes(n))) mark(input);
      }
    }, SENSITIVE_LABELS)
    .catch(() => {});
}

export function stagingScenario(
  id: string,
  title: string,
  meta: Meta,
  body: (ctx: StagingContext) => Promise<void>,
) {
  test(`${id} ${title}`, async ({ browser }, testInfo) => {
    // 단계 밖에서 난 오류(어드민 확인 · 로그인 · 정리)도 리포터가 콘솔 · 리포트에 원문을 찍는다 — 쿠키를 가려서 다시 던진다
    try {
      await run(browser, testInfo);
    } catch (e) {
      throw new Error(redactSecrets(e instanceof Error ? e.message : String(e)));
    }
  });

  async function run(browser: Browser, testInfo: TestInfo) {
    const members = resolveMembers(process.env.STAGING_MEMBERS);
    testInfo.annotations.push({
      type: QA.meta,
      description: JSON.stringify({
        id,
        title,
        kind: '스테이징',
        summary: `${meta.summary} 회원: ${describeMembers(members)}.`,
        basis: meta.basis,
        mocks: 0,
      }),
    });

    const log: StepLog[] = [];
    const data: Data = {};
    const leftovers: string[] = [];
    const sessions = new Map<Role, MemberSession>();
    const admin = await adminContext(browser);

    const member = async (role: Role) => {
      const have = sessions.get(role);
      if (have) {
        // 실행 중 세션이 끊긴 적이 있다(재발급 거절 → 화면이 쿠키를 지움) — 끊겼으면 기록하고 다시 로그인한다
        const alive = await have.api('GET', 'me').then(
          () => true,
          (e: unknown) => !(e instanceof Error && /HTTP 401/.test(e.message)),
        );
        if (alive) return have;
        await note(
          `[${role}·${have.no}] 세션이 실행 중 끊겨(401) 다시 로그인했다 — 백엔드 확인 거리`,
        );
        await have.page
          .context()
          .close()
          .catch(() => {});
        sessions.delete(role);
      }
      const session = await asMember(admin, members[role], { role, ...VIEWPORT[role] });
      sessions.set(role, session);
      watch(role, session.page);
      return session;
    };

    // 회원 화면의 API 실패 · 페이지 오류 — 단계가 실패하면 그 단계 동안 생긴 것을 붙인다(프론트 · 백엔드 · 일시 오류 가르기)
    const trouble: string[] = [];
    /** 5초를 넘긴 API 응답 · 끊긴 요청 — 보낸 시각과 함께 끝에 메모로 남긴다(백엔드가 그 시각의 서버 기록과 맞춰 본다) */
    const slow: string[] = [];
    const sentAt = new WeakMap<Request, number>();
    const clock = (ms: number) =>
      new Date(ms).toLocaleTimeString('en-GB', { timeZone: 'Asia/Seoul', hour12: false });
    /** 화면이 부른 API 수(경로별) — 스테이징 부하 확인용 */
    const counts = new Map<string, number>();
    const short = (url: string) =>
      new URL(url).pathname.replace(/\/[A-Za-z0-9_-]{30,}/g, '/…').replace(/^\/api\/v2/, '');
    const watch = (role: Role, page: Page) => {
      page.on('response', (r) => {
        if (r.url().includes('/api/') && r.status() >= 400) {
          trouble.push(`[${role}] ${r.request().method()} ${short(r.url())} → ${r.status()}`);
        }
      });
      page.on('request', (r) => {
        if (!r.url().includes('/api/')) return;
        sentAt.set(r, Date.now());
        const key = `${r.method()} ${short(r.url()).replace(/\/\d+/g, '/n')}`;
        counts.set(key, (counts.get(key) ?? 0) + 1);
      });
      page.on('requestfinished', (r) => {
        const t = r.timing();
        if (r.url().includes('/api/') && t.responseEnd > 5_000) {
          slow.push(
            `${clock(t.startTime)} [${role}] ${r.method()} ${short(r.url())} ${(t.responseEnd / 1000).toFixed(1)}초`,
          );
        }
      });
      page.on('requestfailed', (r) => {
        if (!r.url().includes('/api/')) return;
        const line = `[${role}] ${r.method()} ${short(r.url())} 실패(${r.failure()?.errorText ?? ''})`;
        trouble.push(line);
        // 화면을 옮기면 바로 끊기는 요청도 있다 — 5초 넘게 기다린 것만 지연으로 센다
        const from = sentAt.get(r);
        if (from && Date.now() - from > 5_000) {
          slow.push(`${clock(from)} ${line} ${((Date.now() - from) / 1000).toFixed(1)}초`);
        }
      });
      page.on('pageerror', (e) =>
        trouble.push(`[${role}] 페이지 오류: ${e.message.slice(0, 160)}`),
      );
    };

    const note: StagingContext['note'] = (text) =>
      testInfo.attach(QA.note, { body: redactSecrets(text), contentType: 'text/plain' });

    const capture = async (entry: StepLog, page: Page | undefined, fullPage: boolean) => {
      if (!page || page.isClosed() || page.url() === 'about:blank') return;
      try {
        entry.shot = QA.stepShot(entry.index);
        await markSensitive(page);
        await testInfo.attach(entry.shot, {
          body: await page.screenshot({
            fullPage,
            timeout: 15_000,
            mask: [page.locator('[data-stg-mask]')],
          }),
          contentType: 'image/png',
        });
      } catch {
        entry.shot = undefined;
      }
    };

    const step: StagingContext['step'] = async (stepTitle, options, stepBody) => {
      // "[A] …" → "[A·85] …" — 리포트에서 어느 회원인지 번호까지 보이게
      const titled = stepTitle.replace(/^\[([A-D])\]/, (_, r: Role) => `[${r}·${members[r]}]`);
      const entry: StepLog = { index: log.length + 1, title: titled, status: 'passed' };
      log.push(entry);
      const missing = (options.needs ?? []).filter(
        (k) => data[k] === undefined || data[k] === null,
      );
      if (missing.length) {
        entry.status = 'skipped';
        entry.error = `앞 단계 결과가 없어 건너뜀: ${missing.join(', ')}`;
        return;
      }
      trouble.length = 0;
      await test.step(titled, async () => {
        for (let attempt = 1; ; attempt += 1) {
          try {
            await stepBody();
            entry.status = 'passed';
            break;
          } catch (e) {
            if (e instanceof Error && e.name === 'StagingSkip') {
              // 일부러 미룬 단계(--keep 등) — 실패가 아니라 건너뜀
              entry.status = 'skipped';
              entry.error = e.message;
              break;
            }
            entry.status = 'failed';
            // Playwright 요청 오류의 호출 기록에는 쿠키 헤더가 찍힌다 — 리포트에 넣기 전에 지운다
            entry.error = redactSecrets(e instanceof Error ? e.message : String(e));
            if (trouble.length)
              entry.error += `\n\n이 단계의 API 실패 · 페이지 오류:\n- ${trouble.join('\n- ')}`;
            const stalled = trouble.some((t) => t.includes('ERR_ABORTED'));
            if (!options.retry || attempt > 1 || !stalled) break;
            await note(`${titled} — 스테이징 멈춤(요청 끊김)으로 실패해 15초 뒤 한 번 더 했다`);
            trouble.length = 0;
            await new Promise((r) => setTimeout(r, 15_000));
          }
        }
        if (options.shot) {
          await capture(entry, sessions.get(options.shot)?.page, options.fullPage ?? false);
        }
      });
    };

    try {
      await body({
        browser,
        members,
        testInfo,
        data,
        member,
        step,
        note,
        leftover: (t) => leftovers.push(t),
      });
    } finally {
      // 회원 세션 정리(로그아웃) — 실패해도 다른 회원은 계속
      for (const [role, s] of sessions) {
        try {
          await s.logout();
        } catch (e) {
          await note(`[${role}] 로그아웃 실패: ${e instanceof Error ? e.message : String(e)}`);
        }
      }
      await admin.close().catch(() => {});
      if (leftovers.length) await note(`남은 데이터(스테이징)\n- ${leftovers.join('\n- ')}`);
      const top = [...counts].sort((x, y) => y[1] - x[1]).slice(0, 12);
      await note(
        `화면이 부른 API ${[...counts.values()].reduce((x, y) => x + y, 0)}건(많은 순)\n- ${top.map(([k, v]) => `${k} ${v}`).join('\n- ')}`,
      );
      if (slow.length)
        await note(
          `5초 넘은 API 응답 · 끊긴 요청 ${slow.length}건(보낸 시각 KST)\n- ${slow.join('\n- ')}`,
        );
      // ego-browser 단계가 쓸 값(id · 회원 번호만 — 토큰 · 링크 값은 쓰지 않는다)
      const dir = process.env.QA_REPORT_DIR;
      if (dir) {
        const ids = Object.fromEntries(
          Object.entries(data).filter(([k, v]) => k.endsWith('Id') && typeof v === 'number'),
        );
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(
          path.join(dir, 'run-data.json'),
          JSON.stringify({ members, ...ids }, null, 2),
        );
      }
      await testInfo.attach(QA.steps, {
        body: JSON.stringify(log),
        contentType: 'application/json',
      });
    }

    const failed = log.filter((s) => s.status === 'failed');
    const skipped = log.filter((s) => s.status === 'skipped');
    if (failed.length) {
      throw new Error(
        `실패 ${failed.length}단계 · 건너뜀 ${skipped.length}단계 — ${failed.map((s) => `#${s.index}`).join(', ')}`,
      );
    }
  }
}

/** ego-browser로 사람 눈이 볼 항목 하나(스킬 "ego-browser 단계") */
export type EgoItem = { title: string; how: string };

/** ego.json(리포트 폴더) 한 줄 — Claude가 ego-browser로 본 뒤 적는다 */
type EgoResult = {
  title: string;
  status: 'passed' | 'failed' | 'skipped';
  /** 본 것 · 발견(토큰 · 쿠키 · 계좌번호 · 입금자명 금지) */
  note?: string;
  /** 캡처 경로(절대 또는 ego.json 기준 상대) */
  image?: string;
};

/**
 * ego-browser 체크리스트를 리포트의 한 시나리오로 낸다. 콘솔 실행 때는 모두 "건너뜀(아직 안 봄)"이고,
 * ego-browser로 본 뒤 `<리포트>/ego.json`을 적고 `pnpm staging:scenario <이름> --ego`를 하면 결과 · 캡처가 들어간
 * 같은 리포트가 새로 만들어진다(qa/reporter.ts `QA_MERGE_FROM`).
 */
export function egoChecklist(id: string, title: string, items: EgoItem[]) {
  test(`${id} ${title} (ego-browser)`, async ({}, testInfo) => {
    testInfo.annotations.push({
      type: QA.meta,
      description: JSON.stringify({
        id,
        title,
        kind: '스테이징',
        summary:
          '콘솔로 판정할 수 없는 것 — 사람이 ego-browser로 본다(.claude/skills/staging-scenario/SKILL.md "ego-browser 단계").',
        basis: ['staging-scenario 스킬'],
        mocks: 0,
      }),
    });
    const file = process.env.STAGING_EGO_FILE;
    const results: EgoResult[] =
      file && fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, 'utf8')) as EgoResult[]) : [];
    const log: StepLog[] = [];
    for (const [i, item] of items.entries()) {
      const r = results.find((x) => x.title === item.title);
      const entry: StepLog = {
        index: i + 1,
        title: item.title,
        status: r?.status ?? 'skipped',
        error: r ? r.note : `아직 안 봄 — ${item.how}`,
      };
      const image = r?.image && file ? path.resolve(path.dirname(file), r.image) : undefined;
      if (image && fs.existsSync(image)) {
        entry.shot = QA.stepShot(entry.index);
        await testInfo.attach(entry.shot, {
          body: fs.readFileSync(image),
          contentType: 'image/png',
        });
      }
      log.push(entry);
    }
    await testInfo.attach(QA.steps, { body: JSON.stringify(log), contentType: 'application/json' });
    const failed = log.filter((s) => s.status === 'failed');
    if (failed.length) throw new Error(`ego-browser 실패 ${failed.length}항목`);
  });
}
