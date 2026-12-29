# DuDoong Frontend v2

@AGENTS.md

설계 문서는 `.claude/docs/`에 있다. 작업 전에 `README.md`(문서 지도)를 먼저 읽는다.
**진행 현황판은 `.claude/docs/progress.md`** — 작업 전에 읽고, 작업을 시작·PR·머지할 때마다 같은 브랜치에서 고친다(문서 끝 "갱신 규칙").
**main 워크트리는 관제탑** — 다음 작업 고르기·오프로드·PR 받기·머지는 스킬 `main-phase`(`.claude/skills/main-phase/SKILL.md`)로 한다. 검사 시점은 `design-workflow.md` §9(덩어리마다 빠른 검사, Phase 끝 한 번, 전체 게이트는 PR CI).
Next.js 동작은 설치된 버전의 문서(`node_modules/next/dist/docs/`)로 확인한다(위 `AGENTS.md`).

## 규칙 요약

- 단일 Next 16 앱, App Router, Cache Components 켬, 서버 캐시 없음.
- 계층: `app → features → ui → api → utils`. `features/audience` ↔ `features/hosting` 상호 import 금지. eslint가 막는다.
- 서버 컴포넌트는 라우트 파일(`page`/`layout`)과 `src/api/server`만. 화면 컴포넌트는 `'use client'`.
- 서버 조회 라우트는 `(audience)/(public)`. 페이지마다 `export const instant = false`, Suspense·`loading.tsx`를 두지 않는다(404 상태 코드).
- 조회는 `src/api/<도메인>/queries.ts`의 `queryOptions` 하나를 서버(`<Prefetch>`)와 브라우저가 같이 쓴다. 화면은 `ky`를 직접 쓰지 않고 `api` 객체를 쓴다.
- 스타일은 vanilla-extract. 순서: 프리미티브(`Flex`·`Spacing`·`Txt`·`Divider`·`Container`) → `sprinkles()` → `Foo.css.ts`. 색은 `colors`(의미 색 우선), 간격·모서리는 토큰만. 글자는 `<Txt typography="bodyMd" color={colors.textSecondary}>`.
- 컴포넌트 동작은 Radix 프리미티브, 모양은 vanilla-extract(`.claude/docs/design-system.md`).
- 근거가 충돌하면 Swagger > `api-contract.md` > `tech-decisions`·`plan` > `figma-structure`. v1 운영과 v2 계획이 다르면 v2 계획이 정본(`.claude/docs/README.md`).
- 반응형: 서버와 클라이언트가 같은 DOM을 그리고 무엇이 보일지는 CSS가 정한다. 화면 크기 JS 분기는 마운트 뒤에만. 관객·호스팅 모두 1024px부터 PC(patterns §1).
- `usePathname`·`useSearchParams`를 쓰는 컴포넌트는 children을 감싸지 않는 말단에 두고 자체 `<Suspense fallback={null}>`로 감싼다 — 아니면 빌드 실패나 404 상태 코드가 깨진다(patterns §6). 셸·`(public)`에 닿는 컴포넌트 한정 — `(app)`·`hosting` 페이지 안은 그룹 레이아웃의 Suspense로 충분하다.
- 변경 에러는 호출 쪽에서 `handleError(e, { 코드: 처리 })`(`src/api/handle-error.ts`). 문구는 **서버 `reason` 그대로 토스트**(`toastError` — 사용자 결정 2026-12-27), `code`로는 동작만 나눈다 — 코드별 문구를 새로 쓰지 않는다(예외: 입력 칸 오류 · 화면 자체가 결과인 곳). 403은 HTTP 상태로 먼저, 400 "이미 처리됨"은 최신 상태를 다시 읽는다(patterns §4-5·§11).
- 오버레이는 `overlay-kit`(`window.confirm` 금지). 뒤로가기가 오버레이를 닫고, 오버레이 안에서의 이동은 `replace`(patterns §6). 확인 → 서버 호출은 `openConfirm({ onConfirm: () => m.action() })` — 훅이 `false`를 돌려주거나 throw하면 열린 채, 성공하면 닫힘(patterns §6 확인 창 계약).
- 폼: 간단한 폼은 `useState` + 순수 함수(`model/*-form.ts`), 반복 항목·얽힌 입력·칸별 서버 에러 중 하나라도 있으면 RHF(patterns §23 분류표).
- 권한은 `can(role, action)`(`features/shared/permission`) 한 곳에서만 판정한다. 역할 문자열을 직접 비교하지 않는다. `myRole`로 버튼을 숨기는 것은 편의일 뿐 권한의 근거가 아니다(patterns §22).
- 로딩·debounce(`es-toolkit`)·클립보드·날짜·D-day·금액(`utils/money`)·"불러오지 못했어요"(`InlineError`)·토스트·엑셀 저장 등은 직접 만들지 않고 있는 유틸을 쓴다(patterns §9 표).
- 로그에 계좌번호·입금자명·토큰을 남기지 않는다. 약관 근거 문구는 빼거나 바꾸지 않고(`legal-copy.md`), 동의 문구가 바뀌면 `AGREEMENT_VERSION`(`src/api/shared/agreement.ts`)을 올린다.
- 디자인 전에는 L(로직)만 — 훅·도메인 규칙은 `features/<track>/<feature>/model/`, UI 동작을 넣지 않는다(plan §0).
- 화면(V)은 스킬 `gui-implement`로 — 근거는 GUI 화면 Figma의 Dev Mode **Ready for dev** 노드만, 없으면 와이어프레임으로 단순 와이어 수준(`.claude/docs/design-workflow.md`). 상태는 `gui-screens.md` §0.
- 커스텀 구현은 지양하고 DS·`src/ui` 컴포넌트를 쓴다. 단 **Ready 화면이 DS를 덮어쓰거나 직접 그렸으면 화면대로**(필요하면 DS 컴포넌트에 변형을 더함 + `FIGMA-CUSTOM:` 주석), 2단계에서 그 변형을 디자인 시스템 Figma로 올린다 — 사용자 결정 2026-11-07(design-workflow §5). 작업 시작·PR 직전에 열린 `Design Sync` 이슈를 보고, 반영 PR의 `Closes #n`으로만 닫는다.
- `main`에 넣는 PR은 **스쿼시 머지**(`gh pr merge <n> --squash`) — `main`에 PR 하나가 커밋 하나로 남는다. 머지는 관제탑(스킬 `main-phase`)이 CI 통과·검토 뒤 확인 없이 한다(사용자 결정 2026-11-01 — 전체 계획이 끝날 때까지 자율 진행). 그 밖의 세션은 머지하지 않는다. PR 브랜치에 최신 `main`을 합칠 때는 merge(리베이스 아님).

## 명령

- `pnpm dev` / `pnpm build` / `pnpm typecheck` / `pnpm lint` / `pnpm test` / `pnpm storybook`
- 게이트 안에 `pnpm test:stories`(스토리 테스트, 실제 Chromium)도 있다. 게이트 밖: `pnpm test:e2e`(Playwright, 빌드 포함) / `pnpm qa <feature>`(QA 시나리오 → `qa/reports/<feature>/latest/index.html`). 처음이면 `pnpm exec playwright install chromium`. 방금 e2e·qa가 빌드했으면 `E2E_SKIP_BUILD=1`(맨 `pnpm build` 산출물은 안 된다 — QR 판독 주입 `NEXT_PUBLIC_QR_SCAN_INJECTION`이 꺼져 hosting-checkin·hosting-qr이 깨진다). 병렬 세션이 있으면 `E2E_APP_PORT=31xx E2E_MOCK_PORT=41xx`(4190은 쓰지 않는다 — fetch가 막는 포트라 서버 조회가 `NETWORK`로 실패)(기본 3100·4100이 겹친다). 새 워크트리는 먼저 `pnpm install --frozen-lockfile`
- 피처 화면을 만들면 `qa-scenario` 스킬(`.claude/skills/qa-scenario/SKILL.md`)로 시나리오를 쓰고 돌린다. 컴포넌트 테스트는 `renderWithProviders`(`src/test/render.tsx`)
- 로컬 실행에는 `.env.local`에 `NEXT_PUBLIC_KAKAO_JS_KEY`가 필요하다(`.env.example`).
- 백엔드 없이: `pnpm dev:mock`(MSW 가짜 백엔드 + next dev). 운영 공개 GET으로 스키마 확인: `pnpm check:contract`.
- 스테이징 실제 백엔드로 회원을 바꿔 가며 전체 사이클: `pnpm staging:login`(어드민 세션, 사람이 로그인) → `pnpm staging:scenario [full-cycle]`(→ `qa/reports/staging/<이름>/latest/index.html`) · ego-browser에 회원 세션 `pnpm staging:ego <역할|번호>` — 스킬 `staging-scenario`. 테스트 회원 85~144번만
