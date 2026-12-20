#!/usr/bin/env node
// pnpm staging:scenario <이름|all> [--member A=87 ...] [--headed] [--open] [--ego] [--keep(정리 단계 미룸 — ego 확인용)] [playwright 인자...]
// 예: pnpm staging:scenario full-cycle / pnpm staging:scenario full-cycle --member C=92,D=93 --open
// 스킬: .claude/skills/staging-scenario/SKILL.md
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = path.dirname(new URL(import.meta.url).pathname);
const repo = path.resolve(root, '..');
const args = process.argv.slice(2);
const name = args[0] && !args[0].startsWith('-') ? args.shift() : 'full-cycle';

const members = [];
const rest = [];
let open = false;
let headed = false;
let ego = false;
let keep = false;
for (let i = 0; i < args.length; i += 1) {
  const a = args[i];
  if (a === '--member') members.push(args[++i] ?? '');
  else if (a.startsWith('--member=')) members.push(a.slice('--member='.length));
  else if (a === '--open') open = true;
  else if (a === '--headed') headed = true;
  else if (a === '--ego') ego = true;
  else if (a === '--keep') keep = true;
  else rest.push(a);
}

const have = fs
  .readdirSync(path.join(root, 'scenarios'))
  .filter((f) => f.endsWith('.staging.ts'))
  .map((f) => f.replace(/\.staging\.ts$/, ''));
if (name !== 'all' && !have.includes(name)) {
  console.error(`staging/scenarios/${name}.staging.ts 가 없다. 있는 것: ${have.join(', ')}`);
  process.exit(2);
}

// 어드민 세션 · 스테이징 켜짐을 먼저 본다(사람이 할 일이면 한 줄 남기고 멈춘다)
if (!fs.existsSync(path.join(repo, '.auth', 'staging-admin.json'))) {
  console.error('로그인 필요 — `pnpm staging:login` 창에서 어드민 로그인해 주세요');
  process.exit(3);
}
try {
  const res = await fetch('https://staging.dudoong.com/healthz', {
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(String(res.status));
} catch {
  console.error('스테이징 꺼짐 — /healthz 실패(staging-deploy 스킬로 켠다, 관제탑 몫)');
  process.exit(4);
}

// --ego: 콘솔 실행 결과(latest)에 ego-browser 확인 결과(latest/ego.json)를 더해 같은 리포트로 다시 만든다
let mergeFrom = '';
if (ego) {
  const latest = path.join(repo, 'qa', 'reports', 'staging', name, 'latest');
  if (!fs.existsSync(path.join(latest, 'results.json'))) {
    console.error(`콘솔 실행 결과가 없다 — 먼저 \`pnpm staging:scenario ${name}\``);
    process.exit(2);
  }
  mergeFrom = fs.realpathSync(latest);
  rest.push('--grep', 'ego-browser');
}

const d = new Date();
const pad = (n) => String(n).padStart(2, '0');
const stamp = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}-${pad(d.getMinutes())}-${pad(d.getSeconds())}`;
const base = path.join(repo, 'qa', 'reports', 'staging', name);
const reportDir = path.join(base, stamp);

const result = spawnSync(
  'pnpm',
  ['exec', 'playwright', 'test', '--config', path.join(root, 'playwright.config.ts'), ...rest],
  {
    stdio: 'inherit',
    env: {
      ...process.env,
      STAGING_SCENARIO: name,
      STAGING_MEMBERS: members.join(','),
      STAGING_HEADED: headed ? '1' : '',
      STAGING_KEEP: keep ? '1' : '',
      QA_FEATURE: `staging/${name}`,
      QA_REPORT_DIR: reportDir,
      QA_MERGE_FROM: mergeFrom,
      STAGING_EGO_FILE: mergeFrom ? path.join(mergeFrom, 'ego.json') : '',
    },
  },
);

const index = path.join(reportDir, 'index.html');
if (fs.existsSync(index)) {
  const latest = path.join(base, 'latest');
  fs.rmSync(latest, { force: true, recursive: true });
  fs.symlinkSync(stamp, latest);
  console.log(`\n리포트 열기: open ${path.relative(process.cwd(), index)}`);
  if (open) spawnSync('open', [index]);
}
process.exit(result.status ?? 1);
