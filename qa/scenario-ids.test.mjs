import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { duplicateIds, readScenarios, scenarioIds } from './scenario-ids.mjs';

describe('QA 시나리오 번호(이슈 #788)', () => {
  it('자동 · 수동 · 다른 파일에서 겹친 번호를 자리와 함께 찾는다', () => {
    expect(
      duplicateIds([
        ['a.qa.ts', "scenario(\n  'A-1',\n  '가');\nscenario.manual('A-1', '나', {});"],
        ['b.qa.ts', "scenario('A-2', '다');\nscenario('B-1', '라');"],
        ['c.qa.ts', "scenario('A-2', '마');"],
      ]),
    ).toEqual(['A-1 — a.qa.ts:1 · a.qa.ts:4', 'A-2 — b.qa.ts:1 · c.qa.ts:1']);
  });

  it('지금 시나리오에는 겹친 번호가 없다', () => {
    const files = readScenarios(path.join(import.meta.dirname, 'scenarios'));
    expect(scenarioIds(files).size).toBeGreaterThan(300);
    expect(duplicateIds(files)).toEqual([]);
  });
});
