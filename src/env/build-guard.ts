type BuildEnv = Readonly<Record<string, string | undefined>>;

/**
 * 배포 이미지(운영 · 스테이징) 빌드에 QR 판독 주입(`dd:qr-scan`, `features/hosting/qr/ui/scan-injection.ts`)이 켜져 있으면
 * 빌드를 실패시킨다(보안 점검 2026-12-23). 이미지 빌드인지는 `GIT_SHA`로 안다 — Dockerfile에 `image.yml` · `release.yml`이 넘기고,
 * e2e · QA · dev:mock 빌드에는 없다. `next.config.ts`가 부른다.
 */
export function assertNoScanInjectionInImage(env: BuildEnv) {
  if (env.GIT_SHA && env.NEXT_PUBLIC_QR_SCAN_INJECTION === '1') {
    throw new Error(
      'NEXT_PUBLIC_QR_SCAN_INJECTION=1 은 e2e · QA · dev:mock 전용이다 — GIT_SHA가 있는 배포 이미지 빌드에는 넣을 수 없다',
    );
  }
}
