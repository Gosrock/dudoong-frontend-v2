import fs from 'node:fs';
import path from 'node:path';

/** `scenario('ID', …)` · `scenario.manual('ID', …)`의 첫 인자 */
const CALL = /\bscenario(?:\.manual)?\(\s*(['"`])([^'"`]+)\1/g;

/** 시나리오 번호 → 쓰인 자리(`파일:줄`). `files`는 `[파일 이름, 내용]` */
export function scenarioIds(files) {
  const ids = new Map();
  for (const [name, source] of files) {
    for (const m of source.matchAll(CALL)) {
      const line = source.slice(0, m.index).split('\n').length;
      ids.set(m[2], [...(ids.get(m[2]) ?? []), `${name}:${line}`]);
    }
  }
  return ids;
}

/**
 * 두 번 넘게 쓴 번호 줄들. 리포트는 번호로 묶어서, 겹치면 두 시나리오가 한 항목으로 합쳐진다(이슈 #788) —
 * 피처 하나만 돌려도 모든 파일을 본다(`pnpm qa` 전체에서만 드러나지 않게)
 */
export const duplicateIds = (files) =>
  [...scenarioIds(files)]
    .filter(([, places]) => places.length > 1)
    .map(([id, places]) => `${id} — ${places.join(' · ')}`);

export const readScenarios = (dir) =>
  fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.qa.ts'))
    .map((f) => [f, fs.readFileSync(path.join(dir, f), 'utf8')]);
