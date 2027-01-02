import { readdirSync, readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

const DIR = '.github/workflows';
const uses = readdirSync(DIR).flatMap((file) =>
  [...readFileSync(`${DIR}/${file}`, 'utf8').matchAll(/uses:\s*(.+)/g)].map(
    (m) => [file, m[1]!.trim()] as const,
  ),
);

describe('CI 액션 고정(보안 전수 검토 L14) — 이미지 푸시 권한을 받는 job이 바뀐 태그의 코드를 돌리지 않게', () => {
  it.each(uses)('%s: %s', (_, value) => {
    // 커밋 SHA + 원래 태그 주석
    expect(value).toMatch(/^[\w-]+\/[\w-]+@[0-9a-f]{40} # v\d/);
  });
});

describe('GA 측정 ID 빌드 인자(이슈 #840)', () => {
  it('Dockerfile은 빈 값이 기본이고, 이미지를 만드는 두 워크플로가 저장소 변수를 넘긴다', () => {
    expect(readFileSync('Dockerfile', 'utf8')).toMatch(/^ARG NEXT_PUBLIC_GA_ID=$/m);
    for (const file of ['image.yml', 'release.yml']) {
      expect(readFileSync(`${DIR}/${file}`, 'utf8')).toContain(
        'NEXT_PUBLIC_GA_ID=${{ vars.NEXT_PUBLIC_GA_ID }}',
      );
    }
  });
});

describe('히트맵(PostHog) 키 빌드 인자', () => {
  it('Dockerfile은 빈 값이 기본이고, 이미지를 만드는 두 워크플로가 저장소 변수를 넘긴다', () => {
    expect(readFileSync('Dockerfile', 'utf8')).toMatch(/^ARG NEXT_PUBLIC_POSTHOG_KEY=$/m);
    for (const file of ['image.yml', 'release.yml']) {
      expect(readFileSync(`${DIR}/${file}`, 'utf8')).toContain(
        'NEXT_PUBLIC_POSTHOG_KEY=${{ vars.NEXT_PUBLIC_POSTHOG_KEY }}',
      );
    }
  });
});

describe('CSP 강제 빌드 인자 — 자리만 있고 기본은 꺼짐', () => {
  it('Dockerfile은 빈 값이 기본이고, 이미지를 만드는 두 워크플로가 저장소 변수를 넘긴다', () => {
    expect(readFileSync('Dockerfile', 'utf8')).toMatch(/^ARG CSP_ENFORCE=$/m);
    for (const file of ['image.yml', 'release.yml']) {
      expect(readFileSync(`${DIR}/${file}`, 'utf8')).toContain(
        'CSP_ENFORCE=${{ vars.CSP_ENFORCE }}',
      );
    }
  });
});
