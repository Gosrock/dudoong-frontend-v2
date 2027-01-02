import { z } from 'zod';

// NEXT_PUBLIC_* 는 리터럴로 하나씩 참조해야 빌드 때 인라인된다(tech-decisions §12).
const schema = z.object({
  NEXT_PUBLIC_KAKAO_JS_KEY: z
    .string({ error: 'NEXT_PUBLIC_KAKAO_JS_KEY 가 없다(.env.example 참고)' })
    .min(1, 'NEXT_PUBLIC_KAKAO_JS_KEY 가 비어 있다'),
  // 비면 GA를 쓰지 않는다. 읽는 곳은 src/utils/analytics/gtag.ts — 여기서는 잘못 넣은 값으로 빌드되는 것만 막는다
  NEXT_PUBLIC_GA_ID: z
    .union([
      z.literal(''),
      z.string().regex(/^G-[A-Z0-9]+$/, 'NEXT_PUBLIC_GA_ID 는 G-로 시작하는 측정 ID다'),
    ])
    .optional(),
  // 비면 히트맵(PostHog)을 쓰지 않는다. 읽는 곳은 src/utils/analytics/heatmap.ts. 개인 API 키(phx_)는 비밀 값이라 막는다
  NEXT_PUBLIC_POSTHOG_KEY: z
    .union([
      z.literal(''),
      z
        .string()
        .regex(/^phc_[A-Za-z0-9]+$/, 'NEXT_PUBLIC_POSTHOG_KEY 는 phc_로 시작하는 프로젝트 키다'),
    ])
    .optional(),
});

export const clientEnv = schema.parse({
  NEXT_PUBLIC_KAKAO_JS_KEY: process.env.NEXT_PUBLIC_KAKAO_JS_KEY,
  NEXT_PUBLIC_GA_ID: process.env.NEXT_PUBLIC_GA_ID,
  NEXT_PUBLIC_POSTHOG_KEY: process.env.NEXT_PUBLIC_POSTHOG_KEY,
});
