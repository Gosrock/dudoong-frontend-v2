# Implementation Log

> Phase 하나가 끝날 때마다 기록한다. 결정의 "왜"와 만난 허들을 남긴다. Phase 정의는 [`plan.md`](./plan.md).

## 기록 형식

```
## P{n} — {제목}

**상태**: pending | in-progress | done ({날짜})
**변경**: 한 줄 요약
**완료 기준**: plan.md 체크리스트 중 통과/미통과
**허들**: 만난 문제와 해결
**결정**: 계획과 다르게 한 것, 이유
**문서 반영**: 고친 문서와 절
```

---

## P0 — 스캐폴딩 · 스파이크 · 의존성 감사

**상태**: in-progress (2026-10-16) — 코드·스파이크 완료, Docker 이미지·CI 첫 실행·외부 확인(산출물 D) 남음
**변경**: 단일 Next 16.4.1 앱 골격, `src/{app,features,ui,api,utils,env}`, 라우트 그룹, `api`/`authApi` + `unwrap`(NON_JSON) + `openEnum`, `getQueryClient`, `serverQuery`·`<Prefetch>`, GE-11 수직 슬라이스, ESLint(계층·ky 금지)·Prettier·husky·lint-staged, Vitest+MSW(14건 — 응답 래퍼, 재시도 규칙, 서버 분기 Node 환경), Storybook, Dockerfile, GitHub Actions 3종, `/healthz`, `CLAUDE.md`
**완료 기준**: lint 계층 실패·커밋 훅·env 누락 빌드 실패는 통과. Docker 이미지·CI 게이트는 첫 실행 대기. `.css.ts` 반영은 서버 재컴파일까지 확인
**허들**: zsh의 `path` 변수가 `PATH`와 묶여 있어 스크립트가 깨짐(변수 이름 변경). ky `Request`가 상대 URL을 못 받음(origin 붙임). boundaries 7·MSW 3 문법 변경
**결정**: `instant = false`를 페이지마다 둔다(레이아웃만으로는 부족 — 스파이크로 확인). 나머지는 tech-decisions §31
**검증**: 2026-10-16 검증 루프(GUI 문서 + P0 코드) 회차마다 tech-decisions §31에 고친 것을 기록
**문서 반영**: tech-decisions §2·§3·§12·§31, plan P0 완료 기준, directory-structure, patterns §5, deploy-plan §3·§9

## P1 — `src/ui` 기반: 토큰 · 프리미티브 · 반응형

**상태**: done (2026-10-17)
**변경**: 색 토큰 라이트·다크 두 벌(`createThemeContract`, 다크는 `html[data-theme="dark"]`에서만 — 배포는 라이트만. **2026-10-25 다크 모드 미지원(사용자 결정 2026-10-25)로 다크 세트를 걷어내고 `createGlobalTheme(':root')` 한 벌로 바꿈**), space(데스크탑에서 7~10 확대)·radius·font·zIndex·shadow, 텍스트 스타일(Figma 이름), sprinkles, 브레이크포인트(desktop ≥ 1024, wide ≥ 1280), `colors` 객체. 프리미티브 `Txt`·`Flex`(+`Center` 등)·`Spacing`·`Divider`·`Container`, `useMediaQueries`, Button recipe(primary/secondary/tonal × sm/md/lg, selected). 아이콘 58개 + `<Icon />` + 생성 스크립트. 폰트(Pretendard 동적 서브셋, Saira Condensed). 스토리(토큰·프리미티브·스타일 세 방법·아이콘)
**완료 기준**: 6개 모두 통과. typecheck · lint · test(15) · build · storybook build 통과
**허들**: Figma SVG 내보내기에서 `home` outline 외곽선 누락, `Ticket-alert` 28×28 — 손으로 보정(design-system §4)
**결정**: 텍스트 프리미티브 이름은 계획의 `Text` 대신 `Txt`(사용자 요청, DOM `Text`와 충돌 회피). typography 키는 Figma 이름(`bodyMd` 등). 다색 아이콘의 잉크색도 `currentColor`. Kartrider 폰트는 라이선스 확인 전이라 미적재(폴백만)
**문서 반영**: design-system §2·§4, patterns §1~§3, directory-structure(ui 트리), CLAUDE.md, plan P1 완료 기준

## P2 — `src/ui` 컴포넌트: 폼 · 오버레이 · 피드백

**상태**: done (2026-10-17) — iOS Safari 실기기 확인만 P4b 스테이징 뒤로 남김
**변경**: 폼 14(Input·SearchField·TextArea·Dropdown·SelectButton·Counter·DropZone·TagButton·Checkbox·Radio·Toggle·Tabs·DatePicker·TimePicker), 오버레이·피드백(BottomSheet·ResponsiveOverlay·Modal·Popup·EasyOverlay·Toast·Loader·Skeleton·EmptyState·NotFoundView·ForbiddenView·AsyncBoundary·LinkProgress·Popover·Tooltip·DropdownMenu, `OverlayRouteReset`), 표시(Fab·Badge·Avatar·Chip·FilterChip·InfoRow·Accordion·Header·ListHeader·DataTable), 에셋(일러스트 PNG 6·SVG 8, Logo). Button `dark`·`loading`, 토큰 `overlay.*`·`zIndex.popover`. 의존성: Radix 11종, vaul 1.1.2, sonner 2.0.8, @tanstack/react-table 9.3.1, react-hook-form 7.90.0, @hookform/resolvers 5.9.2
**완료 기준**: 7개 중 6개 통과(iOS Safari 스모크 남음). typecheck · lint · prettier · test(49) · test:stories(187, 캐시 지운 첫 실행 포함 2회) · build · storybook build 통과. Next 빌드에서 PNG·SVG 정적 import가 해시 경로 200으로 나오는 것을 임시 페이지로 확인
**허들**: Figma 일러스트 벡터가 너무 커 SVG 추출이 막힘(→ PNG). Storybook(Vite)에서 `next/link`·`next/image`가 `process is not defined`(→ `define`, 이미지는 `<img>`). 새 의존성을 Vite가 실행 중에 최적화하며 첫 실행 실패(→ `optimizeDeps.include`). Radix RadioGroup은 키를 누른 동안 선택해서 play에서 `{ArrowDown>}`로 검사
**결정**: 뒤로가기 = 오버레이 닫기(사용자 결정, patterns §6). `test:stories` PR 게이트 포함. 날짜·시간은 네이티브 입력. Footer·NavBar 보류. 나머지는 design-system §4-2
**문서 반영**: design-system §3·§4-1·§4-2, patterns §6, tech-decisions §5·§24, plan P2·P13a, directory-structure(ui·app), CLAUDE.md(명령)

## P3 — `src/api` 코어 + v2 계약 이식 + mock

**상태**: done (2026-10-17) — GG-3 실제 응답만 미확인
**변경**: `getErrorCode`·`getErrorStatus`·`is*` 판별(던지지 않음), `handleCodes`, 전역 에러 토스트(QueryCache·MutationCache onError → `setErrorNotifier`, providers.tsx에서 ui `toast` 주입), `api.download`(Content-Disposition·RFC 5987), `uploadImage`(발급 3종 → S3 PUT, Content-Type 서명값 고정, 쿠키 omit), `order/price.ts`, `shared/page.ts`(pageSchema·pageInfinite·flattenPages), `shared/date.ts`(KST 고정, TZ 바꿔도 같은 결과), `shared/common-schema.ts`. 공개 GET 9개 + GM-1 스키마·조회(공개/viewer 분리 — 공개 스키마에서 사용자별 필드 제거). MSW fixture·도메인 핸들러. `pnpm dev:mock`, `pnpm check:contract`
**완료 기준**: 6개 통과(GG-3 실제 응답 미확인). typecheck · lint · prettier · test(163) · test:stories(187) · build · e2e(4) · qa home 통과. `dev:mock`으로 `/` 200·태그 표시, `/api/v2/me` 401(당시 mock 코드 — 2026-10-25부터 `AUTH_401_2`, #808) 확인
**허들**: 기본 핸들러에 GG-3이 생겨 "핸들러 없는 요청 → NETWORK" 테스트가 깨짐(테스트 안에서 error 핸들러로 의도 유지). 일러스트 확인 때 띄운 standalone 서버가 프로세스 이름이 바뀌어 `pkill -f`로 안 죽고 3000번에 남아 있었음(정리)
**결정**: 금액 식은 백엔드 기준 `(단가 + 옵션) × 수량`(문서가 틀렸음 — tech-decisions §18 수정). `getErrorCode`는 `string | null`(patterns §5). 날짜는 스키마에서 문자열 유지(표시 직전 변환). 초기 조회 실패는 토스트하지 않고 배경 재조회·변경 실패만. 백엔드 확인 사항은 backend-questions B7
**문서 반영**: tech-decisions §18·§24, plan P3, directory-structure(api·scripts·pr-gate), backend-questions B7, CLAUDE.md(명령)

## P4a — 세션 · 401 처리 (게이트)

**상태**: done (2026-10-21) — 실제 재발급·두 탭 동시 만료·bfcache·인앱 확인은 P4b
**변경**: `session-flag.ts`, `auth-handlers.ts`(단일 비행 + Web Locks + 결과 판정), `client.ts` `withSessionRecovery`(`api`만, 서버·공개 GET 제외), `meQuery` 결과 셋(세션/null/throw), `features/shared/auth`(LoginGate, useSession, registerAuth, handleSessionLost, LoginRequiredLink·useRequireLogin, useLogout), `utils/redirect.ts`. `(protected)`·`hosting` 레이아웃에 게이트. 자리표시 `/login`·`/login/expired`, 임시 `/gate-check`. mock: 재발급·로그아웃 핸들러, 만료 상태, `e2e/support/auth.ts` `setMockSession`, dev-mock `/api/__mock/{login,expire,logout}`. mock 백엔드의 Set-Cookie 여러 개 버그 수정
**완료 기준**: 10개 통과(4번 두 탭은 mock 잠금까지). typecheck · lint · prettier · test(245) · test:stories(187) · build · e2e(4) · qa auth-gate(15 통과, 수동 2) · qa home 통과. 리포트 `qa/reports/auth-gate/latest/index.html`
**결정**: tech-decisions §4 인증 "P4a 구현 기록"
**문서 반영**: tech-decisions §4, directory-structure(api·features/shared/auth·utils), plan P4a, qa-scenario 스킬(로그인 상태)

## P4b-L — 카카오 로그인 · 회원가입 · 재발급 연결 (로직)

**상태**: done (2026-10-22) — D2 스테이징 배포, 두 탭 실제 동시 만료, 카카오톡 인앱 실기기는 남음(D2 뒤)
**변경**: `src/api/auth/`(schema·calls), `authApi` 쿼리 옵션, `features/shared/auth/model/`(auth-outcome, login-redirect, register-form, finish-login, useKakaoLogin, useKakaoCallback, useRegisterForm), `LoginView`·`KakaoCallbackView`(최소 마크업), 라우트 `/login`·`/login/expired`·`/kakao/callback`. mock: 카카오 흐름 + 가짜 인증 화면(`/api/__mock/kakao/authorize` — 기존/신규/이메일 미동의/정지/state 불일치/동의 취소), 이름 붙인 실패 세트, SameSite 옵션(`MOCK_COOKIE_SAMESITE=Strict`). 테스트 도구 `src/test/requests.ts` `recordRequests()`(실제 보낸 요청·credentials 기록)
**완료 기준 L ↔ 테스트**

| 기준 | 테스트 |
|---|---|
| MSW 시나리오 통과 | `useKakaoLogin.test`, `useKakaoCallback.test`, `auth-wiring.test`, `e2e/auth.spec.ts` |
| 신규/기존 분기 | 훅 "코드 교환(state 전달) → 신규 판정 → 로그인…", "신규 판정이면 프로필로 가입 폼…", e2e 기존·신규 로그인 후 원래 화면 복귀 |
| 비로그인 진입 → 로그인 → 원래 화면 | e2e(`/gate-check?tab=1` 복귀), login-redirect |
| 만료 → 재발급 → 정상 렌더 | e2e 만료(재발급 성공), auth-wiring, QA AUTH-3 |
| 정지·탈퇴 토큰 수렴, `USER_403_1` 안내 | e2e 2건, 훅, auth-wiring 2건 |
| 로그인·콜백 401 → "잠시 후" | e2e 2건, 훅 2건, auth-outcome 행 — **2026-10-25 분기 제거**(아래 "백엔드 변경으로 생긴 코드 수정 거리" #10, 401은 일반 실패) |
| bfcache | `e2e/auth-bfcache.spec.ts`(실제 복원 + pageshow 새로고침) |
| `AUTH_400_1` 재시작 | e2e, 훅 |
| 오픈 리다이렉트 차단 | e2e 4종, login-redirect it.each 9행, 훅 |
| SameSite=Strict 재현 | e2e "외부 링크로 보호 화면 → 카카오 로그인 → 복귀 직후 유지"(Lax 대조 실험으로 검증) |

에러 코드 행: `auth-outcome.test.ts` 15행.
**검사**: typecheck · lint · prettier · test(337) · test:stories(187) · build · e2e(36) · qa auth-gate(15, 수동 2) 통과
**결정**: tech-decisions §4 "P4b-L 구현 기록" — redirect는 sessionStorage, 성공 이동은 replace, 로그인 응답 미검사, 가입 동의 구성
**허들**: 받아 둔 백엔드 사본에 Kotlin 소스가 없어 `gh api`로 해당 파일만 읽음. Playwright Chromium은 bfcache가 꺼져 있음(§10). 이 세션의 P0 스파이크 서버 3개(13000~13002)가 남아 있어 정리
**문서 반영**: tech-decisions §4·§10, directory-structure, plan P4b, design-requests Q25, backend-questions B8

## P5b-L — 공연 상세 라우트 · 섹션 뷰어 (로직)

**상태**: done (2026-10-22) — 카카오 공유 디버거만 D2 뒤
**변경**: `/events/[eventId]`(Prefetch GP-3 + GE-5, `instant = false`, `generateMetadata` OG, 숫자 아닌 id·없는·준비중 → `notFound()`, 5xx → throw), `src/api/server/request-origin.ts`, `features/shared/section-viewer/model/`(render-section, sanitize-section-html, section-tabs), `features/audience/event/model/`(event-schedule "(120분)", hashtags, event-summary, event-metadata, event-share, event-id, useEventDetail), `features/shared/contact/model/contact-link`, `features/shared/kakao-share/model/`(feed-template, kakao-sdk). 최소 마크업 `EventDetailView`. mock: 운영 v1 본문 4건(개인정보 없는 것), `event-detail.handlers.ts` 세트. 의존성 `marked` 18.1.1, `sanitize-html` 2.18.1(+ types)
**완료 기준 L ↔ 테스트**

| 기준 | 테스트 |
|---|---|
| MSW 시나리오 | `useEventDetail.test.tsx` 「GP-3·GE-5만 쿠키 없이 부르고, 재고(GP-5)는 부르지 않는다」 외 3건, e2e 「서버가 GP-3·GE-5를 조회해 그리고, 브라우저는 다시 조회하지 않으며…」 |
| 카카오 UA → OG가 `<head>`에 | e2e 「실제 카카오 UA로 요청하면 OG(제목·설명·이미지·URL)가 <head>에 있다」, 「주소의 앞 0을 떼어 canonical·og:url을 하나로」, 단위 「OG 메타데이터」 |
| 없는·준비중 공연 크롤러 404 / 브라우저 not-found | e2e 4건(없는 공연, 준비중, 숫자 아닌 id, not-found noindex) |
| 5xx → 크롤러 500 | e2e 2건(GP-3·GE-5) |
| v1 본문 변환 + XSS 차단 | `render-section.test.ts` 「v1 실데이터 샘플」, 「XSS 차단」 38종 × 형식 3개, e2e 「섹션 본문의 XSS 페이로드는…실행되지 않는다」 |
| 응답 HTML에 재고 값 없음 | e2e 「응답 HTML에 재고 값이 없다」, 단위 2건 |
| 카카오 공유 디버거 | **남음**(D2 뒤) |

**결정**: sanitize는 `sanitize-html`(tech-decisions §17 측정표). 연락처는 GP-3 `contacts`. `error.tsx`·`not-found.tsx`는 P4s-V
**확인 필요**: D2 nginx `Host` 헤더(deploy-plan §9 #0), 기본 OG 이미지(Q26)

## P6-L · P7-L — 티켓 선택 · 체크아웃 · 주문 생성 (로직)

**상태**: done (2026-10-22) — 스테이징 실제 주문 1회만 D2 뒤
**변경**: `src/api/order/`(CheckoutSchema O-0, MyOrderDetailSchema O-1·O-3, CreateOrderRequestSchema, checkoutQuery, myOrderQuery, createOrderMutation), `features/audience/event/model/`(ticket-state, useTicketSelection — GP-5 staleTime 0, 상한 = min(purchaseLimit, remaining, 100), 1주문 1종류 경고, `checkoutHref`), `features/audience/checkout/model/`(checkout-params, option-form — RHF + zod 2모드·`toOrderBody`, payment — 3분기·CTA·토스 링크, checkout-errors — patterns §24 P7 표, order-result, useCheckout — 중복 제출 방지·`setQueryData` 후 replace·재고 에러 뒤 GP-5·O-0 재조회). 라우트 `(protected)/events/[eventId]/checkout`, `(protected)/orders/[orderUuid]`(최소 마크업). mock: order(O-1이 백엔드 검증 순서·10초 중복 처리, 만든 주문을 O-3이 돌려줌, 금액은 `price.ts` 없이 백엔드 식으로 따로 계산), ticket-item 세트 7개
**선택 → 체크아웃**: `/events/[eventId]/checkout?ticketItemId=&quantity=`(수량 1..100만, 틀리면 상세로). 비로그인은 게이트 → 로그인 → 같은 주소로 복귀(e2e)
**완료 기준 L ↔ 테스트**

| 기준 | 테스트 |
|---|---|
| P6 MSW 시나리오 | `useTicketSelection.test.tsx`(15), `ticket-state.test.ts` |
| P6 매진·판매 불가·PAST | `ticketState` 15행, `ticketListState` 9행, 훅 4행 |
| P6 상한 | `toTicketView` 6행, 훅 「수량 경계: 0 → 1, 1, 상한, 상한+1 → 상한」 외 3건 |
| P7 MSW 시나리오 | `useCheckout.test.tsx`(37), `e2e/checkout.spec.ts`(5 × 2) |
| P7 옵션 2모드 본문 | option-form 4건, 훅(보낸 본문을 `CreateOrderRequestSchema`로 검증), schema.test |
| P7 총액 == `totalAmount` | 훅 「계약 — 클라이언트 총액 == 주문 응답 totalAmount」 5행 |
| P7 3분기 | 훅 3건, rules.test |
| P7 새로고침 같은 내용 | 훅, e2e(완료 직후 O-3 0건 → 새로고침 뒤 1건, 같은 예매번호·금액, 뒤로가기로 체크아웃에 안 돌아감) |
| P7 토스 링크 금액 | 훅 「링크 금액 = 화면 총액 = 응답 totalAmount」, rules.test 7행 |
| P7 재고 에러 뒤 GP-5 재조회 | 훅 3행(보낸 GET 확인, 상한 4 → 1) |
| P7 에러 분기 | rules.test 16행, 훅 12건 + 무료 선착순 3건 |
| 스테이징 실제 주문 | **남음**(D2 뒤) |

**결정**: 티켓별 옵션도 `options: { applyToAll: false, answers: [] }`를 같이 보낸다(tech-decisions §18 수정). PRICE·UNKNOWN 결제 방식과 v1 객관식 옵션 티켓은 판매 불가·체크아웃 차단. 이동이 있는 에러(`Event_400_5/6` 등)는 토스트 + replace. 체크아웃 안에서 수량 변경 가능(Q27). 토스 은행명은 계좌 값 그대로(B3 TODO)
**관제 수정**: 가짜 데이터 공연 101이 ONGOING(시작 지남)인데 티켓이 구매 가능이었다 — 백엔드 `isPurchasable`은 시작 전만 true(`V2TicketItemDomainService`)라 실제로는 `Event_400_6`. 101을 UPCOMING(2026.11.21)으로 바꾸고, 티켓 없는 104를 ONGOING 예시로 바꿨다. 판정은 서버 `isPurchasable`을 따르는 그대로 둔다
**검사**(P5b·P6·P7 합친 뒤): typecheck · lint · prettier · test(731) · test:stories(187) · build · e2e(72) 통과

## P5a-L · P5c-L — 공연홈 · 공연 리스트 · 호스트 홈 · 관심 호스트 (로직)

**상태**: done (2026-10-22)
**변경**: `src/api/host/`(HostMemberSchema GH-6, HostFollowSchema PH-13, `hostMembersQuery`, mutations follow·unfollow), `features/audience/home/model/`(event-list-filter — URL ↔ 필터·50자·50개, tag-panel, useEventList — `history.replaceState(null)` 얕은 교체, 검색어 300ms, `Event_400_23` → GE-11 재조회 + 태그 필터만 초기화), `features/shared/permission/model/can.ts`(api-contract §2 11행), `features/shared/host-home/model/`(host-home-rules — 준비중 공연은 `/hosting/events/{id}`, useHostFollow — 변경 `scope` 직렬화·마지막 응답만 반영, useHostHome — GH-14는 세션·viewer 확정 뒤 한 번만). 라우트 `(public)/page.tsx`(GP-1 `<Prefetch>` — 이전 GE-11 수직 슬라이스 대체), `(app)/events/page.tsx`, `(public)/hosts/[hostId]/page.tsx`(404·5xx 분기, 탭 제목만). `TagList` 제거. mock: host 핸들러 세트(`hostSets.viewAs` 등), `eventBrowseSets`
**완료 기준 L ↔ 테스트**

| 기준 | 테스트 |
|---|---|
| P5a MSW 시나리오 | `useEventList.test.tsx`(21), `event-list-filter.test.ts`, e2e `event-list.spec`·`home.spec` |
| P5a 서버 렌더·토큰 없음 | e2e 「서버가 GP-1을 조회해 그리고, 브라우저는 다시 조회하지 않는다」, 「로그인한 사용자가 열어도 서버 조회(GP-1)에는 토큰이 붙지 않는다」, 「GP-1이 5xx면 카카오 크롤러는 500」 |
| P5a URL 반영·복구 | 훅 「칩을 누르면 바로 주소에 반영…」, 「검색어는 입력 뒤 잠시 기다렸다…」, 「뒤로가기로 주소가 바뀌면…」 / e2e 「…새로고침과 상세 → 뒤로가기에서 그대로다」, 「필터를 바꿔도 기록이 쌓이지 않는다」 |
| P5a `Event_400_23` | 훅 「없는 태그 id면 GE-11을 다시 받고 태그 필터를 비워 다시 읽는다」, 「그 밖의 400은 필터를 건드리지 않고 error」 |
| P5c MSW 시나리오 | `useHostHome.test.tsx`(24), `host-home-rules.test.ts`, `host-api.test.ts`, e2e `host-home.spec` |
| P5c 5시점 노출 | 훅 it.each 5행, `can.test.ts`(11동작 × 3역할 + null·undefined·UNKNOWN) |
| P5c 서버 조회 토큰 없음 | e2e 「로그인(마스터)해도 서버 조회에는 토큰이 없고…」, 훅 「비로그인: 사용자별 요청을 하나도 보내지 않고…」 |
| P5c ♡ 연타 | 훅 it.each 「연타 1~4번: 요청은 순서대로 하나씩…」, host-api 「PUT은 두 번 보내도 200…」 |
| P5c 빈 ♡ 없음 | 훅 「세션이 확정되기 전에는 ♡·관리 버튼이 비활성…」, 「viewer 응답 전에는 ♡가 비활성이다」 외 2 |
| P5c 비로그인 ♡ → 로그인 → 복귀 | e2e 「비로그인 사용자가 ♡를 누르면 요청 없이 로그인으로 가고…」 |
| P5c 준비중 공연 링크 | 훅 「멤버는 viewer 키로 쿠키와 함께 한 번만 읽고…」, e2e 마스터 시나리오 |

**결정**: GH-14는 patterns §4-2대로 확정 뒤 한 번만(tech-decisions §4 표를 맞춤). viewer·세션 실패면 ♡·관리 비활성, 목록은 공개 키. 호스트 홈 메타는 `<title>`만. 새 공연 버튼 주소 `/hosting/new/events?hostId=`는 잠정(P11에서 맞춤). 멤버 버튼·D-n 배지는 design-requests Q28·Q29
**남음**: V 전부. `qa/scenarios/home.qa.ts`는 GP-1 기준으로 최소 수정만 — 캡처는 P5a-V에서 다시 쓴다

## P8-L · P8b-L · P8c-L — 티켓탭 · 선물 · 셀프 체크인 (로직)

**상태**: done (2026-10-22) — 카카오 가입 왕복·카톡 공유·`sms:` 실기기는 D2 뒤
**변경**: `src/api/my-ticket/`(T-1·T-2·T-3, state 11값·선물 4값 `openEnum`), `src/api/gift/`(+ mutations 6종, GG-7a `sentGiftTicketQuery`, GG-7 스키마만), `src/api/check-in/`(PQ-5 — P13b가 같은 스키마 사용). `features/audience/ticket/model/`(my-ticket-state, ticket-groups, useTicketTab — 선택은 묶음 안 인덱스, useTicketDetail — 열 때만 T-2/GG-7a, 받은 뒤 T-3·알림 무효화, 404면 목록 재조회 + `gone`), `features/audience/gift/model/`(landing-state 7종 + UNKNOWN, gift-errors §24 P8b, memo, share — 카카오 피드 템플릿 재사용, metadata — OG 요약·noindex, cache, refetch, useGiftActions, useGiftLanding), `features/audience/checkin/model/`(params, errors, useSelfCheckIn — StrictMode에서도 요청 1회), `features/shared/checkin-result/model/`(`'host' | 'self'`). 라우트 `(public)/gifts/[giftToken]`(토큰 모양이 틀리면 백엔드 호출 없이 404), `(protected)/tickets`, `(protected)/check-in`. mock: 상태를 가진 티켓 저장소(`fixtures/my-ticket.ts` — 보내기 → 랜딩 → 수락 → 티켓탭이 이어짐), gift·my-ticket·check-in 핸들러 세트. 테스트 도구 `src/test/login-fetch.ts`
**완료 기준 L ↔ 테스트**

| 기준 | 테스트 |
|---|---|
| P8 MSW 시나리오 | `useTicketTab.test`(16), e2e `tickets.spec` 3건 |
| state 11값 | 「티켓 state 11값 → 표시」 12행, 「서버 enum 11값이 모두 매핑에 있다」, 「모르는 state 문자열은 UNKNOWN…」 |
| 받은 묶음 [주문상세] 없음 | 「받은 티켓 묶음(orderUuid=null)에는 [주문상세]가 없다」(규칙·훅), 「받은 티켓 상세에는…」 |
| 선물 대기·취소 → 안내 | 「qrValue null + %s → 안내」 8행, 훅 5행, e2e 「선물 보내기 → … QR 대신 선물 대기 안내」 |
| 옛 uuid 404 | 「옛 uuid(IssuedTicket_404_1) → gone + 티켓탭 목록을 다시 읽는다」(GG-7a `Gift_404_1` 포함) |
| 진입만으로 공지 바 유지 | 훅 「들어가면 T-1·T-3만 부르고…」, 「카드를 열면 T-2를 한 번 부르고, 그 뒤 공지 바(T-3)를 다시 읽어 풀린다」, e2e 같은 흐름 |
| P8b MSW 시나리오 | `useGiftActions.test`(19), `useGiftLanding.test`(14), e2e `gift-landing.spec` 8건 |
| viewState 7종 | 「랜딩 viewState 7종 → 화면 상태」 11행, 「수락·거절 버튼은 AVAILABLE에만」 |
| 미가입 → 가입 → 명시적 수락 | 훅 「비로그인 → 로그인 → 같은 주소로 복귀: 자동 수락하지 않고…」, e2e(가짜 카카오) — 실제 왕복은 **남음**(D2 뒤) |
| `Gift_400_3` | 훅 「수락이 %s…」 4행, 「동시 수락으로 이미 처리됨…」, e2e |
| canGift·canReturn | 훅 it.each 「버튼 노출은 서버 플래그 그대로」 |
| 보낸 본인 수락 불가 | 「viewer 확정 전은 pending, 확정 뒤 OWN_LINK — …enabled인 적이 없다」, e2e |
| 에러 분기 P8b | 「에러 분기 — patterns §24 P8b 행」 19행 + 4행 |
| 랜딩 OG 개인정보 없음 | 「공연·티켓 요약만 — 보낸 사람 닉네임이 없고 noindex」, e2e 카카오 UA |
| P8c MSW 시나리오 | `useSelfCheckIn.test`(10), e2e `check-in.spec` 5건 |
| 비로그인 → 같은 URL | e2e 「비로그인 → 로그인 → 같은 URL(토큰 포함)로 돌아와 PQ-5」 |
| result 분기·`Event_400_26` | `checkin-result.test` 9행 + SELECT·UNKNOWN, 훅 INVALID_QR·OTHER_EVENT·ALREADY_ENTERED |
| 에러 분기 P8c | `checkin-rules` 6행, 훅 「고른 티켓이 남의 것…」, e2e EVENT_NOT_OPEN |

**결정**: 랜딩 noindex·og:url 없음, 토큰 모양 검사(tech-decisions §20). 수락 뒤 `/tickets`로 push. 회수 `Gift_400_3`은 T-2·GG-3 둘 다 다시 읽음. 알림 무효화 키 `['me','notifications']` 접두(patterns §21 — P9b가 따른다). 문구 없는 7종은 잠정 문구(design-requests Q30). T-3 비동기 읽음은 backend-questions B9
**의존성(V)**: `qr-code-styling`(QR 렌더), 링크 복사 유틸
**검사**(P5a/P5c·P8 계열 합친 뒤): typecheck · lint · prettier · test(1036) · test:stories(187) · build · e2e(132) 통과

## P9-L — 마이페이지 (로직)

**상태**: done (2026-10-25, 커밋 `0022755`) — V 전부와 실서버 확인 남음
**변경**: `src/api/me/`(+ `mutations.ts` `updateMeMutation` PM-2, `followingHostsQuery` GM-4 `FOLLOWING_HOSTS_KEY`·`archiveQuery` GM-5, 스키마), `src/api/order/`(`myOrderQuery` O-3·`myOrdersQuery` O-2, `cancelMyOrderMutation` O-4·`putRefundAccountMutation` O-5, 스키마), `src/api/refund/`(새 — `banksQuery` `GET /api/v2/banks` 공개·`staleTime` 1시간, `BankSchema`), `src/api/user/calls.ts`(새 — `withdrawAccount`: v1 `DELETE /api/v1/auth/me`를 `withSessionRecovery`로). `features/audience/mypage/model/`: `order-status`(`orderStatusView` — 상태 5종 × `refundStatus` 한 매핑, 목록·상세 공용), `order-detail`(`cancelEntry`·`giftBlocksCancel`·`GIFT_BLOCKS_CANCEL_MESSAGE`·`refundAccountEntry`·`REFUSE_REASON_LABEL`·`refuseReasonText`·`orderAmounts`·`optionMode`·`cancelNotice`·`cancelResult`·`isPaidOrder`), `order-errors`(`CANCEL_ERROR_TABLE`·`REFUND_ACCOUNT_ERROR_TABLE`·`messageAfterCancelBlocked`), `refund-account-form`(`refundAccountDefaults`·`refundAccountErrors`·`toRefundAccountBody` — `bankCode`만), `profile`(`nicknameError` 2~7자·`PROFILE_ERROR_MESSAGE`), `lists`(`FOLLOWING_TABS`·`representativeBadge`·`archiveOrderHref`·`archiveYearTabs`), 훅 `useMyOrders`·`useOrderDetail`·`useCancelOrder`·`useRefundAccount`·`useOrderHostContacts`·`useProfileEdit`·`useFollowingHosts`·`useArchive`·`useWithdraw`(`WITHDRAW_MASTER_MESSAGE`). 화면 자리(로직 연결만): `MyPageView`·`OrdersView`·`OrderDetailView`·`FollowingHostsView`·`ArchiveView`. 라우트 `(protected)/mypage`·`mypage/following`·`mypage/archive`·`orders`(+ `orders/[orderUuid]` 수정). mock: `fixtures/mypage.ts`·`fixtures/order.ts`(P9 주문 시드 `P9_ORDER`), `me.handlers`(프로필·관심 호스트·아카이빙)·`order.handlers`(O-2·O-3·O-4·O-5 + 실패 세트 `cancelFails`·`refundAccountFails`)·`user.handlers`(새 — `default`·`masterBlocked`)
**완료 기준 L ↔ 테스트**

| 기준 | 테스트 |
|---|---|
| MSW 시나리오 | `useOrders.test`(주문내역·주문상세·취소·환불 계좌·호스트 문의), `useMyPage.test`(프로필·관심 호스트·아카이빙·탈퇴), `mypage-rules.test`, `me/schema.test`, `order/schema.test` 「P9 주문 스키마」, e2e `mypage.spec` 11건 |
| 상태 5종 + `refundStatus` 매핑 하나 | `mypage-rules` 「주문 상태 5종 × refundStatus → 표시(목록·상세 공용 매핑 하나)」(it.each + 「서버 enum 5종 × 3종 + UNKNOWN 조합이 모두 라벨을 갖는다」), 훅 「첫 페이지를 쿠키와 함께 읽고, 행마다 상태 라벨이 주문상세(O-3)와 같은 매핑에서 나온다」 |
| `canCancel`·`canEditRefundAccount`로만 노출 | 훅 it.each 「버튼 노출은 서버 canCancel로만: %s」, `mypage-rules` 「환불 계좌 입구 — canEditRefundAccount · 유도 refundAccountRequired」 |
| 탈퇴 `USER_400_6` | 훅 「에러 분기 USER_400_6 → "마스터를 양도한 뒤 탈퇴해 주세요", 이동 없음, 토스트 없음」, 「성공하면 캐시와 dd:session을 지우고 홈으로 하드 이동한다」 |
| 아카이빙 `orderUuid=null` | `mypage-rules` 「아카이빙 orderUuid=null이면 주문상세 주소가 없다」, 훅 「전체(year 없음)로 읽고, 연도 탭은 응답 years, orderUuid=null이면 주문상세로 가지 않는다」, e2e 「orderUuid가 없는 공연은 주문상세로 가지 않고, 있는 공연은 그 주문상세로 간다」 |
| 유료 = 계좌 → 환불 요청, 무료 = 즉시 취소 | 훅 「유료: 계좌 값 없이 부르면 요청하지 않고 refundAccountMissing(계좌 시트)」, 「유료: 칸 오류면 요청하지 않는다」, 「유료: 계좌를 넣으면 목록에서 고른 bankCode로 O-4 → 환불 요청 상태, 상세 캐시·주문내역·티켓탭 갱신」, 「무료: 본문 없이 O-4 → 바로 취소」, 규칙 「유료 취소는 환불 계좌가 필요하고, 무료는 필요 없다」, it.each 「취소 결과: %s + %s → %s」 |
| 남의 주문 → 공용 404 | 훅 「남의(없는) 주문 주소면 공용 404 안내」, e2e 「남의(없는) 주문 주소는 공용 404 안내」 |
| 선물 안내 조건 | `mypage-rules` 「주문취소 자리 — canCancel · 선물 안내 조건(patterns §20)」 8행 + 「giftBlocksCancel: %s → %s」, 훅 「경합 Order_400_24: O-3을 다시 읽고, 다시 읽은 주문이 선물 조건이면 선물 안내 — [주문취소] 자리도 안내로 바뀐다」, e2e 「선물 대기 티켓이 있는 주문은 [주문취소] 대신 선물 안내」 |
| 환불 계좌 유도·`maskedAccountNumber` 갱신 | 훅 「유료 거절: 입력 유도 → PUT(bankCode만) → maskedAccountNumber가 생기고 유도가 꺼진다」, 「입금 미확인 거절은 입구만 있고 유도가 없다」, 「수정: 처음 값은 은행·예금주만(계좌번호는 다시 입력), 저장하면 마스킹 값이 바뀐다」 |
| 프로필 이미지 PM-3 → S3 → PM-2 → GM-1 | 훅 「이미지: PM-3 발급 → S3 PUT → PM-2 {profileImageKey} → 세션 키의 profileImageUrl이 바뀐다」, 「에러 분기 USER_400_5(본인 이미지 아님) → 안내, retry()는 같은 파일로 PM-3 발급부터 다시」, 「기본 이미지로: PM-2 {profileImageKey: ""} → profileImageUrl null」 |
| 관심 호스트 해제 | 훅 「해제하면 DELETE 뒤 모든 필터의 목록에서 빠지고, 목록을 다시 읽지 않는다」, 「호스트 홈 viewer 캐시가 있으면 isFollowing도 맞춘다」 |
| 호스트 문의 GP-3 쿠키 | 훅 「시트를 열기 전에는 요청이 없고, 열면 GP-3을 쿠키와 함께 한 번 읽어 원문 연락처를 준다(공개 GP-3은 부르지 않는다)」, 「삭제된 공연(eventId null)이면 요청하지 않고 문의 입구가 없다」, e2e 「호스트 문의는 열 때 GP-3을 쿠키와 함께(브라우저) 한 번 읽는다」 |
| 본문 `bankCode` | `mypage-rules` 「보내는 본문: 앞뒤 공백을 지우고 bankCode만(bankName 없음), 요청 스키마를 통과한다」, 훅 「은행 목록을 받았으면 목록에 없는 코드는 요청 없이 칸 오류」, 「옛 자유 입력 계좌(bankCode null)는 은행을 비워 목록에서 다시 고르게 한다」 |
| 삭제된 공연(`event: null`) | 훅 「삭제된 공연(event: null)이어도 깨지지 않고, 취소 입구·호스트 문의가 없다」, 「삭제된 공연의 주문도 행으로 나오고 eventRemoved」, e2e 「삭제된 공연의 주문상세는 공연 정보 없이 열리고 취소·문의 입구가 없다」 |
| 에러 분기 §24 P9 | `mypage-rules` 「에러 분기 — patterns §24 P9 행」(취소 5행·환불 계좌 3행 + 2), 훅 it.each 「에러 분기 %s → O-3 다시 읽기 + "%s"(토스트 없음)」 3행, 「에러 분기 Order_400_25(계좌 없음) → 다시 읽지 않고 refundAccountMissing(계좌 시트)」, 환불 계좌 it.each 3행, 「표에 없는 코드(Order_404_1)는 전역 토스트로 간다」, 프로필 「에러 분기 USER_400_4(공백만) → 칸 오류, 토스트 없음」 |

**결정**: 호스트 문의는 viewer만 읽기(`useOrderHostContacts` — 보호 화면이라 세션 확정 뒤, 열 때 쿠키 GP-3 한 번. 공개 GP-3은 부르지 않는다. `useEventContacts`는 프리페치 전제의 `useSuspenseQuery`라 쓰지 않음, patterns §20). 탈퇴는 `authApi`가 아니라 `withSessionRecovery`로 감싼 v1 DELETE(보호 API라 만료 쿠키면 401 → 재발급 후 한 번 다시, tech-decisions §4). 성공하면 캐시·`dd:session` 정리 뒤 홈으로 하드 이동. 환불 계좌 본문은 `bankCode`만 보내고 `bankName`은 생략(서버가 채운다). 은행 목록은 `src/api/refund`에 두었다 — P12 티켓 폼과 공유할 때 `src/api/bank`로 옮길지는 미정. 관심 호스트 탭 라벨("전체 / 공연 예정 / 지난 공연만")·거절 사유 라벨("입금 미확인 / 결제 금액 오류 / 티켓 매진")은 잠정(design-requests)
**남음**: V 전부. 실서버 확인 — 탈퇴 응답 래퍼(본문 `data` null 가정), `bankName` 생략 요청이 통과하는지. mock 정합성: 티켓탭 fixture(`fixtures/my-ticket.ts`)의 `mock-order-tickets-*` 주문이 O-3 mock에 없어 티켓탭 [주문상세]로 가면 404 — 맞출 거리

## P9b-L — 알림 (로직)

**상태**: done (2026-10-25, 커밋 `0022755`) — V 전부 남음. 호스트 주문 알림의 `?order=` 진입 검증은 P13a-L과 나눔
**변경**: `src/api/notification/`(새 — `schema.ts` 17종 `openEnum`·대상 4종·`extra` 값 `string | null`, `queries.ts` `NOTIFICATIONS_KEY`·`unreadNotificationCountQuery`(GN-2, `meta.silent`)·`NOTIFICATIONS_INFINITE_KEY`·`notificationsQuery`(GN-1), `mutations.ts` `readNotificationsMutation`(PN-3)). `src/api/query-client.ts` `shouldToastQueryError`에 세 번째 인자 `meta`(`meta.silent`면 토스트 없음). `features/shared/notification/model/`: `notification-kind`(`NOTIFICATION_CATEGORIES`·`notificationCategory`·`notificationAudience`·`isApprovalNotification`·`notificationHref`·`toNotificationView`·`readRequestOf`), `useNotificationBell`(벨 — S7, P9b-L이 먼저 만들었다), `useNotificationInbox`, `useReadNotifications`. 화면 자리 `NotificationInboxView`, 라우트 `(protected)/mypage/notifications`. mock: `fixtures/notification.ts`, `notification.handlers`(`default`·`empty`·`listServerError`·`countServerError`·`readServerError`)
**완료 기준 L ↔ 테스트**

| 기준 | 테스트 |
|---|---|
| MSW 시나리오 | `useNotification.test`(벨·알림함), `notification-rules.test`, `notification-api.test`, e2e `notifications.spec` 6건 |
| 17종 매핑·모르는 타입 | `notification-api` 「백엔드 알림 17종을 모두 안다(#810 리마인더 2종 포함)」, 「대상은 HOST · ORDER · GIFT · EVENT 4종」, 「extra 값이 null이어도(서버가 null 사유를 그대로 직렬화) 읽는다」, `notification-rules` 「알림 17종 → 카테고리·아이콘(plan P9b, Q13)」 it.each + 「17종 모두 UNKNOWN이 아닌 카테고리 3종 중 하나로 간다」, 「문구는 서버 title·body 그대로, 모르는 타입도 깨지지 않는다」, 훅 「모르는 타입·모르는 대상이 와도 깨지지 않고 기본 아이콘 + 서버 문구로 나온다」 |
| 벨 `count > 0`·PN-3 뒤 갱신 | 훅 「로그인하면 GN-2(쿠키 포함)를 읽고 count > 0이면 빨간 점」, 「안 읽은 알림이 0이면 빨간 점이 없다」, 「비로그인이면 GN-2를 부르지 않고 벨을 그리지 않는다」, 「GN-2가 실패하면 빨간 점 없이 둔다(벨은 화면을 막지 않는다)」, 「벨 조회(GN-2)는 배경 재조회가 실패해도 전역 토스트를 띄우지 않는다(meta.silent)」, 「refresh()는 GN-2를 다시 읽는다(메뉴·드로어 진입)」 |
| 읽음 뒤 `unreadCount`로 벨 | 훅 「승인 알림을 누르면 PN-3 {notificationIds:[id]} → 행은 바로 읽음, 벨은 응답 unreadCount로, 티켓탭 공지 바가 풀린다」, 「모두 읽음은 PN-3 {readAll:true} → 불러온 행이 모두 읽음, 벨 0, 공지 바 다시 읽기」, 「PN-3이 실패하면 이 요청이 바꾼 행만 안 읽음으로 되돌리고 벨은 그대로」, 「이미 읽은 알림을 누르면 PN-3을 보내지 않는다」, `notification-api` 「GN-2 안 읽은 수와 PN-3 응답 {updatedCount, unreadCount}」, e2e 「모두 읽음은 PN-3 {readAll:true}, 다시 들어와도 모두 읽음」 |
| 승인 알림 → 공지 바 해제 | `notification-rules` 「승인 알림(ORDER_APPROVED)만 티켓탭 공지 바를 푸는 알림이다」, 훅 「알림을 누르고 바로 알림함을 떠나도(언마운트) 벨과 공지 바가 갱신된다」, 「승인 알림이 아닌 알림을 읽으면 공지 바(T-3)를 다시 읽지 않는다」, e2e 「승인 알림을 누르면 PN-3 단건 → 주문상세로, 티켓탭 공지 바가 풀려 있다」 |
| `target.type` 4종별 이동 | `notification-rules` 「알림을 누르면 갈 곳 — target.type별(Q1 기본안 + #810)」 13행, 훅 「target.type 4종별 이동 경로가 행에 붙는다」, e2e 「target.type별 이동 — EVENT → 공연 상세, GIFT → 티켓탭, HOST → 호스트 홈」, 「호스트가 받은 주문 알림은 예매자 관리 ?order= 링크(진입 검증은 P13a)」 |

그 밖: 알림함 무한 스크롤 「첫 페이지(20건)를 읽고 다음 페이지는 page=1로 — 건수 UI 없이 hasNext로 끝난다」, 「다음 페이지가 실패하면 기존 행을 지우지 않고 nextPageFailed → fetchNext로 다시」, 「알림이 없으면 빈 상태」, e2e 「비로그인이면 로그인으로 가고 돌아올 곳은 알림함」, 「로그인하면 200, GN-1은 브라우저에서만 첫 페이지부터」.

**결정**: 키 구조 `['me','notifications','unread-count']`·`['me','notifications','infinite',{size}]`(patterns §21). 읽음 요청은 같은 `scope`로 순서대로 보내고, 캐시 반영은 `useMutation` 옵션에 둔다(언마운트 뒤에도 벨·공지 바 갱신). 벨 조회는 `meta.silent`로 배경 재조회 실패 토스트 없음(patterns §4-5). 호스트 주문 알림 4종(`ORDER_PENDING_APPROVE`·`ORDER_REFUND_REQUESTED`·`ORDER_CANCELED_BY_USER`·`REFUND_ACCOUNT_CHANGED`) → `/hosting/events/{eventId}/guests?order={uuid}`(eventId null이면 이동 없음). 모르는 타입 + `ORDER` 대상은 이동 없음. `EVENT` 대상 eventId null이면 `targetId`로 공연 상세. `GIFT_TICKET_CANCELED`는 티켓선물 안내로 묶음, 공연 알림 아이콘 `alarm-clock`은 아이콘 세트에 없음 — 둘 다 design-requests 확인 요청
**정리할 거리**: `NOTIFICATIONS_KEY`가 `src/api/notification/queries.ts`와 `features/audience/gift/model/gift-cache.ts` 두 곳에 같은 값(`['me','notifications']`)으로 정의돼 있다 — 하나로 정리
**남음**: V 전부. 호스트가 받은 주문 알림의 `?order=` 진입 검증은 P13a-L(이 Phase는 링크까지)
**검사**(P9-L · P9b-L 통합 뒤): typecheck · lint · prettier · test(1402) · test:stories(193) · build · e2e(174) 통과
**문서 반영**: plan P9·P9b·S7·API 표, patterns §4-5·§20·§21, design-requests Q1·Q13·새 확인 요청, directory-structure(api·features·라우트), tech-decisions §4

## 2026-10-25 연락처 마스킹 대응(A안)

백엔드 #846(공개 GP-3·GH-3가 비로그인에게 전화·이메일을 가린다)에 맞춘 코드 수정. 사용자 결정 A안: 연락처는 사용자별 값이고, 서버 조회는 그대로 토큰 없이 하며, 로그인 사용자는 쿠키로 다시 읽은 원문을 쓴다. 가린 값은 링크로 만들지 않는다(관제 확인 내용을 옮김).

- **공연 상세**: `eventDetailViewerQuery(eventId)` — 키 `['events', id, 'viewer']`, 쿠키, 프리페치 안 함, `staleTime` 0(`src/api/event/queries.ts`). `useEventContacts(eventId, {open})` → `{status: idle|pending|ready|error, items, masked, retry}`(`src/features/audience/event/model/useEventContacts.ts`). 요청 조건은 `open && 세션 있음`, 익명은 요청 없이 공개(가린) 값. 한 번 받은 원문은 닫아도 유지.
- **호스트 홈**: 로그인 사용자에게 이미 부르는 `hostViewerQuery`(GH-3 쿠키) 응답에서 연락처를 읽는다(추가 요청 없음 — "시트를 열 때"가 아니라 viewer 확정 때). `useHostHome().contacts`는 `ContactsState`(`src/features/shared/contact/model/viewer-contacts.ts`의 `resolveContacts`).
- **`contact-link.ts`**: `masked` 필드, `isMaskedContact`(`PHONE`·`EMAIL` 값에 `*`) → `href: null`. 알려진 한계: 원문 이메일 아이디에 `*`가 있으면 가린 값으로 오판한다(백엔드가 가림 여부를 따로 주지 않는다).
- **미확인 구간**: 만료 액세스 쿠키로 viewer를 부르면 #792 때문에 익명 200(가린 값) → `masked: true`인 `ready`, 재발급 없음. 실제로 생기는 구간인지 확인하지 않았다(tech-decisions §4).
- GH-3 `members[]`(#811)는 프론트 스키마에 없고 쓰지 않는다(멤버 줄은 GH-6).
- **mock**: `src/api/__mocks__/privacy-mask.ts`(백엔드 `PrivacyMasker` 이식). GP-3·GH-3 핸들러가 익명·만료면 가린 값을 준다.

| 기준 | 테스트 |
|---|---|
| 가린 값은 링크 없음 / 원문은 링크 | `contact-link.test` 가림 14행 + 원문 4행 |
| 마스킹 형식이 백엔드와 같음 | `privacy-mask.test` 백엔드 기대값 21행 |
| 공연 상세 연락처 상태 | `useEventContacts.test` |
| 호스트 홈 연락처 상태 | `useHostHome.test` |
| 화면 흐름 | e2e `event-detail` 「공연 상세 — 문의처(사용자별 값)」 2건 |

**검사**: test(1087) · test:stories(187) · e2e(136) 통과(관제 확인).

## 2026-10-25 백엔드 변경으로 생긴 코드 수정 거리

백엔드 `dev` `24aa595` → `432cce4`(PR 32개), 백엔드 Develop 기획서(2026-10-25), v1 프론트 운영(Front #345~#370) 대조로 나온, **이미 구현된 코드**에 필요한 수정 목록이다. 이 단계에서는 문서만 고쳤고 코드는 고치지 않았다(A안 항목만 위 절에서 완료). 아직 구현하지 않은 Phase의 일은 plan 각 Phase에 넣었다. **#4~#18은 커밋 `939a1e0`에서 처리했다** — 아래 "2026-10-25 백엔드 `432cce4` 따라가기" 절.

| # | 파일 · 심볼 | 이유 | 근거 PR | 상태 |
|---|---|---|---|---|
| 1 | `src/features/audience/event/model/useEventDetail.ts`, `src/features/shared/host-home/model/useHostHome.ts`, `src/api/event/queries.ts` | 공개 쿼리의 `contacts`가 비로그인 값(가린 값)이라 로그인 사용자에게도 가린 값이 보였다 | #846 | **완료(A안)** — 위 절 |
| 2 | `src/features/shared/contact/model/contact-link.ts` `hrefOf` | 가린 이메일 `ab***@gmail.com`이 `EMAIL` 정규식을 통과해 `mailto:` 링크가 됐다 | #846 | **완료(A안)** |
| 3 | `src/api/__mocks__/event.handlers.ts`·`host.handlers.ts`(가림), `event-detail.handlers.ts`(viewer 5xx 시나리오) | 익명 요청에 가린 연락처를 주지 않았다 | #846 | **완료(A안)** |
| 4 | `src/api/gift/schema.ts` `GIFT_CANCEL_REASONS` | 선물 `cancelReason`에 `ADMIN`(운영자 강제 회수)이 생겼다. 지금은 `openEnum`이 `UNKNOWN` + warn 로그로 받는다(깨지지는 않는다). `ADMIN`을 더한다 | #826 | **완료** |
| 5 | `src/api/auth/schema.ts` `RegisterBody`, `src/features/shared/auth/model/register-form.ts` | 가입 본문에 `termsAgreed`(이용약관 체크 값)·`ageOver14Confirmed`·`agreementVersion`이 없다(`marketingAgree`만). 만 14세 확인 칸은 v2 계획에 없다(design-requests Q42) — 동의 항목은 v2 계획 그대로 | #840·#850 | **완료** — `termsAgreed`만(만 14세는 Q42라 미전송) |
| 6 | `src/api/order/schema.ts` `CreateOrderRequestSchema`(`z.strictObject`), `src/features/audience/checkout/model/option-form.ts` | 주문 본문에 `hostProvisionAgreed`·`dudoongTicketNoticeConfirmed`·`agreementVersion`을 넣을 수 없다(strict라 스키마 확장 필수). 값을 만들 칸은 design-requests Q42 | #840 | **완료** — 스키마만, 화면 칸이 없어 안 보냄(Q42) |
| 7 | `agreementVersion` 상수 | v2는 앱 하나라 상수 하나(`'2026-10'`)로 둔다. v1은 티켓 앱 상수와 어드민 하드코딩 두 곳(Develop 기획서 "두 곳 모두 올린다") | #840 | **완료** |
| 8 | `src/api/__mocks__/auth.handlers.ts`·`order.handlers.ts` | 동의 강제 400 `Agreement_400_1` 시나리오가 없다 | #840 | **완료** |
| 9 | `src/api/__mocks__/respond.ts` `errors.noToken`(L37-38)·주석(L17), `src/api/__mocks__/me.handlers.ts` 주석, 테스트(`http.test.ts`, `auth-handlers.test.ts`, `errors.test.ts`, `auth-wiring.test.tsx`, `auth-outcome.test.ts`, `__mocks__/handlers.test.ts`) | 토큰 없음이 `fail(403, 'AUTH_403_2', …, 401)`이다 → 실제는 HTTP 401 + 본문 401 `AUTH_401_2`. 런타임 분기는 HTTP 상태 기준이라 동작 영향은 없다 | #808 | **완료** |
| 10 | `src/api/auth-handlers.ts` `STALE_ACCESS_CODES`(L29)·재시도 분기(L87), `src/features/shared/auth/model/auth-outcome.ts` `retryLater`(L8·L19) | 재발급·로그인 콜백의 401(낡은 액세스 쿠키)은 #792로 더 이상 오지 않는다. 동작상 무해 — 남길지(방어) 지울지 정한다. 주석의 근거(B6)는 고친다 | #792 | **제거** |
| 11 | `src/api/__mocks__/auth.handlers.ts` 시나리오 `kakaoLinkStaleAccess`·`kakaoExchangeStaleAccess`·`kakaoLoginStaleAccess`·`refreshStaleAccess`·`logoutStaleAccess` | 백엔드에 더는 없는 응답을 흉내 낸다. 대신 "보호 API + 위조 쿠키 → 401 `GLOBAL_401_1` + `accessToken` 삭제 `Set-Cookie`" 시나리오가 없다 | #792·#793 | **완료** |
| 12 | `src/api/__mocks__/respond.ts` `errors.refreshRejected` 주석 | 사유 "다른 기기에서 덮어씀"이 #807로 없어졌다(기기별 세션) | #807 | **완료** |
| 13 | `src/api/order/schema.ts` `AccountSchema`·`MyRefundAccountSchema`, `src/api/__mocks__/fixtures/order.ts` | 응답 `bankCode`가 없다(z.object라 파싱은 깨지지 않는다) | #804 | **완료** |
| 14 | `src/features/audience/checkout/model/payment.ts` `tossTransferLink`(TODO(B3), `bank: account.bankName.trim()`) | B3 해결 — 토스 은행 값을 `bankCode` 매핑으로 만들고 `bankCode`가 `null`이면 토스 버튼을 숨긴다. 매핑 값은 실기기 확인(P7) | #804 | **`bankCode` null이면 토스 버튼 숨김 — P7-V(화면 판정). 매핑 TODO(B3, 실기기 뒤)** |
| 15 | `/api/v2/banks` mock 핸들러 | 없다(P9 환불 계좌·P12 티켓 폼에서 필요) | #804·#813 | **완료** — 해소(P9-L `banksQuery`가 이 mock으로 테스트, 커밋 `0022755`) |
| 16 | `public/term.html`·`public/privacy.html` | 개정 전 약관이다(v1 #355 직전 파일과 바이트 동일, 2026-10-25 비교). 2026-10-25 시행 개정본(Front #355, `release/ticket` `fc3278d`)으로 교체. `next.config.ts`의 `/meta/term`·`/meta/privacy` rewrite는 이미 있다 | Front #355 | **완료** |
| 17 | `public/no-poster.png` | v1 운영은 포스터 로드 실패 때 `/no-poster.png`로 바꾼다(Front #348). v2 `public/`에 자산이 없다(참고 — 쓸지는 V, design-requests Q26) | Front #348 | 참고(Q26 대기) |
| 18 | `src/api/host/schema.ts` `HostDetailSchema` 주석(L14-17 "공개 필드") | `contacts`가 공개 필드가 아니게 됐다 — 주석 정리 | #846 | **완료** |

`src/api/my-ticket/schema.ts`의 `event` nullable(#789)과 체크인 `result` 5종(#798)은 이미 맞다.

**mock 정합성 메모(P9-L 뒤)**: 티켓탭 fixture(`src/api/__mocks__/fixtures/my-ticket.ts`)의 `mock-order-tickets-a`~`d` 주문이 O-3 mock(`fixtures/order.ts`)에 없어, mock에서 티켓탭 [주문상세]로 가면 404다 — 두 fixture를 맞출 거리(코드 미수정).

## 2026-10-25 백엔드 `432cce4` 따라가기 (커밋 `939a1e0`)

위 표 #4~#18의 처리. 원칙은 "백엔드에 없는 응답은 흉내 내지 않고, 사용자가 체크하지 않은 동의는 보내지 않는다"이다.

- **동의 기록(#5~#8)**: `src/api/shared/agreement.ts` — `AGREEMENT_VERSION = '2026-10'`(상수 한 곳), `agreementFields({...})`는 `true`인 것만 남기고 하나라도 있으면 `agreementVersion`을 붙인다(없으면 빈 객체). 가입 `toRegisterBody`는 이용약관 체크를 `termsAgreed`로 싣는다. 만 14세(`ageOver14Confirmed`)는 화면 칸이 없어 보내지 않는다(TODO(Q42)). 주문 `CreateOrderRequestSchema`는 `hostProvisionAgreed`·`dudoongTicketNoticeConfirmed`(`z.literal(true).optional()`)·`agreementVersion`(50자)을 받고, 동의 필드와 `agreementVersion`이 짝이 안 맞으면 스키마 실패. `toOrderBody`는 칸이 없어 동의 필드를 보내지 않는다(TODO(Q42)). mock 세트 `authHandlers.registerAgreementEnforced`·`orderHandlers.agreementEnforced`(400 `Agreement_400_1`) — 강제가 켜지면 지금 본문은 가입 = 일반 실패, 주문 = 전역 토스트(patterns §24).
- **낡은 액세스 쿠키(#10·#11)**: `auth-handlers.ts`의 재발급 재시도(`STALE_ACCESS_RETRY_MS`·코드 집합)를 지웠다 — 재발급 4xx는 401 포함 모두 세션 상실. `classifyAuthFailure`의 401 분기를 지웠다 — 로그인 링크 발급·콜백·가입 제출의 401은 일반 실패 `failed`. mock은 `*StaleAccess` 세트 5개를 지우고 세션 상태에 위조(`accessToken=forged` → 보호 경로만 401 `GLOBAL_401_1` + 쿠키 삭제 `Set-Cookie`, `errors.invalidToken`)를 더했다. 공개 GET·재발급·OAuth·로그아웃은 만료·위조 쿠키에도 익명 통과. e2e `setMockSession(page, 'forged')`.
- **토큰 없음(#9)**: `errors.noToken`이 HTTP 401 + 본문 401 `AUTH_401_2`. 주석·테스트 이름을 맞췄다. 런타임 분기는 HTTP 상태라 동작 변화 없음.
- **은행(#13~#15)**: `BankCodeSchema`, `AccountSchema`·`MyRefundAccountSchema`에 `bankCode`(nullable, 키 누락은 계약 위반). fixture 계좌 `bankCode: '088'`. `bankHandlers`(`GET /api/v2/banks`, 25개 배열, 기본 목록). 토스 링크는 아직 `bankName` — `bankCode` → 토스 값 매핑과 null일 때 버튼 숨김은 근거 있는 매핑 표가 없어 실기기 확인(P7) 뒤(TODO(B3)).
- **그 밖**: 선물 `GIFT_CANCEL_REASONS`에 `ADMIN`(#4). `respond.ts` `refreshRejected` 주석(#12, 기기별 세션). `HostDetailSchema` 주석(#18). `public/term.html`·`privacy.html`을 2026-10-25 시행 개정본으로 교체(#16). #17(`no-poster.png`)은 참고로 남김(Q26).

| 기준 | 테스트 |
|---|---|
| 동의 필드는 체크한 것만, 버전은 그때만 | `agreement.test` 「동의 기록 필드(#840·#850) — 사용자가 체크한 것만…」(버전 상수 + 5행) |
| 가입 본문 `termsAgreed`만 | `register-form.test` it.each(이용약관 체크 → `termsAgreed` + 버전 / 미체크 → 키 없음) |
| 가입 동의 강제 400 | `useKakaoCallback.test` 「동의 강제가 켜진 백엔드(Agreement_400_1 — 만 14세 미전송)면 일반 실패로 남고 이동하지 않는다」 |
| 주문 스키마 동의 필드·`bankCode` | `order/schema.test` — 버전 짝 실패 4행·통과 행, `bankCode` 2행 + 키 누락 실패 |
| 주문 본문에 동의 필드 없음·강제 400 | `useCheckout.test` 「동의 기록 필드(#840) — 화면 칸이 없어 보내지 않는다(Q42)」 2행, 「동의 강제가 켜진 백엔드면 400 Agreement_400_1 — 화면 표에 없어 전역 토스트, 완료로 가지 않는다」 |
| 낡은 액세스 쿠키(#792·#793) — 보호 경로만 401 | `__mocks__/handlers.test` 「낡은 액세스 쿠키(#792·#793)…」(쿠키 없음 `AUTH_401_2` / 만료 `AUTH_401_1` / 위조 `GLOBAL_401_1` + 쿠키 삭제, 공개·재발급·로그아웃 익명 통과), 은행 목록 25개·코드 9행·위조 쿠키 200 |
| 재발급 401은 재시도 없이 상실 | `auth-handlers.test` 「재발급의 401은 다시 시도하지 않고 상실(#792…)」 3코드 |
| 로그인 401 → 일반 실패 | `auth-outcome.test` 401 3코드·`SessionLostError` → `failed`, `useKakaoLogin.test`·`useKakaoCallback.test` 만료·위조 쿠키 it.each |
| 토큰 없음 `AUTH_401_2` | `http.test` 「본문 status가 HTTP 상태와 달라도 HTTP 상태를 쓴다…」, `errors.test`, `auth-wiring.test` 정지·탈퇴 행 |
| 선물 `ADMIN` | `gift/schema.test` 「선물 취소 이유(cancelReason)」 6행 + GiftResult |
| 토스 링크 `bankCode` 영향 없음 | `rules.test` `bankCode` 2행(088·null) |
| 화면 흐름 | e2e `auth.spec` 「낡은(위조) 액세스 쿠키가 남아 있어도 링크 발급·콜백은 익명으로 통과해 로그인된다(#792)」, 「위조 액세스 쿠키(401 GLOBAL_401_1 + 쿠키 삭제)면 재발급 뒤 화면이 정상 렌더(#792)」, `legal.spec` `/meta/term`·`/meta/privacy` 200 + 2026-10-25 개정본 |

**문서 반영**: api-contract §4·§6·§7·§9, tech-decisions §4 인증·§19·§24, patterns §5-1·§24, plan P4a·P4b·P7·P12, backend-questions B6·예정 변경 표, directory-structure(api), storyboard.

## 2026-10-25 디자인 시스템 변경으로 생긴 코드 수정 거리

디자인 시스템 파일(`0QD9tGSt8ZciDqe7ol2gYH`) 2026-10-25T09:12Z 판과 10-14T17:51Z 판(design-system.md 작성 직전)의 비교([`design-system.md`](./design-system.md) 머리말·§7 "디자인 시스템 반영(2026-10-25)")에서 나온, **이미 구현된 `src/ui`(P1·P2)** 의 수정 목록이다. 이 단계에서는 문서만 고쳤고 코드는 고치지 않았다. **#1~#9는 커밋 `456e5f2`에서 처리했다**(아래 표 상태, 끝의 "처리" 문단). 지금 `src/features`·`src/app`은 아래 컴포넌트(Tabs·Fab·Button `tonal`·Chip `concert`)를 쓰지 않는다(2026-10-25 검색) — 화면 영향은 없고 스토리만 바뀐다. "V"는 그 화면의 디자인 단계(plan §0)에서 한다는 뜻이다.

| # | 파일 · 심볼 | 지금 코드 | Figma(2026-10-25) | 상태 |
|---|---|---|---|---|
| 1 | `src/ui/components/Button/Button.css.ts` `size.md`·`compoundVariants`(md `iconOnly` 폭) | 높이 45, 아이콘만 폭 45 | medium 변형이 모두 46h(옛 판은 아이콘형만 46) | **완료** |
| 2 | 같은 파일 `variant.secondary` | Hover·Pressed 모두 `background.grey`(#EEEEED) | Hover #F7F7F6(변수 `120:982`), Pressed #EEEEED(`197:4875`), 테두리는 둘 다 `surface/default-border`. Disabled는 테두리 없음(코드와 같음) | **완료** |
| 3 | 같은 파일 `variant.tonal`(primary 2)·주석 | 글자 `text.brandLabel`(Violet 400), Pressed 배경 `brand.primarySubtle`, Hover 없음 | Normal 글자·아이콘 Violet 300(`424:686` — 코드 `brand.onPrimaryContainer`와 같은 값), Hover 배경 Violet 200 + 글자 Violet 400, Pressed 배경 Violet 300 + 글자 Neutral 50. 새 Normal 대비 2.75:1이라 디자이너 확인 요청을 같이 냈다(design-system §5) | **완료** |
| 4 | `src/ui/components/Fab/Fab.css.ts` | Hover·Pressed가 투명도 0.9·0.8 | round Primary Hover #232220(Neutral 700), Pressed #0A0A09(Neutral 900), Disabled `interaction/disabled-bg`(코드와 같음). 흰 판 `Color=Secondary`(배경 `text/inverse`, Hover #EEEEED, Pressed `surface/default-border`)가 새로 생겼다 — 쓰는 화면이 생기면 변형 추가(V) | **완료**(round Secondary는 V) |
| 5 | `src/ui/components/Tabs/Tabs.css.ts` `tab`·주석 | 선택 `brand.primary` 글자·밑줄, 미선택 16 Bold `text.primary` | 선택 글자·밑줄 `text/primary-label`(검정), 미선택 `Label/lg`(16 Regular) `interaction/inactive`. `type=데스크탑`(20px `Heading/md`·`- emphasized`, 선택 48h)은 쓰는 화면이 생기면(V) | **완료** — `size` md/lg(lg 48 통일) |
| 6 | `src/ui/theme/tokens.css.ts` `chip.ddayText`·`chip.ddayBg`·`chip.pastBg`, `src/ui/theme/colors.ts`, `src/ui/components/Chip/Chip.css.ts` `tone.dday`·`tone.past` | D-day 글자 Coral-red 200·배경 Coral-red 50, 지난 공연 배경 Neutral 50 | D-day small 배경 `brand/accent-subtle`·글자 `brand/accent`(large는 `status/warning-subtle`·`status/warning`, 라이트 값 같음), 지난 공연 배경 `interaction/disabled-bg`(Neutral 100). 의미 색이 됐으므로 `chip.dday*`·`chip.pastBg` 전용 토큰을 의미 색으로 바꿀 수 있다 | **완료** |
| 7 | `src/ui/components/Chip/Chip.tsx`·`Chip.css.ts` concert `tone`(주석 "dday=…공연 중") | `ONGOING`을 D-day 모양으로 그린다(design-system §3 옛 잠정안) | `ing`(공연중 — 배경 `brand/accent`, 글자 `brand/accent-subtle`)이 생겼다. `size` small(22h, 좌우 10, 모서리 6, `Label/sm`)·large(25h, 좌우 12, 모서리 8, `Label/md`) — large는 공연준비 홈 PC 목록(P10a-V) | **`ing` 완료** · V(large) |
| 8 | `src/ui/icons/svg/`·`registry.ts`(`generate.mjs`로 생성), `src/ui/icons/README.md` 추출 절차 | 44종 58개 | 새 변형 11개 — `edit`·`up`·`diagonal`·`pop out`·`archiving`·`location`·`music`·`log out`·`update`(24 outline), `chevron-left`·`chevron-right` 20. 쓰는 곳: `diagonal`(통계 카드 ↗), `pop out`(사이드바 "공연 페이지 보기"), `edit`(대시보드 머리·`My`), `archiving`·`update`·`log out`(`My`), chevron 20(GUI 사이드바). `Ticket` filled는 세트 밖 낱개 `ic/ticket/filled/24`(`183:1130`)로 옮겨져 세트(`36:178`)만 내보내면 빠진다 — 추출 절차에 낱개를 더한다. `Ticket` → `ticket` 이름 변경은 `FIGMA_NAME_MAP`과 결과 키가 같다 | **완료** |
| 9 | `src/ui/illustrations/*.png` 6종, `Illustration.tsx` | PNG(벡터가 0.3~6.5MB, 포스터는 8MB 초과라서 — design-system §4-1) | REST SVG 내보내기가 8~75KB로 줄었다(포스터 준비중 40KB, login 60KB 등, design-system §3 일러스트 행). §4-1 "디자이너가 벡터를 단순화하면 SVG로 바꾼다" 조건 — SVG로 바꿀지 정한다. 포스터 준비중의 색 변경(밝은 회색)은 지금 PNG가 이미 같다 | **완료** — SVG로 전환 |
| 10 | `src/ui/illustrations/avatar-*.svg` | 몸통 #131313, 흰 부분 white | 몸통 대부분 #0A0A09(새 변수 `605:1952`), 흰 부분 #F7F7F6(`606:1920`). 채움 36개는 아직 #131313이라 Figma 작업이 끝나지 않았다 | 보류(디자이너 작업 끝난 뒤 재추출) |
| 11 | `src/ui/theme/tokens.css.ts` `shadow` | `drop`(y 4, blur 4, 10%) 하나 | 이펙트 스타일 `drop shadow2`(y 0, blur 9.2, 10%)가 생겼다 — PC 아바타 ▾ 메뉴 `My`가 쓴다 | V(P4s 아바타 메뉴) |
| 12 | `src/ui/theme/breakpoints.ts` | desktop 1024 · wide 1280 | 디자인 시스템에 호스팅 그리드 1133/1280/1440(12칼럼·16·24)과 Tablet 12칼럼이 생겼다. 토큰 나누기는 이미 "P4s 착수 전에 정한다"(design-system §2, Q38) — 이번 변경으로 새로 생긴 일은 없다. → 2026-10-31 사용자 결정으로 관객·호스팅 모두 1024, 나누지 않는다(Q38 닫힘) | 참고 |

`Header`의 `logo="host"`(`host title`), `Illustration`의 `dashboard-*`(`ic_대시보드` — 색 구성 같음), 텍스트 스타일·`titleNumber`(Saira Condensed)는 바꿀 것이 없다. 대시보드 숫자 폰트는 사용자 결정대로 `titleNumber`가 정본이고 디자이너 확인 중이다(design-requests Q14) — P13a-V에서 그린다.

**처리(커밋 `456e5f2`, 2026-10-25)**: Button medium 46h·`secondary` Hover/Pressed 분리·`tonal` 글자 Violet 300 + Hover·Pressed, `Fab` Hover·Pressed 색(투명도 대신), Tabs 검정 선택·회색 미선택 + `TabList` `size` md(44h)·lg(48h 통일 — Figma 선택 48·미선택 44와 다름), Chip concert 의미 색 + `ing`, 전용 토큰 `chip.dday*`·`chip.pastBg` 삭제와 `button.*` 추가(Figma 변수 이름을 몰라 둔 컴포넌트 전용 토큰 — 같은 날 플러그인으로 이름을 읽어 `brand.primaryContainerHover`·`brand.onPrimaryContainerHover`·`brand.primaryContainerPressed`·`text.onBrandFixed`·`surface.inverseHover`·`surface.inversePressed`로 바꾸고 `button` 그룹을 지웠다, 값 변화 없음 — design-system §1), 아이콘 11개 + 크기 20(53종 69개, `ticket` filled는 낱개 `183:1130`에서), 일러스트 6종 PNG → Figma SVG(아바타 제외 — #10 보류). 스토리(Button·Chip·Fab·Tabs·Icon·Illustrations) 갱신. 커밋 메시지 기준 격리 worktree에서 typecheck · test:stories · build · e2e 통과. 스토리 테스트에는 a11y 자동 검사가 없어 대비(primary 2 2.75:1, Tabs 미선택 2.01:1)는 사람 검토로만 본다(design-system 결정 요약·§5). **문서 반영**: design-system 결정 요약·§1·§3·§4·§4-1·§4-2·§5·§7.

## P10a-L — 공연준비 홈 · 호스트 만들기 (로직)

**상태**: done (2026-10-26, 커밋 전) — V 전부 남음
**변경**: `src/api/host/`(`schema.ts` + `MyHostSchema`(GH-1)·`CreateHostRequestSchema`·`CreateHostResponseSchema`(PH-2)·입력 규칙 상수 `HOST_NAME_MAX` 15·`HOST_INTRODUCE_MAX` 255·`HOST_CONTACTS_MIN/MAX` 1/10·`HOST_CONTACT_VALUE_MAX` 200·`HOST_PHONE_VALUE_MAX` 15, `queries.ts` `MY_HOSTS_KEY`·`myHostsQuery`, `mutations.ts` `createHostMutation`), `src/api/event/`(`MyEventSchema`(GE-1, 장소 평평한 세 필드)·`MY_EVENTS_KEY`·`myEventsQuery`). `features/hosting/home/model/`: `hosting-home`(`HOSTING_HOME_TABS`·`parseHostingHomeTab`·`hostingHomeSearch`·`HOSTING_HOME_HOSTS_HREF`·`clampHostingKeyword` 50자·`HOSTING_KEYWORD_DEBOUNCE_MS` 300·`emptyKindOf`·`HOSTS_EMPTY_TITLE`·`NEW_HOST_HREF`·`myHostHref`·`myEventHref`), `useHostingHome`. `features/hosting/host/model/`: `create-host-form`(`HOST_CONTACT_OPTIONS` 6종·`contactPlaceholder`·`initialCreateHostValues`·칸 오류 `nameError`·`introduceError`·`contactError`·`validateCreateHost`·`toCreateHostBody`·`CREATE_HOST_ERROR_MESSAGE`), `useCreateHost`. `features/hosting/access/`(새): `model/hosting-access`(`hostingAccessOfError`·`hostingAccessOfRole`·`HOSTING_ACCESS_BACK`), `HostingAccessRejected`·`HostingForbidden`(P2 `ForbiddenView`·`NotFoundView`). 화면 자리(로직 연결만): `HostingHomeView`·`CreateHostView`. 라우트 `hosting/page.tsx`·`hosting/new/hosts/page.tsx`. `next.config.ts` `redirects()`에 `/admin/*` 표(tech-decisions §22) 9줄. mock: `fixtures/hosting.ts`(멤버십 기본·mixed·many, `toMyHost`·`toMyEvent`), `hosting.handlers.ts`(GH-1·GE-1·PH-2 + 만든 호스트 저장소 `resetHostingStore`, `hostingSets`)

**훅이 돌려주는 것**
- `useHostingHome()` → `{tabs, tab, setTab, keywordInput, setKeywordInput, submitKeyword, keyword, hosts, events}`. `hosts`·`events`는 `{status: pending|error|empty|success, items(+ href), emptyKind: none|search|null, hasNextPage, isFetchingNextPage, nextPageError, loadMore, retry}`
- `useCreateHost()` → `{values, setName, setIntroduce, setContactType, setContactValue, addContact, removeContact, canAddContact, canRemoveContact, contactOptions, errors, attempted, contactsServerError, submitting, submit}`

**완료 기준 L ↔ 테스트**

| 기준 | 테스트 |
|---|---|
| MSW 시나리오 | `useHostingHome.test` 11건, `useCreateHost.test` 8건, `hosting-home.test`, `create-host-rules.test`, `hosting-access.test`, `HostingAccessRejected.test` 8건, `host/hosting-api.test` 15건, e2e `hosting.spec` 29건(×2 프로젝트) |
| 호스트 생성 → 목록 반영 | 훅 「호스트 생성 → 목록 반영: 만든 호스트가 다음 GH-1에 마스터로 나온다」, 「PH-2 {name, introduce, contacts}를 보내고(공백 정리·빈 소개 null), GH-1·GM-1을 다시 읽게 한 뒤 공연준비 홈 호스트 탭으로 replace」, api 「본문이 요청 스키마를 통과하고, 응답 {hostId}의 호스트가 다음 GH-1에 마스터로 나온다」, e2e 「만들면 PH-2를 보내고 공연준비 홈 호스트 탭으로 — 새 호스트가 목록에 나온다」 |
| 비멤버 403(더미 하위 라우트) | `HostingAccessRejected.test` 「공연: 멤버 전용 조회가 403(HOST_400_2)이면 공용 403 안내, 돌아갈 곳은 공연준비 홈」, 「공연: 없는·남의 공연(404)은 공용 404 안내」, 「공연: 5xx는 403·404가 아니라 다시 시도」, 「호스트: 비멤버의 멤버 목록(GH-6 403 HOST_400_2)은 공용 403 안내」, 「호스트: 공개 GH-3 viewer가 200 + myRole null이어도 403 안내」 + 멤버 통과 3건, `hosting-access.test` 표 15행 |
| 벨 | 해당 없음 — P9b-L이 먼저 만들고 검증했다 |
| 서버 조회 없음(셸만) | 빌드 결과 `/hosting`·`/hosting/new/hosts` 정적(○), e2e 「로그인하면 200, 공연 탭이 기본 — GE-1만 브라우저에서 읽고 서버는 /api를 부르지 않는다」 |
| 호스팅 쿼리 기본값 | 전역 기본값 그대로(아래 결정) — 훅 「다음 페이지가 실패하면 기존 행을 두고 nextPageError → retry로 그 페이지를 다시, 전역 토스트 없음」 |
| 연락처 6종·placeholder | `create-host-rules` 「서버 enum 6종(YOUTUBE 포함)을 모두, 서버 순서로」, it.each 6행, 훅 「연락처 유형 6종(YOUTUBE 포함)과 처음 값」, e2e(유튜브 placeholder "URL") |

그 밖: 탭 「기본은 공연 탭: GE-1만 쿠키와 함께 첫 페이지를 읽고, GH-1은 부르지 않는다」, 「호스트 탭으로 바꾸면 주소에 ?tab=hosts가 남고 GH-1을 읽는다 — 카드에 myRole·eventCount·호스트 홈 주소」, 「카드의 myRole은 호스트마다 다르다」, 검색 「입력 뒤 300ms에 지금 탭 목록을 keyword로 새로 읽고(첫 페이지부터), 탭을 바꿔도 검색어가 남는다」, 「검색칸은 50자에서 막고…」, 빈 상태 「소속 호스트가 없으면 호스트 탭은 "등록한 것 없음" 빈 상태(검색 결과 없음과 구분)」, 무한 스크롤 「호스트 24개: 10개씩 page=1·2로 이어 읽고 hasNext가 false면 끝난다」, 에러 「에러 분기 HOST_400_16(연락처 형식) → 연락처 영역 오류, 이동 없음, 토스트 없음 — 연락처를 고치면 지운다」, 「표에 없는 실패(BAD_REQUEST·5xx)는 전역 토스트로 간다」, 「만드는 중에 다시 눌러도 한 번만 보낸다」, 리다이렉트 e2e 19행 + 쿼리 전달 + `/admin/kakao/callback` 404.

**결정**
- 필드는 처음에 통합 기획서(2026-10-10) API 레퍼런스에서 옮겼고, 통합 때 백엔드 소스 `432cce4`(`V2MyHostResponse`·`V2MyEventResponse`·`V2CreateHostRequest`/`Response`·`V2HostContactRequest`)와 대조해 같음을 확인했다(B20 해결)
- 호스팅 센터 쿼리 기본값: 전역 기본값 그대로(`staleTime` 0 · 5xx·네트워크 1회 · 포커스 재조회), 브라우저에서만. 목록 접두 키 `['me','hosts']`·`['me','events']`(patterns §4-4)
- 공연준비 홈: 지금 탭의 목록만 부른다(`enabled`). 검색칸 하나가 지금 탭을 찾고, 탭을 바꿔도 검색어는 남는다(Figma `531:12572` — 검색 하나, 결과 공연·호스트 각각). 검색어는 주소에 남기지 않는다
- 호스트 만들기 성공: GH-1 접두 키 + GM-1(`['me']` exact — `hosts`·`hostCount`) 무효화 → `/hosting?tab=hosts`로 `replace`
- 403 판정은 `features/hosting/access`(새 폴더). 하위 화면은 `<AsyncBoundary rejected={HostingAccessRejected}>`, 공개 GH-3 viewer로 여는 호스트 화면은 `hostingAccessOfRole(myRole)`(`can(role,'viewManagement')`)
- `/admin/*` 리다이렉트는 tech-decisions §22 표의 경로만, 307. 표 밖 `/admin/*`·`/admin/kakao/callback`은 404

**문서와 다르게 한 것 / Claude 판단**(근거 문서 없음 — 되돌리는 법 같이)
1. 공연준비 홈 탭을 주소 `?tab=hosts`에 남긴다(tech-decisions §3 "주소에 남기는 것" 표에 없다) — 호스트를 만든 뒤 호스트 탭으로 돌아오게 하려고. 되돌리기: `useHostingHome`의 탭을 `useState`로, `HOSTING_HOME_HOSTS_HREF`를 `/hosting`으로
2. Q19 기본안 "호스트 설정이나 공연준비 홈" 중 공연준비 홈 호스트 탭을 골랐다(설정은 P10b라 아직 없다). 되돌리기: `useCreateHost`의 `router.replace` 주소 하나
3. 만든 뒤 GM-1 세션 키도 무효화(햄버거 호스트 줄이 GM-1 `hosts`를 쓴다). 되돌리기: `useCreateHost` `onSuccess`의 두 번째 `invalidateQueries` 삭제
4. 연락처 처음 값은 유형 미선택 한 줄, 1~10줄 추가·삭제를 L에 둔다(GUI 만들기는 한 줄 — design-requests Q51). 되돌리기: `initialCreateHostValues`의 `type`, `addContact`·`removeContact` 제거
5. 연락처 드롭다운 라벨은 GUI 문구(전화번호·오픈채팅방 …)를 쓰고, 유튜브를 기타 앞(서버 enum 순서)에 넣었다. 이메일 placeholder는 `null`(Q49)
6. 이름·소개·연락처 값의 앞뒤 공백을 지워 보내고 빈 소개는 `null`. 서버도 이름·연락처는 지우고 공백뿐인 소개는 `null`로 저장한다 — 소개의 앞뒤 공백까지 지우는 것만 프론트 판단. 되돌리기: `toCreateHostBody`
7. 칸 오류 문구("호스트 이름을 입력해 주세요" 등)·공연 탭 빈 상태·검색 결과 없음 문구는 잠정(Q50). `HOST_400_16`은 줄을 몰라 연락처 영역 전체 오류
8. 공연 카드 주소는 `/hosting/events/{id}`(redirects로 대시보드 — 호스트 홈 준비중 카드와 같은 주소), 호스트 카드는 호스트 홈 `/hosts/{id}`(storyboard F)
9. `/admin/*` 리다이렉트를 307(`permanent: false`)로, `/admin/new/events/:step*`는 단계 없이 `/hosting/new/events`로. 되돌리기: `next.config.ts` `adminRedirects`
10. mock GE-1 "최신 생성 순"은 생성일이 없어 id 큰 순으로 흉내 낸다. GH-1 정렬(호스트 id 큰 순)은 서버와 같다

**남음**: V 전부(카드·`myRole` 배지·FAB·sentinel·연락처 드롭다운·403 화면 모양). 준비중 카드 ⋮ 삭제는 P11
**검사**: typecheck · lint · prettier · test(1496) · test:stories(193) · build · e2e(232 — 새 58) 통과. 로컬에 `.env.local`이 없어 `NEXT_PUBLIC_KAKAO_JS_KEY=e2e-placeholder`로 돌렸다
**문서 반영**: plan P10a 완료 기준 L, patterns §4-4·§24(P10a 행), design-requests Q19·Q49~Q51, backend-questions B20, directory-structure(api·features·라우트·mock), README(질문 수)

## P10b-L — 호스트 설정 · 멤버 (로직)

**상태**: done (2026-10-26, 커밋 전) — V 전부 남음
**변경**: `src/api/host/`(`schema.ts` + `UpdateHostRequestSchema`(PH-4, 키 없음 = 변경 안 함, `.strict()`)·`UpdateHostResponseSchema`(= `HostViewerSchema`)·`HOST_IMAGE_KEY_MAX`·`HOST_MEMBERS_INVITE_MAX` 20·`AssignableHostRoleSchema`(MANAGER·GUEST)·`AddHostMembersRequestSchema`·`UpdateHostMemberRoleRequestSchema`·`TransferMasterRequestSchema`, `mutations.ts` `updateHostMutation`·`addHostMembersMutation`·`updateHostMemberRoleMutation`·`removeHostMemberMutation`·`transferMasterMutation`), `src/api/event/queries.ts` `isEventManageQueryKey`(GE-3 키 모양). `features/shared/permission/model/can`: `manageManagers`(MASTER) 추가, `downloadExcel`을 계약대로 MANAGER로. `features/hosting/host/model/`: `host-fields`(P10a `create-host-form`에서 이름·소개·연락처 칸 규칙을 옮긴 공용 모듈 — `contactInputsOf`·줄 바꾸기 함수 추가), `host-settings-form`(`hostSettingsValuesOf`·`changedHostFields`·`isHostSettingsDirty`·`validateHostSettings`(바뀐 칸만)·`toUpdateHostBody`(바뀐 필드만)·에러 문구), `useHostSettings`, `member-rules`(`HOST_ROLE_LABEL`·`memberActionsOf`·`inviteRoleOptions`·`inviteRowErrors`·`toAddMembersBody`·`inviteFailureEmails`·`inviteServerErrors`·`INVITE_ERROR_MESSAGE`·`MEMBER_ACTION_ERROR_MESSAGE`·`PERMISSION_GUIDE`), `useHostMembers`, `useInviteMembers`, `host-cache`(`applyMembers`·`invalidateHostSummary`·`applyUpdatedHost`·`invalidateMyRoleQueries`). `features/hosting/access`: `HostingNotFound` 추가. 화면 자리(로직 연결만): `HostSettingsView`·`HostMembersView`. 라우트 `hosting/hosts/[hostId]/settings`·`/members`. mock: `host-store.ts`(새 — 멤버·프로필 저장소, `actAsRole`), `host.handlers.ts`(PH-4·PH-7·PH-10·DH-11·PH-12, GH-3·GH-6이 저장소를 읽는다), `hosting.handlers.ts`(GH-1·GE-1 `myRole`·이름·이미지가 저장소를 따른다, `resetHostingStore`가 저장소도 되돌린다), `fixtures/host.ts` `mockUsers`

**훅이 돌려주는 것**
- `useHostSettings(hostId)` → `{host, access: ok|forbidden, canEdit, values, setName, setIntroduce, setContactType, setContactValue, addContact, removeContact, canAddContact, canRemoveContact, contactOptions, images: {PROFILE, COVER}: {url, changed, uploading, error, change(file), reset(), retry()}, errors, attempted, dirty, contactsServerError, saving, canSave, save(): Promise<boolean>}`
- `useHostMembers(hostId)` → `{access, myRole, hostName, members: [{userId, name, profileImageUrl, role, roleLabel, isMe, actions: {changeRoleTo, remove, transfer}}], canInvite, changeRole(userId, role), remove(userId), transferMaster(userId), pendingUserId, actionError, permissionGuide}`
- `useInviteMembers(hostId, myRole)` → `{rows, setEmail, setRole, addRow, removeRow, canAddRow, canRemoveRow, roleOptions, errors, serverErrors, formError, attempted, submitting, submit(): Promise<boolean>}`

**완료 기준 L ↔ 테스트**

| 기준 | 테스트 |
|---|---|
| MSW 시나리오 | `useHostSettings.test` 16건, `useHostMembers.test` 17건(초대 포함), `member-rules.test` 38건, `host-settings-rules.test` 14건, `host-manage-api.test` 15건, `HostManageViews.test` 8건, `can.test` +1행, e2e `hosting-host.spec` 16건(×2 프로젝트) |
| 3시점 버튼 = 권한표 | `member-rules` 「행 메뉴 — 마스터·매니저·일반 3시점」 표 12행, 「권한 가이드 표 — 행과 칸이 계약 표와 같다」, 훅 「마스터 시점…」「매니저 시점…」「일반 시점…」, e2e 「마스터: …권한 가이드에 "호스트 삭제"가 없다」「매니저: 일반 멤버 삭제만…」「일반: 목록만」 |
| 매니저 초대 역할 "일반" 고정 | `member-rules` 「초대 역할 — 매니저는 "일반" 고정」, 훅 「마스터는 매니저·일반, 매니저는 "일반" 고정 — 다른 역할로 바꾸지 못한다」, e2e(매니저 시점 역할 옵션 `['일반']`) |
| 초대 실패 줄 매핑(13·14·15) | `member-rules` 「초대 실패 → 줄 매핑」 4행 + 폼 오류 폴백, 훅 it.each 3행(13·15·18 — 둘째 줄에만 사유, 토스트 없음, 고치면 지움), api 「PH-7 실패 …, 아무도 추가되지 않는다」 4행(검사 순서), e2e 「초대: 한 줄이 실패하면 그 줄에 사유…」 |
| 변경 응답으로 캐시 갱신 | 훅 「역할 변경(PH-10): 응답을 GH-6 키에 넣고, 내 myRole 쿼리는 무효화하지 않는다」, 「삭제(DH-11): …GH-3 두 키를 무효화」, 「한 명 초대: …응답 목록을 GH-6 키에」, e2e 「역할 변경: …GH-6을 다시 읽지 않는다」 |
| 양도 → myRole 무효화 → 매니저 버튼 | 훅 「마스터 양도(PH-12): myRole 쿼리(GH-1·GH-3 viewer·GE-1·GE-3·GM-1)를 무효화 → 버튼이 매니저 기준으로 바뀐다」, api 「PH-12 양도: …다음 GH-1·GE-1·GH-3의 myRole이 MANAGER」, e2e 「마스터 양도: …myRole 쿼리를 다시 읽는다」(공연준비 홈 카드도 MANAGER) |
| 이미지 발급 → S3 → PH-4 | 훅 「프로필 이미지를 올리면 폼에 key, 저장하면 profileImageKey로 PH-4…」, 「기본 이미지로 되돌리면 coverImageKey ""」, 「S3 PUT 실패 → …retry()는 같은 파일로 발급부터 다시」, 「JPG·PNG가 아니면 요청 없이…」, e2e 「이미지: 발급(PH-15) → S3 PUT → 저장(PH-4 profileImageKey) → 새 이미지 주소」(가짜 S3는 `page.route`) |
| 에러 분기 P10b | 훅 「HOST_400_16 → 연락처 영역 오류…」, 「HOST_400_17 → 올린 이미지를 버리고…」, 「HOST_404_2 → GH-6을 다시 읽고 actionError」, 「표에 없는 실패(5xx)는 전역 토스트」, api(400_5·400_10 경로·400_12·403 400_11·404_2·403 400_1·400_2·400_4) |
| 실제 하위 라우트 403·404 | `HostManageViews.test` describe.each 2화면 × 4건(비멤버 403·없는 호스트 404·숫자 아닌 id 요청 없이 404·멤버 통과), e2e 2화면 × 3건(비로그인 → 로그인, 비멤버 403 + 서버 /api 0건, 없는 호스트 404) |

그 밖: 설정 「바뀐 것이 없으면 요청하지 않는다」, 「이름·연락처를 바꾸면 그 두 필드만 PATCH — 응답을 viewer 키에…」, 「소개를 비우면 introduce ""」, 「일반 멤버: 읽기 전용 — 저장하지 않는다」, e2e 「이름을 바꿔 저장하면 바뀐 필드만 PH-4 — 공연준비 홈 호스트 카드에도 반영」.

**결정**
- 필드·규칙은 백엔드 소스 `432cce4`(`V2HostController`, `V2UpdateHostRequest`, `V2AddHostMembersRequest`, `V2HostMemberRole`, `V2TransferMasterRequest`, `V2HostImageUploadRequest/Response`, `V2HostMemberResponse`, 유스케이스 6개, `Host`, `V2HostDomainService`, `HostErrorCode`, `V2ErrorPolicy`, `S3UploadPresignedUrlService.isHostImageKey`)에서 옮겼다 — api-contract §6 운영에 정리
- 접근: 설정은 GH-3 viewer `myRole`(비멤버 200 + null → `hostingAccessOfRole` 403), 멤버는 GH-6 403을 경계가 받는다(`HostingAccessRejected`). 주소의 id는 P5c `parseHostIdParam`으로 거르고 숫자가 아니면 요청 없이 공용 404. 호스팅 센터는 서버 조회가 없어 403·404 모두 상태 코드 200
- 설정 폼은 `useState` + 처음 값 비교로 바뀐 필드를 만든다(P10a 만들기와 같은 방식 — patterns §23의 RHF `dirtyFields`와 결과는 같다). 이미지 key는 폼 값에 두고 [저장] 때 PH-4(patterns §23)
- 멤버 화면의 `myRole`은 GH-3 viewer에서 읽는다(patterns §22 — myRole을 주는 쿼리). GH-6 응답의 내 행으로 알 수도 있지만 문서 기준을 따랐다
- mock: 설정·멤버 변경이 다음 조회에 반영되도록 저장소를 두었다. 검증 실패는 백엔드처럼 400 `BAD_REQUEST`(P10b 핸들러만 — 기존 `GLOBAL_400_1` 정리는 아래 "백엔드 질문 소스 대조" 절)

**문서와 다르게 한 것 / Claude 판단**(근거 문서 없음 — 되돌리는 법 같이)
1. 일반 멤버가 설정 주소로 들어오면 403이 아니라 읽기 전용(design-requests Q53). 되돌리기: `HostSettingsView`에서 `!f.canEdit`이면 `HostingForbidden`
2. 호스트 이미지는 프로필·커버 두 자리를 모두 L에 둔다(PH-15 `purpose` 둘 다, 호스트 홈 GUI에 배너·로고가 있다 — 설정 GUI에는 칸이 없다). 되돌리기: `HOST_IMAGE_SLOTS`에서 하나를 뺀다
3. `HOST_400_17`은 어느 자리 key인지 서버가 말하지 않아 이번에 새로 올려 보낸 자리를 모두 버린다(지운 자리 `""`는 남김). 되돌리기: `useHostSettings` `save`의 catch
4. 설정 저장 뒤 GH-1·GE-1·GM-1·공개 GH-3도 무효화(이름·이미지가 카드·햄버거에 나온다). 되돌리기: `host-cache.ts` `applyUpdatedHost`
5. 양도 뒤 GM-1도 무효화(`hosts[].myRole`), GE-3은 P11 전이라 키 모양 술어로. 되돌리기: `invalidateMyRoleQueries`의 마지막 줄 / P11에서 `eventManageQuery`가 다른 키를 쓰면 `isEventManageQueryKey`를 고친다
6. `HOST_400_18`도 사유 이메일을 그 줄에 단다(patterns는 문구만 적었다 — 서버가 이메일을 붙여 준다). 줄에 맞지 않으면 폼 오류로(소리 없이 묻히지 않게)
7. 초대 칸 검사: 빈칸·`@` 모양·같은 이메일(대소문자 무시)만 프론트가 막는다. 줄을 더하거나 빼면 지난 서버 사유를 모두 지운다
8. 멤버 변경은 한 번에 하나만(`pendingUserId`). `HOST_404_2`는 GH-6을 다시 읽고 안내 문구. 문구 전부 잠정(Q52)
9. 역할 이름 "마스터 / 매니저 / 일반"(plan의 "일반" — 서버 표시 이름 "게스트"는 쓰지 않는다), 모르는 역할 "알 수 없음"
10. `can()`: `downloadExcel`을 GUEST → MANAGER로 고쳤다(api-contract §2·patterns §22와 어긋나 있었다 — 쓰는 곳은 아직 없음). `manageManagers` 추가
11. `isMe`(GM-1 `userId`)를 행에 붙였다 — "나" 표시용

**남음**: V 전부(초대 모달·역할 메뉴·양도/삭제 확인·권한 가이드 표·이미지 칸 위치·이탈 확인 — `dirty`는 L에 있다). QA 시나리오 캡처(V). mock GM-1(`me.handlers`)은 양도 뒤에도 `hosts[].myRole`이 그대로다(저장소를 읽지 않는다)
**검사**: typecheck · lint · prettier · test(1605) · test:stories(193) · build · e2e(264 — 새 32) 통과. `useMyPage.test` 「기본 이미지로…」는 커밋 HEAD에서도 가끔 실패하는 기존 불안정 테스트다(이번 변경과 무관, 고치지 않았다). 로컬에 `.env.local`이 없어 `NEXT_PUBLIC_KAKAO_JS_KEY=e2e-placeholder`로 돌렸다
**문서 반영**: plan P10b 완료 기준 L, patterns §22·§24(P10b 행), api-contract §6 운영(PH-4·멤버 변경 소스 확인), design-requests Q52·Q53, directory-structure(api·features·라우트·mock), README(질문 수)

## 2026-10-26 백엔드 질문 소스 대조로 생긴 코드 수정 거리

백엔드 질문(backend-questions)을 소스(@432cce4, 새 커밋은 dev `cb8d24e`)로 대조하다 나온 것. 1~4는 고쳤다(2026-10-26, 아래 "검증 실패 코드 정리"). 5는 P12-L.

| # | 위치 | 지금 | 사실 | 할 일 |
|---|---|---|---|---|
| 1 | `src/features/shared/auth/model/useRegisterForm.ts`(`VALIDATION_FAILED = 'GLOBAL_400_1'`)·`register-form.ts` 주석 | 가입 검증 실패를 `GLOBAL_400_1`로 받아 폼 `invalid`로 보낸다 | 서버는 400 `BAD_REQUEST`를 준다 → 운영에서 `invalid` 분기가 안 타고 일반 실패가 된다 | **완료(2026-10-26)** 검증 실패 코드를 `BAD_REQUEST`로(또는 둘 다) 받는다 |
| 2 | 전역 에러 토스트(`src/api/query-client.ts` `messageOf`) | 표에 없는 실패는 `reason`을 그대로 토스트 | `BAD_REQUEST`의 `reason`은 `{"email":"…"}` JSON이나 "Bad Request"라 화면에 그대로 나가면 안 된다 | **완료(2026-10-26)** `BAD_REQUEST`면 고정 문구("입력값을 확인해 주세요" 등)로 바꾼다 — 한 곳(`src/api/errors.ts` 또는 `messageOf`) |
| 3 | mock(`respond.ts` `badRequest`, `host.handlers.ts`, `hosting.handlers.ts`, `order.handlers.ts`, `me.handlers.ts`)·주석(`host/mutations.ts`, `auth/schema.ts`, `profile.ts`, `member-rules.ts`, `create-host-form.ts`, `host-settings-form.ts`, `useInviteMembers.ts`)·테스트 | 검증 실패를 `GLOBAL_400_1`로 흉내 낸다 | 위와 같다 | **완료(2026-10-26)** mock 응답을 `code: 'BAD_REQUEST'`, `reason`을 필드 JSON으로 맞추고 주석·테스트를 고친다 |
| 4 | 경로 id 타입 오류 mock | 400 `GLOBAL_400_1` 가정(B7) | 로그인 400 `BAD_REQUEST`, 비로그인 공개 GET은 401 `AUTH_401_2`(숫자 id만 공개 경로 패턴에 걸린다) | **완료(2026-10-26)** mock·테스트를 맞춘다 |
| 5 | P10/T-3 티켓 수정 본문 | 동의 필드 없음 | dev `cb8d24e`(#873)에 `refundObligationAgreed`·`agreementVersion`(무료 → 두둥 전환 때만) | **완료(2026-10-30 P12-L)** `toUpdateTicketBody`가 무료 → 두둥일 때만 사용자가 체크한 값을 싣는다 |


## 2026-10-26 검증 실패 코드 정리 · `useMyPage` 불안정 테스트

위 표 1~4를 고쳤다.

**변경**: `src/api/errors.ts` `VALIDATION_ERROR_CODES`(`BAD_REQUEST`·`GLOBAL_400_1`)·`isValidationError`. `src/api/query-client.ts` `VALIDATION_ERROR_MESSAGE`("입력한 내용을 다시 확인해 주세요.") — `messageOf` 한 곳에서 검증 실패면 `reason` 대신 이 문구. `useRegisterForm`의 `invalid`가 `isValidationError`로 분기. mock `respond.ts`: `errors.badRequest(request, fields?)`는 400 `BAD_REQUEST` + 필드→메시지 JSON `reason`, `errors.typeMismatch`는 400 `BAD_REQUEST` "Bad Request", `publicIdMismatch`(공개 GET의 숫자가 아닌 id — 비로그인 401 `AUTH_401_2`, 로그인 400). 경로 id 타입 오류는 event·host·gift·order 핸들러가 `typeMismatch`/`publicIdMismatch`로, P10b 전용 `validationFailed`는 없앴다. 주석(`auth/schema`·`register-form`·`host/mutations`·`create-host-form`·`profile`·`event-id`·`host-home-rules`)·테스트(`useCreateHost`·`useEventList`·`checkout/rules`·`hosting-api`)를 맞추고, 테스트를 더했다(가입 400 `BAD_REQUEST`/`GLOBAL_400_1` → `invalid`, 검증 실패 토스트 고정 문구, `isValidationError`, mock 경로 id 타입 오류·본문 검증 `reason` JSON)
**결정**:
1. `GLOBAL_400_1`도 함께 받는다 — 지금은 나지 않지만 백엔드 README가 이 코드라고 적고 있어(B 질문 중) 어느 쪽으로 정리돼도 같은 분기를 탄다. 받는 코드 목록은 `VALIDATION_ERROR_CODES` 하나
2. 쿼리 파라미터 제약 실패(page·size·keyword 등)의 mock `reason`도 필드 JSON으로 둔다(백엔드 문장 모양은 확인하지 않았다 — 화면은 `reason`을 보이지 않으니 영향 없음)
3. `useMyPage.test` 「기본 이미지로…」 불안정: 훅 결과(`result.current`)가 `act` 직후 낡아 있었다. TanStack `notifyManager`는 캐시 변경을 `setTimeout(0)`으로 묶어 알리는데 `act`는 그 매크로태스크를 기다리지 않는다 — 그래서 ① `change()` 뒤 렌더가 아직 `pending`이면 `reset()`이 아무것도 보내지 않고 ② `reset()` 뒤 `profile`이 옛 URL로 남았다. `change()` 뒤 `pending=false`를, 끝에 `profile`을 `waitFor`로 기다리고 캐시 값은 바로 확인한다(닉네임 저장 테스트도 같은 모양이라 함께). 15회 연속 통과
**검사**: typecheck · lint · prettier · test(1618) · test:stories(193) · build · e2e(264) 통과(`NEXT_PUBLIC_KAKAO_JS_KEY=e2e-placeholder`)

## P11-L — 공연 생성 · 체크리스트 · 기본 정보 · 섹션 편집 · 등록 (로직)

**상태**: done (2026-10-26, 커밋 전) — V 전부 남음
**변경**: `src/api/event/`(`schema.ts` + 입력 규칙 상수 `EVENT_NAME_MAX` 25·`EVENT_PLACE_TEXT_MAX` 255·`EVENT_CONTACTS_MAX` 10·`EVENT_CONTACT_VALUE_MAX` 200·`EVENT_TAGS_MAX` 10·`EVENT_SECTIONS_MIN/MAX` 1/10·`EVENT_SECTION_TITLE_MAX` 20·`EVENT_SECTION_CONTENT_MAX` 20,000, `EventChecklistSchema`(GE-7)·`EventManageSchema`(GE-3·PE-4 응답, `posterImageKey`·`checklist` 포함)·`CreateEventRequestSchema`/`ResponseSchema`(PE-2)·`EventPlaceRequestSchema`·`UpdateEventBasicRequestSchema`(PE-4, 키 없음 = 변경 안 함, `.strict()`)·`UpdateEventSectionsRequestSchema`(PE-6)·`EventStatusResultSchema`(PE-8·DE-9), `queries.ts` `eventManageQuery`(GE-3 `['events', id, 'manage']` — P10b 술어 그대로)·`eventChecklistQuery`(`…, 'manage', 'checklist']`)·`eventSectionsManageQuery`(쿠키 GE-5 `…, 'manage', 'sections']`)·`eventPublicKeys`, 새 `mutations.ts` 5종). `features/hosting/event/`(새): `model/` event-scope·schedule·place·kakao-geocoder·basic-info-form·sections-form·checklist·create-event-form·event-cache + 훅 6개, 화면 자리(로직 연결만) `NewEventView`·`EventScopeView`·`EventDashboardView`·`EventInfoView`·`EventDetailView`. `features/hosting/host/model/useCreateHost`: `{onCreated}` 옵션(주면 이동하지 않고 id를 넘기고 폼을 비운다). `features/hosting/home`: 공연 카드 `canDelete` + 최소 마크업 [삭제]·[새 공연 만들기]. 라우트 `hosting/new/events/page.tsx`, `hosting/events/[eventId]/layout.tsx`·`dashboard`·`info`·`detail/page.tsx`. mock: `event-store.ts`(새 — 공연 fixture 복사본, PE-2·4·6·8·DE-9가 바꾸고 GE-3·GE-7·GE-5·GP-3·GP-5·GE-1이 읽는다), `hosting-event.handlers.ts`(새 — PE-2·GE-3·PE-4·PE-6·GE-7·PE-8·DE-9, `hostingEventSets`, `mockRoleIn`), `event.handlers.ts`(GP-3·GP-5·GE-5가 저장소를 읽고, GE-5는 멤버(쿠키)에게 준비중 섹션), `hosting.handlers.ts`(`createdHostOf`, `resetHostingStore`가 공연 저장소도 되돌린다), `fixtures/hosting.ts` `hostEventsOf`가 저장소를 읽는다

**백엔드 소스**: `432cce4`(로컬 클론) → dev `cb8d24e` `git diff`에서 공연 API 변경 없음(`Event.kt`의 `@Where` → `@SQLRestriction`만, Spring Boot 3.5 업그레이드). 근거 파일: `V2EventController`, `V2CreateEventRequest`·`V2UpdateEventBasicRequest`(`V2EventPlaceRequest`·`V2EventContactRequest`)·`V2EventSectionRequest`·`V2EventImageUploadRequest`, `V2EventManageResponse`·`V2EventChecklistResponse`·`V2EventStatusResponse`·`V2EventImageUploadResponse`, 유스케이스 9개, `V2EventDomainService`·`EventChecklist`·`EventSection`·`EventContact`·`EventPlace`·`Event.open`·`EventService.deleteEventSoft`·`EventErrorCode`·`HostRoleAop`

**훅이 돌려주는 것**
- `useNewEventWizard({now?})` → `{step, hosts: {status, items(+ selectable), hasNextPage, loadMore, retry}, selectedHost, selectHost, canGoToStep2, goToStep2, creatingHost, startCreateHost, cancelCreateHost, createHost(= useCreateHost 반환값), values, setName, setSchedule, setHasTicket, scheduleRange, errors, scheduleServerError, attempted, submitting, submit}`
- `useEventScope(eventId)` → `{event(GE-3), registered, menu[{key,label,href}], publicHref, canEdit, readOnlyReason: role|ended|null, readOnlyMessage, hasTicketLocked, isManager}`
- `useEventDashboard(eventId)` → `{event, mode: checklist|registered, checklistStatus, retryChecklist, checklistItems[{key,label,done,exempt,href}], progress, canOpen, justCompleted, acknowledgeCompleted, showRegister, canRegister, registering, register(): Promise<boolean>, registerError, justRegistered, acknowledgeRegistered, createdNotice, dismissCreatedNotice}`
- `useEventBasicInfo(eventId, {geocode?, now?})` → `{event, canEdit, readOnlyReason, readOnlyMessage, registered, values, poster: {url, changed, uploading, error, change, remove, retry}, setName, setSchedule, scheduleRange, selectAddress(주소), setPlaceName, setDetailAddress, geocoding, placeLookupError, setContactType, setContactValue, addContact, removeContact, canAddContact, contactOptions, tagGroups, toggleTag, setHasTicket, hasTicketLocked, errors, serverErrors{schedule,contacts,tags,poster,hasTicket}, formError, attempted, dirty, saving, canSave, canPreview, save(), savedNotice: saved|registeredChanged|null, dismissSavedNotice}`
- `useEventSections(eventId)` → `{event, canEdit, readOnlyReason, readOnlyMessage, sections[{key,title,content}], setTitle, setContent, addSection, removeSection, moveSection, canAddSection, canRemoveSection, uploadSectionImage(file): Promise<url|null>, imageUploading, imageError, errors, attempted, formError, dirty, saving, canSave, canPreview, save(), savedNotice, dismissSavedNotice}`
- `useDeleteEvent()` → `{deleteEvent({eventId, status, myRole}): Promise<boolean>, deletingId, error}`

**완료 기준 L ↔ 테스트**

| 기준 | 테스트 |
|---|---|
| MSW 시나리오 | `event-manage-api.test` 28건, `event-rules.test` 75건, `kakao-geocoder.test` 3건, `useNewEventWizard.test` 9건, `useEventDashboard.test` 10건, `useEventBasicInfo.test` 19건, `useEventSections.test` 7건, `useDeleteEvent.test` 4건, `EventScopeView.test` 6건, `useHostingHome.test` +1, e2e `hosting-event.spec` 12건(×2 프로젝트) |
| 만들기 → 기본 정보 → 섹션 → 등록 완주(티켓 없음) | e2e 「체크리스트를 채우면 등록 준비 완료, 등록하면 메뉴가 6개로 바뀌고 공연 상세가 열린다」, api 「티켓 없음 공연: ① 기본 정보 + ② 섹션을 채우면 canOpen → 등록하면 OPEN, 공개 상세가 열린다」 |
| 일반 멤버인 호스트는 선택 불가 | 훅 「일반 멤버인 호스트는 고를 수 없다 — 골라도 선택되지 않고 [다음]이 막힌다」, 규칙 「일반 멤버인 호스트는 고를 수 없다」, e2e 「일반 멤버인 호스트는 고를 수 없다 — …」, api it.each 「일반 멤버인 호스트·비멤버 호스트에는 만들 수 없다」 |
| 포스터 발급 → S3 → key | 훅 「포스터: PE-10(POSTER) 발급 → S3 PUT → 저장하면 posterImageKey로 PE-4」, 「S3 PUT 실패 → …retry()는 같은 파일로 발급부터 다시」, e2e 완주(포스터 img + PATCH 본문 `posterImageKey`) |
| 다 채운 순간 | 훅 「다 채운 순간: 이 화면이 본 canOpen이 false → true로 바뀐 직후 justCompleted(한 번) — 확인하면 꺼진다」, 「처음부터 다 찬 채로 들어오면(새로고침) 알리지 않는다」, e2e `ready-notice` |
| 등록 → 메뉴 바뀜 · 체크리스트 모드 벗어남 | 훅 「등록(PE-8): GE-3·GE-1만 무효화(GE-7은 아님) → GE-3이 다시 오면 등록 후 모드 + justRegistered」, `EventScopeView.test` 메뉴 4/6, 규칙 「등록 전 4개…, 등록 후 6개…」, e2e 완주(메뉴 6개) |
| 비멤버 403(`/hosting/events/[id]/…`) | `EventScopeView.test` 「비멤버(…102 — GE-3 403 HOST_400_2)는 공용 403 안내…」·404·숫자 아닌 id, e2e 「비멤버는 공용 403 안내 — 서버는 /api를 부르지 않는다」·「없는 공연·숫자가 아닌 id는 공용 404…」 |
| 장소 4필드 · 체크리스트 ① | 훅 「주소를 고르면 좌표를 얻고, 저장 본문에 장소 4필드 + 상세주소를 모두 채운다 → 체크리스트 ①에 반영」, 「좌표를 못 얻으면 다른 주소를 고르게 하고 저장하지 않는다」, api 「포스터 key·장소 4필드 + 상세주소·문의처를 저장하면 체크리스트 ①이 찬다」, e2e 완주(PATCH 본문 + `checklist-basic` done) |
| 등록된 공연 저장 → 안내 상태 | 훅 「등록된 공연을 저장하면 안내가 필요하다는 상태(registeredChanged)…」, 섹션 훅 「뺀 섹션은 본문에 없다 — 등록된 공연이면 registeredChanged…」, e2e 「기본 정보: 등록된 공연을 저장하면 안내가 필요하다는 상태…」 |
| 카드 ⋮ 삭제 — 일반 멤버 불허 | 규칙 it.each 「삭제(카드 ⋮)」 6행, `useHostingHome.test` 「공연 카드 ⋮ 삭제(P11)…」, `useDeleteEvent.test` 「일반 멤버·등록된 공연은 요청하지 않는다」, api 「삭제: 준비중 + 매니저 이상만…」, e2e 「준비중 공연만 [삭제]…」·「일반 멤버에게는 [삭제]가 없다」 |
| `hasTicket` 잠금 · 정산중·지난 공연 읽기 전용 | 규칙 「티켓 여부 잠금」 4행·「읽기 전용」 9행, 훅 「등록된 공연을 저장하면 … 티켓 여부는 잠겨 있다」·「지난 공연: 읽기 전용(ended)」, api 「티켓 여부: 등록 후 바꾸면 Event_400_18…」·「…정산중·지난 공연은 Event_400_17」, e2e `has-ticket-locked` |
| 장소 수정 시 `detailAddress` 함께 | 훅 「장소 수정 시 상세주소만 바꿔도 detailAddress를 포함한 장소 전체를 보낸다」, 규칙 「상세주소만 고쳐도 장소 전체(4필드 + 상세주소)를 보낸다」, api 「장소는 통째로 교체 — detailAddress를 빼면 지워진다」 |
| 섹션 전체 교체 | 훅 「탭 하나만 고쳐도 모든 섹션을 보낸다…」·「뺀 섹션은 본문에 없다…」, 규칙 「보내는 본문은 지금 목록 전부…」, api 「전체 교체: 빠진 섹션은 지워지고 sortOrder 순으로 0부터…」, e2e 「상세 정보: 섹션 저장은 전체 교체 — 뺀 탭은 공연 상세에서도 사라진다」 |
| 일반 멤버 읽기 전용 | 훅 「일반 멤버: 읽기 전용(role)…」(기본 정보·섹션), 대시보드 「일반 멤버: …[등록하기]가 없고…」, `EventScopeView.test` 「일반 멤버는 읽기 전용 안내」, e2e 「일반 멤버는 읽기 전용 — …」 |
| 저장·등록 뒤 공연 상세에 바로 반영 | 훅 「저장 뒤 GE-7·GE-1·관객 공연 상세 공개 키를 무효화한다 — 공연 상세를 열면 바로 반영」, api 「저장한 이름·장소가 관객 공연 상세(GP-3)에 바로 나온다」·섹션 「관객 공연 상세에도 바로」, e2e 완주(`/events/7001`)·등록된 공연 수정 2건 |
| 에러 분기 P11 | 훅 it.each `Event_400_2`·`24`·`20`·`23` 칸 오류, `25` 티켓 여부, `22` 포스터 버림, `17` GE-3 다시 읽기, 대시보드 it.each `7`·`8`·`15`, 섹션 `21`, 삭제 `19`, 만들기 `Event_400_2` + `BAD_REQUEST` 전역 토스트, api(코드·검사 순서) |
| Step1 안 호스트 만들기 → `?step=2` | 훅 「Step1 안에서 호스트를 만들면(PH-2) 그 호스트가 골라진 채 ?step=2로 — 공연준비 홈으로 가지 않는다」, e2e 「Step1 안에서 호스트를 만들면 그 호스트가 골라진 채 ?step=2로 간다」(뒤로가기 = Step1, 골라진 채) |

그 밖: 만들기 「PE-2 {hostId, name, startAt, endAt(종료 ≤ 시작이면 다음 날), hasTicket} → GE-1 무효화 → 대시보드(?created=1)로 replace」, 「고른 호스트가 없는 ?step=2(새로고침 등)는 Step1로 replace」, 「호스트 홈의 ?hostId=는 고를 수 있는 호스트일 때만 미리 고른다」, 대시보드 「등록된 공연은 등록 후 모드 — GE-7을 부르지 않는다」, 「?created=1이면 createdNotice — 닫으면 주소에서 지운다」, 일정 it.each(자정·달·해·윤년 넘김), 섹션 「v1 MARKDOWN 섹션은 HTML로 바꿔 에디터에 넣는다」, 본문 이미지 「PE-10(SECTION) → S3 → url」, GE-3 키 「isEventManageQueryKey에 맞는다」.

**결정**
- GE-3 키는 P10b가 무효화하던 모양 그대로 `['events', id, 'manage']`. GE-7·편집용 GE-5도 그 아래(`'checklist'`·`'sections'`)라 마스터 양도 뒤 함께 다시 읽힌다. PE-8 뒤에는 GE-3을 `exact`로만 무효화한다(GE-7은 무효화하지 않는다 — plan)
- 대시보드 체크리스트는 plan대로 GE-7을 따로 읽는다(GE-3에도 같은 `checklist`가 있지만 `Event_400_7` 뒤 "GE-7 다시 읽기"가 문서 규칙이다)
- 편집용 섹션은 쿠키를 싣는 GE-5(`eventSectionsManageQuery`) — 공개 키는 서버 프리페치(쿠키 없음)라 준비중 공연에서 404다
- 호스팅 센터는 서버 조회 없음: 레이아웃·페이지 모두 클라이언트 판정(403·404도 상태 코드 200). 공연 스코프 경계는 레이아웃 하나 + 상세 정보 화면 안 하나(섹션 Suspense가 메뉴를 가리지 않게)
- Step1 안 호스트 만들기는 P10a `useCreateHost`에 `onCreated`를 더해 재사용(칸 규칙·`HOST_400_16`·GH-1·GM-1 무효화 그대로)
- PE-4·PE-6 저장 뒤 관객 공연 상세의 공개 키(GP-3 공개·viewer, GE-5)를 `exact`로 무효화. 공연 상세는 서버 조회라 새로 열면 늘 새 값이다 — 남은 브라우저 캐시만 지운다
- mock: 공연 저장소를 두어 PE-* 변경이 GE-3·GP-3·GE-5·GE-1에 이어진다. "지금"은 실제 시각(`mockNow`) — 테스트의 새 공연은 2030년으로 만든다

**문서와 다르게 한 것 / Claude 판단**(근거 문서 없음 — 되돌리는 법 같이)
1. "다 채운 순간" = 이 화면이 본 `canOpen`이 false → true로 바뀐 직후(처음부터 true면 알리지 않는다, 확인하면 꺼진다). 되돌리기: `useEventDashboard`의 `seenCanOpen` 비교
2. 간편 만들기 직후 토스트 상태를 주소 `?created=1`로 넘긴다(tech-decisions §3 "주소에 남기는 것" 표에 없다 — 주문 완료 `?created=1`과 같은 모양). 닫으면 `replace`로 지운다. 되돌리기: `createdEventHref`와 `useEventDashboard`의 `createdNotice`
3. Step1은 `?step=1`로 쓰고, `?step=2`인데 고른 호스트가 없으면(새로고침) Step1로 `replace`. 호스트 홈의 `?hostId=`(P5c 링크)는 고를 수 있는 호스트일 때만 미리 고르고 Step1에 머문다. 되돌리기: `create-event-form.ts`·`useNewEventWizard`의 effect
4. Step2 티켓 여부는 기본값 없음(`null` — 고르게 한다). 되돌리기: `initialCreateEventValues`
5. 일정 칸 값 모양은 브라우저 기본 입력(`YYYY-MM-DD`·`HH:mm`). 종료 = 시작도 다음 날(24시간). 바꾸지 않은 일정은 보내지 않는다 — 하루를 넘는 v1 공연이 단일 날짜 모델로 바뀌지 않게. 되돌리기: `schedule.ts`
6. 칸 검사는 바뀐 칸만(손대지 않은 빈 이름·지난 시작이 다른 칸 저장을 막지 않게). 준비중 공연의 지난 시작은 막지 않는다(서버도 막지 않음 — 등록만 못 한다). 되돌리기: `validateBasicInfo`
7. 공연 문의처는 빈 한 줄로 시작하고, 유형도 값도 없는 줄은 보내지 않는다(0개 저장 허용 — 서버 0~10). 유형·placeholder는 호스트 연락처 6종(`host-fields`)을 그대로 쓰고 전화 15자 제한은 두지 않는다(서버 공연 규칙). 되돌리기: `basic-info-form.ts` `isBlankContact`·`eventContactError`
8. 장소 칸을 모두 비우면 "바뀌지 않음"으로 본다(서버는 장소를 지우는 PE-4를 받지 않는다). 좌표 변환 중·실패면 저장하지 않는다. 주소는 우편번호 결과만 받는다(직접 입력 없음). 되돌리기: `changedBasicFields`의 `place`
9. 섹션 기본 4탭 제목은 관객 상세(P5b)의 `DEFAULT_SECTION_TITLES`("공연소개" — 붙여 씀)를 그대로 쓴다. 백엔드 `EventSection.DEFAULT_TITLES`는 "공연 소개"(띄어 씀)이고 v1 이관 섹션·관객 상세 대체 제목도 "공연 소개"다 — 디자인 확인 필요. 되돌리기: `section-tabs.ts` 상수 하나(관객 빈 탭도 같이 바뀐다)
10. 빈 본문(`<p></p>` 등 — 글자·이미지 없음)은 `content: null`로 보낸다. MARKDOWN 섹션은 `renderSectionHtml`로 바꿔 에디터에 넣는다(저장하면 HTML). 새 섹션 제목은 빈 칸(채워야 저장). 되돌리기: `sections-form.ts`
11. 저장 결과 상태 `savedNotice`: 준비중 `saved`, 등록 뒤 `registeredChanged`(안내 팝업 문구는 V — 최소 마크업 문구는 잠정). `canPreview` = `canSave`(plan V "저장하기를 누를 수 있을 때만")
12. PE-8 `Event_400_15`(시작이 지남)를 화면 처리 코드로 더했다(patterns §24에 없던 코드 — 소스 확인). 문구 잠정
13. 읽기 전용 문구("일반 멤버는 공연 정보를 볼 수만 있어요"·"끝난 공연은 수정할 수 없어요")·체크리스트 행 라벨·서버 코드 문구는 모두 잠정(design-requests 기본안 범위 — V에서 디자인 문구로)
14. 공연 삭제 입구는 공연준비 홈 카드에만 둔다(공연 화면 안 삭제는 계획에 없다). 지운 공연의 GE-3 이하 캐시는 버린다
15. 카카오 Geocoder 어댑터를 L에 둔다(`kakao-geocoder.ts` — 카카오맵 SDK `autoload=false` + `services`). 우편번호 창은 V. 최소 마크업은 주소 글자 칸 + [주소 선택]으로 대신한다

**남음**: V 전부(진행 막대·호스트 카드·Radio·날짜 선택기, 공연 사이드바·모바일 헤더(Q37)·활성 메뉴, 체크리스트 행·"등록 준비 완료" 모달·등록 확인 팝업·토스트, 기본 정보 2열·Daum 우편번호 창·지도 미리보기·태그 칩·이탈 확인(`dirty`는 L에 있다), Tiptap 에디터·탭·미리보기 화면(`preview/page.tsx` — L에서 만들지 않았다), 카드 ⋮ 메뉴·삭제 확인). 실제 카카오맵 SDK 동작(도메인·키)은 V/실환경 확인. 티켓 있는 공연의 등록 완주는 P12-L 뒤. QA 시나리오 캡처(V)
**검사**: typecheck · lint · prettier · test(1780 — 새 162) · test:stories(193) · build · e2e(288 — 새 24) 통과. 로컬에 `.env.local`이 없어 `NEXT_PUBLIC_KAKAO_JS_KEY=e2e-placeholder`로 돌렸다
**문서 반영**: plan P11 완료 기준 L, patterns §22(공연 스코프)·§23(저장 뒤 반영·일정 칸)·§24(P11 `Event_400_15`·`Event_400_13` 행), api-contract §6(P11-L 소스 확인 — GE-3 `checklist`·`posterImageKey`, 공연 문의처 규칙, PE-6·PE-8·DE-9 코드), directory-structure(api·features·라우트·mock)

## P12-L — 티켓 · 옵션 관리 (로직)

**상태**: done (2026-10-30, 커밋 전) — V 전부 남음
**변경**: `src/api/bank/`(`src/api/refund/`에서 옮김 — 환불 계좌·티켓 계좌 공통, import 3곳). `src/api/ticket-item/`: `schema.ts`에 관리 스키마(`TicketItemManageSchema`·`TicketSaleStateSchema`·`TicketAccountSchema`·`AppliedTicketOptionSchema`)·요청 스키마(`CreateTicketItemRequestSchema`·`UpdateTicketItemRequestSchema`(`clear[]`, `.strict()` — 명시적 null 불가)·`TicketAccountRequestSchema`(`bankCode`만)·`ReplaceTicketOptionsRequestSchema`)·입력 규칙 상수(`TICKET_NAME_MAX` 12·`TICKET_DESCRIPTION_MAX` 30·`TICKET_PRICE_MAX` 1,000만·`TICKET_COUNT_MAX` 999,999·`TICKET_OPTIONS_MAX` 10·계좌 30/30/50·`TICKET_CLEARABLE_FIELDS`), `queries.ts` `ticketItemsManageQuery`(T-1 `['events', id, 'manage', 'ticket-items']`), 새 `mutations.ts` 6종(T-2~T-6·O-5). 새 `src/api/option/`(schema·queries `eventOptionsQuery` O-1 `['events', id, 'manage', 'options']`·mutations O-2~O-4). `features/hosting/ticket/`(새): `model/` ticket-rules·ticket-form·option-form·bank-select·ticket-cache + 훅 5개, 화면 자리 `TicketListView`·`TicketFormView`. 라우트 `hosting/events/[eventId]/tickets/page.tsx`·`new/page.tsx`·`[ticketItemId]/page.tsx`. mock: `ticket-store.ts`(새 — fixture 공개 티켓·옵션을 관리 모양으로 옮긴 저장소, GP-5 투영 `publicTicketsOf`), `hosting-ticket.handlers.ts`(새), `event.handlers.ts`(GP-5가 저장소를 읽는다), `event-store.ts`(`hasValidTicketOf` — 체크리스트 ③·`Event_400_25`가 티켓 저장소를 본다, `hasValidTicket`은 강제 플래그로만), `hosting-event.handlers.ts`(`guard`·`isEditable`·`RANK` export), `hosting.handlers.ts`(`resetHostingStore`가 티켓 저장소도 되돌린다), `handlers.ts`

**백엔드 소스**: `432cce4`(로컬 클론) → dev `cb8d24e`(`git diff`에서 티켓·옵션·은행 변경은 #873 `f22fca0c` — `V2UpdateTicketItemRequest` 동의 필드 + `V2UpdateTicketItemUseCase`·`V2TicketItemDomainService.updateTicketItem` 무료 → 두둥 동의 검사·기록). 근거 파일: `V2TicketItemController`·`V2TicketOptionController`·`V2BankController`, `V2TicketItemRequest.kt`(`V2TicketItemRequest`·`V2UpdateTicketItemRequest.read`·`V2TicketAccountRequest`·`V2ReplaceTicketOptionsRequest`)·`V2TicketOptionRequest.kt`·`V2TicketItemManageResponse.kt`·`V2TicketTypes.kt`, 유스케이스 10개, `V2TicketItemDomainService`·`V2TicketItemForm`(`V2TicketClearableField`)·`V2TicketOptionDomainService`·`TicketItem`·`OptionGroup`·`TicketItemErrorCode`·`AgreementService`·`BankCode`·`V2PublicTicketItemMapper`

**훅이 돌려주는 것**
- `useTicketList(eventId, {now?})` → `{event, canEdit, readOnlyMessage, status, retry, noTicketEvent, canAdd, newHref, cards[{ticket, chip, chipLabel, locked, menu[{action: edit|delete|suspend|resume, label}], editHref, canManageOptions}], empty, suspend(id), resume(id), remove(id): Promise<boolean>, pendingId, actionError, dismissActionError}`
- `useTicketForm(eventId, ticketItemId | null, {now?})` → `{event, ticket, missing, mode: create|edit, canEdit, readOnlyReason: role|ended|noTicketEvent|priceTicket|null, readOnlyMessage, values, locks{locked, quantityPublic, approval, limitedSupply}, setPayType, setName, setDescription, setPrice, setUnlimited, setSupplyCount, setQuantityPublic, setLimitPurchase, setPurchaseLimit, setApprovalRequired, setAccountHolder, setAccountNumber, setSalePeriod, setSaleStartNow, setSaleStart(date, time), setSaleEnd(date, time), bank(= useBankSelect), agreement{field, required, agreed, setAgreed}, errors, serverErrors, formError, attempted, dirty, saving, canSave, save(), listHref}`
- `useBankSelect(value, onSelect)` → `{status, retry, banks, keyword, setKeyword, filtered, selected, select(code), codes}`
- `useTicketOptions(eventId, ticketItemId)` → `{ticket, canChange, attached, poolStatus, retryPool, attachable, canAttachMore, attach(id), detach(id), values, setName, setDescription, setType, setYesAdditionalPrice, errors, serverErrors, attempted, createAndAttach(): 'attached'|'createdOnly'|'failed', partial, retryAttach(), pending, error, dismissError}`
- `useOptionEditor(eventId, optionId)` → `{status, missing, option, canEdit, values, type(읽기 전용), priceLocked, setName, setDescription, setYesAdditionalPrice, errors, serverErrors, attempted, dirty, canSave, save(), canDelete, remove(), deleted, busy, error}`

**완료 기준 L ↔ 테스트**

| 기준 | 테스트 |
|---|---|
| MSW 시나리오 | `ticket-manage-api.test` 40건, `ticket-rules.test` 88건, `useTicketList.test` 10건, `useTicketForm.test` 18건, `useTicketOptions.test` 10건, e2e `hosting-ticket.spec` 11건(×2 프로젝트) |
| 두둥·무료 생성·수정·삭제 | 훅 「기본값 그대로(두둥 …) 저장 → 서버가 받는다 …」·「무료 티켓: 승인 토글이 열리고 가격·계좌 없이 저장(가격 0)」·「바뀐 필드만 + 비우면 clear[] …」, 목록 「지우면 남은 목록을 넣고 …」, api T-2·T-3·T-4 describe, e2e 「빈 목록 → 두둥 티켓 …」·「무료 티켓 …」·「수정: 바뀐 필드만 보낸다」·「판매 전 티켓을 지우면 …」 |
| 무제한 → 재고 공개 꺼짐·비활성 | 규칙 「무제한이면 재고 공개를 끄고 비활성」, 훅 「무제한이면 재고 공개를 끄고 비활성 — 켜려 해도 바뀌지 않는다」, e2e(`재고 공개` 체크 해제 + disabled) |
| 수정 본문 바뀐 필드 + `clear[]` | 규칙 describe 「수정 본문(P10/T-3 …)」 8건, 훅 「바뀐 필드만 + 비우면 clear[]」·「수량 지정 → 무제한은 clear SUPPLY_COUNT + 재고 공개 끔」, api 「보낸 필드만 바뀌고, clear로 비운다」·「명시적 null은 400 …」 |
| 잠긴 티켓 허용 필드 · ⋮ 메뉴 | 규칙 it.each 「잠금」 4행·「⋮ 메뉴」 8행·「잠긴 티켓: … 잠금」·「잠긴 티켓의 수량은 늘리기만」, 훅 「잠긴 티켓(501): 이름·가격·결제 방식은 바뀌지 않고 …」·목록 「카드: …」, api 「잠긴 티켓(501 판매됨) …」·「승인 대기 주문이 있으면 잠긴다」, e2e 「판매된 티켓은 삭제 대신 판매 중단만 …」·「잠긴 티켓 수정 화면 …」 |
| 새 옵션 = 생성 + 지정(중간 실패) | 훅 「두 번 호출해 붙인다 → attached」·「붙이기가 실패하면 createdOnly — … retryAttach로 다시 붙인다」·「만들기가 실패하면 failed …」, e2e 「카드 [티켓 옵션 추가]에서 새 옵션을 만들면 생성 + 지정 두 번 호출 …」 |
| 판매 중단 → 재개가 목록 · GP-5에 | 목록 훅 「중단하면 목록 카드가 바뀌고 관객 GP-5 키를 정확히 무효화 — GP-5에서 빠진다, 재개하면 다시」, api 「판매 중단 → GP-5에서 빠지고, 재개 → 다시 나온다(멱등) …」, e2e 같은 시나리오(GP-5 응답) |
| 티켓 없음 공연 추가 불가 | 규칙 it.each 「티켓 있음 … → 추가」, 목록 훅 「티켓 없음 공연은 추가할 수 없다」, 폼 훅 「티켓 없음 공연은 만들 수 없다 — 읽기 전용 …」, api 「티켓 없음 공연에는 만들 수 없다(Ticket_Item_400_12)」, e2e 「티켓 없음 공연에서는 추가할 수 없다 …」 |
| 옵션 수정에서 응답 형식 못 바꿈 | 규칙 「수정 본문: 바뀐 것만, 형식(type)은 없다 …」, 훅 「잠긴 옵션(701): … 본문에 이름만(형식 없음)」, api 「O-3: 응답 형식은 본문에 없다(스키마가 거른다) …」 |
| 에러 분기 P12 | 훅 it.each `Ticket_Item_400_13`·`400_3`·`400_8` 칸 오류, `400_14` 폼 오류 + 목록 다시 읽기, `Agreement_400_1` 폼 오류, 목록 `400_7` 안내 + 다시 읽기, 옵션 `Option_Group_400_5` 안내 + 풀 다시 읽기·`400_6` 칸 오류, api(코드·검사 순서 — `400_2`·`400_11`·`400_12`·`400_15`·`Item_Option_Group_400_2`·`400_4`·`Option_Group_400_1`·`400_2`·`400_3`·`400_4`·`404`·`Event_400_17`) |
| 기본값 그대로 저장 가능 | 규칙 「새 폼 기본값: 두둥 · 무제한 + 재고 공개 꺼짐 · 승인 켬 …」, 훅·e2e 기본값 저장 → 200 |
| 두둥 생성 본문 동의 · `bankCode` | 규칙 「동의(#840): 두둥이고 사용자가 체크했을 때만 …」·「체크 칸은 Q42 대기」·「무료 → 두둥(#873) …」, 훅 「동의(#840): 기본은 보내지 않는다 …」, api 「동의 강제(#840) …」·「무료 → 두둥 …(#873) …」, e2e POST 본문(`bankCode`만, 동의 키 없음) |

그 밖: 은행 고르기 「은행은 목록에서만 — 검색어로 거르고 …」·`filterBanks` it.each 7행, 상태 칩 it.each 7행, GP-5 투영 「GP-5 투영은 fixture 공개 티켓과 같다」(P6·P7 시나리오 보존), 키 「GE-3 아래(마스터 양도 뒤 술어 무효화에 걸린다)」. **P11이 남긴 티켓 있는 공연의 등록 완주**: e2e 「만들기 → 기본 정보 → 섹션 → 체크리스트 ③은 티켓을 만들어야 찬다 → 등록 → 관객 GP-5에 티켓」.

**결정**
- 키: T-1·O-1은 GE-3 아래(`['events', id, 'manage', 'ticket-items' | 'options']`) — P10b 술어 무효화(양도)에 걸린다. GP-5 공개 키(`['events', id, 'ticket-items']`)는 티켓·옵션 변경 뒤 `exact`로 무효화
- mock: 티켓 저장소를 두어 T-*·O-* 변경이 T-1·O-1·GP-5·체크리스트 ③에 이어진다. 동의 강제는 저장소 플래그(`setTicketAgreementEnforced`)로 — 검사 순서까지 백엔드와 같게
- 은행 목록 모듈을 `src/api/bank`로 옮겼다(P9 주석이 "P12가 쓰게 되면 정한다"고 남긴 것)

**문서와 다르게 한 것 / Claude 판단**(근거 문서 없음 — 되돌리는 법 같이)
1. GP-5 mock 투영은 fixture 기준 시각(`PUBLIC_VIEW_NOW` = 2026.10.17 20:00)으로 판매 기간·구매 가능을 계산한다(변경 검사는 실제 시각). 실제 시각이면 fixture 공연 102 등이 날짜가 지나 P6·P7 테스트가 깨진다. 되돌리기: `ticket-store.ts` `publicTicketsOf`의 `now` 기본값
2. 체크아웃·주문 mock(`fixtures/order.ts`·`ticketItemHandlers`)은 여전히 fixture 공개 티켓을 읽는다 — 호스트가 바꾼 티켓은 GP-5에만 반영되고 O-0·O-1 mock에는 반영되지 않는다. 되돌리기: order 핸들러가 `publicTicketsOf`를 읽게
3. 상태 칩: 판매 중단을 "판매 중단" 칩으로 따로 둔다(GUI 칩은 판매중·판매 종료·판매 예정 셋뿐). 판매 종료가 없으면 공연 시작을 끝으로 본다. 공연 등록 전·매진은 칩에 넣지 않는다. 되돌리기: `ticket-rules.ts` `ticketSaleChipOf`
4. ⋮ 메뉴: 기존 PG 티켓(`payType=PRICE`)·모르는 결제 방식은 [수정]을 두지 않는다(서버 `Ticket_Item_400_11`). 되돌리기: `ticketMenuOf`
5. 판매 기간 토글을 켜면 판매 종료는 필수(날짜·시각), 판매 시작은 "공연 등록 즉시" 체크 또는 날짜·시각. GUI에 종료 "공연 시작까지" 체크가 없어서다. 되돌리기: `salePeriodOf`
6. 수정 폼: 응답 `bankCode`가 null인 옛 자유 입력 은행명은 계좌를 고치지 않으면 보내지 않고, 고치면 목록에서 다시 고르게 한다. 계좌는 세 칸 중 하나라도 바뀌면 세 값을 통째로 보낸다. 되돌리기: `isAccountChanged`
7. 무료 → 두둥 전환 시 승인은 서버가 켜므로 `approvalRequired`를 보내지 않는다. 두둥 → 무료면 계좌를 보내지 않는다(서버가 지운다). 되돌리기: `toUpdateTicketBody`
8. 동의 칸: `REFUND_OBLIGATION_FIELD = false`(Q42 대기). 훅은 `agreement.agreed`·`setAgreed` 상태만 두고 화면은 그리지 않는다 — 기본 false라 보내지 않는다. 칸이 생기면 상수를 true로 바꾸면 동의 전 저장이 막힌다. `Agreement_400_1`은 폼 오류 "필수 동의를 확인해 주세요". 되돌리기: `ticket-form.ts` 상수·`useTicketForm`
9. 무료 티켓에 붙일 새 옵션은 추가금 0만 받는다(만든 뒤 O-5가 `Item_Option_Group_400_4`로 실패해 반쪽 성공이 되지 않게). 유료 옵션이 붙은 두둥 티켓은 무료로 바꾸지 못하게 결제 방식 칸 오류. 되돌리기: `validateOptionForm({freeTicket})`·`validateTicketForm` `hasPaidOption`
10. 새 옵션 만들기가 성공하면 붙이기 결과와 상관없이 폼을 비운다(다시 누르면 같은 옵션이 또 생기지 않게). 붙이기 실패면 `partial` + `retryAttach()`. 되돌리기: `useTicketOptions.createAndAttach`
11. 옵션 상세(수정·삭제)는 붙은 옵션에서만 연다(최소 마크업). 삭제 입구는 상세 하단(patterns §23 기본안), 잠긴 옵션이면 없다
12. 저장 뒤 티켓 목록으로 `replace`(만들기·수정 모두). 되돌리기: `useTicketForm` `onSaved`
13. 화면 문구(칸 오류·폼 오류·읽기 전용 안내·칩 라벨)는 모두 잠정(V에서 디자인 문구로). 금지 문구(약관 제19조⑥ — 무료티켓·옵션으로 대금 받기 안내)는 어디에도 쓰지 않았다
14. `src/api/refund` → `src/api/bank` 이동. 되돌리기: `git mv` + import 3곳

**남음**: V 전부(카드·상태 칩·⋮ 메뉴 팝오버·빈 상태, 티켓 폼 카운터·토글·DatePicker·은행 Combobox, 옵션 추가·상세 모달·옵션 칩·"티켓 옵션이란?"·관리자 승인 가이드 팝오버, 티켓 없음 공연 안내, 이탈 확인 — `dirty`는 L에 있다), 동의 칸(Q42), 판매 중단 딤드(Q33), 공연 상세에 판매 중단 반영 확인(P6-V 뒤). QA 시나리오 캡처(V)
**검사**: typecheck · lint · prettier · test(1946 — 새 166) · test:stories(193) · build · e2e(308 — 새 22 = `hosting-ticket.spec` 11건 ×2) 통과(`NEXT_PUBLIC_KAKAO_JS_KEY=e2e-placeholder`)
**문서 반영**: plan P12 완료 기준 L, patterns §23(티켓·옵션 변경 뒤 반영)·§24(P12 `Ticket_Item_400_2`·`400_11`·수정 `Item_Option_Group_400_4`·`Event_400_17`·`Option_Group_400_3` 행, `Agreement_400_1` 행에 #873), api-contract §6(P12-L 소스 확인 — 응답 모양·검사 순서, #873 위치), directory-structure(api bank·ticket-item·option, features ticket, 라우트, mock)

## P13b-L — QR 체크인 (로직)

**상태**: done (2026-10-31, 커밋 전) — V 전부 남음
**변경**: `src/api/check-in/`: `schema.ts`에 `CheckInStatsSchema`(GQ-1)·`CheckInQrSchema`(GQ-4)·`HostCheckInRequestSchema`(PQ-2, `.strict()`, uuid 64자)·`CHECK_IN_TICKET_UUID_MAX`, 새 `queries.ts` `checkInStatsQuery`(`['events', id, 'manage', 'check-ins', 'stats']`)·`checkInQrQuery`(`…, 'manage', 'check-in-qr']`, `staleTime: Infinity`), `mutations.ts` `hostCheckInMutation`(PQ-2). `features/hosting/qr/`(새 — directory-structure의 이름): `model/` qr-check-in-rules·qr-cache + 훅 3개(`useCheckInStats`·`useHostScan`·`useSelfCheckInQr`), 화면 자리 `QrCheckInView`. 라우트 `hosting/events/[eventId]/qr/page.tsx`(브라우저 조회만). 공용 `features/shared/checkin-result`는 그대로 썼다(호스트 모드 `'host'`가 P8c-L에 이미 있었다 — 고치지 않음). mock: `check-in.handlers.ts`(GQ-1·PQ-2·GQ-4 + `hostCheckInSets`, 기본 목록 `checkInHandlers.default`에 들어가 `handlers.ts`는 안 고침), `fixtures/my-ticket.ts`(셀프 체크인 토큰을 저장소 `checkInTokens`로 — GQ-4가 새 토큰을 넣으면 PQ-5가 받는다, `hostCheckIn`·`checkInStatsOf`·`checkInTokenOf`·`markTicketCanceled`)

**백엔드 소스**: `432cce4`(로컬 클론) → dev `cb8d24e` — `git log 432cce4..origin/dev`에 체크인 변경 없음(`Event.kt`는 `@Where` → `@SQLRestriction`만). 근거 파일: `V2IssuedTicketController`(Q-1·Q-2·Q-4·Q-5), `V2CheckInUseCase`, `V2CheckInDomainService`, `V2OperationRequests.kt`, `V2CheckInResponses.kt`, `V2IssuedTicketResponses.kt`·`V2IssuedTicketQuery.stats`·`V2EntranceStats`, `EventErrorCode`(`Event_400_27`), `EventService.updateEventStatus`·`closeExpiredEventsEndAtBefore`, `DuDoong-Batch` `EventExpiration`, v1 `UpdateEventStatusUseCase`

**훅이 돌려주는 것**
- `useCheckInStats(eventId)` → `{status, stats{issuedCount, enteredCount, notEnteredCount, entranceRate} | null, refreshFailed, refreshing, retry}`
- `useHostScan(eventId, {cooldownMs?, now?})` → `{state: idle | checking{value} | result{value, view} | invalidQr | eventNotCheckable{message} | failed{value, failure{kind: network|server|forbidden|notFound, message, canRetry}}, submitScan(value): 'sent'|'queued'|'ignored'|'invalid'|'blocked', retry, reset, checking, block: notRegistered|ended|unknown|null, blockMessage}` — V 카메라는 인식할 때마다 `submitScan(value)`만 부르면 된다
- `useSelfCheckInQr(eventId, {origin?})` → `{status: blocked|pending|error|ready, block, guidance, hint, qrUrl, retry}`

**완료 기준 L ↔ 테스트**

| 기준 | 테스트 |
|---|---|
| MSW 시나리오 | `check-in-host-api.test` 22건, `qr-check-in-rules.test` 38건, `useQrCheckIn.test` 24건, e2e `hosting-checkin.spec` 7건(×2 프로젝트) |
| 통계가 스캔 뒤 갱신 | 훅 「스캔 → 입장 완료(ownerName) → 체크인 통계(GQ-1)가 다시 읽혀 바뀐다 …」·「스캔 뒤 다시 읽기가 네트워크로 실패하면 지난 값을 두고 refreshFailed …」, api 「입장하면 GQ-1이 바뀐다」, e2e 「공연 메뉴 → QR 체크인, 스캔하면 입장 완료 + 체크인 통계가 갱신된다 …」 |
| `result` 5종 | 훅 it.each `ALREADY_ENTERED`·`OTHER_EVENT`·`CANCELED`·`GIFT_PENDING` + 첫 테스트 `ENTERED`, api 「result 5종 …」, 공용 `checkin-result.test`(호스트 문구), e2e 「선물 대기 · 다른 공연 티켓 결과 …」 |
| 끝난 공연 [관객이 스캔] 안내 | 규칙 it.each `selfCheckInBlockOf`·「공연이 끝나면 plan 문구로 안내한다」, 훅 it.each 「%s → 안내만, GQ-4를 부르지 않는다」, e2e 「정산중 공연 → 셀프 체크인 안내만 …」 |
| `Event_400_27` | 규칙 it.each `hostScanBlockOf`, 훅 「Event_400_27(스캔 사이에 공연이 끝남) → 안내 + GE-3 다시 읽어 막힌 상태로」·it.each 「공연 %s → block %s」, api it.each 「공연 %s → %j」·「검사 순서 …」, e2e 「스캔 사이에 공연이 끝나면 …」·「지난 공연은 스캔할 수 없고 요청도 없다」 |
| 네트워크 차단 실패 상태 | 훅 「네트워크 차단 → failed(network) + 토스트 없음, retry() …」·「5xx → failed(server) …」, 규칙 「PQ-2 실패 분류」, e2e 「네트워크 차단 → 실패 상태, 연결되면 다시 시도로 입장」(`page.route` abort) |

그 밖: 연속 스캔 「같은 값은 끝난 뒤 쿨다운 동안 무시 …」·「요청 중 같은 값은 무시, 다른 값은 하나만(가장 최근) 대기 …」, 스캔 값 「빈 값은 무시, 64자 넘는 값은 요청 없이 invalidQr」, QR 주소 it.each 9행(남의 출처·`//`·공백 거부), GQ-4 → PQ-5 이어짐(api 「토큰이 없던 공연은 만들고 …」, e2e 「QR 주소 = 이 사이트 origin + qrPath, 그 주소로 들어가면 셀프 체크인」), 일반 멤버도 GQ-1·PQ-2.

**결정**
- 폴더 이름은 directory-structure의 `features/hosting/qr/`(라우트 `qr/`, 공연 메뉴 키 `qr`과 같게)
- 키는 GE-3 아래 — P11·P12 공연 관리 키 규칙과 같게
- 공용 `checkin-result`를 그대로 쓴다 — 호스트 문구·`SELECT_TICKET` → UNKNOWN이 P8c-L에 있었다

**문서와 다르게 한 것 / Claude 판단**(근거 문서 없음 — 되돌리는 법 같이)
1. 연속 스캔: 같은 값은 요청이 **끝난 때부터** 3초(`SCAN_COOLDOWN_MS`) 무시, 요청 중 들어온 다른 값은 가장 최근 것 하나만 대기시켰다가 이어서 보낸다(patterns §19 "대기시킨다"를 큐 1칸으로 읽음). 되돌리기: `qr-check-in-rules.ts` 상수·`useHostScan.submitScan`·`settle`
2. 64자 넘는 값(셀프 체크인 URL을 찍은 경우 등)은 요청 없이 `invalidQr` "티켓 QR이 아니에요". 64자 이하면 모양을 따지지 않고 보낸다(서버가 `OTHER_EVENT`). 되돌리기: `normalizeScanValue`
3. 공연 상태로 미리 막는다 — 호스트 스캔은 OPEN·CALCULATING만, 셀프 체크인 QR은 OPEN만(정산중·지난·준비중은 GQ-4를 부르지 않고 안내만). 모르는 상태(`UNKNOWN`)도 막는다(공연 스코프 읽기 전용과 같은 규칙). 판정은 표시 상태가 아니라 `status`. 되돌리기: `hostScanBlockOf`·`selfCheckInBlockOf`, `useSelfCheckInQr`의 `enabled`
4. PQ-2 에러는 모두 화면이 맡는다(`meta.handled`): 네트워크·타임아웃 → `failed(network)`, 5xx·파싱·모르는 코드 → `failed(server)`(둘 다 다시 시도), 403 → `forbidden`, 404 → `notFound`(다시 시도 없음), `BAD_REQUEST` → `invalidQr`. 되돌리기: `hostScanErrorOutcome`
5. `retry()`는 쿨다운을 보지 않고 같은 값을 다시 보낸다. 되돌리기: `useHostScan.retry`
6. 스캔 뒤에는 GQ-1만 정확한 키로 무효화한다(결과 종류와 상관없이 — 다른 기기의 입장도 반영). 대시보드 GD-1·발급 티켓 GI-1은 QR 화면에 없고 기본 `staleTime` 0이라 열 때 다시 읽는다. 되돌리기: `qr-cache.ts`
7. GQ-1은 `meta.silent` — 스캔 뒤 다시 읽기 실패가 스캔마다 토스트로 쌓이지 않게, 대신 `refreshFailed`. 되돌리기: `useCheckInStats`
8. GQ-4는 `staleTime: Infinity`(공연별 고정 토큰). 훅은 토큰을 돌려주지 않고 QR 주소만(DEC-011). QR 주소는 같은 출처 상대 경로 + http(s) origin일 때만 만든다(아니면 `error`). 되돌리기: `checkInQrQuery`·`selfCheckInUrl`
9. 모드 전환([호스트가 스캔]/[관객이 스캔])은 화면 상태(`useState`)로 두고 URL에 남기지 않았다 — GQ-4는 [관객이 스캔]을 열 때만 부른다. 되돌리기: `QrCheckInView`
10. 화면 문구(막힘 안내 · `Event_400_27` · 실패 · "티켓 QR이 아니에요" · 끝난 공연 다음 행동 안내)는 모두 잠정. 끝난 공연 안내 첫 줄은 plan 완료 기준 문구 그대로
11. mock: 셀프 체크인 토큰을 저장소로 옮겨 GQ-4가 만든 토큰을 PQ-5가 받게 했다(`mock-checkin-{eventId}` 규칙 — 기존 4개 토큰과 같은 모양). 취소된 티켓 시나리오는 seed를 늘리지 않고 도우미 `markTicketCanceled`로. 되돌리기: `fixtures/my-ticket.ts`

**남음**: V 전부 — 카메라 스캐너(`@yudiel/react-qr-scanner` 설치 포함)·카메라 권한 거부·기기 없음 화면, `result`별 화면, [관객이 스캔] QR 그림·전체화면, 통계 표시, 실기기 3종 판독, 실제 폰으로 GQ-4 QR → `/check-in` 입장(D2 스테이징), 네트워크 차단 실패 UI. Q39(1133 "Tablet-QR만"이 QR 전용 태블릿인지) 대기
**검사**(2026-10-31, `NEXT_PUBLIC_KAKAO_JS_KEY=e2e-placeholder`, 같은 작업 트리에서 P13a-L 진행 중): typecheck 통과 · test:stories 통과 · build 통과. lint·prettier는 P13a 진행 파일(`src/api/order/queries.ts` import 정렬, `guest-store.ts`·`issued-ticket/queries.ts` 서식)만 실패 — P13b 파일은 깨끗. test 1905 중 14 실패 · e2e 322 중 15 실패는 모두 P13b와 무관한 테스트가 기기 정지로 멈춘 것(vitest 워커 시작 시간 초과, 테스트당 3~17분) — P13b 새 테스트 84건(unit)·`hosting-checkin.spec` 14건(e2e)은 전체 실행에서 모두 통과. 기기가 한가할 때 전체 게이트를 다시 돌려야 한다
**문서 반영**: plan P13b 완료 기준 L, patterns §24(P13b 행 보강 + 네트워크·5xx · `BAD_REQUEST` · 403·404 행), api-contract 체크인(F8)(P13b-L 소스 확인 — GQ-1 뜻, PQ-2 검사 순서·판정 순서, GQ-4는 상태를 안 봄, 셀프는 `status == OPEN`, 정산중이 되는 길과 만료 배치), directory-structure(api check-in, features qr, 라우트, mock)

## P13a-L — 예매자 관리 · 등록 후 대시보드 (로직)

**상태**: done (2026-10-31, 커밋 전) — V 전부 남음. 크리티컬 패스의 스테이징 agent-browser 왕복은 스테이징이 없어 남음(plan 상자 열어 둠)
**변경**: `src/api/order/`(`schema.ts`에 호스트 주문 스키마 — `HostOrderStatusSchema`(5값)·`HOST_ORDER_STATUS_FILTERS`·`ORDER_SEARCH_TYPES`·`REFUND_STATUS_FILTERS`·`OPERATION_PAGE_SIZE`(20)·`OPERATION_PAGE_SIZE_MAX`(100)·`OPERATION_KEYWORD_MAX`(50)·`HostOrderElementSchema`·`HostOrderCountsSchema`·`HostOrderListSchema`·`HostRefundAccountSchema`·`HostOrderDetailSchema`·`RefundElementSchema`·`RefuseOrderRequestSchema`(기타만 문구, `.strict()`)·`HostCancelOrderRequestSchema`, `queries.ts` `hostOrdersQuery`·`hostOrderQuery`·`refundsQuery`·`normalizeHostOrdersParams`·키 접두 `hostOrdersKey`·`hostRefundsKey`, `mutations.ts` approve·refuse·cancelHost·completeRefund·exportOrders). 새 `src/api/issued-ticket/`(schema·queries GI-1·GI-2·mutations GI-3, `EntranceStatsSchema`), 새 `src/api/dashboard/`(GD-1 schema·`eventDashboardQuery`), 새 `src/utils/download.ts`(`saveBlob` — `http.ts` 주석이 가리키던 파일). `features/hosting/guest/`(새): `model/` guest-rules·guest-cache + 훅 6개(`useGuestsUrlState`·`useOrderList`·`useOrderDetail`·`useIssuedTicketList`·`useRefundList`·`useGuestExport`), 화면 자리 `GuestsView`·`GuestTabs`. `features/hosting/event/`: `model/dashboard-stats.ts`(새) + `useEventDashboard`가 등록 후 모드에서 GD-1을 읽어 `stats`를 돌려준다, `EventDashboardView` 최소 마크업. 라우트 `hosting/events/[eventId]/guests/page.tsx`(+ 옆에 `critical-path.test.tsx`). mock: `guest-store.ts`(새), `hosting-guest.handlers.ts`(새), `order.handlers.ts`(O-1 주문을 예매자 저장소에 넣고, O-4·O-5를 넘기고, 호스트 처리를 O-3에 반영), `fixtures/my-ticket.ts`(끝에 `recordHostApprovedOrder`·`recordHostCanceledOrder`·`myTicketEntranceOf`), `privacy-mask.ts`(`maskName`), `hosting.handlers.ts`(`resetHostingStore`가 예매자 저장소도), `handlers.ts`

**백엔드 소스**: `432cce4`(로컬 클론) → dev `cb8d24e` `git log`/`git diff`에서 v2 주문 관리·환불·발급 티켓·대시보드 변경 없음(`a722a7c` #875 메일 발송 기록, `a88d537` #874 메일·알림톡 이름 빈 값, `f22fca0` #873 티켓 동의, `5444ef0` #872 JWT·Slack, `1b6ec4b` #864 카카오 챗봇, `cb8d24e` Spring Boot 3.5 — 응답·검사 순서에 영향 없음. `EventOrdersToExcel`은 배치 잡). 근거 파일: `V2OrderManageController`·`V2IssuedTicketController`·`V2Excel`, `V2OperationRequests.kt`·`V2OperationTypes.kt`·`V2OrderResponses.kt`·`V2IssuedTicketResponses.kt`·`V2DashboardResponse.kt`, `V2ReadOrdersUseCase`·`V2ChangeOrderUseCase`·`V2ReadIssuedTicketsUseCase`·`V2ReadDashboardUseCase`·`V2OperationMapper`, `V2OrderDomainService`·`V2OrderQuery`·`V2OrderStatus`·`V2MyOrderStatus`·`V2IssuedTicketQuery`·`AdminTableSearchType`·`OrderValidator`·`Order`·`RefundInfoVo`·`PrivacyMasker`·`OrderErrorCode`·`IssuedTicketErrorCode`·`OrderCustomRepositoryImpl.findRefunds`·`V2UserOrderDomainService`(O-3 플래그). 클론 작업 트리에 빠진 파일이 있어 확인은 `git show HEAD:`·`git grep HEAD`로 다시 했다(결론 같음)

**훅이 돌려주는 것**
- `useGuestsUrlState()` → `{tab: orders|tickets|refunds, setTab, orderUuid, openOrder(uuid), closeOrder()}`
- `useOrderList(eventId)` → `{event, status, retry, fetching, statusTabs[{key,label,count,selected}], statusFilter, setStatus, searchTypes, searchType, setSearchType, keywordInput, setKeywordInput, keywordMax, submitSearch, clearSearch, appliedKeyword, exactMatchHint, rows, empty, page, totalPages, totalElements, hasNext, setPage, canExport, exporting, exportError, dismissExportError, exportExcel()}`
- `useOrderDetail(eventId, orderUuid | null, {onMissing})` → `{open, status: idle|pending|error|success|missing, retry, detail, actions[{key: approve|refuse|cancel|completeRefund, label, enabled, blockedBy: started|notOpen|null}], blockedMessage, canSeeRefundAccount, pending, actionError, dismissActionError, missingNotice, dismissMissingNotice, approve(), refuseForm{reasonType, reasonText, setReasonType, setReasonText, errors}, refuseConfirm{title, body, dudoongNotice}, refuse(), cancelReason, setCancelReason, cancelReasonMax, cancelReasonError, cancelConfirm{body, dudoongNotice}, cancel(), completeRefund()}`(동작은 모두 `Promise<boolean>`)
- `useIssuedTicketList(eventId)` → `{status, retry, fetching, counts, entranceFilters[{key,label,count,selected}], entrance, setEntrance, searchTypes, searchType, setSearchType, keywordInput, setKeywordInput, keywordMax, submitSearch, appliedKeyword, exactMatchHint, rows, empty, page, totalPages, hasNext, setPage, selectedTicketUuid, openTicket, closeTicket, detailStatus, detail, missingNotice, dismissMissingNotice, canExport, exporting, exportError, dismissExportError, exportExcel()}`
- `useRefundList(eventId)` → `{status, retry, fetching, filters, statusFilter, setStatus, rows[{refund, canComplete}], empty, page, totalPages, hasNext, setPage, canSeeRefundAccount, complete(uuid), pendingUuid, actionError, dismissActionError}`
- `useEventDashboard(eventId)`에 더한 것 → `{statsStatus, retryStats, stats: {dashboard, cards[{key,label,count,href}], newBadgeCount, sales{state: beforeSale|selling, totalSoldCount, totalSupplyCount, salesAmount, items[+share]}, entrance{entered, issued, label, ratio, rate}, timeline[{key, label, from, to, state}], qrHref} | null}`

**완료 기준 L ↔ 테스트**

| 기준 | 테스트 |
|---|---|
| MSW 시나리오 | `guest-manage-api.test` 30건, `guest-rules.test` 43건, `dashboard-stats.test` 10건, `useOrderDetail.test` 16건, `useGuestLists.test` 12건, `useGuestsUrlState.test` 6건, `useEventDashboard.test` +4(1건 고침), `critical-path.test` 2건, e2e `hosting-guests.spec` 10건(×2 프로젝트) |
| NEW 배지 = 승인 대기, 발급 0이면 0/0 | 대시보드 훅 「NEW 배지 수 = 승인 대기 수, 카드 4개 …」·「발급 0인 공연(103)은 입장 현황 0/0, 판매 전」, 규칙 「입장 현황 분모 = 발급 수」 it.each, api 「발급 0인 공연은 입장 현황 0/0」, e2e 「등록 후 대시보드 …」 |
| 승인 실패 → 안내 + 승인 대기 | 훅 it.each 「승인 실패(재고 부족 · 탈퇴한 주문자) → 안내 후 주문은 승인 대기로 남고 거절할 수 있다」, api it.each 「… → 코드, 주문은 그대로」·「1인 제한(4매) …」 |
| 시작 후 비활성 + 다시 읽기 | 훅 「공연 시작 후에는 승인·거절 비활성 …」·「화면을 연 뒤 공연이 시작됨 — 승인 Event_400_6 → GR-2·GE-3 다시 읽기」·「시작 후 거절·취소에 Order_400_9 …」, 규칙 「공연 시작 후 …」 it.each, api 「시작 후 거절·취소는 Order_400_9(상태 검사보다 먼저) …」 |
| 승인 후 취소 → 환불 탭 REQUESTED | 훅 「승인 후 취소(사유 선택) → 발급 티켓 취소, 유료면 환불 탭에 REQUESTED로 나타난다」, api 「승인 후 취소: … 환불 탭에 REQUESTED」·「무료 주문 취소는 환불 요청이 없다」 |
| 환불 계좌는 매니저 이상에게만 | 훅 「일반 멤버: … 환불 계좌 없음」·「매니저는 환불 계좌(updatedAt 포함)를 본다」, 목록 「환불 계좌는 매니저 이상에게만 …」, api GR-2·GF-1 |
| `?tab=` 유지, `?order=` 진입 | URL 훅 「탭은 주소에 남는다 …」·「새로고침(주소로 들어옴)해도 탭 유지, ?order=로 들어오면 상세가 열린 상태」, e2e 「탭은 주소에 남아 새로고침해도 유지된다」·「?order=로 들어오면(호스트 알림 진입) …」(P9b 알림 링크 모양 `/hosting/events/{id}/guests?order={uuid}` — 이 검증으로 P9b가 넘긴 진입 확인을 닫는다) |
| 뒤로가기는 상세만, 닫은 뒤 헛돌지 않음 | URL 훅 「열기 = pushState(ddOverlay) → 뒤로가기는 상세만 닫는다」·「닫기로 닫으면 내 항목을 소비 …」, e2e 「목록에서 열면 뒤로가기는 상세만 닫는다 — 닫기로 닫은 뒤 뒤로가기가 헛돌지 않는다」 |
| 승인·거절 뒤 `counts` 갱신 | 훅 「승인 → … 상태 탭 counts가 갱신된다(승인 대기 2 → 1)」, e2e 「승인하면 … 상태 탭 건수가 갱신된다」 |
| 환불 요청 → 환불 완료 → 관객 주문상세 | `critical-path.test` 「환불 요청 → 호스트 환불 완료 → 관객 주문상세의 환불 완료까지」, 훅 「환불 완료 — REQUESTED일 때만 버튼」, 목록 「[환불 완료]는 REQUESTED + 매니저만 …」 |
| 크리티컬 패스(훅/라우트 부분) | `critical-path.test` 「관객이 두둥 티켓 2매를 주문하면 … 승인하면 관객 티켓탭에 2장이 발급된다」(P6 `useTicketSelection` → P7 `useCheckout` → `useOrderList`·`useOrderDetail` → O-3 · P8 `useTicketTab`), e2e 「크리티컬 패스: 체크아웃 → 주문 → 호스트 승인 → 티켓탭에 발급」. **스테이징 왕복은 남음** |
| 에러 분기 P13a | 훅 승인 `Ticket_Item_400_1`·`Order_400_14`·`Event_400_6`·`Order_400_3`(#828), 거절·취소 `Order_400_9`·칸 오류, 404 조회·처리, 엑셀 `Order_400_19`·`IssuedTicket_400_7`·403 `HOST_400_1`, 티켓 상세 `IssuedTicket_404_1`, api(코드·검사 순서 — 승인 8단계, 거절 `Order_400_18`이 404보다 먼저, 취소, PF-2 멱등·`Order_400_17`) |
| 엑셀(래퍼 없는 xlsx), 1만 행 초과 | 목록 훅 「엑셀(매니저): 지금 필터로 xlsx를 받아 저장, 1만 행 초과는 안내」·티켓 「엑셀 1만 행 초과 안내」, api 「매니저: 래퍼 없는 xlsx + 파일 이름 …」, e2e 「매니저 이상은 엑셀(래퍼 없는 xlsx)을 내려받는다」(download 이벤트·파일 이름) |
| 일반 멤버: 엑셀 없음·가린 값·완전 일치 안내 | 목록 훅 「일반 멤버: 엑셀 없음, 연락처·입금자명 검색에 완전 일치 안내, 가린 값 그대로」·티켓 「일반 멤버: 엑셀 없음, 연락처 검색 안내」, 규칙 it.each 6행, api 「일반 멤버: … 완전 일치만(#846)」, e2e 「일반 멤버: …」 |
| 등록일 `openedAt`, null이면 Q43 | 대시보드 훅 「openedAt이 null이면 …(Q43 기본안)」·「방금 등록한 공연은 등록일 = 서버 openedAt(GD-1)」, 규칙 「일정 타임라인」 3건 |

**결정**
- 키: 모두 GE-3 아래(`['events', id, 'manage', 'orders' | 'refunds' | 'issued-tickets' | 'dashboard', …]`) — P10b 마스터 양도 술어 무효화에 걸린다(역할이 바뀌면 가림·계좌·엑셀 권한이 바뀐다)
- 화면 위치: plan의 `features/hosting/guests/` 대신 directory-structure의 `features/hosting/guest/`. 대시보드 파생값은 P11 대시보드 훅을 늘려 `event/model/dashboard-stats.ts`에 둔다(중복 없이)
- API 폴더: 호스트 주문은 `src/api/order/`에 더하고(P12가 `ticket-item`에 관리 스키마를 더한 것과 같은 방식), 발급 티켓은 directory-structure에 자리가 있던 `src/api/issued-ticket/`, GD-1은 새 `src/api/dashboard/`(`event` ↔ `issued-ticket` 순환 import를 피하려고)
- mock: 호스트 쪽 예매자 저장소를 따로 두고 관객 O-1 주문만 연결했다(시드 주문 9건은 연결 없음). 호스트 처리는 리스너로 `order.handlers.ts`의 O-3 저장소를 고치고, 승인은 티켓탭 저장소에 티켓을 넣는다 — 크리티컬 패스가 MSW 위에서 이어진다. P13b가 체크인을 티켓탭 저장소에 기록하므로 관객 주문 티켓의 입장 상태는 그쪽을 읽는다

**문서와 다르게 한 것 / Claude 판단**(근거 문서 없음 — 되돌리는 법 같이)
1. `?order=` 닫기(표시 없음)와 탭 전환은 `router.replace` 대신 얕은 `replaceState(null, …)`(patterns §13 방식 — 같은 주소 결과에 서버 왕복이 없다). 상세에서 다른 주문을 열면 항목을 더 쌓지 않는다. 탭을 바꾸면 `order`를 지운다. 되돌리기: `useGuestsUrlState`의 `replaceSearch`를 `router.replace`로
2. 상태 탭·검색·페이지·입장/환불 필터·티켓 상세는 주소에 남기지 않는다(tech-decisions §3 표에 `?tab=`·`?order=`만). 그래서 대시보드 카드 ↗는 주문 탭(환불 요청만 `?tab=refunds`)으로만 간다. 되돌리기: `guest-rules.ts` `guestsSearch`에 파라미터를 더하고 `statCardsOf`의 `href`
3. 검색은 [검색]으로 적용(입력 중 자동 검색 없음), 적용하면 첫 페이지. 탭·필터를 바꿔도 첫 페이지. 되돌리기: 각 목록 훅의 `submitSearch`
4. 공연 시작 판정은 GE-3 `displayStatus`(진행중·지난 공연 = 시작 후, 모르는 값도 시작 후). 서버는 실제 시각 — 경계에서 어긋나면 서버 코드(`Event_400_6`·`Order_400_9`)가 와서 다시 읽는다. 환불 완료는 시작 후에도 연다(서버 검사 없음). 되돌리기: `isEventStarted`·`orderActionsOf`
5. 승인 후 취소 사유는 선택 자유 입력(plan "사유 선택"을 "사유는 선택"으로 읽었다 — 서버도 선택). 비면 본문 없이. 되돌리기: `toCancelBody`·`useOrderDetail.cancel`
6. 두둥 판정: `paymentChannel`이 계좌이체이고 금액 > 0, 또는 `null`(v1)이고 금액 > 0(B19 "답이 없으면"). 거절·취소 확인의 직접 환불 줄은 legal-copy C-3·C-4 문구 그대로, 확인 본문은 C-2 v1 운영 문구(참고 문구 — V에서 디자인 문구로). 되돌리기: `isDudoongOrder`·`REFUSE_CONFIRM`·`CANCEL_CONFIRM`
7. 일정 타임라인: 지금 단계는 표시 상태(예정 = 홍보·판매, 진행중 = 공연 시작, 지난 공연 = 공연 완료). 공연 완료 단계의 날짜는 두지 않고 주간 줄은 만들지 않았다(Q39 대기). `openedAt` null이면 등록 줄을 뺀다(Q43 기본안). 되돌리기: `scheduleTimelineOf`
8. 티켓 판매 "판매 전"은 총 판매 매수 0일 때. 도넛 몫은 판매 매수 / 총 판매 매수. 되돌리기: `ticketSalesOf`
9. 일반 멤버 검색 안내 문구 "연락처·입금자명은 전체를 정확히 입력해야 찾을 수 있어요"와 모든 에러·안내 문구는 잠정(V에서 디자인 문구로). 되돌리기: `guest-rules.ts` 상수
10. 엑셀 403 `HOST_400_1`은 전역 토스트(일반 403)에 두고 GE-3만 다시 읽는다(버튼이 사라진다). 되돌리기: `useGuestExport`의 `onError`
11. 처리 404(`Order_404_1`)도 조회 404와 같이 닫고 목록 다시 읽기(patterns §24 행은 상세 조회만 적었다). 되돌리기: `useOrderDetail`의 `approveCodes`·`withdrawCodes`·`refundCodes`에서 `Order_404_1` 제거
12. mock 판정: 시작 후 = 공연 표시 상태(fixture 기준, 실제 시각 아님 — 다른 mock과 같다). 1인 제한은 같은 주문자의 같은 티켓 유효 발급 수 + 이번 수량. 시드 주문과 티켓 저장소 판매 매수(101 일반 예매 58장)는 맞추지 않았다 — GD-1 판매 매수는 티켓 저장소, 건수·판매금액은 예매자 저장소. 관객 주문 티켓이 아닌 시드 티켓의 입장 상태는 P13b 체크인(GQ-1·PQ-2 — 티켓탭 저장소)과 이어지지 않는다(GD-1 입장 현황 ≠ GQ-1 가능). 되돌리기: `guest-store.ts`
13. 크리티컬 패스 통합 테스트를 `src/app/hosting/events/[eventId]/guests/critical-path.test.tsx`에 뒀다(관객·호스팅 훅을 함께 부를 수 있는 계층이 app뿐 — eslint boundaries). 되돌리기: 파일 이동 + 관객 쪽은 api 쿼리로 대신
14. `src/utils/download.ts`를 새로 만들었다(`http.ts` 주석이 가리키지만 없던 파일)

**남음**: V 전부(대시보드 카드·도넛·입장 막대·데스크탑 일정 패널(주간 줄 Q39)·NEW 배지 위치(사이드바 예매자 관리 배지 포함 — `newBadgeCount`), 예매자 관리 탭·DataTable·페이지 번호·검색 칸, 거절 사유 시트·확인 팝업(`EasyOverlay`)·주문/티켓 상세 모달(`?order=`는 L에 있다), 엑셀 버튼, 환불 계좌 `updatedAt` 표시, 발급 티켓 `ownerName`·`giftState` 표시), 크리티컬 패스 QA 시나리오 캡처, 스테이징 agent-browser 왕복(스테이징 생긴 뒤). Q32는 2026-10-31 사용자 결정으로 닫혔다 — 지금 L(주문 상태 5탭 + 환불 탭, "전체"에 결제 실패 주문 포함) 그대로
**검사**(2026-10-31, `NEXT_PUBLIC_KAKAO_JS_KEY=e2e-placeholder`, P13b-L이 끝난 뒤 작업 트리 전체): typecheck · lint · prettier · test(2153) · test:stories(193) · build · e2e(342 — 새 20 = `hosting-guests.spec` 10건 ×2) 통과. e2e 출력의 `server_query.failed` 500은 의도한 에러 시나리오
**문서 반영**: plan P13a 완료 기준 L(크리티컬 패스 상자는 스테이징 왕복 때문에 열어 둠), patterns §6(`?order=` 구현)·§23(주문 처리 뒤 반영·엑셀 저장)·§24(P13a 승인·거절·취소 검사 순서, 처리 404, 환불 완료 멱등 행), api-contract 운영(F9)(P13a-L 소스 확인 — 파라미터·GF-1 검색 없음·일반 멤버 검색·가림 형식·상태 분류·검사 순서·GD-1 계산), storyboard(`?order=` 열기·닫기 — patterns §6과 맞춤), directory-structure(api order·issued-ticket·dashboard, utils download, features guest·dashboard-stats, 라우트, mock)

## P9c-L — 서비스 공지 (로직)

**상태**: done (2026-10-31, 커밋 전) — V 전부 남음(GUI 없음 — design-requests Q44). 2026-10-31 사용자 결정(Q44 → "새 Phase로 지금 L 진행")으로 새로 만든 Phase
**변경**: 새 `src/api/notice/`(`schema.ts` — `NOTICE_AUDIENCES`(USER·HOST)·`NoticeTargetSchema`(`openEnum` ALL·HOST)·`NOTICE_PAGE_SIZE`(20)·`NOTICE_PAGE_SIZE_MAX`(50)·`NOTICE_TITLE_MAX`(100)·`NoticeListItemSchema`·`NoticePageSchema`·`NoticeDetailSchema`·`NoticeBannerSchema`·`NoticeBannersSchema`, `queries.ts` — `NOTICES_KEY`·`noticesQuery`(GA-1 무한)·`noticeQuery`(GA-2)·`noticeBannersQuery`(GA-3, `meta.silent`)·`NOTICE_BANNERS_STALE_MS`. 모두 `public: true`, 변경 API 없음). 새 `features/shared/notice/`: `model/` notice-rules·banner-dismissal + 훅 3개(`useNoticeList`·`useNoticeDetail`·`useNoticeBanner`), 최소 마크업 `NoticeListView`·`NoticeDetailView`·`NoticeBannerView`. 라우트 `(audience)/(app)/notices/page.tsx`, `(audience)/(public)/notices/[noticeId]/page.tsx`(`instant = false`, `<Prefetch>`, `generateMetadata`, `notFound()`), `hosting/notices/page.tsx`, `hosting/notices/[noticeId]/page.tsx`. mock: `fixtures/notice.ts`(새, 읽기 전용), `notice.handlers.ts`(새 — default·empty·listServerError·bannersServerError·detailServerError), `handlers.ts`에 등록

**백엔드 소스**: dev `d89d4f9`(로컬 클론 `dev-latest`, `git show`·`git grep`으로만 읽음). `432cce4..d89d4f9` 사이에 공지 코드 변경 없음. 근거 파일: `V2NoticeController`·`V2NoticeDtos`(`V2NoticeAudience`·`V2NoticeListItemResponse`·`V2NoticeDetailResponse`·`V2NoticeBannerResponse`)·`V2ReadNoticesUseCase`·`V2Paging`·`V2PageResponse`·`SecurityConfig`(공개 경로 3개, id는 `[0-9]+`), 도메인 `Notice`(`isBannerActive` — 시작 포함·종료 미포함)·`NoticeTarget.visibleTo`·`NoticeAdaptor`·`NoticeRepository`(정렬·배너 쿼리)·`NoticeErrorCode`, 어드민 `AdminNoticeUseCase`(저장 때 `HtmlSanitizer.sanitizeV2RichText`), 테스트 `V2NoticeTest`. 정리는 api-contract §5 "서비스 공지"

**훅이 돌려주는 것**
- `useNoticeList(audience, {size}?)` → `{items[{id, title, pinned, hostOnly, createdAt, href}], empty, hasNext, isFetchingNext, nextPageFailed, fetchNext}`
- `useNoticeDetail(noticeId, audience)` → `{notice, html(sanitize 뒤, 비면 null), hostOnly, edited, listHref}`
- `useNoticeBanner(audience, {now}?)` → `{banner: {id, title, href} | null, remaining, dismiss()}`

**완료 기준 L ↔ 테스트**

| 기준 | 테스트 |
|---|---|
| MSW 시나리오 | `notice-api.test` 12건, `notice-rules.test` 27건, `useNotice.test` 14건, e2e `notices.spec` 11건(×2 프로젝트) |
| 관객 ALL만 · 호스팅 ALL+HOST · 서버 순서 · `hasNext` | api 「관객(USER)은 ALL 공지만, 고정 먼저 → 최신순, 20건씩 …」·「호스팅 센터(HOST)는 ALL + HOST 공지」, 훅 「관객: 첫 페이지 20건(고정 먼저), 다음 페이지는 page=1로 …」·「호스팅 센터: HOST 공지가 섞이고 …」·「다음 페이지가 실패하면 …」, e2e 「목록은 브라우저에서만 audience=USER로 읽는다 …」·「로그인하면 목록에 HOST 공지가 섞이고 …」 |
| 관객 상세 상태 코드·제목·토큰 없음 | e2e 「있는 공지는 200이고 제목에 공지 제목 …」·「HOST 공지도 관객 주소로 열린다」·「숨긴 공지는 404」·「없는 공지는 404」·「숫자가 아닌 id는 백엔드를 부르지 않고 404」·「GA-2가 5xx면 500」, api 「숨긴 공지·없는 공지는 404 Notice_404_1」 |
| 본문 sanitize·빈 본문 | 규칙 「스크립트·이벤트 속성·javascript: 링크를 지우고 …」·「빈 문자열·공백만·sanitize 뒤 빈 본문 → null」, 훅 「본문은 sanitize한 html로 …」, e2e 「상세 본문은 sanitize되어 그려진다 …」 |
| 호스팅 상세: 서버 조회 없음·공용 404 | 훅 「숨김·없는 공지(Notice_404_1)는 공용 404 + 공지 목록으로」·「숫자가 아닌 id는 GA-2를 부르지 않고 공용 404」·「GA-2가 5xx면 다시 시도」, e2e 「숨긴 공지는 공용 404 + 공지 목록으로(클라이언트 판정이라 200)」·「비로그인이면 로그인으로 …」 |
| 배너 한 줄·닫기·기억·실패 | 훅 「관객: 상시 배너 한 줄 …」·「호스팅 센터: 닫으면 다음 배너(HOST)가 …」·「닫은 배너는 새로 열어도(새 캐시) 다시 뜨지 않고 …」·「응답을 받은 뒤 종료 시각이 지나면 …」·「GA-3이 실패하면 배너 없이 …(meta.silent)」·「배너 뷰: [닫기]를 누르면 사라진다」, 규칙 배너 종료 it.each 5행·닫기 기록 4건 |

**결정**
- Phase 번호 P9c(P9b 뒤 — 알림의 형제). 트랙은 공통: 코드는 `features/shared/notice`(S9), audience ↔ hosting import 금지를 지킨다
- 관객 목록은 `(app)`(무한 목록은 프리페치하지 않는다 — 공연 리스트와 같다), 관객 상세는 `(public)` 서버 조회(공유 링크·404 상태 코드). 호스팅은 서버 조회 없음
- 키: `['notices','list',audience,{size}]`·`['notices','detail',id]`(상세는 `audience`와 상관없이 같은 값이라 키에 넣지 않음)·`['notices','banners',audience]`

**문서와 다르게 한 것 / Claude 판단**(근거 문서 없음 — 되돌리는 법 같이)
1. **배너 닫기를 이 브라우저에 기억한다** — `localStorage` `dd:noticeBannerDismissed`에 닫은 공지 id(최근 50개). 서버에 닫기 API가 없고, 기억하지 않으면 페이지를 옮길 때마다 다시 뜬다. 새 공지(새 id)는 다시 뜬다. 관객·호스팅이 같은 기록이라 한쪽에서 닫으면 다른 쪽도 닫힌다. 저장소가 막히면 탭 메모리만. 되돌리기: `banner-dismissal.ts`를 모듈 메모리만 쓰게(또는 `sessionStorage`)
2. **배너는 한 줄 = 첫 배너 하나만**, 닫으면 다음 배너. Q44 기본안 "상단 배너 한 줄"을 "동시에 하나"로 읽었다. 되돌리기: `useNoticeBanner`가 `live` 전체를 돌려주게
3. **배너 조회 `staleTime` 1분** — 셸에 붙으면 이동마다 다시 마운트돼 GA-3을 매번 부르게 된다. 끝난 배너는 FE가 `bannerEndAt`(분 단위, 종료 미포함)으로 바로 뺀다. 되돌리기: `NOTICE_BANNERS_STALE_MS` 제거
4. **배너를 셸에 아직 붙이지 않았다** — 관객·호스팅 셸이 빈 자리(P4s-V)라 L은 훅과 최소 `NoticeBannerView`까지. 그래서 e2e가 아니라 훅·뷰 테스트로만 본다. 되돌리기: `(audience)/layout.tsx`·`hosting/layout.tsx`에 `<NoticeBannerView audience=…/>`
5. **경로** `/notices`·`/notices/[id]`·`/hosting/notices`·`/hosting/notices/[id]` — 문서에 경로가 없었다(햄버거 "서비스 업데이트 노트"(Q4)가 목적지 후보). 되돌리기: `notice-rules.ts` `noticeListHref` + 라우트 폴더
6. **본문 sanitize는 섹션 뷰어 허용 목록 그대로**(`sanitizeSectionHtml`) — 백엔드도 공지에 v2 리치 에디터 기준을 쓴다. 공지 본문은 언제나 HTML(마크다운 경로 없음). 되돌리기: `renderNoticeHtml`
7. **화면 문구 잠정**: "공지사항", "아직 공지사항이 없어요", "공지를 찾을 수 없어요", [공지 목록], "내용이 없어요", "수정 {updatedAt}"(고친 공지 표시 — `createdAt ≠ updatedAt`), "고정" — V에서 디자인 문구로. 되돌리기: 각 뷰
8. ~~`pnpm check:contract`에 공지 GET을 넣지 않았다~~ → 2026-10-31 운영 배포를 확인하고 GA-1·GA-3·GA-2(공지가 있을 때만)를 넣었다(`scripts/check-contract.mjs`, 통과)

**남음**: V 전부(목록·상세·배너 화면, 셸에 배너 붙이기 — P4s-V 뒤, 햄버거 "서비스 업데이트 노트" 연결(Q4), 본문 타이포), QA 시나리오(V 때 — 화면이 최소 마크업이라 캡처할 것이 없다), storyboard 144행의 "plan §7 범위 밖·미정" 문구 갱신(다른 작업이 storyboard를 고치는 중이라 손대지 않음)
**검사**(2026-10-31, `NEXT_PUBLIC_KAKAO_JS_KEY=e2e-placeholder`, 작업 트리 전체): typecheck · lint · prettier · test(2206) · test:stories(193) · build · e2e(364 — 새 22 = `notices.spec` 11건 ×2) 통과. e2e 출력의 `server_query.failed` 500은 의도한 에러 시나리오
**문서 반영**: plan(개요 Phase 수 26·남은 19, §0, §2 L 레인, §3 S9, §4 P9c 새 절·P4s 배너 문장, §5·§6 표, §7 공지 절 닫음), README(Phase 수, 범위 문단), api-contract §5 서비스 공지(P9c-L 소스 확인), patterns §24(P9c 3행), directory-structure(라우트·features/shared/notice·api/notice·mock), design-requests Q44(P9c 안내 한 줄)

## P4s-L — 레이아웃 셸: 셸 메뉴 (로직)

**상태**: done (2026-10-31, 커밋 전) — 마지막 L. V 전부 남음(셸 레이아웃·헤더·햄버거·상단 바·드로어 — 디자인 대기)
**변경**: 새 `features/shared/shell/model/` — `shell-menu.ts`(순수: `shellLink(key, loggedIn)`·`shellHostRow(me | null)`·`shellMenu(me | null)`, 상수 `SHELL_HOST_MAX`(10)·`SHELL_HOSTS_EMPTY_TEXT`·`SHELL_HOSTS_MORE_HREF`), `useShellMenu.ts`(훅). `LoginRequiredLink.tsx`의 `useLoginHref`를 내보냄(셸 [로그인]이 재사용). 스토리 문구 "호스팅 센터" → "공연준비"(`Tooltip`·`Header`·`NotFoundView`·`ForbiddenView` 스토리 — 호스팅 쪽 행동 문구는 P10a의 `HOSTING_ACCESS_BACK.label` "공연준비 홈으로"에 맞춤). 새 e2e `e2e/shell.spec.ts`. 레이아웃 파일(`(audience)/layout.tsx`·`hosting/layout.tsx`)은 손대지 않았다 — 메뉴를 그릴 셸이 V라 마운트할 곳이 없다

**백엔드 소스**: dev `d89d4f9`(로컬 클론 `dev-latest`, `git show`·`git grep`). GM-1 `V2MeResponse`(`V2MyPageResponses.kt`) — `hosts: List<V2MeHostResponse>`(hostId·name?·profileImageUrl?·myRole), `hostCount: Long`. `V2MeUseCase.MAX_HOST_SUMMARY = 10`. `V2MyPageHostQuery.findMyHosts` — 활성 소속(`hostUser.active`)만, 합류 최신순(`hostUser.createdAt desc, id desc`) limit 10, `countMyHosts` — 같은 조건의 전체 수. DTO 설명: hosts가 비면 "아직 두둥에서 호스트가 없어요.", hostCount가 더 많으면 GH-1(`/api/v2/me/hosts`)로 전체. FE 스키마(`src/api/me/schema.ts`)와 같다 — 코드 변경 없음

**훅이 돌려주는 것**
- `useShellMenu()` → `{status:'pending'}` | `{status:'error', retry}` | `{status:'ready', menu, hasUnread, refreshBell, logout}`
  - `menu`(= `shellMenu`) — 공통 `bell`·`shortcuts`(공연 둘러보기 `/events` · 공연 준비 `/hosting`)·`items`·`hostRow{hosts[{hostId,name,profileImageUrl,myRole,href:/hosts/{id}}], emptyText, more{count,href}}`·`create`(새 호스트 만들기 · 새 공연 만들기). `kind:'session'`이면 `profile{name,email,profileImageUrl,edit(/mypage)}`, `kind:'anonymous'`면 `login`(지금 주소로 돌아오는 `/login?redirect=…`)
  - 항목 하나 = `{key, label, href, to, viaLogin}` — 익명의 보호 항목은 `href = /login?redirect=<to>`, `viaLogin: true`
  - `logout` = `useLogout()` 그대로(로그인일 때만), `hasUnread`·`refreshBell` = `useNotificationBell()`(익명이면 GN-2 없음)

**이미 있던 것(다시 만들지 않음)**: 세션 4상태 `useSession`·게이트 `LoginGate`(P4a), `loginHref`·`safeRedirect`·`useKakaoLogin`(redirect 보관)·`useKakaoCallback`(복귀)(P4b-L), 벨 `useNotificationBell`(P9b-L S7), 로그아웃 `useLogout`(P4a), 공지 배너 `useNoticeBanner`(P9c-L — 셸에 붙이는 것은 P9c-V). 비로그인 `/hosting/**` → 로그인은 e2e `hosting.spec`(P10a)·`hosting-event.spec`(P11)·`hosting-host.spec`(P10b), "세션 확정 전 children 쿼리 0"은 `LoginGate.test`(P4a)가 이미 본다 — P4s-L은 라우트에서 "GM-1 말고 /api 없음"만 더했다

**완료 기준 L ↔ 테스트**

| 기준 | 테스트 |
|---|---|
| MSW 시나리오 | `shell-menu.test` 22건, `useShellMenu.test` 10건, e2e `shell.spec` 5건(×2 프로젝트) |
| 햄버거·아바타 드롭다운이 같은 목록 | 훅 「햄버거와 아바타 드롭다운이 같은 메뉴를 받는다 — GM-1은 한 번만 나간다」, 규칙 「로그인: 프로필 · 벨 · …」·「비로그인: [로그인] · 벨 · …」 |
| 호스트 줄 0 · ≤10 · >10 | 규칙 it.each 5행(0/0 · 1/1 · 10/10 · 10/11 · 10/37)·「서버가 10개보다 많이 줘도 …」·「익명은 빈 줄 + 빈 문구」, 훅 「호스트 줄: GM-1 hosts 10개 + hostCount 37 → …」 |
| 미로그인 항목 → 로그인 → 복귀 | 규칙 it.each 9행(항목별 로그인/익명 주소), 훅 「미로그인 항목 → 로그인 → 그 항목으로 복귀」 it.each 4행(bell·orders·hosting·newEvent — `useKakaoLogin` 보관 → `useKakaoCallback` replace), e2e 「벨(/login?redirect=/mypage/notifications)로 로그인하면 알림함으로 돌아온다」·「"공연 준비"로 로그인하면 공연준비 홈으로 돌아온다」 |
| 비로그인 `/hosting/**` · 확정 전 쿼리 없음 | `LoginGate.test`(P4a) 「세션 확인 중에는 스켈레톤 …」·「비로그인 … children은 그리지 않는다」, e2e `shell.spec` 「/hosting · /hosting/new/events · /hosting/events/140/dashboard: 로그인으로 가고, GM-1 말고는 /api를 부르지 않는다」 + 기존 P10a·P11·P10b e2e |
| 문구 "공연준비" · Q4 | 규칙 「화면 문구에 "호스팅 센터"가 없고 업데이트 노트·AD 항목이 없다(Q4)」 |

**결정**
- 위치 `features/shared/shell/model/` — plan 기본은 `features/audience/shell/model/`이었지만 호스팅 모바일 드로어(벨 포함, tech-decisions §3)와 호스팅 PC 아바타 드롭다운이 같은 메뉴를 쓰고 audience ↔ hosting import가 eslint로 막혀 있어 처음부터 shared에 뒀다(plan P4s L 범위에 기록)
- 브레이크포인트는 그대로(`desktop: 1024` — Q38 닫힘). L에 폭 분기가 없다

**문서와 다르게 한 것 / Claude 판단**(근거 문서 없음 — 되돌리는 법 같이)
1. **미로그인 항목은 GUI `331:11679`대로 주문내역 · 관심 호스트만** — plan 목록의 티켓 · 지난 공연 아카이빙 · 로그아웃은 로그인 메뉴에만 둔다. 되돌리기: `shellMenu`의 `items` 익명 분기
2. **"더 보기"는 공연준비 홈 호스트 탭 `/hosting?tab=hosts`** — plan "공연준비 홈으로"와 백엔드 DTO 설명(GH-1 전체 목록)을 합쳐 호스트 탭으로 읽었다. P10a `HOSTING_HOME_HOSTS_HREF`와 같은 값이지만 shared가 hosting을 import할 수 없어 상수를 따로 뒀다. 되돌리기: `SHELL_HOSTS_MORE_HREF = '/hosting'`
3. **호스트 줄 항목은 호스트 홈 `/hosts/{id}`로** — 문서에 목적지가 없다. P10a 호스트 카드(`myHostHref`)와 같게(설정·멤버 입구가 거기 있다). 되돌리기: `shellHostRow`의 `href`
4. **미로그인도 호스트 줄에 "아직 두둥에서 호스트가 없어요."** — GUI `331:11679`에 그 문구가 있다. 되돌리기: `shellHostRow(null)`이 `emptyText: null`
5. **항목 문구 잠정**: "알림"(벨 접근 이름), "프로필 편집"(아바타 연필 → `/mypage`), "티켓", "주문내역", "관심 호스트", "지난 공연 아카이빙", "공연 둘러보기", "공연 준비"(와이어 `128:2875` 바로가기 — PC 상단 바 글자 메뉴 "공연 준비하기"는 V가 바꿔 그린다), "새 호스트 만들기", "새 공연 만들기", "로그인". 되돌리기: `shell-menu.ts` `LINKS`
6. **프로필 편집 = `/mypage`** — P9 마이페이지가 프로필 편집을 겸한다(directory-structure). 되돌리기: `LINKS.profile.to`
7. **[로그인]은 지금 주소로 돌아온다**(`useLoginHref` 재사용 — 서버·하이드레이션 때는 `/login`, 렌더 때 주소를 읽는다). 햄버거·드롭다운은 열 때 다시 그려지므로 클라이언트 이동 뒤에도 맞다. 되돌리기: `useShellMenu`에서 `login.href` 덮어쓰기를 빼면 `/login`
8. **세션 실패(`error`)는 메뉴 없이 `retry`만** — 공개 화면의 셸은 화면을 막지 않는다(게이트는 보호 화면만 전체 재시도). 되돌리기: `useShellMenu`가 error를 anonymous처럼
9. **스토리 문구를 "공연준비"로 바꿨다**(V 스토리지만 "화면 문구에 호스팅 센터가 남지 않음" 기준 — 코드 주석·테스트 이름의 "호스팅 센터"는 화면 문구가 아니라 그대로). 되돌리기: 네 스토리 파일

**남음 / 위험**
- **약관 표시 의무 — v2 계획에 위치 없음(위험)** 그대로: 약관 제3조③ "서비스 첫 화면" 중개자 지위 표시(legal-copy A-3). 셸 V에 푸터가 없고 자리를 정하지 않았다 — 만들지 않았다
- V 전부: 관객 셸(모바일 헤더 + 햄버거 / PC 상단 바 + 아바타 드롭다운), 호스팅 셸(상단 바 58 · 드로어 · 3단 슬롯), 404·에러 화면, 말풍선 툴팁, 공지 배너 마운트(P9c-V), 하이드레이션 경고 0, QA `pnpm qa shell` 캡처, 바텀시트 iOS 실기기(P2에서 넘어옴)
- Q17(호스팅 모바일 헤더 로고형/제목형)은 V — 메뉴 데이터는 어느 쪽이든 같다

**검사**(2026-10-31, `NEXT_PUBLIC_KAKAO_JS_KEY=e2e-placeholder`, 작업 트리 전체): typecheck · lint · prettier · test(2238) · test:stories(193) · build · e2e(374 — 새 10 = `shell.spec` 5건 ×2) 통과. e2e 출력의 `server_query.failed` 500은 의도한 에러 시나리오
**문서 반영**: plan(개요 진행 현황 — 남은 L 없음, P4s L 범위 위치·끝남 표시, L 완료 기준 5칸, §5 첫 문단), README(문서 지도 plan 행), directory-structure(`features/shared/shell`, hosting/shell은 V), patterns §21(셸 메뉴의 벨·항목 주소)

## P4s-V — 레이아웃 셸: 관객 · 호스팅 (뷰)

**상태**: done (2026-11-01, PR 대기) — V 레인 첫 번째. 스킬 `gui-implement` 첫 적용. 남은 것: iOS Safari 실기기(SHELL-7 수동)
**근거(gui-screens §0)**: 호스팅 PC 셸 = GUI Ready(`712:1646` 안 `Top bar_Host` `712:1648` — DS `538:4262`, 3단 폭 `712:1646`·`669:2972`·`680:672`·`669:2350`·`727:23210`), 아바타 ▾ 펼침 = DS `My` `585:752`(GUI에 놓인 곳 없음). 호스팅 공연 밖·모바일 = 와이어 `128:2875` + DS `host title` `619:2116`. 관객 = 와이어 `128:738`·`128:2875`·`128:2931`·`626:19888`·`640:17991`·`128:2772`
**변경**
- `src/ui` 새 컴포넌트(스토리 포함): `TopBar`(+`TopBarIconButton`·`TopBarIconLink`, `plainNav`) — DS `Top bar_Host` / `AccountMenu`(+`AccountMenuTrigger`, Radix DropdownMenu) — DS `My` / `Drawer`(vaul `direction=left`, 전체 화면, 뒤로가기로 닫힘) — 와이어 햄버거, DS 후보
- `src/ui` 고친 것: `breakpoints`(안 쓰이던 `wide` → `desktopS 1280`·`desktopL 1440` — 우측 패널 폭 구간용, 모바일↔PC 경계는 `desktop 1024` 하나 그대로), `tokens.shadow.drop2`(DS 이펙트 `drop shadow2`), `Container` 1440 미디어를 `media.desktopL`로, `Tooltip`에 `updatePositionStrategy`(드로어처럼 transform으로 들어오는 면 안에서 늘 열어 둘 때)
- `features/shared/shell/`: `ShellMenuButton`(햄버거 — 드로어 모듈은 누를 때 `import()`), `ShellDrawer`(`openShellDrawer` + 본문), `ShellParts`(`ShellBell`·`ShellAccountMenu`·`ShellRetry`·`SHELL_LINK_ICON`)
- `features/audience/shell/`: `AudienceShell`(모바일 로고 헤더 ☰·로고·검색·티켓 / PC 상단 바 검색 + [로그인]·아바타 ▾), `AudienceSubHeader`(하위 화면 뒤로가기 + 제목 — 있으면 로고 헤더가 CSS `:has`로 숨는다), `AudienceErrorView`
- `features/hosting/shell/`: `HostingShell`(PC `Top bar_Host` 벨 + 아바타 ▾ / 모바일 `host title` + 드로어, 공연 밖 본문 = `container`), `EventScopeFrame`(`[data-event-scope]` 3단 틀 — 사이드바 268 자리 + 가운데) · `EventPanelLayout`(우측 일정 패널 286/335/388 자리, 등록 후 대시보드만)
- `features/shared/auth/LoginGate`·`protected-area`: 하이드레이션 중에는 늘 스켈레톤, 스켈레톤에 보호 영역 표시(아래 "빌드에서만 …")
- 라우트: `(audience)/layout.tsx` 셸, `(audience)/not-found.tsx`·`error.tsx`(셸 안), 루트 `not-found.tsx`(없는 주소 — 관객 셸을 직접 두름), `hosting/layout.tsx`(게이트 안 셸). 하위 화면 헤더를 단 페이지 5개: `/orders`·`/mypage`·`/mypage/following`·`/mypage/archive`·`/mypage/notifications`
- L 화면 마크업 최소 수정: `EventScopeView`(사이드바 마크업을 `EventScopeFrame` 슬롯으로), `EventDashboardView`(등록 후만 `EventPanelLayout`)
- QA `qa/scenarios/shell.qa.ts`(SHELL-1~7), e2e `event-detail.spec` 404 기대 문구(Next 기본 → 셸 공용 404)
- 스킬 `gui-implement`: "단계마다 — 실제 화면 ↔ Figma 확인과 추론 점검"(ego-browser)·"디자인 없음 코멘트" 절(사용자 지시 2026-10-31)

**완료 기준 V ↔ 확인**

| 기준 | 확인 |
|---|---|
| 관객 1024 미만 헤더 + 햄버거 / 이상 상단 바 + 아바타 ▾, 404·에러가 셸 안 | SHELL-3·5·6, ego-browser 390·1024·1440. 하이드레이션 경고: 빌드 콘솔에 오류 0(SHELL 단계 + 디버그 런) |
| 로그인 전 PC [로그인] | SHELL-3 |
| 호스트 줄 0 · 10 · 10 초과 | SHELL-4(`mockApi.use`로 GM-1 hosts 0/0 · 10/10 · 10/13) |
| 호스팅 1024 이상 상단 바(벨) / 미만 헤더 + 드로어, 공연 밖 최대 1280 | SHELL-1(1440·1280·1133·1024·1023 — 패널 x·폭 `1052/388 · 945/335 · 847/286 · 738/286`), SHELL-2(여백 80·40, 모바일 드로어 벨) |
| "공연 둘러보기 ↗" · "공연 준비 ↗", "호스팅 센터" 없음 | SHELL-2·3 |
| 캡처 | `qa/reports/shell/<시각>/`(커밋 안 함) |
| 셸이 서버 조회 안 함, (public) 404 | SHELL-6(`/no-such-page`·`/events/99999` 크롤러 404) |
| iOS 실기기 | SHELL-7 수동 — 사용자 |

**ego-browser 확인(스킬 "단계마다")에서 고친 것**: 우측 패널 선이 내용 높이까지만(→ 가운데 `<main>` flex 1), 아바타 ▾ 줄 간격 36 → 32(DS `My` 줄 20), 드로어 말풍선 안 보임(`DrawerLink`가 Tooltip의 ref·props를 안 넘김 + 드로어 transform → `updatePositionStrategy="always"`), 드로어 항목 간격 64 → 40(와이어)

**빌드에서만 보호 화면이 게이트 스켈레톤에서 멈추던 문제(고침 — `LoginGate`)**
- 증상: `next build` 산출물에서 `/orders`·`/orders/<id>`·`/mypage`·체크아웃 등 게이트 안 화면이 가끔(타이밍) "로그인 확인 중"에서 멈춤. GM-1·GN-2는 200, 본문 쿼리는 안 나감. `next dev`에서는 안 남. e2e `mypage.spec`·`hosting-guests` 크리티컬 패스 실패로 드러남
- 원인: 셸(게이트 밖)이 `useShellMenu` → GM-1을 먼저 받아 둔다. 게이트 경계가 나중에 하이드레이션될 때 캐시에 이미 세션이 있으면 `GateContent`가 바로 children을 그려 **서버 HTML(늘 스켈레톤 — 서버는 GM-1을 부르지 않는다)과 어긋난다** → React 파이버로 보면 게이트 `AsyncBoundary`의 Suspense가 dehydrated로 남는다(서버 HTML은 모든 경계를 `$RC`로 끝냈다). 셸이 없을 때는 게이트가 하이드레이션된 뒤에야 GM-1이 나가 늘 맞았다
- 처리: `GateContent`가 하이드레이션 중에는 데이터와 상관없이 스켈레톤(`useSyncExternalStore` 서버 스냅숏 false), 하이드레이션 뒤에 children. 클라이언트 이동에서는 처음부터 children. 추적 중 넣었던 셸 머리 형제 Suspense는 원인이 아니어서 뺐다. 게이트 바로 위 화면 58건(mypage·hosting-guests·checkout·tickets) + 전체 e2e로 확인
- 재현: `hydrated &&`를 빼고 `pnpm build` → e2e `mypage.spec` 「남의(없는) 주문 주소는 공용 404 안내」(타이밍이라 여러 번)

**같은 이유로 생긴 두 번째 문제(고침 — `protected-area`)**: 정지·탈퇴 계정 토큰(재발급 `USER_403_1`)으로 보호 화면에 오면 `/login/expired`가 아니라 `/login`으로 갔다(e2e `auth.spec` 「정지·탈퇴 계정의 토큰 …」). 셸의 GM-1이 게이트 effect(`useProtectedArea`)보다 먼저 세션 상실을 내서 `isInProtectedArea()`가 false였다. 게이트 스켈레톤에 `data-protected-area`를 달고(서버 HTML에도 있다) `isInProtectedArea()`가 그 표시도 본다

**셸 때문에 바뀐 테스트 기대값**: e2e `auth.spec`(GM-1을 정확한 경로로 셈) · `hosting.spec`(셸 벨 GN-2 뺌) · `home.spec`·`event-list.spec`("공연 둘러보기" 링크를 `main` 안으로 — 셸 상단 바에도 같은 링크) · `event-detail.spec`(404 문구) · QA `auth-gate`(GM-1 셈, [다시 시도]를 게이트 alert 안으로). **QA `auth-gate` AUTH 공연홈 시나리오는 셸 전부터 깨져 있다**(제목 "장르"가 지금 L 공연홈에 없다) — 그 시나리오의 "공개 화면에서 GM-1 0번"은 셸이 모든 화면에서 세션을 읽는 P4s 설계와도 맞지 않아 고치지 않고 남김(P5a-V에서 시나리오를 다시 쓸 때)

**결정**(사용자 2026-10-31): 매핑 표대로 / 햄버거는 `src/ui` `Drawer` 신설 / Q17 로고형 + 벨은 드로어 안 / DS 14:26Z 변경은 별도 PR / 관객 PC 메뉴 둘 다 검정(`plainNav`) / 벨 안 읽음 빨간 점 유지 / 호스팅 상단 바 로고 → `/` / 관객 PC 벨은 와이어대로 없음 + 디자이너 질문(design-requests Q54)

**문서·Figma와 다르게 한 것 / Claude 판단**(근거 없음 — 되돌리는 법 같이)
1. 토큰 반올림 — `My` 패딩 20 → `space[4]` 16, 아이콘–글자 14 → 12, 상단 바 오른쪽 간격 20 → 16, 이름–▾ 0 → 8. 아이콘 20은 24 SVG를 CSS로 줄임(코드에 20 크기 없음). 되돌리기: `AccountMenu.css.ts`·`TopBar.css.ts`
2. 상태 모양(Figma에 없음): 아바타 ▾·아이콘 hover와 열림 배경, 메뉴 항목 하이라이트 = `surface.container`. 되돌리기: 같은 파일 `selectors`
3. 관객 검색 아이콘(모바일·PC) → `/events`, 티켓 아이콘 → `/tickets`(빨간 점은 데이터가 없어 안 그림 — 와이어에는 있음). 되돌리기: `AudienceShell`
4. 드로어 아이콘: 새 호스트·새 공연 = DS `add`(와이어 사람+·음표+는 DS에 없음), 바로가기 ↗ = DS `diagonal`(와이어 검정 원은 안 그림), "N개 더 보기" 원 = `more`. 되돌리기: `SHELL_LINK_ICON`·`ShellDrawer`
5. 드로어 글자·크기를 가까운 토큰으로: 프로필 Avatar 60·`headingMd2Emphasized`/`labelMd`, 항목 `headingMd2`(줄 40), 바로가기 `headingMdEmphasized`. 와이어 회색 상자(호스트 없음)는 그리지 않고 문구만(design-workflow §3)
6. 미로그인 드로어는 L(GUI `331:11679`)대로 주문내역 · 관심 호스트만 — 와이어 `128:2931`에는 지난 공연 아카이빙도 있다(Figma 코멘트로 물음)
7. 하위 화면 헤더를 단 화면 5개(위)와 제목(메뉴 문구, `/mypage`는 "마이페이지"), 헤더 제목은 `div`(페이지 h1과 중복 방지), 뒤로가기는 기록이 있으면 back · 없으면 `/`. 보호 화면이라 게이트가 끝난 뒤에 나타난다(그 전에는 로고 헤더). 되돌리기: 각 `page.tsx`·`AudienceSubHeader`
8. 셸 메뉴 조회 실패 "메뉴를 불러오지 못했어요." + [다시 시도], 확인 중 "불러오는 중", 에러 화면 "화면을 불러오지 못했어요 / 잠시 후 다시 시도해 주세요." — 문구 근거 없음
9. 모바일(1024 미만) 최대 폭은 두지 않음(Q39 2번 답 전 — 화면 끝까지), 상단 바는 1920 이상에서도 끝까지(대시보드 1920 프레임대로 — 공연준비 홈 1920 예시와 다름, Figma 코멘트)
10. 하위 화면 헤더 숨김을 CSS `:has()`로 — 서버·클라이언트 같은 DOM. `:has` 없는 오래된 웹뷰(Chrome 105 미만)에서는 로고 헤더와 하위 헤더가 같이 보인다. 되돌리기: 헤더 변형을 라우트 그룹으로 나누기
11. 드로어 모듈 지연 로드(`import()`) — 셸 첫 번들을 가볍게(위 빌드 문제 추적 중 넣었고 그대로 둠)
12. e2e 기대값: `auth.spec` GM-1 세기를 정확한 경로로, `hosting.spec` 공연준비 홈 호출에서 셸 벨 GN-2를 뺌 — 셸이 벨을 부르기 시작해서

**Figma 코멘트**(`[개발 · 디자인 없음]`, 기록부 `2026-10-31-impl`, @멘션 안 걸림): DS `538:4262` Top bar_Host 상태·로고 목적지 / DS `585:752` My 상태·호스트 0·초과 / 와이어 `626:19888` 관객 PC 벨·활성 표시 / 와이어 `128:2875` 호스트 많을 때·로딩/실패·DS에 없는 아이콘 / 와이어 `128:2931` 미로그인 아카이빙 / 와이어 `128:738` 티켓 빨간 점·검색 목적지 / GUI `712:2427` 1024 미만 최대 폭·1920 이상 상단 바. "커스텀인데 DS로 가능"(`FIGMA-CUSTOM:`) 줄은 없다

**범위 밖(고치지 않음)**: 공연 사이드바 본문(검정 면·공연 카드·`사이드바 메뉴`) P11-V, 일정 패널 본문 P13a-V, 모바일 공연 어드민 메뉴(Q37) P11-V, 서비스 공지 배너 P9c-V, 페이지 본문(L 최소 마크업), mock 호스트 이미지 주소가 안 열림(목 데이터)

**스킬 절차에서 막히거나 어색했던 곳(보고 — 고치지 않음)**
- `ds_diff.py diff --out <dir>`이 폴더를 만들지 않아 실패한다(먼저 `mkdir -p`)
- `design-system.md` 머리의 동기화 기준 버전 시각(13:25Z)과 버전 API 시각(13:45:22Z)이 다르다
- `figma_nodes.py shot`이 gui·wire만 받아 DS 컴포넌트 PNG(`My`·`host title`)는 REST로 따로 받았다 — `ds` 대상이 있으면 좋다
- ③ 매핑 표의 대상이 "Ready 프레임 안 노드"뿐인데, 셸처럼 GUI에 펼친 상태가 없는 DS 컴포넌트(`My`)를 어디에 적는지 없다
- `comment.py`에 답글 기능이 없어, 이미 열린 디자이너 코멘트(`669:2109` "이정도 정의 충분한지")에 잇지 못하고 새 코멘트를 달았다
- ④ 뒤 dev:mock을 `127.0.0.1`로 열면 Next dev 리소스가 막혀 하이드레이션이 안 된다 — `localhost`로 연다(단계마다 1에 적을 만함)

## 2026-10-31 재발급 429를 세션 상실로 보던 버그 (`fix/refresh-429`)

**변경**: `src/api/auth-handlers.ts` `refreshOnce` — 재발급 4xx 중 429·408(`TRANSIENT_4XX`)은 `RefreshRejected`가 아니라 일시 오류로 그 에러를 그대로 던진다(5xx·네트워크와 같은 길: 세션 유지, `onSessionLost` 없음, 상실 1회 플래그 그대로, 원 요청은 재발급 응답의 에러로 실패). 원인: 백엔드 `ThrottlingInterceptor`가 재발급에도 걸리고 재발급은 유효한 액세스 토큰 없이 나가 IP 버킷(기본 분당 60)을 쓴다 — 공유 NAT(공연장 Wi-Fi)에서 리프레시 토큰이 살아 있는데 `/login/expired`로 튕기고 다른 탭도 따라 나갔다(dev `fe423ed` `ThrottlingWebConfigure`·`application.yml`로 확인). 테스트 `auth-handlers.test` 5건 추가(429 실제 `authApi`·408 HTML·429 뒤 다음 401에서 다시 재발급해 성공·대조 401/403은 상실). 문서: tech-decisions §4 재발급 결과 판정·요약 표, api-contract §9 재발급 행, patterns §5-1, backend-questions B21
**Claude 판단**(되돌리는 법 같이)
1. **408도 일시 오류** — 백엔드는 408을 내지 않지만 앞단(ALB·nginx)이 요청 본문을 다 받기 전에 끊으면 낸다. 429와 같이 토큰을 보기 전의 응답이라 세션에 대해 아무것도 말하지 않는다. 되돌리기: `TRANSIENT_4XX`에서 408을 뺀다
2. **429를 자동 재시도하지 않는다** — 쿼리 기본 retry(5xx·네트워크만)에 넣지 않았다. 제한에 걸린 IP에서 다시 두드리면 버킷만 더 빈다. `Retry-After`도 백엔드가 주지 않는다. 사용자는 전역 에러 처리(토스트·에러 화면 재시도)로 다시 시도한다. 되돌리기: `query-client.ts` `shouldRetry`
3. B21 번호 — B20은 답을 받아 지운 번호라(backend-questions 머리말) 다음 번호를 썼다
**검사**(2026-10-31, `NEXT_PUBLIC_KAKAO_JS_KEY=e2e-placeholder`): typecheck · lint · prettier · test(2243) · build · e2e `auth.spec`·`auth-bfcache.spec`(32) 통과. 수정을 빼면 새 테스트 3건(429·408·429 뒤 재발급)이 실패하는 것을 확인했다

## 계약 대조 수정(2026-10-31)

서버(백엔드 `dev-latest` `fe423ed4`)와 프론트의 계약 대조에서 확인된 항목을 고치고 사용자 결정 둘을 반영했다. 항목마다 소스를 다시 보고 고쳤다. 브랜치 `fix/contract-audit-1031`. 리프레시 429(`src/api/auth-handlers.ts`, tech-decisions §4·api-contract §9의 "4xx = 세션 상실")는 다른 브랜치 몫이라 건드리지 않았다.

**사용자 결정**
- **가입 전화번호 = `010-1234-1234`**: `register-form.ts` `PHONE_PATTERN`·`formatPhoneInput`(숫자만 남겨 하이픈 자동, `+82 10-…` → `010-…`, 11자리에서 자름), 모양이 틀리면 칸 오류 `phoneFormat`(문구 잠정 `PHONE_FORMAT_MESSAGE`). 서버 `PhoneNumberVo`는 검사 없이 저장하고 꺼낼 때 `USER_400_2`라서다. 같은 사용자 전화 필드에 쓰는 다른 v2 입력은 없다(PM-2는 이름·이미지, 호스트·공연 연락처는 `PhoneNumberVo`가 아니다 — 규칙 그대로). plan P4b, backend-questions B22
- **SUPER_ADMIN 허용**: GM-1 `V2MeResponse`·JWT 어디에도 계정 역할이 없다. 대신 G+ 검사(`HostQualification.GUEST` → `Host.validateActiveHostUser`)는 활성 멤버가 아니면 403이고 건너뛰는 길은 `SuperAdminBypass`뿐, `myRole`은 `Host.getActiveRoleOf`(활성 멤버 아니면 null)라 **"G+ 조회 성공 + `myRole: null`" = SUPER_ADMIN**이 서버 의미로 안전하다. `can.ts`에 `ActorRole`(`HostRole | 'SUPER_ADMIN'`)·`superAdminOrRole`, `useEventScope().role`(GE-3), `useHostMembers`(GH-6 + viewer), `useHostSettings`(GH-3 viewer + **GH-6을 함께 읽음**). patterns §22, api-contract §2, plan P10a

**고친 것 — 코드**
- 거절(PR-4) 뒤에도 T-1·GP-5 무효화(`guest-cache.ts` 플래그 `stockChanged` → `ticketAvailabilityChanged`) — 서버가 잔여·매진·구매 가능·T-1 잠금에서 승인 대기 수량을 뺀다
- QR 스캔 `ENTERED` 뒤 GI-1·GI-2·GD-1도 무효화(`qr-cache.ts` `invalidateAfterScan(qc, id, result)`)
- 선물 반환 `Gift_400_8` → 목록 다시 읽기 + `gone`(`gift-errors.ts`, 문구 잠정)
- 셀프 체크인 `Event_400_5` 문구를 "지금은 셀프 체크인을 할 수 없는 공연이에요"로(준비중에도 온다)
- PE-8 `Event_400_15`인데 다시 읽은 GE-3이 등록 뒤면 `Event_400_8` 문구(`checklist.ts` `registerErrorMessageOf`, `useEventDashboard`가 코드를 들고 있다)
- `me/schema.ts` 대표 공연 `startAt`·`endAt`, 관람 공연 `startAt` → `kstDateTime.nullable()`. 닉네임 공백 판정 `NOT_BLANK`를 서버 `\p{javaWhitespace}`와 같게(전각 공백·U+001C 등도 막는다), PM-2 400 `BAD_REQUEST` → 닉네임 칸 오류
- 낡은 주석: `useLogout`(로그아웃은 permitAll, 항상 200 + 쿠키 삭제), `errors.ts` `isForbidden`(`AUTH_403_1`·`AUTH_403_2`·`AUTH_403_3`·`USER_403_1`도 403), `order/mutations.ts` PR-3 순서(`Order_404_1` 먼저, `Order_400_13`은 1인 제한 뒤), `profile.ts`
- 거절·승인 후 취소 매핑에서 서버가 내지 않는 `Order_400_3`·`Event_400_6`을 뺐다(`validCanRefuse`·`validCanCancel` — 시작 시각은 `Order_400_9`가 먼저 막는다)

**고친 것 — mock(테스트가 불가능한 경로를 증명하지 않게)**
- GH-14 순서 = id 내림차순(`Sort.by(DESC, "id")`)
- O-4 `cancelBlockCode` = 지운 공연 `Event_404_1` → 상태 `Order_400_5` → OPEN 아님 `Event_400_5` → 시작 후 `Order_400_9` → `Order_400_24`
- O-3·O-4 옵션 404를 `Event_400_17`보다 먼저(`withAppliedTicketLocks`)
- 일반 멤버 연락처 완전 일치에서 `82…`와 `0…`을 같은 번호로(`phoneExactMatch` = `ContactSearch.phoneExact`, `contact-search.test`)

**고친 것 — 문서**: patterns §19·§22·§23(주문 처리 뒤)·§24(P7 `Event_404_1`, P8b `Gift_400_8`, P8c, P9 `USER_400_4`·`BAD_REQUEST`, P11 `Event_400_20`·`Event_400_15`, P12 `Ticket_Item_400_15`), api-contract(§2 SUPER_ADMIN, GH-14 순서, 환불 계좌 입력 조건, 사용자 취소 차단 순서, O-3·O-4·O-5 검사 순서, `Event_400_20`), plan(P4b 전화번호·D2 계약 확인, P10a SUPER_ADMIN, P12 T-3 동의 #873), backend-questions(B19 관객 쪽 풀림, B22 — 처음 B20으로 썼다가 지운 번호와 겹쳐 B22로, B16 참고 둘), deploy-plan §9 12~16(Void 본문·로그인 전용 필드 이름·엑셀 403·쿠키 흐름·스테이징 `check:contract`)

**대조에서 틀린 것(그대로 두거나 고쳐 적음)**
- P7 `Event_404_1`: 대조 메모는 "비공개 공연은 O-0 `Ticket_Item_404_1`"이었지만 O-0(`V2ReadCheckoutUseCase` → `onSaleItems` → `validatePublic`)은 비공개(준비중) 공연에 `Event_404_1`을 낸다. 문서에는 소스대로 "지운·없는 공연 + O-0의 비공개 공연 = `Event_404_1`, O-1의 비공개 = `Event_400_5`"로 적었다

**Claude 판단**(근거 문서 없음 — 되돌리는 법 같이)
1. **SUPER_ADMIN 범위 = 매니저 + 역할 변경**: 서버가 권한 검사는 건너뛰지만 매니저 추가·삭제(`validateCanManageRole` 요청자 = 마스터)와 양도(`transferMaster` → `validateMasterHostUser(요청자)`)는 도메인이 다시 막는다. 역할 변경은 요청자를 보지 않아 열었다. 되돌리기: `can.ts` `SUPER_ADMIN_BLOCKED`
2. **호스트 설정이 GH-6을 함께 읽는다**(요청 1개 늘어남): GH-3은 공개라 `myRole: null`만으로는 비멤버와 SUPER_ADMIN을 가를 수 없다. 비멤버는 이제 `access: 'forbidden'`이 아니라 GH-6 403 → 경계의 공용 403으로 간다. 되돌리기: `useHostSettings`를 `useSuspenseQuery(hostViewerQuery)` 하나로 + `hostingAccessOfRole(host.myRole)`
3. **전화번호는 `010`만**: 결정 문구 그대로 `^010-\d{4}-\d{4}$`(011·016 등 옛 번호는 막힌다). 되돌리기: `PHONE_PATTERN`
4. **카카오 전화번호도 자동 변환해 채운다**(`+82 10-…` → `010-…`): 그대로 두면 처음부터 칸 오류다. 되돌리기: `initialRegisterValues`의 `formatPhoneInput`
5. **`Gift_400_8`은 목록 다시 읽기 + 상세 닫기(`gone`)**: 받은 티켓이 아니게 된 상태라 상세가 낡았다고 봤다. 되돌리기: `GIFT_ERROR_TABLE.return.Gift_400_8.refetch = ['ticket']`
6. **`Event_400_15` + 등록 뒤 → `Event_400_8` 문구**: "시작 시각" 문구는 일정을 바꾸라는 안내라 이미 등록된 공연에 맞지 않는다. 되돌리기: `registerErrorMessageOf`가 코드 문구 그대로
7. **PM-2 `BAD_REQUEST`를 닉네임 칸 오류로**: 이름만 보내는 요청이라 검증 실패는 닉네임 탓이다(이미지 요청은 따로 — 그쪽 `BAD_REQUEST`는 전역 그대로). 되돌리기: `useProfileEdit` `nameCodes`의 `BAD_REQUEST`
8. **문구 잠정 셋**: 전화번호 형식, `Gift_400_8`, 셀프 체크인 `Event_400_5`. 되돌리기: 각 상수

**남음**
- 런타임 확인 5건(deploy-plan §9 12~16)은 D2 뒤
- B22(서버 전화번호 검증), B19 호스트 쪽(GR-1·GR-2 `orderMethod`) 답 대기

**검사**(2026-10-31, `NEXT_PUBLIC_KAKAO_JS_KEY=e2e-placeholder`, 작업 트리 전체): typecheck · lint · prettier · test(2285) · test:stories(193) · build · e2e(374) 통과

## B15 ECR 이미지 워크플로(2026-10-31)

B15 처리(Deploy #85, `deploy-latest` `e8e5bcf`의 `infra/ecr.yml`) 뒤 `image.yml`·`release.yml`을 GHCR에서 비공개 ECR로 다시 썼다. 근거: `FrontV2Repository`(`dudoong-front`, `IMMUTABLE_WITH_EXCLUSION` — `dev`만 덮어쓰기, 태그 이미지 10개·untagged 7일 수명 정책), `FrontV2PushRole`(`dudoong-github-ecr-front-v2`, 신뢰 조건 `repo:Gosrock/dudoong-frontend-v2:ref:refs/heads/main`·`ref:refs/tags/v*`, `aud` `sts.amazonaws.com`), 리전 `ap-northeast-2`(`scripts/ecr-login.sh`), 서버는 `${ECR_REGISTRY}/dudoong-<이름>:<태그>`로 받는다(compose). 로그인 방식은 Deploy `nginx-build.yml`·`infra-image-copy.yml`과 같다(`configure-aws-credentials@v4` + `role-to-assume: arn:aws:iam::${{ secrets.AWS_ACCOUNT_ID }}:role/…` + `mask-aws-account-id`, `amazon-ecr-login@v2`, 승격은 `docker buildx imagetools create`).

**`image.yml`** — `push: main` 다시 켬 + `workflow_dispatch`(main에서만 — 다른 ref면 첫 단계에서 오류로 멈춘다), `id-token: write`·`contents: read`(`packages: write` 뺌), `ubuntu-24.04-arm`·`linux/arm64`·`type=gha` 캐시·빌드 인자(`NEXT_PUBLIC_KAKAO_JS_KEY` variable, `GIT_SHA`) 그대로, 태그는 `:dev` 하나, revision 라벨은 `metadata-action`. 저장소 variable이 비면 빌드 전에 멈춘다.

**`release.yml`** — `v*.*.*` 태그 → `:2.x.y`. ① 같은 버전 태그가 있으면 revision이 같을 때만 성공(재실행), 다르면 실패 ② `:dev`를 digest로 고정해 revision 라벨을 읽고 태그 커밋과 같으면 `imagetools create`로 승격 ③ 아니면(또는 `:dev` 없음) 태그 커밋으로 빌드. 판단 스크립트는 가짜 `docker`로 다섯 경우(승격·다른 커밋·`:dev` 없음·재실행 같은 커밋·재실행 다른 커밋)를 로컬에서 돌려 봤다. AWS CLI는 쓰지 않는다(ARM 러너 이미지에 있는지 확인하지 못해서 — `imagetools inspect`로 대신).

문서: deploy-plan(머리말·결론 표·§1·§5·§6 7번·§6 끝 메모·§8 D1·§9 7번·17번 추가), staging-deploy-plan(브랜치 빌드 경로 삭제 — `pnpm deploy:staging`은 기존 태그 재배포만), plan.md 브랜치 계획·D2 대기 칸.

**Claude 판단**
- `image.yml` `concurrency: image-dev`, `cancel-in-progress: false` — 왜: `:dev` 하나만 덮어쓰므로 늦게 끝난 옛 빌드가 새 `:dev`를 되돌리면 안 된다. 직렬로 돌리면 대기 중 실행은 최신 하나로 바뀌고 마지막에 끝나는 실행이 main 최신이다(중간 커밋엔 이미지가 없을 수 있다 → 그 커밋에 버전 태그를 달면 `release.yml`이 빌드). 되돌리기: `concurrency` 블록 삭제.
- 수동 실행을 main 밖에서 첫 단계 오류로 멈춤 — 왜: 신뢰 조건 밖이라 어차피 `configure-aws-credentials`에서 실패하는데, 원인을 바로 알 수 있게. 되돌리기: "main에서만" 단계 삭제.
- `NEXT_PUBLIC_KAKAO_JS_KEY` 빈 값 사전 검사 — 왜: 2026-10-31 `gh variable list` 결과 저장소 variable이 없다(조직 variable도 없음). `next build`가 `src/env/client.ts` 검증에서 실패하므로 빌드 10분 전에 원인을 알린다. 되돌리기: "빌드 인자 확인" 단계 삭제.
- revision 라벨은 `imagetools inspect --format '{{json .Image}}'` 출력에서 `Labels`를 재귀로 찾는다 — 왜: provenance 증명이 붙으면 인덱스가 되어 `.Image`가 플랫폼별 맵으로 나온다(단일이면 객체). 실제 출력 모양은 첫 태그에서 확인(deploy-plan §9 17번). 어긋나도 빌드 경로로 가므로 이미지는 나온다.
- `release.yml` 빌드 경로는 `cache-to`를 두지 않는다(`cache-from`만) — 왜: 드문 경로라 main 캐시를 덮지 않게. 되돌리기: `cache-to: type=gha,mode=max` 추가.
- `pr-gate.yml`은 바꾸지 않았다(ECR과 무관).

## 이슈 #8 검색·AI 노출 — robots · sitemap · 공연 JSON-LD (2026-10-31)

GitHub 이슈 #8. 근거: 백엔드 `dev-latest` `78b1b6e7`(`V2EventBrowseResponses.kt`·`V2EventBrowseController.kt`·`V2Paging.kt`·`Event.kt`·`BaseTimeEntity.kt`), Next 16 설치 문서(`sitemap.md`·`generate-sitemaps.md`·`generate-metadata.md` "With Cache Components"·`json-ld.md`).

- **`src/app/robots.ts`** — `*`와 AI 크롤러(`GPTBot`·`OAI-SearchBot`·`PerplexityBot`·`ClaudeBot`·`Google-Extended`) 두 그룹에 같은 규칙(이름이 맞는 그룹이 있으면 크롤러는 `*`를 보지 않는다). 허용 `/`·`/events/`·`/hosts/`·`/notices/`, 막음 `/hosting`·`/mypage`·`/orders`·`/tickets`·`/check-in`·`/gate-check`·`/kakao`·`/login`·`/gifts` + 아래 판단의 둘. `Sitemap:`은 요청 origin.
- **`src/app/sitemap.ts`** + **`src/api/server/sitemap-source.ts`** — `/`, 종료 전 공연 상세(GP-2 `includePast=false` = 진행 중 + 시작 전 OPEN), 그 공연들의 호스트 홈. GP-2는 `size=50`(백엔드 `V2Paging.MAX_SIZE`)으로 `hasNext`까지, 같은 id는 한 번. GP-2 항목에 `hostId`가 없고(`hostName`만) 공개 호스트 목록 API도 없어 공연마다 GP-3(`eventDetailQuery`)을 5개씩 불러 `host.hostId`를 모은다 — 404면 그 공연도 빼고, 그 밖의 실패는 호스트만 빠진다(`sitemap.host_lookup_failed` warn, 개수만). GP-2가 실패하면 throw → 500. `lastModified`는 넣지 않는다 — GP-2·GP-3에 수정 시각이 없다(엔티티에는 `updatedAt`이 있다 → backend-questions B16에 `hostId`·`updatedAt` 추가 요청).
- 둘 다 `headers()`(`requestOrigin`)를 읽어 빌드 표에서 `ƒ`(요청마다)다. 서버 캐시 없음 규칙 그대로.
- **공연 상세 JSON-LD** — `features/audience/event/model/event-json-ld.ts`의 `eventJsonLd`(순수 함수)와 `serializeJsonLd`. `name`·`description`(OG 설명과 같은 요약)·`startDate`/`endDate`(KST → `+09:00` ISO. 종료는 `endAt`, 없으면 시작 + `runTime`분, 0분·모름이면 없음 — `eventSchedule` 규칙)·`location`(`Place` 이름 + `PostalAddress`(주소 + 상세주소, `KR`) + 좌표)·`image`(포스터)·`organizer`(`Organization` 호스트 이름 + `/hosts/{id}`)·`url`·`eventStatus` `EventScheduled`·`eventAttendanceMode` `Offline`. **`offers` 없음**(P5b — 응답 HTML에 가격·재고 없음). 직렬화는 `<`·`>`·`&`·U+2028·U+2029를 `\uXXXX`로(`</script>` 주입 방지, Next `json-ld.md`는 `<`만 바꾼다). 페이지(`events/[eventId]/page.tsx`)가 `<script type="application/ld+json">`을 `<Prefetch>` 앞에 둔다 — GP-3·GE-5를 `Promise.all`로 먼저 받고(요청 QueryClient라 `<Prefetch>`가 다시 부르지 않는다).
- **`metadataBase`·기본 OG·소유 확인** — `(public)/layout.tsx`의 `generateMetadata`: `metadataBase` = 요청 origin, `DEFAULT_OG_IMAGE`(`src/utils/site.ts`)가 있으면 `openGraph.images`, 런타임 env `GOOGLE_SITE_VERIFICATION`·`NAVER_SITE_VERIFICATION`이 있으면 `verification`(tech-decisions §12 표, `.env.example`). 공연 상세는 `openGraph`를 통째로 덮으므로 `eventMetadata`가 포스터가 없을 때 같은 기본 이미지를 쓴다.
- **기본 OG 이미지는 없다** — `public/`에는 `privacy.html`·`term.html`뿐이고 `src/ui/brand`는 로고 SVG 경로뿐(OG용 1200×630 래스터 없음). 그래서 `DEFAULT_OG_IMAGE = null`(지금 동작 그대로, 그림을 만들지 않았다). 이미지를 받으면 `public/`에 두고 값 하나만 바꾼다.
- 테스트: 유닛 `event-json-ld.test.ts`(7 — 전체 값, 종료 계산, 자정 넘김, 빈 값, 장소 일부, 이스케이프), `event-metadata-default-og.test.ts`(2 — `vi.mock`으로 기본 이미지가 있을 때). e2e `e2e/seo.spec.ts`(4 — robots 두 그룹 규칙·sitemap 주소, sitemap 포함·제외·`lastmod` 없음, GP-2 5xx → 500, 공연 상세 원본 HTML의 ld+json). 소유 확인 메타는 env를 준 일회성 실행으로 `/`·`/events/101`·`/hosts/11`의 `<head>`에 나오고 `/hosting`에는 없는 것을 확인했다(스펙으로 남기지 않음 — e2e 서버 env가 고정).

**Claude 판단**
- `metadataBase`를 루트 레이아웃이 아니라 `(public)` 레이아웃에 — 왜: 사이트 origin을 값으로 두지 않는 규칙(§12) 때문에 요청 `Host`가 필요한데, 루트 `generateMetadata`에서 `headers()`를 읽으면 정적 프리렌더 화면(호스팅 센터·`/login` 등)의 메타가 요청 시점으로 밀려 Cache Components가 빌드를 막는다(`generate-metadata.md` "With Cache Components"). `(public)`은 원래 요청 시점 조회 그룹이다. 공유·검색되는 화면(공연·호스트·공지·홈·선물)이 모두 여기 있다. 되돌리기: `(public)/layout.tsx`의 `generateMetadata` 삭제.
- 소유 확인 메타를 빌드 값이 아니라 런타임 env로 — 왜: 스테이징·운영이 같은 이미지(§12·deploy-plan §4). 비어 있으면 아무것도 넣지 않는다. 되돌리기: `verification` 블록 삭제.
- robots에 `/events/*/checkout`·`/api/`를 더 막음 — 왜: 주문서는 로그인 뒤 화면인데 `/events/` 허용 아래에 있고, `/api/`는 JSON이라 색인할 것이 없다. 되돌리기: `DISALLOWED_PATHS`에서 두 줄 삭제.
- sitemap에 `/`(공연홈)를 넣고 `/events`(공연 리스트)·공지는 넣지 않음 — 왜: 리스트는 브라우저 조회 화면(`(app)`)이라 원본 HTML에 공연이 없고, 공지 공개 목록은 서버 조회 화면이 아니다. 공지 상세는 robots로 허용만. 되돌리기: `sitemap.ts`에 항목 추가.
- 호스트 홈을 GP-3 팬아웃으로 모음(5개씩) — 왜: 이슈가 호스트 홈을 넣으라 했고 다른 공개 원천이 없다. 비용은 sitemap 요청마다 종료 전 공연 수만큼 GP-3. 백엔드가 GP-2에 `hostId`를 주면 지운다(B16). 되돌리기: `withHosts` 호출을 빼고 공연만 넣는다.
- `generateSitemaps`는 지금 쓰지 않음, 공연 상한 2,000개(`MAX_PAGES` 40 × 50) — 왜: 한 파일 50,000 URL 한도보다 한참 아래이고, 종료 전 공연이 수천 개가 될 일은 당장 없다. 상한은 요청마다 백엔드를 부르는 횟수를 묶기 위한 것. 넘기 전에 나눈다(plan P14).
- JSON-LD에 `description`(OG 설명과 같은 요약)·`geo`를 더함, `eventStatus`는 언제나 `EventScheduled` — 왜: 검색 권장 필드이고 공개 값이다. 공개 응답에 취소·연기 상태가 없다(삭제 공연은 404). 장소가 없는 공연은 `location`을 빼서 리치 결과에서 오류로 남는다(필수 필드) — 지어내지 않는다.
- JSON-LD를 `<head>`가 아니라 본문 첫머리에 — 왜: Next `json-ld.md` 권장 방식(페이지 컴포넌트의 `<script>`)이고 구글은 본문 JSON-LD도 읽는다.

**남은 것**: 기본 OG 이미지(디자인), 리치 결과 테스트(공개 URL — D2 스테이징 뒤), 서치 콘솔·네이버 인증과 sitemap 제출(운영 도메인이 v2로 넘어간 뒤 — 운영 작업), 선물 OG(`gift-metadata.ts`)는 기본 이미지를 아직 쓰지 않는다(값이 정해질 때 같이).

## 백엔드 답변 반영(2026-10-31)

백엔드 2.5.1(`dev-latest` `78b1b6e7`, #887 `c80a3b73`·#888 `78b1b6e7`, 운영·스테이징 배포)과 백엔드 개발자 답변. 답마다 소스로 확인했다(`V2MyPageResponses.kt` `V2MeResponse`, `V2MyPageRequests.kt` `V2UpdateMeRequest`, `V2MeUseCase`·`V2UserDomainService.updateProfile`·`User.changeMarketingAgree`, `V2OrderResponses.kt` `V2OrderElement.orderMethod`·`V2OperationTypes.kt` `V2OrderMethod`·`V2OperationMapper`, `V2MyTicketUseCase.markApprovedReadOnView`·`V2NotificationDomainService.markOrderApprovedRead`(`timeout = 3`)·`V2GiftNotificationEventHandler`(비동기 핸들러 삭제), `OrderWithDrawRefundHostEmailService.subjectOf`·`HostRefundMailInfoHelper`, `KakaoKauthErrorCode`, `V2BankController`, v2 `README.md`).

| 질문 | 답 | 반영 |
|---|---|---|
| B2 토큰 수명 | 운영·스테이징 액세스·리프레시 둘 다 518400초(6일). env 값이라 소스로는 기본 3600만 보인다 | 코드 변경 없음. 리프레시가 Safari 7일 `localStorage` 삭제보다 먼저 끝나 잃는 재발급이 없다 — tech-decisions §4·patterns·plan P4a 줄, api-contract §9 |
| B7 운영 값 | `payType`·옵션 `type` null 행 없음(티켓 3,378·옵션 그룹 1,568), 업로드 URL 제한 기본 30, 자동 만료 스케줄 켜짐(19:00~22:30 KST 30분마다) | 스키마는 null 허용 그대로(지워도 되지만 이득이 없다). api-contract §1 업로드·§6 정산 줄 |
| B8 카카오 | KOE010 코드 `KAKAO_KOE010`로 고침(#887). 동의 항목·콜백 등록은 콘솔 확인 중, 가입 폼에서 계속 받는다 | error-codes 행. 질문은 콘솔 두 줄만 남김 |
| B9 T-3 | T-2·GG-7a가 응답 전에 읽음 처리(별도 트랜잭션 3초) → 직후 T-3 `hasNew:false`. 드문 실패도 T-2는 200 | 코드는 이미 "한 번 무효화, 기다림·재시도 없음"이라 **바꿀 것이 없다** — `useTicketDetail` 주석만(비동기 → 응답 전). mock T-2도 이미 동기 읽음. api-contract 마이페이지 절 |
| B13 호스트 메일 | 그대로 보내되 승인 전 취소(`approvedAt == null`)면 제목·본문 "…승인 전 주문을 취소했습니다. 입금됐다면 환불해 주세요." | 화면 문구 없음. api-contract 취소 절, legal-copy 머리 |
| B15 ECR | 저장소 `dudoong-front`, 역할 `dudoong-github-ecr-front-v2`(main·`v*`만, 브랜치 수동 실행 안 열림) | 워크플로는 다른 작업(위 "B15 ECR 이미지 워크플로") — 여기서는 backend-questions·README만 |
| B16 | Swagger "(비로그인 공개)"·README `BAD_REQUEST` 고침(#887). `AGREEMENT_ENFORCE` 꺼짐, 날짜 없음 | 질문은 날짜·참고 항목만 남김(참고 3건은 `78b1b6e7`에서도 그대로) |
| B17 마케팅 | GM-1·PM-2 응답 `marketingAgree`, 변경 PM-2 `{marketingAgree}`(값 지정·멱등, 생략 = 그대로) | `MeSchema.marketingAgree`(필수 boolean), `UpdateMeRequestSchema.marketingAgree?`, mock PM-2·fixture, L 훅 `useMarketingSetting`(아래 판단). v1 토글·`GET /api/v1/users/me` 우회 코드는 원래 없었다(만들기 전) |
| B18 | 서버 그대로(승인 대기 셀프 취소 허용, `canCancel`대로). 약관 제27조③·안내 문구 개정 예정 | 코드 변경 없음. plan P9·legal-copy·v1-additions D-2. 질문은 문구 대기로 남김 |
| B19 | GR-1·GR-2 `orderMethod`(APPROVAL/PAYMENT, v1 주문 포함) | `HostOrderElementSchema.orderMethod`(열린 enum, nullable), `isDudoongOrder` = `orderMethod === 'APPROVAL' && totalAmount > 0`, mock `StoredGuestOrder.orderMethod`(두둥 APPROVAL, 선착순 무료 PAYMENT, 관객 O-1 주문은 `approvalRequired`로). plan P13a·legal-copy C-3·v1-additions D-4 |
| B21·B22 | 답 없음 — `78b1b6e7`의 `ThrottlingWebConfigure`(제외 경로 `kakao-skill/my-orders`뿐)·`RegisterRequest.phoneNumber`(검증 없음) 그대로 | 열린 질문으로 둔다 |

- 바뀐 코드: `src/api/me/schema.ts`(+테스트), `src/api/order/schema.ts`(+`schema.test.ts`·`guest-manage-api.test.ts`), `src/features/hosting/guest/model/guest-rules.ts`(+테스트 10줄 표), `src/features/audience/mypage/model/{profile.ts,useMarketingSetting.ts}`(+`useMyPage.test.tsx` 3건), `src/features/audience/ticket/model/useTicketDetail.ts`(주석), mock `fixtures/me.ts`·`me.handlers.ts`·`guest-store.ts`, `LoginGate.test.tsx`(GM-1 응답에 `marketingAgree` — 없으면 스키마가 계약 위반으로 막는다).
- 문서: backend-questions(답 받은 B2·B7·B9·B13·B15·B17·B19 삭제, B8·B16·B18 줄 정리, 머리말), api-contract, error-codes(KOE010), plan(P4a 줄·P9·P13a), legal-copy, v1-additions, tech-decisions §4, patterns(Safari 줄), README(질문 수·B15·마케팅 줄·개정 이력).

**Claude 판단**
- **마케팅 수신 L 훅을 지금 만듦**(`useMarketingSetting` — 화면에 넣을지는 여전히 사용자 결정) — 왜: B17로 API가 생겼고, 철회 수단이 없는 것이 처리방침 10장 위험이라 V 결정이 나오면 바로 붙일 수 있게. 낙관 갱신 없이 요청 중 비활성, 성공 응답으로 세션 키 갱신 + 통지(legal-copy B-7 v1 문구, 처리 일자 KST), 실패는 값 그대로 + B-7 실패 문구(`meta.handled` — 전역 토스트 없음). 되돌리기: `useMarketingSetting.ts`와 `profile.ts`의 마케팅 절, `useMyPage.test.tsx`의 그 describe 삭제(스키마 필드는 계약이라 남긴다).
- **`orderMethod`가 null·모르는 값이면 예전 판정으로** — 왜: 서버 타입이 `V2OrderMethod?`(도메인 값이 없을 때 null)라 빠뜨리는 쪽보다 더 붙는 쪽을 유지. v1 PG 주문(`PAYMENT` + 금액 > 0)은 이제 안내가 붙지 않는다(전에는 붙었다). 되돌리기: `isDudoongOrder`의 null 분기를 `false`로.
- **B7 null 허용 스키마는 그대로** — 왜: 운영에 null이 없다는 것은 지금 데이터 이야기이고 서버 타입은 nullable이다. 좁히면 계약 위반 위험만 생긴다.
- **error-codes.md KOE010 행을 손으로 고침**(이 작업 목록 밖의 문서) — 왜: 소스(#887)와 다른 사실이 남아 있었다. 되돌리기: 그 한 줄.

## 백엔드 최종 답변 2.5.2 반영(2026-10-31)

백엔드 최종 답변("백엔드 질문 답변 최종 2026-10-31")과 백엔드 2.5.2(`dev` `cb53bfaa` — #894 `f7d4acd3`·#895 `1cb52ba6`·#896 `cb53bfaa`, 운영·스테이징 배포). 답마다 소스로 확인했다(`V2EventBrowseResponses.kt` `V2PublicTicketItemResponse.isSuspended`, `V2PublicTicketItemMapper.publicItems`·`onSaleItems`, `TicketItem.isInSalePeriod`, `V2ReadCheckoutUseCase`, `PhoneNumberVo.validate`, `RegisterRequest.toOauthInfo`·`RegisterUseCase`, `UserErrorCode.USER_PHONE_INVALID`, `ThrottlingInterceptor.AUTH_TOKEN_PATHS`, `IPRateLimiter.resolveAuthBucket`, `application.yml` `throttle.*`, `KakaoInformationResponse.getName`). 2.5.1 답(B2·B7·B9·B13·B15·B16 문구·B17·B19)은 위 "백엔드 답변 반영(2026-10-31)"(PR #14)에 있다.

| 질문 | 답 | 반영 |
|---|---|---|
| Q33·B11 판매 중단 티켓 | GP-5가 판매 기간 안이면 판매 중단 티켓도 넣고 `isSuspended: Boolean`(true면 `isPurchasable` 항상 false, `remaining`·`isSoldOut`도 계산). 기간 밖·삭제는 빠짐. O-0은 판매 중단에 404 | `PublicTicketItemSchema.isSuspended`(필수 boolean), `ticket-state.ts` 상태 `SUSPENDED`(PAST 다음·매진보다 먼저), 목록은 모두 판매 중단이면 `NOT_ON_SALE`. mock: `ticket-store` `publicTicketsOf`가 `isInSalePeriod`로 거르고 `isSuspended: !isSellable`, 세트 `suspended`·`allSuspended`, O-0 mock 판매 중단 404, O-1 mock 판매 중단 `Ticket_Item_400_10`, fixture 전부 `isSuspended: false`. design-requests Q33 닫힘 |
| B22(문서의 N2) 가입 전화번호 | 가입 때 서버 검사 — 빈 값·공백은 null 저장, 한국 번호는 유효 번호만, 해외는 가능한 번호, 형식 고정 없음. 실패 400 `USER_400_2`(서버 문구 "…두둥 관리자에게 문의주세요"). 운영 36,207건 중 거절 0 | `useRegisterForm`이 `USER_400_2`를 제출 실패가 아니라 칸 오류 `phoneInvalid`로(`PHONE_INVALID_MESSAGE` "전화번호를 확인해 주세요" — 잠정), 거절된 번호를 고치거나 지울 때까지 `canSubmit` false. 프론트 `010-1234-1234` 모양 검사(`phoneFormat`)는 그대로. mock 가입이 서버 규칙을 흉내 낸다(`isAcceptablePhone` — 근사), `errors.userPhoneInvalid`. patterns §24 P4b 행 |
| B21 재발급 요청 제한 | 비로그인 `POST /token/refresh`·`/logout`은 인증 전용 IP 버킷(`auth:{ip}`, 분당 600, env `RATE_LIMIT_AUTH`). 다른 비로그인 요청은 분당 60. 운영·스테이징 모두 기본값 | 코드 변경 없음 — 429·408 일시 오류 처리(PR #10)는 상한이 남아 있어 유지. api-contract §9, tech-decisions §4 |
| B8 카카오 콘솔 | 이메일·닉네임·프로필 사진·전화번호 필수 동의, 이름 사용 안 함, 콜백 staging·localhost:3000·운영 등록 | 코드 변경 없음(주석·fixture 설명만). `/oauth/kakao/info`의 `name`은 서버가 `kakao_account.name ?: properties.nickname`으로 채워 **사실상 닉네임** — 가입 폼 이름 칸 초깃값으로 그대로 둔다. api-contract §9 |
| B15 보충 | main 수동 실행(workflow_dispatch)은 된다, 다른 브랜치는 안 연다 | `image.yml` 머리 주석·deploy-plan §5·§6 이미 같은 내용 — 변경 없음 |

- 바뀐 코드: `src/api/ticket-item/schema.ts`·`queries.ts`(주석), `src/features/audience/event/model/ticket-state.ts`(+테스트), `useTicketSelection.test.tsx`(판매 중단 고르기·중단되면 선택 풀림), `src/api/ticket-item/ticket-manage-api.test.ts`(중단 → GP-5에 `isSuspended`), `src/features/shared/auth/model/register-form.ts`·`useRegisterForm.ts`, `useKakaoCallback.test.tsx`(`USER_400_2` 2건), mock `ticket-store.ts`·`ticket-item.handlers.ts`·`order.handlers.ts`·`auth.handlers.ts`·`respond.ts`·`fixtures/{event,order,kakao}.ts`, e2e `hosting-ticket.spec.ts`(중단 → GP-5에 남고 `isSuspended`)
- 호스트 쪽 영향 없음: `ticketSaleChipOf`·티켓 관리는 T-1(`TicketItemManage.saleState`)을 보고 GP-5 모양과 무관하다. `guest-cache`의 GP-5 무효화도 그대로.
- 문서: backend-questions(B8·B11·B21·B22 삭제 — 남은 것 B16·B18), README(개수·개정 이력), api-contract(머리, 구매 절 GP-5, §9 가입 전화번호·카카오 콘솔·요청 제한), tech-decisions §4·§30 Q33, patterns §15·§24, plan P6·P4b, design-requests(Q33 닫힘, 41건)

**Claude 판단**
- **판매 중단을 매진보다 먼저 판정** — 왜: 서버가 판매 중단 티켓에도 `isSoldOut`을 계산해 주므로 둘 다 참일 수 있고, 딤드(호스트가 판매를 멈춤)가 화면에서 더 강한 사실이다. 지난 공연은 그보다 먼저. 되돌리기: `ticketState`의 `isSuspended` 줄을 `isSoldOut` 아래로.
- **모두 판매 중단인 목록은 새 목록 상태를 만들지 않고 `NOT_ON_SALE`** — 왜: 버튼·빈 상태 문구가 "살 수 있는 티켓이 없다"와 같고, 따로 문구가 필요한지는 V(디자인) 결정이다. 매진 + 판매 중단 섞임도 `ALL_SOLD_OUT`이 아니라 `NOT_ON_SALE`. 되돌리기: `ticketListState`에 분기 추가.
- **`USER_400_2`는 거절된 번호를 기억해 그 번호 그대로는 다시 못 내게** — 왜: 같은 번호는 같은 400이 나고, 칸 오류가 고치면 풀리는 편이 다른 칸 오류(`phoneFormat`)와 같은 동작이다. 제출 실패(`error`)는 비워 둔다. 되돌리기: `rejectedPhone` 상태를 지우고 `registerError`에 분기.
- **카카오 프로필 `name`(= 닉네임)을 이름 칸 초깃값으로 유지** — 왜: 서버가 이미 닉네임으로 채워 주고, 사용자가 고칠 수 있으며 v1도 같은 값을 썼다. 비워 두면 모든 신규 가입자가 이름을 직접 쳐야 한다. 되돌리기: `initialRegisterValues`의 `name`을 `''`로.
- **mock 전화번호 검사는 libphonenumber 근사**(휴대폰 `01[016789]`·지역번호 + 자릿수, 해외 10자리 이상) — 왜: mock에 라이브러리를 들이지 않는다. 실제 판정은 서버이고, FE는 코드(`USER_400_2`)로만 분기하므로 mock 규칙의 세부는 테스트 입력용이다.

## 에러 처리 정리(2026-10-31)

**변경**
- `@suspensive/react` 3.21.4 도입. `src/ui/components/ErrorBoundary`(suspensive ErrorBoundary + `QueryErrorResetBoundary`, `shouldCatch`·`holdOn`·`resetKeys`, `ErrorBoundaryGroup` 등 재노출), `AsyncBoundary`를 그 위에 suspensive `Suspense`로 다시 구현. 자체 class 경계 삭제. 사용처 `ignoreError` → `holdOn`. `isLocalBoundaryError`(`src/api/errors.ts`)
- `src/api/handle-error.ts`(`handleError`), `src/utils/try-catch.ts`(Go 스타일 `tryCatch` → `[data, error]`), `src/api/error-toast.ts`. 호출 쪽은 기본 try/catch, 연쇄만 `tryCatch`(사용자 결정 — 처음엔 결과값 유틸 `settle`로 했다가 TanStack 관례가 아니라 바꿨다). 전역 `MutationCache.onError`는 로그만. `handle-codes.ts`·`meta.handled*`·`shouldToastMutationError` 삭제. 변경 훅 약 30개 이관
- eslint `no-restricted-syntax`: 옵션 onError/onSettled, try 블록 밖이면서 `tryCatch` 인자도 아닌 mutateAsync, mutate 금지. 테스트는 `errorToast` 스파이(`src/test/error-toast.ts`)
- 문서: tech-decisions §4·§13·§15, patterns §4-3(바운더리 영역 설정 가이드)·§4-5·§24 앞

**결정**(사용자, 관제탑 2026-10-31): 조회 전역 토스트 유지, 바운더리는 suspensive에서, 변경은 호출 쪽 명시 처리.

**Claude 판단**
- `handleError`는 로그를 다시 남기지 않는다(전역이 이미 남김). 세 번째 인자 `{ otherwise }`로 표 밖 실패를 화면이 맡는다(무료 선착순·셀프 체크인·마케팅·호스트 스캔)
- 낙관 갱신 되돌리기(알림 읽음)는 옵션 onError를 eslint-disable로 예외
- 옵션 onSuccess에 남긴 화면 반응: 선물 반환 `setDone`, 옵션 삭제 `setDeleted`(캐시 반영보다 먼저 세워야 해서), 탈퇴 세션 정리·이동
- 관심 호스트 해제: 캐시 반영을 옵션 onSuccess로 옮겨 연달아 해제해도 모두 빠진다(이전엔 마지막 호출만 — 작은 동작 개선)
- eslint는 실제로 `ui → api`를 허용하지만 경계는 일반 술어 prop으로 유지

## 이용약관 일부 개정 반영 — v1 Front #385, 2026-11-07 시행 (2026-10-31)

원본: v1 `Gosrock/DuDoong-Front` PR #385 "docs: 약관 제27조③ 두둥티켓 승인 전 취소 일부 개정" — **2026-10-31 기준 OPEN(머지 전)**, base `dev`, head `706b561d6828c63b912d819e07abe22d7c2b8e15`, 바뀐 파일 `apps/ticket/public/term.html` 하나(+6 −4). backend-questions B18(백엔드 이슈 #897)의 약관 원문이다. 사용자 결정(2026-10-31): 약관 내용 변경만 가져오고 v1 화면·코드는 가져오지 않는다.

- **대조**: head의 부모 `eee59f1`의 `term.html`이 v2 `public/term.html`과 바이트 단위로 같다(`cmp`) → head 파일을 그대로 복사했다. 처리방침은 바뀌지 않았다.
- **바뀐 조항**: 제27조③(승인 전에도 서비스에서 취소 가능, 못 하면 호스트에게 요청, 회사는 입금 여부를 확인하지 않고 취소, 입금액은 제29조③에 따라 호스트가 환불), 제29조③1호("예매를 취소(승인 전 취소를 포함합니다)하거나"), 제19조② 괄호("승인 전에 예매를 취소하거나 취소를 요청한 경우"), 부칙 제1조 ①②(② 개정 조항 2026-11-07 시행), 제3조 개정 이력 한 줄.
- **코드**: `AGREEMENT_VERSION` `'2026-10'` → `'2026-11'`(`src/api/shared/agreement.ts` + 기대값 쓰는 테스트 5개). `order-detail.ts` `cancelNotice` 주석(B18 위험 → 약관 해결·문구 대기). 동작 변경 없음.
- **e2e**: `e2e/legal.spec.ts` 출처 주석(#385 머지 전·head), 이용약관은 부칙 제1조①(10-25)과 ②(11-07 시행) 두 문장을 본다.
- **문서**: `legal/terms-2026-10-25.md`(머리 출처·"시행 뒤 고친 것" 행·본문 4곳 — 새 파일을 만들지 않는 것은 #379와 같은 방식), legal-copy(머리, 위험 줄 → "승인 전 취소 안내 — v2 문구 확정 대기", A-2·A-7·A-8 ⑤ 표시, 약관 원문 파일 절, **"B18 잠정안" 절**), backend-questions B18(제목·약관 해결·남은 것), v1-additions(§1 #385 행, L-1·L-2, 제27조③ 행, D-2, 닫을 것 표), plan P9 두 줄, design-requests Q31, api-contract §4 동의 필드, README(표 2줄·미확정·개정 이력).

**사용자 결정(2026-10-31)**
- B18을 "약관 해결 / v2 안내 문구 확정 대기"로 좁힌다.
- `agreementVersion`을 `'2026-11'`로 올린다. 근거: 동의 칸 문구는 그대로지만 동의 대상 약관의 판이 바뀌었다(시행 월 기준). #379 때는 올리지 않았던 것과 다르다. v1은 #385에서 올리지 않아 v1 값은 `'2026-10'`이다 — 서버 기록상 v1·v2 값이 다를 수 있다.

**Claude 판단**
- **v1 안내 문구 대신 쓸 잠정안을 legal-copy에 적음(확정 아님)** — 왜: v2는 `canCancel=true`라 v1 ⑤("승인 전에는 앱에서 취소할 수 없습니다")를 쓸 수 없고, 개정 약관 문장만으로 초안을 만들 수 있다. 잠정안은 제27조③·제29조③1호·제19조② 괄호(승인 전 취소에는 호스트 환불 기준이 우선하지 않음)만 옮겼다. 되돌리기: legal-copy "B18 잠정안" 절 삭제.
- **시행 전(11-07 전) 게시해도 된다고 봄** — 왜: 게시본 부칙 제1조②가 개정 조항의 시행일을 따로 적어 그 전 예매·취소에는 종전 제27조③이 적용된다는 것이 문서 안에 드러난다. v1도 같은 파일 하나로 시행 전에 배포한다(#385 본문 "2026-11-07 전에 나가면 된다"). v2는 컷오버(P15) 전이라 운영 `/meta/term`은 v1이 게시하고, v2 V Phase가 모두 디자인 대기라 운영 출시는 11-07 뒤일 가능성이 크다(plan·deploy-plan에 날짜 없음). 스테이징에서는 개정본이 먼저 보인다.
- **`useKakaoCallback`·`register-form`·`schema.test`의 버전 문자열도 `'2026-11'`로** — 왜: 앞 둘은 상수 값을 기대하는 테스트이고, `schema.test`는 임의 문자열이어도 되지만 다른 값이 섞이면 읽는 사람이 헷갈린다.

## 동의 강제 임박 대응 — v1 Front #384 (2026-10-31)

v1 Front #384(백엔드 담당 작성, 2026-10-31): v1에서 동의를 안 보내는 곳은 호스트 어드민 카카오 가입(`/admin/kakao/callback`)뿐이고, 그 수정이 배포되면 백엔드가 `AGREEMENT_ENFORCE=true`로 켠다. v2는 칸(Q42)이 없어 강제가 켜지면 가입·주문·두둥티켓 생성이 전부 400이다.

- 사실 확인: v2 카카오 콜백은 `/kakao/callback` 하나(호스팅 트랙에 가입 경로 없음, `next.config.ts` 리다이렉트 표에 `/admin/kakao/callback` 없음), 가입 `idToken`은 본문(`toRegisterBody`) — #384의 어드민 경로 문제는 v2에 없다. 백엔드 `dev` `cb53bfaa` 검사 위치는 api-contract 동의 강제 줄·v1-additions §3 B.
- 가입: `RegisterConsents.ageOver14` → 체크하면 `ageOver14Confirmed: true`. `AGE_OVER_14_FIELD`(false)가 켜지면 필수·"전체 동의"에 들어간다(`requiredConsents`·`visibleConsents`·`withAllConsents` — 플래그를 인자로 받아 테스트). `useRegisterForm().consentFields`.
- 주문: 폼 값 `hostProvisionAgreed`·`dudoongTicketNoticeConfirmed`(초깃값 false) → 체크한 것만 `agreementFields`로 본문에, 무료는 두둥 확인을 싣지 않는다. `HOST_PROVISION_FIELD`·`DUDOONG_NOTICE_FIELD`(false)가 켜지면 스키마가 `true`를 요구한다(두둥 확인은 두둥만 — `checkoutAgreementFields`). `useCheckout().agreementFields`.
- 두둥티켓: `REFUND_OBLIGATION_FIELD` false 유지(변경 없음).
- 테스트: `register-form.test`(플래그 켠 필수·전체 동의·본문), `useKakaoCallback.test`(전체 동의가 만 14세를 켜지 않음, 체크하면 강제 mock 통과), `option-form.test`(플래그 켠 스키마·본문 4경우), `useCheckout.test`(두둥·무료가 강제 mock 통과, MSW 본문 검사).
- 문서: plan(L 열린 칸 Q42 행·P4b·P7·P12·P15 리허설), v1-additions(§3 B 머리·B-1·B-2·B-4·B-5·§5 Q42), design-requests Q42(우선순위 높음), backend-questions B16(시점 갱신 + 새 질문 2줄)·지켜볼 것, api-contract(동의 필드·동의 강제 줄).

**사용자 결정**: 필수 판정은 칸마다 상수 플래그로 두고 기본 끔 — 칸(V)이 붙으면 켠다. 체크값은 사용자가 체크했을 때만 싣는다(자동 `true` 없음). 강제가 칸보다 먼저 켜지면 v2가 400인 위험은 문서(plan P4b 위험 줄·P15)와 B16 질문으로 남긴다.

**Claude 판단**
- **"전체 동의"는 칸이 없는 만 14세를 켜지 않는다** — 왜: 칸 없이 `ageOver14Confirmed: true`가 실리면 동의 위조다. 되돌리기: `withAllConsents`가 `visibleConsents` 대신 모든 키를 켜게.
- **주문 동의 값은 RHF 폼 값으로 둔다**(별도 상태 아님) — 왜: 환불 규정 동의(`agreeRefundPolicy`)와 같은 자리이고, 플래그를 켜면 같은 resolver가 칸 오류를 낸다. 두둥 확인은 "입금하셨나요?" 확인에서 `form.setValue`로 켠다(V).
- **무료 주문은 두둥 확인을 체크값과 상관없이 빼고 보낸다** — 왜: 서버가 두둥만 검사·기록하고, 무료 화면에는 그 칸이 없다. 되돌리기: `toOrderBody`의 `payType === 'DUDOONG'` 조건.

## 디자인 시스템 10-31 판 코드 반영(2026-10-31, `feat/ds-sync-2026-10-31`)

design-system §8 "2026-10-31" 표의 반영 거리를 처리했다.

- 토큰: `interaction.disabled` Neutral 300 → 200, `overlay.dim` 70% → 85%(Figma `Background/dimmed`), 전용 토큰 `role.*`·`chip.giftPendingBg` → `chip.cyan`·`cyanSubtle`·`purple`·`purpleSubtle`(`colors.ts`도).
- **Chip 교체(사용자 결정)**: 옛 Tag 5종(`variant` status·tag·role·concert·money + `tone`)을 없애고 Figma `tag_v2` 하나 — `<Chip size shape color theme>`. 옛 칩 대응과 차이는 design-system §3 "옛 Tag → tag_v2". `formatDday`·`formatOptionAmount`는 그대로 둔다. 쓰는 곳은 스토리뿐이었다(V 시작 전).
- Button: `tonal` 아이콘만 배경 `brand.secondary` 계열. Dropdown item 36h. Input `leading` 아이콘 16(20 자리). Header: 바깥 끝 아이콘 버튼을 16 더 내보내 아이콘이 화면 끝에서 16(Figma 패딩 8 + 슬롯 40).
- 아이콘: 11변형 + `lightbulb`(다색, 세트 밖 낱개) 추가, `gift` 12 삭제 → 56종 80개.
- 확인: typecheck · lint · test(2346) · test:stories(194) 통과. 화면이 아직 없어 Figma와 캡처 비교는 하지 않았다(스토리 `Components/Chip` `FigmaVariants`·`OldTagMapping`).
- **결정(Claude)**: `tag_v2` small 좌우 10(Figma 직접 값)은 토큰 `space[2]` 8로 — 디자이너에게 토큰 값 요청(design-system §5). Header는 패딩을 바꾸지 않고 끝 버튼 여백으로 맞췄다(로고·아바타 슬롯 위치를 지키려고). primary 2 아이콘만 색은 Figma에 Large만 있어 모든 크기에 같은 규칙.


## 디자인 시스템 11-01 판 코드 반영(2026-11-01, `9yujin/ds-sync-1101`)

`Design: 디자인 시스템` 이슈 #23 · #25 · #26 · #27 · #28과 이슈 없는 변경(10-31 14:00~16:15Z)을 한 PR로. 비교·값은 design-system §8 "2026-11-01". 변수·텍스트 스타일은 바뀌지 않아 토큰은 그대로다.

- Checkbox: `shape?: 'round' | 'square'`(Figma `type`, #23). square 모서리 `radius[1]`. 기본 round라 기존 사용처는 그대로.
- Radio(#25·#26): 미선택 테두리 `surface.strongBorder`, disabled 배경 삭제(테두리·점만 `interaction.disabled`). 지름은 원래 20(가운데 정렬과 같음).
- Toggle(#27): 꺼짐 disabled 트랙 `interaction.disabled`(N200, 옛 N100). 켜짐 disabled는 이미 Violet 100.
- 다이얼로그(#28): 새 컴포넌트 없이 `Popup`(`Modal compact`)을 DS 모양으로 — 310폭, 안쪽 24, 흰 배경, 본문 `labelSm` `textSecondaryLabel`, 글자 묶음↔버튼 24, 버튼 `md`. `openConfirm` popup 변형이 같이 바뀐다.
- Button: primary 2 글자만 변형은 기존 `tonal` 규칙과 같아 주석만. 아이콘 슬롯 `ic_blank` 스왑은 코드 영향 없음.
- Header: 공연 전환형(`switcher`)만 끝 아이콘 버튼이 화면 끝에서 16(Figma `510:1947` 오른쪽 패딩 16, 다른 변형 8).
- 아이콘: ic_v2(이번에 공개)에서 `gift`·`gift-return`·`gift-cancel` filled 24, `link` 24, 낱개 `important` 24(다색) → 58종 85개.
- 사용처: `features/*`·`app`에서 Checkbox·Radio·Toggle·Popup·`openConfirm`을 쓰는 곳은 아직 없다(grep). props 이름은 바꾸지 않았다(더하기만).
- 확인: typecheck · eslint(바꾼 파일) · `vitest related`(42파일 234) · 스토리 테스트(50파일 208) 통과. Storybook 390폭 캡처를 Figma `F shot`(120:1249 · 295:1858 · 77:8 · 758:1714)과 나란히 봄 — 다른 점 없음(팝업은 첫 포커스 [취소] 테두리만 더 있음).
- **결정(🤖 Claude 판단)**:
  - Figma `type`(round/square)을 코드 `shape`로 — `type`은 Radix Checkbox(`<button>`)의 HTML 속성과 겹친다. Chip(`variant` → `shape`)과 같은 이름. 되돌리려면 prop 이름만.
  - 다이얼로그를 새 `Dialog` 컴포넌트로 만들지 않고 `Popup`을 바꿨다 — 같은 역할(되돌리기 어려운 확인, alertdialog), 커스텀 지양. 옛 GUI `567:9468`(342 · Large 버튼 · 회색 배경)과 달라진다. DS가 정본이라 판단.
  - 다이얼로그에 없는 상태(버튼 하나 · 진행 중 · 추가 내용)는 기존 동작 유지 — Figma 코멘트로 물음.
  - Radio 미선택 채움: Figma는 채움 없음, 코드는 흰색(`background.normal`)을 유지 — 흰 배경 위에서 같고, 회색 카드 위에서 테두리 안이 비쳐 보이지 않게.
  - Button primary 2 medium 글자만 45h(Figma) → 46(코드 medium 하나).
  - 아이콘 이름은 `ic` 체계를 유지하고 ic_v2 그림을 같은 이름으로 넣었다. `icon/link`(`760:2841`)는 REST 내보내기가 비어 있고 `ic_link`와 같은 그림으로 보여 뽑지 않음.
- **Figma 코멘트**: 디자인 시스템 `758:1714` 다이얼로그 — "[개발 · 디자인 없음] 다이얼로그 — 버튼 하나 · 진행 중 · 추가 내용"(id 1989698280).

## 디자인 시스템 #36 Top app bar spacing(2026-11-01, `9yujin/design-36`)

`Design: 디자인 시스템` 이슈 #36. 비교·값은 design-system §8 "2026-11-01(2)". Top app bar 패딩·간격이 변수 `Space/4`·`Space/5`에 묶였고 숫자는 그대로 — 대신 앞 PR(#35)이 놓친 아이콘 쪽 패딩 8 → 16(전 변형)을 반영했다.

- Header: 바깥 끝 아이콘 버튼의 추가 내보냄(-16, `switcher`면 -8)을 지움 → 아이콘 40 틀이 화면 끝에서 16, 제목 시작 72(Figma와 같음). 내부 `switcherRoot` 클래스 삭제, props는 그대로.
- 사용처: 셸 로고 헤더(`AudienceShell`·`HostingShell`)와 `AudienceSubHeader`의 아이콘이 8 안쪽으로 들어간다 — 로고 헤더는 Figma(`basic title`·`host title`, 패딩 24)와 이제 맞는다.
- 결정: 🤖 Claude 판단 — 로고 헤더(GUI 로컬·`host title`)는 Top app bar가 아니지만 같은 `Header`라 같이 바뀌는 것을 그대로 둠(Figma 아이콘 위치 24와 맞음 · 되돌리려면 logo일 때만 바깥 여백 -16).
- 확인: typecheck · eslint(Header) · `vitest related`(11) 통과. Storybook 390폭에서 요소 위치를 재서 Figma `37:44`(16:22Z 판) 값과 대조 — 아이콘 틀 L16·R16, 프로필 R24, 제목 L72 · 다른 점 없음.

## 디자인 시스템 11-01 b 판 반영(2026-11-01, `9yujin/ds-sync-1101b`)

이슈 없이 바뀐 10-31 17:25Z~19:15Z 판(세션들이 PR #45·#52·#58·#62에서 보고) + 그사이 들어온 `Design: 디자인 시스템` #61. 비교·값은 design-system §8 "2026-11-01(4)". 코드는 Spinner 20 하나.

- 범위 조정(관제탑): 16:22Z → 18:56Z 판(Checkbox 미선택 테두리 #60 · 다이얼로그 4종)은 P7-V #63이 반영했다. 이 세션은 처음에 같은 것(Checkbox · Spinner 20)을 고쳤다가 되돌리고 #63 것을 쓴다.
- 18:56Z → 19:15Z: Filter Chip `number` 2변형(#61) · Tabs 견본 `tab` 탭 4개. 변수·텍스트 스타일 그대로.
- 분기: Filter Chip `number`를 쓰는 곳은 GUI `↳예매자관리`(`724:5256`, Ready 아님)뿐이고 예매자 관리는 "와이어로 구현됨" → **반영 대기**(design-system §3·§8, gui-screens §0 예매자 관리 줄 열린 이슈 칸). PR `Refs #61`. Tabs는 견본만 바뀌어 영향 없음.
- 확인(문서): GUI 파일 전체(REST)에서 `Filter Chip`·`Box`·새 다이얼로그 인스턴스를 훑음. 디자인 시스템 버전 목록은 PR 직전에 다시 봄.
- Spinner 20(관제탑 검토로 범위에 넣음): `Popup` 로딩 스피너가 16이었다 — DS `Spinner`(`772:1176`)·`다이얼로그 - 로딩`(`772:1180`)은 20 틀(원 16 · 선 2.5). `Spinner`·`LoadingLabel` `size`에 `'base'`(20)를 더하고 `Popup`이 쓴다(`sm`·`md`·기본값 그대로 — Button·EasyOverlay 시트는 영향 없음). 코드 스피너(24 viewBox 원 r9 · 선 3)를 20으로 줄이면 원 15 · 선 2.5라 Figma(원 16)와 1px 차이. 스토리 `Loader/Sizes`에 base, `Popup/Loading` play에 계산 폭 20 확인(열림 애니메이션 scale 때문에 화면 폭이 아니라 `getComputedStyle`).
- 확인(코드): typecheck · eslint(Loader·Popup) · `vitest related`(26파일 182 — 스토리 포함) · e2e `checkout`·`hosting-ticket`(30) 통과. Storybook 390폭 `Popup/Loading` 캡처를 Figma `772:1180`과 나란히 봄 — 다른 점 없음.
- **결정(🤖 Claude 판단)**: Filter Chip `number`를 "펼침 없는 단일 선택 필터"로 읽음 — chevron·Badge가 없고 GUI에서 "필터_전체" 같은 이름으로 한 줄에 놓여서. 예매자 관리 GUI가 Ready가 되면 거기서 확인.
- **Figma 코멘트**: 디자인 시스템 `758:1714` 다이얼로그 기존 코멘트(`1989698280`)에 답글 `1989722496` — 버튼 하나·로딩은 기존 팝업과 같음(스피너 16 vs 20 차이), 결제 요약 금액 줄에 텍스트 스타일이 없음(14 SemiBold·14 Regular, 합계 Body/lg + Bold). 처음 단 답글 `1989722317`("로딩 반영했다")은 범위 조정으로 사실이 아니게 돼 지웠다.

## P5b-V — 공연 상세 · 섹션 뷰어 · 호스트 연락처 시트 · 공유 · PC 두 열 (뷰)

**상태**: done (2026-11-01, PR 대기) — 스킬 `gui-implement`. 남은 것: 카카오 공유창·공유 디버거 실기기(D2 뒤, QA EVT-10 수동)
**근거(gui-screens §0)**: 전부 **와이어** — GUI 2026-10-31T16:23Z 판 Ready for dev 35개(23 → 35: 공연결제·공연홈·예매하기·주문완료·티켓페이지 추가) 중 공연상세 `759:12772`·`759:19679`·호스트 연락처 `759:22611`은 Ready 밖. 모바일 `121:1216`, 연락처 `500:929`(공연상세 위 팝업)·`121:2026`(아이콘 + 값 행), PC `640:1957`, PC 연락처 모달 `666:14989`. 열린 Design Sync #36(DS Top app bar — design-36 세션)·#29·#30·#19(티켓탭)는 이 화면과 겹치지 않음. DS 기준 판 뒤 변경도 Top app bar(#36)뿐
**변경**
- `features/audience/event/EventDetail/`: `EventDetailView`(모바일 한 열 + 하단 고정 바 / PC 1024~ 두 열 `1fr 382` + 오른쪽 sticky 카드 — 같은 DOM, CSS로), `TicketOptionList`(GP-5 표시만 — 가격·조건·잔여·매진/판매 중단/판매 종료 칩, 판매 중단 딤드), `EventContactsOverlay`(`ResponsiveOverlay` — 모바일 바텀시트 · PC 모달, 열 때 `useEventContacts`), `shareEvent`(카카오 공유 → 실패 시 주소 복사 + 토스트), `week-calendar`(공연 날짜가 든 일~토, 표시용)
- `features/shared/section-viewer/ui/SectionViewer`(sanitize된 HTML 렌더 + 본문 서식 — DS 글자 스타일 값, 빈 탭 "아직 등록된 내용이 없어요") — P11 미리보기가 재사용
- `features/shared/contact/ui/ContactList`(아이콘 + 종류 + 값 행, 링크면 누름, 가린 값은 글자 + "로그인하면 볼 수 있어요" `replace` 링크, 로딩·실패·없음) — P5c·P9 재사용 후보
- `src/ui` 더한 것: `Tabs` `size="responsive"`(모바일 md · 1024부터 lg, 스토리 `Responsive`). 기존 props 바꾸지 않음
- `src/utils/copy-text.ts`(patterns §9 표의 `copyText` — 없어서 만들었다. clipboard → textarea 폴백)
- 테스트 기대값: `useEventDetail.test` 화면 3건을 V 마크업으로(섹션 region → tab/tabpanel, "잔여를 그리지 않는다" → "재고는 브라우저 GP-5로만" — 응답 HTML 재고 없음은 e2e 그대로)
- QA `qa/scenarios/event-detail.qa.ts` EVT-1~9(+ EVT-10 수동) — 18/18 통과(mobile · desktop)

**완료 기준 V ↔ 확인**

| 기준 | 확인 |
|---|---|
| v1 실데이터 본문 샘플(MARKDOWN·HTML)이 뷰어에서 정상 렌더 | QA EVT-2(섹션 10개 — v1 샘플 HTML·MARKDOWN 번갈아, 탭마다 본문·스크립트 없음), ego-browser 390·1440 캡처 |
| 라우트 규칙(`instant = false`, Suspense·loading 없음, 404) | 라우트 파일 손대지 않음. e2e `event-detail.spec`(P5b-L) 그대로 |
| 모바일 하단 고정 바 PC에서 숨김(같은 DOM) | QA EVT-1 desktop(버튼 2개 중 하단 바 것 hidden) |
| 연락처 A안 | QA EVT-3(익명 — 서버 GP-3만, 가린 값 + 로그인 링크) · EVT-4(로그인 — 열 때 browser viewer, `tel:`) · EVT-5(viewer 실패 → [다시 시도]) |

**ego-browser 확인(단계마다)에서 고친 것**: 서버 HTML 포스터가 하이드레이션 전에 실패하면 `onError`를 놓쳐 깨진 그림 + alt가 보임 → ref에서 `complete && naturalWidth === 0`도 본다 / PC 정보 표 행 간격이 InfoRow 패딩과 겹쳐 넓음 → 표 gap 제거 / 섹션이 많으면(10) 모바일 탭 줄이 폭을 넘음 → 탭 줄만 가로 스크롤 / 탭 크기를 JS(`useMediaQueries`)로 나누던 것을 `Tabs size="responsive"`(CSS)로

**결정 — 🤖 Claude 판단**(근거 없음 / 무엇을 보고 / 되돌리려면)
1. 중개자 고지(legal-copy A-1 원문 그대로)를 정보 아래 "예매 안내 문구" 자리(와이어 `640:1957`)에 모바일·PC 공통으로 — 계획에 위치가 없는 약관 표시 의무를 와이어의 빈 문구 자리에 넣었다. 문구 안 '판매정보'는 v2에 탭이 없다(A-2 위치 없음 — 그대로 둠, 원문 수정 금지). 이용약관 링크는 v2 경로 `/meta/term` 새 창. 되돌리기: `IntermediaryNotice` 빼기
2. 연락처는 아이콘만 나열(`500:929`)하지 않고 `121:2026`처럼 아이콘 + 종류 + 값 행 — 가린 값(Q41)이 보여야 해서. 제목 "문의하기"(plan Q20), 호스트 사진 Avatar 80 + 이름. 되돌리기: `ContactList`
3. PC 문의 입구 — 와이어에 없음. 정보 표 '호스트' 옆 [문의하기] secondary sm. 되돌리기: `EventDetailView` 호스트 InfoRow
4. 공유 아이콘 — DS에 공유가 없어 `link`. 모바일 포스터 오른쪽 위 tonal sm, PC 정사각 tonal lg(Q22). 유튜브 연락처 아이콘도 `link`
5. [티켓 구매하기] — P6-V 전까지 누를 자리만: 살 수 있는 티켓이 있으면 활성(누르면 아무 일 없음), 없으면 비활성. `hasTicket: false`면 티켓 카드·버튼 없음. 연락처가 없으면 [문의하기] 없음
6. 티켓 행 문구: 가격 `15,000원`/`무료`, 조건 `인당 N매 제한 / 호스트 승인 후 확정 | 구매 후 자동 확정`, 잔여 `잔여 N매`(살 수 있을 때만), 상태 칩 매진·판매 중단(딤드 — 글자 `textDisabledLabel`)·판매 종료, 빈 "판매 중인 티켓이 없어요"/"지난 공연이에요", 실패 "티켓 정보를 불러오지 못했어요." — 와이어 문구(`₩6,000`·`Free`·`Ticket Options`)는 한국어 표기로
7. PC 정보 표는 DS `InfoRow`(third) — 와이어의 왼쪽 정렬 표와 달리 값이 오른쪽 정렬(DS 우선). 모바일 장소 행에 주소(회색)도 — 와이어 모바일엔 이름만, PC엔 주소. 장소 › 는 지도(Q35)라 없음
8. 포스터 비율 282:400(와이어 두 폭 모두), 없음·실패는 `surfaceImageBg` 빈 상자(Q26). `next/image` 대신 `<img>`(v1 #378 `/_next/image` 차단)
9. 주간 달력 — "2026년 11월" + SUN~SAT + 날짜, 공연일 brand 원(Q21 표시용, `aria-hidden` — 날짜는 표에 있다)
10. ↑ 맨 위로 버튼(와이어 두 폭) 그리지 않음. 섹션 탭은 비제어(`useState`) — `?tab=` 연동 안 함(근거 없음, 되돌리기: Tabs 제어형 + searchParams 말단)
11. 레이아웃 값: 컨테이너 `Container`(1440에서 1280 — 와이어는 1200), 오른쪽 카드 382 sticky `space[5]`, 두 열 간격 `space[5]`, 카드 모서리 `radius[4]`

**Figma 코멘트**(`[개발 · 디자인 없음]`, 기록부 `2026-11-01-impl`): 와이어 `640:1957` PC 문의 입구·버튼 상태·폭(`1989701613`) / `640:1957` 지도 코멘트(Tomato `1970662720`)에 답글 — 주소 글자만(`1989701615`) / `500:929` 연락처 값 표시·상태·유튜브 아이콘(`1989701617`) / `121:1216` 공유 아이콘·포스터 없음·티켓 상태·맨 위로(`1989701618`). `FIGMA-CUSTOM:` 줄은 없다(와이어 근거)

**범위 밖(고치지 않음)**: 티켓 고르기·시트(P6-V), 지도(Q35), 판매정보 탭(legal-copy A-2 — 계획에 위치 없음), mock 호스트·포스터 이미지 주소가 열리지 않음(목 데이터), 관객 셸 로고가 `h1`이라 화면에 `h1`이 둘(P4s 셸 — 공연 제목도 h1), 탭 포커스 링이 탭 줄 가로 스크롤 영역에서 위아래로 잘릴 수 있음

## P10a-V — 공연준비 홈 · 호스트 만들기 · 비멤버 403 (뷰)

**상태**: done (2026-11-01, PR 대기) — 스킬 `gui-implement`. 남은 것 없음(⋮ 삭제 확인 모양·403 모양은 Figma 코멘트로 물음)
**근거(gui-screens §0)**: **와이어** — GUI Ready for dev 35개(2026-11-01 16:32Z 판, 관객 12개가 새로 생김)에 공연준비 홈·호스트 만들기 프레임이 없다. 공연 탭 `424:11664`·`529:35358`, 호스트 탭 `424:9715`, 빈 상태 `487:15070`·`487:15360`, 검색 `529:35512`·`531:12121`·`531:12198`·`531:12320`·`531:12470`, 호스트 만들기 `495:14815`, 만든 뒤 `495:14931`. PC 제목·배치는 plan P10a V 문구("{닉네임}님의 공연 준비 홈", 모바일 FAB ↔ 제목 줄 버튼). 열린 Design Sync 이슈 #19·#29·#30은 티켓탭(관객) — 이 화면과 무관. 디자인 시스템은 기준 버전 `2416531042358919300` 그대로
**변경**
- `features/hosting/home/`: `HostingHomeView`(+`.css.ts`) — 탭(`Tabs`) · 검색 모드(← + `SearchField`) · 목록 상태(스켈레톤 · 실패 [다시 시도] · 빈 상태 `EmptyState` · 카드 + 하단 sentinel) · [+ 새 공연/호스트 만들기] 링크 하나(모바일 오른쪽 아래 고정 ↔ PC 탭 줄 오른쪽, CSS만) · 준비중 ⋮ → `DropdownMenu` [삭제] → `openConfirm` → `useDeleteEvent`. `ui/HomeCards`(공연·호스트 카드, 제목 링크 `::after`로 카드 전체 누름) · `ui/LoadMoreSentinel`(IntersectionObserver — 호스팅 전용으로 둠, 병렬 트랙 파일 소유). `model/home-cards`(역할 칩·공연 상태 칩·정보 줄·빈 문구)
- `features/hosting/host/CreateHostView`(+`.css.ts`) — `Header`(뒤로 → 호스트 탭) · `Input`·`TextArea`(글자 수) · 연락처 줄 `Dropdown`(6종) + `Input`(유형별 placeholder · 전화 15자/그 밖 200자) · [+ 연락처 추가] · 줄 ✕ · [만들기] Large
- `features/hosting/access/HostingAccessRejected`(+`.css.ts`) — 403·404·재시도를 본문 가운데에, 403 문구 `HOSTING_FORBIDDEN_COPY`
- L 소폭: `host-fields` 이메일 placeholder `null` → "example@dudoong.com"(Q49 닫힘 — 아래 결정 1), `useCreateHost` 만든 뒤 토스트 `CREATE_HOST_DONE_TOAST`(와이어 `495:14931`)
- `api/shared/date.ts`에 표시 포맷 `formatKstKoreanDate`("2026년 5월 11일 (월)") · `formatKstTime`(더하기만)
- e2e `hosting.spec`·`hosting-host.spec`·`hosting-event.spec`를 새 마크업에 맞춤(역할 한글 배지, 검색 열기, Radix 드롭다운, ⋮ → 삭제 → 확인). QA `qa/scenarios/hosting-home.qa.ts`(HH-1~9)

**완료 기준 V ↔ 확인**

| 기준 | 확인 |
|---|---|
| 카드에 호스트별 `myRole` 배지 | QA HH-2(마스터 · 일반), e2e `hosting.spec`·`hosting-host.spec`(매니저) |
| 연락처 유형 6종 선택 · 유형별 placeholder | QA HH-7(6종 순서 + placeholder 6개 + 만들기 → 호스트 탭 + 토스트), HH-8(칸 오류 · HOST_400_16) |
| 비멤버 403 안내 화면 | QA HH-9(`/hosting/hosts/12/members` GH-6 403), `HostingAccessRejected.test` |
| 서버 조회 없음(`/hosting` 정적) | e2e `hosting.spec` 「서버는 /api를 부르지 않는다」 그대로 통과 |
| 모바일 FAB ↔ PC 버튼 같은 DOM | HH-1 mobile · desktop 캡처, ego-browser 390 · 1200 |

**단계마다 비교(ego-browser, `pnpm dev:mock`)**: 공연 탭 · 호스트 탭 390 — 와이어와 구조·문구 같음(카드 문구는 plan대로 접두어 없음 + 시각 줄). PC — 제목 + 탭 줄 오른쪽 버튼, 검색 모드, ⋮ 메뉴, 폼 오류, 드롭다운 열림. 403 390.

**결정** (🤖 Claude 판단 — 근거 / 되돌리려면)
1. 🤖 이메일 placeholder를 "example@dudoong.com"으로 채웠다 — 오프로드 프롬프트는 "Q49 비움"이었지만 design-requests 머리(2026-10-31)가 Q49를 이 값으로 **닫았고** 와이어 `495:14815`·Ready 기본 정보 `748:33351`도 같다 / `host-fields.ts` EMAIL placeholder를 `null`로, `create-host-rules.test` 한 줄
2. 🤖 검색 진입을 셸 헤더 돋보기(와이어 `529:35358`) 대신 **탭 줄 오른쪽 돋보기**에 두었다 — 로고 헤더는 셸(모든 호스팅 화면 공용)이라 화면 하나 때문에 바꾸지 않음. 열면 와이어처럼 ← + 검색칸이 탭 위에 / 셸 `HostingShell`에 검색 슬롯을 더하고 `HostingHomeView` 검색 줄을 옮긴다
3. 🤖 [+ 새 … 만들기] 문구를 탭마다 "새 공연 만들기"·"새 호스트 만들기"로(와이어 공연 탭 FAB는 "공연 추가하기") — 모바일·PC가 같은 DOM이라 PC 문구(plan "새 공연 만들기")·빈 상태 버튼과 맞춤. 색은 와이어·DS FAB의 검정(`Button` `dark`) — GUI PC 보라는 Ready 아님 / `CREATE` 상수 · `button({ variant })`
4. 🤖 빈 상태(이름·검색 없음)에서는 고정 [+ 만들기]를 감춘다 — 와이어 `487:15070`·`487:15360`에 FAB가 없고 빈 상태 버튼이 같은 일을 한다 / `list.emptyKind !== 'none'` 조건 삭제
5. 🤖 빈 상태 일러스트는 DS `img_검색 결과 없음`(`no-search-result`) — 와이어의 캐릭터 + 돋보기 그림은 DS·`src/ui/illustrations`에 없다(정확한 것만 쓴다, design-workflow §5) / 원본을 §4-1 절차로 들이면 `Empty`의 이름 하나
6. 🤖 일반 멤버(GUEST)에게도 회색 "일반" 배지 — DS role chip은 마스터·매니저뿐이지만 완료 기준 "호스트별 배지"를 모든 카드에 / `roleChipOf` GUEST → `null`
7. 🤖 문구 — 공연 탭 빈 "두둥! 등록한 공연이 없어요"(와이어 487:15070, Q50 잠정 문구를 와이어 문구로), 검색 없음 "두둥! 해당하는 공연/호스트가 없어요."(와이어 531:12320·531:12470), 목록 실패 · 다음 페이지 실패 · 403 설명 · 삭제 확인 문구는 근거 없음(코멘트로 물음) / `home-cards.ts`·`hosting-access.ts` 상수
8. 🤖 소개글 placeholder "최대 255자까지 쓸 수 있어요."(와이어 100자 → 서버 255자, plan P10a) · 칸을 `TextArea`로(와이어는 한 줄 입력) / `CreateHostView`
9. 🤖 [+ 연락처 추가]·줄 ✕를 그렸다(Q51 미답 — L은 1~10줄, Ready 기본 정보에 [문의처 추가]가 있음) / `canAddContact`·`canRemoveContact` 블록 삭제
10. 🤖 [만들기]는 늘 눌리고 누른 뒤 칸 오류(와이어는 회색 비활성만) — L `attempted` 설계 그대로 / `disabled={hasErrors}`
11. 🤖 폼 최대 폭 600(와이어는 모바일뿐) · 공연 카드 포스터 94×133(DS `example poster` mobile)을 PC에도 / `CreateHostView.css.ts`·`HomeCards.css.ts`
12. 🤖 ⋮ 삭제를 확인 팝업(`openConfirm`) 뒤에 — 브리프는 "삭제는 P11 몫"이지만 L 자리 마크업에 이미 삭제 버튼이 있어 확인만 더함(P11-V가 모양을 다시 볼 것) / `confirmDelete`
13. 🤖 호스트 만들기 뒤로가기는 공연준비 홈 호스트 탭으로(브라우저 뒤로 아님 — 드로어에서 바로 들어온 경우) / `Header backHref`

**Figma 코멘트(디자인 없음, 2026-11-01-impl)**: 와이어 `424:11681` "[개발 · 디자인 없음] 공연준비 홈 공연 카드 ⋮ 메뉴"(1989702352) · `424:11669` "… 목록의 불러오는 중 · 실패 · 더 불러오기"(PC 호스트 탭·빈 상태 포함, 1989702355) · `495:14825` "… 새 호스트 만들기 하단 버튼 · 연락처 줄"(1989702357). 403 화면은 Figma에 감쌀 노드가 없어 코멘트 대신 여기와 PR에만 적는다.
**범위 밖**: dev 서버 로그의 "Could not validate that a segment in your UI has instant navigation"(`/hosting/new/hosts`·`/hosting/hosts/[hostId]/members` — Cache Components 개발 검증 경고, 이 PR 전부터 있음). Ready 목록 23 → 35(관객 결제·공연홈·티켓탭 12개 — gui-screens §0 머리 갱신은 관제탑 몫)
**검사**: typecheck · 바꾼 파일 eslint · `vitest related`(2373) · e2e `hosting`·`hosting-event`·`hosting-host`(114) · QA `pnpm qa hosting-home` 18/18(HH-1~9 × mobile · desktop). 전체 게이트는 PR CI

## P4b-V — 로그인 · 세션 만료 · 콜백 대기/실패 안내 · 회원가입 오버레이 (뷰)

**상태**: done (2026-11-01, #42) — 스킬 `gui-implement`. 남은 것: 만 14세 동의 칸(Q42 대기 — `AGE_OVER_14_FIELD` false 그대로), 실제 카카오 왕복 화면(D2 뒤, QA LOGIN-10 수동)
**근거(gui-screens §0)**: 로그인은 **와이어** `218:4792` "로그인" — GUI `331:11720`은 Ready for dev가 아니다(GUI 2026-10-31T16:55Z 판 `2416543601942970448`, Ready 35개 중 없음). 세션 만료·콜백 대기·실패 안내·회원가입 오버레이는 GUI·와이어 모두 **없음** → DS 컴포넌트로만. 열린 Design Sync 이슈 #19·#29·#30은 티켓탭 — 무관. 디자인 시스템은 기준 버전 `2416531042358919300` 그대로. PR 직전 다시 받은 와이어 PNG가 구현 전과 바이트 단위로 같음
**변경**
- `features/shared/auth/LoginView`(+`.css.ts`) — 말풍선(DS `Tooltip` 늘 열림, 아래 꼬리) + 캐릭터(DS 일러스트 `login` 285) + [카카오 로그인/회원가입](`Button` dark lg, 폭 268) + 실패 한 줄(`role="alert"`). 제목은 숨김 h1. `?redirect=`를 읽는 것은 말단 `KakaoLoginAction`(자체 `<Suspense fallback={null}>`, patterns §6). 세션 만료는 같은 배치에 말풍선 문구만
- `features/shared/auth/KakaoCallbackView`(+`.css.ts`) — 말단 `CallbackScreen`(자체 Suspense): 대기·재시작 = `Spinner` + 제목("로그인하는 중" · "로그인 화면으로 돌아가는 중"), 실패 = `EmptyState`(alert 문구 + [다시 로그인] `EmptyStateAction`), 가입 = `ui/RegisterOverlay`
- `features/shared/auth/ui/RegisterOverlay`(+`.css.ts`) — `ResponsiveOverlay`(모바일 바텀시트 · PC 모달) 선언형(훅 상태가 원본), `Input` 이름·이메일·전화번호(`tel`, 하이픈 자동은 L), `Checkbox` 전체 동의 / `Divider` / 필수 2 · 선택 1(문구는 L 그대로), 푸터 [동의하고 시작하기](`form` 속성으로 폼 제출). 닫기(✕·Esc·뒤로가기) → 로그인 화면으로 `location.replace`(redirect 유지), 제출 중에는 닫히지 않음
- `vitest.setup.ts` — jsdom에 없는 `ResizeObserver`·`matchMedia`·포인터 캡처 스텁(Radix Tooltip · ResponsiveOverlay · vaul 시트가 컴포넌트 테스트에서 돌게). 새 테스트는 쓰지 않음
- QA `qa/scenarios/login.qa.ts`(LOGIN-1~9 + 수동 10). `auth-gate.qa.ts` 머리 주석 한 줄
## P11-V — 공연 사이드바 · 대시보드(등록 전) · 기본/상세 정보 · 간편 만들기 (뷰)

**상태**: done (2026-11-01, PR 대기) — 스킬 `gui-implement`. 남은 것: 실제 카카오맵·우편번호 SDK(키·도메인) 실환경 확인(QA HE-11 수동)
**근거(gui-screens §0)**: GUI 2026-10-31T17:04Z 판(버전 `2416543601942970448`) Ready for dev 35개 그대로. **GUI** — 대시보드 등록 전 `727:23088`(0/3)·`745:32167`(3/3)·`727:23210`(PC 1440), 기본 정보 `748:33351`·`748:33451`·`748:34006`(PC 1440), 상세 정보 `767:39585`·`767:39645`(PC 1440), 공연 사이드바(위 PC 프레임 안 `727:23214`·`748:34010`). **와이어** — 간편 만들기 `108:2136`·`108:2158`·`108:2168`·`108:2200`, 등록 준비 완료 `424:11318`·등록 확인 `424:9837`·토스트 `424:11427`(문구만). 열린 Design Sync 이슈 #19·#29·#30은 티켓탭 — 이 화면과 무관. 디자인 시스템 기준 버전 `2416531042358919300` 그대로(반영 대기 없음)
**변경**
- `src/ui` 새 컴포넌트(스토리 포함): `SidebarMenu`(`SidebarMenuItem` — DS `사이드바 메뉴` `91:913` true/false/alert, `linkAs`, 배지)
- `features/hosting/event/ui/`: `EventScopeNav`(PC 공연 사이드바 · 모바일 공연 헤더 · ☰ 공연 메뉴 드로어 · 제목 ▾ 공연 바꾸기 시트 · 읽기 전용 안내 — 활성 메뉴는 `useSelectedLayoutSegment` 말단 + 자체 Suspense), `EditorParts`(`FormSection`·`FieldError`·하단 고정 바 `EditorBottomBar`·이탈 경고 `useLeaveGuard`), `PlaceParts`(우편번호 창 `openAddressSearch` · 지도 `KakaoMapPreview`), `SectionEditor`(Tiptap — StarterKit + Image, 드래그 앤 드롭·붙여 넣기 업로드)
- 화면: `EventDashboardView`(등록 전 — 머리 · 체크리스트 · 유의사항 · 등록 확인 · 준비 완료 팝업 · 만든/등록 토스트. 등록 후 부분은 P13a 최소 마크업 그대로), `EventInfoView`, `EventDetailView`, `NewEventView`, `EventScopeView`(사이드바·헤더 연결)
- model(L 소폭): `daum-postcode.ts`(새 — 우편번호 스크립트 로더), `kakao-geocoder.ts`(`loadKakaoMaps` export + 지도 타입), `checklist.ts` ③ 라벨 "티켓 만들기" → GUI 문구 "하나 이상의 티켓 생성"
- 셸: `HostingShell.css` 공연 안에서는 로고 헤더 숨김(`:has([data-event-scope])`)
- `api/shared/date.ts` `formatKstDotDateWeekday`(더하기만). 의존성 `@tiptap/react`·`pm`·`starter-kit`·`extension-image` 3.32.0
- e2e: `hosting-event`·`hosting-ticket`·`hosting-checkin` spec을 V 마크업으로(공용 도우미 `e2e/support/event-scope.ts` — 메뉴 이동 PC/모바일, Radix 드롭다운, 카카오맵·우편번호 가짜). QA `qa/scenarios/hosting-event.qa.ts` HE-1~10(+ HE-11 수동)

**완료 기준 V ↔ 확인**

| 기준 | 확인 |
|---|---|
| 로그인 화면이 근거(와이어 `218:4792`)대로 | QA LOGIN-1 mobile · desktop 캡처, ego-browser 390 · 1440 |
| 회원가입 오버레이가 훅 상태대로 | QA LOGIN-4(필수 동의 전 막힘 → 가입 → `/events` 복귀) · LOGIN-5(빈 이메일 · 전화 모양 · `USER_400_2`) · LOGIN-6(Esc · 뒤로가기 → 로그인), `useKakaoCallback.test` 마크업 2건 |
| 실패 안내 — 정지 · 일반 · state 불일치 재시작 | QA LOGIN-7(`USER_403_1`) · LOGIN-8(교환 5xx) · LOGIN-3(링크 발급 5xx) · LOGIN-9(`AUTH_400_1` → 로그인 화면) |
| `useSearchParams`는 말단 + 자체 Suspense | `KakaoLoginAction` · `CallbackScreen` |

**단계마다 비교(ego-browser, `pnpm dev:mock`)**: 로그인 390 — 와이어와 구조·문구 같음(다른 점: 말풍선 두 줄 · 캐릭터 그림, 아래 결정 2·3). 세션 만료 390. 로그인 1440. 콜백 정지 390, 가입 시트 390, 가입 모달 1440(칸 오류 · 전체 동의 · Esc → `/login?redirect=%2Fevents`).

**결정** (🤖 Claude 판단 — 근거 / 되돌리려면)
1. 🤖 세션 만료 화면은 로그인과 같은 배치에 말풍선 "로그인이 만료됐어요. 다시 로그인해 주세요."(L 최소 마크업의 제목 + 문구를 합침) — 와이어 없음 / `LoginView` `BUBBLE.expired`
2. 🤖 말풍선은 DS `Tooltip`(늘 열림) — 와이어는 직접 그린 말풍선. 툴팁 최대 폭 280 때문에 문구가 두 줄(와이어 한 줄) / 툴팁 폭은 DS 값이라 화면에서 바꾸지 않음(Figma 코멘트로 물음)
3. 🤖 캐릭터는 DS 일러스트 `img_login`(285) — 와이어의 캐릭터는 래스터 자리표시(`image 129` 285×263, 헤드폰 + 음표)라 같은 자리의 정식 에셋을 씀 / `Illustration name`
4. 🤖 버튼 폭 268 · 세로 가운데 배치 · 간격 40 — 와이어 값·근사 / `LoginView.css.ts`
5. 🤖 로그인 실패 안내는 버튼 아래 빨간 한 줄(`textDangerLabel`) — 디자인 없음 / `KakaoLoginAction`
6. 🤖 콜백 대기는 `Spinner` + 회색 제목, 실패는 `EmptyState`(일러스트 없이 문구 + 검정 [다시 로그인]) — 디자인 없음. 정지 계정에도 [다시 로그인](L 그대로) / `CallbackScreen`
7. 🤖 가입 오버레이 제목 "회원가입"(L 그대로 — legal-copy B-2 "{name}님, 안녕하세요!"는 v1 참고라 쓰지 않음), 설명 없음 / `RegisterOverlay` `title`
8. 🤖 가입 오버레이는 `overlay.open`이 아니라 선언형 `ResponsiveOverlay` — 열림·폼이 훅 상태라 다시 그려야 한다(patterns §6 URL 오버레이와 같은 이유). 뒤로가기 닫힘은 `useCloseOnBack` 그대로 / `overlay.open`으로 바꾸려면 폼 상태를 오버레이 안으로 옮겨야 함
9. 🤖 가입을 그만두면(✕·Esc·뒤로가기) 로그인 화면으로 `location.replace`(redirect 유지) — 메모리의 카카오 토큰이 없어져 다시 시작해야 하고, 쓴 인가 코드가 든 주소를 기록에 남기지 않는다(tech-decisions §4 P4b-L) / `KakaoCallbackView` `onCancel`
10. 🤖 칸 오류는 칸을 떠난 뒤부터, 서버가 거절한 번호는 바로. 빈 칸 문구 "이름을 입력해 주세요"·"이메일을 입력해 주세요"(근거 없음 — 문구 잠정) / `RegisterOverlay` `fieldErrorMessage`·`touched`
11. 🤖 약관 링크는 새 탭(`target="_blank"`) — 이 탭을 떠나면 카카오 토큰·입력이 사라진다. 동의 문구·항목은 L 그대로라 `AGREEMENT_VERSION`은 그대로 / `RegisterOverlay` 링크
12. 🤖 "약관 동의" 묶음 제목을 Input 라벨과 같은 모양으로(호스트 만들기 연락처 묶음과 같은 방식) / `RegisterOverlay` legend

**Figma 코멘트(2026-11-01-impl, 와이어 `FUQb8ldGBp3uYUuXPV5FDC`)**: `218:4798` "[개발 · DS 컴포넌트로 구현] 로그인 말풍선"(1989705227) · `218:4797` "[개발 · DS 컴포넌트로 구현] 로그인 캐릭터 그림"(1989705229) · `218:4795` "[개발 · 디자인 없음] 로그인 뒤 화면들"(실패 안내 · 세션 만료 · 콜백 대기 · 정지/일반 실패 · 회원가입 입력, 1989705233)
**범위 밖**: Ready 목록 23 → 35(gui-screens §0 머리 갱신은 관제탑 몫 — P10a-V와 같음). PC 상단 바의 [로그인] 버튼이 로그인 화면에서도 보임(셸 P4s-V)
**검사**: typecheck · 바꾼 파일 eslint · `vitest related`(2373) · e2e `auth`·`auth-bfcache`·`shell`(42) · QA `pnpm qa login` 18/18(LOGIN-1~9 × mobile · desktop, 수동 1). 전체 게이트는 PR CI

## 그룹 A 회귀 수정(2026-11-01, `9yujin/fix-group-a-regression`)

관제탑이 그룹 A(#32·#35·#37·#39·#40·#42) 머지 뒤 `main` `4e0ed87`에서 돌린 전체 회귀 — e2e 14 실패 / 368 통과, QA shell 2 · auth-gate 5 · home 3 실패. PR CI(`pr-gate`)는 e2e 전체·QA를 돌리지 않아 여기서 처음 드러났다. 진짜 회귀는 하나, 나머지는 V 마크업·셸을 따라가지 못한 낡은 테스트다. 지키던 계약(서버 조회에 토큰 없음, 재고 HTML 없음, XSS 미실행, 404/500 상태 코드, 공개 화면 인증)은 그대로 검증한다.

**원인별**
- **회귀(화면 수정)** 공연준비 홈(P10a-V #39)이 본문을 `<main>` 대신 `<div>`로 감싸 `main` 랜드마크가 없어졌다 → `HostingHomeView` 루트를 `<main className={s.page}>`로(QA SHELL-2 desktop이 `getByRole('main')`으로 셸 여백을 재다 멈춤).
- 공연 상세 섹션이 제목(heading)이 아니라 탭(P5b-V #40) → e2e `event-detail` :79·:121·:145, `hosting-event` :267을 `tablist "공연 안내"`의 탭·탭 패널로. 탭 본문은 고른 탭 하나만 그리므로 10개·기본 4탭은 탭마다 눌러 본문/빈 상태를 본다.
- 공연 상세 `<main>`에 class가 붙음(#40) → XSS 테스트의 서버 HTML 추출 정규식 `<main>` → `<main[\s>]`(검사 내용은 같다).
- 일시 문구가 모바일 아이콘 행(한 줄)·PC 정보 표(일자/시간)로 갈림(#40) → 보이는 하나만 센다(`filter({ visible: true })`).
- 문의 입구가 "연락처 보기" → "문의하기"(모바일 하단 바 아이콘 · PC 호스트 옆), 연락처 행이 "전화: 값" → 라벨 + 값(#40) → 선택자만 바꾸고 원문 링크·가린 값·GP-3 호출 순서(서버 토큰 없음 → 열 때만 브라우저 쿠키) 검증은 그대로.
- QA SHELL-2 모바일: "공연 준비 홈" 제목은 PC 전용(와이어 `424:11664`, 모바일은 셸 로고 헤더, #39) → `main` 안 탭 줄을 보고 제목은 PC에서만.
- QA AUTH-3: 셸 벨 GN-2(`/api/v2/me/notifications/unread-count`, P4s-V #32)가 GM-1 필터(`startsWith('/api/v2/me')`)에 섞임 → GM-1 경로만 정확히 + "401은 첫 GM-1 하나뿐"을 더함.
- QA AUTH-6a/b/c: ① 홈 `heading "장르"`는 P5a-L(ebf0786)에서 이미 없어진 마크업(그룹 A 이전부터 낡음) → `main`의 "다가오는 공연" 영역. ② "GM-1 없음"은 셸 전(P4a) 기준 — P4s-V 셸 헤더가 로그인/아바타를 가르려고 GM-1을 부른다(tech-decisions §4 세션 쿼리 "헤더·게이트·햄버거"). 🤖 Claude 판단: 상태별 GM-1·재발급 순서를 정확히 검증하도록 바꿈(로그인 `GM-1 200` / 비로그인 `GM-1 401`, 재발급 없음 / 만료 `GM-1 401 → 재발급 403 → reload → GM-1 401`) + GM-1 밖의 401 없음 + 주소 유지 + 홈 데이터 브라우저 재조회 없음. 되돌리려면 공개 화면 셸이 GM-1을 부르지 않게 하는 설계 변경이 필요하다.
- QA HOME-1(desktop): PC 상단 바 주 메뉴에도 "공연 둘러보기" 링크(#32) → `main` 안으로. HOME-3: Next 기본 에러 화면 → 셸 안 공용 에러 화면(`(audience)/error.tsx`, #32) 문구 "화면을 불러오지 못했어요" + [다시 시도].

**검사**: `pnpm test:e2e` 382 통과 / 0 실패. QA shell 10 · auth-gate 15 · home 6 · login 18 · event-detail 18 · hosting-home 18 통과(실패 0). typecheck · lint · `vitest src/features/hosting/home`(24).
| 포스터 미리보기 | QA HE-4(올리면 그 자리 미리보기 + [이미지 수정]), e2e 완주 |
| 다 채우면 "등록 준비 완료" 모달, 등록하면 사이드메뉴 바뀜 + 토스트 | e2e `hosting-event` 완주(준비 완료 팝업 → 등록 확인 → 토스트 → 메뉴 6개), QA HE-2(3/3 · 확인 팝업) |
| 등록된 공연 저장 → 안내 팝업 | QA HE-5, e2e 「등록된 공연 수정」 2건 |
| 섹션 저장 전체 교체 UI · 일반 멤버 읽기 전용 | QA HE-6(탭 빼기 확인 문구 "저장하면 공연 상세에서도 이 탭이 사라져요" + PUT 본문), HE-7 |
| PC 사이드바 등록 전 4 · 후 6 · 내 공연 · 카드 · 공연 페이지 보기 / 모바일 "대시보드 ▾ / 공연명" | QA HE-1 · HE-3(PC 1440 · 모바일 드로어 · 공연 바꾸기 시트) |
| 저장할 수 없으면 [미리보기] 안 열림 · 지도 미리보기 좌표 마커 | QA HE-4(빈 폼 비활성 → 바꾸면 열림, 지도 칸 data-lat/lng) — 실제 SDK는 HE-11 수동 |

**단계마다 비교(ego-browser, `pnpm dev:mock`)** — 대시보드 1440·390(Figma `727:23210`·`727:23088`와 배치·문구 같음), 드로어·공연 바꾸기 시트, 기본 정보 1440·390(가짜 SDK 주입으로 주소 → 지도), 미리보기, 이탈 경고, 상세 정보 1440·390, 탭 추가·입력·미리보기·저장 → 체크리스트 ②, 간편 만들기 390 Step1 → Step2 → 대시보드 + 토스트. 고친 것: 상세 정보 숨은 탭 패널이 자리를 차지(`display:flex`가 `[hidden]`을 덮음 → `&[hidden]` 규칙), 우편번호 창 콜백 ref를 렌더 중에 쓰던 것(effect로)

**결정 — 🤖 Claude 판단**(근거 없음 / 무엇을 보고 / 되돌리려면)
1. Q37 기본안 — ☰ = PC 사이드바와 같은 내용의 전체 화면 드로어(검정 면을 드로어 안에 둠), 제목 ▾ = "공연 바꾸기" 바텀시트(GE-1 내 공연, 고르면 그 공연 대시보드) / design-requests Q37 기본안 / `EventScopeNav` `openEventMenuDrawer`·`openEventSwitchSheet`
2. 사이드바 hover = 선택 배경과 같은 #F7F7F6 10%, 카드 둘째 줄 = "호스트 · D-n"(준비중은 dDay가 없어 호스트만), 예매자 관리 배지 = 승인 대기 수(`newBadgeCountOf`, 등록 후만 GD-1) / DS `사이드바 메뉴` · Q39 8번 기본안 / `SidebarMenu.css`·`useGuestsBadge`
3. "공연 페이지 보기"는 새 탭(`target=_blank`) — Figma 아이콘이 `pop out` / `EventSidebarBody`
4. 대시보드 머리: 값이 없는 줄(일자·시간·장소·태그)은 뺀다, 시간 줄 `(N분)`은 `runTime`, 상태 칩은 공연준비 홈과 같은 매핑(`eventChipOf` — GUI 옛 Concert state chip → `tag_v2`). 연필 = DS Button dark sm 아이콘만(Figma 34 원 → 32 정사각, FIGMA-CUSTOM + 코멘트) / `EventHead`
5. 체크리스트: 행 전체가 그 화면 링크, 체크 원은 DS `Box` 모양만(입력 아님), 면제 ③은 체크 + "(티켓 없는 공연이라 필요 없어요)", 진행 n/3은 화면에 없어 숨긴 글자 / `ChecklistSection`
6. 등록 확인 = `openConfirm`(DS Popup) 제목 "공연을 등록할까요?" + 와이어 `424:9837` 문구, [등록]. 준비 완료 = Popup "공연 등록 준비가 완료되었어요!"(와이어 `424:11318` — 와이어의 [등록하러 가기]는 대시보드라 [확인]). 토스트 "새로운 공연이 추가되었습니다!"(GUI `298:2617`) · "공연이 등록되었습니다."(와이어) · "저장했어요" / `EventDashboardView`·`useSavedNotice`
7. 등록된 공연 저장 안내 = Popup "저장했어요" + "이미 예매한 관객에게는 바뀐 내용이 따로 알려지지 않아요. 꼭 알려야 하는 변경이면 직접 안내해 주세요." / `REGISTERED_SAVED_*`
8. 기본 정보 PC 두 열은 1280부터, 1024~1279는 한 열(칸 최대 600) — Q39 7번(2열 접힘 폭 없음) / `EventInfoView.css` `columns`
9. 토큰 반올림: 머리 위아래 28 → 24, 두 열 간격 50 → 48, 체크리스트 패딩 24·20 → 24, 칸 묶음 사이 10 → 8, 포스터 모서리 9.8 → 10 / 각 `.css.ts`
10. 주소 칸 = DS Search Field 모양을 `Input` + 돋보기 버튼으로(읽기 전용, 누르면 우편번호 창 — 직접 입력 없음 P11-L 결정 8). 우편번호는 `embed`로 PC 모달 · 모바일 바텀시트 안에(새 창 `open()`은 웹뷰에서 막힐 수 있어). 지도 칸 빈 상태 "주소를 검색하면 지도가 보여요" · 실패 "지도를 불러오지 못했어요"(키 없음 포함 — 로컬 폴백) / `PlaceParts`
11. 태그는 분류 없이 한 목록(GUI 그대로), 모바일 4열 · PC 7열, 최대 10개(`EVENT_TAGS_MAX`) / `EventInfoView` 태그
12. 포스터 지우기 버튼은 그리지 않는다(Figma에 없음 — L `poster.remove`는 남김). 포스터 PC 270 가운데 · 모바일 180 / `PosterSection`
13. [미리보기] 기본 정보 = 모달(모바일 시트)에 포스터 · 공연명 · 일자 · 시간 · 장소 · 태그(지금 칸 값), 상세 정보 = 관객 섹션 뷰어(P5b `SectionViewer` + sanitize)로 탭별 본문 / `openInfoPreview`·`openSectionsPreview`
14. 이탈 경고 — 같은 출처 링크 클릭을 가로채 Popup "저장하지 않고 나갈까요?" [취소][나가기] + 새로고침·닫기는 `beforeunload`. 브라우저 뒤로가기는 막지 않는다(App Router에 이동 차단 API 없음) / `useLeaveGuard`
15. 상세 정보: 탭 아래 "탭 이름" 칸(20자) + [탭 빼기](확인 Popup), 툴바 [굵게][소제목][목록][이미지](DS Button secondary sm), 10개면 + 숨김, 새 탭 이름 비어 있으면 탭에 "새 탭" / `EventDetailView`·`SectionEditor`
16. 간편 만들기(와이어): 페이지 머리 "간편 공연만들기"(뒤로 — Step1은 공연준비 홈, Step2는 history back, 호스트 만들기 중이면 취소), 진행 막대 = `inactiveBg` 바탕 + 검정 채움, 호스트 줄 = 회색 상자 + 고르면 검정 테두리 + 역할 칩(공연준비 홈과 같은 매핑), 고를 수 없는 호스트는 흐린 글자 + "일반 멤버라 고를 수 없어요", 와이어에 없는 [다음]을 아래 고정(L `goToStep2`), Step1 안 호스트 만들기의 버튼은 와이어대로 "다음", Step2 "완료", PC는 가운데 600 / `NewEventView`
17. 숫자 날짜 칸은 브라우저 기본 날짜·시각 입력(DS DatePicker/TimePicker) — GUI "2026-12-27 (일요일)" 표기와 다르다(로케일 표시) / DS 그대로
18. 체크리스트 ③ 라벨을 GUI 문구 "하나 이상의 티켓 생성"으로(L 잠정 "티켓 만들기") / `checklist.ts` `ROWS`

**Figma 코멘트**(기록부 `2026-11-01-impl`)
- `[개발 · DS 컴포넌트로 구현]` GUI `727:23261` 대시보드 머리 연필 버튼(1989708671) — 코드 `FIGMA-CUSTOM:` 주석 `EventDashboardView`
- `[개발 · 디자인 없음]` GUI `727:23097` 모바일 헤더 ☰ · 제목 ▾(1989708674) · `727:23214` 사이드바 hover · 준비중 D-n · 배지 뜻(1989708677) · `727:26249` 체크리스트 1/3·2/3 · 면제 · 로딩/실패 · 등록 팝업·토스트(1989708680) · `748:34508` 주소 검색 창 · 지도 빈/실패(1989708683) · `748:34686` 미리보기 · 저장 안내 · 이탈 · 좁은 PC(1989708685) · `767:40044` 에디터 툴바 · 탭 이름/빼기 · 최대 개수 · 미리보기(1989708687) · 와이어 `108:2140` 간편 만들기 고른 상태 · 고를 수 없는 호스트 · [다음] · PC(1989708688)

**범위 밖(고치지 않음)**: 등록 후 대시보드 통계·일정 패널(P13a-V — 머리만 공용), 티켓 관리 화면(P12-V), 공연준비 홈 ⋮ 삭제 확인(P10a-V가 이미 DS Popup `openConfirm` "공연을 삭제할까요?" — 그대로 둠), mock 호스트 이미지 주소가 안 열림(목 데이터), dev 서버 "Could not validate … instant navigation"(이 PR 전부터), Button 안 24 아이콘이 Figma 18보다 큼(`Button` 공용)
**디자인 시스템**: 기준 `2416531042358919300` 뒤 새 판 `2416551327510094742`(2026-10-31T17:25Z, 이슈 없음) — `┗ Dialogue` 페이지에 단독 컴포넌트 `다이얼로그-버튼하나` `769:2008` · `Spinner` `772:1176` · `다이얼로그 - 로딩` `772:1180` · `다이얼로그 - 결제 요약` `772:1195`가 더해졌다. 코드 `Popup`이 이미 `cancelLabel={null}`(버튼 하나) · `loading` · `children`으로 덮어 코드 영향 없음. design-system.md §8·기준 버전은 공용 문서라 이 PR에서 고치지 않고 관제탑에 넘긴다
**PR 직전 다시 본 것**: Ready 노드 6장(`727:23088`·`727:23210`·`748:33451`·`748:34006`·`767:39585`·`767:39645`)을 다시 받아 구현 전 PNG와 바이트 단위로 같음, 열린 Design Sync 이슈 #19·#29·#30 그대로(새 이슈 없음)
**QA·e2e에서 찾아 고친 것**: 드로어 안 메뉴 링크가 `close()`(뒤로가기로 오버레이 history를 지움)와 이동이 겹쳐 이동이 씹힘 → 오버레이 안 링크는 `replace`(patterns §6), 지금 화면 메뉴만 직접 닫기. PC 사이드바 "공연 페이지 보기"가 바닥에 붙지 않음(`display:block`이 flex를 덮음). 칸 묶음 `section` 이름이 칸 aria-label과 겹침 → 이름 없는 묶음
**검사**: typecheck · lint · `vitest related` · e2e `hosting-event`·`hosting-ticket`·`hosting-checkin`·`hosting-guests`·`hosting`·`hosting-host`·`host-home`·`shell`·`notifications`(204, main #43 합친 뒤) · QA `pnpm qa hosting-event` 20/20(HE-1~10 × mobile · desktop, HE-11 수동). 전체 게이트는 PR CI


## P6-V — 티켓 선택: 모바일 바텀시트 · PC 오른쪽 카드 (뷰)

**상태**: done (2026-11-01, PR #52) — 스킬 `gui-implement`
**근거(gui-screens §0)**: 전부 **와이어** — GUI 2026-10-31T17:46Z 판 Ready for dev 35개에 티켓 선택(`759:21725`·`759:21918`·`759:22015`·`759:22129`)이 없다. 모바일 `528:2484` 공연상세 - 티켓 구매하기 선택 · `121:1406` 티켓 선택 · `121:1517` 다른 티켓 선택, PC `640:15617` [WEB] 공연상세 - 티켓 선택. 열린 Design Sync #19·#29·#30(티켓탭 P8)·#46~#49(호스팅 티켓관리 P12)는 이 화면과 겹치지 않음. DS 기준 판(`2416531042358919300`) 뒤 변경은 Dialogue 페이지에 단독 컴포넌트 4개(다이얼로그-버튼하나 `769:2008` · Spinner `772:1176` · 다이얼로그 - 로딩 `772:1180` · 다이얼로그 - 결제 요약 `772:1195`)가 더해진 것뿐 — 이 화면은 쓰지 않는다(P7 체크아웃 확인 모달 후보, design-system §8은 관제탑/P7 몫). PR 직전 와이어 4노드 다시 받아 같음 확인
**변경**
- `features/audience/event/EventDetail/TicketSelector`(+ `.css.ts`): 티켓 목록(살 수 있는 줄은 `aria-pressed` 버튼, 고른 줄 회색 바탕) → 1주문 1종류 경고(`role=alert`, × 닫기) → 고른 티켓 줄(이름 · ×(선택 취소) / DS `Counter` − n + · 금액) → 두둥 티켓이면 legal-copy A-4 원문 3줄. [티켓 구매하기]는 부모가 둔다
- `TicketSheet`: DS `BottomSheet`(제목 "티켓 종류", footer [티켓 구매하기]). 열린 채 1024 이상이 되면 닫는다(`useMediaQueries` — 마운트 뒤)
- `EventDetailView`: PC 오른쪽 카드는 `TicketSelector`(고르기 전 [티켓 구매하기] 비활성, 누르면 `router.push(checkoutHref)`), 모바일 하단 [티켓 구매하기]는 시트를 연다(살 수 있는 티켓이 있을 때만). 시트는 열 때 마운트(`'closed' | 'open' | 'closing'`, 닫힘 애니메이션 뒤 언마운트)
- `TicketOptionList`: 줄 내용(`TicketRowContent`)·조회 전 상태(`TicketListFallback`)·`canListTickets`를 나눠 `TicketSelector`와 같이 쓴다. 모바일 상세의 "티켓 옵션" 카드는 표시만 그대로
- 테스트: `useEventDetail.test` 화면 3건에 `next/navigation` mock(앱 라우터 없음) — 기대값은 그대로. QA `event-detail` EVT-1 desktop "[티켓 구매하기] 활성" → 고르기 전 비활성
- QA `qa/scenarios/ticket-select.qa.ts` TKS-1~8 — 13/13 통과(mobile · desktop). QA event-detail 18/18. e2e event-detail · checkout · hosting-event · seo 72 통과

**완료 기준 V ↔ 확인**

| 기준 | 확인 |
|---|---|
| 매진·판매 불가·판매 중단(딤드)·PAST 분기 렌더 | QA TKS-5(판매 중단 딤드 · 매진 · 판매 종료 — 비활성, 판매 중단은 잔여 숨김), TKS-6(판매 중단 섞임 — 나머지 고름), TKS-7(지난 공연 — 티켓이 남아도 "지난 공연이에요"), TKS-8(모두 매진 — 구매 잠김) |
| 1024 경계에서 선택 유지 | QA TKS-4(PC에서 3매 → 390 시트에 3매 → 시트 연 채 1280 → 시트 닫힘, 카드에 3매), ego-browser 390 ↔ 1100 |

**ego-browser 확인(단계마다)에서 고친 것**: 시트에서 [티켓 구매하기]를 `router.replace`로 보내면 체크아웃에서 뒤로가기 했을 때 Next 16이 화면 상태를 보존해 시트가 **연 채로** 돌아오고, 그 시트에는 닫을 기록 항목이 없었다 → 시트를 먼저 닫아 기록 항목을 소비(BottomSheet `history.back`)하고 popstate 뒤 `push`(기록 [상세, 체크아웃], 1초 타임아웃) / 지난 공연인데 GP-5가 티켓을 남겨 주면 칩 없는 비활성 줄이 나옴 → 목록 대신 "지난 공연이에요"

**결정 — 🤖 Claude 판단**(근거 없음 / 무엇을 보고 / 되돌리려면)
1. 시트를 overlay-kit으로 열지 않고 공연 상세 안에서 선언적으로 그린다 — overlay-kit은 연 순간의 요소를 그려 PC 카드와 같은 선택 상태(훅 하나)를 따라가지 못한다(plan "TicketSelector 하나 · 1024 경계 선택 유지"). 뒤로가기 닫기는 BottomSheet `useCloseOnBack` 그대로. 되돌리기: `TicketSheet`를 `overlay.open` + 선택 상태를 store로
2. 시트 안 구매 이동 = 시트 닫기 → popstate → `push`(patterns §6 "오버레이 안 이동은 replace"와 같은 기록 결과). 되돌리기: `EventDetailView` `buyFromSheet`
3. 고른 뒤에도 목록을 남긴다(와이어 `121:1406`은 고른 줄만, `121:1517`은 목록 + 고른 줄 — 둘이 다르다). PC 카드와 같은 모양. 되돌리기: `TicketSelector`에서 `selected`면 목록 숨김
4. 1주문 1종류 경고는 와이어의 화면 위 떠 있는 분홍 배너 대신 목록 아래 글 상자(경고 연한 바탕 · × 닫기) — DS에 배너가 없다. 되돌리기: `TicketSelector` warning 블록
5. 판매 중단(딤드)은 글자를 DS 비활성 글자색 + "판매 중단" 칩, **남은 수량·매진은 숨긴다**(plan "딤드에서 숨길지는 V" — 되돌리기 쉬운 쪽: 칩 하나만). 되돌리기: `TicketRowContent`의 `STATE_CHIP` 분기
6. 지난 공연은 티켓이 남아 있어도 목록 대신 "지난 공연이에요"(모바일 표시 카드도 같이). 되돌리기: `canListTickets`
7. PC [티켓 구매하기]는 고르기 전 비활성(와이어는 고른 상태만). 모바일 하단 [티켓 구매하기]는 살 수 있는 티켓이 하나라도 있으면 시트를 연다. 되돌리기: `EventDetailView` 두 버튼
8. 모바일 상세 본문의 "티켓 옵션" 카드는 표시만(눌러도 고르지 않는다) — 고르기는 시트 하나. 와이어 `121:1517`은 본문 카드 위에서 경고가 나는 것처럼 보이지만 계획은 "모바일은 시트 안에". 되돌리기: 본문 카드도 `TicketSelector` + 하단 고른 줄
9. 시트 제목 "티켓 종류"(와이어 `528:2484`), 높이는 내용에 맞춤(Nemin `759:21725` 코멘트 — DS `BottomSheet` 기본, 열린 질문 기본안). 금액은 `15,000원`·`무료`(P5b-V 결정 6과 같게, 와이어 `₩6,000`)
10. 두둥 티켓 안내(legal-copy A-4) — 계획에 자리가 없지만 약관 근거 문구라 v1처럼 고른 두둥 티켓 줄 아래 회색 3줄로 넣었다(원문 그대로, 줄 머리 번호 없이 목록). 무료 티켓에는 없다. 되돌리기: `DudoongTicketNotice` 빼기
11. 고를 수 있는 티켓 줄·경고 상자·× 아이콘 버튼은 DS에 없어 토큰만 쓴 `TicketSelector.css.ts`(`FIGMA-CUSTOM:` → 커스텀 1줄, DS 후보 — 선택 가능한 목록 줄은 체크아웃 결제 방식·P12 옵션에도 나올 수 있다)

**Figma 코멘트**(`[개발 · 디자인 없음]`, 기록부 `2026-11-01-impl`): 와이어 `528:2543` 티켓 선택 시트 — 상태와 선택 뒤 모습(`1989711652`) / 와이어 `640:15670` PC 티켓 옵션 — 고르기 전 버튼 · 상태 · 경고(`1989711656`). `FIGMA-CUSTOM:` 1줄(→ 커스텀, 와이어 근거라 DS 코멘트 없음)

**범위 밖(고치지 않음)**: 체크아웃 화면(P7-V), dev 서버의 "Blocking Route — Date.now() while prerendering"(TanStack Query 리듀서 `errorUpdatedAt`, 서버 프리렌더 중 쿼리 실패 — 이 변경 전부터, 빌드·QA에는 영향 없음), BottomSheet가 열릴 때 손잡이에 포커스 링이 보임(P4s-V `autoFocus` 결정), DS 새 Dialogue 컴포넌트 4개(P7)

## P13a-V — 대시보드(등록 후) · 예매자 관리 (뷰)

**상태**: done (2026-11-01, PR 대기) — 스킬 `gui-implement`. 남은 것: 스테이징 크리티컬 패스 실제 왕복(L 상자 — D2 뒤, QA HG-13 수동)
**근거(gui-screens §0)**: GUI 2026-10-31T18:12Z 판(버전 `2416559213059999360`) Ready for dev — 대시보드 등록 후 `669:2787`(모바일) · `680:672`(1133) · `669:2972`(1280) · `712:1646`(1440) · `669:2350`(1920) · `745:32726`(1440 판매 0). **와이어** — 예매자 관리 `424:11710`·`424:12014`, 주문 상세 `503:27255`, 티켓 상세 `503:27502`, 거절 사유 `108:4850`·`108:5023`·`108:5203`. 열린 Design Sync 이슈(#19·#29·#30·#46~#57)는 티켓탭·티켓 관리 — 이 화면과 무관(PR 직전 다시 확인, 새 것 #56·#57도 티켓 관리). 디자인 시스템: 기준 `2416531042358919300` 뒤 이슈 없는 판 `2416551327510094742`(17:25Z — ┗ Dialogue 페이지에 단독 컴포넌트 `다이얼로그-버튼하나`·`Spinner`·`다이얼로그 - 로딩`·`다이얼로그 - 결제 요약` 추가). 이 화면이 쓰지 않아 반영하지 않음 — design-system §8 반영은 관제탑/P7 몫(PR 본문 "범위 밖")
**변경**
- `src/ui` 새 컴포넌트(스토리 포함): `StatCard`(DS `승인 메뉴_desktop`·`_mobile` — 같은 DOM, CSS로), `SalesCard`(DS `티켓 판매 정보` 판매 후/전 — SVG 도넛), `EntranceCard`(DS `입장 현황`), `Schedule`(`WeekStrip` = DS `날짜`, `ScheduleStep` = DS `일정` 4변형). 토큰 `vars.color.chart` 1~6(도넛 색 — Figma 직접 값 3 + 팔레트 3). `DataTable`에 `rowTestId`(더하기만)
- `api/shared/date.ts` 더하기만: `formatKstMonthDay`, `kstWeekOf`(오늘이 든 주), `formatKstDotDateTimeWeekday`
- 화면: `EventDashboardView` 등록 후 분기(`RegisteredSection` · `RegisteredNotice` · `SchedulePanel` → 셸 `EventPanelLayout` 슬롯), `GuestsView`(탭 · 주문 탭) · `GuestTabs`(발급된 티켓 · 환불), `guest/ui/`(`GuestParts` 칩 줄 · 검색 줄 · 엑셀 · 안내 · `nowrapColumns`, `OrderDetailOverlay` 상세 · 거절 사유 · 승인 후 취소 단계, `DetailCell`, `guest-labels` 상태 글자)
- e2e `hosting-guests.spec` 선택자·기대값을 V 마크업으로(상태 글자 PENDING_APPROVE → "승인 대기" 등, 행 = 버튼, 상세 = 대화상자, Radix Select, NEW 글자 → 승인 대기 카드). QA `qa/scenarios/hosting-guests.qa.ts` HG-1~12 + HG-13 수동

**매핑(③)**

| Figma 노드 | 분류 | 코드 | 판단 |
|---|---|---|---|
| `712:1701`~`712:1704` 승인 메뉴_desktop(위 패딩 16 override) | DS + override | `StatCard`(PC) | 패딩은 GUI 값대로 |
| `669:2805` 등 Frame 34451/34453 155×61 | 직접 그림 | `StatCard`(모바일 = DS `승인 메뉴_mobile`) | 커스텀, DS 가능 → 주석 + 코멘트 |
| `ic_대시보드` 4종 | DS | `Illustration dashboard-*` | — |
| `727:17789`·`767:37494` 티켓 판매 정보 | DS | `SalesCard` | 도넛 색은 Figma 직접 값 → 토큰 `chart` |
| `727:17817`·`767:37454` 입장 현황(데스크탑 변형, 모바일도) | DS | `EntranceCard` | — |
| `727:17829` 일정 패널(`날짜` + `일정`) | DS | `WeekStrip` · `ScheduleStep` · `img_예매완료` = `booking-complete` | — |
| `748:33135` 유의사항 | 직접(글자 스타일) | `RegisteredNotice`(`Txt bodySm`, 빨간 줄 `textDangerLabel`) | — |
| 와이어 `424:11713` 세그먼트 탭 | 와이어 | DS `Tabs`(밑줄) | DS에 세그먼트 없음 → 코멘트 |
| 와이어 칩 · 검색 · 표 · 페이지 · 엑셀 | 와이어 | `TagButton` · `Dropdown` + `SearchField` + `Button` · `DataTable`(페이지 포함) · `Button dark` | DS만 |
| 와이어 `503:27255`·`503:27502` 상세 | 와이어 | `ResponsiveOverlay` + `InfoRow` | — |
| 와이어 `108:4850` 거절 사유 | 와이어 | `RadioGroup` + `Input` | 같은 오버레이 안 단계 |

**단계마다 비교(ego-browser, `pnpm dev:mock`)**: 대시보드 1440 · 390 · 1133 · 1280 · 1920 · 판매 0(103) 1440 — Figma와 배치 · 카드 · 도넛 · 막대 · 패널 폭 같음(다른 점: 아래 결정 3·4 · 모바일 좌우 24, 포스터는 mock 이미지). 예매자 관리 1440 주문 · 티켓 · 환불 탭, 상세 · 거절 사유 단계, 390 주문 탭 · 상세 시트 — 와이어와 구조 · 문구 같음(다른 점: 결정 8~12). 390에서 표 머리 숨김 글자(절대 위치)가 스크롤 밖으로 빠져 화면이 822px로 넓어지던 것을 고쳤다(인라인 숨김)

**결정** (🤖 Claude 판단 — 근거 / 되돌리려면)
1. 🤖 주간 줄 = 오늘이 든 주(일~토, KST), 오늘 보라 원 · 지난 날 회색 · 앞날 검정 굵게, 머리 "yy년 M월"(오늘 기준) — Figma 규칙 없음(Q39) · 견본이 "지난 날 회색 / 5 보라 / 이후 검정" / `kstWeekOf`
2. 🤖 단계 날짜: 현재 단계의 기간은 요일 포함 두 줄("1월 2일 (일) ~" / "1월 8일 (토)"), 그 밖은 "1월 2일", 공연 완료는 날짜 없음, 홍보 기간 끝 = 공연 시작일(L `scheduleTimelineOf` 그대로), `openedAt` null이면 "~ 1월 8일 (토)"(Q43 기본안) — DS `일정` 견본 / `stepDates`
3. 🤖 도넛: 12시에서 반시계로 첫 티켓부터(GUI 그림 — 파랑이 왼쪽), 조각 사이 틈 4px, 두께 18. 4번째 티켓부터 팔레트 옅은 보라 · 분홍 · 청록(7번째부터 처음 색), 판매 0장 티켓은 범례에만 — Figma 색 3개뿐 / `SalesCard` · 토큰 `chart`
4. 🤖 통계 카드는 카드 전체가 링크(모바일도 — ↗ 없음), hover는 배경 Neutral 100, 불러오는 중 · 실패 문구 — 디자인 없음 / `StatCard.css` · `RegisteredSection`
5. 🤖 모바일 좌우 여백 24(GUI 36) — 같은 화면의 등록 전(P11-V)과 맞춤 / `EventDashboardView.css` `stats`·`salesRow`
6. 🤖 "NEW 배지"는 대시보드에 따로 그리지 않는다 — GUI에 없고, 같은 수(L `newBadgeCount`)가 사이드바 예매자 관리 배지(P11-V)와 승인 대기 카드에 보인다 / e2e 기대값을 카드로 바꿈
7. 🤖 판매 총액은 GUI대로 "원" 없이 숫자만(170,000) — GUI / `SalesCard`
8. 🤖 예매자 관리 탭은 DS `Tabs`(밑줄) — 와이어 세그먼트, DS에 없음 / 코멘트 `424:11713`
9. 🤖 표 행 = 버튼(누르면 상세, "상세보기 ›"는 표시만). 와이어의 행 안 [승인][거절]은 두지 않고 상세 아래 버튼에서 처리 — L `useOrderDetail`이 열린 주문 하나를 처리 · 옵션 응답 확인 뒤 처리 / `GuestsView` `ORDER_COLUMNS` (행 버튼을 두려면 행마다 처리 훅이 필요 — L 변경)
10. 🤖 주문 표에 연락처 · 입금자명 · 티켓 열을 더함(와이어에 없음, 입금 확인용 · 일반 멤버 가린 값 그대로) — plan P13a L(가린 값 그대로 그림) / `ORDER_COLUMNS`
11. 🤖 거절 사유 · 승인 후 취소는 상세 오버레이 안 단계(오버레이를 겹치지 않음 — `?order=` 뒤로가기 항목 하나). [거절하기]는 사유를 고르기 전 비활성, 성공하면 토스트 "주문을 거절했어요"/"주문을 취소했어요"/"주문을 승인했어요"/"환불 완료로 바꿨어요"(문구 근거 없음) / `OrderDetailOverlay`
12. 🤖 상태 칩: 승인 대기 보라 · 승인 완료 초록 · 거절/취소 빨강 · 주문 실패 회색 테두리(와이어 색 구분, 승인 대기는 와이어에 없음), 환불 여부는 빨간 글자, 티켓 종류 칩 두둥/무료/유료, 선물 상태 "선물 대기"/"선물 받음"(보라 테두리 칩) — 와이어 + 근거 없음 / `guest-labels`
13. 🤖 옵션 응답은 읽기 전용 줄("옵션 1. 이름 (+금액)" / 응답) — 와이어는 입력칸 · 예/아니오 버튼 모양 / `OptionAnswers`
14. 🤖 환불 탭 열(주문 번호 · 주문자 · 티켓 · 환불 금액 · 주문 상태 · 환불 상태 · 사유 · 취소 일시 · 환불 계좌(매니저) + 계좌 수정일 · [환불 완료]) — 디자인 없음(Q32 별도 탭) / `RefundsTab`
15. 🤖 표 칸은 줄바꿈 없이 가로 스크롤(와이어 스크롤 막대) / `nowrapColumns`
16. 🤖 엑셀 버튼 문구 "엑셀로 다운로드"(와이어), 접근성 이름 "주문/티켓 엑셀로 다운로드", 표 아래 오른쪽 — 와이어 / `ExportButton`

**Figma 코멘트(2026-11-01-impl)**: GUI `669:2805` "[개발 · DS 컴포넌트로 구현] 모바일 대시보드 통계 카드"(1989715439) · `727:17829` "[개발 · 디자인 없음] 우측 일정 패널의 날짜 규칙"(1989715443) · `727:17789` "[개발 · 디자인 없음] 티켓 판매 정보 — 티켓이 4종류 이상일 때 색"(1989715444) · `712:1699` "[개발 · 디자인 없음] 대시보드 통계 카드 — 누를 때 · 불러오는 중 · 실패"(1989715446). 와이어 `424:11713` "[개발 · DS 컴포넌트로 구현] 예매자 관리 탭"(1989717283) · `424:11720` "[개발 · 디자인 없음] 예매자 관리 상태 칩 · 검색"(1989717284) · `424:11751` "[개발 · 디자인 없음] 예매자 관리 표 — 행 안 [승인][거절] 버튼과 열"(1989717286) · `503:27407` "[개발 · 디자인 없음] 주문 상세 — 주문자 정보 · 환불 계좌 · 처리 버튼 · 거절 사유 · 승인 후 취소"(1989717287)
**범위 밖**: 디자인 시스템 17:25Z 판의 새 다이얼로그 컴포넌트 4개(design-system §8 미반영 — 이 화면은 안 씀). 사이드바 포스터 · 대시보드 포스터의 mock 이미지 깨짐(mock URL, 셸 P11-V 그대로). dev 서버 로그의 `instant` 경고(`events/[eventId]/layout.tsx`, P11 그대로)
**검사**: typecheck · 바꾼 파일 eslint · `vitest related`(2463 · 2378) · 스토리 5파일 16건 · e2e `hosting-guests` · `hosting-event` · `hosting-checkin` · `hosting` · `notifications` · `shell` 138/138 · QA `pnpm qa hosting-guests` 23/23(HG-1~12 × mobile · desktop, HG-3 desktop만, 수동 1). 전체 게이트는 PR CI

## P12-V — 티켓 관리 · 새 티켓 · 티켓 수정 · 옵션 (뷰)

**상태**: done (2026-11-01, PR #59) — 스킬 `gui-implement`. Design Sync #46~#51 · #53~#57 반영(`Closes`)
**근거(gui-screens §0)**: GUI 2026-10-31T18:14Z 판(버전 `2416559213059999360`) Ready for dev **88개**(35 → 66 → 88 — 작업 중에 티켓관리 페이지에 옵션 있음·가이드·추가 시트·새 옵션·상세·수정, 관리자 승인이란 `971:21949`, PR 직전 확인에서 더보기·삭제·판매 중단·재개·옵션 삭제 22장이 더 Ready가 됨 — #53~#57). **GUI** — 목록 `767:46535`·`821:26240`·`767:50048`·`767:46943`·`913:949`·`955:2980`, 옵션 가이드 `924:1281`·`956:3157`, 옵션 추가 `931:1291`·`931:1356`·`940:13011`·`940:12677`·PC `956:3281`~`956:3647`, 새 옵션 `932:1544`·`932:1621`·`940:8060`·PC `956:3753`~`956:4063`, 옵션 상세·수정 `943:2200`·`943:2398`·`933:1822`·`933:2015`·`944:2455`·`940:12844`·PC `956:5804`~`956:6587`, 새 티켓 `767:46560`·`767:46664`·`821:23712`·`821:25116`·`821:25649`·`971:21949`. **와이어** — 티켓 수정(GUI 없음 — 새 티켓 폼 + 잠금). 열린 Design Sync 이슈 #46(수정 — 칩 띄어쓰기 · 판매된/종료 티켓 [티켓 옵션 추가] 숨김) · #47(신규 — 관리자 승인이란) · #48~#51(Ready 전환 — 옵션 있음 · 가이드 · 추가 시트 · 새 옵션) · PR 직전에 온 #53(옵션 상세·수정 — 칸 설명 한 줄 · 판매 시작 안내 · 닫기 확인) · #54(옵션 삭제 확인 "삭제한 옵션은 되돌릴 수 없어요.") · #55(⋮ 더보기 · 티켓 삭제 확인 · "티켓을 삭제했어요.") · #56(판매 중단 확인 "추후 다시 판매를 재개할 수 있어요." · "티켓의 판매를 중단했어요.") · #57("티켓을 다시 판매하기 시작했어요."). 디자인 시스템: 기준 `2416531042358919300` 뒤 판 `2416551327510094742`는 `┗ Dialogue` 단독 컴포넌트 4개뿐(관제탑이 §8에 기록) — 이 화면은 기존 `Popup`으로 덮인다
**변경**
- `features/hosting/ticket/`: `TicketListView`(+css — 안내 · "티켓 옵션이란?" · 카드 그리드(PC 두 열) · 빈 상태 · FAB) · `TicketFormView`(+css — 모바일 ← 제목 헤더, PC 1280~ 두 열 + 오른쪽 회색 판, 하단 바) · `ui/TicketCard`(카드 · ⋮ DS DropdownMenu · 확인 창 · 옵션 행) · `ui/OptionSheets`(추가 시트 · 새 옵션 · 상세 · 수정 — DS ResponsiveOverlay) · `ui/TicketGuides`(옵션 가이드 시트 · 관리자 승인 다이얼로그) · `ui/TicketParts`(노란 안내 상자 · 옵션 행 · 옵션 칩 · 토글 칸) · `ui/text-style.ts`(글자 스타일 → CSS 값 — PC만 글자 크기를 바꿀 때)
- model(L 소폭): `ticket-rules` 칩 라벨 "판매중" → **"판매 중"**(#46), 메뉴 라벨 "수정"·"삭제" → **"수정하기"·"삭제하기"**, **`ticketMenuOf` — 판매 중단은 잠긴(판매된) 티켓에만**(판매 전 티켓은 [수정하기 · 삭제하기] — GUI `958:20392`·`958:20819`, #55·#56. 판매 중단된 티켓은 잠김과 상관없이 [판매 재개]) — 테스트 기대값을 같이 고침(`ticket-rules.test` 3행 · `useTicketList.test` 2곳), `useTicketOptions` `attachMany`(한 번에 여러 개 — "n개 추가하기") · `remainingSlots` · `dirty` · `resetForm`, `useOptionEditor` `reset`
- 새 `src/ui` 컴포넌트 없음(스토리 없음) — DS `Chip`·`Toggle`·`Radio`·`Checkbox`·`Input`·`Dropdown`·`DatePicker`·`TimePicker`·`DropdownMenu`·`ResponsiveOverlay`·`Popup`(openConfirm)·`Fab`·`EmptyState`·`Header`·`toast`, P11 `EditorParts`(`FormSection`·`FieldError`·`useLeaveGuard`)
- e2e `hosting-ticket.spec`을 V 마크업으로(⋮ 메뉴 + 확인 창, 은행 Dropdown, 토글 role switch, 옵션 시트). QA `qa/scenarios/hosting-ticket.qa.ts` HT-1~13(+ HT-14 수동)

**완료 기준 V ↔ 확인**

| 기준 | 확인 |
|---|---|
| 라벨이 두둥 티켓/무료 티켓, 무제한이면 재고 공개 토글이 비활성 | QA HT-7(라디오 두둥 티켓 · 무료 티켓, `재고 정보 공개` switch disabled) · e2e 「빈 목록 → 두둥 티켓 …」 |
| 티켓 없음 공연에서 추가 버튼이 없음 | QA HT-11 · e2e 「티켓 없음 공연에서는 추가할 수 없다 …」 |
| 판매 중단 → 재개가 공연 상세 화면에 반영(P6-V 뒤) | P6-V #52 머지 뒤 ego-browser로 확인 — 호스팅에서 "일반 예매" 판매 중단 → `/events/101` PC 카드에 "판매 중단" 흐림. QA HT-14(수동) · HT-9(칩) · e2e GP-5 `isSuspended` |

**단계마다 비교(ego-browser, `pnpm dev:mock`)**: 목록 390(Figma `767:50048`·`913:949`와 같음 — FAB 색만 다름, 아래 결정) · 1200/1440(`767:46943`·`955:2980`) · ⋮ 메뉴 · 옵션 추가 모달 1200 · 새 옵션 + 닫기 확인 · 옵션 상세 390 · 잠긴 옵션 수정 390(`933:2015`와 같음) · 새 티켓 390 · 1440(`821:25649` — 판매 수량 줄 줄바꿈을 고쳐 맞춤) · 1024(한 열) · 관리자 승인 팝업 390(`971:21949`와 같음) · 잠긴 티켓 수정 390. 고친 것: ⋮이 가격과 겹침 → 가격 묶음 위 32 · 카드 정보 위 정렬, PC 판매 수량 라디오 줄바꿈 → 열 간격 48 · 칸 88, PC 빈 상태 일러스트 170 → 300, 폼 → 목록으로 돌아와도 모바일 공연 헤더가 숨던 문제(아래 결정 10)

**결정** (🤖 Claude 판단 — 근거 / 되돌리려면)
1. 🤖 새 티켓 FAB는 DS round Primary(검정) — GUI는 채움을 보라로 덮어씀(변형 없음) / `TicketListView` FAB에 보라 클래스. Figma 코멘트 `793:2469`
2. 🤖 옵션 시트·가이드는 DS BottomSheet(모바일)·Modal(PC) — GUI는 직접 그린 시트(✕ · 회색 손잡이). 모바일은 ✕ 없이 ⌄ 손잡이 / DS 시트 변형. Figma 코멘트 `931:1314`
3. 🤖 옵션 가이드 본문 "주관식 질문으로 학번, 입금자명 등을 입력받을 수 있어요." → **"학번 등을"**(입금자명 뺌) — 약관 제19조⑥ 금지 규칙(무료티켓·옵션으로 서비스 밖 대금 받기 안내 금지, plan P12 L). 사용자 결정이 필요한 문구라 PR "사용자 대기"에 올림 / `TicketGuides.openOptionGuide`
4. 판매 중단 칩 = red border round "판매 중단" — 처음엔 🤖(GUI 없음)이었는데 #56 `958:20841`이 같은 모양으로 Ready가 됨 / `TicketCard` `CHIP_COLOR`
5. 🤖 재고 칩: 수량이면 "남은/전체매 (공개|비공개)", 무료 티켓 가격 "무료", 판매 기간이 없으면 기간 줄 없음 · 한쪽만 없으면 "등록 즉시"·"공연 시작까지" / `TicketCard` `stockText`·`salePeriodText`. Figma 코멘트 `910:3358`
6. 🤖 판매 종료 티켓은 [티켓 옵션 추가]뿐 아니라 옵션 ✕(빼기)도 없고 상세에 [수정]·[옵션 삭제]가 없다(#46 · `943:2398` "판매 종료" 상세에 [수정] 없음) / `TicketCard` `changeable`·`allowEdit`
7. 🤖 옵션 삭제(옵션 자체) 입구는 상세 하단 [옵션 삭제] + 확인 창(plan P12 기본안 — GUI 상세에 없음) / `OptionDetailOverlay`. Figma 코멘트 `943:2219`
8. ⋮ 메뉴 동작은 확인 창 + 완료 토스트 — GUI #55~#57 문구 그대로("[이름] 티켓을 삭제할까요?" 등, 메뉴 항목은 빨간색 없이). 옵션 ✕도 #54 확인 창 + "옵션을 삭제했어요." / `TicketCard` `confirmThen`·`detachOption`
8-1. 🤖 **옵션 ✕의 동작은 "이 티켓에서 빼기"(O-5)** — GUI 확인 창은 "티켓 옵션을 삭제할까요? / 삭제한 옵션은 되돌릴 수 없어요"지만, ✕가 보이는 조건(#48 "판매가 아직 일어나지 않은 티켓")이 떼기 조건과 같고 plan P12가 삭제(O-4)와 떼기를 구분한다. 옵션 자체 삭제는 상세 하단 [옵션 삭제] / ✕를 O-4로 바꾸려면 `TicketCard.detachOption`에서 `useOptionEditor.remove`. Figma 답글로 물음(`943:2219`), PR "사용자 대기"
9. 🤖 은행명은 DS Dropdown(서버 목록 25개) — 검색 칸 없음(L `keyword`는 쓰지 않음) / `TicketFormView` 계좌 칸
10. 🤖 모바일 폼은 공연 헤더 대신 ← 제목 헤더(GUI Top app bar `only title`). 폼이 보이는 동안 `useLayoutEffect`로 공연 스코프 틀에 `data-hide-event-header` — `:has()`는 Cache Components가 숨겨 둔 이전 화면(React Activity)에도 맞아 목록에서도 헤더가 숨었다(e2e 등록 완주가 잡음) / `TicketFormView.css` `HIDE_HEADER_ATTR`
11. 🤖 [티켓 만들기]·[저장하기]는 처음 값에서 아무것도 안 바꿨을 때만 비활성(GUI 빈 폼 = 회색) — 바꾼 뒤에는 눌러야 칸 오류가 보인다(L `attempted`). 같은 기준으로 이탈 경고(L `dirty`는 만들기에서 늘 true라 빈 폼에서 나갈 때도 묻게 된다) / `TicketFormView` `touched`
12. 🤖 PC 폼 두 열은 1280부터(1024~1279는 한 열 최대 600 — 기본 정보와 같음), 판매 기간 상자는 PC 판 안에서 배경 없음 / `TicketFormView.css` `columns`·`period`
13. 🤖 무료 티켓의 새 옵션은 가격 토글 잠금(L — 무료 티켓에 유료 옵션 불가) / `OptionFields` `priceDisabled`
14. 🤖 금액 칸은 숫자만(쉼표 없이) — GUI 자리표시 "1,000" / `OptionFields`·폼 가격
15. 🤖 티켓 없음 공연 안내 "티켓 없는 공연이라 티켓을 만들 수 없어요. 기본 정보에서 티켓 여부를 바꿀 수 있어요."(디자인 없음), 목록 조회 실패는 회색 한 줄 + [다시 시도] / `TicketListView`

**Figma 코멘트(2026-11-01-impl, GUI)**: 답글 `910:3358`(1989717381 — 메뉴·확인 창·판매 중단은 #55~#57로 반영, 남은 것) · `943:2219`(1989717383 — 옵션 ✕ 동작 질문) · `793:2469` "[개발 · DS 컴포넌트로 구현] 새 티켓 만들기 + 버튼"(1989715585) · `931:1314` "[개발 · DS 컴포넌트로 구현] 옵션 시트"(1989715589) · `910:3358` "[개발 · 디자인 없음] 티켓 카드 — ⋮ 메뉴 · 확인 창 · 판매 중단 · 수량 · 무료"(1989715592) · `943:2219` "[개발 · 디자인 없음] 옵션 삭제 입구"(1989715595) · `767:46671` "[개발 · 디자인 없음] 티켓 수정 화면"(1989715597)
**범위 밖**: DS BottomSheet에 ✕가 없음(공용 컴포넌트). DS Fab에 보라 변형 없음. gui-screens §0 머리의 Ready 수(35 → 66)는 관제탑 몫
**검사**: typecheck · 바꾼 파일 eslint · `vitest related`(126) · e2e `hosting-ticket`·`hosting-event`·`hosting`(102 — #53~#57 반영 뒤 `hosting-ticket`·`hosting-event` 44 다시) · QA `pnpm qa hosting-ticket` 30/30(HT-1~13 · 15 · 16 × mobile · desktop, 수동 HT-14). 전체 게이트는 PR CI

**2026-11-14 Design Sync #235~#238(`design-235-238`)**: 환불 의무 동의 칸을 GUI대로 옮김(Q42 ④ 닫음) — 모바일 토글 아래 · PC 1280~ 왼쪽 열 계좌 아래(격자 2행), 제목 별표 없음, 노란 안내 상자 직접 그림(`1413:10166` 패딩 16 · 모서리 12, 아이콘 없음 — `FIGMA-CUSTOM`), DS Checkbox square + bodyMd. 문구는 C-1과 같아 `AGREEMENT_VERSION` 그대로, 표시 조건(두둥 만들기 · 무료 → 두둥 수정) L 변경 없음(토글on `821:25649`도 두둥). #235 "티켓 옵션이란?"은 코드가 이미 빈 목록에도 그려 변경 없음. 결정: 🤖 1024~1279 한 열(Figma 없음)은 지금처럼 폼 끝(토글 아래) — 근거: 모바일과 같은 순서 / 되돌리려면 `TicketFormView.css` `columns`. 검사: QA hosting-ticket 30/0 · e2e hosting-ticket + legal 42/0

## P13b-V — QR 체크인 (뷰)

**상태**: done (2026-11-01, PR #62) — 스킬 `gui-implement`. 남은 것(사람 · D2 스테이징): 실기기 3종 판독(QA QR-8 수동), [관객이 스캔] QR을 실제 폰으로 찍어 `/check-in` 입장(QR-9 수동)
**근거(gui-screens §0)**: **와이어** — `424:11941` 등록 후_공연 상세_qr체크인_호스트 · `424:11976` …_관객 · `108:4656` qr체크인_호스트_전체화면전환 · `108:4693` qr체크인_관객_전체화면전환. GUI 페이지 `724:5257`은 비어 있고 Ready for dev 88개(2026-11-01) 중 QR 체크인은 없다. 결과 화면 · 카메라 권한 거부 · 네트워크 실패 · 공연 상태 안내는 **없음**(DS로만 + 코멘트). 열린 Design Sync 이슈 중 이 화면에 닿는 것 없음. Q39(1133 "Tablet-QR만")는 기본안(1024부터 PC 레이아웃 그대로)
**변경**
- 의존성: `@yudiel/react-qr-scanner` 2.6.0(plan §3 QR 스캐너), `qr-code-styling` 1.9.2(plan §3 QR 생성 — P8과 같이 쓴다)
- `src/ui` 새 컴포넌트(스토리 포함): `QrCode`(값 그대로 svg QR, effect 안에서 불러옴 — patterns §17, 검정 · 흰 바탕 · 바깥 여백 0, 부모 폭을 채움)
- 화면 `features/hosting/qr/`: `QrCheckInView`(통계 3칸 + 막대 + 입장률 → DS `Tabs` 모드 전환 → 카메라/QR 자리 → [전체화면 전환]), `ui/CameraScanner`(라이브러리 래퍼, `next/dynamic` ssr false — 뒤 카메라 · QR만 · 소리 없음 · 손전등/확대 없음 · 켜지 못하면 이유 + [카메라 다시 켜기]), `ui/camera-errors`(ScannerErrorKind → 문구), `ui/ScanResult`(결과 카드 — 카메라 위 아래쪽에 겹침), `ui/useStageFullscreen`(화면 안 고정 층 + 되면 브라우저 전체화면, 뒤로가기 `useCloseOnBack`), `ui/scan-injection`(판독 값 주입 어댑터 — `window` `dd:qr-scan` 이벤트 → `submitScan`), `ui/QrCheckIn.css`. L 훅(`model/`)은 고치지 않았다
- e2e `hosting-checkin.spec` 선택자를 V 마크업으로(글자 입력 → 주입 어댑터, 통계 한 줄 → 칸 3개 + 입장률, `관객이 스캔` 버튼 → 탭 `관객이 QR 스캔`, 주소 글자 → QR `data-value` + svg). QA `qa/scenarios/hosting-qr.qa.ts` QR-1~7(+4b) + QR-8 · QR-9 수동

**매핑(③)** — 와이어 근거라 `map`은 직접 그린 상자뿐이다

| 와이어 노드 | 코드 | 판단 |
|---|---|---|
| `424:11946`·`11956`·`11960` 통계 칸 100×73 r10 | `statBox`(`surface.container` · `radius[4]`) + `Txt labelMd`/`headingLgEmphasized` | 와이어 구조, 토큰만 |
| `424:11964` 막대 + "58% 입장 완료" | `track`/`fill`(대시보드 `EntranceCard` 막대와 같은 토큰) + `role="progressbar"` | — |
| `424:11950`/`11953` 세그먼트(호스트가 QR 스캔 \| 관객이 QR 스캔) | DS `Tabs`(밑줄, `responsive`) | DS에 세그먼트 없음 → 주석 + 코멘트(예매자 관리와 같음) |
| `424:11945` 카메라 화면(회색 큰 상자) | `stage`(4:5, PC 4:3, `radius[6]`) + `CameraScanner`(라이브러리 finder) | — |
| `424:11968` 전체화면 전환(검정 버튼) | DS `Button variant="dark"` | — |
| `424:12001` QR코드 자리 · `424:12000` 문구 | `QrCode` 흰 카드 + 와이어 문구 그대로 | 카메라가 읽게 흰 바탕 |
| `108:4656`·`108:4693` 전체화면 + `<` | 같은 요소를 고정 층으로 + DS `Button` 아이콘(`chevron-left`) | 카메라를 다시 켜지 않음 |

**단계마다 비교**(`pnpm dev:mock` — ego-browser 390 첫 화면, 이후 카메라 권한 창 때문에 headless Playwright 390 · 1280, 가짜 카메라 = 캔버스 영상): 호스트 기본 · 결과 5종 · 티켓 QR 아님 · 네트워크 실패 · 권한 거부 · 전체화면, 관객 QR · 전체화면 · 뒤로가기. 와이어와 구조 · 순서 · 문구 같음. 다른 점: 세그먼트 → 밑줄 탭(결정 1), QR 자리 진한 회색 → 흰 카드(결정 6), 상단 안내/결과 카드(디자인 없음). 고친 것: 카메라를 못 켰을 때 "카메라에 비춰 주세요" 안내가 겹쳐 보이던 것

**결정** (🤖 Claude 판단 — 근거 / 되돌리려면)
1. 🤖 모드 전환은 DS `Tabs`(밑줄) — 와이어 세그먼트, DS에 없음(P13a-V 예매자 관리와 같음) / 코멘트 `424:11950`, `QrCheckInView`
2. 🤖 결과는 카메라 위 아래쪽 흰 카드(색 아이콘 `circle-check`/`circle-request`/`circle-reject` filled + 제목 + 설명 + 이름 · 티켓 · 티켓 번호 + [다음 스캔], 실패면 [다시 시도]) — design-requests "결과마다 아이콘 + 문구 한 줄 + 다음 스캔 버튼" 기본안 / `ScanResult`
3. 🤖 카메라는 결과가 떠 있어도 멈추지 않는다(다음 티켓을 비추면 결과가 바뀜). 같은 QR이 계속 보이면 라이브러리가 다시 부르지 않고(`allowMultiple` false), 그 위에 L 쿨다운 3초 — L이 연속 스캔을 전제로 설계됨 / `CameraScanner`에 `paused`를 주면 멈춤형
4. 🤖 판독 소리 없음 · 손전등/확대 버튼 없음 · 뒤 카메라 · QR 형식만 — 근거 없음(현장 소음 · 단순함) / `CameraScanner` props
5. 🤖 카메라 실패 문구 5종(권한 · 없음 · 사용 중 · 지원 안 함 · 그 밖) + [카메라 다시 켜기](지원 안 함은 버튼 없음) — 디자인 없음 / `camera-errors.ts`
6. 🤖 [관객이 스캔] QR은 흰 카드 위 검정(바깥 여백 16 = quiet zone), 전체화면은 흰 바탕 큰 QR(`min(70vw, 60vh, 480px)`) + 큰 글자 — 와이어 `108:4693` 흰 바탕 · 카메라 판독성 / `QrCheckIn.css` `qrCard`·`qrImageLarge`
7. 🤖 전체화면 = 화면 안 고정 층(셸을 덮음) + 되면 브라우저 Fullscreen API(iPhone Safari는 화면 안만). 뒤로가기 · [‹] · Esc로 닫힘 — 와이어 `108:4656`, patterns §6 / `useStageFullscreen`
8. 🤖 공연 상태로 막혔을 때(호스트 스캔 지난 · 준비중, 셀프 체크인 정산중 등)는 카메라/QR 자리에 `EmptyState` 문구 — 문구는 L 잠정 그대로 / 코멘트 `424:12001`
9. 🤖 PC(와이어 없음): 본문 최대 640 · 왼쪽 정렬 · PC 제목 "QR 체크인"(기본 정보 · 예매자 관리와 같은 머리), 카메라 상자 4:3 — design-requests PC 기본안("사이드바 + 본문, 최대 폭 제한") / `QrCheckIn.css` `page`·`stage`
10. ~~🤖 판독 값 주입 어댑터는 운영에서도 열려 있다~~ → **사용자 결정(2026-11-01, P14 회귀)**: 빌드 플래그 `NEXT_PUBLIC_QR_SCAN_INJECTION=1`일 때만 듣는다 — e2e·QA(`playwright.config.ts` webServer 빌드)와 `pnpm dev:mock`에서만 켜고, 운영·스테이징 이미지와 PR 게이트 빌드는 꺼진다(implementation-log "P14 — 회귀 · 레거시 URL · 검색 노출") / `scan-injection.ts` `QR_SCAN_INJECTION_ENABLED`
11. 🤖 판독 엔진: BarcodeDetector가 없는 브라우저(iPhone Safari 등)는 라이브러리 기본대로 zxing wasm(약 0.9MB)을 jsdelivr에서 받는다 — 자체 호스팅 · CSP 허용 목록은 P14 보안에서 정한다 / `setZXingModuleOverrides`로 `public/`에서 받게 바꿀 수 있다
12. 🤖 통계 칸 숫자는 불러오기 전 "–", 실패는 줄 아래 "통계를 불러오지 못했어요" + [통계 다시 시도], 스캔 뒤 다시 읽기 실패는 입장률 앞 "통계를 새로 고치지 못했어요 ·" — 디자인 없음 / `CheckInStats`

**Figma 코멘트(2026-11-01-impl, 와이어 파일)**: `424:11950` "[개발 · DS 컴포넌트로 구현] QR 체크인 모드 전환"(1989719584) · `424:11945` "[개발 · 디자인 없음] 호스트 스캔 결과·실패·카메라 권한 화면"(1989719587) · `424:12001` "[개발 · 디자인 없음] 관객이 스캔 — QR을 못 보여 줄 때"(1989719590)
**범위 밖**: 디자인 시스템 16:22Z → 17:25Z 판의 새 다이얼로그 컴포넌트 4개(다이얼로그-버튼하나 · Spinner · 다이얼로그 - 로딩 · 결제 요약)과 19:01Z 판(Checkbox Box 기본 테두리 #141413 → #b8b7b3 · Filter Chip 숫자 변형 2개) — design-system §8 미반영, 이 화면은 안 씀(관제탑에 알림). 대시보드 mock 포스터 깨짐(P11 그대로)
**검사**: typecheck · 바꾼 파일 eslint · `vitest related`(관련 테스트 없음) · e2e `hosting-checkin` · `hosting` 72/72 · QA `pnpm qa hosting-qr` 16/16(QR-1~7 · 4b × mobile · desktop, 수동 2). 스토리 · 전체 게이트는 PR CI

## P7-V — 체크아웃 · 입금 확인 다이얼로그 · 주문 완료 (뷰)

**상태**: done (2026-11-01, PR #63) — 스킬 `gui-implement`. 남은 것: 토스 앱 실기기 송금 링크(QA CHK-7 수동 — D2 뒤, progress "사용자 대기"), 스테이징 실주문 1회(L 상자, D2 뒤)
**근거(gui-screens §0)**: 전부 **GUI** — Ready 체크아웃 `564:4156` 모든 옵션 동일 · `567:9316` 유료옵션 · `567:9159` 무옵션 · `567:10452` 긴제목 · `567:8532` 개별 옵션 · `567:9468` 직접계좌이체(확인 모달), 주문 완료 `939:27829`. 무료 [신청하기]·무료 선착순은 GUI에 없어 같은 레이아웃에서 결제 블록만 뺐다(plan P7 ④). 열린 Design Sync #19·#29·#30(티켓탭 P8)은 이 화면과 겹치지 않음. PR 직전 #60(DS Box 미선택 색 — 반영함, `Closes #60`)·#61(DS Filter Chip — 예매자 관리, 범위 밖)이 새로 열림. 근거 노드 7개 PR 직전 다시 받음 — `567:8532`만 달라졌고 그 차이는 미선택 체크 원이 회색(#60 반영)
**디자인 시스템**: 기준 판 `2416531042358919300` → `2416566330909386505`(10-31T18:56Z) 비교 — Checkbox 미선택 테두리 `interaction/inactive`(반영), 새 다이얼로그 4종(버튼하나·로딩·결제 요약·Spinner)은 기존 `Popup`으로 됨(design-system §8 "2026-11-01(3)")
**변경**
- `features/audience/checkout/CheckoutView`(+ `.css.ts`): 모바일 하위 헤더(← + 공연 이름, `AudienceSubHeader` — GP-3 캐시) · 옵션적용(InfoRow first + second `Checkbox`, 수량 2 이상 + 옵션 있을 때만) · 예매정보(티켓 수만큼 DS `Accordion` "(i/n)", 동일 옵션이면 1번에만 옵션 칸, 개별이면 티켓마다 — 회색 판 안 `SelectButton` 예/아니오 · `Input` 주관식 · 예매자명 · 승인방식) · 결제정보(첫 줄 보라 "입금자명은 닉네임과 동일하게 해주세요" · 입금자명 · **입금은행** · 결제계좌 `InfoRow account` 복사 · 예금주) · 결제금액(티켓금액 · 옵션금액 · 선 · 총 결제금액 보라) · 결제방식(`SelectButton` 토스간편송금/계좌이체, 토스면 [토스 앱에서 송금하기]) · 하단 붙은 동의 `Checkbox` + [결제하기]/[신청하기]. 입금 확인은 DS 다이얼로그(`Popup` + `DepositSummary` 회색 판, [취소][결제완료], `useCloseOnBack`). 검증 실패면 첫 오류 티켓 아코디언을 열고 포커스. 폼 위 안내(제출 실패·수량 줄임)
- `OrderCompleteView`(+ `.css.ts`): 셸 로고 헤더 아래 `booking-complete` 일러스트 · "주문 완료!" · 안내 · [주문내역](Secondary) [티켓 페이지로](Primary) Large 같은 폭. 예매번호·상태·금액 줄 삭제(plan ⑤)
- `model/order-result.ts` `ORDER_RESULT_MESSAGE` → GUI 문구(승인 대기 둘) + 정한 문구(즉시 발급·그 밖). `src/ui` `CopyButton`이 `navigator.clipboard` 대신 `copyText`(patterns §9 폴백) — props 그대로. `Checkbox` 미선택 테두리(DS)
- 테스트: e2e `checkout.spec`(선택자·문구 — 완료 문구 `order-no` 대신 `order-result` `data-kind`), `hosting-guests.spec`·QA `hosting-guests` HG-12의 체크아웃 단계 선택자(동의 칸 · `alertdialog`). QA `qa/scenarios/checkout.qa.ts` CHK-1~19 — **27/27 통과**(mobile · desktop, 수동 1). e2e checkout · hosting-guests · mypage · event-detail 82/82, QA HG-12 2/2

**완료 기준 V ↔ 확인**

| 기준 | 확인 |
|---|---|
| 상세 → 선택 → 체크아웃 → 주문 생성 흐름 + P7 에러 분기 | QA CHK-1(상세 시트/PC 카드 → 체크아웃 → 확인 → 완료, 뒤로가기는 체크아웃 아님) · CHK-2~4 · CHK-8~10 · 에러 CHK-11~19(`Ticket_Item_400_1`·`Ticket_Item_400_6`·`Order_400_15`·`Order_400_22`·`Order_400_23`·`Order_400_26`·`Event_400_6`·무료 선착순 확정 실패·`Agreement_400_1`) |
| 체크아웃·주문 완료에 예매번호·티켓번호 없음, 결제정보에 은행명 | QA CHK-1 단계 2·3·6 |
| 토스 실기기 | 수동 CHK-7(D2 뒤) |

**ego-browser 확인(단계마다)에서 고친 것**: 아코디언·second 행이 맞닿는 곳의 선이 2px(둘 다 위·아래 선) → 위로 1px 겹침(`collapseTopLine`). QA에서: 완료 뒤에도 Next 16이 앞 화면(상세·체크아웃)을 숨긴 채 DOM에 남겨 `getByText`가 겹침 → 시나리오는 정확 일치·보이는 것만

**결정 — 🤖 Claude 판단**(근거 없음 / 무엇을 보고 / 되돌리려면)
1. 입금 확인 = DS `다이얼로그 - 결제 요약`(새 판)으로 — GUI `567:9468`의 342 회색 판 + 흰 카드 둘 + X는 커스텀이라 `Popup` + 회색 요약 판 하나, [취소][결제완료](`FIGMA-CUSTOM:` + 코멘트). 요약에 입금자명·결제방식·입금은행·계좌(복사)·예금주·금액 셋. 되돌리기: `DepositSummary`
2. 확인 다이얼로그에서 [결제완료]를 누르면 다이얼로그 기록 항목을 먼저 소비(`release`)하고 주문 — 성공하면 훅의 `replace`가 체크아웃 항목을 바꿔 뒤로가기가 상세로 간다. 실패하면 다이얼로그를 닫고 폼 위 안내. 요청 중 뒤로가기는 막지 못한다(짧은 창). 되돌리기: `onConfirmDeposit`
3. 수량 스테퍼를 두지 않는다 — GUI에 없고 수량은 상세(P6)에서 고른다. 수량이 상한보다 크면 훅이 줄이고 폼 위 "구매할 수 있는 수량에 맞춰 n매로 줄였어요." 되돌리기: `CheckoutForm`에 `Counter`
4. 동일 옵션이면 1번 티켓 아코디언에만 옵션 칸(GUI `564:4156`), 2번부터는 예매자명·승인방식만. 개별로 바꿨다 다시 켤 때 답이 다르면 확인 창 "1번 티켓 답으로 맞춤"(코멘트). 되돌리기: `onToggleSame`
5. 승인방식 값 — 승인형(두둥·무료 승인) "호스트 승인 후 확정"(GUI), 무료 선착순 "신청 즉시 확정"(정함). 예매자명 = 닉네임(입금자명과 같은 값)
6. 은행 줄 이름 "입금은행", 순서 입금자명 → 입금은행 → 결제계좌 → 예금주(plan ②)
7. 토스 — [토스간편송금]을 고르면 아래에 [토스 앱에서 송금하기](Secondary md 꽉) + 안내 한 줄. **`bankCode`가 null이면 [토스간편송금]을 숨긴다**(plan P7 L, 코드 수정 거리 #14의 숨김 절반 — `tossLink`·`bankCode`를 화면에서 판정, 훅·`payment.ts`는 그대로). 토스 은행 값 매핑은 실기기 뒤(B3). 되돌리기: `PaymentChannelField` `tossAvailable`
8. PC(1024~) — 그림 없음. 한 열 가운데 640, 제목 h1 "<공연명> 결제하기"(모바일은 숨긴 h1 + 헤더 제목). 동의 + CTA는 하단에 붙인다(모바일·PC 같게). 되돌리기: `CheckoutView.css.ts` `page`·`title`·`bottomBar`
9. 폼 위 안내 판 — 옅은 붉은 바탕(`status.warningSubtle`) + 붉은 글자(제출 실패), 회색 글자(수량 줄임). 칸 오류는 칸 아래 붉은 글자(Input `error`, 예/아니오는 아래 글). 되돌리기: `errorBanner`
10. 주관식 자리표시 "답변을 입력해 주세요"(GUI "stakeholder"는 자리표시 견본). 무료 티켓 화면에도 같은 동의 줄(환불/취소 규정)
11. 주문 완료 PC — 같은 묶음을 390폭 가운데. 즉시 발급 "티켓이 발급됐어요. 티켓 페이지에서 확인해 주세요!", 그 밖 "주문 상태는 주문내역에서 확인해 주세요."(코멘트)
12. 약관 표시 의무(legal-copy B-1·A-5·A-6·A-7)는 계획에 자리가 없어 넣지 않았다(사용자 결정 — 계획 그대로). 주문 동의 칸 Q42 기본안대로 없음(`HOST_PROVISION_FIELD`·`DUDOONG_NOTICE_FIELD` false), `AGREEMENT_VERSION` 그대로. 체크아웃 하단 "판매정보"(Q34) 넣지 않음
13. DS 새 판 Checkbox 미선택 테두리를 이 PR에서 반영(쓰는 화면이 이 화면 — 작은 변경). PR 직전에 같은 변경의 이슈 #60이 들어와 `Closes #60`. 되돌리기: `Checkbox.css.ts` 한 줄

**Figma 코멘트**(기록부 `2026-11-01-impl`): `[개발 · DS 컴포넌트로 구현]` GUI `567:9756` 입금 확인 창(`1989720505`) / `[개발 · 디자인 없음]` `567:8004` 토스간편송금을 골랐을 때(`1989720508`) · `567:1245` 동일 옵션 다시 켤 때(`1989720512`) · `567:8010` 결제 버튼 · 무료 · PC · 오류 안내(`1989720514`) · `939:28045` 즉시 발급 문구(`1989720515`). `FIGMA-CUSTOM:` 1줄(→ DS)

**범위 밖(고치지 않음)**: 주문상세(P9 — `/orders/[uuid]` 쿼리 없는 화면), 토스 은행 값 매핑(B3 실기기 뒤), full-page 캡처에서 하단 붙은 바가 중간에 찍히는 것(캡처 방식 — 실제 화면은 아래 고정)

## P5a-V — 공연홈 · 공연 리스트 · 태그 패널 (뷰)

**상태**: done (2026-11-01, PR #66) — 스킬 `gui-implement`. 남은 것 없음(Kartrider 글꼴은 design-system §1 라이선스 확인 대기 — 공용)
**근거(gui-screens §0)**: 전부 **GUI** — Ready 공연홈 `759:22391`, 예매하기 `759:7895`, 예매하기 - 태그선택 `759:11869`(2026-11-01 `figma_nodes.py ready`로 다시 확인 — 지금 Ready 90개). PC는 GUI가 없어 와이어 `626:19888`(공연홈) · `640:1032`·`640:1425`(공연 둘러보기) 배치를 따랐다. 열린 Design Sync 중 이 화면 것 없음 — #61(DS Filter Chip `number` 변형, 예매자 관리용)은 이 화면이 쓰지 않아 DS 세션 몫으로 둠
**디자인 시스템**: 기준 `2416566330909386505`(10-31T18:56Z) 뒤 판(18:59 · 19:01 · 19:15Z) — Filter Chip `number` 변형 2개(#61) · Tabs 3·4개 항목뿐. 이 화면 영향 없음(design-system.md는 DS 세션 몫이라 고치지 않음)
**변경**
- `src/ui/components/ConcertCard/`(새 폴더 — DS ConcertCard): 카드 전체 `next/link` · 포스터 163:231 모서리 8(없거나 못 읽으면 빈 상자, Q26) · 날짜 `labelSm` 보조색 + 끝에 `LinkProgress`(링크 이동 표시) · 제목 `headingMd2Emphasized` + display 글꼴 2줄 말줄임. 스토리 4
- `src/ui/components/LoadMoreSentinel/`: 공연준비 홈 전용(`features/hosting/home/ui`)이던 것을 두 번째 화면이 쓰게 돼 올림(주석의 규칙대로) — 코드 그대로, `HostingHomeView` import만 바꿈. 스토리 4
- `features/audience/home/HomeView`(+ `.css.ts`, `assets/home-hero-780.jpg`·`-1170.jpg`): 숨은 h1 "두둥" · 히어로(GUI 그룹 `759:22590`을 REST로 내보낸 PNG → JPG 2·3배, `srcSet`) · "더 많은 공연 둘러보기 →" 한 링크(→ `/events`, 원형 화살표 = DS round Button 30) · 가로 캐러셀(scroll-snap, 모바일 163 · 간격 16, PC 282 · 간격 24, 본문 1200 왼쪽에서 화면 끝까지) · 빈 문구 · ↑
- `EventListView`(+ `.css.ts`): PC 위 `login` 일러스트 128 · `SearchField`(PC 가운데 600, 지우기 = 바로 적용) · `Popover` + `FilterChip`(선택 수 배지) · "지난공연보기" + `Toggle`(switch) · "공연임박순" 고정 글자 · 격자 2/3(600~)/4(1024~)열 · 첫 페이지 스켈레톤 6 · 빈(`no-search-result`) · 실패 + [다시 시도] · `LoadMoreSentinel` · ↑. 헤더 검색 아이콘 숨김(`NO_SEARCH_ATTR` — 셸 CSS `:has`, 경로를 읽지 않음)
- `ui/TagPanel`(+ `.css.ts`): GE-11 응답 순서대로 분류 묶음(`role=group`) · 구분선 · 첫 묶음 머리 오른쪽 "초기화"(고른 것 없으면 비활성) · 태그 글자 버튼 4열(`aria-pressed`, 고른 것 primary · 아니면 tertiary) · 로딩/실패/없음. `ui/ScrollTopButton`(DS Fab 40, 움직임 줄이기면 즉시). `model/card-date.ts`(`2026.01.01 수요일 (18:00)` — `api/shared/date` 포맷 조합)
- 셸 `AudienceShell.css.ts` `NO_SEARCH_ATTR` 한 규칙(데이터·링크 그대로)
- 테스트: e2e `event-list.spec` 선택자만(태그 칩은 [태그 ▾] 팝오버 안, 지난공연은 switch "지난공연보기"). QA `home.qa.ts` 다시 씀(HOME-1 히어로·캐러셀·하이드레이션 0 · PC 1440, HOME-5 링크·가로 넘침) — **8/8**(수동 1), 새 `events.qa.ts` EVL-1~10 — **19/19**. e2e event-list · home · shell · seo · event-detail · host-home · hosting 138/138, QA shell 10/10 · hosting-home 18/18

**완료 기준 V ↔ 확인**

| 기준 | 확인 |
|---|---|
| 하이드레이션 경고 0 | QA HOME-1 · EVL-1 단계 "하이드레이션 경고가 없다"(mobile · desktop 1440, 콘솔 0건) |
| 링크 이동 진행 표시(`(public)`에 `loading.tsx` 없이) | ConcertCard 안 `LinkProgress` — QA EVL-10(이동), 스토리 LinkProgress |
| 공연홈·리스트·태그 패널 · PC 배치 | QA HOME-1 · HOME-5 · EVL-1 · EVL-2(패널 · 배지 · 주소 · 초기화 · Esc) · EVL-3(토글 · 검색 · 지우기) · EVL-4(무한 스크롤 · ↑) · EVL-9(700 → 3열) · 빈/실패 EVL-5~8 |

**단계마다 비교(ego-browser, `pnpm dev:mock`)** — 공연홈 390(Figma `759:22391`과 히어로 · 머리 20 Bold · 화살표 30 · 카드 163/16 같음) · 700 · 1440, 리스트 390(검색 · 칩 행 · 2열 · ↑ 위치 `759:7895`과 같음) · 태그 패널 390(위치 칩 아래 8, 4열 · 구분선 · 초기화 `759:11869`과 같음 — 모서리·그림자만 DS) · 1440(와이어 `640:1032` 배치). 고친 것: 히어로 양옆 색을 그림 가장자리(#5881F7)에 가장 가까운 토큰으로

**결정 — 🤖 Claude 판단**(근거 없음 / 무엇을 보고 / 되돌리려면)
1. "두둥 소개"(GUI `759:22549` — 빈 파란 상자 + →)는 그리지 않음 / 내용·목적지 미정(figma-structure 개발 메모, Q4 묶음) / `HomeView`에 섹션 추가
2. 600 이상 히어로 = 600 정사각 가운데 + 양옆 원시 색 Blue 300(Figma 사각형 #5B85FF는 변수 없음 — 반올림, `FIGMA-CUSTOM:`) / 와이어는 전체 폭 큰 상자 / `HomeView.css` `hero`·`heroImage`
3. 히어로 그림 = GUI 그룹 `759:22590`을 그대로 내보낸 JPG(780 · 1170, q75 — 노이즈 질감이라 170·410KB). `next/image` 최적화는 nginx가 막아 `<img srcSet>`(v1 #378) / `assets/`
4. 섹션 → 화살표(30) · ↑(40)는 DS round Button(코드 Fab 56)을 Figma 인스턴스 크기로 줄임(크기 변형이 DS에 없음) / `moreArrow`·`ScrollTopButton.css`
5. 태그 패널 상자 = DS Popover(모서리 12 · 그림자 · 진한 테두리 — Figma 8 · 옅은 테두리, `FIGMA-CUSTOM:` + 코멘트), 글자 칸은 커스텀 4열(DS TagButton은 칩 모양이라 구조가 다름) / `TagPanel`
6. "초기화"는 첫 분류 머리 오른쪽(GUI 그대로) · 고른 것 없으면 비활성, 태그 hover = 한 단계 진한 회색, 긴 이름은 칸 안 줄바꿈 / `TagPanel.css`
7. "지난공연보기" → 토글 순서는 GUI 모바일대로 모든 폭(와이어 PC는 토글 → 글자) / `EventListView`
8. 검색칸 자리표시 "검색어를 입력해주세요"(GUI, PC 와이어 "찾고 싶은 공연 제목이나 호스트를…"과 다름 — 한 DOM이라 GUI) / `EventListView`
9. 리스트 상태 — 스켈레톤 6장, 빈 "조건에 맞는 공연이 없어요."(+ `no-search-result`), 실패 "공연 목록을 불러오지 못했어요." + [다시 시도], 태그 실패 "태그를 불러오지 못했어요." / 디자인 없음(코멘트)
10. 공연홈 빈 문구 "예정된 공연이 없어요."(L 그대로), PC 캐러셀 카드 282 · 간격 24(와이어 실측), ↑는 공연홈 모든 폭(GUI 모바일 공연홈에는 없음) / `HomeView`
11. `/events`에서 헤더 검색 아이콘 숨김(GUI `basic title (no search)` · PC 와이어도 없음) — 셸 CSS `:has([data-shell-no-search])`, 아이콘의 `href`·`aria-label`을 선택자로 / `AudienceShell.css` `NO_SEARCH_ATTR`
12. 포스터 없음/깨짐 = `surface.imageBg` 빈 상자(Q26 기본안 — `poster-placeholder` 그림을 쓰지 않음) / `ConcertCard` `Poster`
13. `LoadMoreSentinel`을 `src/ui` 새 폴더로 올림(두 번째 사용처 — 원래 주석의 규칙) / 되돌리려면 화면별 복사
14. ConcertCard 제목 = `headingMd2Emphasized`(18/130%) + display 글꼴(Kartrider 스택) — Title 18 프리셋 없음(design-system §5 요청) / `ConcertCard.css` `title`

**Figma 코멘트**(기록부 `2026-11-01-impl`): `[개발 · DS 컴포넌트로 구현]` GUI `759:12049` 태그 패널 상자(`1989724388`) / `[개발 · 디자인 없음]` `759:12054` 태그 패널 상태(`1989724391`) · `759:7993` 공연 목록 상태·폭(`1989724392`) · `759:22590` 넓은 화면 히어로(`1989724411`) · `759:22549` 두둥 소개(`1989724414`) · `759:22414` 캐러셀 상태(`1989724416`). `FIGMA-CUSTOM:` 3줄(→ DS 1 · 커스텀 2)

**범위 밖(고치지 않음)**: Kartrider 글꼴 미탑재(제목이 Pretendard로 보임 — design-system §1 라이선스), DS `SearchField` 돋보기가 Figma 20 회색보다 작게 보임(공용 컴포넌트), dev 서버 "Next.js encountered the unstable value `Date.now()` while prerendering"(`<Prefetch>` 서버 조회 — 이 PR 전부터, P11-V 기록과 같음), mock 포스터 주소가 안 열려 QA 캡처의 포스터가 모두 빈 상자(목 데이터), 공연준비 홈 등 `LoadMoreSentinel`의 다른 사용처 모양(그대로)

## P5c-V — 호스트 홈(공개) · 관심(♡) · 관리 버튼 · 멤버 아바타 줄 (뷰)

**상태**: done (2026-11-01, PR #67) — 스킬 `gui-implement`. 남은 것 없음(그려지지 않은 상태는 Figma 코멘트로 물음)
**근거(gui-screens §0)**: **와이어** — GUI Ready for dev 88개(2026-10-31T19:18Z 판)에 호스트 홈 프레임이 없다(`741:30896` `ready --contains` → Ready 밖). 와이어 `503:30867` 마스터·매니저 · `529:34027` 멤버 · `503:30477` 관객(섹션 `호스트홈_v1.0` `503:30368`). PC 와이어 없음 → 관객 PC 규칙(1024~, `Container` 최대 폭). 열린 Design Sync 이슈 #19·#29·#30·#61은 이 화면과 무관. 디자인 시스템은 기준 버전 `2416576694112599706` 그대로
**변경**
- `features/shared/host-home/HostHomeView`(+`.css.ts`) — L 최소 마크업을 화면으로: 배너(`coverImageUrl`, 없으면 회색) + 오른쪽 위 ⚙ 링크 · 원형 로고 `Avatar` 80(배너에 반쯤 걸침) · 이름 h1 + ♡(익명 `LoginRequiredLink`, 확정 전·viewer 실패 비활성, 관심 중 `aria-pressed` → 채운 하트) · 멤버 수·개설일(아이콘 + 읽기 프로그램용 뜻) · 소개 · 연락처 아이콘 원 → 연락처 시트 · viewer 실패 안내 + [다시 시도](`retryViewer`) · `ListHeader` [멤버 >](GH-6, `myRole` 있을 때만) + 아바타 가로 줄 · `ListHeader` 공연 리스트 + 가로 카드 줄(스켈레톤 3장 → 카드, 끝 sentinel이 보이면 다음 페이지, 실패면 재시도 버튼) · 빈 상태 `EmptyState` · 오른쪽 아래 고정 [+ 새 공연 만들기](`button({variant:'dark'})` 링크). ⚙·[새 공연 만들기]는 `nav[aria-label="호스트 관리"]` 하나에(L 마크업·e2e 그대로)
- `ui/HostEventCard`(+`.css.ts`) — DS `ConcertCard`(#66에서 `src/ui`로 올라옴) + 상태 칩(`Chip` — 공연준비 홈과 같은 색 대응, `features/hosting`은 가져오지 않아 여기 둠). 카드 전체가 링크(`hostEventHref`). 칸 폭만 정한다
- `src/ui/components/ConcertCard`에 `badge?: ReactNode`(포스터 왼쪽 위 얹는 표시)를 **더했다**(기존 props 그대로) + 스토리 `WithBadge`
- `ui/HostContactsOverlay` — `ResponsiveOverlay`(모바일 시트 · PC 모달) + 호스트 사진·이름 + `ContactList`(P5b-V). 본문이 `useHostHome`을 다시 읽는다(캐시 공유 — 요청 없음, 시트가 열린 동안 viewer가 확정되면 원문으로)
- L(훅·규칙) 변경 없음. QA `qa/scenarios/host-home.qa.ts`(HH-1~7). 새 `src/ui` 컴포넌트 없음(ConcertCard `badge` 스토리만)

**완료 기준 V ↔ 확인**

| 기준 | 확인 |
|---|---|
| 비로그인 시점 렌더 | QA HH-1(♡ 로그인 링크 · 관리 없음 · 멤버 줄 없음 · 공개 공연만 · 연락처 가린 값 + 로그인 안내) |
| 관객(로그인 비멤버) | QA HH-2(♡ 눌러 채움 · 관리·멤버 없음 · 연락처 원문) |
| 일반 멤버 | QA HH-3([멤버 >] · 아바타 줄 · ⚙/FAB 없음 · 준비중 → `/hosting/events/140`) |
| 매니저 | QA HH-4(⚙ · [새 공연 만들기] · 멤버 줄) |
| 마스터 | QA HH-5(같은 화면 · PC 1440) |
| (더) 빈 상태 · viewer 실패 | QA HH-6 · HH-7 |

**단계마다 비교(ego-browser, `pnpm dev:mock`)**: 마스터 390 · 1200 · 1440, 비로그인 1200, 관심 중(호스트 12) 390, 연락처 모달 1200 — 와이어 3시점과 구조·순서 같음. 다른 점: "공연 리스트 >"의 ›를 뺐다(목적지 없음), 섹션 제목은 DS `ListHeader`(Heading/sm)라 와이어보다 작다, mock 이미지(배너·로고·포스터 일부)는 dev 이미지 서버가 없어 깨져 보인다(다른 화면과 같음).

**결정** (🤖 Claude 판단 — 근거 / 되돌리려면)
1. 🤖 PC(1024~)는 모바일과 같은 세로 배치를 `Container` 안에, 배너 높이 280 · 모서리 `radius[5]` — 와이어·Ready GUI에 PC가 없음, 관객 PC 규칙(patterns §1) / `HostHomeView.css.ts` `banner`
2. 🤖 ♡ 관심 중은 선 아이콘 안을 `brand.primary`로 채운다 — DS `favorite`은 outline만 / `globalStyle(... svg path)` 한 줄, filled 아이콘이 생기면 `variant`로
3. 🤖 연락처 아이콘은 어느 것을 눌러도 연락처 시트(아이콘 + 값 행)를 연다 — 와이어에 누른 뒤가 없고, 가린 값(Q41 안내)·긴 값을 보여 줄 곳이 필요. 공연 상세 [문의하기]와 같은 모양 / 아이콘마다 `c.href`로 바로 열기
4. 🤖 "공연 리스트 >"의 ›를 뺐다 — 호스트 공연 전체 목록 화면이 계획에 없다. 가로 줄 끝에 닿으면 다음 페이지를 읽는다(GH-14 무한) / 목적지가 생기면 `ListHeader` 제목을 링크로
5. 🤖 [멤버 >]는 `/hosting/hosts/[id]/members`(L `hostManageActions` members) — 멤버 화면은 P10b, 여기선 링크만
6. 🤖 관리 버튼(⚙·FAB)은 viewer 확정 전에 **그리지 않는다**(비활성 자리 대신) — 비멤버에게 잠깐 보였다 사라지는 것보다 낫고, 자리가 배너 위·화면 고정이라 밀림이 없다(L 최소 마크업도 같았다). ♡는 계획대로 비활성 / `manage.status === 'pending'`일 때 비활성 버튼을 그린다
7. 🤖 viewer 실패 문구 "내 관심·권한 정보를 불러오지 못했어요." + [다시 시도] · 공연 목록 실패 "공연을 불러오지 못했어요." · 빈 상태는 L 문구 "두둥! 등록한 공연이 없습니다."(GUI `741:30970`은 Ready 아님 — 문구 미확인) / 상수 `HOST_EVENTS_EMPTY`·본문 글자
8. 🤖 공연 카드 폭 모바일 148(와이어) · PC 200, 카드 모양은 DS `ConcertCard`(날짜 → 제목 순서, 와이어는 제목 → 날짜), 멤버 아바타 52 · 로고 테두리 흰 2px / `HostEventCard.css.ts`·`HostHomeView.css.ts`
9. 🤖 GH-3 공개 `members`(백엔드 #811)는 쓰지 않는다 — 계획 GH-6(멤버만) 그대로, 관객 와이어도 멤버 줄이 없다 / 스키마에 `members`를 더하고 `!h.members` 분기에 공개 요약
10. 🤖 가로 줄 끝 다음 페이지는 `src/ui` `LoadMoreSentinel`(#66) 대신 화면 안 `EventsTail` — 공용 것은 세로 목록용(위아래 여백 · 안내 문구 줄)이라 가로 줄 끝 48px 칸에 맞지 않음 / 공용 것에 가로 변형을 더하면 바꾼다

**Figma 코멘트**(기록부 `2026-11-01-impl`): `[개발 · 디자인 없음]` 와이어 `503:30867` 호스트 홈 — 그려지지 않은 상태·동작(♡ 누른 뒤 · "공연 리스트 >" 목적지 · 연락처 아이콘 동작 · PC · 로딩/빈/실패, `1989725245`). `FIGMA-CUSTOM:` 없음(공연 카드는 처음 커스텀이었다가 main #66의 DS `ConcertCard`로 바꿈)
**검사**: typecheck · eslint(바꾼 파일) · `pnpm qa host-home` 14/14 · e2e `host-home`·`seo`·`hosting`·`notifications` 92/92(마크업을 바꿔도 선택자 그대로 통과). 전체 게이트는 PR CI
**범위 밖(고치지 않음)**: dev mock 이미지 주소(`MOCK_IMAGE_ORIGIN`)가 dev·QA에서 깨져 보이는 것(공용 fixture). 공연준비 홈 `eventChipOf`와 칩 대응이 두 벌(`features/hosting` ↔ `features/shared` import 금지) — 셋째가 생기면 `src/ui`·`api` 쪽으로

## P8-V — 티켓탭 · 입장 QR 층 · 선물 취소/반환 확인 (뷰)

**상태**: done (2026-11-01, PR #68) — 스킬 `gui-implement`. 남은 것: 실기기 스와이프·QR 판독(QA TIX-10 수동, D2 뒤)
**근거(gui-screens §0)**: 전부 **GUI** — Ready 섹션 `908:3276` 티켓페이지 GUI 적용(`figma_nodes.py ready --contains`로 확인, GUI lastModified 2026-10-31T19:18Z 그대로). 프레임 12장: 사용가능 3종 이상 `908:10027` · 한 주문 2장 이상 `908:11275`·`908:22658` · 입장 QR `908:11335` · 선물중 `908:16571` · 선물 취소 확인 `908:21252` · 입장완료 `908:16734` · 선물 수신자 `908:23011` · 반송 확인 `908:23087` · 승인거절 `939:25571` · 승인대기 `939:25698`(#30) · 공연중 `939:25755` · 티켓 없음 `908:3137`. 선물하기 보내기·링크 생성·취소 완료 프레임은 P8b-V 몫. 메모 `908:11393`(#29 근거)
**디자인 이슈**: #29(`Design: 수정` — 정렬 라벨 "공연임박순" 삭제 · 유료옵션 금액 표시 없음) · #30(`Design: 신규 화면` — 승인대기 칩 cyan) 반영 → `Closes`. #19(선물하기)는 P8b-V. #61(DS Filter Chip)은 이 화면이 쓰지 않음
**디자인 시스템**: 기준 `2416576694112599706`(10-31T19:15Z) 그대로 — 바뀐 것 없음

**변경**
- `features/audience/ticket/TicketTabView.tsx`(P8-L 최소 마크업 → GUI): 숨은 h1 · 공지 바(새 승인 → `role=status` NEW + [티켓보기 →]로 그 주문 카드까지 넘김, 없으면 Notice 기본 문구) · "탭하여 입장 QR 보기"(지금 카드가 열 수 있을 때만 — 승인대기·거절 프레임에 없음) · 묶음 카드 가로 캐러셀 · 지금 카드의 공연명(`title`)·일시(`2026.01.01.화 18:00`)·티켓 이름·[주문상세] · 빈 상태(`no-ticket` + "이용 가능한 티켓이 없어요" + [공연 둘러보기] → `/`)
- `ui/useSnapCarousel.ts`: CSS scroll-snap 캐러셀 — 가운데에 가장 가까운 칸이 지금 칸(스크롤 위치만 읽음, 화면 크기 JS 분기 없음), `scrollTo(i)`
- `ui/PosterCard.tsx`: 포스터 294×416 모서리 16 · 그림자 · 한 주문 2장 이상이면 뒤에 4.7° 기운 카드(포스터 + 검정 40%) · 오른쪽 위 상태 칩. 가운데가 아닌 카드를 누르면 넘기기만
- `ui/ticket-chips.tsx`: 상태별 개수 칩(`tag_v2` sm · round · weak) — tone → 색, 상태가 섞이거나 2장 이상이면 "승인완료 2". 공연 진행 중이면 "공연중 ON AIR"(violet fill)가 승인완료 칩 자리
- `ui/TicketQrLayer.tsx`: 입장 QR 층(QR 전체화면) — Radix Dialog(포커스 가둠 · Esc) + `useCloseOnBack` + 바깥 탭 닫기(카드·버튼은 `data-keep-open`, 포털 시트 안 클릭은 무시). 카드가 티켓탭의 같은 자리에 오도록 위 여백을 연 쪽이 잰다. 묶음 안 티켓을 넘김(`(n/m)`, 이웃은 #DDDCDA 빈 카드) — **지금 칸의 티켓만 T-2**(또는 선물 완료 GG-7a). 뒷면: QR(`QrCode` 재사용, 220) + 티켓 번호(검정 120×30) + "입장 QR을 찍어주세요" · 선물중 그림 + "선물중인 티켓" · 입장 완료 회색 티켓 그림 + 회색 번호 + "입장 완료 티켓" · 그 밖은 P8-L 안내 문구. 층 아래 공연 정보는 밝은 글자
- `ui/TicketGiftButton.tsx`: 층 왼쪽 위 DS Button secondary md 아이콘 — `canGift` 선물(시트 안에 P8b-L 최소 마크업 `SendGiftSection` — 보내기 GUI는 P8b-V) · 대기 중 선물 → [선물 취소](공연 끝난 선물은 "회수") 확인 시트 · `canReturn` → [선물 반환] 확인 시트 · 그 밖 꺼짐. 시트는 DS `BottomSheet` + Primary lg
- `ui/EventInfo.tsx` · `ui/TicketTab.css.ts`. `api/shared/date.ts` `formatKstDotDateWeekdayTime` 추가
- 테스트: e2e `tickets.spec` 선택자만(카드 → `입장 QR 보기` → `dialog "입장 QR"`, QR은 `data-value`, 선물 보내기는 시트 안). QA 새 `tickets.qa.ts` TIX-1~9 — **13/13**(수동 1). e2e tickets · notifications · seo · gift-landing 42/42

**완료 기준 V ↔ 확인**

| 기준 | 확인 |
|---|---|
| `state` 11값 렌더 | QA TIX-1 — 상태마다 묶음 하나(T-1 mock)로 11값의 칩 문구와(티켓 있는 9값은) 카드 뒷면을 모두 찍음 |
| 카드 스와이프(N/M 페이저) · 상태별 개수 배지 · 공지 바 · QR 전체화면 | TIX-2(공지 바 · #29) · TIX-3([티켓보기 →] · 겹친 카드 · 개수 칩) · TIX-4((1/3)→(2/3)→(3/3) · 바깥 탭 닫기 · T-2는 연 티켓만) · TIX-5/6(선물 취소 · 반환) · TIX-7(빈) · TIX-8(실패) · TIX-9(PC) |

**단계마다 비교(ego-browser, `pnpm dev:mock`, 390 · 1280)** — 카드 캐러셀(`908:10027`·`908:11275`과 카드 294/이웃 200 · 간격 24 · 칩 위치 같음) · 입장 QR(`908:11335` — 선물 버튼 46 · 뒷면 · 번호 · 문구 · 공연 정보 흰 글자 같음) · 선물중(`908:16571`) · 선물 취소 시트(`908:21252`, DS 시트라 제목 왼쪽 정렬). 고친 것: 캐러셀 칸 위치 기준(`position: relative`), 넘길 때 캐러셀이 다시 마운트되던 것(상세 조회를 캐러셀 밖으로), 층이 시트를 덮던 z-index(층을 시트와 같은 단), 층이 열리면 티켓탭 힌트 숨김

**결정 — 🤖 Claude 판단**(근거 없음 / 무엇을 보고 / 되돌리려면)
1. 상태 칩 색 — Figma에 있는 승인완료 green · 승인대기 cyan · 승인거절 red 밖의 상태는 P8-L tone별로(선물 대기중·받은 선물 purple, 환불 요청 cyan, 선물 만료·취소됨 red, 선물완료·입장 완료·환불 완료·UNKNOWN grey) / L의 tone · `tag_v2` 6색 / `ticket-chips.tsx` `TONE_COLOR`
2. 상태가 섞인 묶음 · 2장 이상은 칩을 위아래로 쌓고 개수를 붙임(Figma는 칩 하나 · 와이어 `455:8958` "승인완료 ③") / `TicketStateChips` `showCount`
3. 공연중 ON AIR 칩은 `event.displayStatus === 'ONGOING'`일 때 승인완료 칩 자리(다른 상태 칩은 남김) / 와이어 "공연중"은 공연 표시 상태(plan P8) / `TicketStateChips`
4. 공지 바는 T-3이 주는 두 가지만(Q55 기본안) — 승인대기·거절·공연중 문구는 서버 값이 없어 그리지 않음 / Figma 코멘트 `939:29864` / `TicketTabView` 공지 바
5. 입장 완료 티켓은 `qrValue`가 와도 QR 대신 Figma 회색 뒷면(`908:16734`) — P8-L은 QR을 그리게 했다 / `BackArt`
6. 뒷면이 Figma에 없는 상태(선물 만료 · 선물완료 · 취소 · 환불 · 삭제된 공연)는 그림(선물 계열 `gift`, 나머지 `no-ticket`) + 번호 + P8-L 안내 문구, 불러오는 중은 스피너 / Figma 코멘트 `908:16587` / `BackFace`
7. 공연이 끝난 대기 중 선물(GIFT_EXPIRED)의 확인 시트 문구는 "취소" → "회수" / P8-L 안내 문구("선물을 회수해 주세요") / `TicketGiftButton` `verb`
8. [선물하기]는 P8b-V 전까지 바텀시트 안에 P8b-L 최소 마크업(메모 · 선물하기 · 링크) / 작업 지시 "자리만" + e2e 선물 흐름 유지 / P8b-V가 시트 내용을 GUI `908:12032`로 바꾼다
9. 포스터 없음 · 깨짐 = 빈 상자(Q26 기본안 · P5a ConcertCard와 같게) / `PosterCard`
10. PC(1024~) = 모바일 배치 그대로 가운데(공지 바 · 정보 390, 캐러셀은 화면 폭 전체) / 와이어 `671:7048`은 카드 3장 가로 — 디자인 없음 코멘트 `908:11286` / `TicketTab.css`
11. 공지 바 #202020(직접 값) → 가장 가까운 의미 색 Neutral 700(`surface.inverseHover`), 이웃 카드 · 입장 완료 번호 #DDDCDA → `interaction.disabled`(Neutral 200) / `TicketTab.css`
12. 입장 QR 층 = Radix Dialog(포커스 · Esc) + 뒤로가기 닫기, 바깥 탭 닫기는 카드·버튼 밖 아무 곳. 층은 시트와 같은 z 단(선물 시트가 위에) / patterns §6 · `TicketQrLayer`
13. [공연 둘러보기] → `/`(공연홈) / Figma 목적지 없음 — P7 주문 완료와 같은 홈 / `TicketTabView` 빈 상태

**Figma 코멘트**(기록부 `2026-11-01-impl`): `[개발 · DS 컴포넌트로 구현]` GUI `908:21340` 선물 취소·반환 확인 시트(`1989727899`) / `[개발 · 디자인 없음]` `939:29864` 공지 바 변형(`1989727892`) · `908:22655` 상태 칩 나머지 색 · 여러 상태(`1989727894`) · `908:16587` 뒷면 나머지 상태(`1989727895`) · `908:11286` PC 폭(`1989727896`). `FIGMA-CUSTOM:` 5줄(→ DS 2 · 커스텀 3)

**범위 밖(고치지 않음)**: Kartrider 글꼴 미탑재(공연명이 Pretendard), DS `EmptyState` 문구가 Figma(옅은 회색 · 큰 글자)보다 진함(공용 컴포넌트), DS `BottomSheet` 제목 왼쪽 정렬 · 손잡이 화살표(공용 — 코멘트), mock 포스터 주소가 안 열려 캡처의 카드가 빈 상자(목 데이터), 층이 열려도 티켓탭의 겹친 카드 모서리가 딤 아래로 비침(Figma 입장 QR 프레임에는 겹친 카드가 없음 — 층 아래 원래 화면)

## P10b-V — 호스트 설정 · 멤버 관리 · 초대 · 역할 변경 · 양도 · 권한 가이드 (뷰)

**상태**: done (2026-11-01, PR #69) — 스킬 `gui-implement`. 남은 것 없음(그려지지 않은 상태는 Figma 코멘트로 물음). 이 PR로 그룹 D(관객 조회) 끝
**근거(gui-screens §0)**: **와이어** — 설정 GUI `741:31172`는 Ready 밖(`ready --contains`, GUI 2026-10-31T19:18Z 판), 멤버 GUI 없음. 와이어 `503:32374`([매니저뷰] 호스트 홈_설정) · 멤버 흐름 `503:30866`(호스트_마스터v1.0 — 목록 `503:30922` · ⋮ `503:31732` · 권한 변경 `503:31833` · 완료 `503:31972` · 양도 `503:32075` · 완료 `503:32266` · 초대 `503:31067`/`503:32779` · 권한 가이드 `503:30950`). 열린 Design Sync 이슈 #19·#29·#30·#61은 무관. 디자인 시스템 기준 버전 `2416576694112599706` 그대로
**변경**
- `features/hosting/host/HostSettingsView` — L 최소 마크업을 화면으로: `Header`("호스트 설정", ← 호스트 홈) · 호스트 이름* · 소개글 · 호스트 대표 연락처*(유형 `Dropdown` + 값 `Input` + ✕, [문의처 추가] — P10a 호스트 만들기와 같은 줄) · 호스트 이미지(프로필 · 커버 DS `DropZone`, [기본 이미지로] · 실패 시 [다시 올리기]) · 하단 고정 [저장](P11 `EditorBottomBar` — 미리보기 없이) · 이탈 확인(`useLeaveGuard`) · 저장 토스트. 일반 멤버는 읽기 전용(칸 잠금, 버튼 없음)
- `features/hosting/host/HostMembersView` — `Header`("멤버") · [ⓘ 멤버 권한이란?] → 권한 가이드 `Modal` + `DataTable` · 멤버 줄(`Avatar` 45 · 이름 · 역할 — 일반은 와이어대로 글자 없음(읽기 프로그램용만)) · ⋮ `DropdownMenu`(권한 변경 · 마스터 양도 · 멤버 삭제 — `memberActionsOf`) · 각 확인은 `openConfirm`(DS Popup) · 완료 토스트 · 오른쪽 아래 고정 [+ 멤버 초대하기] → 초대 `Modal`(이메일 1칸 + 역할 `Dropdown` + [초대하기], 실패 사유는 칸 아래)
- `HostManage.css.ts` 새로(와이어 수준 배치만). `features/hosting/event/ui/EditorParts` `EditorBottomBar`에 `onPreview?`(없으면 [미리보기] 없음) · `saveLabel?`을 **더했다**(P11 호출 그대로)
- L(훅·규칙) 변경 없음. 새 `src/ui` 컴포넌트 없음(스토리 없음). QA `qa/scenarios/host-settings.qa.ts`(HS-1~14). e2e `hosting-host.spec.ts`는 V 마크업에 맞춰 선택자·흐름만(⋮ 메뉴 · 확인 팝업 · 초대 모달 한 줄 · 저장 토스트) — 여러 줄 초대 매핑은 L 단위 테스트가 그대로 본다. `HostManageViews.test`에 `next/navigation` mock(설정 화면 이탈 확인이 라우터를 씀)

**완료 기준 V ↔ 확인**

| 기준 | 확인 |
|---|---|
| 3시점 화면 — 마스터 | QA HS-1·HS-5(⋮ 권한 변경 · 마스터 양도 · 멤버 삭제, 권한 가이드 "호스트 삭제" 없음) · HS-7·8·9 |
| 3시점 화면 — 매니저 | QA HS-10(일반 행 ⋮ "멤버 삭제"만, 초대 역할 "일반" 잠김) |
| 3시점 화면 — 일반 | QA HS-4(설정 읽기 전용) · HS-11(목록만) |
| (더) SUPER_ADMIN | QA HS-12(설정 편집, 멤버는 권한 변경 + 일반 삭제, 양도 없음, 초대 "일반") |
| 초대 실패 줄 표시 | QA HS-6(`HOST_400_13` → 칸 아래 "가입되지 않은 이메일이에요", 고쳐서 다시 → 닫힘 · 5명) |
| 호스트 이미지가 업로드 뒤 표시됨 | QA HS-2(올리면 미리보기, [저장] 뒤 새로 열어도 같은 주소) |
| (더) 에러 | QA HS-3(`HOST_400_16` 연락처 영역) · HS-13(비멤버 403 · 없는 호스트 404) · HS-14(`HOST_404_2` 목록 위 안내 + GH-6 다시 읽기) |

**단계마다 비교(ego-browser, `pnpm dev:mock`)**: 설정 390 · 1280, 멤버 390 · 1200(⋮ 연 상태 · 권한 변경 팝업 · 권한 가이드 · 초대 실패) — 와이어와 구조·순서·문구 같음. 다른 점: 아래 결정. dev mock 이미지(김매니저 사진 · 커버)는 깨져 보인다(공용 fixture, P5c와 같음).

**결정** (🤖 Claude 판단 — 근거 / 되돌리려면)
1. 🤖 이미지 칸은 폼 맨 아래 "호스트 이미지" 묶음, DS `DropZone`(프로필 정사각 180 · 커버는 호스트 홈 모바일 배너 비율 390:230) — 와이어·GUI에 칸이 없다(plan "위치는 디자인 대기"), 지우기 쉬운 자리 / `HostSettingsView`의 그 `fieldset` 하나와 `HostManage.css.ts` `images`·`profileZone`·`coverZone`
2. 🤖 일반 멤버 설정 화면은 "일반 멤버는 볼 수만 있어요" + 칸 잠금 + [저장]·[문의처 추가]·✕·[기본 이미지로] 없음 — Q53 기본안(읽기 전용), 문구 잠정 / `read-only` 줄
3. 🤖 [저장]은 바뀐 것이 있으면 누를 수 있고 칸 오류는 누른 뒤 보인다(L `canSave`는 오류가 있으면 false라 그대로 쓰면 오류를 볼 길이 없다) — P10a [만들기]와 같은 규칙 / `canSave={f.canSave}`
4. 🤖 권한 변경 팝업의 오른쪽 칸(와이어 드롭다운)은 글자 "현재 → 바뀔 역할" — 바꿀 수 있는 역할이 늘 하나(일반 ↔ 매니저, 마스터는 양도로만) / `role-change` 줄을 `Dropdown`으로
5. 🤖 양도 팝업에 "받는 멤버: ○○" 한 줄을 더했다 — 와이어는 누구에게 넘기는지 안 보인다(되돌릴 수 없는 동작) / `content` 한 줄 삭제
6. 🤖 멤버 삭제 확인 팝업("○○님을 멤버에서 삭제할까요?" · "삭제하면 이 호스트의 공연을 관리할 수 없어요." · [삭제하기]) + 토스트 "멤버를 삭제했어요" — 와이어는 메뉴 항목만 / `removeMember`
7. 🤖 와이어 팝업의 ✕ + 버튼 하나 대신 DS 확인 팝업([취소][확인], `openConfirm`) — 커스텀 지양. 완료 토스트 문구는 와이어 그대로("멤버의 권한을 변경하였습니다." · "마스터 권한을 양도하였습니다.") / 문구 상수
8. 🤖 초대 문구 "초대하면 바로 멤버로 추가됩니다."(plan — 즉시 멤버), 성공하면 모달을 닫고 토스트 "멤버를 초대했어요"(와이어의 "대기중" 줄은 서버에 없음), 실패 사유는 이메일 칸 오류. [초대하기]는 이메일이 비면 비활성(와이어) / `InviteModal`
9. 🤖 [+ 멤버 초대하기]는 와이어의 떠 있는 알약 버튼을 DS `Button variant="dark"` + 고정 위치(티켓 FAB와 같은 자리)로 — DS `Fab`은 아이콘만이라 글자가 들어가지 않는다 / `inviteButton`
10. 🤖 HOST_404_2 등 실패 때도 확인 팝업은 닫는다(안내는 목록 위·공용 토스트) — 없는 멤버에 대한 팝업을 남겨 둘 이유가 없다 / `onConfirm`에서 `false`면 throw
11. 🤖 권한 가이드 표의 행은 L `PERMISSION_GUIDE`(api-contract §2, 9행 — 와이어 8행과 이름·나눔이 다르다) 그대로, ✓는 `circle-check`(brand), 비고("읽기 전용" 등)는 글자 / 표 데이터는 L
12. 🤖 PC(1024~)는 모바일과 같은 세로 배치를 최대 600 폭으로(P10a 호스트 만들기와 같다), 하단 [저장] 바는 P11 편집 화면과 같은 모양 — 와이어는 모바일뿐

**Figma 코멘트**(기록부 `2026-11-01-impl`, 와이어 `FUQb8ldGBp3uYUuXPV5FDC`): `[개발 · 디자인 없음]` `503:32383` 호스트 설정 — 이미지 칸 · 일반 멤버 화면(`1989728229`) · `503:31816` 멤버 ⋮ — 멤버 삭제 확인 · 역할별 메뉴(`1989728230`) · `503:31858` 권한 변경 · 양도 팝업(`1989728232`) · `503:31092` 초대 팝업 — 실패 · 완료(`1989728235`). `FIGMA-CUSTOM:` 없음(와이어 근거)
**검사**: typecheck · eslint(바꾼 파일) · vitest related 8/8 · e2e `hosting-host`·`host-home`·`hosting` 104/104 · `pnpm qa host-settings` 28/28(14 × mobile·desktop). 전체 게이트는 PR CI
**범위 밖(고치지 않음)**: dev mock 이미지 주소가 dev·QA에서 깨져 보이는 것(공용 fixture). 호스팅 셸의 PC 하단 바 위 테두리가 본문 폭(600)보다 넓게 그어지는 것(P11 `EditorBottomBar`와 같은 모양)

## P8c-V — 셀프 체크인: 후보 고르기 · `result`별 화면 (뷰)

**상태**: done (2026-11-01, PR #71) — 스킬 `gui-implement`. 남은 것: 실제 폰으로 호스트 [관객이 스캔] QR을 찍어 입장(QA CHK-8 수동, D2 뒤 — P13b QR-9와 같은 칸)
**근거(gui-screens §0)**: **디자인 없음** — GUI Ready 89개(`figma_nodes.py ready`, lastModified 2026-10-31T19:18Z) 중 셀프 체크인 프레임 없음. 티켓탭 섹션 `908:3276` 안 `908:16734` "티켓 - 입장완료"는 티켓탭 QR 층(P8)이라 근거 아님. 와이어 파일에도 관객 쪽 화면이 없고(이름 "체크인·check·입장" 전수 검색) 입구만 `424:11976` 등록 후_공연 상세_qr체크인_관객("QR 코드를 스캔하면 입장이 완료됩니다"). 상태 표기는 `와이어로 구현됨`(DS로만)
**디자인 이슈**: 없음(열린 #19는 P8b-V, #61 DS Filter Chip은 이 화면이 쓰지 않음)
**디자인 시스템**: 기준 `2416576694112599706`(10-31T19:15Z) 그대로 — 바뀐 것 없음

**변경**
- `features/audience/checkin/SelfCheckInView.tsx`(P8c-L 최소 마크업 → DS 화면): 첫 요청 중 `ScreenLoader`("체크인하는 중", 전체 높이) · 여러 장이면 `region "티켓 고르기"` — 제목 · 장수 안내 · 실패 안내(`IssuedTicket_400_1`·`FAILED`, `role=alert`, 빨간 글자) · DS `RadioGroup`(세로, 티켓 이름 + 티켓 번호) · Primary lg [이 티켓으로 입장](고르기 전 비활성, 보내는 중 `loading`) · 결과 `region "체크인 결과"`(`data-result`) — `EmptyState` 배치(톤 아이콘 56 · 제목 · 설명) + 티켓 정보 `InfoRow` third(이름 · 티켓 · 티켓 번호) + Primary lg 링크 [티켓탭으로] · 실패 `region "체크인 실패"`(`data-error`, `aria-live=assertive`) — 같은 배치 + `FAILED`면 [다시 시도] + Secondary [티켓탭으로]
- `features/audience/checkin/ui/SelfCheckIn.css.ts`: 가운데 390 한 열(주문 완료와 같은 틀) · 톤 아이콘 크기 · `InfoRow` 행을 화면 여백만큼 내어 글자를 버튼 끝에 맞춤
- 훅·도메인(`useSelfCheckIn`·`checkin-result`·`self-check-in-errors`)은 그대로. 새 `src/ui` 컴포넌트 없음(스토리 없음)
- 테스트: e2e `check-in.spec` 선택자만(후보 `button` → `radio` + [이 티켓으로 입장]). QA 새 `self-checkin.qa.ts` CHK-1~7 — **14/14**(수동 1)

**완료 기준 V ↔ 확인**

| 기준 | 확인 |
|---|---|
| `result` 분기 전부 렌더 | CHK-1(1장 ENTERED) · CHK-2(SELECT_TICKET → 고르기 → ENTERED) · CHK-3(ALREADY_ENTERED · OTHER_EVENT · CANCELED · GIFT_PENDING · 모르는 값 → UNKNOWN, 티켓 정보 노출 여부까지) · CHK-4(INVALID_QR 두 경로 · EVENT_NOT_OPEN) · CHK-5(FAILED → [다시 시도]) · CHK-6(고른 티켓이 남의 것 — 고르기 화면 유지) · CHK-7(비로그인 → 로그인 → 같은 URL) |

**단계마다 비교(ego-browser, `pnpm dev:mock`, 390 · 1200)** — 비교할 Figma 프레임이 없어 와이어 입구(`424:11976`)·호스트 결과 카드(P13b `ScanResult`)와 톤·아이콘 짝만 맞춤. 고친 것: `InfoRow` 행이 화면 여백 안에서 24 더 들어가 버튼과 어긋나던 것(행을 여백만큼 바깥으로), 실패 영역의 `role=alert`가 region 역할을 덮던 것(`aria-live`로)

**결정 — 🤖 Claude 판단**(근거 없음 / 무엇을 보고 / 되돌리려면)
1. 여러 장이면 라디오로 고른 뒤 [이 티켓으로 입장]을 한 번 더 누른다(L은 `select(uuid)` 한 번에 보냄) — 입장은 되돌릴 수 없어 잘못 누름을 막음 / 체크아웃·옵션 시트의 고르고 확정하는 흐름 / `SelectTicket`에서 라디오 `onValueChange`가 바로 `onSelect`
2. 결과·실패 화면은 `EmptyState` 배치(아이콘 + 제목 + 설명) + [티켓탭으로] — 결과 후 갈 곳은 티켓탭(선물 대기 취소·입장 QR이 거기 있음) / 공용 에러 화면(`AudienceErrorView`)·주문 완료 / `SelfCheckInView` `Result`·`Failure`
3. 톤 아이콘은 호스트 스캔 결과와 같은 짝(`circle-check`·`circle-request`·`circle-reject` filled, 상태 색), 크기 56 — DS 아이콘이 24뿐이라 CSS로 키움. DS 토큰상 `status/warning` = `status/error`(coralRed 400)라 "이미 입장 · 선물 대기"도 빨강 계열 / P13b `ScanResult` TONE / `SelfCheckIn.css.ts` `toneIcon`
4. 티켓 정보는 이름(현재 소유자) · 티켓 · 티켓 번호(호스트 결과 카드와 같은 셋) — 입장 시각은 ALREADY_ENTERED 설명에만(L 문구) / P13b `ScanResult` / `Result`
5. PC도 모바일 한 열을 가운데 390폭으로 — 폰으로 QR을 찍어 여는 화면이라 PC 배치를 따로 두지 않음 / 주문 완료 PC / `SelfCheckIn.css.ts` `content`
6. 화면 문구(고르기 제목·안내, 버튼 이름)는 잠정 — 결과·실패 문구는 P8c-L 잠정 그대로(design-requests Q30) / — / `SelfCheckInView`

**Figma 코멘트**(디자인 없음): 와이어 `424:12000` — "[개발 · 디자인 없음] 관객이 QR을 찍은 뒤 관객 폰에 뜨는 화면"(comment `1989730796`, 상태 목록 · 지금 배치)

## P8b-V — 선물하기(보내기 시트 · 링크 · 공유) · 선물 랜딩 · 수락/거절 (뷰)

**상태**: done (2026-11-01, PR #72) — 스킬 `gui-implement`. 남은 것: 실기기 카카오 공유 · `sms:`(QA GIFT-10 수동), 실제 카카오 가입 왕복(GIFT-11 수동) — D2 뒤
**근거(gui-screens §0)**: 전부 **GUI**(`figma_nodes.py ready` — GUI lastModified 2026-10-31T19:18Z 그대로, 시작·PR 직전 같음). 보내기는 Ready 섹션 `908:3276` 안 — 선물하기 `908:12032` · 링크 생성 완료 `908:13105` · 복사 토스트 `908:21508` · 취소 완료 `908:21359` · 반송 완료 `908:23165`. 랜딩은 Ready `939:27148` — 로그인시 `939:26721` · 비로그인시 `939:26412` · 거절하기 선택 `939:26858` · 거절 완료 `939:26992` · 선물취소 `939:27058`
**디자인 이슈**: #19(`Design: 수정` — 선물하기 문구 + 유의사항 확인 체크) 반영 → `Closes #19`. #61(DS Filter Chip)은 이 화면이 쓰지 않음
**디자인 시스템**: 기준 `2416576694112599706`(10-31T19:15Z) 그대로 — 바뀐 것 없음

**변경**
- `gift/GiftActionSections.tsx`(P8b-L 최소 마크업 → GUI): `SendGiftSheet` — DS `BottomSheet` "티켓을 선물할까요?" + 유의사항 상자(DS `Checkbox` round + 안내 두 줄) + Primary lg [티켓 선물하기](체크 전 disabled, PG-1 본문 그대로 `{}`). `GiftLinkView` — 링크 생성 완료(일러스트 `gift` · 메모 DS `Input`(PG-8, 칸을 떠나거나 Enter면 바뀐 때만 저장 → 토스트) · 공유 DS Button secondary md ×3 [메세지](`sms:` 링크) [카카오톡](`shareKakaoFeed`, 실패 시 링크 복사) [링크복사](`copyText` → "링크가 클립보드에 복사되었습니다!") · [티켓 페이지로])
- `gift/ui/GiftResult.tsx`: 결과·상태 화면 틀(일러스트 170 + `Heading/lg-emphasized` + `Label/md` + 아래 칸, 간격 24/8/12, 헤더 아래 150 — 링크 생성 완료만 111). 링크 생성 완료 · 취소/반송/거절 완료 · 취소된 선물 · 비로그인 · 디자인 없는 상태가 같이 쓴다
- `gift/GiftLandingView.tsx`(P8b-L 최소 마크업 → GUI): 확인 중 = 자리표시 · 404 = `NotFoundView` · AVAILABLE + 익명 = 비로그인 안내([카카오 로그인하기] = `LoginRequiredLink`) · AVAILABLE + 로그인 = 포스터 294(r16 · 그림자) + 공연명 `Title` + 일시/티켓 `Body/lg` + [거절하기](→ 확인 시트 [아니오] [예]) [선물받기] · OWN_LINK/EXPIRED = 같은 요약 + L 문구 + [선물 취소/회수](확인 시트) [티켓 페이지로] · 나머지 = `GiftResult`(방금 거절 → 거절 완료, 방금 취소 → 취소 완료, CANCELED → 취소된 선물, 그 밖 L 문구). 상태 영역 `region "선물 상태"` + `data-view-state` 유지
- 티켓탭: `TicketGiftButton` — 보내기 시트를 `SendGiftSheet`로 바꾸고 `onDone`(`linked` · `canceled` · `returned`)을 더함(`onGone` 그대로). 취소 시트는 연 순간의 선물(`cancelTarget`)로 남아 T-2가 다시 와도 끝까지 결과를 알린다. `TicketQrLayer` `onGiftDone` 전달. `TicketTabView` — 결과가 오면 층을 닫고 `TicketGiftDone`(링크 생성 완료 · 취소 완료 · 반송 완료)을 티켓탭 자리에, 뒤로가기·[티켓 페이지로]로 돌아온다. 티켓탭 본문은 언마운트하지 않고 숨긴다(캐러셀 스크롤 감시 유지 — 언마운트하면 돌아와서 넘기기가 안 됐다, e2e desktop에서 발견)
- `ui/illustrations`: `gift-return`(GUI `939:25480` 화살표 선물 — 직접 그린 벡터) · `gift-canceled`(GUI `939:27124` 회색 선물 — DS `img_선물` 색 덮어쓰기). GUI 파일 REST SVG 원본 그대로(스크립트·외부 참조 없음 확인)
- 테스트: e2e `tickets.spec`(시트 이름 · 체크 · 링크 생성 완료 화면 · 메모 PATCH 1회 · [티켓 페이지로] 뒤 선물중) · `gift-landing.spec`(익명 [카카오 로그인하기]) 선택자만. QA 새 `gift.qa.ts` GIFT-1~9 **14/14**(수동 2), `tickets.qa` TIX-5 · TIX-6에 결과 화면 단계 — **13/13**(수동 1). e2e tickets · gift-landing · notifications · seo **42/42**

**완료 기준 V ↔ 확인**

| 기준 | 확인 |
|---|---|
| `viewState` 7종 화면 | QA GIFT-3 · GIFT-4(AVAILABLE 로그인/익명) · GIFT-5(→ REJECTED 거절 완료) · GIFT-6(ALREADY_ACCEPTED · REJECTED · CANCELED · OWN_LINK · EXPIRED · EXPIRED(보낸 사람) · RETURNED — 어디에도 수락 버튼 없음) · GIFT-7(보낸 사람 취소 → 취소 완료) |
| 미가입 수신자 링크 → 가입 → 수락 화면 흐름 | QA GIFT-4(비로그인 안내 → `/login?redirect=` → 가짜 카카오 가입 → 같은 랜딩, 자동 수락 없음 → [선물받기] → 티켓탭). 실제 왕복 GIFT-11 수동(D2 뒤) |

**단계마다 비교(ego-browser, `pnpm dev:mock`, 390 · 1200)** — 선물하기 시트(`908:12032` — 상자 · 체크 · 문구 같음, DS 시트라 제목 왼쪽 정렬) · 링크 생성 완료(`908:13105` — 일러스트 · 메모 칸 · 공유 버튼 109×46 · 아이콘 18 같음) · 복사 토스트(DS 토스트 — 아래) · 취소 완료(`908:21359`) · 받기(`939:26721` — 포스터 위 여백 56으로 고침) · 거절 시트(`939:26858`) · 거절 완료(`939:26992`) · 취소된 선물(`939:27058`) · 비로그인(`939:26412`). 고친 것: 결과 화면 세로 위치(가운데 정렬 → GUI 위 여백 150/111), 랜딩 main이 flex가 아니어서 묶음이 위에 붙던 것, 취소 시트가 T-2 재조회로 사라져 완료 화면이 안 뜨던 것, 내 링크 화면의 h1 두 개

**결정 — 🤖 Claude 판단**(근거 없음 / 무엇을 보고 / 되돌리려면)
1. 링크 생성 완료 · 취소 완료 · 반송 완료는 라우트가 아니라 **티켓탭 자리에 띄우는 화면**(뒤로가기 = 닫기, 오버레이 규칙) / GUI가 헤더 있는 전체 화면 · 링크 토큰을 주소에 두지 않음(tech-decisions §20) / `TicketTabView` `giftDone`
2. 메모(PG-8)는 칸을 떠나거나 Enter일 때 바뀌었으면 저장 + 토스트 "메모를 저장했어요", 50자까지만 입력(`maxLength`) / Figma에 저장 버튼 없음 — 코멘트 `908:13334` / `GiftLinkView` `saveIfChanged`
3. 보내기 시트에는 메모 칸이 없다 — PG-1은 `{}`로 보내고 메모는 링크 생성 뒤 PG-8 / GUI `908:12032`에 칸 없음 · `908:13105`에 있음 / `SendGiftSheet`
4. [카카오톡]이 안 되면 링크를 복사하고 같은 토스트 / P5b 공유와 같은 폴백(작업 지시) / `GiftLinkView` `shareKakao`
5. 익명 + AVAILABLE은 공연 요약 없이 비로그인 안내만(GUI `939:26412`) — 그래서 확인 중에는 요약도 그리지 않고 자리표시(익명 안내로 바뀌며 요약이 깜빡이지 않게) / P8b-L 주석 "요약은 바로"와 다름 / `GiftLandingView` pending
6. "선물 거절 완료"·"선물 취소 완료"는 이 화면에서 거절·취소를 누르고 에러 없이 상태가 바뀐 때만. 남이 연 REJECTED는 L 문구 "거절한 선물이에요" / 거절 완료 문구("보낸분에게 알림이 전달됩니다")는 본인 행동 직후에만 맞다 / `resultScreen`
7. 디자인 없는 상태(이미 받음 · 거절됨 · 반환됨 · 모름)는 취소된 선물 틀 + 회색 선물(`gift-canceled`) + [티켓 페이지로] [다른 공연 둘러보기], 내 링크 · 만료는 받기 틀 + 안내(`headingSmEmphasized`) + [선물 취소/회수] [티켓 페이지로] / design-requests §1 기본안 · Q30 잠정 문구 / Figma 코멘트 `939:26818`
8. 랜딩의 보낸 사람 취소·회수 확인 시트 = 티켓탭 취소 시트와 같은 문구(`908:21252`) / 디자인 없음 / `CancelSheet`
9. 취소 완료 문구의 "취소"는 공연이 끝난 선물이면 "회수"(선물 회수 완료) / P8-V 결정 7과 같게 / `TicketGiftDone`
10. 유의사항 체크는 시트를 열 때마다 비어 있다(기억하지 않음) / #19 "체크해야 보내기" / `SendGiftSheet` `agreed`
11. 공유 버튼 아이콘 18 — 아이콘 원본 24를 CSS로 줄임(`Icon`에 18 크기가 없다) / GUI 18 / `GiftSend.css` `shareIcon`
12. PC(1024~) = 모바일 묶음을 가운데(결과 화면 위 80) / 디자인 없음 — 주문 완료와 같은 방식 / `GiftResult.css`

**Figma 코멘트**(기록부 `2026-11-01-impl`): `[개발 · DS 컴포넌트로 구현]` `908:12096` 선물하기 시트(`1989731045`) · `939:26914` 거절 확인 시트(`1989731046`) · `908:21601` 복사 토스트(`1989731049`) / `[개발 · 디자인 없음]` `908:12227` 체크 전 상태(`1989731073`) · `908:13334` 메모 저장 시점 · PC(`1989731079`) · `939:26818` 랜딩 나머지 상태 · PC · 로딩(`1989731080`). `FIGMA-CUSTOM:` 4줄(→ DS 2 · 커스텀 2 — 유의사항 상자 · 받는 선물 포스터)

**범위 밖(고치지 않음)**: Kartrider 글꼴 미탑재(공연명이 Pretendard), DS `BottomSheet` 제목 왼쪽 정렬 · 손잡이 화살표(공용 — 코멘트), DS 토스트 위치 · 모양(공용), mock 포스터 주소가 안 열려 캡처의 포스터가 빈 상자(목 데이터), `/tickets` dev "instant navigation" 안내(P8-V 라우트)

## P9c-V — 서비스 공지 · 상단 배너 (뷰)

**상태**: done (2026-11-01, PR #77) — 스킬 `gui-implement`
**근거(gui-screens §0)**: **디자인 없음** — GUI·와이어 모두 없음(design-requests Q44). `figma_nodes.py ready` 2026-11-01 재확인(Ready 93줄 중 공지 0). Q44 기본안(목록 / 상세 / 상단 배너 한 줄 + 닫기)을 DS 토큰·컴포넌트로만 → 상태 `와이어로 구현됨`(DS로만)
**디자인 이슈**: 없음(열린 #61 DS Filter Chip은 예매자 관리 — 이 화면이 쓰지 않음)
**디자인 시스템**: 기준 `2416576694112599706`(10-31T19:15Z) 그대로 — 바뀐 것 없음

**변경**
- `features/shared/notice/NoticeListView`(+ `.css.ts`): `Container` 안 h1 "공지사항"(관객 모바일은 하위 헤더가 제목이라 글자만 숨김) / 행 = [고정](DS `Chip` violet weak)·[공연준비](`Chip` grey — HOST 공지) + 제목 한 줄 말줄임(`Txt lines={1}`, 고정은 `labelLgEmphasized`) + 날짜 `yyyy.MM.dd` + › / 행 사이 선 / 빈 상태 DS `EmptyState` / 다음 페이지 DS `LoadMoreSentinel`(P9c-L의 [더 보기] 대신)
- `NoticeDetailView`(+ `.css.ts`): 칩 · 제목 h1 `headingLgEmphasized`(전체, 줄바꿈) · 작성 일시(고친 공지는 "· 수정 일시") / `Divider` / 본문 = **`SectionViewer` 그대로**(P5b-V — 같은 글자 모양, sanitize는 L `renderNoticeHtml`) / `Divider` / [목록으로](DS `button` secondary md 링크). 최대 폭 800 가운데. 다시 시도는 DS `Button`
- `NoticeBannerView`(+ `.css.ts`): 회색 띠(`surface/container` + 아래 선) 안 `Container` — `update` 아이콘 + 제목 한 줄 말줄임(링크 → 상세) + [×] `HeaderIconButton`. **마운트 뒤에만** 그린다(새 `src/ui/hooks/useIsClient` — patterns §9 표에 이름만 있던 유틸) — 셸에 붙이자 훅의 `new Date()`가 프리렌더에서 불려 Cache Components가 막았다
- 셸: `AudienceShell`·`HostingShell` 맨 위(헤더보다 위)에 `<NoticeBannerView audience=USER|HOST>`. 햄버거 `ShellMenuButton`·`openShellDrawer`·`ShellDrawerContent`에 `noticesHref`(더하기만) → 드로어 로그아웃 위 "서비스 업데이트 노트"(`update`). PC `ShellAccountMenu`에 `noticesHref` → `AccountMenu` 새 prop `footerItems`(더하기만, DS `My` 마지막 구획 자리)
- 라우트: 관객 `/notices`·`/notices/[noticeId]`에 `AudienceSubHeader` "공지사항"(상세 fallback `/notices`)
- `src/api/shared/date.ts` `formatKstDotDate`(날짜만). `notice-format.ts` — 스키마가 날짜 형식을 검사하지 않아(`z.string()`) 읽을 수 없는 값은 그대로
- 훅·도메인(`notice-rules`·`useNotice*`·`banner-dismissal`)은 그대로
- 테스트: e2e `notices.spec` — [더 보기] → 아래로 스크롤, [목록] → [목록으로], 목록·상세 호출 셈에서 GA-3 제외(셸이 모든 화면에서 부름) + 새 "상단 배너(셸)" 3건. 스토리 `AccountMenu` `WithUpdateNote`. QA 새 `notices.qa.ts` NTC-1~8 — **16/16**. e2e 전체 **388/388**(첫 실행 382 — `shell.spec` "비로그인 /hosting/** GM-1 말고는 /api 없음" 6건이 로그인 화면(관객 셸)의 배너 GA-3 `audience=USER`를 셈 → GA-3은 USER·브라우저만인지 따로 보고 셈에서 뺌, 고친 뒤 `shell`·`notices` 38/38)

**완료 기준 V ↔ 확인**

| 기준 | 확인 |
|---|---|
| 목록·상세·배너 렌더(고정 표시) | NTC-1(고정 2건 먼저 · 칩 · 날짜 · 24건), NTC-3(상세), NTC-4 · NTC-5(배너) |
| 긴 제목 한 줄 말줄임 | NTC-2(목록 행 · 배너 높이 한 줄, 상세는 전체) |
| 관객·호스팅 셸에 배너 | NTC-4(관객 — 누르면 상세, 닫기 기억), NTC-5(호스팅 — 닫으면 다음 HOST 배너), e2e "상단 배너(셸)" |
| 본문 HTML 타이포 | NTC-3(`SectionViewer` — h2 · 목록 · 링크 rel · sanitize). 디자인 확인은 Figma 코멘트 |
| 그 밖 | NTC-6(메뉴 "서비스 업데이트 노트" 모바일·PC), NTC-7(빈 상태), NTC-8(404 · 공용 404 · GA-1/GA-3 5xx) |

**단계마다 비교(ego-browser, `pnpm dev:mock`, 390 · 1280 · 1440)** — 근거가 없어 Q44 기본안 문장과만 맞춤. 고친 것: ① 관객 모바일 목록에 제목이 없었다 → `AudienceSubHeader`, ② 배너를 헤더 아래에 두니 하위 헤더 화면(페이지 안 헤더)에서 배너가 헤더 위로 올라가 화면마다 자리가 달랐다 → 셸 맨 위로, ③ 셸에 붙인 배너 훅의 `new Date()`가 프리렌더 에러("Route /notices … new Date() in a Client Component") → `useIsClient` 뒤로. 공연 안 3단(1440)에서 배너 위치 확인

**결정 — 🤖 Claude 판단**(근거 없음 / 무엇을 보고 / 되돌리려면)
1. 배너 자리 = 셸 맨 위(헤더보다 위), 회색 띠 · `update` 아이콘 · × / Q44 "상단 배너 한 줄" + 하위 헤더가 페이지 안에 있어 헤더 아래면 자리가 갈림 / `AudienceShell`·`HostingShell`의 `<NoticeBannerView>` 위치, `NoticeBannerView.css.ts`
2. 배너는 서버 HTML에 없고 마운트 뒤 끼어든다(조회 뒤와 같음 — 레이아웃이 한 번 밀림) / 프리렌더 규칙 / `useIsClient` 제거하려면 훅의 `now`를 마운트 뒤 값으로
3. 목록 행: [고정] violet weak · [공연준비] grey 칩, 고정 제목 굵게, 날짜만 `yyyy.MM.dd`, › / 알림함(P9b-V) 행 배치 / `NoticeListView`
4. 상세: 일시 `yyyy.MM.dd HH:mm` 그대로 + "· 수정 …", 최대 폭 800, [목록으로] secondary md 가운데 / — / `NoticeDetailView`
5. 호스팅 목록의 HOST 공지 칩 문구 "공연준비"(화면 문구에 "호스팅 센터"를 쓰지 않는 규칙) / P4s-L 문구 규칙 / `NoticeListView`·`NoticeDetailView`
6. 메뉴 문구는 "서비스 업데이트 노트"(DS `My` · 와이어), 도착 화면 제목은 "공지사항"(P9c-L) — 이름이 다르다 / Q4 기본안 / `SHELL_NOTICES_LABEL`
7. 관객 PC는 메뉴 입구가 아바타 ▾ 안뿐(익명 PC는 입구 없음 — 배너로만) / DS `My` / 상단 바 글자 메뉴에 더하려면 `AudienceShell` `NAV`
8. 상세 [목록으로] 문구(P9c-L "목록") / — / `NoticeDetailView`

**Figma 코멘트**(와이어 `FUQb8ldGBp3uYUuXPV5FDC`, 기록부 `2026-11-01-impl`): `[개발 · 디자인 없음]` `128:771`(공연홈 모바일 헤더) "서비스 공지 — 목록 · 상세 · 상단 배너" `1989735442` · `128:2875`(햄버거) "\"서비스 업데이트 노트\"의 목적지" `1989735446`

**범위 밖(고치지 않음)**: dev에서만 보이는 `(public)` 서버 조회 라우트의 "Date.now() while prerendering"(`/hosts/[hostId]`에도 있음 — TanStack 에러 시각, dev 검증 중단 신호), 호스팅 "Could not validate … instant navigation"(대시보드에도 있음), 공연 사이드바 높이 `calc(100dvh - 58px)`가 배너 높이를 모름(첫 화면에서 배너만큼 아래로 넘침 — 스크롤하면 sticky라 영향 작음, P11 소유)

## P9b-V — 알림함 · 벨 빨간 점 (뷰)

**상태**: done (2026-11-01, PR #73) — 스킬 `gui-implement`
**근거(gui-screens §0)**: **와이어** — 모바일 `128:2827`(마이페이지/알림창/주문상세 섹션) · PC `668:4772`(와이어 파일 `FUQb8ldGBp3uYUuXPV5FDC`). GUI `331:11574`·`336:13684`는 `figma_nodes.py ready --contains`로 Ready 프레임 밖(lastModified 2026-10-31T19:18Z) — 모양을 가져오지 않음. 상태 `와이어로 구현됨`
**디자인 이슈**: 없음(열린 #61 DS Filter Chip은 예매자 관리 — 이 화면이 쓰지 않음)
**디자인 시스템**: 기준 `2416576694112599706`(10-31T19:15Z) 그대로 — 바뀐 것 없음

**변경**
- `features/shared/notification/NotificationInboxView.tsx`(P9b-L 최소 마크업 → 와이어 화면) + `NotificationInboxView.css.ts`: `Container` 안 제목 줄(PC 가운데 "알림함" h1, 모바일은 셸 헤더가 제목이라 h1 글자만 숨김) + 오른쪽 DS `Button` secondary sm [모두 읽음](안 읽은 행이 없으면 꺼짐, 빈 목록이면 숨김). 행 = 카테고리 아이콘 24(안 읽음은 왼쪽 위 빨간 점 6px `status/error`) | 카테고리 이름 … 상대 시간 / 제목(안 읽음 `labelLgEmphasized` 진하게, 읽음 `labelLg` 흐리게) / 본문 `bodyMd`. 행 전체가 링크(갈 곳 없으면 버튼), 사이 선 `surface/defaultBorder`. 빈 상태 DS `EmptyState`, 다음 페이지 DS `LoadMoreSentinel`(P9b-L의 [더 보기] 버튼 대신 — 실패 시 아래 [다시 시도])
- 아이콘: 선물 `gift` · 티켓 `ticket` · 공연 알림 `clock`(`alarm-clock` 없음 — Q47) · 모르는 타입 `notification`
- `src/api/shared/date.ts` `formatKstRelative(value, now)` — 상대 시간(patterns §9 날짜 유틸 자리에 더함)
- 라우트 `/mypage/notifications` 모바일 헤더 제목 "알림" → "알림함"(와이어)
- 벨 빨간 점: 셸 `ShellBell`(P4s-V — 관객 드로어 · 호스팅 드로어 · 호스팅 PC 상단 바, DS `notification-on`)이 이미 `useNotificationBell`에 붙어 있어 코드 변경 없음 — QA로 확인
- 훅·도메인(`notification-kind`·`useNotificationInbox`·`useNotificationBell`)은 그대로. 새 `src/ui` 컴포넌트 없음(스토리 없음)
- 테스트: QA 새 `notifications.qa.ts` NOTI-1~7 — **14/14**. e2e `notifications`·`shell`·`auth`·`hosting` 110/110(선택자 변경 없음)

**완료 기준 V ↔ 확인**

| 기준 | 확인 |
|---|---|
| 17종 타입 렌더(모르는 타입 포함) | NOTI-1(25건 두 페이지 — 카테고리 3종 + 모르는 타입 1건 "알림"·벨 아이콘, 모르는 대상 행도 렌더) |
| 안 읽음 빨간 점 + 진한 글자, 상대 시간 | NOTI-2(굵기 700, "30분 전"·"4시간 전" — 브라우저 시계 고정) |
| 벨 빨간 점 | NOTI-4(모바일 관객 드로어 · PC 호스팅 상단 바 — 안 읽음 있으면 "알림(새 알림 있음)", [모두 읽음] 뒤 "알림") |
| 그 밖 | NOTI-3(누르면 읽음 + 이동), NOTI-5(빈 상태), NOTI-6(GN-1 5xx), NOTI-7(다음 페이지 실패 → 다시 시도) |

**단계마다 비교(ego-browser, `pnpm dev:mock`, 390 · 1440)** — 와이어와 구조·문구·동작만. 고친 것: 모바일 헤더 제목 "알림" → "알림함". 다른 점(일부러): 와이어는 본문 한 덩어리에 강조 글자(색·굵기)가 섞여 있지만 서버는 `title`·`body`를 따로 평문으로 보낸다 — 제목 + 본문 두 줄, 강조 색 없음

**결정 — 🤖 Claude 판단**(근거 없음 / 무엇을 보고 / 되돌리려면)
1. 상대 시간 경계: 1분 안 "방금 전" · "N분 전" · "N시간 전" · 7일 안 "N일 전" · 그 뒤 "M월 D일"(올해 아니면 `yyyy.MM.dd`) / 와이어 "7분 전 · 1일 전 · 4월 25일" / `formatKstRelative`
2. 모바일 오른쪽 위 "ㅍ ⌄"(뜻 불명) 자리에 PC와 같은 [모두 읽음] — L에 필터가 없음 / 와이어 PC "모두읽음처리" / `NotificationInboxView` 제목 줄
3. [모두 읽음]은 DS Button secondary sm, 안 읽은 행이 없으면 비활성 · 빈 목록이면 숨김 / 와이어는 글자 버튼 / 같은 곳
4. 읽은 행은 아이콘·글자를 한 단계 흐리게(제목 `secondaryLabel`, 나머지 `tertiaryLabel`) / 와이어 회색 행 / CSS·`Txt color`
5. 모르는 타입의 카테고리 자리는 "알림" + 벨 아이콘 / 와이어에 없음 / `NotificationRow`
6. 빈 상태 "아직 받은 알림이 없어요" 한 줄(일러스트 없음) / 디자이너 코멘트 "빈상태 만들기"(미완) / `EmptyState`
7. 빨간 점은 모바일·PC 모두 아이콘 왼쪽 위(와이어 PC는 오른쪽 위) / 한 벌로 / `unreadDot`
8. 화면 읽기 도구용 "안 읽음 · " 숨김 글자 / — / `srOnly`

**Figma 코멘트**(기록부 `2026-11-01-impl`): `[개발 · 디자인 없음]` 와이어 `128:2827` — 기존 디자이너 코멘트 "빈상태 만들기"(`1980093387`)에 답글 `1989733640`(빈 상태 · 상대 시간 · 오른쪽 위 버튼 · 모르는 알림 · 제목/본문 두 줄)

**범위 밖(고치지 않음)**: 관객 PC 상단 바 벨 없음(Q54 — 와이어대로), 공연 알림 아이콘 `alarm-clock`(Q47 — DS에 없음), `GIFT_TICKET_CANCELED` 카테고리(Q46 기본안 그대로), `NOTIFICATIONS_KEY` 두 곳 정의(P9b-L 정리할 거리 — gift 파일은 P8b 소유)

## P9-V — 마이페이지 · 주문내역 · 주문상세 · 환불 계좌 · 취소 · 호스트 문의 · 관심 호스트 · 아카이빙 · 탈퇴 (뷰)

**상태**: done (2026-11-01, PR #74) — 스킬 `gui-implement`. 남은 것: B18 승인 전 취소 안내 확정 문구(잠정안 사용 중), 마케팅 수신 토글 화면 여부(사용자 결정 대기 — 넣지 않음)
**근거(gui-screens §0)**: 전부 **와이어** — GUI Ready 89개(`figma_nodes.py ready`, lastModified 2026-10-31T19:18Z)에 P9 프레임 없음(주문내역 `331:11519` · 주문상세 `331:11010` 등 Ready 아님). 와이어: 주문내역 `128:2772` · 주문상세 승인대기 `128:2263` · 승인완료/선물 `498:703` · 거절 3종 `128:2583`·`128:2646`·`128:2709` · 관심 호스트 `249:554` · 아카이빙 `503:16328` · 마이페이지는 전용 프레임이 없어 햄버거 `128:2875`의 프로필 줄 · PC `668:5085`·`668:5805`·`667:4078`·`671:6692`. 프로필 편집 · 탈퇴 · 취소 시트 · 환불 계좌 · 취소/환불 상태는 **디자인 없음**(DS로만)
**디자인 이슈**: 없음(열린 #19는 P8b-V, #61 DS Filter Chip은 이 화면이 쓰지 않음). **디자인 시스템**: 기준 `2416576694112599706` 그대로
**열린 질문 기본안**: Q11(입구는 `canCancel`·`canEditRefundAccount`) · Q12(할인 없음 — 티켓 · 옵션 · 총액) · Q15(승인 대기 티켓 줄 없음) · Q29(D-n은 `startAt` KST 계산) · Q31(셀프 취소 + 환불 계좌, 문의는 시트로 따로) · Q36(필터 없이 "최근주문순" 고정)

**변경**
- `features/audience/mypage/` 화면 5개를 P9-L 최소 마크업 → DS 화면으로: `MyPageView`(프로필 · 닉네임 · 바로가기 · 로그아웃 · 탈퇴) · `OrdersView`(주문 카드 · `LoadMoreSentinel` · 빈 상태) · `OrderDetailView`(아래 순서) · `FollowingHostsView`(`Dropdown` 필터 · 행 · ♡ 해제) · `ArchiveView`(연도 `Tabs` · 포스터 그리드)
- 새 `ui/`: `OrderParts`(상태 칩 · 포스터 상자) · `OrderOverlays`(환불 계좌 시트 · 유료 취소 시트 · 무료 취소 팝업 · 호스트 문의 시트 — overlay-kit, 훅을 오버레이 안에서 읽어 실패 안내를 그 자리에) · `WithdrawPopup` · `mypage.css.ts`
- 새 `model/order-card.ts`(표시만): 포스터 배지(`orderPosterBadge` — KST D-n, Q29) · 주문 날짜 · 금액 글자 · 거절 사유 설명(와이어 글자) · 결제방식 라벨 · 발급 티켓 상태 라벨. 기존 훅·규칙은 그대로
- 라우트: 주문상세에 하위 헤더 "주문상세"(뒤로가기 → 없으면 `/orders`)
- 테스트: e2e `mypage.spec` 선택자만(링크 "지난 공연 아카이빙", 제목 "주문상세"). QA 새 `mypage.qa.ts` MY-1~17(15개) — **33/33**. e2e(`mypage`·`checkout`·`shell`·`notifications`·`seo`) **62/62**. 새 `src/ui` 컴포넌트 없음(스토리 없음)

**완료 기준 V ↔ 확인**

| 기준 | 확인 |
|---|---|
| 프로필 이미지 변경이 헤더·햄버거에 반영 | QA MY-1(PC — 연필로 PNG → 프로필 · 상단 바 `내 메뉴` 아바타 둘 다 새 주소, [기본 이미지로]) |
| 관심 호스트 `status` 3값이 표시됨 | QA MY-14(필터 3값 · "지난 공연만" · ♡ 해제 후 목록에서 빠짐) |
| 주문상세의 호스트 문의 시트에 연락처가 표시됨 | QA MY-12(브라우저 GP-3 1회 · 전화 원문 링크) · MY-7(취소 시트 안 [호스트 연락처 확인하기]) |

**단계마다 비교(ego-browser, `pnpm dev:mock`, 390 · 1200)** — 와이어와 구조 · 문구 · 동작만 맞춤. 고친 것: 환불 계좌 칸의 `required`가 브라우저 기본 검사로 제출을 막아 칸 오류가 안 나오던 것(`noValidate`), 주문상세에 하위 헤더가 없던 것, 닉네임 [저장]이 카운터 때문에 어긋나던 것(칸 아래 전폭으로), 시트 안 안내 상자 바깥 여백

**와이어와 다르게 한 것**
- 상태 칩 색: 와이어(승인대기 회색 · 승인완료 파랑 · 승인거절 빨강 · 주문취소완료 검정) 대신 티켓탭 GUI와 같은 tone 색(승인완료 green · 승인대기 cyan · 승인거절 red · 그 밖 grey)
- [목록] 위에 [호스트 문의](와이어에는 거절 박스의 말풍선만) — 완료 기준 V가 모든 주문의 문의 시트를 요구
- 아카이빙 CD 케이스 틀 · 연도 큰 글자 대신 정사각 포스터 + DS `Tabs`(장식 — design-workflow §3)
- 관심 호스트 아바타 위 하트 → 행 오른쪽 ♡ 버튼(P5c 호스트 홈과 같은 모양)
- "전체 상태 ⌄"(주문내역)는 고정 라벨 "최근주문순"(Q36), 관심 호스트는 같은 자리를 서버 필터 3값 `Dropdown`으로

**결정 — 🤖 Claude 판단**(근거 없음 / 무엇을 보고 / 되돌리려면)
1. `/mypage` = 프로필 편집 화면(사진 · 닉네임) + 바로가기 + 로그아웃 + 회원 탈퇴 한 장 — 햄버거 프로필 링크가 "프로필 편집 → /mypage"(P4s) / 와이어 햄버거 `128:2875` / `MyPageView`
2. 유료 취소는 A-9 안내 + 환불 계좌 칸이 한 시트(확인 → 계좌 두 단계가 아니라) — 유료 취소는 계좌가 있어야 요청됨(`Order_400_25`) / legal-copy A-9 "v2 계획과 다른 점" / `PaidCancelSheet`
3. A-9 [호스트 연락처 확인하기]는 공연 상세 이동 대신 시트 안에서 연락처를 펼침 — 오버레이 안 이동을 피함(patterns §6) / v1은 `/events/{id}` 이동 / `PaidCancelSheet` `showContacts`
4. 예매취소 안내(A-8)는 원문 그대로, ⑤-b만 B18 잠정안. ④("예매취소 후 호스트에게 연락해 환불받을 계좌를 알려주세요")는 v2 흐름(앱에서 계좌 받음)과 순서가 다르지만 약관 근거 문구라 바꾸지 않음 — `TODO(B18)` / legal-copy A-8 · B18 잠정안 / `CancelNotice`. 성공 토스트 A-11 두둥 문구도 원문
5. 안내는 [주문취소] 또는 선물 안내가 보이는 주문에만(`cancel.kind !== 'none'`) — 취소할 수 없는 주문에 취소 규정을 보이지 않음 / A-8 "주문상세 취소 영역" / `OrderDetail`
6. 탈퇴 문구 "두둥을 탈퇴할까요? / 탈퇴하면 계정 정보를 되돌릴 수 없어요. 보낸 선물 중 아직 받지 않은 선물은 취소돼요." — 잠정 / plan V 범위 / `WithdrawPopup`
7. 발급 티켓 상태 라벨: 선물중 · 선물완료(purple) · 입장완료 · 취소됨(grey), 그 밖은 주문 상태 라벨 — 와이어에 승인완료 · 선물중만 / 티켓탭 P8 이름 / `issuedTicketStateLabel`
8. 결제방식 라벨 `BANK_TRANSFER` "직접계좌이체"(와이어) · `TOSS_TRANSFER` "토스간편송금"(체크아웃 GUI) / `PAYMENT_CHANNEL_LABEL`
9. 승인방식 "호스트 승인 후 확정"(와이어) · 선착순은 "신청 즉시 확정"(체크아웃과 같음)
10. PC: 주문내역 · 관심 호스트 · 아카이빙 가운데 960, 마이페이지 · 주문상세 640 + 보이는 h1 — 와이어 PC는 1440 프레임 안 넓은 열 / 체크아웃 PC 640 / `mypage.css.ts` `page`·`narrowPage`
11. 공연 중 대표 공연 배지 violet(와이어 없음) / 티켓탭 ON AIR / `BADGE_COLOR`
12. 빈 상태 문구 3개(주문 · 관심 호스트 · 아카이빙) + [공연 둘러보기] — 와이어 요청 미해결 / `EmptyState`
13. 환불 계좌 시트 설명 "환불받을 계좌를 입력해 주세요. 호스트가 이 계좌로 환불해요." · 수정 시 "보안을 위해 계좌번호는 다시 입력해 주세요." — 서버가 계좌번호를 가린 값만 줘서 수정은 전체 재입력(P9-L) / `RefundAccountSheet`

**Figma 코멘트**(전부 와이어 `FUQb8ldGBp3uYUuXPV5FDC`, 디자인 없음)
- `128:2263` "[개발 · 디자인 없음] 주문 취소 · 환불 계좌 · 호스트 문의"(`1989733874`)
- `128:2772` 답글 "주문내역 빈 상태"(`1989733875` — 기존 "빈상태 만들기" `1980093368`에)
- `503:16328` 답글 "아카이빙 빈 상태"(`1989733876` — 기존 `1980093346`에)
- `249:554` "[개발 · 디자인 없음] 관심 호스트 — 필터 선택지 · 빈 상태 · 공연 중 배지"(`1989733901`)
- `128:2875` "[개발 · 디자인 없음] 프로필 편집 · 회원 탈퇴 화면"(`1989733904`)
- `498:703` "[개발 · 디자인 없음] 주문상세 — 취소·환불 상태와 티켓상태 값"(`1989733905`)
- `128:2583` "[개발 · 디자인 없음] 승인거절 — \"기타\" 사유 화면"(`1989733906`)

**범위 밖(고치지 않음)**: `Avatar`가 깨진 이미지 주소에서 깨진 그림을 보임(공용 컴포넌트 — mock "밴드 파도"), 하위 헤더 · 시트 모양(P4s · P2). `dev:mock`에서는 가짜 S3 PUT을 브라우저가 못 받아 사진 변경이 실패함(QA는 `page.route`로 받음)

## P14 — 보안

**상태**: PR #79(2026-11-01, 브랜치 `9yujin/p14-security`) — 하드닝. 동작을 바꾼 수정은 로그 2곳 · zod JIT 끔 · zxing wasm 출처뿐이고, CSP는 **Report-Only**(막지 않음)다.

**찾은 것**(위치 · 위험 · 처리 — 고침 / 남김(이유) / 사용자 대기)

| # | 위치 | 위험 | 처리 |
|---|---|---|---|
| 1 | 오픈 리다이렉트 — `safeRedirect`(`src/utils/redirect.ts`) 사용처: `/login?redirect=`(`login-href.ts`), 카카오 왕복 보관(`login-redirect.ts` — 넣을 때 · 꺼낼 때 둘 다), 콜백 끝 `finishLogin`·취소 `replace` | `//evil`·`/\evil`·탭 끼우기·절대 URL · `javascript:` | **남김(이미 안전)** — 테스트 표가 위 모양을 모두 거부(`redirect.test.ts`). 다른 이동(`LoginGate`·세션 상실·`LoginRequiredLink`)은 `location`에서 읽은 지금 주소, 떠남 확인(`EditorParts` `useLeaveGuard`)은 `url.origin !== location.origin`이면 손대지 않고 `pathname+search+hash`로만 이동, 알림 `href`는 경로를 직접 만듦(`notificationHref` — `encodeURIComponent`), 셀프 체크인 QR은 `selfCheckInUrl`이 같은 출처 경로만. 서버 `redirect()` 호출 없음 |
| 2 | 카카오 로그인 시작 `useKakaoLogin` — 백엔드가 준 `link`가 `^https?://`이면 이동 | 백엔드 응답이 바뀌면 다른 곳으로 감 | **남김** — 같은 출처 API가 만든 값이고 호스트를 `kauth.kakao.com`으로 묶으면 e2e·QA 가짜 카카오(`http://kauth.example`)부터 바꿔야 한다. 하드닝 범위에서 동작을 바꾸지 않음 |
| 3 | 토큰 취급 — JS가 토큰을 읽는 곳 | 토큰 탈취 | **남김(문제 없음)** — `document.cookie` 사용 없음, 두둥 토큰 응답은 `TokenAndUserSchema = z.unknown()`(본문을 쓰지 않음, 쿠키는 HttpOnly — backend #776), 카카오 토큰은 콜백 흐름 동안 메모리만(`runKakaoCallback`) |
| 4 | 서버 조회에 토큰이 붙는지(tech-decisions §4) | 개인 응답이 서버 HTML·캐시에 섞임 | **남김(문제 없음)** — 서버 쪽 `cookies()`·쿠키 전달 없음(`headers()`는 `requestOrigin`의 `Host`만), 서버 조회는 공개 GET(`{ public: true }` → `credentials: 'omit'`), `withSessionRecovery`는 서버에서 가로채지 않음 |
| 5 | `serverQuery` 실패 로그 — `ApiError`가 아니면 `${name}: ${message}` | 메시지에 쿼리 키(선물 토큰 `['gifts', token]`)·env 값 — §13은 "이름만"이라 적혀 있었다 | **고침** — 이름만. `serverQuery.test.ts` |
| 6 | `kakao_share.failed` 로그 — SDK 오류 `message` | 카카오 SDK 오류 메시지에 공유 주소(선물 링크 토큰)가 들어갈 수 있다 | **고침** — 이름만. `kakao-sdk.test.ts` |
| 7 | 지도 · 우편번호 · 지오코더 실패 로그(`e.message`) | 메시지에 주소 검색어 | **남김** — 공연장 주소(공개 값)뿐, 개인 정보 아님 |
| 8 | 로그 PII grep — `log()` 20곳 · `console.*` | 계좌번호 · 입금자명 · 토큰 · 전화번호 | **남김(문제 없음)** — 필드는 status · code · route(`routePattern` — id·`gifts/` 다음은 `:param`, 쿼리 버림) · 이름 · zod issue 경로뿐. `console.*` 직접 호출은 `log.ts`와 아이콘 생성 스크립트만 |
| 9 | 로그 PII 런타임 | 위 grep이 못 보는 경로(처리 안 된 에러 등) | **고침(검사 추가)** — e2e·QA 자동 fixture `consolePii`가 모든 테스트의 브라우저 콘솔 · 페이지 에러에서 가짜 백엔드의 선물·체크인 토큰, 계좌번호 4종, 입금자명, 전화번호, `accessToken=`을 찾으면 실패(`e2e/support/fixtures.ts`, 양성 대조 `security.spec.ts`) |
| 10 | 선물 토큰 유출 경로 — 주소 | 링크 자체가 토큰 | **남김(설계)** — 받는 쪽 링크 `/gifts/<토큰>`만 토큰을 가진다. 보내는 쪽 "링크 생성 완료"는 라우트가 아니라 티켓탭 위 화면(P8b-V 결정 1 — 주소·기록에 토큰 없음) |
| 11 | 선물 토큰 — Referer | 랜딩에서 나가는 요청(포스터 이미지 · 카카오 SDK)에 주소가 실림 | **남김** — 교차 출처 요청은 nginx `Referrer-Policy: strict-origin-when-cross-origin`이 origin까지로 줄인다(§20). 앱은 보안 헤더를 중복으로 넣지 않는다(§25). 운영 nginx에 실제로 붙는지는 사용자 대기(D2) |
| 12 | 선물 토큰 — OG · 검색 | 미리보기·검색 결과에 토큰 | **남김(문제 없음)** — `giftMetadata`가 `og:url`·canonical을 넣지 않고 `noindex`(e2e `gift-landing.spec`) |
| 13 | 선물 · 체크인 토큰 — 로그 | 서버 로그에 경로 | 앱 **남김(문제 없음)**(`routePattern`, CSP 보고도 화면 패턴만). **nginx 접근 로그**에는 경로의 `giftToken`이 남는다 → **사용자 대기**(보존 기간 · 접근 권한 — Deploy·운영 계정) |
| 14 | 입장 QR · 셀프 체크인 QR | QR 값이 주소·로그로 | **남김(문제 없음)** — 그림은 브라우저에서만 그림(`QrCode` — 네트워크 없음), `/check-in?token=`은 공연장 QR이 원래 가진 주소. 게이트 왕복의 `redirect`는 `sessionStorage`(탭 단위) |
| 15 | 섹션 뷰어 · 공지 본문 XSS | 저장형 XSS | **남김(문제 없음)** — 넣는 곳 3곳(관객 상세 `toSectionTabs` · 호스팅 미리보기 `sanitizeSectionHtml` · 공지 `renderNoticeHtml`) 모두 같은 `sanitize-html` 허용 목록을 거침. `render-section.test.ts`가 script · onerror · `javascript:`(대소문자 · 엔티티 · 탭) 등을 본다. 링크는 `rel="noopener noreferrer"`, `target`은 `_blank`만 |
| 16 | 외부 링크 `rel` | `window.opener` · Referer | **남김(문제 없음)** — 외부 `_blank`(연락처 `ContactList`, 약관, 본문 링크) 모두 `noopener noreferrer`. `EventScopeNav` [공연 페이지 보기]는 같은 출처라 `noopener`만 |
| 17 | CSP 없음 | 외부 스크립트 주입 · `<base>`·`object` · 폼 가로채기 | **고침(Report-Only)** — 아래 "CSP" |
| 18 | zxing wasm을 jsdelivr에서 받음(P13b-V 결정 11) | 외부 CDN이 판독 엔진을 바꿀 수 있음 · CSP에 CDN | **고침** — `public/vendor/zxing-wasm/3.1.6/zxing_reader.wasm` 자체 호스팅 + `setZXingModuleOverrides({ locateFile })`(`zxing-wasm.ts`) |
| 19 | zod 4 JIT가 `new Function('')`으로 eval을 떠봄 | CSP `script-src eval` 위반이 **모든 화면**에서(첫 e2e 실행에서 141건) — 강제 모드면 zod가 잡고 느린 길로 가지만 보고가 매번 | **고침** — `z.config({ jitless: true })`(`src/api/shared/zod-config.ts`, 루트 `providers.tsx`·`client.ts` 맨 위) |
| 20 | 의존성 감사(`pnpm audit`) — 18건(critical 2 · high 4 · moderate 10 · low 2) | 전부 개발 도구(eslint-plugin-boundaries → handlebars, jsdom → undici, vanilla-extract webpack 플러그인 → fast-uri, eslint·storybook → minimatch·glob). 운영 런타임 의존성에는 없음 | **고침** 15건 — `pnpm.overrides`로 패치 버전만(handlebars 4.7.9 → 4.7.10 · undici 8.12.1 → 8.12.3 · fast-uri 3.1.8 → 3.1.9, 다른 패키지는 안 바뀜). **남김** 3건(moderate) — minimatch 3.x/10.x → 11 · glob 13 → 14는 메이저(부모 eslint · storybook이 올려야 함). 부모가 고친 버전을 내면 overrides를 지운다 |

**CSP**(`src/utils/csp.ts`, `next.config.ts` `headers()` — 모든 경로)

```
default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://t1.kakaocdn.net https://dapi.kakao.com https://*.daumcdn.net;
style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:;
connect-src 'self' https://*.amazonaws.com https://*.dudoong.com https://*.kakao.com; frame-src https://*.kakao.com https://*.daum.net;
worker-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; report-uri /csp-report
```

- 헤더는 `Content-Security-Policy-Report-Only`. `CSP_ENFORCE=1`로 빌드하면 `Content-Security-Policy`. 개발(`next dev`)만 `'unsafe-eval'`·`ws:`.
- 보고는 `POST /csp-report`(`src/app/csp-report/route.ts`) → 구조화 로그 `csp.violation` `{directive, blocked(출처·키워드), page(화면 패턴 — id·토큰 자리 `:param`), disposition}`. 16KB 넘는 본문 · JSON 아님은 읽지 않고 언제나 204. 주소·토큰은 남기지 않는다(`summarize.test.ts`).
- 위반 0 검사: e2e·QA 자동 fixture `cspViolations`가 모든 테스트에서 `securitypolicyviolation`을 모아 하나라도 있으면 실패(가짜 출처 `*.mock.dudoong.test`만 뺀다). 장치가 실제로 잡는지 양성 대조 — `security.spec.ts`(허용 밖 스크립트 → 위반 1).
- GA · 카카오 애드핏은 넣지 않았다(사용자 몫) — 넣을 때 `csp.ts`에 출처를 더한다(backend-questions #871 행).

**결정 — 🤖 Claude 판단**(근거 / 되돌리려면)
1. nonce 대신 `script-src 'unsafe-inline'` — nonce는 요청마다 렌더해야 하는데 호스팅 센터 등이 정적 프리렌더(§2·§3)라 쓸 수 없다. 이 정책이 막는 것은 외부 출처 스크립트 · `object` · `<base>` · 다른 곳으로의 폼 전송 · iframe 삽입이고, 인라인 XSS의 1차 방어는 sanitize(§17) / 되돌리려면 `csp.ts`
2. **Report-Only 유지(강제로 바꾸지 않음)** — e2e·QA에서 위반 0이지만 e2e·QA는 카카오 공유 · 지도 · 우편번호 SDK를 가짜로 바꾸고 S3도 가짜다. 실제 SDK가 더 불러오는 출처(지도 타일·우편번호 iframe 안 요청 등)와 운영 S3 presigned 호스트는 실환경에서만 보인다 → 스테이징에서 `csp.violation` 로그 0을 본 뒤 `CSP_ENFORCE=1`(사용자 대기) / 강제로 바꾸려면 Dockerfile 빌드 인자 또는 `cspHeaderName` 기본값
3. 이미지 `img-src https:` 전체 — 섹션 · 공지 본문이 v1 이관분을 포함해 임의 https 이미지를 가질 수 있다(sanitize가 http·https 허용, 자산 도메인 밖도 있음). 좁히면 옛 본문 이미지가 깨진다 / `csp.ts`
4. `connect-src https://*.amazonaws.com https://*.dudoong.com` — 운영 S3 presigned 호스트를 코드에서 알 수 없다(발급 응답 값). 스테이징 업로드에서 실제 호스트를 보고 좁힌다(사용자 대기) / `csp.ts`
5. wasm은 저장소에 그대로 넣음(0.9MB) — Docker 빌드가 `--ignore-scripts`라 설치 때 복사하는 스크립트가 돌지 않는다. 대신 `zxing-wasm.test.ts`가 설치된 zxing-wasm과 버전 · 바이트(sha256)를 비교해 라이브러리를 올리면 실패한다. 라이선스 `THIRD_PARTY_NOTICES.md`(zxing-wasm MIT · zxing-cpp Apache-2.0) / 되돌리려면 `CameraScanner.tsx`의 `applySelfHostedZxing()` 한 줄을 지우고 CSP에 `https://fastly.jsdelivr.net` 추가
6. 감사는 overrides로 패치만 — `pnpm update --depth Infinity`는 webpack·schema-utils 등 다른 패키지까지 올리고 peer 경고를 내서 버렸다 / `package.json` `pnpm.overrides`

**사용자 대기**
- CSP 강제 전환 — D2 스테이징에서 카카오 공유 · 지도 · 우편번호 · 이미지 업로드를 한 바퀴 돌고 `csp.violation` 로그가 0인지 본 뒤 `CSP_ENFORCE=1` 빌드(S3 presigned 실제 호스트를 보면 `connect-src`를 좁힌다)
- nginx 접근 로그의 선물 토큰(경로) — 보존 기간 · 접근 권한(Deploy · 운영 계정)
- 운영 nginx가 `Referrer-Policy` · `X-Frame-Options`를 실제로 붙이는지 D2에서 응답 헤더로 확인
- (nginx) `/csp-report`에 요청 수 제한을 둘지 — 앱은 본문 16KB 제한 · 한 번에 10건만 로그

**검사**(2026-11-01, `NEXT_PUBLIC_KAKAO_JS_KEY=dummy`)
- typecheck · 바꾼 파일 eslint 통과, `vitest related`(바꾼 파일) 63파일 1050건 통과 — 새 테스트 `csp.test.ts` · `summarize.test.ts` · `zxing-wasm.test.ts` · `serverQuery.test.ts` · `kakao-sdk.test.ts`(+1)
- **e2e 전체 398/398 통과** — 모든 테스트에 `cspViolations` · `consolePii` fixture. 첫 실행에서 zod eval 위반(19번)을 잡아 고친 뒤 위반 0. 서버 로그 `csp.violation` 10건은 가짜 S3(`s3.mock.dudoong.test` 6 — fixture가 뺌)와 `security.spec`의 의도한 양성 대조 · 보고 받기 입력(4)뿐
- **QA 전체(`pnpm qa`) 통과 381 · 수동 16** — 첫 실행의 SHELL-2 실패 1건은 #77 뒤 낡은 시나리오로, main #78이 고쳐 둔 것(main 병합 뒤 `pnpm qa shell` 10/10). QA `hosting-qr` QR-1(mobile · desktop)이 wasm을 우리 출처 `/vendor/zxing-wasm/3.1.6/zxing_reader.wasm`에서 200으로 받고 jsdelivr 요청 0인 것을 본다

## P14 — 성능 · 부하

**상태**: PR #82(2026-11-01, 브랜치 `9yujin/p14-perf`) — 하드닝. 동작을 바꾼 수정은 없다(파일 하나를 둘로 나눔 · 이미지 우선순위 힌트 하나). 캐시는 붙이지 않았다(판단은 tech-decisions §2 "공연 상세 캐시 — P14 판단").

**재는 법**(둘 다 `pnpm build` 뒤, 저장소에 넣음)
- `node scripts/bundle-stats.mjs` — 라우트별 First Load JS(압축 전 · gzip)와 첫 로드에 실린 큰 의존성. Next 16(Turbopack) `next build` 출력에는 First Load JS 칸이 없어 `.next/diagnostics/route-bundle-stats.json`을 읽는다. `--json > before.json` · `--compare before.json`으로 전/후 표. 의존성이 **어디서** 들어오는지는 `pnpm next analyze --output` + `pnpm next analyze export`(설치본 `package-bundling.md`)로 찾았다 — 이 분석 빌드는 청크 해시가 실제 빌드와 달라 첫 로드 청크와 바로 맞대지 못한다(비동기 청크까지 섞여 보인다)
- `node scripts/perf-lighthouse.mjs` — 빌드한 standalone + 가짜 nginx/백엔드(e2e와 같은 구성) 위에서 주요 8개 라우트 Lighthouse(성능, 모바일 기본 · 느린 4G 시뮬레이션) 3회 중앙값. 로그인 화면은 가짜 백엔드 로그인 쿠키를 헤더로. Lighthouse는 의존성에 넣지 않고 저장소 밖에 설치해 `LIGHTHOUSE_BIN`으로 준다. **수치는 로컬 · 모의 응답 기준 전/후 비교용**이다 — 같은 빌드를 다시 재도 LCP ±1초 · FCP가 1.5초/3.5초로 갈린다(Lantern 시뮬레이션)

**수치**(전 = main `a17b5bc`(#79 보안 포함), 후 = 이 브랜치. gzip은 첫 로드 JS 청크를 하나씩 gzip한 합)

| 라우트 | First Load JS gzip 전 → 후 (KB) | Lighthouse 점수 전 → 후 | LCP 전 → 후 | FCP 전 → 후 | CLS | TBT |
|---|---:|---:|---:|---:|---:|---:|
| 공연홈 `/` | 346 → **282** | 77 → 73 | 6.0s → 5.6s | 1.7s → 3.5s | 0.060 | 9ms |
| 공연 리스트 `/events` | 355 → **291** | 79 → 80 | 5.7s → 5.4s | 1.5s → 1.5s | 0.060 | 3ms |
| 공연 상세 `/events/[eventId]` | 384 → **384** | 82 → 73 | 4.2s → 5.3s | 2.6s → 3.5s | 0.060 | 6ms |
| 체크아웃 `/events/[eventId]/checkout` | 393 → **329** | 75 → 75 | 6.6s → 6.3s | 1.7s → 1.7s | 0.081 | 12ms |
| 티켓탭 `/tickets` | 378 → **314** | 75 → 76 | 7.1s → 6.4s | 1.5s → 1.5s | 0.008 | 0ms |
| 호스팅 대시보드 `/hosting/events/[eventId]/dashboard` | 409 → **337** | 64 → 73 | 6.0s → 5.9s | 1.5s → 1.5s | 0.133 | 12ms |
| 호스팅 기본 정보 `/hosting/events/[eventId]/info` | 423 → **352** | 71 → 71 | 6.6s → 6.5s | 1.8s → 1.8s | 0.133 | 16ms |
| 호스팅 티켓 관리 `/hosting/events/[eventId]/tickets` | 419 → **348** | 71 → 72 | 6.5s → 5.9s | 1.8s → 1.8s | 0.133 | 8ms |

- 나머지 라우트도 같은 폭으로 줄었다: 관객 화면 −64KB, 호스팅 −71KB. 안 줄어든 곳은 sanitize를 실제로 쓰는 공연 상세 · 공지 상세 · 호스팅 상세 정보(−0~8KB)
- JS 전송량(Lighthouse)은 줄었지만(공연홈 421 → 355KB 등) **LCP는 측정 편차 안**이다. LCP는 텍스트 요소이고 "Render Delay"가 대부분 — 느린 4G 시뮬레이션에서 JS(~350KB) · Pretendard 동적 서브셋 글꼴(한글이라 화면마다 woff2 8개 안팎 × ~25KB) · CSS 17~27개가 대역을 나눠 쓴다. TTFB는 로컬이라 의미 없음(2~20ms)

**찾은 것**(고침 / 남김(이유) / 사용자 대기)

| # | 무엇 | 처리 |
|---|---|---|
| 1 | **`sanitize-html`(+ postcss · htmlparser2 · entities, gzip ~64KB)이 모든 라우트 첫 로드에** — 셸 상단 배너 훅 `useNoticeBanner`가 `notice-rules.ts`를 쓰고, 그 파일의 `renderNoticeHtml`이 sanitize를 import했다(P9c). 쓰지 않는 함수라도 CJS라 트리 셰이킹이 못 뺐다 | **고침** — `renderNoticeHtml`을 `notice-html.ts`로 옮김(상세 훅 `useNoticeDetail`만 씀). 동작 같음, 테스트는 import 경로만 |
| 2 | 공연 상세 포스터(LCP 후보)에 우선순위 힌트 없음 | **고침** — `fetchPriority="high"`(공연홈 히어로와 같다). 가짜 백엔드의 포스터 도메인은 열리지 않아 로컬 수치에는 효과가 안 보인다 |
| 3 | 큰 의존성 위치 — Tiptap(+ ProseMirror ~120KB) | **남김** — 호스팅 상세 정보 화면에만 실린다. 그 화면의 본문 편집기 자체라 지연 로드하면 로딩 상태만 는다 |
| 4 | qr-code-styling · QR 스캐너(@yudiel · zxing) | **남김(이미 됨)** — 둘 다 동적 import(`QrCode`의 effect 안 `import()`, `QrCheckInView`의 `next/dynamic`). 첫 로드에 없다 |
| 5 | 카카오 SDK(공유 · 지도 · 우편번호) | **남김(이미 됨)** — 필요할 때 스크립트를 붙인다. 첫 로드 표의 `kakaoSDK`는 주소 문자열이 청크에 있다는 표시일 뿐 |
| 6 | vaul(~8KB) | **남김** — `BottomSheet`를 첫 화면에서 쓰는 라우트에만. 셸 드로어는 이미 동적 import(`ShellMenuButton`) |
| 7 | `@tanstack/react-table`(~8KB) | **남김** — 예매자 관리 · 멤버 화면에만 |
| 8 | `marked`(~13KB) | **남김** — 공연 상세(v1 이관 마크다운 본문)와 호스팅 상세 정보에만 |
| 9 | zod(~34KB) 모든 라우트 | **남김** — API 응답 검사 전부가 쓴다(tech-decisions §4). `zod/mini`로 바꾸는 것은 스키마 전체 재작성 |
| 10 | 아이콘 레지스트리(~19KB) 모든 라우트 | **남김** — `Icon name=…` 하나에 모든 SVG가 들어 있다. 아이콘별 컴포넌트로 쪼개면 DS API가 바뀐다(생성기 `src/ui/icons/generate.mjs`부터) |
| 11 | CSS 파일이 라우트마다 17~27개(vanilla-extract 모듈마다) | **남김** — `experimental.cssChunking: { type: 'graph', requestCost: 100000 }`(설치본 `cssChunking.md`)로 빌드해 봤지만 파일 수가 그대로(17 → 18)라 되돌렸다. 운영 nginx가 HTTP/2면 요청 수 비용이 작다 |
| 12 | `next/image` 안 씀(포스터 원본 그대로) | **사용자 대기 → P15** — nginx가 `/_next/image`를 막는다(v1 #378, deploy-plan §3). 컷오버에서 차단을 지운 뒤 포스터를 `next/image` + `images.remotePatterns`(업로드 도메인 하나)로 바꾸면 화면 폭에 맞는 크기를 받는다 |
| 13 | 폰트 — Saira Condensed | **남김(이미 됨)** — 불러오지 않는다(Q14, `tokens.css.ts` `number`는 Pretendard). design-system §1 표의 "`next/font/google`" 문구만 낡아 고쳤다. Pretendard는 동적 서브셋 CSS(필요한 조각만) 그대로 |
| 14 | `favicon.ico` 54KB(116×113 무압축 한 장) | **남김(디자인 요청)** — 렌더를 막지 않는다. 정사각 32 · 48 ICO + `apple-icon.png`로 받으면 수 KB |
| 15 | **CLS** — 관객 0.06, 호스팅 0.13~0.27 | **남김(후속)** — 관객 0.06은 상단 배너가 GA-3 응답 뒤 위에 끼어 본문을 미는 것(배너 API를 막으면 0.000). 호스팅은 배너를 막아도 0.21이 남는다(셸 본문 `div` 이동 — 게이트 스켈레톤 → 본문 추정, 원인 미조사). 배너 자리 예약 · 위치는 디자인 결정(Q44 — 디자인 없음) |
| 16 | 대시보드 포스터 — 이미지 실패 시 깨진 그림 + alt 글자(다른 화면은 빈 상자) | **남김** — 성능 범위 밖, ego-browser 확인 중 발견(모의 이미지 도메인). P14 회귀 · 접근성 쪽 후보 |

**부하(티켓 오픈 순간) — 프론트에서 할 수 있는 것**

| 확인 | 결과 |
|---|---|
| 중복 제출 | **문제 없음** — 체크아웃 `submit`이 `inflight` ref + `succeeded` + `submitting`(버튼 막음)으로 진행 중 제출을 막는다. 변경은 재시도하지 않는다(`mutations.retry: false`). 백엔드도 같은 주문 10초 중복을 앞 주문으로 돌려준다(api-contract) |
| 조회 재시도 폭주 | **문제 없음** — 5xx · 네트워크만 1회(`shouldRetry`), ky 재시도 0(`client.ts` — 겹치지 않음). 최악은 실패 조회 하나당 2배 |
| 401 재발급 폭주 | **문제 없음** — 탭 안 동시 401 N건 → 재발급 1회, 탭 사이는 잠금 + `dd:refreshedAt`(`auth-handlers.test.ts`) |
| 포커스 재조회 | **남김(의도)** — GP-5는 `staleTime 0` + 포커스마다(잔여가 자주 바뀐다, P6), 벨 GN-2도 포커스마다(로그인), GM-1은 5분, 배너 1분, 공개 상세 30초. 오픈을 기다리며 탭을 오가면 포커스 한 번에 GP-5 1건(+ 벨 1건) |
| 공연 상세 서버 캐시 | **붙이지 않음** — 아래 요청 수 · tech-decisions §2 |
| 부하 시험 스크립트 | **초안** `scripts/load/ticket-open.k6.js`(k6, 저장소 의존성 아님) — 하드 내비게이션 → 브라우저 조회 3건 → 포커스 GP-5 3번 → 선택 주문(쓰기는 `WRITE=1` + 시험 계정 토큰 + 무료 티켓일 때만, 스테이징 · 로컬 주소만). 실행은 **사용자 대기**(D2 스테이징) |

**요청 수**(공연 상세 한 번 = 하드 내비게이션)

| 누가 | 호출 | 익명 | 로그인 |
|---|---|---:|---:|
| Next 서버 | GP-3(메타데이터 · 페이지 같은 QueryClient — 한 번), GE-5 | 2 | 2 |
| 브라우저 | GM-1 세션(익명이면 401), GA-3 배너, GP-5 재고, (로그인) GN-2 벨 | 3 | 4 |
| 합 | | **5** | **6** |

예: 오픈 1분 동안 3,000명이 평균 3번 새로고침 → 공연 상세 9,000회 = 초당 150회 → 백엔드 초당 750~900건 중 GP-3 · GE-5가 300건. 서버 캐시(수명 10초, 컨테이너 하나)를 켜면 이 300건이 초당 0.2건으로 줄어 **전체 약 40% 감소**, GP-5 · GM-1 · GA-3 · O-1(초당 450~600건)은 그대로다. 같은 페이지 안 클라이언트 이동(목록 → 상세)도 서버 렌더라 GP-3 · GE-5를 다시 부른다.

**결정 — 🤖 Claude 판단**(근거 / 되돌리려면)
1. **공연 상세 서버 캐시를 붙이지 않음** — 줄일 수 있는 것이 GP-3 · GE-5뿐(위 표)이고 오픈 순간의 무거운 조회(GP-5 · O-1)는 캐시 대상이 아니며, 백엔드 포화를 아직 잰 적이 없다. 안 붙인 쪽이 되돌리기 쉽다 / 켜려면 tech-decisions §2 "켤 때 — 스위치 위치와 모양" 표대로(새 파일 하나 + 페이지 두 줄)
2. `renderNoticeHtml` 파일 분리 — 같은 함수 · 같은 테스트, import 경로만 / 되돌리려면 `notice-rules.ts`로 다시 옮김(그러면 모든 라우트 +64KB)
3. 포스터 `fetchPriority="high"` — 공연홈 히어로와 같은 방식 / 한 줄 삭제
4. Lighthouse · k6를 의존성에 넣지 않음 — 게이트 밖 도구이고 무겁다 / 넣으려면 devDependencies + 스크립트의 `LIGHTHOUSE_BIN`

**사용자 대기**
- 부하 시험 실행 — D2 스테이징 뒤 `k6 run -e BASE_URL=https://staging.dudoong.com -e EVENT_ID=…`(읽기만). 주문까지는 시험 공연 · 무료 티켓 · 시험 계정 토큰을 백엔드와 시간 맞춰. 결과로 tech-decisions §2 캐시 스위치를 켤지 정한다
- 운영 실측 LCP · TTFB — 로컬 수치는 비교용. 운영 도메인 · 실기기(P15 전후)
- `next/image` 전환 — P15 nginx `/_next/image` 차단 삭제 뒤(#12)
- favicon 다시 받기 · 상단 배너 자리(CLS) — 디자인

**검사**(2026-11-01, `NEXT_PUBLIC_KAKAO_JS_KEY=dummy`)
- typecheck · 바꾼 파일 eslint 통과, `vitest related`(바꾼 파일) 3파일 48건 통과
- e2e `notices` · `event-detail` · `shell` 68/68 통과(모든 테스트에 #79의 `cspViolations` · `consolePii` fixture), QA `notices` 16 통과 · `event-detail` 18 통과(수동 1 — 카카오 실기기)
- ego-browser(실제 화면, 빌드 + 가짜 백엔드) — 공연 상세 · 공지 상세(sanitize 본문) · 호스팅 대시보드를 모바일 390 · PC 1440으로. 상단 배너가 모든 화면에서 뜬다(sanitize를 뺀 뒤에도), 공지 본문이 sanitize되어 그려진다, 서버 HTML의 포스터에 `fetchPriority="high"`. 발견 #16

## P14 — 접근성

**상태**: PR #81(2026-11-01, 브랜치 `9yujin/p14-a11y`) — 하드닝. 동작이 바뀐 것은 없다(접근성 이름 · 마크업 · 화면 읽기 도구 전용 제목 · 축소 모션만). 화면 모양은 그대로다(ego-browser 390 · 1440 확인).

**검사 장치**

- `e2e/a11y.spec.ts` — 주요 화면 35곳(관객 19 · 호스팅 16) × 모바일 390 · PC 1280에서 axe(`@axe-core/playwright` 4.14.0, 태그 `wcag2a` · `wcag2aa` · `wcag21a` · `wcag21aa` · `best-practice`) 위반 0 + 보이는 `main` 하나 · `h1` 하나(axe가 h1 개수를 안 본다 — "상세 화면에 h1 둘" 같은 것). 끈 규칙은 `region` 하나(Radix 포털 — 늘 열린 로그인 말풍선 · 토스트는 `body` 끝). 대비는 디자인 대기 색 쌍만 뺀다(아래 "디자인에 넘김"). 리플로 320(WCAG 1.4.10 — 1280의 400%, 200%=640은 모바일 배치 안) 35곳 가로 스크롤 0. `A11Y_REPORT=<폴더>`로 실패시키지 않고 JSONL로 모은다
- `e2e/a11y-keyboard.spec.ts` — Tab · Enter · Space · Esc · 방향키만: 상세 → 티켓 선택(모바일 시트 · PC 카드) → 체크아웃(옵션 라디오 · 글 칸 · 동의 · 확인 창) → 주문 완료, 호스팅 간편 공연 만들기 → 대시보드. 닿는 요소마다 `:focus-visible` + 링(outline · 그림자). 시트: 열면 포커스가 안으로, Tab 15번에도 안에 갇힘, Esc로 닫으면 연 버튼으로. 이탈 경고 확인 창(PC): 열면 안으로, Esc로 닫으면 연 링크로. 축소 모션: 전환 0 · 시트 애니메이션 없음

**화면별 위반(전 → 후)** — 전은 이 PR의 수정 전 main 기준. 대비는 디자인 대기라 후에도 남는다(검사에서는 색 쌍으로 뺌). `dd-one-*`는 위 구조 검사

| 화면 | 전: 구조 · 이름(모바일) | 전(PC) | 대비 노드(모바일/PC) — 디자인 대기 | 후(대비 외) |
|---|---|---|---|---|
| 공연홈 · 공연 리스트 · 공연 상세 · 호스트 홈 · 로그인 · 세션 만료 · 선물 랜딩 · 셀프 체크인 · 입장 확인 · 티켓탭 · 호스트 설정 · 멤버 · 호스팅 공지 | 모바일 h1 둘(빈 로고 h1 + 화면 제목) | — (선물 랜딩 · 셀프 체크인 · 입장 확인은 아바타 메뉴 이름 1) | 공연 상세 14/15 · 호스트 홈 3/3 · 티켓탭 10/10 · 호스트 설정 2/3 · 멤버 0/1 · 호스팅 공지 24/25 · 나머지 0 | 0 |
| 체크아웃 | `dl`에 `dt`만 4 | 같음 + 아바타 메뉴 1 | 2/2 | 0 |
| 주문 상세 | `dl`에 `dt`만 4 | 같음 + 아바타 메뉴 1 | 8/8 | 0 |
| 티켓탭 | 카드 버튼 이름에 상태 칩 없음 7 | 8 + 아바타 메뉴 | 10/10 | 0 |
| 아카이빙 | 탭 `aria-controls`가 없는 패널 1 · 주문상세 링크 이름 1 | 같음 + 아바타 메뉴 | 5/5 | 0 |
| 주문내역 · 마이페이지 · 관심 호스트 · 알림함 · 공연준비 홈(호스트 탭 포함) · 대시보드 2 · 기본 정보 · 예매자 관리 · QR 체크인 | — | 아바타 메뉴 이름 1 | 주문내역 75/75 · 마이페이지 2/2 · 관심 호스트 19/19 · 알림함 45/45 · 공연준비 홈 5/6 · 대시보드 2/10 · 1/3 · 기본 정보 0/2 · 예매자 관리 13/15 · QR 1/3 | 0 |
| 공지 목록 · 공지 상세 | — | — | 20/20 · 1/1 | 0 |
| 호스트 만들기 · 공연 만들기 | `main` 없음 · `banner` 둘(셸 헤더 + 화면 헤더) · h1 둘 | `main` 없음 · `banner` 둘 · 아바타 메뉴 | 3/4 · 0/1 | 0 |
| 상세 정보 · 새 티켓 · 티켓 수정 | 모바일 h1 없음(PC 제목을 `display: none`) | 아바타 메뉴 | 4/6 · 3/5 · 2/4 | 0 |
| 티켓 목록 | 옵션 줄 이름에 칩 없음 2 | 3 | 9/11 | 0 |
| 공연준비 홈 | (모바일 화면 제목 h1이 `display: none` — 빈 로고 h1이 숫자를 채워 가려져 있었다) | — | — | 0 |

**찾은 것 · 처리**

| # | 위치 | 문제 | 처리 |
|---|---|---|---|
| 1 | 셸 모바일 로고 헤더(`AudienceShell` · `HostingShell` → DS `Header logo`) | 로고를 `h1`로 감싸 모든 모바일 화면에 h1이 둘(하나는 로고 그림뿐) | **고침** — 셸에서 `titleAs="div"`. DS `Header` 기본(h1)은 그대로(화면 헤더용) |
| 2 | 상세 정보(`EventDetailView`) · 새 티켓/수정(`TicketFormView`) · 공연준비 홈(`HostingHomeView`) | PC 제목 h1을 모바일에서 `display: none` → 모바일 h1 없음 | **고침** — 모바일은 화면 읽기 도구 전용(기본 정보 `EventInfoView`와 같은 방식), PC 모양은 같다 |
| 3 | 호스트 만들기(`CreateHostView`) · 간편 공연 만들기(`NewEventView`) | `main` 없음, 화면 헤더가 두 번째 `banner` | **고침** — 화면을 `main`으로(헤더가 `main` 안이라 `banner`가 아니게 됨) |
| 4 | DS `AccountMenuTrigger`(PC 아바타 ▾) | `aria-label="내 메뉴"`가 보이는 닉네임을 덮음(WCAG 2.5.3 — 음성 명령 "두둥이 누르기"가 안 됨) | **고침** — 이름 = 닉네임 + 숨은 " 내 메뉴". 테스트는 `/내 메뉴/`로 찾는다(스토리 2곳 고침) |
| 5 | 티켓탭 카드(`PosterCard`) | `aria-label`("… 카드로" · "입장 QR 보기")이 카드 위 상태 칩("승인 대기 2" 등)을 덮어 화면 읽기 도구가 상태를 못 들음 | **고침** — 숨은 라벨 + 보이는 칩 = "어쿠스틱 나이트 카드로 환불 요청" |
| 6 | 호스팅 티켓 카드 옵션 줄(`TicketParts` `OptionRow`) | 같은 문제("뒤풀이 참석 옵션 상세"가 칩을 덮음) | **고침** — "뒤풀이 참석 네/아니오 +10,000원 옵션 상세". QA `hosting-ticket` 선택자를 정규식으로 |
| 7 | 아카이빙 주문상세 링크 | 같은 문제(공연명 · 날짜를 덮음) | **고침** — 보이는 글자 + 숨은 " 주문상세" |
| 8 | 아카이빙 연도 탭 | 탭만 쓰고 패널이 없어 Radix가 붙인 `aria-controls`가 없는 id | **고침** — 탭이 거르는 목록(`ul`)을 가리킨다 |
| 9 | DS `InfoRow` 값 없는 머리 줄(Figma value type=no — "예매정보" · "결제금액" 등) | `<dl>`에 `<dt>`만 | **고침** — 값이 없으면 `div`(모양 같음) |
| 10 | 축소 모션 | 오버레이 · 스켈레톤 · 말풍선은 이미 처리. 토글 손잡이 · 아코디언 화살표 · 진행 막대 등 전환과 티켓탭 캐러셀 부드러운 스크롤은 그대로 움직임 | **고침** — 전역 `prefers-reduced-motion`에서 전환 0(`global.css.ts`, 애니메이션은 컴포넌트가 정함 — 로더는 멈추면 로딩이 안 보여 느리게), 캐러셀은 즉시 이동(`useSnapCarousel`) |
| 11 | 포커스 링 | — | **남김(문제 없음)** — 전역 `:focus-visible` 2px 보라. `outline: none`인 곳은 대신 테두리(입력 · Dropdown)나 강조 배경(메뉴 항목 `data-highlighted`)이 있음. 키보드 흐름 테스트가 닿는 요소마다 확인 |
| 12 | 오버레이 포커스 | — | **남김(문제 없음)** — Radix Dialog(시트 · 모달 · 드로어)가 가두기 · Esc · 복귀. 키보드 흐름 테스트로 확인 |
| 13 | 🤖 Claude 판단 — 라디오 묶음(Radix RadioGroup)에서 아무것도 안 고른 채 첫 방향키는 포커스만 옮기고 고르지 않는다(둘째 방향키부터 고름) | WAI-ARIA 패턴과 조금 다름 | **남김** — Space로 고를 수 있어 키보드 조작은 된다(WCAG 2.1.1 충족). Radix 동작이라 감싸서 고치면 DS 동작이 갈라진다. 근거: 하드닝은 동작 변경 최소. 되돌리려면: DS `Radio`의 `onFocus`에서 값이 없을 때 고르게 |
| 14 | 🤖 Claude 판단 — `region` 규칙 끔 | Radix 포털은 `body` 끝이라 늘 랜드마크 밖 | **남김** — 오버레이 이름 · 포커스는 Dialog가 맡는다. 되돌리려면: `DISABLED_RULES`에서 지우고 포털 컨테이너를 `main` 안으로 |
| 15 | 색 대비 — 토큰 6묶음 | 위 표 대비 노드 | **디자인에 넘김** — design-requests "P14 접근성 — 색 대비" Q56~Q61 + Figma 코멘트. 코드는 색 쌍만 검사에서 뺀다 |
| 16 | 확대 200% · 리플로 | — | **남김(문제 없음)** — 35곳 320 폭 가로 스크롤 0(캐러셀 · 표는 자기 안에서 가로 스크롤) |

**사용자 대기**: 실제 화면 읽기 도구(VoiceOver iOS · TalkBack) 청취 확인 — 사람만 할 수 있음. 대비 토큰(Q56~Q61) 디자인 답.

## fix-qa-1101 — 사용자 눈 QA 수정(셸 레이아웃 · 배너 · 상단 바 고정 · 프로필 버튼)

2026-11-01. 사용자가 `pnpm dev:mock` 화면에서 짚은 넷. 화면 근거는 기존 그대로(셸 PC 상단 바 GUI `712:1648`, 나머지 와이어/없음).

### 1. 클라이언트 이동 뒤 셸 레이아웃이 깨짐

- **원인**(관제탑 진단과 같음): Next 16(Cache Components)은 이동할 때 이전 페이지를 React `<Activity>`로 `display: none` 숨겨 DOM에 남긴다(`preserving-ui-state.md`). 셸이 `:has([표시])`로 "지금 화면"을 판정해 숨은 페이지의 표시에도 맞았다. 세 곳 — 호스팅 `[data-event-scope]`(본문 폭 제한 풀기 · 모바일 로고 헤더 숨김), 관객 `[data-shell-subheader]`(모바일 로고 헤더 숨김) · `[data-shell-no-search]`(검색 아이콘 숨김).
- **같은 가정을 훑은 결과**(`grep ':has(' / querySelector`): 넷째 — `isInProtectedArea()`의 `document.querySelector('[data-protected-area]')`(게이트 스켈레톤). 확인 중에 공개 화면으로 이동하면 숨은 스켈레톤이 "보호 영역 안"으로 읽힐 수 있어 같이 고쳤다. `TicketFormView`는 이미 effect 방식(`useHideEventHeader`)이라 그대로. `HomeCards`의 `:has(a:focus-visible)`·스토리 `querySelector`는 해당 없음.
- **고른 방법**: 표시를 단 요소에 `useActivityMarker()` ref(`src/features/shared/shell/useActivityMarker.ts`) — layout effect 정리(Activity가 숨기기 직전에 동기로 돈다)가 `data-activity-hidden`을 붙이고, 다시 보이면 뗀다. 셸 CSS는 `:has(${activeMarker(attr)})` = `[attr]:not([data-activity-hidden])`.
  - 이유: 서버 HTML에는 `data-activity-hidden`이 없어 새로고침 첫 화면이 지금과 똑같이 맞는다(CSS 판정 · 같은 DOM 유지, JS 화면 크기 분기 없음). Next 문서가 권하는 "숨겨질 때 effect 정리로 전역 효과를 끈다"와 같은 방식.
  - 표시 속성 자체를 지우지 않고 따로 붙이는 이유: `TicketFormView`가 `closest('[data-event-scope]')`로 틀을 찾는데, 다시 보일 때 자식 effect가 부모 effect보다 먼저 돌아 속성이 아직 없을 수 있다.
  - 고르지 않은 것: 셸이 `useSelectedLayoutSegment(s)`로 판정 — 경로 목록을 셸이 알아야 하고(하위 헤더 화면 11곳), 셸 쪽이 경로를 읽지 않는다는 기존 결정(`AudienceShell` 주석)과 어긋난다. 셸 상태(Context)로 표시를 모으는 방식 — 첫 렌더가 서버에서 표시 없이 그려져 새로고침 첫 화면이 깜빡인다.
  - `EventScopeFrame`은 ref를 위해 `'use client'`가 됐다(부모 `EventScopeView`가 이미 클라이언트라 경계 변화 없음).
- e2e `e2e/shell-activity.spec.ts` — 공연 대시보드 → "내 공연"(본문 위치·폭이 새로고침과 같음 · 로고 헤더), `/` → 드로어 → 공지 → 뒤로(모바일 로고 헤더), `/events` → 공연 상세(검색 아이콘). 셀렉터만 되돌린 빌드에서 5개 모두 실패, 고친 빌드에서 통과를 확인.
- 규칙: patterns §6 "숨은 Activity DOM이 `:has`·`querySelector`에 걸린다".

### 2. 상단 배너가 있으면 화면이 48px 넘침

- **원인**: 공연 스코프 `minHeight: calc(100dvh - 58px)`(`EventScopeFrame.css.ts`)와 PC 사이드바 `height: calc(100dvh - 58px)`(`EventScopeNav.css.ts`)가 배너 높이를 빼지 않았다. 셸 `minHeight: 100dvh` + 세로 flex 자체는 맞다(본문이 `flex: 1 0 auto`로 남은 높이를 채움).
- **수정**: 3단 틀은 `calc` 없이 셸 본문의 남은 높이를 flex로 채운다. 사이드바는 `height: 100%`(3단 왼쪽 칸) + `maxHeight: calc(100dvh - 58px)` + sticky — 내용 짧은 화면은 칸 높이(= 남은 화면), 긴 화면은 상단 바 아래 화면 높이. `sidebar` 기본의 `minHeight: 100%`(드로어용)가 `maxHeight`를 이겨 PC에서는 `minHeight: 0`으로 푼다.
- 다른 `100dvh`: `LoginGate.fullScreen`(게이트 스켈레톤 — 관객 보호 화면에서는 셸 안이라 확인 중 잠깐 헤더만큼 길다. 잠깐이라 두었다), `Loader.screenFull`·`Drawer`·`Modal`·`BottomSheet`(셸 밖 · 오버레이)는 해당 없음.
- 확인(ego-browser, 배너 있음 · 닫음): 1440 공연 대시보드(준비중) 넘침 0 · 사이드바 107~900, 390 티켓 관리(빈) 넘침 0. 390 대시보드는 내용이 화면보다 길어 스크롤이 맞다.

### 3. 상단 바 고정

- 고정(sticky top 0, `zIndex.header` 100 — 오버레이 `sheet` 1000 이상보다 아래): PC `TopBar`(관객·호스팅), 모바일 로고 헤더(관객·호스팅), 하위 화면 헤더(`AudienceSubHeader`), 공연 모바일 헤더(`EventMobileHeader`), 새 티켓/수정 ← 헤더(공연 헤더 대신이라). 공통 `stickyBar`(`src/features/shared/shell/shell.css.ts`), 높이 상수 `src/ui/theme/bars.ts`(`TopBar`·`Header`도 이 값을 쓴다).
- PC 공연 사이드바는 상단 바 아래(top 58)에 sticky, 넘치면 자체 스크롤. 공연 상세 PC 오른쪽 카드 sticky top 24 → 58 + 24.
- `html { scroll-padding-top }` 64(모바일) · 58(PC) — 포커스 이동·앵커가 고정 바에 가리지 않게(WCAG 2.4.11).
- 하단 고정 바(`EditorParts` · `TicketFormView` · `CheckoutView` · `NewEventView` sticky bottom, 공연 상세 모바일 fixed bottom)는 아래쪽이라 겹치지 않는다. `scroll-margin`을 쓰는 곳은 없었다.
- 🤖 Claude 판단(관제탑 판단 그대로) — 서비스 배너는 고정하지 않는다(위로 스크롤돼 사라진다). 근거: 배너는 한 번 읽으면 되는 안내, 고정 바가 둘이면 모바일 화면을 너무 가린다. 되돌리려면: 셸 `NoticeBannerView`를 바와 같이 sticky 묶음에 넣고 사이드바 top을 배너 높이만큼.
- 🤖 Claude 판단 — 호스팅 화면 안의 제목 헤더(호스트 만들기 · 호스트 설정 · 멤버 · 간편 공연 만들기의 `Header`)는 고정하지 않았다. 근거: 셸 로고 헤더 아래에 오는 화면 제목이라 둘 다 고정하면 모바일에서 128px가 가린다. 되돌리려면: 그 `Header`에 `stickyBar` + `top: HEADER_HEIGHT`.
- 🤖 Claude 판단 — PC 긴 공연 화면에서 배너가 보이는 맨 위 위치에서는 사이드바 맨 아래("공연 페이지 보기")가 배너 높이(48)만큼 화면 밖이다(스크롤하면 보인다). 근거: 사이드바 높이를 배너 유무로 바꾸려면 JS 측정이 든다. 되돌리려면: 배너 높이를 CSS 변수로 두고 `maxHeight`에서 뺀다.

### 4. 프로필(아바타 ▾) 버튼 호버 영역

- `AccountMenu.css.ts` `trigger` 좌우 4 → 12(`space[3]`), 바깥 여백 −8로 아바타·▾ 자리(오른쪽 끝 정렬)는 그대로. 최대 폭 200 → 216(늘어난 패딩만큼). 높이 40 알약 — 벨 호버 40 원과 같은 높이. 디자인 없음 → Figma 코멘트 `[개발 · 디자인 없음] 상단 바 프로필(아바타 ▾) 버튼의 마우스 올림 · 누름 모양`(GUI `712:1648`, 코멘트 1989756772).

## P14 — 회귀 · 레거시 URL · 검색 노출

**상태**: PR #85(2026-11-01, 브랜치 `9yujin/p14-regression`) — 하드닝. 화면 동작은 바꾸지 않았다. 바뀐 것: 운영 빌드에서 QR 판독 주입이 꺼짐(사용자 결정), v1 관객 주소 리다이렉트, PR 게이트에 e2e.

**찾은 것 · 처리**

| # | 무엇 | 처리 |
|---|---|---|
| 1 | QR 판독 주입(`dd:qr-scan`, P13b-V)이 운영에서도 열려 있음 | **고침(사용자 결정 2026-11-01)** — `scan-injection.ts` `QR_SCAN_INJECTION_ENABLED`(`NEXT_PUBLIC_QR_SCAN_INJECTION === '1'`, 빌드 때 인라인). 켜는 곳: `playwright.config.ts` webServer(e2e·QA가 빌드하는 그 빌드) · `scripts/dev-mock.mjs`. Dockerfile·PR 게이트 `check` 빌드는 꺼짐. e2e `hosting-checkin` · QA `hosting-qr` 통과. 🤖 스테이징은 운영과 같은 이미지(재배포만 — staging-deploy-plan)라 꺼진다 — 스테이징에서 켜려면 별도 빌드 인자. 맨 `pnpm build` 산출물로 `E2E_SKIP_BUILD=1`을 쓰면 hosting-checkin·hosting-qr이 깨진다(CLAUDE.md · qa-scenario 스킬에 적음) |
| 2 | v1 관객 앱 주소(tech-decisions §22 표)에 리다이렉트가 없음 — `/home` · `/history` 등이 404 | **고침** — `next.config.ts` `audienceRedirects`(307 — `/admin/*`과 같은 이유, 301 전환은 P15 URL 연속성). 아래 "레거시 URL 표" |
| 3 | 공유 지점(plan §3) 통합 흐름을 한 번에 보는 시나리오가 없음 — 피처 QA는 한쪽 화면만 | **고침** — `qa/scenarios/integration.qa.ts`(`pnpm qa integration`) REG-1~3 |
| 4 | mock: 관객이 보낸 선물 상태가 호스트 GI-1(`giftState`)에 안 이어짐(입장 상태는 이어져 있었음) | **고침(mock만)** — `myTicketGiftStateOf` → `guest-store` `toIssuedTicket`(관객 주문만). 실제 백엔드는 같은 테이블이라 해당 없음 |
| 5 | mock: 호스트가 새로 만든 공연(7001~)은 관객 체크아웃(O-0·O-1)·티켓탭 공연 정보가 fixture(`findPublicEvent`)만 읽어 주문할 수 없음 | **남김** — 통합 시나리오는 등록 → 관객 상세까지 7001로, 주문 이후는 fixture 공연 101로 잇는다. 고치려면 `fixtures/order.ts` `findCheckoutTicket`과 `my-ticket` `eventOf`가 `event-store`·`ticket-store`를 읽게 |
| 6 | 크롤러 상태 코드 | **남김(설계대로)** — 등록 전(준비중) 공연은 크롤러 UA에 404, 브라우저 UA는 스트리밍 200 + 찾을 수 없음 화면(tech-decisions §2). 통합 시나리오도 크롤러 UA로 본다 |
| 7 | Playwright e2e를 PR 게이트에 넣을지(plan P14) | **고침 — `main` push CI에서만**(사용자 결정 2026-11-01, 아래 "e2e 게이트") |
| 8 | 리치 결과용 JSON-LD | **고침(검사 추가)** — `event-json-ld.rich-results.test.ts`: Google Event 필수(`name`·`startDate`·`location.address`) 오류 0, 권장 경고는 `offers`(P5b 원칙으로 뺌)·`performer`(공개 응답에 없음)뿐, 날짜 오프셋 · 절대 URL, mock 공개 공연 전부. 장소 이름만 있고 주소가 없으면 `location.address` 오류(리치 결과 자격 없음 — 호스트 입력 문제라 남김). 실제 리치 결과 테스트·서치 콘솔은 운영 도메인 뒤(P15) |
| 9 | `generateSitemaps` | **남김(근거)** — sitemap은 종료 전 공연만 넣는다. 운영 공개 GP-2(`includePast=false`) 2026-11-01 **33개**(지난 공연 포함 전체 1,141) — 상한 2,000(`MAX_PAGES` 40 × 50)까지 멀다. 상한에 닿으면 `sitemap.events_truncated` 경고 로그가 남으니 그때 나눈다 |
| 10 | 기본 OG 이미지 | **사용자 대기** — 디자인 대기(`src/utils/site.ts` 값 하나) |

(11~13은 아래 ego-browser 확인)

**레거시 URL 표**(tech-decisions §22 전수 — e2e `legacy-urls.spec`(관객 · 그대로) · `hosting.spec` "리다이렉트"(`/admin/*`))

| v1 | v2 | 상태 |
|---|---|---|
| `/` · `/events/:id` · `/mypage` · `/login` · `/login/expired` · `/kakao/callback` · `/meta/term` · `/meta/privacy` | 그대로 | 200(이번에 e2e 추가) |
| `/home` | `/` | 307 **새로** |
| `/events/:id/book/option` · `book/order` | `/events/:id` | 307 **새로**(그 밖의 `book/*`은 404) |
| `/pay/confirm` · `success` · `fail` | `/orders` | 307 **새로** |
| `/history` | `/orders` | 307 **새로** |
| `/history/mycoupon` | `/mypage` | 307 **새로**(`/history/:id`보다 먼저) |
| `/history/:orderId` | `/orders/:orderId` | 307 **새로** |
| `/ticket` · `/ticket/:id` · `/ticket/qr` | `/tickets` | 307 **새로** |
| `/admin` · `/admin/new/hosts` · `/admin/new/events/:step` · `/admin/hosts/:id/*` · `/admin/events/:id/*` · `/admin/login` | 표대로 | 307(P10a부터 있음) |
| `/admin/kakao/callback` | — | 404(표대로 받지 않음) |

쿼리는 Next가 그대로 넘긴다(공유 링크의 `utm_*`). `/pay/*`의 PG 쿼리도 넘어가지만 `/orders`는 읽지 않는다.

**통합 시나리오**(`qa/scenarios/integration.qa.ts`, 모바일 390 · PC 1280/1440, 2회 연속 6/6)

| ID | 흐름 | 공유 지점 |
|---|---|---|
| REG-1 | [호스팅] 간편 만들기 → (크롤러 404) → 기본 정보(포스터 · 주소 · 문의처) → 상세 정보 → 등록 → [관객] 상세 200 · 이름 · 장소 · 섹션 본문 | S3 |
| REG-2 | [관객] 상세 → 2매 · 옵션 → 체크아웃 50,000 원 = 입금 확인 금액 → 주문 완료 → 주문상세 승인대기 → [호스팅] 예매자 관리 같은 주문 승인 대기 · 50,000 → 승인 → [관객] 티켓탭 NEW · 2장 → 한 장 선물 링크 → 남은 한 장 셀프 체크인(고르기) → [호스팅] QR 스캔 "이미 입장" · 선물 티켓 "선물 대기" → 발급된 티켓 탭에 같은 두 장(입장 · 선물 대기) | S1 · S2 · S4 · S5 |
| REG-3 | [호스팅] 판매 중단 → [관객] 상세 "판매 중단" · 잔여 숨김 → 재개 → 관객 다시 고를 수 있음 | S1 |

S7(알림)·S8(호스트 홈)·S9(공지)는 한 화면 안의 분기라 피처 QA(notifications · host-home · host-settings · notices)가 본다.

**e2e 게이트**(사용자 결정 2026-11-01 — `main` push에서만)

- 처음 안(🤖): PR마다 `e2e` job 3조각(조각 4~6분, 게이트 약 6분) — 이 PR의 CI에서 두 번 녹색. 관제탑 검토에서 바꿈
- 결정: `pr-gate.yml` `e2e` job에 `if: github.event_name == 'push'`(`main` push에서만, PR에서는 skipped), 조각 없이 한 job · 빌드 1번, job 30분 · 테스트 단계 20분 상한, 전체 Chromium(`auth-bfcache`가 `channel: 'chromium'`) 별도 캐시 키, 실패 trace artifact 7일. `retries` 0
- 근거: PR 전에는 세션이 바꾼 라우트에 닿는 e2e를, 그룹 경계에서는 관제탑이 전체 회귀를 이미 돌린다 — PR마다 러너 3대 · 빌드 3번은 낭비. #43 같은 회귀는 `main` push에서 잡힌다
- 측정: 로컬 전체 2회 — 555 통과 · 실패 0 · 플레이크 0, 7.3분(빌드 포함) · 6.9분. CI 3조각 합 약 14분(한 job이면 빌드 1번이라 그보다 짧을 것)
- QA 시나리오는 계속 CI 밖(캡처 리포트 — 관제탑이 그룹 끝에 돌림)
- 되돌리려면: `pr-gate.yml`의 `e2e` job을 지운다(tech-decisions §CI·§10 줄도)

**`pnpm qa` 전체**(2026-11-01, 이 브랜치, `E2E_SKIP_BUILD=1` — e2e가 빌드한 QR 주입 켠 빌드) — **387 통과 · 실패 0 · 건너뜀 61**(수동 시나리오 · 뷰포트 제외), 8.8분. 첫 실행은 새 통합 시나리오만 4건 실패(크롤러 UA 기준 · 문의처 빠뜨림 · "승인대기" 글자 · mock 선물 상태 — 위 #4 · #6) → 고친 뒤 위 숫자. 기존 피처 QA는 첫 실행부터 전부 통과

| 시나리오 | 통과 | 실패 | 건너뜀 | | 시나리오 | 통과 | 실패 | 건너뜀 |
|---|---|---|---|---|---|---|---|---|
| auth-gate | 15 | 0 | 7 | | hosting-qr | 16 | 0 | 4 |
| checkout | 27 | 0 | 11 | | hosting-ticket | 30 | 0 | 2 |
| event-detail | 18 | 0 | 2 | | **integration** | 6 | 0 | 0 |
| events | 19 | 0 | 1 | | login | 18 | 0 | 2 |
| gift | 14 | 0 | 8 | | mypage | 33 | 0 | 1 |
| home | 8 | 0 | 2 | | notices | 16 | 0 | 0 |
| host-home | 14 | 0 | 0 | | notifications | 14 | 0 | 0 |
| host-settings | 28 | 0 | 0 | | self-checkin | 14 | 0 | 2 |
| hosting-event | 20 | 0 | 2 | | shell | 10 | 0 | 4 |
| hosting-guests | 23 | 0 | 3 | | ticket-select | 13 | 0 | 3 |
| hosting-home | 18 | 0 | 0 | | tickets | 13 | 0 | 7 |

**e2e 전체**: 555 통과 · 37 건너뜀 · 실패 0, 2회(7.3분 빌드 포함 · 6.9분).

**CI 시간(이 PR, 처음 안 3조각일 때, 2026-11-01)**: `check` 3분 4초 · `e2e` 조각 5분 48초 / 4분 9초 / 4분 18초(나란히 — 게이트 벽시계 약 6분). 지금은 `main` push에서만 한 job. 첫 실행은 조각 2·3에서 `auth-bfcache.spec`이 실패했다 — 그 spec만 전체 Chrome(`channel: 'chromium'`)을 쓰는데 `--only-shell`로 깔아서. e2e job은 전체 Chromium을 별도 캐시 키(`playwright-full-…`)로 깐다.

**ego-browser 확인**(운영 빌드 — e2e가 만든 standalone + 가짜 백엔드 앞문. 아래 #12 때문에 `pnpm dev:mock`이 아니다)

| 폭 | 본 화면 · 흐름 | 결과 |
|---|---|---|
| 390 | v1 `/events/101/book/option`(로그인 흉내) → 상세 → 티켓 시트 2매 → 체크아웃(옵션 예 · 보컬 · 동의) → 입금 확인 → 주문 완료 | 총액 50,000 원 = 입금 확인 금액(티켓 30,000 + 옵션 20,000), 완료 화면 두 버튼 |
| 390 | v1 `/history/<uuid>` → 주문상세 | `/orders/<uuid>`, 승인대기 |
| 390 | 예매자 관리 `?order=` 시트 → [승인] | 같은 주문 R1000019 · 50,000원 · 옵션 응답, 승인 완료. 시트 열리는 중에는 [거절][승인]이 아래에 있다가 다 열리면 바닥에 고정(문제 아님) |
| 390 | v1 `/ticket` → 티켓탭 | `/tickets`, NEW 공지 바 |
| 1188 | 티켓탭 → 카드 → 입장 QR(1/2) → [선물하기] → 유의사항 → 링크 생성 완료 | 정상 |
| 390 | 셀프 체크인 `/check-in?token=…` | 후보 3장 — 선물 대기 티켓(T1009001)은 빠지고 우리 주문의 T1009002가 있음 → 입장 완료 |
| 1440 | 호스트 QR 체크인 — 주입으로 T1009002 · T1009001 | 이미 입장 · 선물 대기 결과 카드, 통계 1/9 |
| 1440 | v1 `/admin/events/101/guests` → 발급된 티켓 탭 | 같은 두 장(입장 시각 · "선물 대기" 칩) |
| 1440 | v1 `/admin/new/events/1?hostId=11` → 간편 만들기 → 대시보드 | `/hosting/new/events?hostId=11`(쿼리 유지), 1/3, 등록 전 관객 주소는 "찾을 수 없어요" |
| 1440 | v1 `/admin/events/101/tickets/new` → 티켓 관리 → 판매 중단 → 관객 상세 → 재개 | 관객 "판매 중단"(잔여 숨김) → 재개 뒤 "잔여 40매"(42 − 승인 2 — 재고도 이어짐) |

| # | ego-browser에서 찾은 것 | 처리 |
|---|---|---|
| 11 | 포스터가 깨진 그림 | **남김(mock)** — 가짜 이미지 주소(`image.mock.dudoong.test`)는 풀리지 않는다 |
| 12 | `pnpm dev:mock`(그리고 main의 `:3000` dev 서버도)에서 ego-browser로 열면 클라이언트 조회가 돌지 않음 — 티켓 옵션 스켈레톤 · 로그인 아바타 없음 · [티켓 구매하기] 비활성. dev 로그에 `Route "/events/[eventId]": … unstable value Date.now() while prerendering`(`serverQuery` → TanStack `fetchQuery`) · `instant-unrendered-segment` 안내 | **남김(조사만)** — 운영 빌드에서는 같은 흐름이 정상이고 e2e·QA도 운영 빌드다. dev 전용이고 이 브랜치가 만든 것이 아니다(main dev 서버도 같음). 다음 dev 화면 확인 전에 원인을 볼 거리 — Cache Components dev 검증과 `fetchQuery`의 `Date.now()` |
| 13 | 호스트 QR 화면을 열면 브라우저 카메라 권한 창 | **남김(정상 동작)** — 카메라 화면은 캡처를 지우고 남기지 않았다. 판독은 주입으로 확인 |

## P15 — 컷오버 준비(코드 · 문서 몫)

2026-11-01, `release-v2-cutover`(브랜치 `9yujin/release-v2-cutover`). 이 저장소에서 코드 · 문서로 되는 것만 — Deploy 저장소 · 운영 · 태그 · 서치 콘솔은 사람 몫이고 [`cutover-runbook.md`](./cutover-runbook.md)에 단계 · diff로 적었다.

**바꾼 것**

| 무엇 | 위치 |
|---|---|
| v1 관객 주소(§22 표) · `/admin/*` 리다이렉트 307 → **308(영구)**. `/hosting/events/:id` → 대시보드는 v2 안의 주소라 307 그대로 | `next.config.ts` |
| e2e 기대 상태 코드만 307 → 308(쿼리 유지 · 404 줄 그대로). `hosting.spec` "리다이렉트"에서 `/hosting/events/101`을 따로 307로 | `e2e/legacy-urls.spec.ts` · `e2e/hosting.spec.ts` |
| 포스터 · 커버 `next/image` 전환 — 새 `UploadedImage`(업로드 출처면 최적화, 아니면 `unoptimized`) + `isOptimizableImage` | `src/ui/components/UploadedImage/` · `src/utils/image.ts`(+ 테스트) |
| `images`: `remotePatterns` 업로드 출처 하나(`https://asset.dudoong.com/**`), `qualities [75]`, `minimumCacheTTL` 31일, `maximumRedirects 0` | `next.config.ts` |
| 전환한 곳 10 — 공연홈 · 리스트 · 호스트 홈 카드(`ConcertCard`), 공연 상세, 티켓탭 카드, 선물 랜딩, 주문내역 · 아카이빙, 호스트 홈 커버, 공연준비 홈 카드 · 공연 사이드바 · 대시보드 | 각 화면 |
| 컷오버 · 롤백 런북(순서 · 프리즈 조건 · go/no-go · Deploy diff · 롤백 · 리허설 · 버전 올리는 법 · 컷오버 뒤) | `.claude/docs/cutover-runbook.md` |

**308 · 301 판단**(1번) — 설치본 `node_modules/next/dist/docs/01-app/03-api-reference/05-config/01-next-config-js/redirects.md`: `permanent: true`는 308, 301은 "옛 HTTP 클라이언트"를 위한 `statusCode`로만. 308은 메서드를 지키고(301은 브라우저가 POST를 GET으로 바꿀 수 있다), 구글은 308을 301과 같은 영구 신호로 다룬다. 이 주소들은 링크 · 북마크로 여는 GET뿐이라 둘의 차이가 실제로 없고, 문서가 권하는 기본값을 쓴다. 🤖 Claude 판단 — 근거: 위 문서 · 대상 주소가 GET뿐 / 되돌리려면: `adminRedirects` · `audienceRedirects`의 `permanent: true`를 `statusCode: 301`로(둘을 같이 쓸 수 없다), e2e 기대값 308 → 301.

**308의 대가** — 브라우저가 영구로 기억해서, 컷오버 뒤 롤백하면 그 사이 옛 주소를 연 사람은 v1에 없는 v2 주소로 간다(404). 런북 §5-3에 롤백용 nginx 되돌림(v2 주소 → v1 주소 302)을 미리 만들어 두게 했고, "안정될 때까지 307" 선택지를 런북 "결정 대기"에 남겼다.

**`next/image` 방법 — 고른 것과 이유**(2번)

- **최적화 여부를 주소로 가른다**(`unoptimized={!isOptimizableImage(src)}`). remotePatterns 밖 주소를 `/_next/image`로 보내면 400이라 그림이 깨진다. 가짜 백엔드(`image.mock.dudoong.test`) · 혹시 남은 다른 호스트 주소 · 깨진 값이 원본 `<img>`처럼 그대로 나와 e2e · QA · Storybook이 바뀌지 않는다. 환경변수로 끄는 방식(`NODE_ENV`·`E2E`)은 운영 빌드와 테스트 빌드를 갈라 놓아서 쓰지 않았다
- **`width`/`height` + 기존 CSS**(`fill`이 아님) — 크기는 지금처럼 CSS(`width/height 100%`, `object-fit`)가 정하고, 숫자는 비율 · `sizes` 없을 때 1x/2x 기준으로만 쓴다. 레이아웃이 바뀌지 않는다
- **`sizes`** — 폭이 화면에 따라 바뀌는 곳만(카드 그리드 `(min-width: 1024px) 320px, (min-width: 600px) 33vw, 50vw`, 상세 `(min-width: 1024px) 282px, 100vw`, 티켓 · 선물 카드 `(min-width: 392px) 294px, 75vw`, 주문 76/120, 커버 100vw). 고정 크기(94 · 48 · 180)는 `sizes` 없이 1x · 2x
- **LCP** — 공연 상세 포스터 `loading="eager"` + `fetchPriority="high"`. `preload`(옛 `priority`)는 쓰지 않았다 — 설치본 `image.md` "In most cases, you should use `loading="eager"` or `fetchPriority="high"` instead of `preload`"
- **remotePatterns 값** — 운영 공개 GET(`/api/v2/events`)의 `posterImageUrl`이 `https://asset.dudoong.com/production/event/…`, 이관 본문 이미지도 같은 호스트(`src/api/__mocks__/fixtures/v1-sections.ts`). 스테이징은 경로 첫 칸만 다르다고 보고 호스트 전체(`/**`)를 받는다 — 스테이징 업로드 주소가 다른 호스트면 원본으로 나올 뿐 깨지지 않는다(리허설 체크 줄)
- **CSP** — 영향 없음. 최적화된 그림은 같은 출처(`/_next/image`)라 `img-src 'self'`, 원본으로 남는 것은 이미 있는 `https:`(`src/utils/csp.ts`)
- **standalone · sharp** — `.next/standalone/node_modules/.pnpm`에 `sharp@0.35.5`가 들어간다(로컬 macOS 빌드 확인). 컨테이너(alpine arm64)는 lockfile의 `@img/sharp-linuxmusl-arm64`가 깔린다 — 스테이징 리허설에서 `/_next/image` 200 `image/webp`로 본다(런북 §4)
- 🤖 Claude 판단 — 근거: 위 / 되돌리려면: `UploadedImage`가 항상 `unoptimized`를 넘기게(`isOptimizableImage`가 `false`) 한 줄 — 화면 코드는 그대로 둬도 원본 `<img>`와 같다

로컬 확인(운영 빌드 + 가짜 백엔드 앞에 가짜 이미지 주소를 실제 업로드 주소로 바꾸는 확인용 프록시 — 커밋하지 않음): 원본 포스터 2,417,724B → `/_next/image?…&w=640&q=75` 59,544B `image/webp`(약 1/40). 업로드 출처 밖 주소(`example.com`) → 400.

**릴리스 경로 점검**(4번, deploy-plan §8 D3) — `release.yml` · `image.yml`을 deploy-plan §5와 대조: 트리거(`main` push → `:dev`, `v*.*.*` 태그 → `:2.x.y`), 승격 판단(`:dev` digest 고정 → 라벨 `org.opencontainers.image.revision` = `GITHUB_SHA`), 재실행 멱등(같은 버전 · 같은 커밋이면 성공), sha 태그 없음, 역할 `dudoong-github-ecr-front-v2` — 문서와 맞다. 워크플로는 고치지 않았다. 확인한 바깥 사실: `image.yml`은 main 머지마다 성공 중(2026-11-01 3회), **태그 ruleset이 없다**(`gh api repos/Gosrock/dudoong-frontend-v2/rulesets` → `[]` — 문서는 "관리자만"을 전제한다 → 사용자 대기), 태그는 아직 하나도 없다. 주석 달린 태그의 `GITHUB_SHA`(§9 17번)는 실행 전엔 알 수 없어 런북에 **가벼운 태그**로 달게 적었다. 버전 규칙(`v2.MINOR.PATCH`, 첫 컷오버 `v2.0.0`, `package.json` version은 쓰지 않음)은 런북 §6.

**Deploy 저장소 대조**(`d37e9ae`, 읽기만) — D2(§6 1~4 · 8번)가 **아직 안 들어갔다**: 스테이징 compose front가 `dudoong-ticket:dev`(v1), `site.conf` `location /`이 `localhost:3000`, `/_next/image`는 전 호스트 차단, `remote-deploy.sh`는 백엔드만 본다. 그래서 런북을 "PR ① 스테이징을 v2로 → 리허설 → PR ② 운영 컷오버" 두 단계로 썼다. `proxy_headers.conf`가 `Host $host` · `X-Forwarded-Proto`를 넘겨 deploy-plan §9 0번(`og:url`)은 설정상 맞다(값 확인은 리허설). nginx 설정은 이미지에 구워져 `Nginx-v*` 태그 → `nginx-build.yml` → compose 태그 순서.

**검사**: typecheck · 바꾼 파일 eslint · `vitest related`(5 파일 52) · 스토리 `ConcertCard` 5 · `pnpm build` 통과. **e2e 전체** 560 통과 · 38 건너뜀 · 실패 0(7.0분, 로컬 — PR CI에서 돌지 않아 전부 로컬로). **QA** `event-detail` 18/0(수동 1) · `home` 8/0(수동 1) · `tickets` 13/0(수동 1).

**ego-browser 확인**(운영 빌드 standalone + 가짜 백엔드 + 확인용 프록시 — 가짜 이미지 주소를 실제 업로드 주소 두 개로 바꿔 `/_next/image` 경로를 탄다)

| 폭 | 화면 | 결과 |
|---|---|---|
| 390(DPR 3) | 공연홈 | 카드 포스터 `currentSrc` = `/_next/image?…&w=640&q=75`, 163px 폭, 로드됨. 포스터 없는 공연(103)은 빈 상자 그대로 |
| 390 | 공연 상세 | `/_next/image?…&w=1200`(342px × 3), `loading=eager` · `fetchPriority=high` · `sizes` 서버 HTML에 있음 |
| 390 | 티켓탭(로그인 흉내) | 카드 3장 `/_next/image?…&w=1080~1200`(293px × 3) |
| 1440(DPR 1) | 공연홈 · 공연 상세 · 티켓탭 | 모두 `/_next/image`, 로드됨(폭 282 · 282 · 294). 고른 폭이 1080~1200인 것은 앞서 390×3에서 받은 큰 그림을 브라우저가 캐시에서 다시 쓴 것 — srcset에는 640부터 있다 |
| 390 | v1 `/history/mock-order-tickets-a` · `/ticket/qr` · `/admin/events/101/guests` | 각각 `/orders/…` · `/tickets` · `/hosting/events/101/guests`로 도착 |

상태 코드(같은 서버, `curl`): `/home` 308 → `/`, `/history/abc?x=1` 308 → `/orders/abc?x=1`(쿼리 유지), `/ticket/qr` 308, `/admin` 308 → `/hosting`, `/admin/events/101/guests` 308, `/hosting/events/101` 307(그대로).

## 전체 회귀 2026-11-01(#88 뒤)

사용자 요청 "지금까지 전체 동작 e2e 한 번 돌리고, 리포트도 최신화". 기준 main `91a3f9d`(#88 리다이렉트 308 · 포스터 `next/image` 뒤, #87 · #89는 문서만). 로컬 포트 3170 · 4170.

**결과**

| 검사 | 통과 | 실패 | 수동 | 건너뜀 |
|---|---|---|---|---|
| `pnpm test:e2e`(빌드 포함, 7.1분) | 560 | 0 | — | 38 |
| `pnpm qa` 전체(시나리오 22개, 8.9분) | 395 | 0 | 16 | 0 |

앞 회귀(387)보다 8이 늘었다 — 아래 새 시나리오 4개 × 모바일 · PC.

**고친 것**: 앱 코드 없음(진짜 회귀 없음). 첫 QA 실행의 실패 3건은 모두 새로 더한 단계의 셀렉터 · 기대값 오류였다 — `getByRole('button', { name: '메뉴 열기' })`가 공연 헤더의 "공연 메뉴 열기"까지 잡음(새 단계만 `exact: true`), 서비스 배너가 여럿이라 하나 닫으면 다음 것이 뜸(`useNoticeBanner` 설계대로 — 정한 횟수만 닫고 모두 없어질 때까지). 고친 뒤 새 단계만 3회 연속 통과(플레이크 아님), 이어서 전체 1회 통과.

**더한 시나리오 단계**

- `shell.qa.ts` SHELL-8 — 공연 준비 홈(새로고침) 본문 x · 폭 · 여백을 재고, 준비중 공연 대시보드 → 사이드바(PC) / ☰ 드로어(모바일) "내 공연"으로 클라이언트 이동한 뒤 같은지(숨은 Activity 공연 화면이 DOM에 남은 것도 전제로 확인), 모바일 로고 헤더가 다시 보이는지(#86 §1)
- SHELL-9 — 관객 공연홈 · 호스팅 공연 대시보드를 아래로 스크롤해도 PC 상단 바 y 0 · 공연 사이드바 y 58, 모바일 로고 헤더 · 공연 헤더가 맨 위(#86 §3)
- SHELL-10 — 서비스 배너가 뜬 짧은 화면(PC 1440 준비중 대시보드, 모바일 390 티켓 관리 빈 목록)의 세로 넘침 0, 배너를 모두 닫아도 0(#86 §2)
- `integration.qa.ts` REG-4 — v1 주소 4개(예매 단계 + utm · `/pay/success` + 쿼리 · `/history` · `/ticket/qr`)가 308 + v2 목적지(쿼리 유지), 브라우저로 열면 공연 상세(쿼리 그대로) · 주문내역에 닿는다. 공연 상세 서버 HTML의 포스터가 가짜 백엔드 주소 원본(`/_next/image` 아님)인지 단언하고, 리포트 캡처의 깨진 포스터는 가짜 환경 한계라는 노트를 단다(#88)

**리포트**: 관제탑 워크트리 `qa/reports/all/2026-11-01T19-05-41/`(`latest`), `qa/reports/shell/2026-11-01T19-04-53/`(`latest`) — 커밋하지 않음.

**ego-browser 확인**(빌드 standalone + 가짜 백엔드, 390 · 1440): 리포트 index.html(395/0/16, 캡처 887장 깨짐 0), SHELL-8 이동 뒤 x · 폭 · 여백 = 새로고침(1440 80/1280/80px, 390 24/342/24px, 모바일 로고 헤더 보임), SHELL-9 상단 바 y 0 · 사이드바 58 / 모바일 공연 헤더 버튼 y 12, SHELL-10 배너 있음 넘침 0(두 폭), REG-4 `/events/101/book/order?utm_source=kakao` → `/events/101?utm_source=kakao`, `/history` → `/orders`. `pnpm dev:mock`(next dev)은 보호 화면이 "로그인 확인 중"에서 넘어가지 않아(dev 전용, 운영 빌드는 정상 — 원인 미조사) 운영 빌드로 봤다.


## 스테이징 QA 수정(관객) — #90 soft 404 · #92-4 · 8 · 9

스테이징 v2 첫 배포(Gosrock/DuDoong-Deploy#94) 뒤 팀원 QA 이슈 중 관객 몫. 호스팅 몫(#92 1·3·5·6·7·FAB)은 병렬 세션 `fix-staging-hosting`. 브랜치 `9yujin/fix-staging-audience`.

### #90 없는 공연 200 — 원인과 결정

**스테이징과 로컬은 다르지 않다.** 로컬 운영 빌드(`output: standalone`, `node .next/standalone/server.js` + 모든 요청 404인 가짜 백엔드)에서 스테이징과 같은 결과가 나왔다(수정 전, `curl -A … /events/999999999`):

| UA | 스테이징 | 로컬 standalone |
|---|---|---|
| 실제 카카오(`facebookexternalhit/1.1; kakaotalk-scrap/1.0; +https://devtalk…`) | 404 | 404 |
| `kakaotalk-scrap/1.0`만(이슈 재현 명령) | 200 | 200 |
| `Mozilla/5.0` | 200 | 200 |
| Googlebot(`Mozilla/5.0 (compatible; Googlebot/2.1; …)`) | 200 | 200 |
| 네이버 Yeti | 404 | 404 |

nginx 압축·버퍼링, 이미지 빌드 방식은 원인이 아니다. 스테이징 응답 헤더 `x-nextjs-prerender: 1` · `x-nextjs-postponed: 1`, 본문 `<html id="__next_error__">` + `noindex`.

**원인**(설치본 `streaming.md` "The HTTP contract" · "Cache Components", `build/templates/app-page-runtime.js`): Cache Components에서 `/events/[eventId]`는 빌드 때 셸(`instant = false`라 비어 있음 — prerender-manifest `response: 'empty'`, `fallback: '/events/[eventId]'`)이 만들어지고, 요청이 오면 런타임이 그 셸을 **바로 보내며(200 확정)** 이어서 렌더한다(`resumeRender`). 그 뒤의 `notFound()`는 상태 코드를 바꾸지 못하고 `noindex`만 넣는다. 셸을 건너뛰는 것은 `htmlLimitedBots`에 걸린 UA뿐(`shouldForceDynamicPPRRender = isRoutePPREnabled && !serveStreamingMetadata`)이다. Next 기본 목록에는 `facebookexternalhit`·`Yeti`는 있지만 **Googlebot은 없다**(JS를 실행하는 크롤러로 보고 셸을 준다), `kakaotalk-scrap`만 있는 UA도 없다. 이슈의 재현 명령은 줄인 카카오 UA였다(tech-decisions §2 "테스트할 때 UA를 줄여 쓰지 않는다").

**고친 것**: `next.config.ts` `htmlLimitedBots: HTML_LIMITED_BOTS`(`src/utils/html-limited-bots.ts`) — Next 기본 목록(설치본 `html-bots.js`의 정규식을 import) + `Googlebot` · `kakaotalk-scrap` · `Daumoa` · `bot/` · `crawler` · `spider`. 설정하면 기본 목록을 덮어쓰므로 기본 목록을 이어 붙인다(Next를 올리면 따라온다). 수정 뒤 로컬 standalone: 위 크롤러 UA 전부 404, 브라우저 200.

**🤖 Claude 판단 — 브라우저 UA는 200 + `noindex`로 둔다.** 브라우저도 404로 만드는 길은 `htmlLimitedBots: /.*/`뿐인데, 이 값은 라우트를 가리지 않고 **모든 UA · 모든 화면**을 셸 없이 렌더한다(같은 판정이 RSC 요청에도 걸린다) — 호스팅 센터 등 정적 셸 · 즉시 이동(프리페치 셸)을 다 잃는다. `proxy`에서 백엔드를 미리 불러 404를 정하는 길은 요청마다 GP-3를 두 번 부르고 공지 · 호스트 · 선물 라우트마다 같은 일을 해야 한다. 검색 · 미리보기에 중요한 것은 크롤러의 상태 코드이고, 사람에게는 화면(찾을 수 없어요)이 같다. 되돌리기: `next.config.ts`의 한 줄.

**검사**: `src/utils/html-limited-bots.test.ts`(크롤러 9종은 걸리고, 데스크탑 · iOS Safari · 카카오톡 · 네이버 · 웨일 인앱 브라우저는 안 걸림), e2e `event-detail.spec.ts` "없는 공연은 검색·미리보기 크롤러에 404 — {Googlebot · `kakaotalk-scrap/1.0` · Yeti · Daumoa}"(e2e는 원래 빌드한 standalone 서버를 띄운다 — 운영 산출물 기준). 브라우저 UA 단언 `[200, 404]`은 그대로.

### #92-4 주문 생성 타임아웃

- 서버 계약(api-contract "메서드 의미"): 같은 사용자의 같은 요청은 **10초 안**에만 앞 주문을 돌려주고 `Idempotency-Key`는 없다 → 재시도에 실을 요청 키가 없다. 프론트 타임아웃도 10초라, 타임아웃 뒤 다시 누른 주문은 언제나 서버 중복 판정 밖이다(서버가 늦게 성공하면 주문 두 개).
- `CallOptions.timeout`(`src/api/client.ts`)을 더하고 주문 생성만 `ORDER_CREATE_TIMEOUT_MS = 30_000`(`src/api/order/mutations.ts`) — 스테이징에서 서버가 26초 뒤 응답했다. **🤖 Claude 판단**(값).
- 응답을 못 받은 실패(`TIMEOUT` · `NETWORK`)는 결제 수단과 상관없이 새 결과 `ORDER_UNCERTAIN` — 폼 상단에 "주문 결과를 확인하지 못했어요. 다시 주문하기 전에 주문내역에서 주문이 들어갔는지 확인해 주세요." + [주문내역 확인](`/orders`) 링크, 주문 목록 쿼리(`['me','orders','infinite']`) 무효화. 토스트는 사라지고 Toast에는 액션이 없어(`src/ui` — 병렬 세션 소유) 폼 상단 안내로 했다. 5xx는 그대로(서버가 실패를 답했다 — 입금형 공용 토스트 · 무료 선착순 "다시 시도").
- 서버 몫(PR 본문 "백엔드 몫"): 주문 생성에 `Idempotency-Key`(또는 클라이언트 주문 키) 지원, 중복 판정 창을 응답 시간보다 길게, 26초 · 500의 원인.
- 검사: `http.test.ts` "요청 시간 제한" 2건, `useCheckout.test.tsx` "응답을 받지 못한 주문" 2건(입금형 · 무료 선착순).

### #92-8 '맨 위로'

`ScrollTopButton` — 화면 높이의 절반을 넘게 내려가야 보인다(`data-visible`, 숨김은 `visibility: hidden`이라 탭 · 스크린리더에서도 빠짐, 축소 모션이면 전환 없음). 서버 · 첫 렌더는 숨김으로 같다(patterns §1). 짧은 공연홈(가짜 데이터 390에서 최대 스크롤 109px)에서는 뜨지 않는다. **🤖 Claude 판단**: Figma 첫 화면(`759:12102`)에는 버튼이 보이지만 카드 제목을 가리는 쪽이 더 크다고 보고 스크롤 뒤 노출로 정했다.

### #92-9 체크아웃에 남은 '티켓 종류' 시트

**원인**: 시트에서 [티켓 구매하기]를 누르면 시트를 닫고(`'closing'`) 체크아웃으로 이동한다. Next 16은 이전 화면을 `<Activity>`로 숨겨 DOM에 남기고(patterns §10-4), 숨길 때 effect를 정리한다 — 닫힘 애니메이션 뒤 `onExited`를 부를 `useOnExited`의 타이머도 정리돼 시트가 `'closing'`에 멈추고 숨은 화면 안에 `role=dialog`가 남았다. overlay-kit로 연 것이 아니라(`TicketSheet` 주석 — 선택 상태를 따라가려고 선언적으로 그림) `<OverlayRouteReset />`의 `unmountAll()`에도 걸리지 않았다.

**고친 것**: `EventDetailView`에 `useLayoutEffect(() => () => setSheet('closed'), [])` — 화면이 숨겨지거나 언마운트될 때만 도는 정리라 시트를 바로 뗀다. 처음 그릴 때(StrictMode 이중 실행 포함)는 이미 닫힌 상태라 바뀌는 것이 없다.

**검사**: e2e `checkout.spec.ts` "공연 상세 시트에서 체크아웃으로 가면 시트(role=dialog)가 DOM에 남지 않는다"(모바일) — `getByRole`은 숨은 요소를 세지 않아 `[role="dialog"]` 개수로 센다, 뒤로가기 뒤 상세에도 0. 고치기 전 코드로 빌드해 돌리면 `Received: 1`로 실패하는 것을 확인했다.

### 검사 결과

typecheck · 바꾼 파일 lint · `vitest related`(60파일 1081건) 통과. e2e(standalone 빌드, 포트 3162 · 4162) `event-detail` · `checkout` · `home` · `event-list` · `a11y-keyboard` · `seo` 81 통과(3 건너뜀). QA `event-detail` 18 · `checkout` 27 · `ticket-select` 13 · `home` 8 · `events` 19 · `integration` 8 통과.

**ego-browser 확인**(`pnpm dev:mock`, `localhost:3062`): 공연홈 390 — 맨 아래까지 내려도 버튼 숨김 · 카드 제목 가림 없음 / 공연 리스트 390 · 1440 — 첫 화면 숨김 → 1000px 넘게 내리면 노출 → 누르면 맨 위 + 다시 숨김 / 공연 상세 390 — 시트 열기 → 일반 예매 → [티켓 구매하기] → 체크아웃 도착 뒤 `[role=dialog]` 0 / 체크아웃 390 · 1440 — 주문 POST를 네트워크 실패로 바꿔 [결제완료] → 확인 창 닫힘, 폼 상단 안내 + [주문내역 확인] → `/orders` 도착. `127.0.0.1`로 열면 dev 리소스가 `allowedDevOrigins`로 막혀 하이드레이션이 안 된다 — dev는 `localhost`로 연다.

## 스테이징 QA 수정(호스팅) — #92 의 1 · 3 · 5 · 6 · 7 · 8

스테이징 v2 첫 배포(Gosrock/DuDoong-Deploy#94) 뒤 팀원 QA 이슈 #92 중 호스팅 몫. 관객 몫(#90 · #92 의 4 · 8 '맨 위로' · 9)은 병렬 세션 `fix-staging-audience`. PR은 `Refs #92`.

| # | 원인 | 고친 것 |
|---|---|---|
| 1 지도 SDK 실패 | `kakaoGeocoder`가 SDK 로드 실패(키 도메인 401 · 네트워크 · 키 없음)도 `null`(= 주소 좌표 없음)로 돌려 "다른 주소를 골라 주세요"가 나왔다 | SDK 실패는 `GeocoderUnavailableError`를 던지고 훅이 `placeLookupFailure: 'unavailable'`로 나눠 "지도 서비스를 불러오지 못해 위치를 확인할 수 없어요…"(`PLACE_ERROR.mapUnavailable`) + 지도 자리 "지도를 불러오지 못했어요". 로그 이벤트도 `kakao_maps.load_failed`(warn) · `kakao_geocoder.not_found`(info)로 나눴다(주소는 남기지 않는다). **좌표 없이 저장은 허용하지 않는다** — 서버 `V2EventPlaceRequest`가 `latitude`·`longitude` 필수(api-contract "공연" 줄, `EventPlaceRequestSchema`). 같은 칸 오류("다른 주소를…")를 아래에 겹쳐 띄우지 않는다 |
| 3 '판매 중' 배지 | 칩 판정이 판매 기간만 보고 공연 등록 여부를 보지 않았다(`saleState: BEFORE_SALE`은 "재고 감소 없음"이라 판매 상태가 아니다) | `ticketSaleChipOf(…, eventRegistered)` — 준비중 공연이면 기간 안이어도 **판매 예정**. 판매 중단 · 판매 종료가 먼저. 상태별 단위 테스트 + 훅 테스트(준비중 공연에 만든 티켓 = `BEFORE_SALE` · `isPurchasable:false` · '판매 예정') |
| 5 깨진 이미지 | `UploadedImage` · `Avatar`에 실패 처리가 없었다(공연 둘러보기 `ConcertCard`만 자체 처리) | `UploadedImage`에 `fallback`(실패하면 그것을, 없으면 아무것도) + 하이드레이션 전 실패 검사, `Avatar`는 실패하면 캐릭터. 공연준비 홈 카드 · 공연 헤더 카드 · 대시보드 포스터는 `fallback`에 포스터 자리표시. `ConcertCard`는 공용 처리로 바꿔 자체 상태를 뺐다(모양 같음 — 회색 빈 상자). 셸 드로어 · 상단 바 메뉴 · 호스트 홈 · 멤버 아바타는 `Avatar`로 같이 고쳐진다 |
| 6 설정 저장 뒤 #441 | **재현 못 함**. React #441 = Flight 클라이언트가 받은 RSC 응답에 서버 컴포넌트 오류 행이 있다(운영은 메시지 생략, digest만) — `/hosts/17` RSC 렌더 중 서버에서 던졌다. dev:mock · 운영 빌드 + 가짜 백엔드에서 "공연준비 홈 → 호스트 카드 → 설정(소개글 + 프로필 이미지) → 저장 → 뒤로"를 돌려도 정상, 스테이징 `/hosts/17` RSC 요청 · GH-3 응답(스키마 통과)도 지금은 정상 | 회귀 e2e만 더했다(`hosting-host.spec.ts` "#92-6"). 서버 쪽 후보: 호스트 홈 서버 조회(GH-3, 토큰 없음)가 저장 직후 한 번 실패(5xx · 10초 시간 초과) — 그러면 `server_query.failed {resource:"hosts"}` 로그가 남는다. **사람 몫**: 스테이징 CloudWatch에서 그 시각의 `server_query.failed` · digest `3618770173` 확인 |
| 7 새 티켓 폼 직전 값 | Cache Components는 떠난 페이지를 `<Activity>`로 숨겨 state를 남긴다(`node_modules/next/dist/docs/01-app/02-guides/preserving-ui-state.md`). 초안 유지는 설계 의도가 아니었다(plan · implementation-log P12에 초안 언급 없음) | `TicketFormView`가 폼을 `useRouter().bfcacheId`로 key — push · replace로 들어올 때마다 새로, 뒤로 · 앞으로 가기만 복원. 수정 폼도 저장 뒤 다시 들어오면 최신 값. e2e "#92-7" |
| 8 FAB가 가림 | 이슈의 화면은 **호스트 홈**(`/hosts/:id`, "두둥! 등록한 공연이 없습니다." · 카드 D-day). 떠 있는 버튼은 `bottom: 24 + safe-area`인데 본문 아래 여백(80 · PC 64)은 safe-area를 빼고 계산돼 iPhone(34)에서 스크롤 끝에서도 마지막 줄을 가렸다(PC는 버튼 46 + 24 = 70 > 64) | `Fab.css.ts`에 `fabBottom` · `fabClearance.md/lg`(아래 24 + 버튼 높이 + 틈 16 + safe-area)를 두고 호스트 홈 · 공연준비 홈(모바일) · 티켓 관리(모바일) · 멤버 관리의 본문 아래 여백과 버튼 자리를 같은 값으로. 390에서 마지막 카드 아래 ↔ 버튼 위 20px(ego-browser 측정) |

#93 §4 "하단 고정 저장 버튼이 마지막 입력을 가림"은 원인이 다르다 — 그쪽 바는 `position: sticky`라 스크롤 끝에서는 자기 자리(흐름 안)에 있어 가리지 않고, 스크롤 중에 위 입력을 덮는 것은 sticky 바의 본래 동작이다. 이 PR에서 고치지 않는다(🤖 — 바꾸려면 sticky를 버리고 폼 끝 고정으로, 와이어 위치와 달라진다).

**결정**
- 🤖 등록 전 칩은 GUI의 '판매 예정'(청록)을 쓴다 — 전용 칩이 GUI에 없다. 되돌리려면 `ticket-rules.ts` `ticketSaleChipOf`의 `!eventRegistered` 줄을 지운다. Figma 코멘트 gui `767:50048`(2026-11-01)
- 🤖 지도 SDK 실패 문구 · 지도 자리 문구 — Figma 코멘트 gui `748:33492`(2026-11-01)
- 🤖 이미지 실패 대체(포스터 = 자리표시 그림, 프로필 = 기본 캐릭터) — Figma 코멘트 wire `424:11664`(2026-11-01)
- 🤖 `Avatar`를 클라이언트 컴포넌트로(실패 상태 기억). 서버 컴포넌트에서 그려도 된다

**검사**: typecheck · 바꾼 파일 lint · `vitest related` 332 통과, e2e(빌드 포함, 3161 · 4161) hosting-ticket · hosting-host · hosting-event · hosting · host-home · shell · shell-activity · a11y 272 통과, QA hosting-home 18 · hosting-ticket 30(수동 1) · hosting-event 20(수동 1) · host-settings 28 · host-home 14 · shell 16(수동 1) 실패 0.

**ego-browser 확인**(dev:mock, 390 · 1188): 호스트 홈 스크롤 끝 마지막 카드 아래 754 ↔ 버튼 위 774(390), 760 ↔ 780(PC) / 준비중 공연(140)에 무료 티켓을 만들면 칩 '판매 예정'(청록) / 만든 뒤 [+](FAB)로 새 티켓에 다시 들어가면 이름 빈 칸. 이미지 실패 · 지도 실패는 브라우저에서 만들 수 없어 단위 테스트로 봤다. 참고: dev:mock 보호 화면이 "로그인 확인 중"에서 멈추는 것(전체 회귀 절 끝)은 ego-browser 탭이 뒤에 있을 때였다 — `page.cdp("Page.bringToFront")` 뒤 바로 넘어갔다(백그라운드 탭 타이머 지연으로 보임). `127.0.0.1`로 열면 dev 리소스가 막혀 하이드레이션이 안 된다 — `localhost`로 연다.

## 레이아웃 고정 요소 — 이슈 #95 (layout-fixed-95, 2026-11-01)

사용자 눈 QA: 오버스크롤 때 네비바가 같이 밀린다 · 로그인 에셋은 움직이는데 말풍선은 고정 · Figma 배치를 그대로 옮겨 고정·레이아웃이 이상한 곳 전수조사. 결정과 버린 후보는 tech-decisions §33, 규칙은 patterns §3 "고정 요소".

### 1. 상단 바 — sticky → fixed

- 스크롤은 문서(window), 상단 바는 `sticky top 0`(fix-qa-1101)이었다. sticky는 흐름 안이라 고무줄(iOS Safari · macOS 트랙패드)에서 콘텐츠와 같이 밀린다.
- `fixedBar`(`shell.css.ts`, 옛 `stickyBar`) — `position: fixed; top 0; left 0; right var(--removed-body-scroll-bar-size, 0)`. 쓰는 곳: 관객 로고 헤더 · PC 상단 바 · 하위 화면 헤더(`AudienceSubHeader`), 호스팅 로고 헤더 · PC 상단 바 · 공연 모바일 헤더(`EventScopeNav`) · 티켓 폼 헤더.
- 바 자리: 셸 맨 위 `barSpace`(모바일 64 · PC 58) 하나. 페이지 안 헤더는 늘 셸 로고 헤더 대신 나오므로 같은 자리를 쓴다.
- 🤖 서비스 배너는 바 아래 흐름 안으로(design-requests Q44 셀 갱신). 위에 두면 fixed 바가 덮는다.
- 오버레이 스크롤 잠금(react-remove-scroll)이 스크롤바 폭을 body 여백으로 바꿀 때 그 폭을 바 오른쪽에서 빼 버튼이 튀지 않는다(Windows 등 스크롤바가 자리를 차지하는 환경).

### 2. 로그인 — 말풍선 + 캐릭터 한 묶음

- 말풍선은 Radix Tooltip `open`(포털 · floating-ui `fixed`)이라 스크롤·고무줄 때 혼자 화면에 붙어 있었다. DS `Tooltip` 파일에 흐름 안 `TooltipBubble`(같은 모양 · 아래 꼬리 · 포털 없음, 스토리 `InlineBubble`)을 더하고, 로그인은 `hero`(세로 flex: 말풍선 → 12 → 캐릭터)로 묶었다.
- 낮은 화면(`max-height: 700px` — 390×667 · 가로 모드)은 위아래 여백 64 → 24, 사이 40 → 24. 고정 높이가 없어 넘치면 문서가 스크롤한다. 390×667 한 화면에 들어오고, 667×375는 스크롤(바는 0에 그대로).

### 3. 전수조사

`src/**/*.css.ts`의 `fixed` · `absolute` · `sticky` · `100vh/dvh` · 고정 높이 · 음수 margin · 고정 `top/left` px 전부(absolute 50곳 — 대부분 화면 읽기 전용 글자 · 카드 안 배지 · 진행 막대라 문제없음). 화면은 ego-browser로 390×844 · 390×667 · 667×375 · 1024×560 · 1440×900을 열어 맨 위 · 스크롤 끝 · 드로어 열고 닫기를 봤다.

| 화면 | 증상 | 원인 | 처리 |
|---|---|---|---|
| 관객 · 호스팅 모든 화면 상단 바 | 고무줄 오버스크롤 때 바가 콘텐츠와 같이 밀림 | `sticky` | **고침** — `fixed` + `barSpace`(§1) |
| 로그인 · 세션 만료 | 캐릭터는 움직이고 말풍선은 고정 | 말풍선만 포털 `fixed` | **고침** — `TooltipBubble`(§2) |
| 로그인 게이트 대기 · 셀프 체크인 처리 중(`ScreenLoader fullScreen`) | 셸 안에서 바 높이만큼 세로로 넘쳐 스피너가 가운데가 아님 | `min-height: 100dvh` + 셸 바 자리 | **고침** — `FULL_SCREEN_MIN_HEIGHT = calc(100dvh - var(--shell-bar-space))`, 셸 루트가 변수에 64/58(셸 밖 호스팅 게이트는 0). 배너가 떠 있으면 배너 높이만큼은 여전히 넘친다(대기 화면이라 둠) |
| 공연 상세 PC 오른쪽 카드(`/events/[id]`) | 낮은 PC 화면(1024×560)에서 카드가 화면보다 길어 아래 [티켓 구매하기]가 페이지 끝까지 안 보임 | `sticky` 카드에 높이 제한 없음 | **고침** — `maxHeight: calc(100dvh - 58 - 24×2)` + 카드 안 스크롤 |
| QR 체크인 전체화면(CSS 대체 — iPhone Safari) | 덮은 채로 끌면 뒤 문서가 스크롤·고무줄 | `fixed inset 0`에 스크롤 잠금 없음 | **고침** — `touch-action: none` · `overscroll-behavior: none` |
| QR 체크인 카메라 · QR 크기 | iOS에서 툴바가 보이면 조금 넘침 | `70vh` · `60vh`(iOS `vh`는 큰 뷰포트) | **고침** — `dvh` |
| 체크아웃 입금자명 · 호스팅 편집 입력칸(Android) | 키보드가 올라오면 하단 sticky 버튼이 키보드 뒤로 | 기본 `interactive-widget=resizes-visual` | **고침** — 루트 `viewport` `interactiveWidget: 'resizes-content'`(iOS는 읽지 않음 — 실기기 SHELL-12) |
| 체크아웃 · 호스팅 편집 하단 바 · 티켓 폼 · 새 공연 단계 버튼 | 고무줄 때 하단 바가 콘텐츠 끝과 같이 움직임 | `sticky bottom 0`(콘텐츠 끝에 붙는 바) | 🤖 **그대로** — 디자인 판단 **Q62**(Figma 코멘트 gui `564:4156`). 콘텐츠를 가리는 문제는 fix-staging-hosting 몫 |
| PC 공연 사이드바(호스팅) | 트랙패드 고무줄 때 사이드바가 같이 움직임 | `sticky top 58`(높이 제한은 이미 있음) | 그대로 — 3단 왼쪽 열이라 fixed로 빼면 칸을 따로 잡아야 한다. 영향 작음 |
| 호스트 멤버 [+ 멤버 초대하기] · 호스트 홈 [+ 새 공연 만들기] FAB(1440) | 내용(최대 600 · 1280)과 멀리 화면 오른쪽 아래 끝에 붙음 | `fixed right 24` | **fix-staging-hosting 몫**(FAB·하단 고정 버튼) — 표에만. 아래 여백 · safe-area는 #92-8에서 고쳐졌고(`fabClearance`), 큰 화면 가로 위치는 남음 |
| 공연준비 홈 FAB · 티켓 목록 FAB | 오버레이가 스크롤바를 지울 때 옆으로 튐(스크롤바가 자리를 차지하는 환경) · iOS 키보드 위에 뜸 | `fixed`, 스크롤바 폭 보정 없음 | **fix-staging-hosting 몫** — `right: calc(… + var(--removed-body-scroll-bar-size, 0px))`이면 된다 |
| 공연 기본 정보 우편번호 검색(시트 · 모달) | 낮은 화면에서 460 iframe이 시트 안에서 이중 스크롤 | `height: 460` | **fix-staging-hosting 몫**(기본 정보 · 지도) — `min(460px, 60dvh)` 제안 |
| 공연홈 · 공연 리스트 [맨 위로] | iOS 키보드(리스트 검색칸) 위에 뜰 수 있음 | `fixed` | 그대로 — 스크롤한 뒤에만 보이고 검색 중에는 영향 작음 |
| 1200px 호스팅 콘텐츠 왼쪽 붙음 | — | — | **staging-ux-93 몫**(이 세션은 하지 않음) |
| 모달 · 바텀시트 · 드로어 · 티켓탭 QR 레이어 · 공연 상세 모바일 하단 바 | 문제없음 | `dvh` 상한 + 안쪽 스크롤 + `overscroll-behavior: contain` / 하단 바는 자리(spacer) 있음 | — |

### 검사

- typecheck · 바꾼 파일 lint · `vitest related` 28파일 192건 통과.
- `pnpm test:e2e` 전체(빌드 포함, 3164/4164): 569 통과 · 4 실패 — 4건은 새 "상단 바 고정" 테스트가 목록이 채워지기 전에 스크롤한 것(테스트 고침) → `shell.spec` · `shell-activity.spec` · `auth.spec` 다시 49/0. 기존 테스트는 고친 것 없음.
- `pnpm qa`: shell 18/0(SHELL-9 스크롤 끝 단계 · SHELL-11 로그인 말풍선 새로, SHELL-12 실기기 수동) · login 18/0 · event-detail 18/0 · hosting-qr 16/0 · self-checkin 14/0 · auth-gate 15/0.
- ego-browser: 390×844 · 1440×900에서 관객 `/` · `/events` · `/events/101` · `/orders` · `/mypage` · `/tickets` · `/notices`, 호스팅 `/hosting` · 공연 대시보드 · 기본 정보 · 티켓 만들기 · 예매자 관리 — 스크롤 끝에서 고정 바 top 0(64 / 58). 로그인 390×667 · 667×375 · 1440×900, 공연 상세 1024×560, 드로어 열고 닫은 뒤 스크롤 위치 그대로. 크롬 모바일 에뮬레이션은 고무줄을 재현하지 못한다(실기기 SHELL-12).

## 스테이징 QA 제안 #93 — 분류 · (가) 수정

이슈 [#93](https://github.com/Gosrock/dudoong-frontend-v2/issues/93)(스테이징 v2 첫 배포 뒤 팀원 UX 제안 30여 건). 버그 몫 #94(관객, 머지)·병렬 세션 `fix-staging-hosting`(#92 호스팅)과 겹치는 것은 하지 않았다. 근거 상태는 gui-screens §0.

### 분류표

(가) 지금 고침 · (나) 디자인 질문(design-requests) · (다) 서버·기획(backend-questions) · (라) 이미 됨/의도됨 · (—) 다른 세션 몫

| §-# | 제안 | 화면 근거 | 분류 | 처리 · 근거 |
|---|---|---|---|---|
| 1-1 | 홈 '두둥 소개' 없음, 카드 호스트명 없음 | 공연홈 **GUI 구현됨** | (라) | GUI `759:22391`이 근거(와이어 `128:738` 아님). 카드는 GUI `759:22415`(제목 · 날짜 · 장소). '두둥 소개'는 내용 · 목적지 미정이라 그리지 않음(P5a-V, Figma 코멘트 `759:22590`) |
| 1-2 ⭐ | 카드에 가격 · 무료 · 티켓 없음 · 매진 | GUI 구현됨 | (나)+(다) | Q63 · B25(카드 응답에 값 없음) |
| 1-3 | '공연임박순' 화살표 없음 | GUI 구현됨 | (라) | 서버 정렬이 하나라 고정 라벨(Q24) |
| 1-4 ⭐ | 상세 포스터 cover 잘림 | 공연 상세 **와이어로 구현됨** | **(가)** | `object-fit: contain` + 이미지 바탕색. 흐린 배경 · 업로드 비율 안내는 Q65 |
| 1-5 | PC [티켓 구매하기] 비활성 안내 · 티켓 카드 누름 표시 | 와이어 | (나) | Q66 — 버튼 상태를 와이어와 다르게 바꾸는 동작 변경 |
| 1-6 | PC 정보 표 값 오른쪽 정렬 | 와이어 | (나) | Q67 — DS `InfoRow` 모양(값 오른쪽). 바꾸면 DS 변형 |
| 1-7 | 날짜 표기가 화면마다 다름 | GUI · 와이어 섞임 | (나) | Q68 — **GUI Ready 화면끼리 다르다**(티켓탭 `908:11292` · 홈 카드 `759:22415`). 정할 형식이 Figma에 하나로 없어 고치지 않음 |
| 2-1 ⭐ | 결제 화면 공연 요약 | 체크아웃 GUI 구현됨 | (나) | Q69 |
| 2-2 ⭐ | 입금 전에 주문 먼저 만들기 | — | (다) | B23 |
| 2-3 | 입금자명 수정 · 예매자명/입금자명 용어 | GUI | (다) | B24(기획서 기본안 "입금자명 = 닉네임") |
| 2-4 | 계좌번호 끊어 보이기 | GUI | (나) | Q70 |
| 2-5 | 결제방식 선택 → 안내 순서 | GUI | (나) | Q70 |
| 2-6 | 동일 옵션 적용인데 (2/2) 아코디언 | GUI | (나) | Q71 |
| 2-7 | '옵션적용' · '입금 하셨나요?' · '승인여부' | GUI | (나) | Q72 — **셋 다 Figma GUI 원문**(`I567:1242;202:2006` · `567:9814` · `939:28045`, 2026-11-01 REST로 확인) |
| 2-8 ⭐ | 주문 완료 제목 · 주문번호 · 금액 · 계좌 재안내 | GUI | (나) | Q73(Q16 기본안 이어짐) |
| 2-9 | 무료 선착순에도 "승인여부" 문구 | GUI | (라) | 이미 갈라져 있다 — `orderResultKind` `ISSUED`(O-3 `status=APPROVED`)면 "티켓이 발급됐어요. 티켓 페이지에서 확인해 주세요!" + [티켓 페이지로](P7-V). 스테이징에서 본 티켓이 승인형 무료였는지(`approvalRequired`) 확인 필요 — 승인형이면 문구가 맞다 |
| 3-1 ⭐ | 캐러셀에 삭제된 · 지난 공연 섞임 | 티켓탭 GUI 구현됨 | **(가)** 순서 + (나) | `sortTicketGroups` — 다가오는·진행 중 → 지난(`displayStatus=PAST`) → 삭제된 공연(`event=null`), 같은 무리 안은 서버 순서(안정 정렬). 숨김 · '지난 티켓' 칸 · 1/30 표시는 모양이 바뀌어 Q64 |
| 3-2 | '공연임박순' 정렬 · 배지 매수 · 겹친 카드 | GUI | (라) | 근거는 GUI `908:3276`(와이어 `455:8958` 아님). 정렬 라벨은 #29로 뺐고, 배지 매수는 `stateCounts`("승인완료 2") |
| 3-3 | 즉시 발급 배지 '발급 완료' | GUI | (나)+(다) | Q74 · B26(T-1에 승인형 여부 없음) |
| 3-4 | 입장 QR [선물하기] 라벨 | GUI | (나) | Q75 |
| 3-5 | 주문내역 필터 · 삭제된 공연 주문 | 와이어 | (라) | Q36 열려 있음(필터 없이 최신순 고정 라벨) |
| 3-6 | 햄버거 말풍선을 호스트 0개일 때만 | 셸 와이어 | **(가)** | `ShellMenu.startHint` = 호스트 줄 빈 문구가 있을 때(미로그인 포함). 호스트 이름 잘림은 아바타 60 폭 한 줄 말줄임(의도, (라)) |
| 4-1 | 간편 만들기 [완료]가 입력 전에도 활성 색 | 와이어 | (라) | 누르면 인라인 오류(P11-L 검증 방식 — 이슈도 "잘 나옴") |
| 4-2 | `step=2` URL에 hostId | 와이어 | **(가)** | `wizardStepHref(2, hostId)` → `?step=2&hostId=` — 새로고침해도 같은 호스트로 Step2(입력값은 지역 상태라 비워짐) |
| 4-3 | 기본 정보 문의처 미리 채우기 | GUI 구현됨 | (나) | Q76 |
| 4-4 | 하단 고정 버튼이 마지막 입력을 가림 | — | (—) | 병렬 세션 `fix-staging-hosting`(#92) 몫 |
| 4-5 | 완료 화면 대신 대시보드 + 토스트 | 와이어 | (라) | design-requests Q7 기본안(plan P11 — 대시보드 + `?created=1` 토스트) |
| 5-1 ⭐ | 예매자 관리 390 열 구성 | 와이어 | (나) | Q77 |
| 5-2 | '승인 대기' 칩 빨간 숫자 | 와이어 | (나) | Q77 |
| 5-3 | 주문 상세 금액 내역 · 옵션 답 | 와이어 | (나) | Q78 |
| 5-4 | QR 스캔 카메라 회색 박스 · 권한 안내 | QR 와이어(결과 · 권한은 디자인 없음) | **(가)** + (다) | 아래. 티켓 번호 직접 입력 체크인은 B27 |
| 6-1 | 1200px 호스팅 센터가 왼쪽 735px | 호스팅 셸 GUI(PC) | (라) — 재현 안 됨 | `dev:mock` 1200폭에서 공연준비 홈 본문 1120(좌우 40)·공연 대시보드 3단이 화면 폭을 채운다. 스테이징 빌드 · 브라우저 확대 배율로 다시 볼 것(관제탑) |

### (가) 고친 것

- **말풍선**(`features/shared/shell`): `shellMenu`에 `startHint`(호스트 0개 — `hostRow.emptyText !== null`, `hostCount`가 남은 경우는 호스트가 있는 것으로). `ShellDrawer`는 `startHint`일 때만 Tooltip으로 감싼다. 검사: `shell-menu.test.ts` 3건, QA SHELL-2(호스트 있음 → 말풍선 0) · SHELL-3(미로그인 → 보임).
- **캐러셀 순서**(`ticket-groups.ts` `sortTicketGroups`, `useTicketTab`): 검사 `ticket-rules.test.ts` "캐러셀 순서".
- **간편 만들기 hostId**(`create-event-form.ts` · `useNewEventWizard.ts`, 병렬 세션 소유 `event/**` 안이지만 기본 정보 · 지도가 아닌 마법사 — 작은 변경): 검사 `useNewEventWizard.test.tsx`(push 주소 · `?step=2&hostId=11` 복원), e2e `hosting-event.spec.ts`(Step2에서 새로고침해도 '호스트: 고스락').
- **QR 카메라 대기 안내**(`hosting/qr/ui`): 원인 — `@yudiel/react-qr-scanner`는 `getUserMedia`가 권한 답을 기다리는 동안 오류 없이 멈춰 있어(`startTimeoutMs`는 `play()`에만 걸린다) 회색 칸만 보였다. 영상이 `playing`이 될 때까지 카메라 칸 위에 "카메라를 켜는 중이에요 / 카메라 권한을 묻는 창이 뜨면 [허용]을 눌러 주세요"(DS `EmptyState`), 6초가 지나도 안 켜지면 "카메라가 켜지지 않나요? … [관객이 QR 스캔]으로". 미디어 이벤트는 거품이 없어 감싼 칸에서 **캡처**로 듣는다. 권한 거부 · 카메라 없음 등 오류 화면은 그대로(P13b-V). **🤖 Claude 판단**(문구 · 6초 — 디자인 없음). 검사 `camera-errors.test.ts`, QA `hosting-qr` 16 통과.
- **포스터 contain**(`EventDetailView.css.ts`): 모바일 · PC 같은 칸이라 둘 다 contain. **🤖 Claude 판단**(되돌리기 쉬움 — Q65). 검사 e2e `event-detail.spec.ts` "포스터는 칸에 맞춰 줄이고 자르지 않는다".

### 검사 결과

typecheck · 바꾼 파일 lint · `vitest related` 통과. QA(포트 3163 · 4163) `shell` 16 · `tickets` 13 · `event-detail` 18 · `hosting-event` 20 · `hosting-qr` 16 통과, 실패 0. e2e `shell` · `shell-activity` · `event-detail` · `tickets` · `hosting-event` · `hosting-checkin` · `a11y-keyboard` · `a11y` · `hosting` · `host-home` 282 통과(38 건너뜀).

Figma 코멘트(GUI, `[개발 · 스테이징 QA 제안]`): 공연 카드 `759:22415`(Q63 · Q68) · 체크아웃 `564:4156`(Q69~Q72) · 주문 완료 `939:27829`(Q72 · Q73) · 티켓탭 `908:3276`(Q64 · Q74 · Q75) · 기본 정보 `748:33351`(Q76).

**ego-browser 확인**(`pnpm dev:mock`, `localhost:3063`, 공간 43): 햄버거 드로어 390 — 로그인(호스트 1개)은 말풍선 없음 · 미로그인은 "공연 준비 ↗" 옆 말풍선 / 티켓탭 390 · 1440 — 다가오는 공연 → 지난 공연 순 / 간편 만들기 390 · 1440 — 고스락 → [다음] → `?step=2&hostId=11`, 새로고침 뒤에도 "호스트: 고스락" / 공연 상세 390 · 1440 — 가짜 이미지 출처가 응답이 없어 600×800 시험 이미지를 포스터 칸에 넣어 봄: `contain`, 'GOSROCK' 좌우가 잘리지 않음. **QR 스캔 화면은 카메라 권한 창 때문에 ego-browser로 못 봄**(공간 41이 권한 창에서 멈춤) — QA `hosting-qr` 캡처로 대신, 사람 확인 필요(🤖 관제탑 판단).

## 백엔드 #905 답 반영(2026-11-01, `backend-905-sync`)

**상태**: PR #100 — 원본 [Gosrock/DuDoong-Backend#905](https://github.com/Gosrock/DuDoong-Backend/issues/905) 답(2026-11-01 10:21Z) · #897 댓글(B18 확정 문구) · #898(동의 강제 날짜 — 미정). 백엔드 2.5.4는 **스테이징에만**(운영 2.5.3). 동의 칸 4개는 병렬 세션 `agreement-fields` 몫이라 건드리지 않았다.

### 코드

- **티켓탭 공지 바(Q55)** — `ticket-groups.ts` `noticeBar` → `TicketNoticeBar`(`REFUSED` · `APPROVED` · `ONGOING` · `DEFAULT`), `TicketTabView` `NoticeBar`. 거절: T-3 `refusedOrderUuids[0]` → NEW "티켓 주문 승인이 거절되었습니다." + [티켓보기 →] = `<Link href="/orders/{uuid}">`(O-3을 열어야 서버가 푼다). 공연 중: 티켓이 있는 묶음의 T-1 `event.displayStatus === 'ONGOING'` → NEW "공연이 시작되었습니다!"(버튼 없음 — GUI `939:25755`). 스키마 `refusedOrderUuids: z.array(z.string()).optional().default([])` — 운영 2.5.3(키 없음)은 빈 배열.
- **MSW**: 저장소 `unreadRefused`(기본 비어 있음 — 기존 승인 기본 화면 그대로) · `setUnreadRefused` · `markRefusedRead`(O-3 `GET /me/orders/:orderUuid`가 부른다), 세트 `myTicketHandlers.noticeWithoutRefused`(2.5.3 모양).
- **B18 확정 문구** — A-8 ⑤-b를 #897 확정본으로. `PRE_APPROVAL_CANCEL_TERMS_EFFECTIVE_AT`(2026-11-07 00:00 KST) · `isPreApprovalCancelTermsEffective()`(`src/api/shared/agreement.ts`) — `cancelNotice(order, now)`의 `pendingApproval`이 시행 전에는 false라 ⑤-b가 빠진다. A-2 ⑤ · A-7 ⑤는 화면에 자리가 아직 없다(legal-copy 표). `AGREEMENT_VERSION`은 바꾸지 않았다.
- **`Void` 래퍼** — 파서는 이미 래퍼를 전제로 했다(`unwrap` — `success` 없으면 `BAD_ENVELOPE`). 운영 바이트 그대로 로그아웃 · 탈퇴 테스트를 더했다(`src/api/http.test.ts`).
- **섹션 기본 제목** — 프론트는 이미 '공연소개'(`DEFAULT_SECTION_TITLES`). 목 데이터의 '공연 소개'는 호스트가 저장한 제목 예시라 그대로(서버도 저장된 제목은 바꾸지 않는다). QA 단계 이름만 고침.

### 문서

backend-questions(B18 삭제 · B16 날짜만 · 지켜보는 것 #758 L-3 · #871 · 2.5.4), api-contract(머리 · §1 Void · §1 · §7 PQ-5 400 유지 · §4 공백만 400 · 동의 버전 · 공연 절 섹션 제목 · GP-2 `hostId` · `updatedAt` · 운영 절 `HOST_400_15` · 마이페이지 절 T-3 `refusedOrderUuids`), cutover-runbook(머리 · 단계 A 끝 · §2 동의 칸 · §3-2 `/hosting` 해외 차단 · `--remove-orphans` · §6 ruleset · "결정 대기" 줄이고 "정해진 것" 표), backend-handoff(머리 "답 받음"), legal-copy(B18 잠정안 → "B18 확정 문구" + 시행 조건), plan P9 · v1-additions D-2 · design-requests Q55 · README · progress(사용자 대기 — ruleset · 보안 헤더 · 선물 토큰 로그 · `/hosting` 줄 지우거나 줄임).

### 결정

| # | 결정 | 왜 · 근거 | 어디 |
|---|---|---|---|
| 1 | 🤖 공지 바 우선순위 **거절 > 승인 > 공연 중 > 기본** | Figma에 없음. 놓치면 안 되는 것(거절 — 환불 계좌 · 문의가 필요)과 할 일이 있는 것(승인 — QR 확인)을 먼저, 공연 중은 카드 칩(ON AIR)으로도 보인다. Figma 코멘트 답글 `1989848801` | `noticeBar` |
| 2 | 🤖 '공연 중'은 T-1 `displayStatus === 'ONGOING'` | 백엔드는 "T-1 시작 · 종료 시각으로"라 했지만 T-1 `V2MyOrderEventResponse`에는 `startAt`뿐(종료 시각 없음 — 소스 `dev` 확인). `ONGOING`은 서버가 요청 시점에 시작 ≤ 지금 < 종료로 계산한 같은 판정 | `noticeBar` |
| 3 | 🤖 티켓 없는 묶음(승인 대기 · 거절)은 '공연 중'으로 치지 않는다 | 입장할 티켓이 없는데 "공연이 시작되었습니다!"는 맞지 않다 | `noticeBar` |
| 4 | 🤖 승인대기 바("티켓 주문이 완료되었습니다!", `939:25698`)는 그리지 않는다 | 서버 값이 없어 언제 지울지 정할 수 없다 — 카드 칩으로 보인다 | Q55 |
| 5 | 🤖 `AGREEMENT_VERSION` `'2026-11'` 그대로 | #897 §3은 "올리지 않아도 된다('2026-10' 유지)". v2는 2026-10-31 사용자 결정으로 이미 `'2026-11'` — 서버는 기록만 해서 어느 값이든 동작은 같고, 되돌리면 병렬 세션 `agreement-fields`와 겹친다. 바꿀지는 사용자 몫(PR 본문) | `agreement.ts` |
| 6 | 🤖 ⑤-b 시행 전 숨김은 클라이언트 시계 기준 | 주문 상세는 보호 화면(브라우저 조회)이라 서버 · 클라이언트 렌더 차이가 없다. 시행 뒤 상수와 분기를 지운다 | `cancelNotice` |

## 동의 칸 4개 — 가입 ① · 주문 ② · 두둥 주문 ③ · 두둥티켓 생성 ④ (agreement-fields, 2026-11-01)

**근거**: 백엔드 Gosrock/DuDoong-Backend#905 1-1(2026-11-01) "v2는 출시(컷오버) 전에 동의 칸 4개를 반드시 갖춰야 한다 — v2만 기록 모드는 없다", 팀원 스테이징 QA #92-2(두둥 티켓 만들기에 환불 의무 동의 칸 없음). 디자인 Q42(칸 위치)는 답이 없다 → **🤖 관제탑 판단(2026-11-01)**: DS 컴포넌트로만 붙이고 플래그를 켠다, 위치는 각 화면 제출 버튼 바로 위(③은 확인 단계), 디자인이 오면 옮긴다.

**한 것**
1. 플래그 4개 `true` — `AGE_OVER_14_FIELD`(`register-form.ts`) · `HOST_PROVISION_FIELD` · `DUDOONG_NOTICE_FIELD`(`checkout/model/option-form.ts`) · `REFUND_OBLIGATION_FIELD`(`hosting/ticket/model/ticket-form.ts`). L(상태·본문·필수 판정)은 2026-10-31 그대로.
2. ① 가입 오버레이: 전체 동의 아래 · 이용약관 위 DS Checkbox "(필수) 만 14세 이상입니다"(legal-copy B-3 순서). 필수·전체 동의에 들어간다(버튼은 원래대로 체크 전 비활성).
3. ② 체크아웃: 하단 고정 바 위 섹션 — DS Checkbox "(필수) 호스트에게 개인정보 제공 동의" + DS Accordion [자세히](legal-copy B-1 ①~⑤ 원문, 공연명 · 두둥이면 ", 입금자명·환불 계좌"). 미체크 제출은 같은 바의 환불 규정 동의와 같은 방식(제출 때 검사 → 칸 아래 오류, `aria-describedby`).
4. ③ 두둥 입금 확인 `Popup` 안: 결제 요약 아래 A-6 ①~③ 원문 + DS Checkbox "(필수) 위 내용을 확인했으며 이에 동의합니다". 체크 전 [결제완료] 비활성 — DS `Popup`에 `confirmDisabled` 추가(스토리 `ConfirmDisabled`). 모달을 열기 전 `useCheckout().validate()`는 ③을 빼고 본다(`PRE_CONFIRM_FIELDS`) — 처음엔 전체 검사라 두둥 주문 모달이 열리지 않았다(ego-browser로 발견, 단위 테스트 추가).
5. ④ 티켓 폼: 폼 맨 아래(PC 1280~ 왼쪽 열 끝, 저장 버튼 바로 위) `FormSection` "환불 의무 안내"* + `NoticeBox`(C-1 원문) + DS Checkbox "위 내용을 확인했고 환불 의무를 지키는 데 동의합니다". 두둥 만들기 · 무료 → 두둥 수정(`agreement.required`)에서만. 체크 전 [티켓 만들기]/[저장하기] 비활성. `NoticeBox` 아이콘이 여러 줄에서 줄지 않게 `flexShrink: 0`.
6. `Agreement_400_1`(서버 거절 — 칸을 붙였으니 정상 흐름에선 안 온다. 옛 문구 화면 · 서버 규칙 변경 등): 세 화면 모두 **체크해 둔 동의를 풀고 "필수 동의를 다시 확인하고 체크해 주세요."**(`AGREEMENT_REJECTED_MESSAGE`, `src/api/shared/agreement.ts`)로 지금 보이는 문구에 다시 동의받는다. 가입 = `RegisterSubmitError` `agreement`(전에는 일반 실패 `failed`), 주문 = `CHECKOUT_ERROR_TABLE` `AGREEMENT`(전에는 공용 토스트), 티켓 폼 = 폼 오류 + `setAgreed(false)`. 모두 `handleError(e, { 코드: 처리 })`.
7. mock: `ORDER_ERROR_REASONS`에 `Agreement_400_1`(`createFails`로도 낼 수 있게).

**Claude 판단(🤖 2026-11-01)**
- 표기 "(필수)"는 v2 가입 오버레이의 기존 표기에 맞췄다(legal-copy 원문은 "[필수]"). 동의 문장 자체는 원문 그대로.
- ③ A-6 ④ "'입금했어요'를 누르면 위 내용에 동의한 것으로 봅니다"는 v2가 체크 칸으로 받으므로 체크 글자로 바꿨다(①~③ 원문 그대로).
- `AGREEMENT_VERSION`은 올리지 않았다(`'2026-11'` 그대로): v2는 아직 출시 전이라 `'2026-11'`로 기록된 v2 동의 문구가 없고, 이 PR이 그 버전의 첫 화면 문구다(v1은 `'2026-10'`이라 버전으로 이미 구분된다). 병렬 세션 `backend-905-sync`가 B18 확정 문구로 올리면 그 값 하나로 간다 — 늦게 머지되는 쪽이 main을 merge하며 **한 번만** 올라가게 한다.
- ② 체크아웃 CTA는 비활성으로 두지 않았다 — 같은 바의 환불 규정 동의(GUI)와 같은 "제출 때 검사 → 칸 오류" 방식. ③ · ① · ④는 비활성.
- 호스트 제공 동의 펼침은 DS Accordion(label "자세히") — legal-copy의 [자세히]/[접기] 버튼 대신 열림 상태는 chevron이 보인다.

**검사**: typecheck · lint · vitest related 2456 · e2e(auth · checkout · hosting-ticket · gift-landing · hosting-guests · a11y · a11y-keyboard) 216 통과 · QA checkout 30 · hosting-ticket 30 · login 20 · gift 14 · integration 8 · hosting-guests 23 통과. 새 e2e 한 줄씩: 강제 백엔드에서 첫 제출 거절 → 동의 풀림 · 안내 → 다시 체크 → 통과(본문에 동의 필드) — `auth.spec` · `checkout.spec` · `hosting-ticket.spec`. 새 QA: LOGIN-11 · CHK-19(교체) · CHK-20, HT-7 · HT-8 단계.

**남음**: 스테이징 강제 리허설(이 이미지가 스테이징 `:dev`에 올라간 뒤 백엔드 #905에 알림 → 스테이징만 `AGREEMENT_ENFORCE=true`), 칸 위치(Q42 디자인 답).

## 스테이징 QA #105 · #106 관객 (staging-qa-105-audience, 2026-11-02)

**근거**: 팀원 스테이징 QA 이슈 #105(취소·환불 규정 노출) 전부 · #106 관객 쪽(§1 선물 · §4 닉네임 · §5 거절 주문 관객 화면 · §6 셀프 체크인 · §7 공유 · §8 정정). #106 댓글의 서비스 운영자 결정(2026-11-01): 닉네임 = 예매자명·입금자명은 의도(화면 안내만) · 체크인 시간 제한 안 함 · 선물 회수 알림 없음은 의도. #106 §2 · §3 · §5 호스트 운영은 병렬 `staging-qa-106-host`(Q88~ · B31~).

**분류표**(가 지금 고침 · 나 디자인 질문 · 다 서버·기획 · 라 이미 됨/의도됨/결정됨 · — 다른 세션)

| §-# | 제안 | 화면 근거(gui-screens §0) | 분류 | 처리 |
|---|---|---|---|---|
| 105-1 | 공연 상세 안내문 '판매정보'가 없는 탭을 가리킴 | 와이어 | (다) | legal-copy A-1 원문 — B28 ①. 코드 그대로 |
| 105-2 | 티켓 선택 시트에 이 공연의 환불 기한·조건 없음 | 와이어 | (다) | A-4 원문 그대로, 공연별 기준은 B29(#870) |
| 105-3 ⭐ | 체크아웃 — 규정 본문·보기 없이 동의만 | GUI `564:4156` | **(가)** 최소안 + (나) | 동의 줄 위 DS Accordion "취소·환불 규정 보기"(A-7 원문 + 취소 기한 + 공연 시작 + 공연 상세 · 이용약관 링크). 요약 박스는 Q79 |
| 105-4 | 주문 완료에 취소 기한 없음 | GUI `939:27829` | (나)+(다) | Q84 · B29 |
| 105-5 | 주문상세 '취소기한 이전까지' 날짜 없음 | 와이어 | **(가)** | A-7 공통 행 "취소 기한 / 공연 시작 전 까지" + 공연 시작 일시(목록 원문 그대로) |
| 105-6 | 취소 팝업 — "호스트에게 연락해 계좌를 알려주세요" ↔ 계좌 칸, 기준·예상 금액 없음 | 디자인 없음(DS) | **(가)** 안내 줄 + (다) | 원문(A-9)은 그대로 두고 계좌 칸 위 비약관 줄 "여기에 입력한 계좌는 호스트에게 바로 전달되고, 호스트가 이 계좌로 환불해요. 환불이 늦어지면 호스트에게 연락해 주세요." 원문 문구는 B28 ②, 예상 금액은 B29 |
| 105-7 | 규정 문구 회색 작은 글씨 → 본문 크기 + 강조 | GUI · 와이어 | (나) | Q85 |
| 106 §1-1 ⭐ | 비로그인 선물 링크에 누가·무엇을 보냈는지 없음 | GUI `939:26412` · 와이어 `128:1854`(같음, 확인함) | **(가)** 최소안 + (나) | 받기 화면 요약 + "김*수님이 보낸 티켓 선물이에요" + 로그인 버튼(공개 GG-3 값). Q82 |
| 106 §1-2 ⭐ | 선물 대기 티켓 링크 다시 복사 · 메모 | GUI `908:21252` | **(가)** 최소안 + (나) | 취소 확인 시트에 메모 + [선물 링크 다시 보기] → 링크 생성 완료(T-2 `gift.linkPath`). Q80 |
| 106 §1-3 | `sms:` 링크만 · '메세지' | GUI `908:13105` | **(가)** | 문자 본문 = 제목 · 공연·티켓 · 링크(보낸 사람 이름은 넣지 않음 — patterns §18), 라벨 '메시지'. Figma 원문 Q87 |
| 106 §1-4 | 선물 취소 완료 "받는분에게 알림이 전달됩니다" | GUI `908:21359` | **(가)** | 알림은 기획상 없음(운영자 답) → "선물 링크는 더 이상 쓸 수 없어요. 티켓은 다시 내 티켓에서 쓸 수 있어요."(티켓탭 · 랜딩 공통 `GIFT_CANCELED_DESCRIPTION`). Q87 |
| 106 §1-5 | 선물 취소 팝업 '아니요' 없음 | GUI `908:21252` | **(가)** | [아니요] [선물 취소하기](거절 시트 `939:26914` 배치) — 티켓탭 · 랜딩 둘 다. Q81 |
| 106 §1-6 | 수락·거절·반송 미검증 | GUI | (라) | QA gift · e2e gift-landing이 가짜 백엔드로 본다. 실계정은 사용자 대기 |
| 106 §2 | 알림·공지 5건 | — | (—) | `staging-qa-106-host` |
| 106 §3 | 검색·둘러보기 4건 | — | (—) | `staging-qa-106-host` |
| 106 §4-1 ⭐ | 닉네임 = 예매자명·입금자명 | GUI · 와이어 | (라) + **(가)** | 운영자 결정(의도). 체크아웃 결제정보 아래 "닉네임이 실제 입금자명과 다르면 마이페이지에서 닉네임을 바꿔 주세요." + [마이페이지](새 탭) |
| 106 §4-2 | 닉네임 칸에 어디에 보이는지 설명 없음 | 와이어 | **(가)** | helper "2~7자로 지어 주세요. 예매자명·입금자명으로 호스트에게 보여요" |
| 106 §5 호스트 | 목록 순서 · 멤버 초대 · 호스트 완료 화면 · 거절 카운터 · 환불 완료 · 계좌 경고 · 수동 입장 · 공연 취소 | — | (—) | `staging-qa-106-host` |
| 106 §5 관객 | 거절 주문 "호스트가 입력한 계좌로 환불해요" 주어 · 입금 미확인에도 계좌 요구 | 와이어 | **(가)** | "입력하신 계좌로 호스트가 환불해요."(입력 시트 설명도). 입금 미확인(서버가 유도 끔)은 "입금하셨다면 환불받을 계좌를 입력해 주세요 / 입금하지 않으셨다면 입력하지 않아도 돼요" |
| 106 §6-1 | 1부·2부 티켓이 한 목록 | 디자인 없음 | **(가)** 안내 + (다) | 고르는 화면 안내 "회차·좌석이 다른 티켓이 있다면 티켓 이름을 확인하고 골라 주세요". 회차 값은 B30 |
| 106 §6-2 | 확인 없이 즉시 입장 · 여러 장 한 번에 불가 | 디자인 없음 | **(가)** + (나) | 열면 확인 단계(요청 없음) → [입장하기], 여러 장은 고른 티켓 확인 팝업. 여러 장 한 번에는 Q86 |
| 106 §6-3 | 42일 전에도 입장 | — | (라) | 운영자 결정 — 시간 제한 안 함 |
| 106 §7 ⭐ | 공유가 카카오톡만 | 와이어 | **(가)** 최소안 + (나) | 고르는 시트 [카카오톡] · [링크 복사] · [다른 앱으로 공유](`navigator.share`). Q83 |
| 106 §8 | #93 정정(배지 매수·겹친 카드는 됨) | GUI | (라) | 확인만 — #98 분류 3-2와 같음 |

**🤖 Claude 판단(2026-11-02)** — 되돌리기 쉬운 쪽으로 정했다
1. 체크아웃 규정 보기는 **접힌** Accordion — 펼친 채면 하단 바 앞이 길어진다. 링크는 새 탭(고른 옵션을 잃지 않게). 되돌리려면 `CheckoutView`의 `<RefundPolicy … />` 한 줄.
2. 약관 근거 문구(A-1 · A-4 · A-7~A-9 · A-11)는 **하나도 바꾸지 않았다**. v2 흐름과 어긋나는 곳은 원문 옆 비약관 줄로 보완하고 문구 확정은 B28로.
3. 주문상세 "공연 시작" 행 값은 서버 문자열 그대로(요약 칸과 같은 표기), 체크아웃은 `formatKstDotDateTimeWeekday`(Q68 제안 형식).
4. 비로그인 선물 화면은 GUI 일러스트 화면 대신 받기 화면 틀 — 이미 Ready인 화면 구성을 재사용해 새 모양을 만들지 않았다.
5. 선물 '메세지' → '메시지', 취소 완료 문구는 GUI 원문과 다르게 고쳤다(맞춤법 · 사실과 다른 안내). Q72(띄어쓰기 — GUI대로 둠)와 달리 고친 이유: 표준어 오류와 없는 알림을 약속하는 문구는 사용자에게 틀린 정보다.
6. 셀프 체크인 확인 단계는 1장이어도 둔다 — 서버가 첫 요청에서 바로 입장 처리해 미리 볼 방법이 없다. 문구 "공연장 입구에서 입장해 주세요 / [입장하기]를 누르면 내 티켓이 바로 입장 처리돼요. 입장 처리는 되돌릴 수 없어요."
7. 공유 시트의 [다른 앱으로 공유]는 `navigator.share`가 있을 때만(데스크탑 Chrome 일부 · iOS · Android). 사용자가 닫으면(AbortError) 조용히, 그 밖 실패는 주소 복사.

**검사**: typecheck · lint · `vitest related`(140) 통과. QA · e2e는 PR 본문.

## 스테이징 QA #106 — 호스팅 · 알림 · 공지 · 검색(staging-qa-106-host, 2026-11-02)

**근거**: 팀원 스테이징 QA [#106](https://github.com/9yujin/dudoong-frontend-v2/issues/106)(main a17a88a) §2 · §3 · §5(관객 거절 문구 제외)와 이슈 댓글의 서비스 운영자 결정(2026-11-01 — ④ 알림 라벨은 `type`으로, ⑤ 백엔드 #921 · #922는 배포 전). 관객 몫(§1 · §4 · §5 관객 문구 · §6 · §7 · §8)은 병렬 `staging-qa-105-audience`. 분류: (가) 지금 고침 · (나) 디자인 질문 · (다) 서버 · 기획 · (라) 이미 됨/의도됨 · (—) 다른 세션.

| §-# | 제안 | 화면 근거(gui-screens §0) | 분류 | 처리 |
|---|---|---|---|---|
| 1 선물(전부) | 비로그인 선물 링크 · 링크 다시 복사 · 메시지 문구 · 취소 알림 문구 · '아니요' | 선물 GUI | (—) | `staging-qa-105-audience` 몫 |
| 2-1 | 메뉴 '서비스 업데이트 노트' ↔ 페이지 '공지사항' | 메뉴 = DS `My` · 와이어 · GUI `331:11622` 글자 / 공지 목록 디자인 없음 | (나) | Q88 — 메뉴 글자는 디자인 원문, 바꾸면 상수 하나 |
| 2-2 ⭐ | ALL 배너가 홈 · 티켓탭에 안 뜸 | 셸 와이어(배너 디자인 없음 — Q44) | (라) 재현 안 됨 | 배너는 관객 셸 하나(`AudienceShell`)라 모든 관객 화면에 같다. 스테이징 390/1440 비로그인 홈 · `dev:mock` 로그인 홈 · 티켓탭 모두 뜸(`data-testid=notice-banner`, 상단 64px). 닫으면 이 브라우저의 모든 화면에서 같이 닫힌다(`dd:noticeBannerDismissed`) — 제보 기기에서 한 번 닫았을 가능성 |
| 2-3 | 티켓탭 "Notice 두둥에서…" 하드코딩 | 티켓탭 GUI `908:3276` 원문 | (나) | Q89 · Figma 코멘트 |
| 2-4 | 알림함 관객/호스트 섞임 · 라벨 | 알림함 와이어(GUI `331:11574` Ready 아님) | **(가)** + (나) | 운영자 표(④)대로 `type` → 7종 라벨(관객 4 · "호스트 ·" 3), 아이콘 DS `order-detail` · `people`. 탭은 Q90 |
| 2-5 | `/notifications` 404 | — | **(가)** | 307 → `/mypage/notifications`(`next.config.ts`) |
| 3-1 | 검색 결과 없음 다음 행동 | 목록 상태 디자인 없음 | **(가)** + (나) | 🤖 [검색 조건 지우기](검색어 · 태그). 추천은 Q91 |
| 3-2 | 태그 선택 표시 · 닫기 · '어쿠스틱·포크' 줄바꿈 | 태그 패널 GUI `759:11869` | **(가)** 줄바꿈 + (나) | 칸 `minmax(max-content, 1fr)` — 4열 · 간격 그대로. 선택 표시 · 닫기는 Q92 · Figma 코멘트 |
| 3-3 | 지난 공연 구분 없음 | 리스트 GUI `759:7895` | (나) | Q93 · Figma 코멘트 |
| 3-4 | '공연임박순' 고정 글자 | 리스트 GUI | (라) | #98 1-3 그대로(Q24 — 서버 정렬 하나). **정정**: #93의 "화살표 없음"이 아니라 메뉴 자체가 없는 고정 라벨이 맞다 |
| 4 마이페이지(전부) | 닉네임 = 예매자명 안내 | — | (—) | 관객 세션 몫(운영자 결정 ①) |
| 5-1 | 공연준비 홈 정렬 | 와이어 | (다) | B32 — GE-1이 "최신 생성 순" + 페이지라 FE가 다시 정렬할 수 없다 |
| 5-2 | 미가입 이메일 다음 행동 | 멤버 초대 디자인 없음(문구 잠정) | **(가)** + (다) | 안내에 "상대가 두둥에 가입한 뒤 그 카카오 계정 이메일로 다시 초대해 주세요". 초대 링크는 B33 |
| 5-3 | 새 호스트 만들기 완료 화면 | 와이어 `495:14931` | (나) | Q94(지금 Q19 기본안) |
| 5-4 | 거절 '기타' 글자 수 카운터 | 와이어 `108:4850` | (라) + (다) | 카운터 `n/20`은 원래 있다(ego-browser로 `20/20` 확인). 상한은 상수 하나(`REFUSE_REASON_TEXT_MAX`) — #921 배포 확인 뒤 100(B31) |
| 5-5 | 거절된 주문 관객 문구 | — | (—) | 관객 세션 몫 |
| 5-6 ⭐ | 환불 완료 확인 팝업 · 토스트 · 목록 안 바뀜 | 환불 탭 디자인 없음(Q32) | **(가)** | 확인 팝업(DS `openConfirm`, 탭 · 주문 상세). 성공하면 응답으로 GF-1 캐시 행을 바로 바꾸고(`patchRefundRows`) 목록 다시 읽기는 **기다리지 않는다** — 토스트 · 버튼이 다시 읽기에 묶이지 않게. 토스트는 원래 있었다(다시 읽기가 끝나야 떴다). 서버 PF-2는 동기 저장이라(소스 확인) 원인 후보는 다시 읽기 대기 — `dev:mock`에서는 재현 안 됨 |
| 5-7 | 계좌 없을 때 경고 · "계좌 수정 …" 모호 | 디자인 없음 | **(가)** | 계좌 없으면 확인 팝업 문구에 경고(막지는 않음). "계좌 수정 {시각}" → "구매자 입력 {시각}"(상세 라벨 "구매자 입력 시각"). Q96 |
| 5-8 | 발급 티켓 수동 입장 처리 | 티켓 상세 와이어 `503:27502`(버튼 없음) | **(가)** 🤖 + (나) | API 있음 — PQ-2 `{ticketUuid}`(QR 값 = GI-1 `ticketUuid`, api-contract §6). 입장 전 티켓 · 일반 멤버 이상 · OPEN/정산중만, 확인 팝업 → 결과 토스트. `FIGMA-CUSTOM` · Q95 |
| 5-9 | 공연 취소 동선 | — | (다) | B33 ① — 등록된 공연을 취소하는 API가 없다 |
| 6 셀프 체크인 · 7 공유 · 8 #93 정정 | | | (—) | 관객 세션 몫 |
| 백엔드 #922 | 검색 placeholder "공연명, 호스트, 공연장" | 리스트 GUI | (다) | B31 — 배포 뒤 |


**Claude 판단(🤖 2026-11-02)**
- 알림 라벨 7종 · 아이콘(`order-detail` · `people`) · 호스트 알림 "호스트 ·" 접두 — 탭 대신 라벨로(운영자 댓글 "라벨 구분만으로 되면 그쪽"). Q90.
- `/notifications`는 307(임시) — v1에 없던 주소라 기억시킬 이유가 없다.
- 환불 완료 뒤 목록 다시 읽기를 기다리지 않는다(환불 탭 · 주문 상세의 PF-2만). 승인 · 거절 · 취소는 그대로 기다린다(범위 밖).
- 계좌 없음은 경고만(막지 않음) — 계좌를 따로 받아 송금했을 수 있다.
- 수동 입장 처리 버튼 — 와이어에 없지만 현장 카메라 고장에 대안이 없어 붙였다(되돌리기 쉬움 — `ManualCheckIn` 하나). 가짜 백엔드 PQ-2가 예매자 저장소(GI-1) 티켓도 판정하게 이었다(`hostCheckInGuestTicket`).
- 가짜 태그 '어쿠스틱' → '어쿠스틱·포크'(스테이징 GE-11 값) — 칸 너비 확인용.
- 메뉴 이름(2-1)은 디자인 글자라 고치지 않고 Q88.

**문서**: design-requests §2 "스테이징 QA #106" Q88~Q96 · backend-questions B31~B33 · gui-screens §0 열린 이슈 칸 · progress. Figma 코멘트 `[개발 · 스테이징 QA #106]` 3개(`759:11869` · `908:3276` · `759:7895`).


## 백엔드 #914 답 반영(2026-11-02, `backend-914-sync`)

**근거**: Gosrock/DuDoong-Backend#914 답(닫힘) · 백엔드 PR #923(주문 `Idempotency-Key`) · #924(T-1 `approvalRequired`) · #925(카드 가격 값) · #926(티켓 번호 체크인) — 소스 diff로 확인(스테이징은 02:00에 꺼져 응답을 직접 보지 않음). **Api 2.5.6 — 스테이징만**(Deploy#100, 2.5.5의 #921 · #922 포함), 운영 2.5.3 → 새 응답 필드는 zod optional, 새 API · 헤더는 스테이징 · 컷오버 기준(cutover-runbook §2에 "운영 2.5.6 이상" 줄).

| 항목 | 한 것 | 파일 |
|---|---|---|
| 주문 멱등 키(#923) | `CallOptions.headers` → O-1에 `Idempotency-Key`(`crypto.randomUUID()`). 주문 시도마다 새 키, **주문이 생겼는지 모르는 실패(응답 없음 · 5xx · `Order_400_26`)면 키를 남겨 다음 제출이 같은 키**(`keepsAttemptKey`), 4xx 업무 규칙이면 키를 버림. #94의 "주문내역 확인" 안내는 [다시 시도] · [주문내역 확인] 두 버튼으로 합침. `Order_400_26`은 이제 주문내역으로 이동하지 않고 같은 안내(+ `Redisson_500_1`). 키는 로그에 없음(변경 실패 로그는 에러만) | `api/client.ts` · `api/order/mutations.ts` · `checkout/model/{useCheckout,checkout-errors}.ts` · `CheckoutView.tsx` |
| B23 주문 먼저(사용자 결정) | [결제하기] → 주문 확인 모달(같은 DS Popup, 문구 · 버튼 [주문 완료하기]로) → O-1 → 주문 완료 화면 **입금 안내**(`DepositGuide` — 입금자명 · 은행 · 계좌[복사] · 예금주 · 입금할 금액 · 토스 송금 주문이면 [토스 앱에서 송금하기]). 토스 버튼은 체크아웃에서 빼고 완료 화면 · 승인 대기 주문상세로. `needsDepositConfirm` → `needsOrderConfirm`. 두둥 입금 전 확인(A-6)은 그 모달 그대로 — 주문 · 입금 전이라 맞다(legal-copy A-6 위치 칸만 고침, 문구 그대로) | `checkout/ui/DepositGuide.tsx` · `OrderCompleteView.tsx` · `model/{payment,order-result}.ts` · `mypage/OrderDetailView.tsx` |
| B24 | 닉네임 고정 유지(사용자 결정) — 코드 변경 없음, backend-questions에 기록 | — |
| B25 카드 가격 줄(#925) | GP-1 · GP-2 스키마 4필드 optional, `concertCardPrice`(매진 → 무료 → `formatWon(minPrice)~` → 티켓 없음 → null), DS ConcertCard `price` 줄(날짜 아래, `labelMdEmphasized`) | `api/event/schema.ts` · `home/model/card-date.ts` · `ui/components/ConcertCard` |
| B26 '발급 완료'(#924) | T-1 `approvalRequired` optional, `ticketStateView(state, approvalRequired)` — false면 '발급 완료'(green) | `api/my-ticket/schema.ts` · `ticket/model/{my-ticket-state,ticket-groups}.ts` |
| B27 번호 체크인(#926) | PQ-2b `hostCheckInByTicketNoMutation`, `useTicketNoCheckIn`(판정 · 에러 분류는 QR 스캔과 같은 함수), [호스트가 QR 스캔] 아래 "티켓 번호로 입장"(DS Input + Button) — 결과에 **관객 이름 `headingXl`**. #107 [수동 입장 처리]는 그대로 | `api/check-in/*` · `hosting/qr/model/useTicketNoCheckIn.ts` · `hosting/qr/ui/TicketNoCheckIn.tsx` |
| B31(#921 · #922 — 2.5.6에 듦) | `REFUSE_REASON_TEXT_MAX` 100, 둘러보기 검색칸 "공연명, 호스트, 공연장으로 검색", 가짜 백엔드 검색에 장소명 | `api/order/schema.ts` · `EventListView.tsx` |
| 가짜 백엔드 | O-1 `Idempotency-Key`(형식 400 · 같은 티켓 · 키면 앞 주문, 주문을 만든 요청만 저장) · `createLosesResponseOnce`(서버는 만들고 응답만 끊김) · `createFailsOnce` · `Redisson_500_1`, 카드 가격 값 계산 · T-1 `approvalRequired` · PQ-2b(번호 정리 · 숫자만이면 T) | `api/__mocks__/*` |

**테스트**: 단위 — 키 형식 · 재시도 같은 키 · 응답 끊김 뒤 주문 1개 · 4xx 뒤 새 키 · `keepsAttemptKey`, 카드 가격 줄 6경우, '발급 완료', 번호 체크인 6경우. e2e `checkout`(헤더 · 완료 화면 입금 안내 · 새로고침 뒤에도) · 버튼 이름 [주문 완료하기](checkout · a11y-keyboard · hosting-guests). QA `checkout` CHK-1 · CHK-6(토스 링크가 완료 화면에) · CHK-16(처리 중 → [다시 시도]) · **CHK-16b**(응답 끊김 → 같은 주문) · `tickets` **TIX-1b** · `hosting-qr` **QR-10** · `events` 검색칸 이름.

**Claude 판단(🤖 2026-11-02)**
- 키를 남기는 기준을 "주문이 생겼는지 모름"으로 — 5xx 전체(게이트웨이 502/504 포함)도 남긴다. 같은 키라도 앞 주문이 없으면 서버가 새로 만드므로 남겨서 손해가 없다.
- [다시 시도]는 확인 모달을 다시 열지 않고 바로 보낸다(이미 확인 · 동의한 시도의 재시도).
- 체크아웃 CTA는 GUI "결제하기" 그대로, 모달 제목(GUI "주문 완료하기")과 같은 글자를 확인 버튼에 썼다 — 사용자 지시의 [주문 완료하기].
- 입금 안내 끝 문구 "입금자명과 금액이 맞아야 호스트가 입금을 확인할 수 있어요. 계좌는 주문내역에서 다시 볼 수 있어요." — 입금 기한이 서버에 없어 기한 문구는 넣지 않았다.
- 번호 체크인은 탭이 아니라 카메라 아래 — 카메라가 안 될 때 바로 보이게(권한 거부 상태에서도 칸이 있다). 번호 형식은 클라이언트에서 따지지 않는다(서버가 맞춤, 없는 번호는 `OTHER_EVENT`).
- 호스팅 센터 공연 검색(GE-1) 안내는 그대로 — #922는 GP-2 검색만 바꿨다.
- 카드 최저가가 0원(무료 티켓과 유료 티켓이 섞임)이면 `0원~` 대신 `무료~`(`formatPrice`) — ego-browser로 `0원~`을 보고 고쳤다.

**ego-browser 확인(2026-11-02, dev:mock)**: 홈 카드 가격 줄 · 체크아웃 주문 확인 모달 · 주문 완료 입금 안내(390) · 주문상세 토스 버튼(390). QR 체크인은 카메라 권한 창이 떠 브라우저 제어가 사용자에게 넘어가 보지 못했다 — QA QR-10(카메라 거부 상태)으로 확인.

**문서**: api-contract(§1 메서드 의미 중복 판정 · GP-1/2 카드 값 · 검색 · T-1 · PQ-2b) · backend-questions(B23~B27 답 · 결정, B24 고정, B31 닫음, B28~B33 "전달함 — Backend #928") · error-codes(머리 · `Redisson_500_1` · `Order_400_26`) · cutover-runbook §2(운영 2.5.6) · design-requests Q97~Q99(+ Q16 · Q63 · Q74 칸) · legal-copy A-6 위치 칸 · progress.

## 코드 패턴 정리 ③ 관객 화면 옮기기(2026-11-03, `pattern-audience`)

**근거**: [`pattern-audit-2026-11-02.md`](./pattern-audit-2026-11-02.md) 묶음 ③(A1 · A3 · A4 · A6 · A7 · A10~A13 · A17~A20 · A23 · A34~A39) — A번호별 결과는 그 문서 "③ 결과". #126 공용 부품을 쓰기만 했다(`src/ui` · `src/api` 수정 없음). 폼 방식은 바꾸지 않았다(⑥ 몫).

**사용자에게 보이는 변화**(근거 — Figma Ready 원문 또는 공용 규칙)

| 화면 | 전 | 후 | 근거 |
|---|---|---|---|
| 주문내역 카드 포스터 배지 | 당일 `D-DAY` · 지난 공연 `공연종료` | `D-day` · `공연 종료` | design-system §3 Concert state chip(`dday.ts`, A4) |
| 관심 호스트 대표 공연 배지 | 당일 `D-DAY` | `D-day` | 같음 |
| 티켓탭 상태 칩 | `승인 대기` · `승인 거절` | `승인대기` · `승인거절` | 티켓탭 GUI `908:3276`(Ready) 칩 글자(A38) |
| 주문상세 티켓상태 | `입장완료` | `입장 완료` | GUI `908:3276` "입장 완료 티켓" · 티켓탭 표(A38) |
| 주문상세 결제방식 | `직접계좌이체` | `계좌이체` | 체크아웃 GUI `564:4156`(Ready) 결제방식 버튼(A38) |
| 주문상세 결제정보 안내(승인 대기) | 입금자명은 닉네임과 동일하게 **입력해주세요** | 입금자명은 닉네임과 동일하게 **해주세요** | 체크아웃 GUI `564:4156` 원문(A17) |
| 선물 랜딩 거절 · 취소/회수 확인 | 실패해도 닫힘 · PC도 바텀시트 | 표에 없는 실패(토스트)면 **열린 채**, 이미 처리됨(표의 코드)은 닫고 상태 화면 · PC(≥1024)는 가운데 모달(`ResponsiveOverlay`) | 확인 창 계약(patterns §6, A1) |
| 불러오지 못함 줄(주문 완료 · 선물 랜딩 · 공연 상세 티켓 목록 · 아카이빙 · 관심 호스트 · 주문상세) | 화면마다 글자색 `textSecondary`/`textSecondaryLabel` · 버튼 md/sm | `InlineError` 하나(`textSecondaryLabel` · secondary sm) | A7 |
| 체크아웃 금액 | `18,000 원` | 그대로 | GUI `564:4156` · `567:9468` 원문이 띄어 씀(A3) |

**Claude 판단(🤖 2026-11-03)**
- 확인 창 결과 `true`에 "표의 코드라 다시 읽은 상태가 답이 된 경우"도 넣었다 — 선물 랜딩은 400 이미 처리됨 → 다시 읽은 상태 화면이 바뀌므로 창을 열어 두면 바뀐 화면을 가린다(patterns §11). `false`는 표에 없는 실패만.
- 실패 문구를 시트 안에 보이는 네 곳(티켓탭 선물 취소 · 반환, 탈퇴, 무료 주문 취소)은 `openConfirm`으로 옮기지 않았다 — `content`가 열 때 고정이라 훅 상태를 못 받는다. `src/ui`를 고치지 않는다는 범위 안에서 문구를 토스트로 바꾸는 것보다 지금 동작을 두는 쪽을 골랐다.
- 선물 확인 창을 `variant: 'responsive'`로 — 모바일은 그대로 바텀시트, PC는 모달(관객 다른 확인 창과 같다).
- 관객 공용 자리를 `features/audience/routes.ts` · `event-labels.ts`(피처 폴더 밖 audience 바로 아래), 톤 색 표는 `ticket/ui/state-tone.ts`(mypage가 import — 주문상세가 이미 `checkout/ui/DepositGuide`를 import하는 것과 같은 방식). ⑤에서 자리를 다시 정할 수 있다.
- `UPLOAD_ERROR_MESSAGE`는 directory-structure의 `features/shared/image-upload/`에 문구표만 — 훅(`useImageUpload`)은 쓰는 곳이 관객 하나라 만들지 않았다.

**테스트**: 단위 — 문구가 바뀐 단언만 고침(`D-DAY` → `D-day` 1 · 티켓 상태 라벨 2), `shareKakaoOrCopy` 2개 추가. QA 기대값 — `tickets`(승인대기 칩) · `mypage`(계좌이체).

**검사**: typecheck · 바꾼 파일 lint · vitest(audience · kakao-share · checkin-result 675+) 통과. e2e(checkout · event-detail · tickets · gift-landing · mypage · check-in · a11y · a11y-keyboard) 218 passed / 0 failed. QA checkout 31 · event-detail 18 · ticket-select 13 · tickets 20 · gift 14 · mypage 33 · self-checkin 14 · integration 8 — 모두 통과.

**ego-browser 확인(2026-11-03, dev:mock)**: 주문내역 390(배지 `D-18` · 금액 `6,000원` · 무료) · 티켓탭 390(칩 `승인대기 2`) · 주문상세(결제방식 `계좌이체` · 티켓상태 `입장 완료` · 금액 블록) · 선물 랜딩 거절 확인 390(바텀시트 [아니오] [예]) · 1440(가운데 모달) → [예] → "선물 거절 완료".

## P13a-V GUI 반영 — 예매자 관리(2026-11-03, `p13a-gui-guests`)

**근거**: GUI Ready for dev(2026-11-01 16:17Z 판 `2416923667352073432`, 페이지 `724:5256` ↳예매자관리✅) — 모바일 섹션 8개(27장) + 데스크탑1440 27장, Design Sync #110~#125(전부 Ready — #112 · #115 · #116 본문의 "—"는 이슈를 쓴 뒤 Ready가 됨). DS #61 Filter Chip 개수형 · #109 Search Field 문구. 노드 목록은 gui-screens §0 예매자 관리 줄. 와이어 판(#58)의 표 · 상세를 GUI로 다시 입혔다.

**매핑**(`figma_nodes.py map` — 기본 화면은 DS 인스턴스 38/38)

| Figma | 분류 | 코드 | 판단 |
|---|---|---|---|
| Filter Chip `selected/number` · `deselected/number` | DS | `CountFilterChip`(새 변형, #61) | DS 인스턴스 |
| dropdown "검색 기준" · Search Field | DS | `Dropdown` · `SearchField`(기본 placeholder #109) | DS 인스턴스 — [검색] 버튼 없음(Enter) |
| tab | DS | `Tabs` `size="md"`(PC도 44 · 16) | DS 인스턴스 |
| Box · Button small · tag_v2 small round · Radio · input Field · ic | DS | `Checkbox shape="square"` · `Button sm` · `Chip shape="round"` · `RadioGroup` · `Input`(글자 수) · `Icon` | DS 인스턴스 |
| "주문 표" · "머리글" · 행(직접 그림) | 커스텀, DS 불가(표 컴포넌트 없음) | `DataTable` 모양을 GUI로(머리글 44/40 · 행 56 · `Label/sm` · 칸 사이 16/8) + `display`(폭별 칸) · PC만 `width` · `isRowSelected` · `alwaysShowPagination` · `footerEnd` | 공용 표라 `src/ui` — DS 후보(Q104) |
| "모달_주문 상세"(직접 그림, 흰 바탕 · 안쪽 24) | 커스텀인데 DS 가능 | `ResponsiveOverlay`(Modal · BottomSheet) | `FIGMA-CUSTOM` → DS + 코멘트 `1029:6888` |
| 로컬 "정보 줄" · "티켓 1"(카드) · "옵션" | 로컬 | `Line` · `TicketCard` · `OptionAnswers`(`OrderDetailOverlay.css.ts`) | `FIGMA-CUSTOM` → 커스텀, DS 후보 |
| "일괄 처리 바"(PC 640 떠 있음 · 모바일 하단) | 직접 그림, DS 불가 | `SelectionBar`(`OrderBulk.css.ts`) | `FIGMA-CUSTOM` → 커스텀 |
| "환불 안내"(노란 상자 + `important`) | 직접 그림 | 티켓 관리의 `NoticeBox`(이미 `FIGMA-CUSTOM` 커스텀) 재사용 | 두 화면 반복 — DS 후보 |

**한 것**

| 항목 | 내용 | 파일 |
|---|---|---|
| DS | `CountFilterChip`(#61) · `SearchField` 기본 placeholder "검색어를 입력해 주세요"(#109) · `DataTable` GUI 표 모양 + props 5개 · 페이지 버튼 이름 "1 페이지"(axe `label-content-name-mismatch`) | `src/ui/components/{FilterChip,SearchField,DataTable}` |
| 주문 탭 | 도구 줄(PC 한 줄 · 모바일 두 줄) · 완전 일치 안내(GUI 문구) · 표(PC 주문 번호 · 주문자 · 티켓 수 · 결제 금액 · 주문 일시 · 상태 ›, 모바일 주문자 · 티켓 수 · 상태 ›) · 승인 대기 행 체크박스 + [거절][승인] · 선택 바 · 빈 표 · 실패(표 안 [다시 시도]) · 엑셀 Secondary small(빈 표 · 실패면 비활성) | `GuestsView.tsx` · `ui/GuestParts.tsx` · `ui/OrderBulk.tsx` |
| 주문 상세 | 이름 + 상태 칩(+ 환불 칩) · 주문 번호, 주문 정보 · 주문자 · 주문한 티켓(발급 전)/발급 티켓(입장 칩) 카드 · 환불 정보(은행 · 계좌번호 [복사] · 예금주 · 수정일 · 환불 완료일 / 계좌 없음 문구) · 취소 불가 안내 · ‹ 거절/취소 사유 단계(라디오 4 + 기타 입력). 페이지 단위로 올려 환불 탭 행도 같은 상세 | `ui/OrderDetailOverlay.tsx` · `ui/ReasonFields.tsx` |
| 발급된 티켓 | 표(PC 티켓 번호 · 티켓 · 주문자 · 주문 번호 · 발급 일시 · 체크인 ›, 모바일 주문자 · 티켓 · 체크인 ›) · 행 [입장 처리] · 상세(번호 + 입장 · 종류 칩, 티켓 정보 · 옵션 응답 카드 · [입장 처리]) | `GuestTabs.tsx` |
| 환불 탭 | 노란 안내 · 상태 칩(숫자 없음) · 표(주문 번호 · 주문자 · 환불 금액 · 취소 일시 · 상태 ›) · 행 → 주문 상세 · "환불할 주문이 없어요." | `GuestTabs.tsx` |

**L 변경**(사용자 결정 2026-11-01 — GUI가 로직 규칙을 바꾸면 같은 PR, plan §0)
- 승인 후 취소 사유를 라디오 4개로(`CANCEL_REASON_OPTIONS` — 고른 글자를 PR-5 `reason`으로, 기타는 입력값. API 그대로) · `cancelReasonType`.
- 입장한 티켓이 있으면 승인 후 취소 비활성(`ticketUsed` — 서버는 막지 않음, 선물은 GR-2에 값이 없어 B35). 단위 테스트 2개는 준비 단계에서 입장 티켓을 입장 전으로 바꿈.
- 매니저가 보는 환불 계좌가 없으면 [환불 완료] 비활성(`noAccount` — Q96 답).
- 환불 상태 칩 `refundRowStateOf`(계좌 입력 전), 일괄 처리 훅 `useBulkOrderActions`(차례 호출, B34), 상태 칩 글자 "취소" → "주문 취소", 완전 일치 안내 GUI 문구.

**결정(🤖 Claude 판단 2026-11-03 — 되돌리려면 그 줄만)**
- 일괄 API가 없어 고른 주문을 차례로 부른다(동시 호출은 재고 · 1인 제한 검사가 겹침). 결과는 토스트 + 실패 이유 한 줄. 되돌리려면: 일괄 API가 오면 `runMany`만 바꾼다(B34).
- 여러 건 · 행 [거절]은 상세 거절 단계와 같은 오버레이, 사유 하나를 모두에(Q101, 코멘트 `1029:5714`).
- [입장 처리] · [환불 완료] 확인 팝업 유지 — GUI는 바로 처리지만 되돌릴 API가 없다(#106 §5, Q103). 되돌리려면 `openConfirm`을 빼고 바로 부른다.
- 거절 · 취소 단계의 노란 안내는 GUI 문구 대신 약관 근거 C-3 · C-4(legal-copy — 바꾸지 않는다), 두둥 주문만(Q102).
- "입금 미확인으로 거절하면 환불 요청이 생기지 않아요."는 서버 동작과 달라 숨김(상수 `REFUSE_DEPOSIT_UNCONFIRMED_SKIPS_REFUND`, B35).
- 그리지 않은 것: 입장 취소(B37) · 검색 기준 주문 번호/티켓 번호 · 환불 탭 검색 · 칩 숫자 · 엑셀(B36) · 취소한 사람(B35). 환불 탭 일시 칸은 "취소 일시"(Q103).
- 주문 취소 칩 빨강 · 모달 폭 480 · 사유 단계 [돌아가기](Q100). 주문한 티켓 카드는 수량이 2 이상이면 "이름 × n". 발급 티켓 카드에 티켓 번호는 넣지 않음(GUI 그대로). 취소된 주문의 발급 티켓은 "취소된 티켓" 칩.
- `DataTable` 모양을 GUI 표로 바꿔 멤버 화면(`HostMembersView`) 표도 같이 바뀐다(머리글 · 행 높이 · 페이지 줄 지금 페이지 글자) — 공용 표의 첫 디자인 근거.
- 표 칸 클릭이 행 클릭으로 번지지 않게 체크박스 · 버튼 칸만 전파를 막는다.

**Figma 코멘트(2026-11-03)**: `1029:6888` [개발 · DS 컴포넌트로 구현] 주문 상세 모달(데스크탑) · 시트(모바일) · `1029:5714` [개발 · 디자인 없음] 여러 개 선택 — 한 번에 거절할 때 · 일부만 처리됐을 때 · `1003:3143` [개발 · 디자인 없음] 발급된 티켓 모바일 표 머리글 문구.

**테스트**: 단위 — 바뀐 규칙에 맞춰 준비만 고침(useOrderDetail 취소 2). 스토리 — `FilterChip` `CountVariants`, `DataTable` 페이지 버튼 이름. e2e `hosting-guests`(거절 버튼 이름 · 가린 연락처는 상세에서 · 안내 문구) · `a11y`. QA `hosting-guests` HG-4~HG-11 GUI 흐름으로, **HG-14**(여러 개 선택 · 일괄 승인) · **HG-15**(행 거절) · **HG-16**(취소 불가) 추가.

**검사**: typecheck · 바꾼 파일 lint · vitest related(guest 84) 통과. e2e `hosting-guests` · `a11y` · `notifications` · `hosting` 통과(125 + 191 — 실패 4는 고침). QA `hosting-guests` 29 통과 · 실패 0 · 수동 1. origin/main(#128 패턴 ③ 관객) merge 뒤 typecheck 통과.

**ego-browser 확인(2026-11-03, dev:mock 3075)**: 1440 · 390 — 주문 탭(칩 · 검색 · 표 · 체크박스 · 행 [거절][승인] · 선택 바 PC 떠 있음/모바일 하단) · 주문 상세(승인 대기 · 환불 요청 · 승인 완료 시트) · 거절 사유 단계 · 행 [거절] 오버레이 → 거절 · 모두 선택 → [승인] → "1건을 승인했어요." · 발급된 티켓 표 · 티켓 상세(입장 완료) · 환불 탭(안내 · 칩 · 계좌 입력 전). 발견 → 처리: PC 탭이 GUI보다 큼(→ md) · 주문 번호 칸 폭(→ PC만 `width`) · 폭별로 숨는 첫 칸 때문에 양 끝 여백 어긋남(→ `edge` 표시) · › 칸 눌림(→ 40) · 글자 수 두 번(→ Input 것만).

## 코드 패턴 정리 ④ 호스팅 화면 옮기기(2026-11-03, `pattern-hosting`)

**근거**: [`pattern-audit-2026-11-02.md`](./pattern-audit-2026-11-02.md) "④ 결과"(A번호별 끝 · 일부 · 건너뜀 이유) · progress "다음 순서" 29. 공용 부품(#126)과 ③(#128)이 둔 것을 쓰기만 했다 — `src/ui` · `src/api` 수정 없음. #129(예매자 관리 GUI) 뒤 main 기준.

**사용자에게 보이는 변화**

| 화면 | 전 | 후 | 근거 |
|---|---|---|---|
| 공연 사이드바 공연 줄 | 공연 당일 `D-0` | `D-day` | design-system §3 Concert state chip(A4 `formatDday`) |
| 옵션 붙이기 · 새 옵션 · 옵션 상세(끝난 공연에서 저장 실패) | 안내만, 화면은 수정 가능한 채 | 안내 + GE-3 다시 읽기 → 읽기 전용 | A2 — 나머지 화면과 같게 |
| 멤버 권한 변경 · 양도 · 삭제 확인 | 실패해도 닫힘 | 표에 없는 실패(공용 토스트)는 열린 채, `HOST_404_2`는 닫히고 목록 위 안내 | patterns §6 확인 창 계약(사용자 결정 2026-11-02) |
| 티켓 삭제 · 판매 중단 · 재개, 옵션 ✕ · 옵션 삭제 확인 | 확인 창을 닫은 뒤 호출 | 확인 창 안에서 호출(버튼 로딩) — 실패는 열린 채, 그새 팔림 · 없음 · 끝난 공연은 닫히고 목록 위 안내 | 같음 |
| 공연 등록 확인 | 실패면 열린 채(throw) | 같음(`false`) | 같음 — 동작 그대로 |
| "불러오지 못했어요" 10곳 | 화면마다 글자 크기 · 색 · 배치 | `InlineError`(bodyMd · 보조 글자색 · secondary sm) — 문구 그대로 | A7(디자인 없음 — 지역 fallback과 같은 모양) |
| 공연준비 홈 검색 | 300ms 뒤 적용 | 같음(es-toolkit) | A8 |

**검사**: typecheck · lint 통과. vitest hosting · host-home · notice · audience/home 39파일 766개 통과(단언 고침 둘 — `useTicketList` 그새 팔림 반환값 `false` → `'reread'`, `useHostMembers` 테스트 변수 타입). e2e hosting · hosting-event · hosting-guests · hosting-host · hosting-ticket · hosting-checkin · event-list · home · host-home · notices · notifications · a11y · a11y-keyboard 357 통과 / 0 실패. QA hosting-home 18 · hosting-event 20 · hosting-ticket 30 · hosting-guests 29 · hosting-qr 18 · host-settings 28(HS-14가 "팝업은 닫히고 목록 위 안내" — 처음 바꾼 판에서 실패해 `'missing'`을 넣었다) · events 19 · home 8 · notifications 14 · notices 16 · host-home 14 — 모두 통과.

**ego-browser 확인(2026-11-03, dev:mock 3077)**: 공연준비 홈 960(검색 150ms엔 4장 그대로 → 300ms 뒤 1장) · 티켓 관리(가격 · 재고 · `+10,000원`, [삭제] → 확인 창 안에서 호출 → 닫힘 + "티켓을 삭제했어요.") · 공연 대시보드 1440(사이드바 `고스락 · D-21`) · 멤버 390(권한 변경 → 닫힘 + 토스트, 일반 멤버 역할 글자 숨김) · 예매자 관리 1440(검색 "김" → 9행 → 2행). 발견: 없음(Next dev Insight 1건은 instant 내비게이션 안내 — 이 변경과 무관).

## 코드 패턴 정리 ⑤ 구조 이동(2026-11-03, `pattern-structure`)

**근거**: [`pattern-audit-2026-11-02.md`](./pattern-audit-2026-11-02.md) "⑤ 결과"(A번호별 끝 · 그대로 · 건너뜀 이유) · progress "다음 순서" 30. **이동만** — import 경로 · 파일 이름 · 위치. `git mv`로 옮기고 A번호마다 커밋했다.

**바꾼 것**

- A14 — `features/hosting/shared/`(model · ui · `routes.ts`)를 만들고 호스팅 피처 사이에서 쓰던 파일 15개와 새 파일 4개(`host-role` · `NoticeBox` · `event-scope-attrs` · `routes`)를 둠. `useDeleteEvent` → `home/model`. eslint `boundaries`: 요소 `hosting`이 `src/features/hosting/*/**`의 피처 이름을 capture하고 같은 피처 · `hosting-shared` · `hosting-access`만 허용 — 지금 코드 위반 0, 일부러 넣은 home → ticket import는 막힘을 확인.
- A15 — `activity-marker` · `useActivityMarker` → `src/ui/hooks`(patterns §6 경로).
- A29 — features sr-only 6벌 → Radix `VisuallyHidden`(파일 칸은 `asChild`).
- A31 — Figma 확인(DS `My` 20 · 와이어 `128:2904` 24) 뒤 그대로, 근거 주석.
- A40 — `fs/auth` 로직 8개 + 테스트 3 → `auth/model`, `week-calendar` · `notice-format` → model, `TicketChips.tsx`, `ticket-list.ts`, `mypage.css.ts` 공용 103줄 + 화면별 css 6.
- A36 · A37 ⑤ 몫 — `audience/routes.ts` · `event-labels.ts` → `features/shared/`, 알림 · 셸 · 호스트 홈 · 호스팅 주소와 공연명 대체 문구가 이것을 쓴다.
- A7 ⑤ 몫 — 셸 드로어 메뉴 조회 실패 → `InlineError`.
- A9 — 건너뜀(골격을 가진 폼이 모두 §23 "복잡" — ⑥ RHF).

**사용자에게 보이는 변화**

| 화면 | 전 | 후 | 근거 |
|---|---|---|---|
| 셸 드로어(메뉴 조회 실패) | "메뉴를 불러오지 못했어요." + [다시 시도] 왼쪽 정렬 | 같은 문구 · 가운데 정렬 + 위아래 여백(`InlineError`) | A7 — 디자인 없음, 지역 fallback과 같은 모양 |

그 밖에 글자 · 모양 변화 없음(ego-browser로 확인).

**🤖 판단**: `hosting/shell`도 경계를 지키는 피처로 본다(허용 목록에 넣지 않음) — 공연 스코프 틀(`EventScopeFrame`)과 속성을 shared로. 티켓 폼의 "공연 헤더 숨김" 전역 스타일은 숨기는 대상인 공연 헤더 css로 옮김(셀렉터 같음).

**검사**: lint 전체 · typecheck 통과. vitest 134파일 2532개 · 스토리 62파일 253개 통과(관객 · 공용 묶음에서 한 번 1건 흔들림 → 재실행 3번 통과). e2e 전체 587 통과 · 39 건너뜀 · 실패 0. QA shell 18 · hosting-event 20 · hosting-ticket 30 · host-settings 28 · mypage 33 · tickets 20 — 실패 0.

**ego-browser 확인(2026-11-03, dev:mock 3078)**: 공연준비 홈 1440 · 공연 대시보드 1440(사이드바 · 3단 · 일정 패널) · 새 티켓 390(공연 헤더 숨고 ← 제목 헤더만 — 옮긴 숨김 스타일 · 필수 `*`) · 티켓 목록 390(`NoticeBox` "티켓 옵션이란?") · 마이페이지 390(연필 배지 · 화면별 css) · 셸 드로어 390(프로필 편집 숨김 글자) · 주문내역 1440(툴바 · 카드 · 포스터 칩). 발견 없음.

## 코드 패턴 정리 ⑥-views 큰 화면 파일 나누기(2026-11-03, `pattern-split-views`)

**근거**: [`pattern-audit-2026-11-02.md`](./pattern-audit-2026-11-02.md) "⑥-views 결과"(A24 · A25 · A27 · A28 · A46 + ⑤에서 넘긴 `src/ui` sr-only) · progress "다음 순서" 31b. 병렬 `31a pattern-split-forms`(호스팅 폼 RHF 전환)와 파일을 나눴다 — 이 세션은 `src/ui` · `audience` · `hosting/{guest,home,qr,shell,access}` · `shared`. **동작 그대로**.

**바꾼 것**

- A24 — 체크아웃(750 → 106 + 조각 5) · 주문상세(541 → 120 + 조각 5) · 호스팅 주문 상세 오버레이(561 → 150 + 조각 4) · 예매자 관리 탭(`GuestTabs` 385 → `IssuedTicketsTab` · `RefundsTab` + 발급 티켓 상세, `OrdersTab` 분리). 섹션 단위로 자르고 하위 prop `d` · `o` → `detail` · `state`.
- A25 — `useCheckout` `options` · `submission`, 예매자 목록 훅 `search` · `pagination` · `excel` · `checkIn`, 호스팅 `useOrderDetail` `cancelForm`. 테스트는 접근 경로만(단언 그대로).
- A27 — `Divider` `variant="section"` · `inset`(DS 파일에 Divider 컴포넌트 없음 — GUI 섹션 간격 · 총액 위 선 근거). 섹션 띠 15곳 · 선 4곳. 스토리 `Foundation/Primitives` → `DividerVariants`.
- A28 — flex 전용 클래스 13개(guest · home · qr) + 나눈 체크아웃 조각 5개 → `Flex`. `Flex`가 `aria-label` · `role` · `id` · `data-testid`를 받는다.
- A46 — `listStyle: 'none'` 22곳 → `sprinkles({ listStyle: 'none' })`, 토큰 2곳, `'use client'` 3.
- ⑤ 넘김 — `FilterChip` · `DataTable` caption → `VisuallyHidden`.
- 문서 — patterns §3(Divider 변형 · Flex 이름 속성 · 목록 리셋), directory-structure(guest 파일).

**사용자에게 보이는 변화**: 없음 — 같은 DOM 모양(섹션 띠 `div` → `hr aria-hidden`, 선 `div` → `hr`)과 같은 값. 캡처 차이는 아래 검사 줄.

**🤖 판단**: 전역 `ul, ol` 리셋 대신 sprinkles 속성(표식을 보이는 목록이 있다). 1px 테두리(행 · 상자 · 바)는 Divider로 옮기지 않는다 — 요소 자신의 모양이다. 섹션 띠 `hr`은 꾸밈이라 `aria-hidden`(전에도 이름 없는 `div`), 1px 선은 `hr`(separator)로 남긴다.

**검사**: typecheck · lint 통과. vitest 관련 묶음(audience · shared · ui · hosting guest/home/qr · 크리티컬 패스) 통과, 스토리 62파일 254개 통과. e2e 전체 587 통과 · 39 건너뜀 · 실패 0. QA checkout 31 · mypage 33 · hosting-guests 29 · tickets 20 · shell 18 — 실패 0.

**ego-browser 확인(2026-11-03, dev:mock 3080)**: 체크아웃 390(섹션 띠 · 옵션 사이 선 · 총액 위 inset 선 · 결제방식 · 동의) · 1440, 주문 확인 팝업(요약 선 2 · ③ 동의 목록 번호), 주문상세 390(섹션 띠 · 예매정보 · 결제 · 예매취소 안내 · 하단 버튼) · 1440, 예매자 관리 1440(주문 탭) · 390(발급된 티켓 탭), 호스팅 주문 상세 오버레이 1440(정보 줄 · 티켓 카드 · [거절][승인]). 발견 없음.

## 코드 패턴 정리 ⑥-forms — 호스팅 복잡한 폼 RHF 전환 · 폼 화면 나누기(2026-11-03, `pattern-split-forms`)

근거: `pattern-audit-2026-11-02.md` "⑥ 결과 — ⑥-forms"(D1 전환 · A9 · A24 · A25 · A28), patterns §23 폼 분류표. 관제탑이 ⑥을 forms ∥ views로 나눴다(🤖 2026-11-03). 범위 `features/hosting/{event,host,ticket,shared}` — `src/ui` 수정 없음.

**바꾼 것**

- 공용 `hosting/shared/model/rhf-form.ts` — `resolverFrom`(순수 검증 → resolver) · `EDIT_FORM_OPTIONS` · `dirtyKeysOf` · `ALL_DIRTY` · `useFieldChange` · `useClearServerErrors` · `serverErrorOf`. 테스트 도우미 `rhf-test.ts`(`typeInto` · `editInRhf`).
- RHF 전환 7: `useCreateHost` · `useHostSettings` · `useInviteMembers`(직접), `useEventBasicInfo` · `useEventSections`(포크), `useTicketForm` · `useOptionEditor` + 새 옵션 폼(포크 — 공용 하위 훅 `useOptionForm`). `defaultValues` 한 번 · 저장 성공 뒤 `handleSubmit`이 끝나고 `reset(응답)` · 칸별 서버 에러 `setError('root.<칸>')` · `inflight` 그대로 · 이탈 확인 `formState.isDirty && isXDirty`.
- 순수 함수 `changedX` · `toXBody` · `isXDirty` · `validateX`(호스트 설정 · 기본 정보 · 티켓 · 옵션)가 `dirty`(기본 `ALL_DIRTY`)를 1차로 받는다. "같은 입력 → 같은 본문" 테스트를 RHF 경로(`editInRhf`)로 더함.
- A24 · A25 — `EventInfoView` 476 → 128줄, `TicketFormView` 472 → 183줄, `OptionSheets` 559줄 → 파일 5개, 연락처 줄 4벌 → `ContactRows`. 훅 반환을 영역별로 묶음(기본 정보 37 → 19키, 티켓 폼 36 → 17키 …).
- A28(이 범위) — flex 전용 클래스 5개 → `Flex`, 안 쓰던 클래스 5개 · 함수 6개 지움. A46(⑥-views가 넘긴 이 범위 몫) — `listStyle: 'none'` 8곳 → `sprinkles({ listStyle: 'none' })`(대시보드 3 · 공연 메뉴 · 멤버 목록 · 옵션 시트 · 티켓 카드 2).
- 회귀 하나를 잡아 고침: 티켓 폼을 나누자 "판매 수량" 칸 폭(136)이 DS `Input` 기본값(100%)에 져서 320 폭에서 2px 넘침(e2e `a11y` 리플로 2건, main은 통과). CSS 청크 `<link>` 순서가 바뀐 탓 — 섹션 css를 따로 두고 DS 칸을 덮는 클래스는 `'&&'`(patterns §3 함정 줄). 기본 정보 · 연락처 줄 · 옵션 칸도 같은 위험이라 함께.

**사용자에게 보이는 변화**

| 화면 | 전 | 후 | 근거 |
|---|---|---|---|
| 공연 기본 정보 · 티켓 폼 · 옵션 상세 | 칸에 붙은 서버 오류는 그 칸을 고칠 때까지 남음 | 그 칸을 고치거나 **[저장]을 다시 누르면** 지워짐(같은 이유로 또 실패하면 다시 붙음) | RHF `handleSubmit`이 제출마다 오류를 다시 정한다 — 호스트 설정 · 호스트 만들기는 원래 제출 때 비웠다 |

그 밖 글자 · 모양 · 요청 본문 변화 없음.

**🤖 판단**: 칸 오류 표시는 RHF `formState.errors`가 아니라 같은 순수 함수를 지금 값으로 다시 계산(제출 뒤) — 규칙이 칸끼리 얽혀(바뀐 칸만 검사 · 무제한 ↔ 재고 · 연락처 줄 전체) RHF 칸 단위 재검증으론 옆 칸 오류가 남는다. zod resolver로 바꾸지 않음(규칙이 이미 테스트돼 있다). 티켓 칸은 모두 잠금 · 얽힘이 있어 `register` 대신 훅 동작(`set.*`). 되돌리려면 `rhf-form.ts`의 `EDIT_FORM_OPTIONS`와 화면의 오류 읽기만 바꾸면 된다.

**검사**: typecheck · 바꾼 파일 lint 통과. vitest `src/features/hosting` 34파일 664개 통과. e2e(CSS 고친 빌드) a11y 전체 · hosting-ticket · hosting-event · hosting-host · hosting 245 통과, a11y-keyboard · host-home · shell 34 통과. main(#132) 합친 뒤 다시: e2e a11y · hosting-ticket · hosting-event · hosting-host · hosting · shell 259 통과, QA hosting-event 20 · hosting-ticket 30 · host-settings 28 · hosting-home 18 — 실패 0.

**ego-browser 확인(2026-11-03, 운영 빌드 + 가짜 백엔드 4279 — 이 워크트리의 `dev:mock`은 "로그인 확인 중"에서 넘어가지 않아 e2e와 같은 `pnpm start`로 띄움)**: 호스트 설정 390 · 948(이름 지우고 [저장] → 칸 오류, 고치면 사라짐 · 연락처 줄 추가 → 둘째 줄 ✕ → 남은 줄 값 그대로 · 뒤로가기 → "저장하지 않고 나갈까요?" 확인 창), 멤버 초대 948(`nobody@example.com` → 그 줄에 `HOST_400_13` 사유, 고치면 지움, 바른 이메일 → "멤버를 초대했어요"), 새 티켓 320 · 390(가로 넘침 없음 · 수량 칸 136, 무료 티켓 만들기 → 목록으로), 공연 140 기본 정보 948 · 1440(티켓 있는 공연에서 "티켓 없음" 저장 → 그 칸에 `Event_400_25`, 되돌리면 사라짐), 티켓 수정 1440(두 열 · 수량 칸 88 · 잠김 안내). 발견: 티켓 폼 320 넘침(위 — 고침).

## 회귀 수정 — 예매자 관리 발급된 티켓 선물 상태(2026-11-03, `fix-guests-gift-state`)

근거: 관제탑 전체 회귀(main `3ea8736`) `pnpm qa all` 실패 2 — `integration` REG-2(mobile · desktop) "예매자 관리 발급된 티켓 탭 — 같은 두 장(입장 · 선물 대기)"에서 `ticket-gift`가 없음. **원인**: #129(P13a-V GUI 반영)가 발급된 티켓 표를 GUI(`1030:8054`)대로 바꾸며 소유자 칸 선물 칩(`Owner` — `GIFT_STATE_LABEL`)을 지웠다. #129 PR · 이 로그에 결정으로 적혀 있지 않아 의도 아님으로 봄. 그래서 호스트가 선물 대기 · 선물 받음 티켓을 볼 방법이 없었고, 선물 대기 티켓 행에 [입장 처리]가 그대로 보였다.

**서버 확인**(백엔드 `Gosrock/DuDoong-Backend` dev `f45882e`): `V2CheckInDomainService.classify` — 취소 · 이미 입장이 아니고 `giftPending`이면 `GIFT_PENDING`(**입장 안 함**, 200 + `result`). 호스트 QR 스캔(PQ-2, 수동 입장 처리도 같은 API) · 셀프 체크인(PQ-5, 후보에서도 뺌) 같은 규칙(#719). 선물 받음(`ACCEPTED`)은 uuid가 바뀐 받은 사람 티켓이라 입장 가능.

**바꾼 것**

- `ui/GiftChip.tsx`(새) — `GiftChip`(DS `Chip` round · violet border, `data-testid="ticket-gift"`) · `NameWithGift`. `FIGMA-CUSTOM:` 주석.
- 표: "티켓" 칸에 티켓 이름 + 선물 칩. 모바일 · PC가 같이 쓰는 칸이라 DOM에 한 번만(주문자 칸은 모바일 · PC 칸이 따로 있어 두 번 그려져 strict 단언이 깨짐 — 처음 시도에서 확인). 선물 대기 + 입장 전 행은 [입장 처리] 대신 "입장 전" 칩.
- 티켓 상세: 선물이 있을 때만 "소유자" 줄(이름 + 칩), 선물 대기면 하단 버튼 대신 안내 문구(공연 상태 안내 `blockMessage`와 같은 자리 · 모양, 공연 상태 안내가 먼저).
- `model/guest-rules.ts` — `isGiftPending` · `GIFT_PENDING_CHECK_IN_MESSAGE`(QR 스캔 결과 host `GIFT_PENDING` 문구와 같은 말) + 테스트.
- QA `hosting-guests` HG-17(새) — 선물 대기 칩 · 버튼 없음 · 상세 안내, 선물 받음 칩 + [입장 처리]. REG-2 단언은 그대로.

**🤖 판단**: GUI Ready 노드에 자리가 없어 최소안(design-requests Q110). 칩 색은 결제 칩(violet weak)과 구분해 violet border(옛 `Owner`도 violet border). 되돌리려면 `GiftChip` 쓰는 두 곳만 빼면 된다(입장 처리 숨김은 서버 규칙이라 남긴다). Figma 코멘트(디자인 없음): `1030:8098` 발급 티켓 표 · `1030:9120` 티켓 정보.

**검사**: typecheck · 바꾼 파일 lint 통과, vitest related 5파일 87개 통과. QA `hosting-guests` 31 · `integration` 8 — 실패 0(REG-2 원래 단언 통과). e2e `hosting-guests` · `a11y` 125 통과 · 실패 0.

**ego-browser 확인(2026-11-03, dev:mock 3081 — `localhost`로 열어 로그인 확인 넘어감)**: 관객 체크아웃 → 호스트 승인 → 관객 [선물하기]로 선물 대기 티켓 T1009001을 만든 뒤 예매자 관리 발급된 티켓 1440 · 390(선물 대기 · 선물 받음 칩, 선물 대기 행은 "입장 전" 칩), 티켓 상세 1440 · 390(소유자 줄 + 칩, 하단 안내 문구, 버튼 없음). 발견 없음(390 시트 하단 문구는 두 줄로 줄바꿈).

## 백엔드 #928 · #929 답 반영 — 예매자 관리(2026-11-04, `backend-928-host`)

근거: 이슈 #136의 4 · 5 · 6(팀원이 Backend #928 · #929 답을 프론트 할 일로 정리), 백엔드 PR #934(`2806b8d` — 일괄 승인·거절 · 취소 불가 · `giftState` · `canceledBy` · 입금 미확인 거절) · #931(`da3bbed` — 검색 기준 · 환불 목록 · 입장 취소)의 diff. Api **2.5.7 스테이징만**, 운영 2.5.3은 컷오버 때 — 새 응답 필드는 zod `optional`, 새 API가 404·405면 화면이 죽지 않게. 병렬 세션 `backend-928-misc`(이슈 1 · 2 · 3 · 8)와 파일을 나눴다.

**바꾼 것**

- API — `order/schema`: `ORDER_SEARCH_TYPES` + `ORDER_NO`, `HostGiftState`를 여기로(issued-ticket는 다시 내보냄), GR-2 `issuedTickets[].giftState?` · `canceledBy?`, GF-1 `orderedAt?`, `RefundCountsSchema`, 일괄 요청·응답 스키마(`BULK_ORDER_MAX` 50 · `BULK_NOT_PROCESSED`). `order/queries`: `normalizeRefundsParams`(검색) · `refundCountsQuery`(GF-1b — 키 `…refunds, 'counts'`). `order/mutations`: `bulkApproveOrdersMutation` · `bulkRefuseOrdersMutation`(시간 제한 30초 — 서버 20초 상한보다 길게) · `exportRefundsMutation`. `issued-ticket`: 검색 5값 · `cancelEntranceMutation`(Q-3, 응답 GI-2 상세).
- 권한 — `can`에 `cancelEntrance: 'MANAGER'`.
- 일괄 승인·거절(B34) — `useBulkOrderActions`가 `runBulkOrders`(순수 실행부)로: 50건씩 나눠 보내고 `ORDER_BULK_NOT_PROCESSED`인 주문만 다시(한 묶음에서 하나도 처리되지 않으면 멈추고 실패로), 404·405면 예전처럼 단건 차례 호출, 요청 전체 실패면 남은 주문 모두 그 이유. 실패 이유는 코드 문구 → 서버 `reason` 폴백. 결과 표시 UI(토스트 · 안내 줄)는 그대로. 처리한 주문 상세(GR-2)와 목록을 다시 읽는다.
- 주문 상세(B35) — `hasCancelBlockingTicket` = 취소되지 않은 티켓 중 `entrance == DONE || giftState != NONE`(없으면 입장만, `UNKNOWN`은 막음). PR-5 `Order_400_30` → 안내 + 다시 읽기. "취소한 사람: 예매자/호스트"(`canceledBy`, GUI `1029:8522`). 발급 티켓 카드에 선물 칩(#134 `GiftChip`). 입금 미확인 안내를 플래그 없이 — 주문 상세 거절 단계와 표 거절(`RefuseOverlay`)이 같은 `DepositUnconfirmedNote`.
- 검색 · 환불 탭(B36) — 검색 기준 주문 "이름 · 주문 번호 · 연락처 · 입금자명", 티켓 "+ 티켓 번호"(GUI 순서). 완전 일치 안내는 연락처 · 입금자명만, 결과 없을 때 "검색 결과가 없어요. 연락처, 입금자명은 전체 값을 입력해 주세요."(`searchEmptyMessageOf`). 환불 탭에 검색 줄 · 칩 건수(GF-1b — 실패하면 숫자 없이) · "주문 일시" 칸(`orderedAt`, 없으면 —) · [엑셀로 다운로드](GF-3, 매니저 이상). `patchRefundRows`는 목록 키(`'list'`)만 — 같은 접두의 건수 캐시를 건드리지 않게.
- 입장 취소(B37) — 입장 완료 티켓 상세에 [입장 취소](secondary lg, GUI `1030:9136`) → 확인 "입장 처리를 취소할까요?"(`1030:9318` 문구 · [돌아가기]) → 토스트 "입장 처리를 취소했어요.". 매니저 이상 + 공연 OPEN·정산중. 에러 `IssuedTicket_400_9` · `_400_3` → 안내 + 다시 읽기, `_404_1` → 닫기, `Event_400_27` → 공연 상태 안내. 수동 [입장 처리] 확인 팝업은 GUI(`1030:8448` Ready)대로 뺐다.
- 가짜 백엔드 — R-7 · R-8(본문 검증 · 사유 먼저 · 중복 한 번 · `setBulkNotProcessedOnce`), GR-2 `giftState` · `canceledBy`(저장소에 `canceledBy`), PR-5 `Order_400_30`, 입금 미확인 거절 환불 없음, 검색 새 기준, GF-1 검색 · `orderedAt` · GF-1b · GF-3, Q-3(`revertGuestTicketEntrance` + 관객 티켓 `revertMyTicketEntrance`). 이름 붙인 세트 `bulkUnsupported` · `refundCountsUnsupported`(운영 2.5.3 흉내).
- 문서 — api-contract(표 R-7 · R-8 · GF-1b · GF-3 · Q-3, #929 반영 절), error-codes(`Order_400_30` · `IssuedTicket_400_9` · `ORDER_BULK_NOT_PROCESSED`), backend-questions B34~B37 답, design-requests Q102 · Q103 갱신, gui-screens 예매자 관리 줄.

**🤖 판단**

- 처리되지 않은 주문은 자동으로 다시 보낸다(사람이 다시 누르지 않게). 한 묶음이 통째로 처리되지 않으면 끝없이 돌지 않게 멈춘다. 되돌리려면 `runBulkOrders`의 다시 보내기 줄.
- 일괄 API가 404·405면 단건 차례 호출로 — 운영 2.5.3(컷오버 전)에서 선택 승인이 그대로 동작하게.
- 결과 없음 안내 문구 · 입장 취소 성공 토스트 문구는 GUI에 없어 정함.
- 수동 [입장 처리] 확인 팝업 제거(이슈 허용 + GUI `1030:8448` Ready). [환불 완료] 확인 팝업은 되돌릴 API가 없어 그대로.
- 입장 취소 확인 창 폭은 DS `openConfirm` 기본(GUI는 더 넓다 — 기존 확인 창들과 같게).

**검사**: typecheck · 바꾼 파일 lint 통과. vitest guest · permission · order API 테스트 통과(새 `guest-929-api.test.ts` 11 · `useBulkOrderActions.test.ts` 5 · 규칙 표 추가). e2e `hosting-guests` · `hosting-checkin` 40 통과(새 3개 — 일괄 API 한 번 · 입장 취소 · 일반 멤버 버튼 없음), `a11y` · `notifications` · `hosting` 175 통과. QA `hosting-guests` 33 통과(HG-7 입장 취소 · HG-8 환불 검색/건수/엑셀 · HG-9 결과 없음 안내 · HG-15 입금 미확인 안내 · HG-16 선물 취소 불가 · 취소한 사람 · 새 HG-19 검색 기준).

**ego-browser 확인(2026-11-04, dev:mock 3091)**: 환불 탭 1440(칩 "전체 4 · 환불 요청 3 · 환불 완료 1" · 검색 · 주문 일시 · 엑셀 — GUI `1031:9189` 배치), 티켓 상세 1440 입장 완료 [입장 취소] → 확인 → 입장 전 + [입장 처리] + 토스트(GUI `1030:9136` · `1030:9318`), 주문 상세 390 승인 완료(선물 받음 칩 · 취소 불가 안내 · 비활성 [주문 취소]) · 주문 취소(취소한 사람 호스트) · 거절 단계 입금 미확인 안내.

## 백엔드 #928 · #929 답 반영 — 약관 문구 · 공연준비 홈 정렬 · 미가입자 초대 링크(2026-11-04, `backend-928-misc`)

근거: 이슈 #136 §1 · §2 · §3 · §8(팀원이 백엔드 Gosrock/DuDoong-Backend #928 답을 정리), 백엔드 #930 · #935(정렬) · #933(초대 링크, `V2HostInvitationController` · 응답 DTO dev 2026-11-04). 병렬 세션 `backend-928-host`(§4~§6 예매자 관리)와 파일을 나눴다.

**1 약관 근거 문구(B28 확정본)** — legal-copy "B28 확정 문구"(출처 B28 · 백엔드 #928 · 2026-11-04). 확정본이 말한 문장만 바꿨다: A-1 공연 상세 고지 마지막 문장(`EventDetailView`), A-7 ④(`refund-policy.ts`), A-8 ④ 앞 문장(`OrderCancelNotice`), A-9 본문 둘째 문장 · A-11 두둥 토스트(`OrderOverlays`). 계좌 칸 위 임시 안내 줄(#105)을 뺐다(라벨 "환불받을 계좌"는 둠, `sheetNotice` 스타일 삭제). `AGREEMENT_VERSION` 그대로. 테스트: `e2e/legal.spec.ts` "약관 근거 문구(B28 확정본)" · `refund-policy.test.ts` · QA MY-7 토스트.

**2 B31 확인** — `REFUSE_REASON_TEXT_MAX` 100(`src/api/order/schema.ts`), 공연 둘러보기 검색칸 placeholder · `aria-label` "공연명, 호스트, 공연장으로 검색"(`EventListView`) 모두 이미 들어 있다(#127 앞 `backend-914-sync`). 코드 변경 없음.

**3 공연준비 홈 정렬(B32)** — `myEventsQuery`가 늘 `sort=SCHEDULE`(파라미터 `sort`, 기본 SCHEDULE — 공연준비 홈 · 공연 바꾸기 시트 둘 다). 가짜 백엔드 GE-1이 `sort`(LATEST · SCHEDULE, 그 밖 400)를 받고 `byScheduleOf(now)`로 다가오는 공연 오름차순 → 일시 미정 → 지난 공연 내림차순(같은 순서 안은 id 내림차순 — 안정 정렬). fixture 날짜가 오늘 기준으로 바뀌므로 테스트는 "지난 공연(90)이 맨 뒤"만 단언하고 순서 자체는 `byScheduleOf` 단위 테스트로.

**8 미가입자 초대 링크(B33② — H-16~H-20)**

- API `src/api/host-invitation/`(schema · queries · mutations). 새 필드 `mailSent` · `hostProfileImageUrl` · `inviterUserId`는 `optional`. `routePattern`이 `host-invitations/:param`으로 가린다(`TOKEN_PARENTS`).
- 호스팅(멤버 화면): `useInviteMembers`가 `HOST_400_13`이면 그 줄을 `unregistered`로 → 초대 팝업에 [초대 링크 만들기](`useCreateInviteLink` — 같은 이메일 · 역할, 매니저는 GUEST만 `can()`) → 같은 Modal이 "초대 링크를 만들었어요"(읽기 전용 Input · 만료 · 메일 안내 · [링크 복사] `copyText`). 링크 = `window.location.origin` + `inviteUrlPath`(모양이 `/host-invitations/{base64url}` 하나가 아니면 토큰으로 경로를 다시 만든다 — `inviteUrlOf`). 멤버 목록 아래 "초대 대기"(`useHostInvitations` — H-17 useQuery, 404면 숨김 · 5xx면 `InlineError`, H-18 취소는 `openConfirm` 계약). `HOST_400_13` 문구를 "가입되지 않은 이메일이에요. 초대 링크를 만들어 보낼 수 있어요"로.
- 관객(수락 화면): 라우트 `(audience)/(app)/host-invitations/[token]` · `(audience)/(app)/host-invitations`(토큰 없음), 피처 `features/audience/host-invitation`. **`(protected)` 밖** — 게이트는 지금 주소(토큰 포함)를 로그인 `redirect`에 넣기 때문. 훅 `useHostInvitation`이 세션(GM-1)을 직접 보고 익명이면 토큰을 `sessionStorage`(`dd:hostInvitation`)에 두고 `/login?redirect=%2Fhost-invitations`로. 서버 조회 없음(`instant` 없음 — `(app)` 규칙).
- **토큰 보호**: 진입 effect에서 `history.replaceState(null, '', '/host-invitations')`(Next 라우터와 같이 움직인다 — 설치본 linking-and-navigating), 토큰은 메모리에만(로그인으로 갈 때만 저장소, 돌아오면 꺼내며 지움 — 새로고침하면 "초대 링크를 다시 열어 주세요"), 메타 `referrer: no-referrer` · `robots: noindex`, robots.txt `Disallow: /host-invitations`. e2e fixture `consolePii`에 "호스트 초대 토큰"(`mock-invite-…`). **남는 것(B43)**: Next가 메타를 스트리밍으로 늦게 넣어 서버 HTML `<head>`의 같은 출처 정적 파일 요청 Referer에는 토큰이 실린다(e2e에서 확인) — 같은 출처 nginx 로그뿐이고 첫 요청 줄에도 이미 있다. 앱 응답 헤더로 `Referrer-Policy`를 주는 길은 nginx가 앱 보안 헤더를 숨겨(cutover-runbook) 운영에서 효과가 없어 넣지 않았다(tech-decisions §25 중복 금지).
- 가짜 백엔드: `host-store.ts` 초대 저장소(고정 토큰 `MOCK_INVITE_TOKEN` valid · member · expired · used · missing, 고스락 대기 초대 405 · 406), `host.handlers.ts` H-16~H-20(검사 순서: 권한 → 형식 → MASTER `HOST_400_10` → 매니저 MANAGER 403 `HOST_400_11` → 이미 멤버 `HOST_400_15` → 한도 `limit@example.com` `HOST_400_21`).

**🤖 판단**: ① 정렬은 공연 바꾸기 시트도 같은 `SCHEDULE`(같은 "내 공연" 목록이라 순서를 맞춤 — 되돌리려면 `myEventsQuery({ sort: 'LATEST' })`) ② A-8 ④는 확정 문장으로 앞 문장만 바꾸고 "호스트는 지체 없이 환불해야 하며, 연락처는…"을 남김(약관 근거 — 확정본이 말하지 않은 문장은 그대로), A-9 제목도 그대로(B42) ③ 초대 수락 화면을 `(protected)` 밖에 두고 훅이 세션을 직접 봄(토큰이 로그인 주소에 실리지 않게) ④ 대기 초대 목록 404는 숨김(운영 2.5.3에는 API가 없다 — 컷오버 전까지 늘 404) ⑤ 디자인 없음 — Q119~Q121.

**검사**: typecheck · 바꾼 파일 lint 통과. vitest related 2577개 + 새 테스트(host-invitation-api 12 · invitation-rules 12 · useHostInvitation 10) 통과. e2e(빌드) host-invitation 16 · hosting-host · security · legal · legacy-urls · hosting · seo · a11y · a11y-keyboard · checkout · event-detail · home · host-home · mypage · notifications · hosting-event 모두 통과. QA host-invitation 14 · host-settings 34 · hosting-home 18 · mypage 33 · checkout 31 · event-detail 18 — 실패 0.

**ego-browser 확인(2026-11-04, dev:mock 3093 · `localhost`)**: 멤버 390(초대 대기 3줄 · [취소]) → 초대 팝업 미가입 사유 + [초대 링크 만들기] → "초대 링크를 만들었어요"(전체 주소 · 만료 · [링크 복사]) · 수락 화면 390 · 1440(주소창 `/host-invitations` — 토큰 없음) → [수락하기] → "소음공작소에 합류했어요 · 내 역할: 일반 멤버" · 주문상세 1440 취소 시트(새 본문, 계좌 칸 위 임시 줄 없음). 발견: 없음.

## 백엔드 #938 · #939 답 반영 — 환불 안내 문구(B42) · 리다이렉트 307(2026-11-07, `backend-142-copy`)

근거: 이슈 #142(팀원이 Gosrock/DuDoong-Backend #938 · #939 답을 정리, 2026-11-06). 서버 변경 없음. 병렬 세션 `backend-136-cancel`(공연 취소)과 파일이 겹치지 않게 나눴다.

**1 환불 안내 문구(B42 확정본)** — legal-copy "B42 확정 문구"(출처 B42 · 백엔드 #938 · 2026-11-06), `agreementVersion` 그대로.
- A-9 취소 확인 시트 제목(`OrderOverlays` `CANCEL_COPY.paidTitle`): "취소 후 직접 환불을 요청해야 해요" → "취소하면 입력한 계좌로 호스트가 환불해요".
- A-8 ④ 뒤 문장(`OrderCancelNotice`): "호스트는 지체 없이 환불해야 하며, 연락처는 [공연 상세 페이지]…" → "호스트 연락처는 [공연 상세 페이지]에서 확인할 수 있습니다."(링크 그대로).
- 범위 밖이라 그대로: A-7 ④ 체크아웃 환불 규정(`refund-policy.ts` — "지체 없이" 문장이 없다, B28 그대로), C-1 호스팅 환불 의무 안내(`RefundObligationField` — 호스트 의무 고지, 다른 세션 소유).
- 테스트: `e2e/legal.spec.ts`(A-9 제목 · A-8 ④ 전체 문장 · 링크 · "지체 없이" 없음), QA `mypage` 취소 시트 제목.

**2 옛 주소 리다이렉트 307(Backend #939 §4 답)** — `next.config.ts` `adminRedirects` · `audienceRedirects`를 `permanent: false`(307)로. 컷오버 직후 롤백하면 v1이 옛 주소를 다시 받아야 하는데 308은 브라우저가 기억한다 — 307이면 롤백 nginx에 되돌림 규칙이 필요 없다. 컷오버 뒤 일주일쯤 안정되면 308로(cutover-runbook "결정 대기", progress "사용자 대기"). 기대값 308 → 307: `e2e/legacy-urls.spec.ts` · `e2e/hosting.spec.ts` "리다이렉트"(`/admin/*`) · QA `integration` REG-4. 런북: §3-2 · §4 · §7 기대값 307, §5-3 롤백 nginx는 되돌림 규칙 없음 + 번호 `1.9.8` 이후(1.9.7은 B43), 단계 D 번호.

**3 확인만** — B43(nginx 1.9.7 스테이징 — 초대 화면 `no-referrer` · 토큰 로그 가림; 프론트 `replaceState` · 메타 · noindex 그대로) · #939 §1 동의 칸 세 가지 운영 승인(바꿀 것 없음, 강제 리허설 날짜 미정) → backend-questions B16 · B42 · B43, legal-copy B절 · api-contract 동의 필드 "운영 승인 2026-11-06".

**🤖 판단**: ① 파일 소유 목록 밖이지만 308을 기대하던 `e2e/hosting.spec.ts` "리다이렉트" 블록과 QA `integration` REG-4도 307로 고쳤다(안 고치면 CI · 회귀가 깨진다 — `src/features/hosting/**`는 건드리지 않음) ② 롤백용 nginx는 되돌림 규칙이 없어도 백엔드가 1.9.8 이후 번호로 만든다고 해 런북에 그대로 적었다(내용은 PR ② 직전 판 기준).

## 이슈 #136 §7 공연 취소 E-11(2026-11-07, `backend-136-cancel`)

근거: 이슈 #136 §7과 팀원 댓글(2026-11-06 — Api 2.5.8 스테이징, Deploy#104), 백엔드 PR #932(`ed8a23c` — `V2CancelEventUseCase` · `V2CancelEventRequest` · `V2EventCancelResponse` · `V2EventDetailResponse` · `V2EventManageResponse` · `V2MyEventResponse` · `EventErrorCode`)의 코드. **운영은 2.5.3**(컷오버 때) — 새 필드는 zod `optional`, E-11이 404면 안내만. 병렬 세션 `backend-142-copy`와 파일을 나눴다.

**바꾼 것**

- API — `event/schema`: GP-3 · GE-3 `canceledAt?` · `cancelReason?`, GE-1 `canceledAt?`, `isEventCanceled`(상태는 OPEN 그대로 — `canceledAt`만 본다), `EVENT_CANCEL_REASON_MAX` 100, `EventCancelResultSchema`. `event/mutations`: `cancelEventMutation`(시간 제한 60초 — 서버가 주문마다 락 · 비동기 큐 대기).
- 권한 — `can`에 `cancelEvent: 'MASTER'`(SUPER_ADMIN 통과 — 유스케이스가 요청자를 다시 보지 않는다).
- 호스팅 — `features/hosting/event/model/event-cancel.ts`(`canCancelEvent` = 마스터 + OPEN + `displayStatus` UPCOMING + 취소 안 됨, 사유 검사, 코드 문구, `cancelResultSummary`), `useEventCancel`(간단한 폼 `useState` + 순수 함수, 결과 · 다시 처리, 에러: 403 → GE-3 다시 읽기, `Event_400_28`·`_29` → 안내 + GE-3, `_31` → 칸 오류, 404 → 안내, 응답 없음 → GE-3 다시 읽기 + [다시 처리] 안내. 캐시: GE-3에 `canceledAt` 먼저 넣고 `['events', id]` 접두(관리 · 대시보드 · 주문 · 환불 · 발급 티켓 · 공개 상세 · 재고) · GP-1 · GP-2 · GE-1 · 내 주문 · 내 티켓 무효화). V: `ui/EventCancelSection` — 대시보드(등록 후) 머리 아래 `CanceledEventNotice`(노란 안내 · 결과 · [남은 주문 다시 처리]) + 맨 아래 [공연 취소하기] → `ResponsiveOverlay`(안내 + `TextArea` 100자 + [돌아가기][공연 취소]) → 토스트 "공연을 취소했어요.". 상태 칩 `eventChipOf` — `canceledAt`이면 "취소됨"(grey fill — 공연준비 홈 카드 · 사이드바 · 대시보드 포스터).
- 관객 — 공연 상세: `canceledAt`이면 제목 아래 "호스트가 취소한 공연이에요" + 사유, 티켓 옵션 카드(모바일) · `TicketSelector`(PC) · [티켓 구매하기](둘 다) · 시트를 그리지 않는다(문의는 남김). JSON-LD `eventStatus` `EventCancelled`. 체크아웃 `CHECKOUT_ERROR_TABLE`에 `Event_400_30`(공연 상세로 + 토스트 "호스트가 취소한 공연이라 예매할 수 없어요.").
- 가짜 백엔드 — E-11(검사 순서: 마스터 아님 403 `HOST_400_4` → 이미 취소면 표시 · 사유 건너뜀 → 준비중 `_28` → 시작 · 정산 · 지난 `_29` → 사유 `_31`), 주문 처리 `withdrawGuestOrdersForEventCancel`(guest-store 끝에 덧붙임 — 오래된 순 · 상한 · 한 번 실패), 시나리오 `setEventCancelScenario({limit, failOnce})`(event-store, `seed()`가 되돌림), 세트 `cancelFails` · `cancelUnsupported`, GE-3 · GP-3 · GE-1 필드, GP-1 · GP-2에서 취소 공연 빼기, GP-5 `isPurchasable=false`, O-1 `Event_400_30`(order.handlers에 한 줄).
- 문서 — api-contract(E-11 표 · 절), error-codes(`Event_400_28`~`_31`), backend-questions(B33① 답 · B44), design-requests Q122~Q125, gui-screens(대시보드 등록 후 줄), progress.

**🤖 판단**

- 자리: 대시보드(등록 후) 맨 아래 — 공연 하나를 다루는 첫 화면이고 GUI · 와이어 모두 없다(두 파일 텍스트 검색 0건). 되돌리려면 `RegisteredWithCancel`에서 두 컴포넌트를 빼면 된다.
- 확인은 `openConfirm`이 아니라 사유 입력 오버레이 하나(이슈가 허용한 "사유 입력 오버레이") — 안내 문구를 오버레이 위에.
- 취소된 공연에서 마스터에게 [남은 주문 다시 처리]를 늘 보인다(GE-3에 남은 수가 없어서 — B44). 이 화면에서 받은 결과가 "남은 것 없음"이면 숨긴다.
- 응답을 받지 못하면(TIMEOUT · NETWORK) 오버레이를 닫고 GE-3을 다시 읽어 [남은 주문 다시 처리]로 잇게 했다(같은 API가 멱등).
- "취소됨" 칩은 grey fill(지난 공연 grey weak와 구분), 관객 안내는 회색 상자 + 빨간 제목.
- 범위 밖: 선물 보내기/받기 `Event_400_30` 문구(마이페이지 · 티켓탭 — 병렬 세션 소유)는 공용 토스트(`reason` "취소된 공연입니다.")로 둔다.

**Figma 코멘트(디자인 없음, 2026-11-07)**: GUI `748:33140`(등록 후 유의사항 — 공연 취소 자리 · 확인 창 · 취소 표시 · 칩) · 와이어 `121:1216`(공연 상세 — 취소 표시 · 구매 버튼).

**검사**: typecheck · 바꾼 파일 lint 통과. vitest related 2677개 통과(새 `event-cancel.test` 20 · `useEventCancel.test` 9 · `event-manage-api.test` E-11 5 · json-ld · can · checkout 표). e2e(빌드) `hosting-event` · `event-detail` · `checkout` 87 통과(새 5 — 취소 흐름 · 매니저 버튼 없음 · 상세 390/1440 · 체크아웃 `Event_400_30`). QA `hosting-event` 24(새 HE-12 · HE-13) · `event-detail` 20(새 EVT-10) · `checkout` 31 — 실패 0.

**ego-browser 확인(2026-11-07, dev:mock 3095 · `localhost`)**: 대시보드 101 1440(맨 아래 "공연 취소" · [공연 취소하기]) → 모바일 폭 시트(빈 사유 칸 오류 → 사유 입력 → 취소) → 머리 아래 노란 안내 · 결과 줄 · 포스터 칩 "취소됨" · 통계 카드 갱신 · 토스트, 새로 열면 [남은 주문 다시 처리]. 공연준비 홈 카드 칩 "취소됨". 관객 공연 상세 390 · 1440(취소 안내 · 사유, 티켓 옵션 · 구매 버튼 없음). 발견: 없음.

## 스테이징 계약 확인 — deploy-plan §9 12~16(2026-11-07, `staging-contract-check`)

근거: 스테이징 `https://staging.dudoong.com`(Api 2.5.8, 프론트 `bbf0688` — healthz 200), 백엔드 dev `ed8a23ca`(`AuthController` · `SuccessResponseAdvice` · `CookieHelper` · `V2Excel` · `V2ReadOrdersUseCase` · `V2ReadIssuedTicketsUseCase` · `V2ErrorPolicy` · `GlobalExceptionHandler` · `HostErrorCode`, 테스트 `V2NotificationControllerTest` · `V2MyPageControllerTest`). 스테이징에는 로그아웃 · 익명 GET만 보냈다(쓰기 없음, 탈퇴 익명 401 한 번 — 동작 없음). 토큰 · 쿠키 값은 출력하지 않았다.

| # | 결과 | 방법 |
|---|---|---|
| 16 | 스테이징 통과 11 · 실패 0 · 건너뜀 1(GG-3), 운영(2.5.3) 통과 10 · 건너뜀 2(GA-2 공지 없음 · GG-3). 스키마 밖 필드는 두 곳 같다 — GP-2 `content[].hostId` · `updatedAt`, GH-3 `members`(모두 문서에 있고 화면이 아직 안 씀). 모르는 enum 없음 | 실측 |
| 12 | 로그아웃 200 + `{status:200, data:null, success:true, timeStamp}` + 쿠키 삭제 — 쿠키 없이 · 가짜 쿠키 모두. 탈퇴도 같은 래퍼 | 로그아웃 실측 · 탈퇴 **추론**(같은 `ok().headers(deleteCookies()).body(null)`) |
| 13 | 공개 응답의 `is*` · `dDay` 이름 그대로(스키마 파싱 통과, GH-3 익명 `isFollowing` 키 있음). 로그인 전용 필드도 이름 그대로 | 공개 실측 · 로그인 전용 **추론**(백엔드 컨트롤러 테스트가 JSON `/isRead` · `/dDay`를 읽는다) — 실측 사용자 대기 |
| 14 | 일반 멤버 엑셀 → 403 + JSON 에러 래퍼 `HOST_400_1`. 익명은 xlsx `Accept`로도 401 JSON | 403 **추론**(`@HostRolesAllowed(MANAGER)` → `V2ErrorPolicy`) · 401 실측 |
| 15 | 스테이징 쿠키 `accessToken` · `refreshToken`, host-only · `Path=/` · `Secure` · `SameSite=Lax` · HttpOnly 없음. 낡은 쿠키 로그아웃 200 + 삭제(#793). 쿠키 없는 재발급 403 `AUTH_403_1` · `Set-Cookie` 없음 | 삭제 쿠키 실측 · 발급 쿠키 **추론**(`buildCookie` 하나) — 로그인 → 만료 → 재발급 실측 사용자 대기 |

**바꾼 것**

- `scripts/check-contract.mjs`: 대상 주소를 첫 인자로도 받는다(`node scripts/check-contract.mjs <주소>`, env `CONTRACT_BASE_URL`도 그대로). 통과한 응답에서 **스키마에 없는 필드**(zod가 버리는 키)의 경로를 보인다 — 실패가 아니라, 새 선택 필드나 이름이 바뀐 필드(예: `isFollowing` → `following`이면 실패 + 이 줄)를 찾는 용도. "운영에 공지가 없다" → "대상 서버에 공지가 없다".
- zod 스키마 · 파서 · 가짜 백엔드: 바꿀 것 없음(어긋난 곳 없음). B63~B65: 서버에 물을 것 없음 — 쓰지 않았다.
- 문서: deploy-plan §9 12~16, api-contract §1(Void 실측 · 엑셀 실패 모양) · §9 환경별 설정(스테이징 쿠키 실측), progress.

**🤖 판단**: ① 탈퇴 엔드포인트를 익명으로 한 번 불렀다(401 `AUTH_401_2` — 인증 전에 막혀 아무 일도 없다). 이후에는 부르지 않았다 ② 13 · 14 · 15의 로그인 필요 칸은 백엔드 소스 · 테스트로 "추론"을 적고 실측은 사용자 대기로 남겼다(ego-browser에 스테이징 세션 없음 — `/api/v2/me` 401) ③ 스크립트 보조 함수에 단위 테스트를 두지 않았다 — 네트워크 스크립트라 게이트 밖이고 실제 두 서버 실행 결과로 확인했다.

## Figma 전수조사 후속 — 금액 쉼표 · 예매자 mock(I-h6 · I-h7, 2026-11-07, `hosting-audit-fixes` #152)

근거: `figma-audit-2026-11-07-hosting.md` 작업 줄 후보 ⑦ · ⑧. GUI `943:2200`(옵션 상세 "1,000") · `933:2015`(옵션 수정) · `767:*`(새 티켓 가격) · `1029:8322`(입금 미확인 거절 — 환불 없음) · `1029:8117`(계좌 입력 전) · `1029:8733`(환불 완료).

**I-h6 금액 쉼표**

- `src/utils/money.ts`에 `parseAmountInput`(친 글자 → 숫자 글자만, 앞의 0 지움) · `formatAmountInput`(숫자 글자 → 천 단위 쉼표)을 더했다. 큰 수도 글자로 다룬다.
- `features/hosting/ticket/ui/MoneyInput.tsx` — DS `Input`을 감싼 작은 부품. 칸에는 "15,000", 폼에는 숫자 글자(`'15000'`)만 넘긴다 → 폼 검증(`readInt` · `optionPriceOf`) · 서버 본문 · dirty 비교가 그대로다. 쉼표가 끼어도 커서는 친 숫자 바로 뒤(`useLayoutEffect`로 숫자 개수 기준 복원). `src/ui`는 건드리지 않았다(병렬 세션 소유).
- 티켓 가격(`PriceSupplySection`)과 옵션 '네' 추가금(`OptionFields` — 새 옵션 · 상세 · 수정 공통)에 붙였다. 티켓 가격은 전에 글자를 거르지 않아 "abc"가 검증 오류로 갔는데, 이제 칸이 숫자만 받는다.
- 읽기 전용 표시(카드 가격 · 옵션 칩 · 주문 상세)는 이미 `formatWon` · `formatSignedWon`이라 바꿀 것 없음.

**I-h7 예매자 mock(`src/api/__mocks__/guest-store.ts`)**

- `101-e`(입금 미확인 거절): 환불 요청 → 없음(`NONE`). 서버 규칙(B35)과 GUI `1029:8322`대로 상세에 환불 칩 · 환불 정보가 없고 환불 탭에도 없다.
- `101-f`(기타 사유 거절 · 환불 완료): 계좌(`ACCOUNT_SEOYEON`)를 붙였다 — 환불 완료는 구매자 계좌로 보낸 뒤라 계좌 없는 완료는 없다.
- "계좌 입력 전"(환불 요청 + 계좌 없음, `1029:8117`) 사례가 `101-e`에만 있었으므로 **새 주문 `101-j`**(강지우, 결제 금액 오류 거절, 환불 요청, 계좌 없음)를 맨 뒤에 더했다. 주문 10건(거절 3), 환불 탭 4건 · 환불 요청 3건은 그대로.
- 기대값 맞춤: 단위(`guest-manage-api` · `useGuestLists` · `useOrderDetail` · `useEventDashboard`), e2e `hosting-guests`(주문 9 → 10), QA `hosting-guests`(HG-1 승인 거절 3건 · 전체 10 · 계좌 입력 전 행 한도윤 → 강지우). 새 QA **HG-20**(입금 미확인 거절 상세 환불 없음 · 환불 완료 상세 계좌 · 환불 탭에 101-e 없음). e2e 콘솔 PII 목록에 새 계좌번호를 더했다.

**🤖 판단**: ① "계좌 입력 전" 검사를 지우지 않으려고 seed 주문을 하나 더했다(기존 주문을 바꾸면 `hostCanceled` 계좌 검사가 깨진다) — 주문 번호 R2001001~009는 그대로, 새 주문은 R2001010 ② 금액 칸은 앞의 0을 지운다(`'0050'` → `'50'`) — 값이 같고 쉼표 자리가 흔들리지 않는다 ③ 같은 숫자로 끝나는 입력(쉼표만 지움 등)은 값이 그대로라 칸도 그대로.

**검사**: typecheck · 바꾼 파일 lint 통과. vitest related 2685개 통과(새 `MoneyInput.test` 4 · `money.test` 2). e2e(빌드) `hosting-ticket` · `hosting-guests` · `hosting-event` 78 통과. QA `hosting-guests` 35 · `hosting-ticket` 30 — 실패 0.

**ego-browser 확인(2026-11-07, dev:mock 3109 · `localhost`)**: 새 티켓 390 · 1440 — "1000" 친 뒤 "1" 뒤에 "5" → "15,000", 커서 2. 옵션 상세(뒤풀이) 390 · 1440 "10,000". 예매자 상세 `101-e` 390 · 1440 — 승인 거절 · 거절 사유 입금 미확인, 환불 칩 · 환불 정보 없음(`1029:8322`와 같음). `101-f` — 환불 완료 칩 + 우리은행 계좌 · 환불 완료일, 계좌 안내 없음. 발견: 없음.

## 약관 표시 의무 · 마케팅 수신 설정 — 계획 누락 정리(2026-11-07, `legal-display`)

근거: 계획 문서 점검(2026-11-07)에서 찾은 누락 — legal-copy "약관 표시 의무 — v2 계획에 위치 없음(위험)" · v1-additions C-1 · C-3 · C-5 · E-1. **사용자 결정(2026-11-07): 디자인 없이 DS 컴포넌트로 가장 단순하게.** 문구는 legal-copy 원문(A-2 · A-3 · A-5 · B-6 · B-7, ⑤는 B18 확정본) 글자 그대로. 회사 사업자 정보는 v1 운영 전역 푸터 원문(`shared/ui/src/components/Footer/index.tsx` — `feda26a` · `release/ticket` 같음, Front #345). 상호 · 대표 · 전화 · 이메일은 이용약관 머리말 · 제35조② · 처리방침 11장과도 맞다. 서버 변경 없음 · `agreementVersion` 그대로(동의 체크 문구가 아니다).

**바꾼 것**

- 공연홈 — `home/ui/LegalFooter`: 맨 아래 `<footer>` — 사업자 정보 세 줄 → A-3 중개자 한 줄 → [개인정보 처리방침] [서비스 이용약관](새 창). 약관 제3조③ · 제4조①.
- 공연 상세 — `event/EventDetail/SaleInfo`: 섹션 탭 아래 늘 있는 DS Accordion "판매정보"(접힘) — A-2 티켓 종류 · 수령 · 환불 안내(굵은 문단 `<strong>`, 청약철회 제한, ⑤ B18 확정본). 약관 제19조③ · 제27조②.
- 체크아웃 — 하단 바 동의 줄 바로 위 A-5 첫 줄(`CHECKOUT_INTERMEDIARY_NOTICE`). 제24조① · 제3조③.
- 마이페이지 — `mypage/ui/MarketingSetting`: 메뉴 아래 "알림 설정" + DS Toggle(`useMarketingSetting` — 이미 있던 L), `notice`를 DS 토스트로(B-7 처리 결과 통지 · 실패 문구), 실패면 토글은 서버 값 그대로. `dismiss`를 `useCallback`으로(효과 의존성).
- B18 시행(2026-11-07) — `PRE_APPROVAL_CANCEL_TERMS_EFFECTIVE_AT` · `isPreApprovalCancelTermsEffective()` 지움(legal-copy "시행 뒤에는 상수와 분기를 지워도 된다"). `refundPolicyItems(payType)` · `cancelNotice(order)`에서 `now` 인자 · 분기 뺌, `refund-policy.test` · `mypage-rules.test` · QA `MY-6`(⑤-b 늘 보임) 맞춤.
- 덤 — 낡은 주석 `TODO(Q42)` 두 곳(`api/order/schema` · `api/auth/schema`)과 `agreement.ts` 머리 주석을 #101 뒤 상태로. P8-L "남음"의 티켓탭 fixture 404가 아직 맞아서(`mock-order-tickets-*`가 O-3 저장소에 없음) `readMyTicketOrder`(티켓탭 저장소 → O-3 상세, 내 주문만)를 O-3 mock의 대체 조회로 붙였다 — O-2 목록에는 넣지 않았다(P9 목록 시나리오 그대로). `my-ticket-api.test`에 6주문 + SENT · 남의 주문 404.
- 테스트 — e2e `legal.spec` "약관 표시 의무"(푸터 · 판매정보 · 체크아웃 문장 · 알림 설정 성공 · 실패). QA HOME-6 · EVT-11 · CHK-21 · MY-18 · MY-19.
- 문서 — legal-copy(A-2 · A-3 · A-5 · B-6 · B-7 "반영됨", B18 시행 · 분기 지움), v1-additions(C-1 · C-3 · C-4 · C-5 · E-1 완료, D-2), plan(P4s · P5b · P7 · P9 해당 줄), design-requests Q150~Q153, backend-questions B60, progress.

**🤖 판단**

- 푸터는 공연홈에만(약관 자리 "서비스 첫 화면"). 셸 전역 푸터는 디자인 뒤 — 셸을 건드리지 않아 `shell` QA · e2e 영향 없음. v1의 로고 · SNS · 저작권 줄은 약관 근거가 아니라 뺐다.
- A-5 둘째 줄("위 내용을 확인하였으며 {결제|예매}에 동의합니다")은 GUI 동의 줄("주문내용과 환불/취소 규정을 확인하였으며 이에 동의합니다.")과 역할이 같아 넣지 않았다.
- A-2: v2에 없는 유료(PG) 항목(티켓 종류 "유료티켓" · 환불 ②)은 뺐다(legal-copy 읽는 법). 문장 안의 "유료티켓"(굵은 문단 끝)과 ③ "취소 후 호스트에게 연락해 환불받을 계좌를 알려주세요"는 확정본이 없어 원문 그대로 — B60으로 묻는다.
- 판매정보는 접힘이 기본(탭 본문이 길어 늘 펼치면 아래가 길다). 굵은 문단은 펼치면 바로 보인다.
- 마이페이지 알림 설정 자리는 메뉴와 로그아웃 사이.

**Figma 코멘트(디자인 없음, 2026-11-07)**: GUI `759:22391`(공연홈 — 푸터) · GUI `564:4156`(체크아웃 — 하단 바 중개자 문장) · 와이어 `121:1216`(공연 상세 — 판매정보) · 와이어 `128:2875`(마이페이지 — 알림 설정).

**검사**: typecheck · 바꾼 파일 lint 통과. vitest related 2684개 통과(`refund-policy.test` · `mypage-rules.test` 맞춤, `my-ticket-api.test` 티켓탭 주문 O-3 7개 새로). e2e(빌드) `legal` · `home` · `event-detail` · `checkout` · `mypage` · `tickets` · `a11y` · `a11y-keyboard` 224 통과 · 0 실패(건너뜀 38, 새 6). QA `home` 10 · `event-detail` 22 · `checkout` 33 · `mypage` 37 · `tickets` 20 통과(`tickets` 첫 실행은 TIX-5 mobile 스크린샷 시간 초과 1 — 알려진 흔들림, 다시 돌려 20/0). 셸은 바꾸지 않아 `shell` QA · e2e는 돌리지 않았다.

**ego-browser 확인(2026-11-07, dev:mock 3105 · `localhost`)**: 공연홈 390 · 1440(푸터), 공연 상세 101 390 · 1440(판매정보 펼침), 체크아웃 두둥 390(하단 바 문장), 마이페이지(로그인 — 토글 켬 → 토스트 "마케팅 정보 수신에 동의했어요 (2026.11.07, 두둥)"). 발견: ① 판매정보 펼친 본문이 트리거 라벨보다 24 왼쪽에 붙음 → 본문에 트리거와 같은 좌우 24 · ② PC 푸터 글자가 본문 선(120)보다 24 안쪽(144) → 공연홈 `edge`와 같은 식으로 맞춤(120). 둘 다 e2e · QA 뒤 패딩만 고쳤다.

## Figma 전수조사 후속 — DS Modal 큰 판 · Toast 자리 · Dropdown · Radio · DataTable(I-h1~I-h5, 2026-11-07, `ds-audit-hosting` #153)

근거: `figma-audit-2026-11-07-hosting.md` 작업 줄 후보 ①~⑤. GUI Ready 노드의 크기 · 간격은 REST(`/nodes`)로 읽었고, Dropdown은 DS `dropdown item`(`284:1777`)도 봤다. DS 파일 판은 기준 판 그대로(`2416898429564738752`). 기록은 `design-system.md` §3(Dropdown · Radio · Toast popup 줄 · DataTable) · §8 "2026-11-07".

**I-h1 Modal 큰 판** — `Modal` `size="lg"`: 최대 520 · 안쪽 24 · 머리/본문/버튼 사이 24 · 흰 판(`background.normal`), 제목 → 설명 8 그대로(`956:3281` 헤더 묶음). `ResponsiveOverlay` `modalSize`로 PC에만. 티켓 옵션 가이드(`TicketGuides`) · 추가 · 새 옵션(`AddOptionsOverlay`) · 상세 · 수정(`OptionDetailOverlay`)에 붙였다. 예매자 주문 상세는 Q100대로 md, PC 확인 창(Popup 310)은 Q145 답 대기라 그대로.

**I-h2 Toast 자리** — `Toast.css.ts` `toastPosition`(CSS 변수 bottom · mobileBottom · shiftX)을 sonner `offset` · `mobileOffset`의 bottom과 PC 가운데(`left: calc(50% + shiftX)`)에 넣었다. 값이 없으면 sonner 기본(PC 24 · 600 이하 16)·화면 가운데 그대로라 관객 화면은 바뀌지 않는다.
- 모바일(~1023): 보이는 FAB가 있으면 bottom = 아래 24 + 56 + 16 + 안전 영역(`fabClearance.lg`) — FAB 위 16(`958:20841`). `Fab`이 `data-fab`를 달고 `useActivityMarker`로 숨은 Activity 화면을 뺀다(`Fab`이 `'use client'`가 됐다). 관객 홈 "맨 위로" FAB는 스크롤 전에 `data-fab-hidden`을 줘 토스트를 올리지 않는다.
- PC 공연 화면: `EventScopeFrame.css.ts`가 `:root:has(공연 스코프)`에 shiftX 134(사이드바 268의 절반) · bottom 48(PC `space[7]`)을 준다 — 가운데 x 854 · 아래 48(`975:8897` · `1029:5720`).

**I-h3 Dropdown ✓** — `itemIndicator` `margin-left: auto` — ✓가 항목 오른쪽 끝(안쪽 4, DS `selected=true` SPACE_BETWEEN).

**I-h4 Radio 14** — `Radio` `size: 'md' | 'sm'`(글자 Body/lg 16 · Body/md 14, 원 20 같음). `ReasonFields`(거절 · 취소 사유)가 `sm` — 줄 사이 32(원 20 + 12).

**I-h5 DataTable 모바일 칸 폭** — 칸 `mobileWidth`(~1023에서만 `--dt-col-width-m`). GUI 모바일 행은 주문자 FILL · 나머지 고정이라 고정 칸에만 준다. 발급된 티켓 티켓 96 · 체크인 100 · 상세 32, 환불 환불 금액 88 · 상태 96 · 상세 32(Figma 폭 + 칸 사이 8, 끝 칸은 4 + 8).

**🤖 판단**: ① 토스트 PC 아래 48은 공연 화면(사이드바 있는 곳)에만 — GUI Ready가 거기에만 있고, 관객 · 호스팅 공연 밖 화면은 그대로 24 ② FAB 위로 올리는 것은 DS `Fab`만 — 호스팅 홈 · 호스트 홈의 하단 고정 버튼(`fabBottom`, Button)은 토스트 근거 화면이 없어 그대로 ③ 표는 자동 배치 그대로 두고 `mobileWidth`는 폭 값만 — 내용이 더 길면(발급된 티켓 "선물 받음" 칩, Q110 — GUI에 없음) 칸이 늘어나고 주문자 칸이 줄어든다. 고정 배치로 자르면 칩이 잘려서 ④ 주문 탭 모바일 칸은 전수조사에서 "같음"이라 `mobileWidth`를 주지 않았다 ⑤ 새 Figma 코멘트 · 디자인 Q 없음(Q160~Q164 쓰지 않음) — 다르게 한 것이 없다.

**검사**: typecheck · 바꾼 파일 lint 통과. vitest related 147 통과. 스토리 테스트(Modal · Toast · Radio · Dropdown · DataTable · BottomSheet · Fab) 통과 — 새 스토리 `Modal/Large` · `Toast/AboveFab` · `Toast/HiddenFab` · `Radio/Small` · `DataTable/MobileWidth`, `Dropdown/Open`에 ✓ 자리 검사. QA `hosting-ticket` 30(HT-3 PC 모달 520 · 판매 중단 토스트 자리 검사 추가) · `hosting-guests` 35 · `checkout` 31 — 실패 0. e2e `hosting-ticket` · `hosting-guests` · `a11y` · `shell-activity` 160 통과.

**ego-browser 확인(2026-11-07, dev:mock 3111 · Storybook 6111)**: 티켓 관리 1440 — 가이드 · 옵션 상세 · 옵션 추가 모달 폭 520 · 안쪽 24 · 흰 판, 묶음 사이 24(가이드는 Figma `956:3157`과 나란히 봄). 판매 중단 토스트 1440 — 가운데 x 854 · 아래 48. 390 — 판매 재개 토스트가 FAB 위 16. 예매자 390 — 검색 기준 드롭다운 ✓ 오른쪽 끝(안쪽 4), 환불 표 주문자 124 · 88 · 96 · 32, 발급된 티켓은 "선물 받음" 칩 행 때문에 티켓 칸 125(🤖 ③). 1440 거절 사유 — 글자 14 · 줄 사이 32. Storybook Modal Large 1440(520), Toast AboveFab 390(아래 96), DataTable MobileWidth · Radio Small · Dropdown Open 390. 발견: 위 🤖 ③ 말고 없음.

## 백엔드 #942 답 반영 — 공연 상세 판매정보 문구(B60, 2026-11-07, `backend-154-saleinfo`)

근거: 이슈 #154(백엔드 #942 B60 답, 운영 승인 2026-11-07). 서버 변경 없음. 확정 문구는 legal-copy "B60 확정 문구"(출처 B60 · 백엔드 #942 · 2026-11-07).

- `SaleInfo` 세 곳: ③ 두둥티켓 "취소 후 호스트에게 연락해 환불받을 계좌를 알려주세요" → "취소할 때 입력한 환불 계좌로 호스트가 환불합니다. 환불이 늦어지면 호스트에게 연락해 주세요."(B28 확정본과 같은 문장) · 굵은 문단 끝 "무료티켓과 유료티켓은" → "무료티켓과 두둥티켓은" · 수령 안내 "마이페이지 > 내 예매내역에서" → "티켓탭에서"(`next/link` `/tickets`). 유료(PG) 항목을 뺀 처리는 그대로.
- 푸터 사업자 정보는 그대로(운영 확인 — 바뀐 값 없음, legal-copy A-3 · backend-questions B60에 한 줄). `AGREEMENT_VERSION` 그대로.
- 테스트: `SaleInfo.test.tsx`(새로 — 세 문장 · 티켓탭 링크 · v1 원문 없음) · `e2e/legal.spec.ts` "공연 상세 판매정보(A-2)" · QA `event-detail` EVT-11 단계 하나 더.

**🤖 판단**: "티켓탭" 링크는 원문에 없던 것 — 이슈가 "링크가 있다면 `/tickets`"라 해 `OrderCancelNotice`의 "공연 상세 페이지" 링크처럼 글자 링크로 붙였다(비로그인이면 `(protected)`가 로그인으로 보낸다). 되돌리기는 `<Link>`를 글자로. 링크 모양은 중개자 고지 링크(`EventDetailView.css` `textLink`)와 같은 밑줄 · 글자색 그대로.

**검사**: typecheck · 바꾼 파일 lint 통과. vitest related 8 통과. e2e `legal` · `event-detail` 62/0. QA `event-detail` 22/0(수동 1).

**ego-browser 확인(2026-11-07, dev:mock 3115 · `localhost`)**: 공연 상세 101 390 · 1440, 판매정보 펼침 — 세 문장 새 문구 · 옛 문구 없음 · 가로 넘침 없음, [티켓탭] → `/tickets`. 발견: 링크가 본문과 같은 색 · 밑줄 없음이라 링크로 안 보임 → `textLink` 밑줄 더함.

## 백엔드 #940 답 반영 — 취소된 공연 남은 주문 수(이슈 #150, Api 2.5.9, 2026-11-07, `backend-150-cancel-remaining` #157)

근거: 이슈 #150(백엔드 #940 B44 답 — Api 2.5.9 스테이징 Deploy#109). 운영은 2.5.3이라 새 필드는 zod `optional().nullable()`.

- **스키마**: `EventManageSchema`(GE-3 · PE-4 응답)에 `cancelRemainingCount: number | null` · `cancelRetryable: boolean | null`.
- **규칙**(`event-cancel.ts` `cancelRemainingState`): 둘 다 값이 있을 때만 판단 — `retry`(다시 처리 가능 + 남은 > 0) → [남은 주문 다시 처리], `contact`(불가 + 남은 > 0) → 버튼 대신 "처리하지 못한 주문 n건이 있어요. 두둥 고객센터로 문의해 주세요.", `none`(0) → 숨김, `unknown`(필드 없음 — 2.5.3, 또는 null) → 예전 동작(마스터에게 늘 보이고 이 화면 결과가 "남은 것 없음"이면 숨김).
- **훅**(`useEventCancel`): `canRetry`가 위 규칙을 따르고 `contactCount`(마스터만)를 더 돌려준다. E-11 응답 뒤 `['events', id]` 접두 무효화로 GE-3을 다시 읽는 것은 이미 하고 있었다(확인만). 다시 읽기 전 깜빡임이 없게 `setQueryData`에서 `cancelRemainingCount`를 응답 `remaining`으로 맞춘다(2.5.3 응답이면 필드를 만들지 않음).
- **화면**(`EventCancelSection`): `contactCount`가 있으면 빨간 본문 글자 안내, 결과 줄의 "[남은 주문 다시 처리]를 눌러 주세요"는 숨긴다.
- **가짜 백엔드**: `toManage`가 취소된 공연이면 남은 수(승인 대기 · 승인 주문)와 다시 처리 가능(CLOSED · CALCULATING · 정산 시나리오면 false)을 채운다. `setEventCancelScenario({ settled })`(정산 기록 흉내) — 이미 취소된 공연이라도 다시 처리 불가면 E-11 `Event_400_29`. `hostingEventSets.manageWithoutCancelRemaining`(2.5.3 모양 GE-3).

**🤖 판단**: ① 안내는 마스터에게만(버튼과 같은 대상, Q166) ② 고객센터 링크 없음 — 화면에 정해진 고객센터 주소가 없다(Q166) ③ 모양은 결과 줄과 같은 빨간 본문 글자(디자인 없음 — Q165) ④ 한쪽 필드만 오거나 null이면 서버 값을 믿지 않고 예전 동작.

**Figma 코멘트(디자인 없음, 2026-11-07)**: GUI `748:33140` 기존 공연 취소 코멘트에 답글 — "[개발 · 디자인 없음] 취소된 공연의 남은 주문 안내(이어서)".

**검사**: typecheck · 바꾼 파일 lint 통과. vitest related 2699 통과(새 — `cancelRemainingState` 7 · 훅 2.5.9 두 경우 · 2.5.3 모양 · mock GE-3 필드 · 정산 `Event_400_29`). e2e `hosting-event` 32/0(새 4 — desktop · mobile × 2). QA `hosting-event` 26/0 · 수동 1(새 HE-14).

**ego-browser 확인(2026-11-07, dev:mock 3113 · `localhost`, 남은 주문을 만들려고 커밋하지 않는 임시 환경 값으로 mock 상한 1건 · 정산 공연 지정)**: 대시보드 101 1440 — 취소 뒤 새로고침해도 [남은 주문 다시 처리](GE-3 남은 3건), 세 번 누르면 사라짐. 390 — 정산 공연이면 취소 직후부터 결과 줄 아래 고객센터 안내만(“[다시 처리]를 눌러” 줄 없음), 새로고침해도 안내만. 발견 없음.

## Design Sync #158 · #159 — 공연 리스트 검색 결과 없음 · 지난 공연(2026-11-07, `design-158-159` #162)

근거: GUI `1184:33829` 검색결과 없음(#158, 신규 화면 — Ready) · `939:34039` 예매하기(2줄)(#159, Ready). GUI 판 `2419082627685699415`(2026-11-07T13:47:29Z).

- **검색 결과 없음**(`EventListView`): 검색어나 태그가 있는데 0건이면 그림(`no-search-result` 100) + "검색된 공연이 없습니다."(headingMd2 · primary) + "다른 검색어를 입력해보세요."(bodyMd · tertiary), 위아래 40 · 그림↔문구 12 · 문구 사이 4. 아래 "이런 공연은 어때요?"(headingMd2Emphasized) + ConcertCard 격자 — `model/useRecommendedEvents`(조건 없는 GP-2 첫 페이지 앞 6개, 결과 없음일 때만 부름 — 조건 없는 목록과 같은 쿼리 키). [검색 조건 지우기]와 훅의 `clearConditions`는 GUI에 없어 뺐다(Q91 닫음). 조건 없이 0건은 예전 잠정 빈 화면 그대로.
- **지난 공연**(`src/ui` ConcertCard `ended`): 포스터 덮개 검정 40% + 이미지 80%(Figma 채움 그대로 — 흰 바탕 위에서 회색으로 바램) · 날짜 `text/tertiary` · 제목 `text/secondary`. 목록은 `displayStatus` PAST면 `ended` + `badge` DS `Chip`(tag_v2 sm · round · grey · weak) "공연종료", 가격 줄 없음(Q93 닫음). 공연홈은 지난 공연이 안 와서 그대로. 제목 2줄 말줄임은 원래 있었다.
- 매핑: Search Field · Filter Chip · Toggle · SortButton · ConcertCard · Button(round ↑) — 전부 DS, 이미 구현. `img_검색 결과 없음` → `Illustration no-search-result`. tag_v2 → `Chip`. 직접 그린 상자 · 스타일 없는 글자 0 — FIGMA-CUSTOM 새로 없음.

**🤖 판단**: ① 추천 = 조건 없는 공연임박순 앞 6개, PC는 한 줄 4장(둘째 줄이 2장만 남아서), 읽는 중 · 실패 · 0개면 묶음 숨김(Q170) ② 지난 공연 포스터 없으면 덮개만 남은 회색 상자 · 가격 줄 없음(Q171) ③ 태그만 골라도 GUI 문구 그대로, 조건 없이 0건은 예전 빈 화면(Q172) ④ 덮개 검정 40%는 의미 색이 없어 `palette.common.black` 그대로(`ConcertCard.css.ts`). 되돌리기: ① `RECOMMENDED_COUNT` · `recommendedItem` ② `EventCard`의 `price` ③ `EventListView` 빈 상태 분기.

**Figma 코멘트(디자인 없음, 2026-11-07)**: GUI `1184:33998` "[개발 · 디자인 없음] 검색결과 없음 — "이런 공연은 어때요?"에 보일 공연" · `939:34059` "[개발 · 디자인 없음] 지난 공연 카드 — 포스터가 없을 때 · 가격 줄".

**검사**: typecheck · 바꾼 파일 lint 통과. vitest related 26 통과(`useEventList` 조건 판정 테스트를 `clearConditions` 대신 `hasConditions`로). QA `events` 23/0(EVL-5 고침 · 새 EVL-11 추천 · EVL-12 지난 공연) · `home` 10/0 · 수동 1. e2e `event-list` · `home` 18/0 · `a11y` · `a11y-keyboard` 111/0. 스토리 `ConcertCard/Ended` 새로.

**ego-browser 확인(2026-11-07, dev:mock 3117 · `localhost`)**: `/events?keyword=zzzz` 390 · 1440 — 그림 · 문구 · 추천 6장(1440은 4열 6장이라 둘째 줄 2장 → PC 4장으로 고침). `/events?includePast=true` 390 · 1440 — 맨 아래 지난 공연 2장 회색 덮개 + "공연종료" 칩 · 흐린 날짜 · 제목, 가격 줄 없음. Figma `1184:33829` · `939:34039`와 나란히 봄 — 배치 · 문구 같음(mock 포스터가 없어 이미지 80% 흐림은 스토리 테스트 `ConcertCard/Ended`로 확인).

## Design Sync #160 · #161 — 예매자 관리 선물 티켓 상태 · 입장 취소 완료(2026-11-07, `design-160-161` #163)

근거: GUI Ready(판 `2419082627685699415`, 2026-11-07T13:47:29Z) — #160 발급된 티켓_선물 티켓 `1182:9618`(모바일) · `1182:9802`(1440), 티켓 상세_선물 대기 `1182:10057` · `1182:10514`, 선물 받음 `1182:10284` · `1182:10899`. #161 입장 취소 완료 `1228:10719`(1440, Ready) · `1228:10669`(모바일, Ready 섹션 `1060:20302` 안 — 근거). #134 · #137에서 디자인 없이 붙인 선물 칩 · 소유자 줄(🤖 Q110)을 GUI대로 바꿨다.

- **표**(`IssuedTicketsTab`): 티켓 이름 옆 선물 아이콘 16(간격 4 — `1182:9780`), 선물 대기 행은 [입장 처리] 대신 입장 전 칩(이미 그랬다 — GUI와 같음).
- **아이콘**(`GiftIcon.tsx` — 옛 `GiftChip.tsx`): DS `ic_gift_waiting`(회색) · `ic_gift_done`(진한 색 · 체크). 두 DS 아이콘이 `src/ui/icons`에 없어(DS 11-07 판에서 새로 공개 — 이 세션은 `src/ui`를 건드리지 않는다) DS `gift` filled 24를 16으로 줄여 색(text tertiary / text primary)으로만 나눴다(Q174). 글자가 없어 `role="img"` + `aria-label`("선물 대기" · "선물 받음") — 테스트는 `aria-label`을 본다.
- **상세**(`IssuedTicketDetailOverlay`): 제목 결제 칩 뒤 선물 아이콘(간격 8 — `1195:10672`). 선물이 있으면 "주문자" 대신 "선물한 사람"(= `buyerName` — 백엔드 G-1 `giftBlocker`가 소유자 = 원 주문자일 때만 선물을 만든다), 선물 받음이면 발급 일시 뒤 "받는 분"(`ownerName`) · "받는 분 연락처"(`ownerPhone`). 선물 대기 하단은 "받는 분이 선물을 수락하면 입장 처리할 수 있어요."(GUI 문구 — `GIFT_PENDING_CHECK_IN_MESSAGE`를 바꿈) + 비활성 [입장 처리](간격 24). 공연이 OPEN · 정산중이 아닌 안내(`blockMessage`)는 예전처럼 글자만.
- **주문 상세 발급 티켓 카드**(`OrderInfo`): 예전 Q110 칩 자리를 같은 아이콘으로(🤖 아래).
- **입장 취소 완료(#161)**: 문구 "입장 처리를 취소했어요."와 토스트 자리(#153 DS — PC 본문 가운데 · 모바일 좌우 16)는 이미 같았다. 다른 것은 하나 — GUI는 티켓 상세가 닫힌 목록 위에 토스트인데 코드는 상세가 열린 채였다 → 성공하면 `closeTicket()` 뒤 토스트(실패면 확인 창 계약대로 열린 채).
- 그리지 않은 것: 선물 대기의 "받는 분 · 받는 분 연락처"(링크 방식 DEC-022 — 수락 전엔 받는 사람이 서버에 없다, Q173) · 선물 받음의 "수락 일시"(GI-2에 값 없음 — B66, Backend #949).

**🤖 판단**: ① Q173 — 선물 대기는 받는 분 두 줄을 빼고 선물한 사람 · 주문 번호 · 발급 일시까지(되돌리기: 디자인이 "수락 전" 같은 표시를 정하면 그 줄만 더한다) ② Q174 — DS 아이콘 대신 `gift` filled를 색으로만(그림 안 점 셋 · 체크가 없다. 되돌리기: DS 아이콘이 들어오면 `GiftIcon.tsx`의 아이콘 이름과 `GiftIcon.css.ts` 크기 줄임만 바꾼다) ③ 주문 상세 발급 티켓 카드의 선물 표시도 같은 아이콘으로 — 그 화면 GUI에는 선물 자리가 없지만 같은 상태를 두 모양으로 보이지 않게(되돌리기: `OrderInfo`의 `GiftIcon` 한 줄) ④ 선물 받음 상세의 "입장 일시"(입장 완료일 때)는 받는 분 줄들 뒤 — GUI에 입장 완료 + 선물 받음 판이 없다.

**Figma 코멘트(디자인 없음, 2026-11-07)**: `1195:10680`(선물 대기 상세 티켓 정보 — "[개발 · 디자인 없음] 선물 대기 티켓 상세 — "받는 분 · 받는 분 연락처" 줄") · `1195:10710`(선물 받음 상세 티켓 정보 — "[개발 · 디자인 없음] 선물 받음 티켓 상세 — "수락 일시" 줄").

**백엔드**: Backend #949(B66 — GI-2 `giftAcceptedAt` 요청 + 선물한 사람 = 주문자 확인).

**검사**: typecheck · 바꾼 파일 lint 통과. vitest related 104/0. e2e `hosting-guests` 26/0. QA `hosting-guests` 35/0(HG-7 입장 취소 뒤 상세 닫힘 · HG-16 주문 상세 아이콘 · HG-17 선물 표 · 상세 다시 씀), `integration` 8/0(REG-2 선택자).

**ego-browser 확인(2026-11-07, dev:mock 3119 · `localhost`, 선물 대기는 커밋하지 않은 임시 mock 수정)**: 예매자 관리 발급된 티켓 1440 · 390 — 표 아이콘 · 대기 행 입장 전 칩, 선물 대기 상세(선물한 사람 · 안내 + 비활성 버튼), 선물 받음 상세(받는 분 · 받는 분 연락처), 입장 취소 → 토스트. 발견: 입장 취소 뒤 상세가 열린 채(GUI는 닫힘) → 고침. 모바일 토스트가 Figma보다 34 낮은 것은 Figma 프레임의 홈 표시줄 영역이라 그대로.

## GUI 반영 — 주문내역 · 주문상세 · 관심 호스트(Ready 2026-11-07, `p9-gui-orders` #165)

근거: GUI Ready for dev(2026-11-07, 페이지 `331:9383` ↳알림창, 주문 상세, 모바일 390) `1047:32381` 주문내역 · `1175:19046` 주문내역 - 상세내역 · `1175:19358` 상세내역(선물) · `1175:19628` 승인거절 · `1175:20346` 관심호스트. GUI 판 `2419089267708529753`(2026-11-07T14:10:21Z). Design Sync 이슈 없음(관제탑이 Ready 목록 대조로 찾음). PC 프레임은 없어 PC는 와이어 때 가운데 열 그대로. 지금 동작(#105~#151 — 취소 시트 · 환불 계좌 · B18 · B28 · B42 문구 · 마케팅 설정)은 그대로 두고 모양만.

- **주문내역**(`OrdersView`): 정렬 고정 라벨 "최근주문순" → **"최신순"**(DS SortButton, Label/md · ⌄ 없음 — 공연 리스트와 같게). 카드 = 공용 `OrderSummaryCard`(새, `ui/OrderParts`): 날짜 Body/md · [상세내역 ›] Label/md + chevron 12 · DS `example poster` mobile 94×133(모서리 4) · 공연 이름 Heading/md-emphasized · 티켓 · 수량 Body/md `text/secondary-label` · 금액 Heading/md-emphasized · 상태 칩 `tag_v2` small **round**. 카드 여백 위 12 · 아래 16 · 좌우 24(+ 구분선 묶음 4). **포스터 배지(D-n · 공연 종료) 뺌** — GUI에 없다(와이어에만 있던 것). 쓰는 곳이 없어 `orderPosterBadge`(model) 지움.
- **주문상세**(`OrderDetailView` · `ui/OrderDetail*`): 머리 줄 DS `list` First "주문상세" + 주문 일시(값만 `text/secondary-label` — gui override) · 요약 카드(주문내역과 같은 카드, "공연 일시" 줄 뺌, 공연 이름 → 공연 상세) · 승인거절사유(First — 오른쪽 사유 Label/md 브랜드 색, 아래 설명 Label/md + DS Button primary 2(`tonal`) Large 아이콘만 말풍선 = 호스트 문의, 아래 선) · 옵션 적용(라벨 "옵션 적용", second-radio 체크는 읽기 전용 `Checkbox` checked disabled) · 예매정보 아코디언 **첫 장만 펼침**(와이어 때 모두 펼침) · 옵션 답 회색 판(질문 Label/md-emphasized `text/secondary-label` + 추가금 "(+1,000원)" 브랜드 색 · 설명 Label/md `text/tertiary-label` · 답 = 읽기 전용 `input Field` · 답 사이 선) · 티켓상태는 칩 대신 글자(선물 중이면 "승인완료(선물중)") · 결제정보 순서 입금자명 → 입금은행 → 결제계좌[복사] → 예금주 → 결제방식, 머리 줄 입금자명 안내 뺌 · 예매번호 값 글자 크기를 다른 값과 같게(Label/md) · 맨 위로(공연 리스트 `ScrollTopButton` 재사용 — gui `1175:19825`).
- **관심 호스트**(`FollowingHostsView`): 상태 필터 드롭다운 → 고정 라벨 **"최신공연순"**(GUI가 정렬 버튼으로 바꿈 — 훅의 `status`는 그대로 둬 되돌리기 쉽다). 행: DS Avatar 60 + 오른쪽 아래 ♥(`ic_favorite` filled 24, `brand/accent` — 그림 24 · 누르는 칸 44 = 관심 해제 버튼) · 호스트명 Heading/md2-emphasized · 대표 공연 Heading/sm · 오른쪽 `tag_v2` small round 배지(D-n violet weak · D-day violet fill · 공연종료 grey weak). 행 여백 위아래 16 · 좌우 24 · 간격 16.
- 매핑: Top app bar(셸) · SortButton · list(InfoRow · Accordion) · example poster · tag_v2(Chip) · input Field(Input) · Button(primary 2 · round) · Avatar · ic_favorite · ic_chevron-right — 전부 Figma DS. 로컬 `Check Button`(객관식 [예][아니오])은 데이터가 없어 그리지 않음(Q177). 직접 그린 상자 2(옵션 판 `1175:19185` 채움 `surface/container` · 거절 설명 `1175:19927` 아래 선) → `OrderDetail.css.ts`. 스타일 없는 글자 0 — FIGMA-CUSTOM 새로 없음.

**🤖 판단**(디자인 Q176~Q180, 서버 B67 · B68): ① GUI에 없는 동작(취소 시트 · 환불 계좌 · 예매취소 안내 A-8 · 선물 안내 · [호스트 문의] · [목록] · "환불 대기" 보조 칩)은 그대로, [주문취소]는 머리 줄이 "주문상세 + 일시"가 되어 아래 버튼 묶음 맨 위로(Q176) ② 옵션 답은 종류를 몰라 모두 읽기 전용 입력칸, 선물메모 줄은 O-3에 메모가 없어 그리지 않음(Q177 · B67) ③ 거절 사유 기타는 오른쪽 "기타" + 아래에 호스트 글, 사유 이름 띄어쓰기는 호스트 화면과 같게(Q178) ④ 입금은행 줄 남김 · 입금자명 안내 뺌 · 금액 "18,000원" 붙임(Q179) ⑤ 관심 호스트 필터 뺌 · 공연 중 배지 violet fill · plan P9 완료 기준 V "status 3값 표시"는 GUI로 바뀜(Q180 · B68) ⑥ SortButton ⌄는 그리지 않음(design-system §3 — 누를 것이 없다) ⑦ 승인대기 GUI의 티켓번호 · 티켓상태 줄은 서버에 없어 그리지 않음(Q15 그대로) ⑧ 토큰 반올림: 정렬 줄 위아래 10 → 12.

**Figma 코멘트(디자인 없음, 2026-11-07)**: GUI `1047:32431` 주문 카드(상태 칩 종류 · 환불 진행 칩 · 정렬 버튼 · PC) · `1175:19180` 주문상세 동작 자리(+ 답글: 승인대기 티켓 줄) · `1175:19185` 옵션 답 모양 · `1175:19207` 결제정보(입금은행 · 안내 · 띄어쓰기) · `1175:19650` 승인거절사유 다른 사유 · `1175:20350` 관심호스트 정렬 · 필터 · 공연 중. 디자이너 코멘트 `1998950723`(`1175:19358` "선물줄때 받는 사람 입력시 여기 나타남")에 선물메모 답글.

**범위 밖**: 주문상세 Top app bar 제목이 GUI는 공연 이름("콘서트 제목"), 지금은 "주문상세" — 헤더 제목은 셸(`features/shared/routes`) 몫이라 그대로. 아카이빙(`/mypage/archive`)은 Ready 없음 — 와이어 그대로.

**검사**: typecheck · 바꾼 파일 lint 통과. vitest related 32 통과(`sortLabel` "최신순"). QA `mypage` 37/0(MY-4 · MY-6 · MY-14 · MY-17 고침). e2e `mypage` · `a11y` · `a11y-keyboard` · `legacy-urls` · `legal` · `checkout` · `notifications` 230/0(건너뜀 38).

**ego-browser 확인(2026-11-07, dev:mock 3121 · `localhost`)**: `/orders` · `/orders/<승인대기 옵션 주문>` · 선물 대기 주문 · 입금 미확인 거절 주문 · `/mypage/following` 390 · 1440. 발견: 티켓 · 수량 두 줄이 한 줄로 붙음(Txt가 inline) → 세로 Flex로 고침. 주문 일시 · "입금 미확인" 값이 노드라 InfoRow 글자 모양을 못 받음(브랜드 색 · 큰 글자) → Txt로 색 · 크기 지정. 예매번호 값도 같은 이유로 커 보여 같이 고침.

## 디자인 시스템 11-07 판 반영 — 선물 아이콘(2026-11-07, `ds-sync-1107` #166)

근거: 디자인 시스템 판 `2416898429564738752`(11-01T15:47Z) → `2419085329203428681`(11-07T13:35Z), `Design: 디자인 시스템` 이슈 없음(관제탑이 판 비교로 찾음). `ds_diff.py` — 바뀐 것은 아이콘뿐(design-system §8 "2026-11-07 — … `ds-sync-1107`"). 쓰는 곳은 GUI 파일 지금 판(`2419089267708529753`, 11-07T14:18Z)을 REST로 훑었다.

- **반영**: ic_v2 새 세트 `ic_gift_waiting` · `ic_gift_done` filled 24 → `src/ui/icons/svg/gift-waiting-filled-24.svg` · `gift-done-filled-24.svg`, `registry.ts` 다시 생성(87개 60종, 둘 다 단색 → `currentColor`). `GiftIcon`(예매자 관리 표 · 상세 · 주문 상세 발급 티켓 카드)이 `gift` filled 대신 상태별 DS 아이콘을 쓴다 — 크기 16 · 색(대기 text tertiary · 받음 text primary)은 그대로, FIGMA-CUSTOM 주석 지움. Q174 닫음. 스토리 `Icon/AddedIn20261107`(24 · 16, play로 4개 · viewBox 확인). `src/ui/icons/README.md` 절차에 두 노드를 더함.
- **반영 대기**: `ic_add host` · `ic_add concert` outline 24 — 이번 GUI 판에서 Ready가 된 햄버거 드로어(`1047:19428` · `1174:15071`)만 쓰는데 관객 셸 드로어는 "와이어로 구현됨"(Q131). gui-screens §0 관객 셸 줄에 Ready가 된 것을 적어 둠.
- **PR 직전 다시 본 판**(`2419099227210134517`, 14:23Z): `tag_v2` small 좌우 10 → 8(`Space/2`), large 패딩이 변수로(숫자 그대로). 코드 `Chip`은 2026-10-31부터 8이라 모양은 그대로 — `Chip.css.ts` TODO · 주석과 design-system §7 TODO를 닫음. 기준 판을 14:23Z로 올림.
- **코드 영향 없음**: `ic_gift` filled 채움이 변수에 묶임(코드는 이미 `currentColor`) · Icons 페이지의 컴포넌트 아닌 프레임 4개 삭제.
- **확인 못 함**: 변수 값 — REST 403, Desktop Bridge 연결 없음. 텍스트 스타일 29개는 REST 노드로 두 판 값을 대조해 같음.

**🤖 판단**: ① `ic_add *`는 SVG만 넣으면 끝나는 일이지만 분기 규칙(사용자 결정 2026-11-01 — `GUI 구현됨` 화면이 쓸 때만 반영)대로 반영 대기(되돌리기: README 절차로 `805:1168` · `805:1183`을 내보내 `black`을 `#141413`으로 맞추고 `generate.mjs`) ② GUI 인스턴스가 24 원본을 16으로 줄여 쓰므로 코드도 24 그림을 CSS 16으로 그린다(16 변형을 따로 만들지 않음).

**검사**: typecheck · 바꾼 파일 lint · prettier 통과. vitest related 257/0, 스토리 `Icon.stories` 6/0. QA `hosting-guests` 35/0 · 수동 1(빌드가 webServer 240초를 넘겨 한 번 시간 초과 — 같은 env로 따로 빌드한 뒤 `E2E_SKIP_BUILD=1`). e2e `hosting-guests` · `a11y` 131/0.

**ego-browser 확인(2026-11-07, Storybook 6125 · `localhost`)**: `Icon/AddedIn20261107` 390 · 1440 — 대기 회색 상자 + 점 셋 · 받음 검정 상자 + 체크, 24 · 16 모두 DS PNG(`811:32` · `811:68`)와 같음. `Icon/Gallery` 1440 — svg 87개. QA 캡처 `HG-17` 모바일과 GUI `1182:9618` 나란히 — 표 티켓 칸 아이콘 모양 · 색 같음.

## GUI 반영 — 로그인 · 햄버거 드로어(Ready 2026-11-07, `shell-login-gui` #169)

근거: GUI Ready for dev(페이지 `331:9383` ↳알림창, 주문 상세, 모바일 390) `1175:16950` 로그인 · `1047:19428` 햄버거바 - 로그인 · `1174:15071` 햄버거바 - 미로그인. GUI 판 `2419107657661780989`(2026-11-07T14:52:25Z — 관제탑이 준 13:47Z 판 뒤에 한 번 더 바뀜, Ready 목록 141줄). 로그인 상태 드로어 `1047:19428`(전수조사 I-a3 · Q131의 "초안")도 이 판에서 Ready라 둘 다 반영했다. Design Sync 이슈 없음. 동의 칸(Q42) · 카카오 흐름 · 세션 만료 · 콜백 · 약관 문구는 그대로.

- **로그인**(`LoginView`): 와이어 말풍선(`TooltipBubble`)을 빼고 GUI 묶음 — DS `img_login`(285×273 원본을 170으로, GUI 인스턴스 크기) · 안내 "두둥에 로그인하고 다양한 공연을 즐겨보세요!"(Label/md `text/secondary-label`) · DS Button **Primary** Large "카카오 로그인하기"(폭 254 — 채움 override는 Primary 색 그대로, 좌우 70 override는 폭으로), 간격 24. 묶음은 가운데보다 위(GUI 헤더 아래 150 · 아래 299) — 남는 높이를 위 1 : 아래 2로 나눠 비율을 지킨다(`::before` · `::after`). 버튼 문구가 바뀌어 e2e 6개 · QA 4개 선택자만 고침.
- **드로어**(`ShellDrawer` — 관객 · 호스팅이 같은 본문): `Drawer`에 `variant="menu"`(GUI 여백 — ✕ · 벨이 가장자리에서 24, 본문 좌우 24 · 위 0, 머리 줄 56으로 아바타가 GUI와 같은 높이). 프로필 줄 위아래 12 · 아바타 60 ↔ 글자 22 · 이름 Label/lg-emphasized · 이메일 Label/sm · 연필 배지 20(연필 14, 아바타 오른쪽 끝에서 4 밖). 미로그인 "로그인 ›"(간격 8). 메뉴 세 줄(주문내역 · 관심 호스트 · **지난 관람 아카이빙** — 미로그인도 셋, 모두 로그인으로) 아이콘 24 + 8 + 글자 16 · 500 · 간격 16. 구분선은 8 높이 묶음(위아래 4). "공연 둘러보기 ↗" · "**호스팅 센터** ↗"(Heading/md-emphasized + `diagonal`). 호스트 줄 아바타 60 · 이름 Label/sm 두 줄 가운데 · 간격 16 · 위아래 8, 0개면 회색 칸(높이 60 · 모서리 12 · `background/grey` · Label/md `text/tertiary-label` "아직 두둥에서 호스트가 없어요"). 새 호스트 · 새 공연 만들기(새 DS 아이콘 `add-host` · `add-concert`, 두 칸 사이 43). 공지사항(`settings`) · 로그아웃.
- **아이콘**: DS `ic_add host`(`805:1168`) · `ic_add concert`(`805:1183`) outline 24 — `src/ui/icons/README.md` 절차(REST SVG → `black`을 `#141413`으로 → `generate.mjs`, #166 선물 아이콘 둘과 함께 89개 62종). ds-sync-1107(#166)이 "반영 대기"로 남긴 것.
- **"서비스 업데이트 노트" → "공지사항"**(디자이너 답 2026-11-07, Q88 닫음): `SHELL_NOTICES_LABEL` 하나 — 드로어 · PC 아바타 메뉴 모두. e2e `shell-activity` · QA `shell` · `notices` 기대값.
- 매핑: Top app bar(→ `Drawer` 머리 줄 — 코드에만 있는 부품, GUI 여백으로 변형 추가) · Avatar 60 · ic 10종 · Button(Primary Large) · img_login — 전부 Figma DS. 직접 그린 상자: 연필 배지(`1047:31894`) · 빈 호스트 칸(`1175:15425`) → `ShellDrawer.css.ts`, Buy me a coffee(`1175:15449`)는 그리지 않음. 스타일 없는 글자 8(메뉴 글자) → `labelLg` + 굵기 500(FIGMA-CUSTOM 주석).

**🤖 판단**(디자인 Q181~Q184): ① Buy me a coffee · AD 칸은 그리지 않음 — 후원 주소 없음 · 광고 사용자 대기(Q181) ② 미로그인 프레임의 로그아웃 · 빨간 점 벨은 그리지 않음(Q182) ③ 세션 만료는 GUI 배치에 안내 문구만 바꿈, 카카오 실패 안내는 버튼 아래 그대로(Q183) ④ 드로어만 GUI 구성(티켓 줄 뺌 · 라벨 · 아이콘 · 빈 문구), PC 아바타 메뉴(DS `My`)는 그대로 — 근거가 다르다. 호스팅 드로어도 같은 본문이라 티켓 줄이 빠진다(Q184) ⑤ "공연 준비 ↗" 옆 말풍선은 GUI에서 빠져 지움 — 모델 `startHint`는 남김(되돌리기 쉽게) ⑥ 머리 줄 높이 56 · 아바타 위치는 GUI 프레임(상태 표시줄 포함)에서 본문이 Top app bar 아래 끝보다 9 위에서 시작하는 것을 맞춘 값 ⑦ `src/ui`는 아이콘 둘 + `Drawer` `menu` 변형(스토리 `MenuVariant`)만 — 기본값은 그대로라 호스팅 공연 메뉴 드로어(`EventScopeNav`)는 바뀌지 않는다.

**Figma 코멘트(2026-11-07-impl)**: `1175:15449`("[개발 · 디자인 없음] 햄버거 메뉴 "Buy me a coffee" 배너") · `1174:15132`("[개발 · 디자인 없음] 미로그인 메뉴의 "로그아웃" · 알림 빨간 점") · `1175:16956`("[개발 · 디자인 없음] 로그인 — 로그인이 만료됐을 때 · 로그인 실패했을 때") · `1047:31799`("[개발 · 디자인 없음] 햄버거 메뉴 항목 글자 스타일").

**범위 밖**: 로그인 화면 PC(1440) 프레임 없음 — 같은 묶음을 가운데에. 관객 로고 헤더 · PC 상단 바는 와이어 그대로(GUI 로그인 프레임의 헤더 `Title` 로컬 컴포넌트는 지금 로고 헤더와 같은 구성).

## Figma 동일화 M-3 — 관객 화면 값(2026-11-08, `fm-audience` #170)

근거: `figma-deviations-2026-11-07.md` §3-4 U3 · U14(판정 맞춤 — 값 그대로), GUI 판 `2419107657661780989`(11-07T14:52Z). `figma_nodes.py ready --contains`로 `759:22391` · `908:3276` 모두 Ready 안 — 근거 그대로.

- **U3 공연홈 히어로 바탕**: 원시 색 `blue300` #5B8FF5 → Figma `759:22587` "Rectangle 14930" 값 #5B85FF(변수 없음) 그대로. 600 이상에서 그림 양옆을 채우는 색도 같은 값이라 그림 가장자리와 이어진다. 넓은 화면 배치는 여전히 디자인 없음(Figma 코멘트 `1989724411` 열어 둠).
- **U14 티켓탭 공지 바**: `surface.inverseHover`(Neutral 700 #232220) → Figma #202020(공지 바 `939:29784` 외 13곳 모두 같은 직접 값). **이웃 카드 #DDDCDA는 고치지 않음** — REST로 다시 보니 `908:11562` 등 10곳이 변수에 묶여 있고 값이 Neutral 200 = 코드 `interaction.disabled`와 같다(분류표의 "직접 값"은 공지 바에만 맞음 — 분류표 줄을 바로잡음).
- 토큰은 더하지 않았다 — 화면 css 상수(`HERO_BG` · `NOTICE_BG`) + `FIGMA-CUSTOM:` "Figma대로". design-system §1 "화면이 직접 값을 쓰는 곳" 표, 2단계 후보.
- 추가 줄 점검: §3-4에서 맞춤은 U3 · U14뿐. §3-1 · §3-2 맞춤 줄도 모두 §4 작업 줄(`fm-ds-overlays` · `fm-ds-components`)에 들어가 있다(A25는 진행 중) — 이 세션이 더 고칠 줄 없음.

**Figma 코멘트**: `1989724411`(공연홈 히어로 — 넓은 화면, "Blue 300으로 채움")에 "[개발 · 고침 2026-11-08] Figma대로 맞췄습니다" 답글(`1998987956`). 공지 바 색에 걸린 개발 코멘트는 없다.

**검사**: typecheck · 바꾼 파일 lint 통과, vitest related 해당 없음. QA `home` · `tickets`, e2e `home` · `tickets` — PR 본문.

**ego-browser 확인(2026-11-08, dev:mock 3135 · `localhost`)**: `/` 390 · 1440 — 히어로 판 계산 색 rgb(91,133,255), 1440에서 양옆 바탕과 그림 가장자리가 이어짐. `/tickets`(로그인 mock) 390 · 1440 — 공지 바 rgb(32,32,32), Figma `939:29784` 내보내기와 나란히 봐 같음. 발견 · 처리 없음.

## Figma 동일화 M-2 — DS 컴포넌트 기본값 · R1a · R1b(2026-11-08, `fm-ds-components` #171)

근거: [`figma-deviations-2026-11-07.md`](./figma-deviations-2026-11-07.md) §3-2 · §3-3 · §4 `fm-ds-components` 줄. 근거 프레임(`712:1646` · `745:32726` · `727:23210` · `767:50048` · `748:33451` 등 17장)이 지금 GUI 파일에서 모두 Ready인지 `figma_nodes.py ready`로 다시 확인. 값은 DS 메인(REST) **과 Ready 화면 인스턴스(REST)를 같이** 쟀다.

- **고침(값 그대로 — 새 토큰 없음)**: A4 Header ▾ 원 16 → 12 · A5 Toggle 손잡이 19.5 / 2.25 · A7 primary 2 medium 글자만 45h · A9 medium 아이콘 + 글자 5 · A10 SearchField 아이콘 20 · A11 SalesCard 판매 전 47 / 56 · A12 Schedule 현재 일정 아래 64 · A13 체크 ↔ 글자 가운데 · A14 주간 줄 9 · 제목–날짜 3 · 패널 주간 줄 아래 19 · A15 StatCard PC 20 · A16 도넛 줄 위 20 · A17 TopBar 오른쪽 20 · 아바타 ▾(10 · 0, 끝 24) · A18 My 20 · 22 · 14 · A22 Spinner 바탕 0.3 · A23 Radio 채움 없음 · A27 포스터 163/230 · O23 태그 칸 · 줄 10. 표는 design-system §4-3.
- **R1a · R1b(사용자 결정 2026-11-07 "화면대로")**: `Button round`(원 34 · 아이콘 24) → 대시보드 연필(`EventDashboardView.tsx`), `Fab tone="brand"`(보라 Primary) → 티켓 목록 FAB(`TicketListView.tsx`). 두 곳 `FIGMA-CUSTOM:` 주석을 "Figma대로"로 고침. 2단계 후보(분류표 §5-1)에 이미 있음.
- **design-system.md**: §3 Button · Top bar_Host · My 문구, §4-2 "Figma와 다르게 한 것"(Tabs 44/48 · dropdown item 36 · 칩 모서리 8 · Header 40 · Toggle 색은 지금 같음, 간격 10 되돌림), 새 §4-3 표.

**🤖 판단**: ① **A1(`tag_v2` border 40%) · A24(Badge 숫자 #FFFFFF)는 고치지 않음** — DS 메인 값은 분류표대로지만 Ready 화면 인스턴스가 모두 옛 값(테두리 100% — `767:50048` · `975:10756` · `1182:10899` · `1029:7706`, Badge 숫자 #F7F7F6 — `669:2350` · `712:1646`)이다. 목표가 "Ready 화면과 100% 동일"이고 R1(화면이 이긴다)이라 화면대로 두고, DS에 확인 요청 코멘트(`693:761` · `198:1638`). 디자이너가 화면 파일에서 라이브러리 업데이트를 받으면 바꾼다(되돌리기: 한 줄씩 — `Chip.css.ts` border `color-mix(… 40%)`, `Badge.css.ts` `palette.common.white`). ② A14의 패널 위아래 28은 H2(M-4 `fm-hosting`) 몫이라 19만 고침. ③ A22 Spinner는 Ready 화면에 인스턴스가 없어(분류표가 든 `971:21949`에 Spinner 없음) DS 값 0.3대로. ④ A17 Figma 닉네임 글자 상자가 50 고정폭이라 ▾ 앞에 빈 틈이 보이는데, 코드는 닉네임 길이가 바뀌므로 내용 폭 + 간격 0.

**Figma 코멘트(2026-11-08)**: 답글 `1989708671`(연필) · `1989715585`(FAB) "[개발 · 고침 2026-11-08] Figma대로 맞췄습니다", DS 확인 요청 새 코멘트 `693:761`(border 40% ↔ Ready 100%) · `198:1638`(Badge 숫자 색).

**검사**: typecheck · 바꾼 파일 lint · vitest related(스토리 포함) 통과 — 스토리 기대값 고침(ConcertCard 230), 새 스토리 `Button/TonalMedium` · `Button/Round` · `Fab/Brand`. QA `hosting-event` 26/0 · `hosting-ticket` 30/0 · `hosting-guests` 35/0 · `shell` 18/0 · `events` 23/0. e2e `shell` · `hosting-event` · `hosting-ticket` · `hosting-guests` · `hosting` · `home` · `event-list` · `host-home` 186/0.

## Figma 동일화 M-1 — 공용 오버레이(2026-11-08, `fm-ds-overlays` #172)

**범위**: `figma-deviations-2026-11-07.md` §4 `fm-ds-overlays` — O1~O11 · O13~O17 · O19 · O20 · O22 · O24 · R1c~R1f · A19 · A21(판정 칸 "→ 고침(#172)"). 확인 필요 O12 · O21 · O25는 그대로. Ready 재확인(GUI `2419107657661780989`): 근거 41프레임 Ready 그대로, 태그 패널 `759:11869` Ready 밖.

**한 것**
- 공용 부품: `BottomSheet` `variant`(default · flat · raised) · `titleSize` · `descriptionStyle` · `showClose` · `headerStart`, `Modal` md 기본값 흰 판 · 24 · 사이 24 + 같은 prop, `ResponsiveOverlay` 전달, `Popup` `size` · `variant="summary"`, `openConfirm` `popupSize` · responsive 시트 `raised`, `DropdownMenu` · `Dropdown` 면 = 새 `dropdownSurface`(메뉴 항목 28h), `Toast` `tone` · `position`, `InfoRow` `valueEmphasized` · `total`, `EmptyState` `actionGap`, 새 `theme/overlay-text`(.ts · .css.ts). 값은 design-system §8 그 절.
- 화면: 예매자 주문 · 사유 · 표 거절 · 발급 티켓 상세(flat · 18 · Body/md), 입장 취소 확인 PC 480 / 티켓 옵션 가이드 · 추가 · 상세(flat, 설명 caption, [✎ 수정] 머리 줄, 목록 → 버튼 8), 티켓 · 옵션 확인 창 PC 520, 티켓 없음 18 / 선물 시트 3 + 랜딩 확인 2(raised), 링크 복사 성공 토스트 / 체크아웃 결제정보 안내 굵게 · 총액 `total` · 입금 확인 창 summary + 흰 카드 둘(카드 → 두둥 확인 체크 16).
- `FIGMA-CUSTOM:` 주석을 "→ DS"에서 "Figma대로 …(2026-11-08 fm-ds-overlays O…)"로 고침(주문 상세 · 옵션 시트 · 선물 시트 3 · 거절 확인 · 입금 확인 요약).
- QA 선택자: HT-6 [수정]을 `dialog` 안에서(머리 줄로 옮김), CHK-4 [취소] → ✕(단계 문구 · basis 같이).

**결정(🤖 Claude 판단)**
- 시트는 기본값을 바꾸지 않고 `variant`로 — 범위 밖 시트(공연 상세 티켓 시트 · 연락처 · 가입 · 마이페이지 주문 · 공연 스코프 메뉴)는 옛 모양. 되돌리기: 호출의 `variant`/`sheetVariant`.
- Modal md 기본값은 분류표대로 바꿈 — md를 쓰는 다른 PC 모달도 흰 판 · 24. 되돌리기: `Modal.css.ts` `contentMedium`.
- raised 시트 위 여백 16(Figma 4장 중 3장. 선물하기 시트만 24), ✕ 없는 막대 시트는 화면 읽기용 숨은 [닫기].
- 입금 확인 창 [취소] → ✕(Figma 버튼 하나), 카드 안 결제정보 안내 12/600 → `Label/sm` 12/500(600 프리셋 없음).
- 성공 토스트 위 93 = 머리 64 + 29(Figma 140 − 상태 바 47), 600 이하 sonner 꽉 채움 규칙을 더 구체적인 선택자로 덮음.

**Figma 코멘트(답글 — `--date 2026-11-08-fix`)**: `[개발 · 고침 2026-11-08]` `1991107716` · `1989715589` · `1989731045` · `1989727899` · `1989731046` · `1989731049` · `1989720505` · `1998893130`, `[개발 · 정정 2026-11-08]` `1989724388`(태그 패널 "그림자 없음" 바로잡음 — Ready 밖이라 미수정).

**검사**: typecheck · lint · prettier, vitest related 274/0, test:stories(오버레이 8부품) 53/0, QA hosting-guests 35/0 · hosting-ticket 30/0 · gift 14/0 · tickets 20/0 · checkout 33/0, e2e 9 spec 278/0.

**ego-browser 확인(2026-11-08, dev:mock 3131 · Storybook 6131)**: 예매자 주문 상세 시트 390 · 모달 1440, 거절 사유 시트 390, 티켓 ⋮ 메뉴 · 옵션 상세 · 옵션 추가 390, 판매 중단 확인 1440(520), 티켓 없음 390, 체크아웃 입금 확인 창 390, Storybook `BottomSheet/Raised` · `Toast/Success` 390 — 성공 토스트가 600 이하에서 꽉 차고 16 밀린 것을 찾아 고침(중심 x 195 · 위 93 확인).

**추가(관제탑 — 사용자 결정 2026-11-08)**: O21 태그 패널 상자를 Ready 밖이어도 Figma대로 — `floatingSurface`(Popover — 태그 패널만 씀) 테두리 `surface/default-border` · 모서리 8, 그림자 drop 그대로. 분류표 O21 판정 "맞춤(사용자 결정 11-08)". QA `events` · e2e `event-list` 확인.

**남은 것**: O12 · O25(확인 필요), 모달 폭 Q100(주문 상세 390/432/480 · 발급 티켓 상세 Figma 390).

## Figma 동일화 M-4 — 호스팅 화면 값(2026-11-08, `fm-hosting` #174)

**범위**: `figma-deviations-2026-11-07.md` §3-5 H1 · H2 · H17(판정 칸 "→ 고침 #174"). §3-5의 다른 줄은 유지 · 확인 필요라 그대로 — "맞춤"인데 작업 줄에 없는 호스팅 줄은 없었다. Ready 재확인(GUI `2419132496024248333`, 14:52Z): `669:2787` · `727:23088` · `745:32167` · `727:23210` · `712:1646` · `748:33451` · `748:34006` · `980:24267` 모두 Ready.

**재는 법**: Figma 노드 트리(REST — 좌표 · 패딩 · 간격)와 dev:mock 화면의 DOM 좌표를 같은 폭(390 · 1440)으로 나란히 잼. 분류표에 적힌 값 말고도 같은 Ready 프레임에서 어긋난 간격이 나와 같이 맞췄다(아래 🤖 ①).

**한 것**
- 대시보드(`EventDashboardView.css.ts`): 모바일 본문 좌우 36(체크리스트 · 통계 · 판매 · 입장 · 유의사항 · 불러오기 줄), 머리 포스터 ↔ 글자 24 + 글자 묶음 위 4 · 아래 12 · 호스트 ↔ 공연명 2, 본문 위 22, 통계 카드 줄 사이 12 · 칸 사이 8, 유의사항 위 24 · 아래 28, 페이지 아래 10(PC 0). PC 머리 위아래 28 · 포스터 ↔ 글자 26 · 글자 묶음 세로 가운데(`727:23246`) · 포스터 176×248(일러스트 `<svg height>`가 비율을 덮어 254였다) · 모서리 9.8, 체크리스트 자리 28 · 24 · 28, 체크리스트 패딩 24 · 20, 통계 · 판매 28, 등록 후 유의사항 왼쪽 28 · 오른쪽 0(`748:33135` — 등록 전 `748:35527`은 24 · 24라 화면마다), 일정 패널 28.
- 공연 취소 줄(`EventCancelSection.css.ts`, 디자인 없음): 좌우를 대시보드 본문과 같게 모바일 36.
- 기본 정보(`EventInfoView.css.ts` · `BasicInfoSections.css.ts`): PC 본문 위아래 28, 두 열 사이 50, 묶음 사이 0(모바일 8 그대로), 제목 줄 62 → 55(h1 기본 줄 높이 — 예매자와 같은 처리), 포스터 PC 모서리 15, 포스터 위 여백 12 없앰(16 하나), 티켓 있음 ↔ 없음 34.
- 칸 묶음(`hosting/shared/ui/EditorParts` `FormSection`): 제목 ↔ 칸 8 → 10, 새 prop `loose`(16 — 라디오 줄 · 포스터: 공연 포스터 · 티켓 여부 · 티켓 종류).
- 예매자 관리(`GuestsView.css.ts`): PC 제목 → 탭 사이 24 → 20.

**결정(🤖 Claude 판단)**
1. 분류표에 적힌 값만이 아니라 같은 Ready 프레임에서 잰 간격 · 크기 차이를 모두 맞춤 — 목표가 "Ready 화면과 100% 동일"이고 판정 근거(토큰 반올림 · 개발 판단)가 같다. 분류표 H1 · H2 판정 칸에 더한 것을 적음. 되돌리기: 각 `.css.ts` 상수.
2. `FormSection`은 소유 밖(`hosting/shared`)이지만 기본 정보 칸 묶음의 집이라 거기서 고침 — 새 티켓 폼 GUI(`767:46584` 10 · `767:46572` 16)도 같은 값이라 같이 맞는다. 간편 공연 만들기(와이어) · 옵션 폼도 10이 된다. 되돌리기: `EditorParts.css.ts` `section` gap.
3. 16은 "안내 글이 있을 때"가 아니라 라디오 줄 · 포스터 묶음일 때(문의처 · 태그는 안내 글이 있어도 10) — 그래서 prop.
4. 공연 취소 줄(디자인 없음)은 "대시보드 본문과 같은 좌우"가 원래 규칙이라 36으로 따라감.

**맞추지 않은 것(다른 줄 · 소유 밖 — 관제탑에 넘김)**
- 대시보드 모바일 호스트 글자: Figma `Label/lg`(16/400, 줄 19.2) ↔ 코드 `headingSm`(16/500, 20.8 — PC Figma 값). 글자 스타일이라 간격 줄 밖, 아래가 2px 밀린다.
- `SalesCard` · `EntranceCard`(`src/ui`) 모바일 안쪽 여백: Figma 좌우 20 · 입장 위 20 ↔ 코드 24.
- 기본 정보 PC 일정 칸 폭(Figma 날짜 308 · 시각 130 ↔ 코드 206 · 180), 모바일 하단 바 위아래 36 ↔ 코드 16(`EditorParts` `bottomBar`).
- e2e `a11y` /tickets 2건(관객 티켓탭 공지 바 #202020 위 빨강 글자 대비 4.07 — M-3 #170 뒤 main에서 실패, 이 PR과 무관).

**Figma 코멘트**: `669:2803`(`1998891889`)에 답글 `1998995330` "[개발 · 고침 2026-11-08] Figma대로 맞췄습니다(…)", design-requests Q140 닫음.

**검사**: typecheck · 바꾼 파일 lint · prettier, vitest related 8/0. QA `hosting-event` 26/0 · `hosting-guests` 35/0 · `hosting-ticket` 30/0. e2e hosting-event · hosting-guests · hosting-ticket · hosting · a11y · a11y-keyboard 249 통과 · 2 실패(위 a11y /tickets — 범위 밖).

**ego-browser 확인(dev:mock 3137)**: 대시보드 등록 전 390 · 1440, 등록 후 390 · 1440, 기본 정보 1440 · 390, 예매자 1440 — `figma_nodes.py shot`과 나란히, 배치 같음(점검 공지 띠 49px만큼 아래로).

## Figma 동일화 M-5 — 1단계 마무리(2026-11-08, `fm-followup` #177)

**범위**: Design Sync #173 · e2e `a11y` /tickets 회귀(공지 바 대비) · #174가 넘긴 차이 4개(분류표 §3-5에 H22~H25로 더함). Ready 재확인(GUI `2419126113699057836`, 16:08Z — `figma_nodes.py ready --contains`와 같은 판정을 받은 파일 한 벌로): `1182:10057` · `1182:10514` · `908:3276`(`939:29784`) · `669:2787` · `727:23088` · `745:32167` · `727:23210` · `712:1646` · `748:33351` · `748:33451` · `748:34006` · `767:39585` — 모두 Ready.

**한 것**
- #173(분류표 H18): Figma가 선물 대기 상세에서 "받는 분 · 받는 분 연락처"를 뺐다 — 코드는 #163부터 그렇게 그림(Q173). 티켓 정보 세 줄(선물한 사람 · 주문 번호 · 발급 일시)과 안내 문구 · 비활성 [입장 처리] 같음. 다른 곳 하나: 안내 ↔ 버튼 32 → **24**(`IssuedTicketDetailOverlay.tsx` `gap={5}`). Q173 닫음.
- 공지 바 대비(U14 뒤): Figma [티켓보기 →]는 `#e84230`(변수, 코드 `brand.accent`와 같음) on `#202020` = 4.08. 색은 Figma 그대로, `e2e/a11y.spec.ts` `CONTRAST_PENDING_DESIGN`에 `#e84230 #202020` 한 쌍 · design-requests **Q200**(색 대비 표) · Figma 코멘트 `939:29788`(`1998997599`).
- H22 대시보드 호스트 이름: 모바일 `Label/lg`(GUI `669:2799` 등), PC는 `Heading/sm`(`727:23247`) 그대로 — `<Txt typography="labelLg">` + PC만 덮는 `hostName` 클래스.
- H23 `SalesCard` · `EntranceCard`(`src/ui`): 안쪽 좌우 24 → **20**, 입장 현황 위 24 → 20. DS 메인(`605:1666` · `627:1863` · `606:1922`)과 대시보드 PC · 모바일 인스턴스가 모두 20이라 폭 구분 없이(design-system §4-3 H23).
- H24 기본 정보 PC 일정 줄(`748:34487` 600): 날짜 308(채움) · 간격 10 · 시각 130 · 5 · "~" 12 · 5 · 130(전: 206 · 8 · 180). 프롬프트에 적힌 방향("Figma 206 · 180")은 #174 본문과 반대였고 원본 Figma는 308 · 130.
- H25 하단 바(`EditorParts` `bottomBar`) 모바일 위아래 16 → **36**(높이 128 — 기본 정보 `748:33553` · `748:33447`, 상세 정보 `767:39603` 모두 36).

**결정(🤖 Claude 판단)**
1. `EditorBottomBar`는 호스트 설정(P10b — 와이어 근거)도 써서 그 화면도 36이 된다. 같은 부품의 Ready 화면 셋이 모두 36이라 기본값을 바꿈. 되돌리기: `HostSettingsView`에만 16을 주는 prop.
2. `SalesCard` · `EntranceCard`는 PC도 Figma 20이라(넘긴 메모는 "모바일"만) PC까지 같이 고침.
3. a11y 예외 목록에 주석 한 줄 + 색 쌍 한 줄(기존 항목처럼 근거 주석을 붙임).

**Figma 코멘트**: `1195:10680`(`1998976501`)에 답글 `1998997597` "[개발 · 확인 2026-11-08] Figma 수정과 같음…", 새 코멘트 `939:29788` `1998997599` "[개발 · 디자인 확인] 티켓탭 공지 바 '티켓보기 →' 글자 대비". H22~H25에 걸린 개발 코멘트는 없음(분류표 "코멘트" 칸 없음 — 열린 코멘트 목록에서 확인).

**검사**: typecheck · 바꾼 파일 lint · prettier, vitest related 15/0. QA `hosting-guests` 35/0 · `hosting-event` 26/0 · `tickets` 20/0. e2e a11y · hosting-guests · hosting-event · tickets 169/0(건너뜀 35 — a11y /tickets 2건 다시 통과). `pnpm test:stories` 275/0.

**ego-browser 확인(dev:mock 3139 · Storybook 6139)**: 대시보드 등록 후 390 · 1440, 기본 정보 390 · 1440, 예매자 관리 선물 대기 티켓 상세 390 · 1440(확인용으로 mock 시드를 잠깐 바꿨다가 되돌림), Storybook `SalesCard` · `EntranceCard` — `figma_nodes.py shot`과 나란히 같음.

## Design Sync #175 · #176 — 일괄 승인 실패 화면 · 검색 결과 없음 답 반영(2026-11-08, `design-175-176` #179)

**근거**: GUI 판 `2419126113699057836`(2026-11-07T16:30:39Z). #175 Ready 4장 — 일부 승인 실패 `1268:11182`(1440) · `1268:11906`(모바일), 전부 승인 실패 `1268:11544`(1440) · `1268:12128`(모바일). 모바일 둘은 Ready 섹션 `1060:20297` "예매자관리_주문_여러 개 선택_모바일" 안(`figma_nodes.py ready --contains`). #176 `1184:33829`는 #162 캡처와 같음(그림 · 문구 · 추천 묶음).

**매핑**
| Figma 노드 | 분류 | 코드 | 판단 |
|---|---|---|---|
| `1268:11540` 토스트_처리 결과 | 직접 그림 | DS `toast()` | 문구 "1건을 승인했어요. 2건은 승인하지 못했어요." · "2건 모두 승인하지 못했어요."는 이미 같음 |
| `1269:28457` 일부 실패 안내(로컬 `1269:27557`) | 로컬 | `NoticeBox` 닫기 변형(`onDismiss`) | 노란 안내 상자(Yellow/50 · 8 · 4 · r8 · ic important 24)와 같은 모양 + 닫기 16. 모바일 위 맞춤 · PC 가운데(인스턴스 override) |
| `1268:11228` 등 Box(checked) | DS | `Checkbox` | 실패한 주문은 선택된 채 — 선택 바 "n개 선택 됨" |
| `1268:11406` 일괄 처리 바 | 직접 그림 | `SelectionBar`(커스텀 그대로) | 아래 48로 고침 |

**한 것**
- `useBulkOrderActions`: 실패 항목에 서버 `code`를 남기고 `bulkFailureNotice` — "{m}건을 승인하지 못했어요." / "{m}건 모두 …" + 이유별 건수("재고 부족 1건 · 1인 구매 제한 초과 1건.") + 뒷일 문장.
- `OrdersTab`: 표 위 실패 이유 한 줄(`NoticeLine`, Q101 기본안) → `NoticeBox icon="important" onDismiss`. 처리 뒤 선택을 비우지 않고 실패한 주문만 남김.
- `NoticeBox`(`hosting/shared`): `onDismiss` 변형(role="alert", ×16).
- 선택 바 · 토스트 자리(`OrderBulk.css.ts`): PC 바 아래 32 → 48(`1268:11406` · `1029:5714` 아래 48 = PC `space[7]`), 바가 떠 있으면 PC 토스트를 바 위 8(아래 118 — `1268:11540`). 전에는 토스트가 바에 겹쳤다. 모바일은 GUI도 바 위에 겹쳐 그대로.
- 테스트: unit `bulkFailureNotice` 4개, e2e `hosting-guests` 일부 실패 1개, QA `HG-21`(일부 · 전부 실패).

**결정(🤖 Claude 판단)**
1. GUI에 없는 실패 이유 이름 · 뒤 문장 · 거절 실패 안내(Q204, Figma 코멘트 `1269:28457`). 되돌리기: `FAILURE_LABEL` · `bulkFailureNotice`.
2. 거절 실패 화면이 따로 없어 승인 화면 모양을 거절에도 씀(동사만 "거절").
3. #176 답이 Q170(무엇을 · 몇 개 · PC 4열 · 로딩/실패)만 다뤄 Q170만 닫고, 지난 공연 카드(포스터 없음 · 가격 줄) Q171은 답 문구에 없어 열어 둠. Q172는 "다른 화면으로 반영" — 열어 둠. 되돌리기: design-requests 그 줄.

**Figma 코멘트(2026-11-08)**: 답글 `1184:33998`(`1998975603` → `1999000128`) "[개발 · 답 반영] 답 감사합니다(Design Sync #176)…" · `1029:5714`(`1991107729` → `1999000131`) "[개발 · 답 반영] 일부 승인 실패 · 전부 승인 실패 화면 … 그대로 반영했습니다." · 새 코멘트 `1269:28457`(`1999000148`) "[개발 · 디자인 없음] 일부 실패 안내 — 다른 실패 이유 · 거절 실패".

**ego-browser 확인(dev:mock 3141 · `localhost`)**: `/hosting/events/101/guests` 1440 · 390, 브라우저 안에서 일괄 승인 응답만 바꿔(1건 · 2건 재고 부족) — 토스트 · 노란 안내 문구 · × · 실패한 주문 체크 유지 · "1개/2개 선택 됨"이 Figma와 같음. 모바일은 안내가 세 줄로 접히고 ×는 위에 붙음(GUI 같음).

## 디자이너 답 반영 — 선물티켓 칩 · 문의처 미리 채우기 · 아카이빙 이미지 크게 보기(2026-11-08, `designer-answers-1108` #183)

**근거**: 개발 코멘트 전수 점검(2026-11-08)의 코드 몫(사용자 승인 2026-11-08). Figma 정정 답글은 관제탑이 따로 달았다 — 이 작업은 Figma에 쓰지 않았다. Figma 값은 점검 기록에 적힌 것을 썼다(노드를 다시 열지 않음).

**한 것**
1. **선물티켓 칩** — GUI `908:22658`(티켓탭 섹션, tag_v2 small round violet weak) 글자 "선물티켓". `TICKET_STATE_VIEW.RECEIVED` "받은 선물" → "선물티켓"(색 `gift` 그대로). 같은 상태 이름을 쓰는 곳은 티켓탭 칩뿐이다(주문 카드 · 선물 랜딩은 다른 상태 · 다른 문구 — 선물 랜딩 "이미 받은 선물이에요"는 화면 제목이라 그대로). unit · QA `TIX-1` 기대값.
2. **문의처 미리 채우기(Q76 닫음)** — Nemin 11-07 "ㅇㅋ"(GUI `748:33351`).
   - `basicInfoDefaultsOf(event, hostContacts)`: 공연 문의처가 비었으면 호스트 대표 연락처로 채운 값이 RHF 처음 값 — 이탈 경고 · [저장] 활성은 이 값 기준(열자마자 dirty 아님). `UNKNOWN` 유형은 빼고 10개까지.
   - `fieldsToSend(base, values, dirty, saved)`: 바뀐 필드 + 서버 값(`saved` — 미리 채우기 전 GE-3)과 다른 문의처. 미리 채운 값은 자동 저장하지 않고, 다른 칸을 고쳐 저장하면 같이 간다(화면에 보이는 값이 저장되게). 지우면 서버 값(빈)과 같아 빈 채로 저장.
   - `useEventBasicInfo`: 고칠 수 있고 문의처가 빈 공연만 GH-3 viewer(`hostViewerQuery` — 멤버라 원문)를 읽는다. 늦게 오면 `reset(…, { keepDirtyValues: true })`로 한 번 채운다. 저장 뒤 새 기준은 저장 결과 그대로 — 비워 저장했으면 다시 채우지 않는다. 읽기 전용(일반 멤버 · 지난 공연)에는 채우지 않는다.
   - 테스트: unit 순수 함수 5 · 훅 4, 기존 훅 테스트 2개와 e2e `hosting-event` 완주의 PATCH 본문 기대값에 미리 채운 문의처(고스락 3줄)를 더함.
3. **아카이빙 포스터 크게 보기(🤖 Q207)** — 와이어 `503:16328` Tomato 10-24 "이미지 크게 보이고 이미지 다운로드".
   - 그리드 칸을 나눴다: 포스터 = 버튼("… 포스터 크게 보기", 포스터 없으면 버튼 아님), 이름 · 일시 = 주문상세 링크(전에는 칸 전체가 링크). 링크 안에 버튼을 넣을 수 없어서다.
   - `openArchivePoster`: 개발 공용 `ResponsiveOverlay`(모바일 시트 · PC 모달 md) + 제목 공연 이름 + 포스터(원본 비율, 60vh까지, 못 불러오면 `poster-placeholder`) + [이미지 저장].
   - `savePosterImage`: 다른 출처 이미지라 `download` 속성 대신 fetch(cors, 쿠키 없음) → Blob → `saveBlob`(파일 이름 = 공연 이름 + 주소의 확장자, 못 쓰는 글자 뺌). 실패하면 새 탭으로 연다. 로그 없음.
   - 테스트: unit `poster-save` 5, e2e `mypage` 크게 보기 · 저장 · 실패 시 새 탭 · 뒤로가기로 닫힘, QA `MY-20`.
   - ego-browser에서 찾아 고침: 포스터 칸(`span`)이 링크(flex) 밖 버튼(block) 안으로 옮겨지며 inline이 되어 크기 0 → `display: block`.
4. **문서** — `code-only-components.md` C 표에 "디자인 시스템"이라 부른 코멘트 7줄(GUI `564:4156` · `759:7895`, 와이어 `503:16328` · `128:2772` · `424:11720` · `218:4797` · `503:31092`), design-requests Q76 닫음 · Q207, gui-screens 기본 정보 · 아카이빙 줄.

**결정(🤖 Claude 판단)**
1. 미리 채운 문의처는 다른 칸을 저장할 때 같이 보낸다(보이는 값 = 저장되는 값). 문의처만 그대로 두고 저장하려면 무언가 하나는 고쳐야 한다(처음 값이라 dirty가 아님). 되돌리기: `fieldsToSend`에서 `saved` 비교를 빼면 "건드린 경우만 저장".
2. 아카이빙 크게 보기 모양(Q207) — 되돌리기: `ArchivePosterOverlay.tsx` · `ArchiveView.tsx` 포스터 버튼.

## Design Sync #180 · #181 — 기본 정보 지도 높이 · 지도 못 불러올 때(2026-11-08, `design-180-181` #184)

**근거**: GUI Ready(Desktop Bridge `figma_execute`로 읽음 — REST 토큰 403). #180 `748:33351` · `748:33451` 지도 `748:33391` · `748:33492` 342×147. PC 정상 `748:34006`의 지도 `748:34508`은 아직 600×144. #181 `1269:29502`(모바일) · `1277:29907`(PC 1440) — 지도 칸 `1269:29539` · `1277:30239`(147, `Color/Background/grey`, r8, 세로 오토레이아웃 위아래 24 · 좌우 80 · 간격 12, 가운데) 안에 DS `img_지도 못불러옴`(`1277:29735`, 디자인 시스템 `834:369`, 91×70) + 글자 "지도 서비스를 불러오지 못했어요."(`Label/md`, `Color/surface/strong-border`). 주소 칸 아래 안내 줄 없음.

**매핑**
| Figma 노드 | 분류 | 코드 | 판단 |
|---|---|---|---|
| `1269:29539` · `1277:30239` A4 지도 칸 | 직접 그림 | `PlaceParts.css.ts` `map`(그대로, 높이만 147) | 지도 칸 자체가 화면 고유 |
| `1277:29735` · `1277:30240` img_지도 못불러옴 | DS | `<Illustration name="map-unavailable" />`(새 — DS `834:369` SVG 원본) | DS 일러스트 |
| `1277:29866` · `1277:30241` 문구 | 직접 그림(스타일 Label/md) | `<Txt typography="labelMd" color={colors.surfaceStrongBorder}>` | 토큰 그대로 |

**한 것**
- `PlaceParts.tsx` `KakaoMapPreview`: 지도 서비스 실패(키 없음 · SDK 실패 · 좌표 찾기에서 이미 실패)면 `MapUnavailable`(일러스트 + 문구, `role="status"`). 옛 "지도를 불러오지 못했어요"(디자인 없이 정한 문구) 뺌. 좌표 없음 "주소를 검색하면 지도가 보여요"(P11-V 때 개발이 정한 것)도 뺐다 — GUI `748:33351`대로 글자 없는 회색 칸(관제탑 검토 #184, 사용자 결정 R1 "Ready 화면과 100% 동일").
- `PlaceParts.css.ts` 지도 높이 144 → 147(모바일 · PC).
- `BasicInfoSections.tsx` `PlaceSection`: `lookupFailure === 'unavailable'`이면 칸 위 안내(`PLACE_ERROR.mapUnavailable`)를 띄우지 않는다 — 지도 칸이 알린다. 훅(L)은 그대로(`lookupError` 값은 남음).
- `src/ui/illustrations/map-unavailable.svg`(Bridge `exportAsync({ format: 'SVG_STRING' })`, 7.5KB — `<script>` · `<foreignObject>` · 외부 참조 없음 확인) + `Illustration.tsx` 등록.
- QA `HE-4` · e2e `hosting-event` 빈 칸 기대값을 "글자 없음"으로(HE-4는 높이 147도). QA `HE-15`(좌표 있는 공연 101 · 주소를 새로 고른 공연 140, SDK 막음 — 문구 · 높이 147 · 칸 위 안내 없음).

**결정(🤖 Claude 판단)**
1. Q210 — PC 정상 프레임은 144로 남아 있지만 모바일 · PC 실패 프레임이 147이라 PC도 147. 되돌리기: `map` 높이 PC 144.
2. Q211 — 좌표 찾기 단계 실패(주소를 새로 고른 직후)도 지도 칸 한 곳에서 같은 그림 + 문구로 알리고 칸 아래 줄은 뺐다. 되돌리기: `PlaceSection` 첫 `FieldError`.
3. 일러스트 위아래 패딩은 Figma 24 · 좌우 80 대신 지도 칸 가운데 정렬(기존 `overlayText`, 패딩 16) — 147 칸에 내용 99라 보이는 자리는 같다.

**Figma 코멘트**: 달지 않음(이 세션은 Figma에 쓰지 않는다 — 옛 코멘트 `748:33492` "지도 빈/실패"(P11 · #94)에 "Figma대로 고침" 답글은 관제탑 몫).

**검사**: typecheck · 바꾼 파일 lint · vitest related 23/0. QA `hosting-event` 28/0(수동 1). 검토 반영 뒤(main 합침 · 빈 칸 안내 뺌) QA `hosting-event` 28/0 · e2e `hosting-event` 32/0 다시. e2e `hosting-event` · `hosting-ticket` 56/0, `a11y` 105/0(건너뜀 35).

**ego-browser 확인(dev:mock 3145 · `localhost`, 카카오 키 없음 = 지도 실패)**: `/hosting/events/101/info` 390 · 1440 — 지도 칸 342×147 · 600×147, 일러스트 + 문구가 Figma `1269:29502` · `1277:29907` 캡처와 같음. 검토 반영 뒤 `/hosting/events/140/info` 390 · 1440 — 빈 칸 342 · 600 × 147, #EEEEED, 글자 없음(Figma `748:33351`과 같음).

## Design Sync #185~#189 — 디자인 시스템 11-08(2026-11-08, `ds-sync-1108` #196)

**근거**: 디자인 시스템 파일 지금 판 `2419385361681489603`(11-08T09:28Z)을 기준 판 `2419099227210134517`(11-07T14:23Z)과 `ds_diff.py`로 비교(REST — DS 파일은 읽힘). 변수 이름 · 값은 Desktop Bridge(`figma_execute`, DS 파일, 읽기만): Warning 채움 `33:106` `brand/accent` → Coral-red 400 · `33:107` `accent-hover` → 500 · `55:391` `accent-pressed` → 600, 글자 `606:1920` `text/on-brand fixed`. `figma_nodes.py`의 토큰(`~/.dudoong-design-context.env`)은 403이라 GUI 이미지는 `ds_diff.py` 토큰으로 받았다(`975:8593`). 이슈 #185 · #186 Button `36:24` · #187 `다이얼로그_데스크탑` `843:449` · #188 `850:509` · `850:526` · #189 `850:545` · `850:554`.

**매핑**
| Figma 노드 | 분류 | 코드 | 판단 |
|---|---|---|---|
| Button `Color=Warning` 28변형(`844:1266`~`844:1331`) | DS | `<Button variant="warning">` | 새 변형 — 토큰은 이미 있음 |
| Button 글자 있는 변형 `minWidth`(55 · 69 · 82 / 75 · 92 · 108) | DS | `Button.css.ts` 크기 `minWidth` + `iconText` compound, 아이콘만 · round 0 | DS 값 그대로 |
| Button medium 글자만 45h(모든 색) | DS | medium 기본 45, 아이콘이 있으면 46 | 옛 `textOnly`(primary 2만 45) → `iconText` |
| `다이얼로그_데스크탑` 삭제 `843:375` · 기본 `843:440` | DS | `Popup` 데스크탑(1024~) CSS(`Modal.css.ts` `contentPopup` 420 · 제목 md2 · 본문 Body/md · 버튼 줄 위 26 · 글자 폭 오른쪽 정렬) + `intent` | DS가 정본(관제탑 지시) — 옛 R1f `size` 480 · 520 없앰 |
| `다이얼로그 - 520 (제안)` `835:3387` | 개발 제안 | — | 같은 자리(PC 확인 창)의 답이 `843:449`라고 보고 따르지 않음(Q213) |
| `ic_list` · `ic_image` · `ic_trash` · `ic_edit_2` | DS | `list` · `image` · `trash` · `edit-2` filled 24 | 18 틀(선 1.5) → 24 틀(선 2) |
| `img_검색 결과 없음` `506:1721` 선 2개 | DS | `no-search-result.svg` `black` → `#141413` | 이슈 밖, 검색 결과 없음 화면(GUI 구현됨)이 씀 |

**한 것**
- `Button`: `variant="warning"`(Hover · Pressed CSS 상태, Disabled 공통), `minWidth`, medium 45/46, `iconText`. 스토리 `Warning` · `MediumHeight`(45/46) · `MinWidth` · `Matrix`(Warning 줄).
- `Popup`: `size` 없앰, `intent?: 'default' | 'delete'`(`delete`면 확인 Warning). `EasyOverlay` `popupSize` → `intent`(popup · responsive 둘 다). `Modal` `popupWidth` 없앰. `Modal.css.ts`: `contentPopup` 310 · 데스크탑 420, 데스크탑 제목 `headingMd2Emphasized` · 설명 `bodyMd`(globalStyle, 두 클래스로 `Txt` 글자 클래스보다 앞섬) · 버튼 줄 위 18 · `justify-content: flex-end` · 버튼 `flex: 0 0 auto`. 제목(h2) · 설명(p) 칸 `display: flex` — 블록이면 h2 24px · p 16px 기본 글자의 줄 상자가 커져 다이얼로그가 Figma보다 컸다(모바일 172 → 160, 데스크탑 175.5 → 170). Modal md/lg 머리도 같이 조금 줄어든다. 스토리 `Popup/Delete`(옛 `SizeLarge` 대신).
- `intent: 'delete'`: 티켓 삭제(`TicketCard` — 판매 중단 · 재개는 기본) · 티켓 옵션 빼기 · 옵션 삭제(`OptionDetailOverlay`) · 공연 삭제(`HostingHomeView`) · 멤버 삭제 · 초대 취소(`HostMembersView`) · 입장 취소(`IssuedTicketsTab`) · 무료 주문 취소(`OrderOverlays`) · 탈퇴(`WithdrawPopup`). 옵션 닫기 확인(`option-sheet-parts`)은 `popupSize`만 뺌.
- 아이콘 4개(`src/ui/icons/svg` + `generate.mjs` → 93개 66종), README 절차 줄.

**결정(🤖 Claude 판단)**
1. Q213 — PC 확인 창을 모두 DS `다이얼로그_데스크탑` 420으로(Ready 티켓 확인 8장 · 입장 취소는 아직 520 · 480 그림). 관제탑 프롬프트 "Figma DS가 정본 — 다르면 DS대로". 되돌리기: `Modal.css.ts` 데스크탑 값 빼고 `Popup` `size`(git 이 PR) 되살리기.
2. Q214 — 삭제 변형이 데스크탑 세트에만 있지만 모바일 확인 창도 같은 Warning. 되돌리기: `Popup.tsx`의 `variant` 분기를 데스크탑 CSS로.
3. Q215 — 데스크탑 본문 `#73726E`(변수 없음) → `text/secondary-label`. Primary · Warning medium 글자만 Disabled 37h → 45.
4. `intent: 'delete'` 대상 — "되돌리기 어려운 동작"(삭제 · 취소 · 탈퇴). 판매 중단(재개 가능) · 저장 안 하고 나가기 · 주문 거절/환불 완료(시트 · 모달, Ready 그림) · 선물 거절/회수(Ready 시트)는 기본 그대로.
5. 아이콘 18 틀은 24 아이콘의 0.75배로 보고 24 틀로 키움(선 2 — 다른 24 아이콘과 같음). `ic_trash` 빨강은 `currentColor`(쓰는 곳이 색).

**Figma 코멘트**(디자인 시스템 파일): `843:449` `[개발 · 디자인 없음] 다이얼로그_데스크탑 — 본문 색 · 모바일 삭제 버튼 · 티켓 관리 확인 창`(Q213~Q215) · `844:1272` `[개발 · 디자인 없음] Button medium 글자만 Disabled 높이`.

**검사**: typecheck · 바꾼 파일 lint · vitest related 386/0 · `test:stories`(Button · Popup · EasyOverlay · Modal · icons) 38/0. QA `hosting-ticket` 30/0 · `hosting-guests` 37/0 · `checkout` 33/0 · `hosting-home` 18/0 · `mypage` 39/0. e2e `hosting-ticket` · `hosting-guests` · `hosting-host` · `hosting` · `mypage` · `checkout` · `a11y` · `a11y-keyboard` 306/0(38 skip).

**ego-browser 확인**: Storybook 6147 — `Popup/Delete` 1440(420×170 · 제목 18 · 버튼 69×45 오른쪽 · 삭제 #E84230) · 390(310×160 · 같은 폭 버튼 127), `Popup/Opened` 1440(기본 Primary), `Popup/Summary` 390 · 1440(342 그대로), `Button/Matrix` · `MinWidth`(55/75/32 · 69/92/46 · 82/108/56). dev:mock 3147 `/hosting/events/101/tickets` 초대권 ⋮ → 삭제하기: 1440 420×170 [취소][삭제] 오른쪽 · Warning, 390 310×160. DS `843:449` 스크린샷과 같은 배치.

## Design Sync #190~#195 — 공연 상세정보 탭 메뉴 · 이름 변경 · 삭제 · 저장 없이 이동(2026-11-08, `design-190-195` #197)

**근거**: GUI 지금 판(`2419412643836806515`, 11-08T10:23Z) Ready — 상세정보 `767:39585` · `767:39645`(#190, 에디터 카드가 새로 그려짐) · 탭 메뉴 열림 `1316:383` · `1336:957`(#191) · 탭 이름 변경 `1320:383` · `1336:1015`(#192) · 탭 삭제 `1325:14881` · `1336:1073` · 삭제완료 `1325:15101` · `1336:1131`(#193) · 저장 없이 이동시 확인 `1331:838` · `1336:1168`(#194 · #195). 처음엔 REST 토큰이 403이라 공식 Figma MCP(`get_screenshot` · `use_figma` 읽기)로 노드 트리를 읽었고, 토큰을 고친 뒤 `figma_nodes.py ready`로 Ready 134줄을 다시 셈.

**매핑**
| Figma 노드 | 분류 | 코드 | 판단 |
|---|---|---|---|
| `1325:15322` 에디터 카드 · `1325:15323` 툴바(36 정사각 흰 버튼 · 켜짐 테두리 `1320:426` · 구분선 · [이미지] 83) | 직접 그림 | `SectionEditor.css.ts` | 커스텀(DS에 에디터 없음) — `FIGMA-CUSTOM` → DS 후보 |
| `ic_list` · `ic_image` · `ic_edit_2` · `ic_trash` | DS | `Icon` `list` · `image` · `edit-2` · `trash` filled, 18 | #188 · #189로 들어온 아이콘 |
| `767:40045` tab item(데스크탑) — 글자 `Heading/md2` 18 | DS + override | `Tab` + `EventDetailView.css.ts` `tab`(PC 18) | 화면대로(R1) |
| `1316:497` · `1336:1013` "tab item (선택·이름 편집)"(배경 `surface/container` · 좌우 10 · 위 모서리 8) | 직접 그림 | `EventDetailView.css.ts` `tab[data-menu-open]` | 커스텀 — DS `tab item`에 없는 상태 |
| `1318:385` 탭 메뉴(드롭다운) 200 · 모서리 12 · 그림자 · 항목 37h `Label/lg` · 구분선 | 직접 그림 | `DropdownMenu` `variant="card"` | DS `dropdown`과 달라 변형 더함(`FIGMA-CUSTOM`, 2단계 후보) |
| `1336:1538` Bottom sheet_탭 메뉴(`surface=flat` · 제목 sm · ✕) + 항목 51h | DS + 로컬 항목 | `BottomSheet variant="flat"` + `SectionTabMenu.css.ts` `sheetItem` | DS 시트 그대로, 항목만 커스텀 |
| `1320:811` 탭 이름 입력(200×36 · 테두리 2 보라 · 바깥 빛 · 글자 수) | 직접 그림 | `TabNameField`(`SectionTabMenu.css.ts`) | 커스텀 |
| `1338:1270` 다이얼로그_모바일_탭 이름 변경(DS `text input Field` + 글자 수 + Secondary · Primary) | 직접 그림(DS 다이얼로그 모양) | `Popup` + `Input maxLength` | DS로 같은 모양 — 차이 없음 |
| `1325:15091` · `1325:15521` 다이얼로그_데스크탑 `Property 1=삭제`, `1325:25546` · `1325:25568` 다이얼로그(Warning) | DS | `openConfirm({ intent: 'delete' })` | DS 그대로 |
| `1325:15342` · `1325:25560` Toast popup "탭을 삭제했어요." | DS | `toast()` | DS 그대로 |

**한 것**
- 에디터: 툴바를 카드 위 띠로(굵게 · 소제목 · 목록은 `aria-pressed`, 이미지 올리는 중은 스피너), 입력 영역 안쪽 24.
- 탭: 탭 이름 칸 · [탭 빼기] 버튼 뺌. 고른 탭을 한 번 더 누르면 PC 드롭다운(탭 아래 왼쪽, 크기 0 트리거) · 모바일 시트. [이름 바꾸기] PC 탭 자리 입력칸(글자 모두 고름) · 모바일 `Popup` 창, [탭 삭제] Warning 확인 → 지우고 토스트. 시트에서 고른 것은 시트가 다 닫힌 뒤(뒤로가기 history 항목이 엇갈리지 않게) 다음 창을 연다.
- 새 탭 이름 "새 탭"(`NEW_SECTION_TITLE` — 빈 이름으로 시작하면 이름 칸이 없어 저장이 막힌 이유가 안 보인다).
- 화면 여백 · 글자: 모바일 위 16 · 아래 28 · 사이 16, PC 위 28 · 제목 블록 아래 24 · 탭 ↔ 카드 16, PC 안내 `Body/lg`, 탭 ↔ (+) 24.
- 이탈 확인(`useLeaveGuard`, 호스팅 공용): "저장하지 않고 이동할까요?" · "저장하지 않은 변경 사항은 사라져요." · [계속 작성][이동하기](Warning). ds-sync-1108 결정 4("저장 안 하고 나가기는 기본 색")를 GUI대로 바꿈.
- 어디서 뜨나: 화면 안 같은 출처 링크(PC 사이드바 · 모바일 ☰ 드로어 · 헤더 제목 ▾ 공연 바꾸기 · 체크리스트 등) = 이 창 · 새로고침/탭 닫기 = 브라우저 기본 창(`beforeunload`) · 브라우저 뒤로가기 = 막지 않음(App Router에 이동 차단 API가 없다).

**결정(🤖 Claude 판단)** — design-requests Q216~Q219
1. Q216 메뉴는 고른 탭을 한 번 더 누를 때(다른 탭 누르기는 고르기만). 되돌리기: `EventDetailView.tsx` `onTabClick`.
2. Q217 탭 하나면 [탭 삭제] 흐림, 10개면 (+) 숨김.
3. Q218 PC 입력칸 — Enter · 바깥 누르기 = 바꿈, Esc = 그대로, 비면 그대로.
4. Q219 저장 없이 이동 창을 호스팅 편집 화면 모두(기본 정보 · 티켓 · 호스트 설정)에 같은 문구로.
5. 메뉴 항목 첫 줄 회색 배경(Figma)은 누름 · 키보드 이동 상태로 봄.

**Figma 코멘트**: 옛 스레드 `767:40044`(`1989708687` "[개발 · 디자인 없음] 상세 정보 — 에디터 툴바 · 탭 이름 바꾸기/빼기 · 탭 최대 개수 · 미리보기", Nemin 11-08 "디자인 추가했음")에 답글 `1999121700` — Figma대로 고친 것 + 아직 그려지지 않은 것(10개 · 하나 남았을 때 · 미리보기).

**검사**: typecheck · 바꾼 파일 lint · vitest related 111/0. QA `hosting-event` 30/0(수동 1, HE-6 다시 씀 · HE-16 새로). e2e `hosting-event` · `a11y-keyboard` 38/0, `a11y` · `hosting-ticket` 129/0.

**ego-browser 확인(dev:mock 3149 · `localhost`)**: `/hosting/events/101/detail` 1440 — 기본 · 탭 메뉴 · 탭 입력칸 · 삭제 확인 · 삭제 토스트 · 이탈 확인이 `767:39645` · `1316:383` · `1320:383` · `1325:14881` · `1325:15101` · `1331:838`과 같음, 키보드(Enter → 메뉴 첫 항목 포커스 · Esc → 탭으로) 확인. 390 — 기본 · 시트(탭 배경 포함) · 이름 창(글자 모두 고름 · 5/20) · 삭제 확인 · 토스트가 `767:39585` · `1336:957` · `1336:1015` · `1336:1073` · `1336:1131`과 같음, 시트 열고 뒤로가기 → 시트만 닫힘.

## Design Sync #202~#204 — 선물 링크 보낸 사람 표시 · 비로그인 화면(2026-11-08, `design-202-204` #206)

**근거**: GUI 지금 판(`2419462031680483939`, 11-08T13:42Z) Ready — `939:26412` 티켓 - 비로그인시(#202) · `939:26721` 티켓 - 로그인시(#203 · #204, 같은 노드를 두 번 올림). 11-08 낮에 풀렸던 `939:27148` 섹션 중 이 두 프레임은 다시 Ready.

**매핑**
| Figma 노드 | 분류 | 코드 | 판단 |
|---|---|---|---|
| `1383:3419` · `1383:3426` "네민 님이 보낸 티켓 선물"(Heading/sm · text/primary · 가운데) | 글자(스타일 걸림) | `<Txt typography="headingSm">` `{senderName} 님이 보낸 티켓 선물` | 그대로. 이름은 GG-3 `senderName`(서버가 가린 값), 없으면 줄 없음 |
| `1383:3408` image 182-1 · `1383:3409` 공연 · 일시 · 티켓 | 직접 그림 · 글자 | 기존 `Summary`(받기 화면과 같음) | 그대로 |
| `1383:3421` Button(Primary · Large · fills override = 같은 primary 색) "두둥에 로그인하고 선물 받기" | DS | `LoginRequiredLink` + `button({ variant: 'primary', size: 'lg', fullWidth })` | DS 그대로 |
| 묶음 `1383:3407` 세로 간격 24 · 위 패딩 16(헤더 아래 -5에서 시작) | 오토레이아웃 | `GiftLanding.css` `pageWithSender`(위 12) + `Flex gap={5}` | 포스터가 예전 자리(헤더 아래 56)에 그대로 온다 |

**한 것**: 비로그인 — 개발 임시안("…님이 보낸 티켓 선물이에요" labelLg 회색 · "두둥에 로그인하면 선물을 받을 수 있어요" · [카카오 로그인하기])을 Figma대로. 로그인 — 같은 보낸 사람 줄. 다른 상태(내 링크 · 만료 · 결과 화면)는 그대로(Figma에 보낸 사람 줄 없음). Q82 닫음.

**결정(🤖 Claude 판단)**: 없음 — 위 패딩 11 → 토큰 12(space 3) 반올림만.

**Figma 코멘트**: `1989880347`(스테이징 QA #106 §1 — 비로그인 선물 링크)에 답글 `1999166341` "Figma대로 고침" + 노이슈.

**검사**: typecheck · 바꾼 파일 lint · vitest related(해당 없음). QA `gift` 14/0(수동 2) · e2e `gift-landing` · `tickets` · `a11y` · `seo` · `security` 147/0.

**ego-browser 확인(dev:mock 3151 · `localhost`)**: `/gifts/mock-gift-for-me` 390 비로그인 · 로그인, 1440 비로그인 · 로그인 — 보낸 사람 줄 · 요약 · 버튼이 `939:26412` · `939:26721`과 같은 배치(포스터는 mock에 이미지 없음 — 기존과 같음).

## Design Sync #198 · #200 · #201 · #205 — 공연홈 푸터 · 예매하기 장소 삭제 · 태그 결과 없음 · warning 2(2026-11-08 밤, `design-198-205` #207)

**근거**: GUI 지금 판(`2419462031680483939`, 11-08T13:42Z, REST `figma_nodes.py ready` — Ready 138) — 공연홈 `759:22391`(다시 Ready) · 예매하기(2줄) `939:34039` · 검색결과 없음 `1184:33829` · 태그선택 결과 없음 `1270:36348`(새 Ready, 신규 화면 #200). 예매하기 `759:7895`(#201 "Ready for dev 전환")는 지금 판에서 Ready 밖 — 같은 검색칸이 있는 Ready `939:34039`로 확인. DS 지금 판 `2419464913593223537`(13:32Z) — `ds_diff.py` + Desktop Bridge(변수 · `55:410`).

**매핑**
| Figma 노드 | 분류 | 코드 | 판단 |
|---|---|---|---|
| `1383:3429` 푸터 판(채움 `Background/grey` · 안쪽 24 · 간격 12) | 직접 그림 | `LegalFooter.css.ts` `footer` · `inner` | 커스텀(DS에 푸터 없음) — 판 · 여백 Figma대로 |
| `1383:3440` 저작권 · `1383:3438` 사업자 정보 + 중개자 · `1383:3439` 처리방침 \| 이용약관(Body/sm `text/secondary`, 링크만 밑줄) | 글자(스타일 걸림) | `Txt bodySm textSecondary` | 문구는 legal-copy A-3 원문과 대조 — 같음 |
| `1383:3435` ic_github · `1383:3436` ic_instagram(gray) · `1383:3437` ic_open-chat | DS | `Icon` `github` filled · `instagram` gray · `open-chat` filled 24 | 새 아이콘 2개를 DS에서 받아 넣음 |
| `1383:7786` ic_diagonal(`text/primary-label`) | DS | `Icon name="diagonal"` | 옛 원형 → 버튼(Fab 30) 대신 |
| `1383:7765` · `759:12102` Button round Primary 40 + effects(drop shadow) | DS + override | `ScrollTopButton` + `boxShadow: vars.shadow.drop` | 화면대로(`FIGMA-CUSTOM`, 2단계 후보) |
| `1270:36366` "검색된 공연이 없습니다." · `1379:2080` Button Secondary small "필터 초기화" | DS | `Txt headingMd2` · `Button variant="secondary" size="sm"` | DS 그대로 |
| `939:34039` Search Field placeholder "검색어를 입력해 주세요" | DS | `SearchField placeholder` | #201 — 공연장이 미리 보이던 안내 문구 삭제 |
| `55:410` Status 색 `warning 2`(`VariableID:862:612`) | DS 변수 | `vars.color.status.warning2`(Yellow 300) | 토큰 추가(Light만) |

**한 것**
- 공연홈 푸터(#205): 회색 판 · 저작권 "© Dudoong All Rights Reserved" → 사업자 정보 세 줄 + 중개자 한 줄(한 덩어리) → "개인정보 처리방침 | 서비스 이용약관"(밑줄, 새 창) → SNS 아이콘 3(새 창). 위 가는 선(옛 Q150 잠정안) 뺌. 약관 근거 문구는 바꾸지 않음(Figma 글자 = legal-copy 원문).
- 바로가기 아이콘(#205): "더 많은 공연 둘러보기" 옆 원형 검정 → 버튼 → `ic_diagonal` 24.
- 맨 위로(#205): 이미 있던 버튼에 Figma `drop shadow`. 보이는 때(스크롤 뒤)는 그대로 — 디자이너 답 대기("디자인 확인 요청" 페이지 카드). "두둥 소개"는 여전히 빈 상자라 그리지 않음.
- 예매하기(#201): 검색칸 안내 "공연명, 호스트, 공연장으로 검색" → "검색어를 입력해 주세요". 읽어 주는 이름(`aria-label`)은 검색 범위를 알리도록 그대로.
- 태그 결과 없음(#200): 태그가 걸린 채 0건이면 "다른 검색어를 입력해보세요." 대신 [필터 초기화](태그만 지움, 주소 `?tagIds` 없어짐) + 추천 그대로.
- DS #198: 새 의미 색 `status/warning 2` → 토큰 `status.warning2`(Yellow 300 `#F9CD3C`, Light만). 처음 확인에서는 파일에 없어 코멘트를 달았고, 관제탑 검토에서 그 뒤 생긴 것을 확인해 반영 + 정정 답글.
- DS 이슈 밖: `ic_github` · `ic_instagram` gray 받음(생성기에 변형 `gray`), Button 축 이름 `type` → `size`(영향 없음), `ic_camera` · `ic_camera_disable` 반영 대기. design-system 기준 버전 `2419464913593223537`.
- **관제탑 추가 요청(사용자 2026-11-08)**: 모바일 로고 헤더의 로고를 누르면 홈(`/`) — `src/ui` `Header`에 `logoHref`(+ `linkAs`) prop, 링크 이름 "두둥 홈", `titleAs="div"` 그대로. `AudienceShell` · `HostingShell` 모바일 헤더 둘 다 PC `TopBar`와 같은 `/`. 스토리 `LogoLink`, e2e `shell.spec` "모바일 로고 헤더 — 로고 → 홈" 2건.

**결정(🤖 Claude 판단)**
1. #201 "공연장소가 미리 보이는 것"을 검색칸 안내 문구로 봄 — 코드에서 공연장이 "미리" 보이던 곳은 이 안내뿐이고, Ready `939:34039`의 같은 칸이 "검색어를 입력해 주세요". 되돌리기: `EventListView` `placeholder`.
2. Q220 검색어 + 태그가 같이 걸린 0건은 태그 판(버튼이 태그만 지움). 되돌리기: `tagNoResult`.
3. Q221 SNS 목적지 = v1 운영 푸터 주소(GitHub Gosrock · 인스타그램 dudoong_official · 오픈채팅 아이콘 → 카카오톡 채널 `_xiaLWxj`). 되돌리기: `LegalFooter` `SNS_LINKS`.
4. 푸터 PC(1024~)는 디자인 없음 — 같은 세로 배치, 좌우는 공연홈 본문 1200 선.

**Figma 코멘트**: GUI `1383:3434` `1999167395` "[개발 · 디자인 없음] 푸터 SNS 아이콘이 가는 곳" · DS `55:410` `1999167400` "[개발 · 디자인 없음] warning 2 시멘틱 색".

**검사**: typecheck · 바꾼 파일 lint · vitest related 275/0 · 40/0. QA `home` 10/0(수동 1) · `events` 23/0(EVL-5 태그 결과 없음 · 필터 초기화 단계 더함) · `shell` 18/0(수동 2). e2e `home` · `event-list` · `legal` · `a11y` · `seo` · `shell-activity` 154/0(건너뜀 36) · `shell` · `shell-activity` 23/0 · `a11y` · `a11y-keyboard` · `home` 119/0.

**ego-browser 확인(dev:mock 3152 · `localhost`)**: `/` 390 — 푸터 · ↗가 `759:22391`과 같음 · 1440 — 푸터 본문 1200 선, ↑ 그림자. `/events?tagIds=1,5` 390 — `1270:36348`과 같음, [필터 초기화] → `/events`. 검색칸 안내 "검색어를 입력해 주세요". `/events` 390 모바일 로고 → `/`.

**관제탑 추가 요청 2 — 세 프레임 전수 대조(사용자 지정 근거 2026-11-08)**: 사용자가 GUI `1386:28711` 묶음에서 공연홈 `759:22391` · 예매하기 `759:7895` · 예매하기(2줄) `939:34039`를 "여기 Ready for dev — 홈과 공연리스트 구현해"로 지정(REST devStatus는 셋 다 비어 있음). 지금 판 `2419467365476049871`(14:13Z)로 `map` · `shot` 다시 — 그림은 앞서 받은 것과 같음. 390에서 DOM을 재어 대조:
| 항목 | Figma | 고치기 전 | 처리 |
|---|---|---|---|
| 카드 가격 줄 | 없음(날짜 + 제목) | "티켓 없음" · "무료" 등 한 줄(옛 Q63) | **뺌** — 공연홈 · 목록 둘 다(Q63 닫음, 🤖 되돌리기 `price=`) |
| 날짜 줄 높이 → 제목 간격 | 14.4 → 4 | 16(이동 표시 sm 16이 줄을 키움) | 날짜 줄 높이 14.4 고정, 표시는 넘쳐 그림 |
| 정렬 | "공연임박순" + chevron-down 12(간격 4) | 글자만 | ▾ 그림(누를 수 없음 그대로) |
| 공연홈 마지막 섹션 ↔ 푸터 | 32 + 41 | 64 | 72(32 + 40 토큰) |
| 검색칸 342×44 · 안내 14/500 · 아이콘 20 · 위 16 | 같음 | 같음 | — |
| 태그 칩 61×32 · 간격 16 · 라벨 ↔ 토글 8 · 줄 아래 16 | 같음 | 칩 63(글자 폭) | — |
| 격자 열 · 행 16 · 포스터 163×230 r8 · 메타 10 | 같음 | 같음 | — |
| 긴 제목 2줄 말줄임 · 지난 공연 칩(왼쪽 위 8/9 · #EEEEED · #8E8D89) · 날짜 #B8B7B3 · 제목 #5F5E5A | 같음 | 칩 위 8(Figma 9 — 토큰 8) | — |
| ↑ 40 · 오른쪽 24 · 그림자 | 같음 | 같음 | — |
1440은 GUI 프레임이 없어 PC 와이어 배치 그대로(공연홈 `626:19888` · 목록 `640:1032`).
- 검사: vitest related 391/0 · QA `home` 10/0 · `events` 23/0 · e2e `home` · `event-list` · `legal` · `a11y` · `shell` 159/0.
- #198 정정: 관제탑 검토로 `Color/status/warning 2`(`VariableID:862:612`, Light Yellow/300)가 생긴 것을 확인 → 토큰 `status.warning2`, 코멘트 `55:410`에 정정 답글 `1999172444`(노이슈).


## #208 — 거절 알림을 읽으면 티켓탭 거절 띠도 풀기(2026-11-08 밤, `fix-208-refused-bar` #209)

백엔드 답 #208(티켓탭 "NEW" 띠 규칙)을 코드와 대조했다. 뜨는 조건 · T-2로 승인 띠가 풀리는 것 · O-3으로 거절 띠가 풀리는 것 · [티켓보기] 목적지는 이미 맞았다. 어긋난 곳은 하나 — 알림을 읽은 뒤 T-3을 무효화하는 판정이 승인 알림(`ORDER_APPROVED`)만 봐서, 거절 알림(`ORDER_REFUSED`)을 읽어도 같은 화면에서는 거절 띠가 남았다.

- `notification-kind.ts` `isApprovalNotification` → `affectsTicketNotice`(`ORDER_APPROVED` · `ORDER_REFUSED`). 승인만의 뜻으로 쓰는 곳이 `useReadNotifications` 말고는 없어 이름을 바꿨다. `ReadContext.approval` → `ticketNotice`.
- mock: PN-3로 거절 알림을 읽으면 그 주문이 T-3 `refusedOrderUuids`에서 빠진다(`markRefusedRead` — 서버와 같은 동작). `NOTIFICATION_ID.refused`(112), 테스트용 `markNotificationUnread`.
- 테스트: `notification-rules` 판정이 `[ORDER_APPROVED, ORDER_REFUSED]` · `useNotification` "거절 알림을 누르면 T-3을 다시 읽어 거절 띠가 풀린다"(승인 띠는 그대로) 더함 — 고치기 전 코드에서 실패하는 것을 확인. "다른 알림은 T-3을 다시 읽지 않는다"는 그대로.
- 문서: `api-contract.md` G11/T-3 `refusedOrderUuids` 줄에 #208 답 요약.
- 검사: typecheck · 바꾼 파일 lint · vitest related 2720/0.
- ego-browser(dev:mock 3153, 임시로 거절 띠 시드): `/tickets` 390 거절 띠 → 메뉴 → 알림함 → 거절 알림 → 뒤로 `/tickets` — 거절 띠가 풀리고 승인 띠가 보임. 1440도 같음. 화면 변경 없음.

## 티켓탭 상태 칩 하나(GUI대로) · 맨 위로 ↑ 지금 코드대로 확정(2026-11-08 밤, `fm-ticket-chip` #210)

디자인 확인 요청 페이지(GUI `1262:41`) 카드 두 장의 사용자 결정(2026-11-08).

- **카드 `1262:286` 티켓탭 상태 칩 여러 개 → GUI대로.** GUI `908:11275`(한 주문 2장 이상) · `939:25755`(공연중)는 카드 오른쪽 위 칩 하나 · 개수 없음. 와이어(`455:8958`)를 따라 칩을 쌓고 "승인대기 2"처럼 개수를 붙였던 `TicketStateChips` → `TicketStateChip`(칩 하나). 고르는 규칙은 모델 `cardChip(group, selectedTicket)`(`ticket-groups.ts`) — `StateCount`/`stateCounts`와 `TicketGroupView.counts`는 다른 곳에서 안 써서 지우고, 티켓 없는 묶음용 `headState(counts)`만 남김. 목록 역할 · "상태별 개수" 이름은 뺐다(칩 글자가 카드 버튼 이름에 그대로 들어간다).
- **카드 `1262:272` 맨 위로 ↑ 보이는 때 → 지금 코드대로**(화면 절반 넘게 — `ScrollTopButton` `SHOW_AFTER_VIEWPORT = 0.5`). 코드 변경 없음, design-requests Q222로 닫음, gui-screens 공연홈 · 공연 리스트 줄.

**결정(🤖 Claude 판단)**
1. 섞인 주문의 칩 = 지금 페이저로 보고 있는 티켓(`useTicketTab.selectedTicket`)의 상태 — GUI에 없음. 되돌리기 쉬운 쪽(규칙 한 함수). 공연 중이면 그 티켓이 승인완료일 때만 "공연중 ON AIR"(전에는 공연 중이면 늘 ON AIR + 나머지 칩). 되돌리기: `cardChip`. design-requests Q223.

**Figma 코멘트**: GUI `908:22655` 스레드 `1989727894`에 답글 `1999179659` "[개발 · Figma대로 고침 2026-11-08] 여러 상태가 섞인 카드 … → 노이슈".

**테스트**: unit `ticket-rules` (섞인 주문 칩 하나 · 티켓마다 바뀜 · ON AIR · 발급 완료 · `headState`) · `useTicketTab`(select 1 → 2 → 3에 칩이 승인완료 → 선물 대기중 → 선물완료). QA `tickets` TIX-1/1b/2/3(칩 하나 · 개수 없음) · TIX-4(2/3 → 3/3 넘기고 닫으면 칩 "선물완료") · TIX-12(공연중 ON AIR 하나). e2e `tickets` "섞인 주문도 칩 하나 — 페이저로 넘기면 바뀐다".

## 공연홈 "두둥 소개" 빈 카드 · 푸터 SNS 목적지 확정(2026-11-09, `fm-home-intro` #211)

사용자 결정 2026-11-09 두 가지.

- **두둥 소개 → 빈 카드.** GUI 공연홈 `759:22549`(제목 "두둥 소개" + ↗ + 파란 상자)를 Figma 값대로 그렸다: 제목 Heading/md emphasized(`14:361`) · ↗ DS `ic_diagonal` outline 24(`1383:7790`) · 간격 12, 제목 ↔ 카드 16, 카드 `759:22571` 342×258 · 모서리 12(`radius[4]`) · #5B85FF(히어로 뒤 사각형과 같은 직접 값 — `FIGMA-CUSTOM`), 위 섹션(`759:22572` itemSpacing)과 32, 푸터까지 72 그대로. `<section aria-label="두둥 소개">` + `h2`, ↗와 카드는 장식(`aria-hidden`) — 링크 · 버튼 · 포커스 없음.
- **푸터 SNS 목적지 = v1 코드 — 확정.** `Gosrock/DuDoong-Front` `shared/ui/src/components/Footer/index.tsx@feda26a`의 세 주소(github.com/Gosrock · instagram.com/dudoong_official/ · pf.kakao.com/_xiaLWxj)와 `LegalFooter` `SNS_LINKS`가 같다 — 코드 변경 없음. design-requests Q221 닫음.

**근거**: 공연홈 `759:22391`은 지금 판(GUI 2026-11-08T15:01Z, `2419484197470932907`)에서 Ready가 아니다(`ready --contains` 밖). 사용자 지정 근거(2026-11-08, `1386:28711` 묶음 — "여기 Ready for dev")와 이번 사용자 지시로 그렸다.

**결정(🤖 Claude 판단)**
1. ↗ 아이콘은 Figma에 있어 그대로 그리되 누를 수 없다(목적지 없음). 되돌리기: `HomeView` 두둥 소개의 `Icon` 줄을 지운다.
2. 카드의 노이즈 효과(Figma NOISE 0.6 · 검정 15%)는 CSS로 옮기지 않았다 — 내용이 들어올 때 디자인을 다시 받는다.
3. PC(1024~)는 GUI 없음 — 와이어 `626:19888` 본문 1200 폭에 같은 높이 258, 위 간격 48 · 제목 ↔ 카드 24(캐러셀 섹션 PC 값과 같게). 되돌리기: `HomeView.css.ts` `intro` · `introCard`.

**Figma 코멘트**: GUI `759:22549` 스레드 `1989724414`에 답글 `1999189200` "[개발 · 2026-11-09] 빈 카드로 그렸습니다(사용자 결정). …" · GUI `1383:3434` 스레드 `1999167395`에 답글 `1999189205` "[개발 · 확정 2026-11-09] v1 운영 주소 그대로 → 노이슈 — 완료 처리해 주셔도 됩니다."

**테스트**: QA `home` HOME-1에 "두둥 소개는 제목 + ↗ + 빈 카드이고 누를 곳이 없다" 단계(링크 · 버튼 0). QA `home` 10/0 · e2e `home` · `legal` 26/0.
- ego-browser(dev:mock 3155): 390 — 카드 x24 · 342×258 · 모서리 12 · rgb(91,133,255) · 위 32 · 제목 ↔ 카드 16 · 푸터까지 72(Figma와 같음). 1440 — 카드 x120 · 1200×258, 섹션 안 포커스 가능한 것 0.

## 카트라이더체 웹폰트(2026-11-09, `fix-kartrider-font` #212)

사용자 결정 2026-11-09 — "사용해도 되는 라이선스야"(눈누 https://noonnu.cc/font_page/1284). 그동안 라이선스 확인 전이라 불러오지 않아 설치된 기기에서만 Figma 모양이었다(스테이징에서 사용자가 발견).

- **라이선스**: 넥슨 브랜드 가이드 서체 페이지(https://brand.nexon.com/ko/ci-brand-guidelines/typeface, FAQ) — 모든 권리 넥슨코리아 · 무료(상업 사용 가능) 사용 · 배포 · "서체의 본 저작권 안내를 포함해서 … 임베디드 폰트로 사용" 허용 · **폰트 파일을 수정 · 편집해 재배포 금지 · 글꼴 자체 유료 판매 금지** · 출처 표기 권장. 눈누 요약표도 임베딩(웹사이트 서버 내 폰트 탑재) 사용 가능. 원문은 `src/ui/fonts/kartrider/LICENSE.md`, 고지는 `THIRD_PARTY_NOTICES.md`.
- **파일**: 공식 zip `brand.nexon.com/resources/NEXON_Kart_Gothic.zip`(TTF · OTF만, woff2 없음)의 `OTF/Kor/NEXON Kart Gothic Kor OTF ExtraBold.otf` 하나(1,403,452 B — 한글 11,172자, Kor TTF는 5.3MB라 OTF). 수정 금지라 woff2 변환 · 서브셋을 하지 않았다. 굵기는 코드에서 display를 쓰는 곳(`title` 800 · ConcertCard 제목 Figma ExtraBold)이 모두 800이라 한 벌.
- **적재**: `src/ui/theme/fonts.ts` `localFont({ weight: '800', display: 'swap', preload: false, adjustFontFallback: false, variable: '--font-kartrider' })` → 루트 레이아웃 `<html className>`. `tokens.css.ts` `font.display` = `var(--font-kartrider, "Kartrider Kor"), Pretendard…`. ConcertCard 제목 `fontWeight: 800`(전에는 headingMd2Emphasized의 700 — Figma ExtraBold).
- **preload**: next/font는 루트 레이아웃에서 부르면 모든 라우트에 preload를 단다(설치 문서 `font.md` Preloading) — 1.4MB를 모든 화면이 받지 않도록 `preload: false`. 브라우저는 이 글꼴로 그릴 글자가 있을 때만 받는다(ego-browser: `/notices`에서 `kartrider` unloaded · otf 요청 없음).
- **CSP**: `font-src 'self' data:`(`src/utils/csp.ts`) — 같은 출처 `/_next/static/media/*.otf`라 그대로 된다(e2e CSP 위반 수집 통과).
- **Storybook**(Vite라 next/font 없음): `.storybook/fonts.css`가 같은 파일을 `@font-face`로 걸고 `--font-kartrider`를 정한다.
- `adjustFontFallback: false` — 기본 Arial 대체 글꼴은 한글이 없어 시스템 글꼴로 그려진다. 대체는 스택의 Pretendard.

**결정(🤖 Claude 판단)**
1. OTF를 그대로 둔다(woff2 아님) — 라이선스 "수정 · 편집하여 재배포 금지". 눈누 CDN의 woff2(projectnoonnu)는 넥슨 배포 형태가 아니고, CDN 직접 링크는 CSP · 가용성 때문에 쓰지 않는다. 되돌리기: 넥슨이 woff2를 배포하면 `fonts.ts` `src`만 바꾼다.
2. ConcertCard 제목 굵기 700 → 800(Figma ExtraBold · 적재 파일과 같게). 받기 전(swap) Pretendard도 800으로 보인다.

**테스트**: typecheck · eslint · `vitest related` 357/0. ego-browser(dev:mock 3156): 공연홈 · 공연 리스트 카드 제목 computed `kartrider, "Pretendard Variable", …` 800, `document.fonts` `kartrider` 800 **loaded**, preload 링크 0 — Figma 공연홈 `759:22391`과 390 나란히 같은 글꼴. 1440 공연 리스트도 같음.

## 카트라이더체 — 공연 카드 화면에서만 미리 받기(2026-11-09, `fix-kartrider-preload` #214)

사용자 결정 2026-11-09 — #212의 `preload: false`는 카드가 그려질 때 받기 시작해 잠깐 Pretendard로 보였다가 바뀐다. 미리 받되 **공연 카드가 있는 화면에서만**(모든 화면에 1.4MB를 받게 하지 않는다).

- **라우트**: ConcertCard를 첫 화면에 그리는 page — `/`(`HomeView`) · `/events`(`EventListView`) · `/hosts/[hostId]`(`HostHomeView` → `HostEventCard`). `title` 프리셋만 쓰는 화면(호스팅 대시보드 · 선물 랜딩 · 티켓 상세 등)은 지금처럼 쓸 때 받는다.
- **방법**: 정의는 루트 레이아웃의 `fonts.ts` 하나(`preload: false`) 그대로 — `--font-kartrider`는 모든 화면에 있다. 위 세 page가 `<KartriderPreload />`(`src/ui/theme/KartriderPreload.tsx`, `'use client'`)를 그린다 — `<link rel="preload" as="font" type="font/otf" crossOrigin="">`, React가 `<head>`로 올린다. href는 같은 otf를 Turbopack `type: 'asset'`(설치본 `turbopack.md` "Module types", `next.config.ts` `turbopack.rules['*.otf']`)으로 import한 URL — next/font가 내보낸 파일과 **같은 URL**(Turbopack이 한 모듈로 묶음, 빌드 산출물 otf 1개 · kartrider `@font-face` 1개). 빌드 해시를 손으로 적지 않는다. 공백은 `%20`으로(next/font 쪽 URL과 같게).
- `/events`는 `(app)` 레이아웃 `<Suspense>` 안에서 `useSearchParams`가 경계를 CSR로 넘겨 그 안의 `<link>`가 HTML에 실리지 않는다 → page가 `EventListView`를 `<Suspense>`로 한 겹 더 감싸고 `KartriderPreload`는 그 바깥에 둔다. `(public)` 두 page는 그대로(Suspense · loading 없음, `instant = false` 유지).

**고른 이유(🤖 Claude 판단 — 시험 빌드로 확인)**
1. next/font에는 "정의 하나 + 라우트별 preload" 방법이 없다 — preload 범위는 폰트 함수를 부른 파일(설치본 `font.md` Preloading, Turbopack 매니페스트는 page 엔트리마다 그 그래프의 `.p.` 파일). 루트에서 `preload: true`면 모든 라우트(`/notices`에도 Link 헤더), 라우트마다 `localFont`를 다시 부르면 `.p.otf`와 `@font-face`가 두 벌.
2. `ReactDOM.preload()`(서버 page)는 뺐다 — 힌트가 RSC 응답(`HL`)에 실려, 셸 링크가 `/events`를 prefetch하기만 해도 `/notices`에서 1.4MB를 받았다. 서버 컴포넌트의 `<link>`도 정적 라우트(`/events`) RSC에 `HL`로 실렸다. 클라이언트 컴포넌트는 RSC에 참조만 실려 prefetch로는 받지 않는다.
3. 되돌리기: 세 page의 `<KartriderPreload />`(+ `/events`의 Suspense)와 `next.config.ts` `turbopack.rules`, `KartriderPreload.tsx` · `src/ui/fonts/otf.d.ts`를 지운다.

**테스트**: e2e `font-preload`(신규 — 카드 라우트 3곳: 응답 HTML `<head>` otf preload 1개 · preload URL = `@font-face` src · otf 요청 1번 · `kartrider` loaded / `/notices` · `/tickets` · `/login`: head · Link 헤더 preload 0, networkidle까지 otf 요청 0) + `home` · `event-list` · `host-home` · `seo` · `security`(CSP) 70/0. QA `home` 10/0 · `events` 23/0 · `host-home` 14/0. typecheck · eslint.
- ego-browser(dev:mock 3157, 390 · 1440): `/` · `/events` · `/hosts/11` head preload · otf 요청 initiator `link`(시작 41~232ms, FCP 92~416ms보다 먼저) · `kartrider` loaded · 카드 제목 카트라이더체. `/notices` 캐시 끄고 otf 요청 0 · unloaded. `/tickets`(비로그인)는 preload 없이 화면 글자로 받는다(initiator `css`, 전과 같음).

## P13b-GUI — QR 체크인 와이어 → GUI(2026-11-14, `p13b-gui-qr` #241)

Design Sync #215~#234(Nemin, 2026-11-12 판 GUI `2421002327746762064`) — 페이지 ↳QR체크인 `724:5257` Ready 99장 + 참고 프레임 2(카드 13종 `1362:1695` · 결과 매핑 가이드 `1411:7760`, Ready 아님 — 매핑 근거로만). 와이어 구현(P13b-V #62)을 모양 우선으로 바꿨다. 같은 DOM, 1024부터 PC(CSS로).

- **본문**: 모바일 12/24 · 사이 16, PC 28/24 · 사이 20(최대 폭 640을 뺐다 — GUI PC는 본문 1124 전체). 통계 칸 r20 · 라벨 위 숫자 아래(모바일 18 · PC 24), 막대 12h r6.
- **탭**: DS `tab`을 덮어쓴 밑줄 없음 · 두 폭 모두 16 → `TabList` 새 prop `underline={false}`(src/ui, 기본값 그대로).
- **카메라 자리**: 모바일 400 · PC 442, r24. 영상이 나오면(`playing`) 검정 + 스캔 가이드(네 꺾쇠 180 · 250, 전체화면 240 · 360) + 안내 알약 + 오른쪽 위 흰 원 [⤢](44 · 56). 켜는 중(코드 받는 동안 스피너 → 권한 대기 "카메라를 켜는 중이에요" → 6초 뒤 "카메라가 켜지지 않나요?") · 실패 5종은 회색 자리에 `ic_camera` / `ic_camera_disable` 48 + 제목 + 설명 + [다시 켜기]. 라이브러리 파인더는 끄고 Figma 가이드를 그린다. [⤢] · 가이드 · 알약은 영상이 나올 때만(Figma 켜는 중 · 실패 프레임에 없음).
- **결과 카드**(`1362:1295`) — `model/scan-card.ts` 표(매핑 가이드 13 → 10): 확인 중(보라 스피너) · 입장 완료 · 이미 입장("{입장 시각} 입장") · 선물 대기 · 취소됨(티켓 정보 판) · 이 공연 티켓 아님(5 다른 공연 + 7 티켓 QR 아님) · 입장 처리 실패(6 UNKNOWN + 9 네트워크 + 10 서버, [다시 시도]) · 준비중·지난 공연 · 권한 없음 · 공연 없음([다음 스캔]). 카드 자리: 모바일 좌우 · 아래 12, PC 480 가운데 · 아래 24, 전체화면 모바일 16/34 · PC 480/40. 결과가 뜨면 [⤢] · 알약을 내리고 가이드는 확인 중 · 전체화면에서만 남긴다. 경고 아이콘은 노랑 `status/warning 2`(QR 전용 `scan-tone.ts` — 셀프 체크인 공용 짝은 그대로).
- **공연 상태 막힘**(`1360:25870`): 두 탭 모두 회색 자리 · 카메라 금지 아이콘 · 회색 제목. 티켓 번호 칸은 숨김(그대로).
- **관객이 스캔**: 회색 자리 · 흰 판 230 r24 · QR 156 · 안내 `Label/lg`(마침표 없음). 전체화면(`1360:27107`) 회색 바탕 · 로고 · 공연 이름(카트라이더 48) · 큰 QR 판 · 안내 `Heading/2xl` · [✕].
- **티켓 번호**(`1368:4838`): 구분선 아래, PC는 왼쪽 480 입력 · 오른쪽 결과 카드. 처리 중은 [입장 처리] 스피너, 결과 카드(흰 판 · 테두리 · r16)는 머리(아이콘 24 · 제목 · 설명) + 관객 정보(번호 `Label/sm` · 이름 `Heading/lg` · 티켓) — 결과가 있으면 도움말을 내린다. 입장 완료는 "본인이 맞는지 확인해 주세요" + [입장 취소](매니저 이상) → 확인 창(GUI 문구 · Primary — 예매자 관리는 Warning) → 토스트 "입장 처리를 취소했어요."
- **아이콘**: DS `ic_camera` · `ic_camera_disable` · `ic_expand`(반영 대기였던 것) — `ic_expand`는 24×28 틀을 24 틀로 옮김.

**L 변경**(model · 단위 테스트, 이 PR)
- `useHostScan.retry()` — 알 수 없는 결과(`UNKNOWN`)도 같은 값을 다시 보낸다(가이드가 [다시 시도] 카드로 묶음).
- `useTicketNoCheckIn` — `entranceCancel { can, run, pending }`(Q-3 `cancelEntranceMutation`, 매니저 이상 · 공연 OPEN/정산중, 결과 상태에 `ticketUuid`). 성공 → 카드 지우고 통계 다시 읽기, `IssuedTicket_400_9` · `400_3` · `404_1` → `stale`(카드 지움 + 안내), `Event_400_27` → 공연 상태 안내. 확인 창 계약(patterns §6) — `failed`면 열린 채.
- `useSelfCheckInQr.guidance` — 호스트 스캔도 막힌 공연(준비중 · 지난 · 모르는 상태)은 두 탭이 같은 말(GUI), 정산중만 셀프 안내 + 힌트.
- `camera-errors` — 문구를 Ready 화면 글자로, 브라우저 미지원도 [다시 켜기](다섯 화면 모두 버튼).
- 새 `model/scan-card.ts`(결과 → 카드 표) — 서버 원인은 `cause`로 남긴다(가이드 "매핑은 화면 쪽에서만").
- `normalizeTicketNoInput`(hosting/shared) — 번호 모양 `T?숫자`(대소문자 무시)가 아니면 보내지 않고 칸 오류(GUI `_7_번호 형식 오류` `1368:6774`, 관제탑 검증 #241 — `abc`가 서버로 가 "이 공연 티켓이 아니에요"가 뜨던 것). 참고: mock 입장 취소는 예매자 저장소 티켓만 되돌려 관객 저장소 번호(T10000xx)는 404 안내 — 손대지 않음(관제탑 "막지 않음").

**결정**
- 🤖 Claude 판단 — 관객 탭 정산중(그려지지 않음): 막힘 모양 + 셀프 안내 + "[호스트가 스캔]…" 줄 / 근거: 정산중은 호스트 스캔이 되는 유일한 막힘이라 다음 행동이 필요 / 되돌리려면 `useSelfCheckInQr` hint를 null. Figma 코멘트 `1360:25654`(Q224).
- 🤖 관객 전체화면 모바일 · 관객 기본 데스크탑(그려지지 않음): 데스크탑 전체화면 순서를 줄여서(제목 28 · 안내 20) · 모바일 기본 QR 판 그대로 / 되돌리려면 `audienceTitle` · `audienceCaption` 크기. 코멘트 `1360:27107`(Q225).
- 🤖 [입장 취소] 일반 멤버 숨김 · 이미 바뀐 티켓은 확인 창 닫고 토스트(예매자 관리 말) / 근거: Q-3 매니저 이상(`can`) · patterns §11 / 코멘트 `1368:4838`(Q226).
- 권한 없음 문구 — 가이드 "이 공연의 …"와 Ready 카드 "공연의 …"가 다름 → Ready 화면 글자. 코멘트 `1411:7760`(Q227).
- 🤖 결과 카드 자리 · 가이드 꺾쇠 길이(42 · 62) · 안내 알약 아래 여백은 Figma 절대 좌표를 재서 토큰으로(12 · 16 · 24 · 34 · 40). 전체화면 [✕]은 안전 영역 아래.
- 번호 오류 문구는 DS Input 칸 아래(입력 폭) — Figma는 줄 전체 폭(`1368:4839`). 모바일 390에서 한 줄로 들어가 차이 없음.

**Figma 코멘트**(2026-11-14-impl): 답글 — 와이어 `424:11950`(탭) · `424:11945`(결과 · 실패 · 권한) · `424:12001`(관객 QR 못 보일 때) · `424:11941`(티켓 번호), 모두 노이슈. 새 코멘트 — `1360:25654` "[개발 · 디자인 없음] 관객이 QR 스캔 — 정산중 공연" · `1360:27107` "[개발 · 디자인 없음] 관객이 스캔 전체화면 — 모바일 · 데스크탑 기본 화면" · `1368:4838` "[개발 · 디자인 없음] 티켓 번호 결과 카드 — [입장 취소]가 안 될 때" · `1411:7760` "[개발 · 확인] 매핑 가이드 — 권한 없음 문구".

**디자이너 코멘트 답글**(관제탑 전달, 2026-11-14): `1368:4838` "본인이 아닐경우" → [입장 취소]로 반영(노이슈) · `1362:1695` "수락해도 되지 않나 / 어짜피 QR이 안나옴" → 선물 대기 입장은 서버 판정(지금 `GIFT_PENDING`) — 카드 유지, **백엔드 확인 필요**(PR 사용자 대기) · `1360:24325` "정산중 상태 딱히 구분하지 않아도 ok" → 호스트 스캔은 정산중을 구분하지 않음(반영, 노이슈), 종료 뒤 언제까지 입장(정산중 → 지난 공연 시점)은 **서버 정책 — 백엔드 확인 필요**.

**테스트**: 단위 `scan-card`(신규 — 가이드 표 13줄) · `useQrCheckIn`(UNKNOWN 다시 시도 · 관객 안내 기대값) · `useTicketNoCheckIn`(입장 취소 성공 · stale · 일반 멤버) · `camera-errors` 기대값. 스토리 Tabs `NoUnderline`. QA `hosting-qr` 18/0(데스크탑 1440으로 찍음, 문구 · 카드 · 입장 취소 단계 더함). e2e `hosting-checkin`(실패 문구 기대값만) · `a11y` · `legacy-urls` · `hosting` · `security`. ego-browser(dev:mock 3162, 390 · 1440): 기본 · 권한 필요 · 티켓 번호 결과 · 관객 QR · 지난 공연(두 탭). 가짜 카메라(Playwright headless)로 검정 카메라 · 결과 카드 · 전체화면 · 관객 전체화면 · 확인 창.

**2026-11-15 이어서(`design-246-248` #250 — Design Sync #246~#248 + 디자이너 답글 4개)**: 탭 이름 [호스트가 스캔] · [관객이 스캔](#247 — e2e · QA · 스토리 접근성 이름 기대값만) · 정산중 관객 `1447:24001`(#246 — L 변경: `SELF_CHECK_IN_BLOCK_MESSAGE.ended`를 화면 글자로, `useSelfCheckInQr.hint` · `SELF_CHECK_IN_ENDED_HINT` 뺌) · 관객 1440 `1447:24498`(#248 — QR 판 PC 250 · QR 169, 모서리 26.09 → 24 토큰) · 권한 없음 "공연의 입장 처리 권한이 없어요"(`HOST_SCAN_FAILURES.forbidden`, Q227) · [입장 취소] 이미 바뀜 토스트를 `hosting/shared/model/cancel-entrance-messages.ts` 하나로(예매자 관리 · QR 같은 말 — `qr` → `guest` import는 경계 규칙이 막아 shared에 둠, Q226). 결정: 🤖 Claude 판단 — 1440 프레임은 [호스트가 스캔]이 선택돼 있고 아래 티켓 번호 칸이 있지만 모바일 관객(`1360:25912`)과 달라 복사 흔적으로 보고 관객 탭 선택 · 번호 칸 없음으로 둠 / 되돌리려면 `QrCheckInView`의 `mode === 'host'` 조건을 뺀다 — 코멘트 `2008391963` 답글로 물음. 🤖 Claude 판단 — 카메라 안내 설명 속 "[관객이 QR 스캔]"은 Ready 글자 그대로(Q228, 코멘트) / 되돌리려면 `camera-errors.ts` 세 줄. 정산중 화면의 "끝난 공연은 수정할 수 없어요" 띠는 공연 스코프 레이아웃 몫이라 범위 밖. ego-browser는 호스트 탭이 카메라 권한 창을 띄워 멈춤 → 가짜 카메라 headless Playwright로 390 · 1440 확인.

## Figma 코멘트 정리 2026-11-14(`figma-comments-1114` #242)

관제탑이 고른 GUI 파일 디자이너 코멘트 중 개발 답이 없던 7스레드(2026-11-07~11-14). QR 체크인 스레드(`1999138328` · `1999140639` · `1999167018`)는 `p13b-gui-qr` 몫이라 건드리지 않았고, 디자이너끼리 쓴 메모(`1999012308` · DS `1999002162`)는 건너뛰었다.

- **`1989715592` 티켓 카드(`910:3358`) — 고침.** Nemin 11-11 "판매기간이 없는 경우는 … 실제로 구매가 가능한 시간까지를 적어둬야". 판매 기간 줄을 늘 두고, 끝을 정하지 않았으면 공연 시작 일시까지(`ticketSaleChipOf`와 같은 규칙 — 판매 종료 없음 = 공연 시작에 끝, 티켓 폼 "판매는 공연 시작 전까지만 가능해요"): `등록 즉시 ~ 공연 시작 전(26.11.21 19:00)` · `26.10.28 12:00 ~ 공연 시작 전(…)` · `등록 즉시 ~ 26.11.08 23:59`. `salePeriodText(start, end, eventStartAt)`(`TicketCard.tsx`) — 카드는 `TicketListView`에서 GE-3 `event.startAt`을 받는다. 줄 모양은 기간을 정한 카드와 같은 `s.line`(12/500 · 회색).
- **`1989835936`(`767:50048`) 등록 전 공연 티켓 '판매 예정' 칩** — 코드 그대로(`ticketSaleChipOf` `eventRegistered`). 답글 노이슈. design-requests에 해당 Q 없음.
- **`1989715585`(`793:2469`) 보라 FAB** — 답글 노이슈 + 완료 처리 부탁(REST에 코멘트 해결 API가 없다).
- **`1989708687`(`767:40044`) 상세 정보** — "지금 방식으로 좋습니다" → Q217(탭 10개 · 마지막 탭 삭제 흐림) 닫음, 미리보기 모달도 확정(design-requests §1 줄). 답글 노이슈.
- **`2004282087`(`1262:42` 디자인 확인 요청 페이지) "추가했어요"** — 페이지 카드 글은 11-08과 같다(디자이너 답이 카드 안에 없음). 카드가 가리키는 프레임을 11-08 판(`2419484197470932907`) ↔ 지금 판(`2421002327746762064`)으로 노드 JSON 비교: 바뀐 것은 `767:46535`(모바일 빈 목록에 "티켓 옵션이란?" — Q141) · `821:25116`(PC 빈 폼 [티켓 만들기] Normal → Disabled — Q143)뿐이고 둘 다 코드와 같아져 **Q141 · Q143 닫음**(코드 변경 없음, ego-browser 390에서 빈 목록 아닌 목록 화면에도 "티켓 옵션이란?" 확인). 그대로인 것: Q142(`955:2980` · `913:949`) · Q100(`1029:6888` · `7309` · `7706` · `980:24267` · `1029:8522` · `6920` · `7114`) · 개별 옵션 여백(`567:8532`) · 시트 아래 여백(`931:1314` · `994:1154`) · DS 4장(DS 파일 11-08 `2419480633727430228` ↔ 지금 — `37:44` · `36:24` · `758:1714` · `494:623` · `36:88` · `36:117` · `36:17` · `772:1207` 변경 없음). 11-08 뒤 새 Ready는 QR 체크인 101개 + `1413:10171`(#240 반영)뿐.
- **`1999165615`(`1175:21450` 아카이빙 CD 이미지)** — 설명 답글: 서버가 주는 GM-5 값(이름 · 포스터 · 시작 일시)으로 충분, CD 틀은 고정 PNG + 포스터 원 마스크(CSS) + 세로 이름 + 날짜 바코드. 저장용 한 장은 canvas 합성 — 포스터는 `/_next/image` 같은 출처 프록시로 받아 canvas가 오염되지 않게. 서버 기능 필요 없음. 코드 변경 없음(와이어 근거 그대로).
- **`1999156499`(`759:22391`) 푸터 연도 삭제** — 코드 `LegalFooter` · 지금 Figma `1383:3440` 모두 "© Dudoong All Rights Reserved". 답글 노이슈.

**결정(🤖 Claude 판단)**
1. 끝이 없을 때 문구 = "공연 시작 전(yy.MM.dd HH:mm)" — 디자이너는 "공연 시작시간이라든가 실제로 구매가 가능한 시간"까지만 말했다. 판매가 공연 시작 시각에 끝나므로(포함 아님) "~ 26.11.21 19:00"만 쓰면 그 시각까지 살 수 있는 것처럼 읽혀 "공연 시작 전"을 붙였다. 공연 시작 일시가 아직 없으면 "공연 시작 전"만. 시작이 없으면 "등록 즉시" 그대로(등록 순간이 정해진 일시가 없다). 되돌리기: `TicketCard.tsx` `salePeriodText`.
2. 관객 티켓 선택(GP-5)에는 판매 기간 줄이 없어 같은 처리를 할 곳이 없다(범위 밖).

**테스트**: unit `TicketCard.test.ts`(신규 — 기간 있음 · 둘 다 없음 · 끝만 없음 · 공연 시작 없음). QA `hosting-ticket` HT-2에 기간 줄 단계. e2e `hosting-ticket`.
- ego-browser(dev:mock 3172, `/hosting/events/101/tickets`): 390 — 세 카드 "등록 즉시 ~ 공연 시작 전(26.11.21 19:00)" 한 줄 · 12px 500 rgb(95,94,90) · 가로 넘침 없음. 1440 — 두 열 카드 같은 줄 높이 16.8.

## 응답 헤더 크기(2026-11-14, `fix-event-detail-header`)

스테이징(main `cee120a`)에서 공연 상세 `/events/[eventId]`가 모든 공연 · 없는 번호까지 nginx 502(0.05초). API · 다른 라우트는 200.

**원인(로컬 재현)**
- React 19 Fizz가 렌더 중 모은 preload(CSS `rel=preload; as="style"` · preconnect)를 `onHeaders`로 응답 `Link` 헤더에 싣는다. Next는 상한을 `reactMaxHeadersLength`(기본 6000자)로 준다(설치본 `reactMaxHeadersLength.md` — "리버스 프록시가 긴 헤더를 못 받으면 낮춰라").
- 공연 상세 HTML은 `<link rel="stylesheet">`가 31개다. vanilla-extract는 `.css.ts` 파일마다 CSS 모듈이 생기고 Turbopack 기본 청킹(`cssChunking: true`)이 라우트별로 합친 결과다 — 공연 리스트도 30개라 공연 상세만의 문제는 아니다. 차이는 렌더 방식: `/events` · 체크아웃 · 티켓탭 · 호스팅은 정적 셸(프리렌더)을 내보내 `Link`에 preconnect 하나뿐이고, 요청마다 끝까지 렌더하는 공연 상세(`instant = false`, Suspense 없음)와 공연홈 `/`만 CSS preload를 전부 헤더에 싣는다.
- **스테이징이 로컬보다 큰 이유는 `deploymentId`**: 이미지 빌드는 `GIT_SHA`를 넣어 정적 파일 주소마다 `?dpl=<40자 SHA>`가 붙는다(스테이징 `/events` HTML로 확인). `GIT_SHA=cee120a…`로 빌드해 스테이징 API에 붙인 standalone에서 공연 상세 앱 헤더 **4,470바이트**(`Link` 3,515자) — nginx 기본 `proxy_buffer_size`(4k)를 넘는다. 같은 빌드에서 `/`는 3,126바이트라 살아 있던 것도 맞다. nginx 에러 로그는 보지 못해 "too big header"는 추정 그대로.

**고친 것**: `next.config.ts` `reactMaxHeadersLength: 800`. 상한을 넘는 preload는 헤더에서만 빠지고 HTML `<head>`의 `<link rel="stylesheet">`는 그대로(31개 확인) — 브라우저는 HTML 첫 조각에서 같은 CSS를 받는다. CSS 청킹(`cssChunking: 'graph'`)이나 import 정리는 하지 않았다: 헤더 문제는 상한 하나로 라우트 · 청크 수와 상관없이 막히고, 청킹을 바꾸면 모든 화면의 CSS 순서 · 요청 수가 바뀐다.

**헤더 크기**(standalone, `API_INTERNAL_URL=https://staging.dudoong.com/api/v2`, 앱이 보내는 헤더 바이트 · `Link` 글자 수)

| 라우트 | 전(`GIT_SHA` 없음) | 전(`GIT_SHA` = 스테이징) | 후(`GIT_SHA` = 스테이징) |
|---|---|---|---|
| `/` | 2,271 · 1,316 | 3,126 · 2,171 | 1,670 · 715 |
| `/events` | 1,000 · 43 | 1,000 · 43 | 1,000 · 43 |
| `/events/59` | 3,075 · 2,120 | **4,470 · 3,515** | **1,670 · 715** |
| `/events/999999` | 3,075 · 2,120 | 4,470 · 3,515 | 1,670 · 715 |
| `/events/59/checkout` | 998 · 43 | 998 · 43 | 998 · 43 |
| `/tickets` | 999 · 43 | 1,000 · 43 | 1,000 · 43 |
| `/hosting/events/59/dashboard` | 998 · 43 | 998 · 43 | 998 · 43 |

스테이징 200 경로(`/events/59/checkout` 1,105 · `/events` 1,135)는 로컬 + nginx가 붙이는 `server` · HSTS · `x-frame-options` 등 약 110바이트로, 앱 헤더 자체는 같다.

**재발 방지**: e2e `response-headers.spec.ts` — 주요 7라우트를 Next 서버에 바로 물어 헤더 합 2,048바이트 미만 · `Link` 800자 이하. e2e 빌드에는 `GIT_SHA`가 없지만 고치기 전 공연 상세가 3,075바이트라 이것만으로도 실패한다.

**결정**
- 🤖 Claude 판단 — 상한 800 / 근거: 앱의 다른 헤더(CSP Report-Only 약 550 포함)가 약 950바이트라 800이면 `?dpl`이 붙어도 앱 헤더 약 1.7KB, nginx 4k 버퍼에 2KB 넘게 남는다. 배포 빌드에서 CSS preload 6개는 헤더에 남는다 / 되돌리려면 `next.config.ts`에서 줄을 지운다(기본 6000) — nginx `proxy_buffer_size`를 늘린 뒤에도 앱은 800을 유지하길 권한다(운영 nginx · 다른 프록시도 같은 위험).

**성능**(`scripts/perf-lighthouse.mjs`, 가짜 백엔드 · 느린 4G 시뮬레이션, 중앙값 전 3회 → 후 5회): 공연 상세 LCP 6.02 → 6.03초 · FCP 3.46 → 3.46 · CLS 0.055 그대로, 공연홈 LCP 11.56 → 10.96 · 체크아웃 6.77 → 7.53 · 그 밖 ±0.2초. 호스팅 대시보드 LCP 7.62 → 12.39초로 나왔지만 이 라우트는 `Link`가 바뀌지 않고(preconnect 하나), 같은 후 빌드에서 회차별로 6.7 / 12.5 / 12.5 / 11.7초로 갈렸다 — LCP가 클라이언트 조회 뒤 그려지는 포스터 자리 그림(`poster-placeholder`)이라 "Load Delay"가 6~11초로 흔들린다. 이 변경과 상관없는 측정 편차로 본다.

**테스트**: e2e 전체 697 통과 / 0 실패(건너뜀 39 — 새 `response-headers` 14 포함) · QA `event-detail` 22/0(수동 1) · ego-browser(standalone + 스테이징 API, 390 · 1440): 공연 상세 스타일 정상 · `<link rel="stylesheet">` 31 · 가로 넘침 없음(브라우저 `/api`는 로컬에 nginx가 없어 티켓 칸 · 헤더 "다시 시도"는 변경과 무관).

## 404 상태 코드 — 실서버(2026-11-14, `fix-notfound-status`)

관제탑 보고: 스테이징(main `50fded8`)에서 `curl -s -o /dev/null -w '%{http_code}'`로 `/events/999999` · `/hosts/999999` · `/notices/999999` · `/gifts/zzz`가 모두 200(본문은 not-found 화면 + `noindex` + `NEXT_HTTP_ERROR_FALLBACK;404`). e2e는 mock에서 404로 통과하므로 실서버에서만 깨진다고 봤다.

**확인 결과 — 버그가 아니라 결정된 동작.** curl 기본 UA(`curl/8.x`)는 브라우저와 같은 쪽이라 셸(200)을 받는다. e2e의 404 검사(`event-detail.spec.ts` · `host-home.spec.ts`)는 모두 크롤러 UA(`KAKAO_SCRAP_UA` · Googlebot 등)로 요청한다. 실서버 · mock 차이는 없다.

| 경로 | curl/8 · 브라우저 UA | Googlebot | 카카오(`facebookexternalhit` · `kakaotalk-scrap`) |
|---|---|---|---|
| 스테이징 `/events/999999` · `/hosts/999999` · `/notices/999999` · `/gifts/zzz` | 200 | **404** | **404** |
| 스테이징 `/events/59` · `/hosts/17` | 200 | 200 | 200 |
| mock standalone(e2e 빌드) `/events/999999` · `/hosts/999999` | 200 | **404** | — |
| mock standalone `/events/101` | 200 | 200 | — |

- 원인(설치본 Next 16.4.1 `01-app/02-guides/streaming.md` "The HTTP contract" · "Bots and crawlers › Cache Components"): Cache Components에서 방문자와 DOM을 읽는 크롤러는 빌드 때 만든 셸을 바로 받고, 셸과 함께 200이 나간다. 그 뒤의 `notFound()`는 상태를 바꾸지 못하고 `noindex`를 넣는다. 셸을 건너뛰고 끝까지 렌더하는 것은 `htmlLimitedBots`에 걸린 UA뿐 — tech-decisions §26(2026-11-01, 이슈 #90)에 적은 그대로다. Suspense · `loading.tsx` · `usePathname` 경계 · 응답 지연 · 백엔드 404 본문과는 상관없다(mock은 지연 없이도 브라우저 UA 200).
- `(public)` 규칙(Suspense · `loading.tsx` 없음, 페이지마다 `instant = false`)은 그대로 지켜지고 있다 — 크롤러 404가 그 결과다.

**결정(사용자 결정 2026-11-14)**: 지금대로 둔다 — 코드 변경 없음, 문서만. 기각한 두 길: ① `src/proxy.ts`가 네 경로마다 백엔드에 먼저 물어 브라우저에도 404 — 요청마다 백엔드 호출 하나 · TTFB 증가 · 페이지 조회와 결과가 어긋날 수 있음 ② `htmlLimitedBots: /.*/` — 모든 화면에서 정적 셸 · 즉시 이동을 잃음(§26에서 이미 기각).

**검사**: 새 e2e 없음(크롤러 404 · 브라우저 200 + `noindex`는 이미 `event-detail.spec.ts` "카카오 크롤러 계약" · "없는 공연은 not-found 화면(noindex)" · `host-home.spec.ts`가 본다). 상태 코드 확인 명령은 크롤러 UA로: `curl -s -o /dev/null -w '%{http_code}' -A 'Googlebot/2.1' https://staging.dudoong.com/events/999999` → 404.

## DS #251 — `ic_link` 아이콘 크기(2026-11-15, `design-251` #255)

Design Sync #251(Nemin, `Design: 수정` · `Figma: 디자인 시스템`, 세트 `ic_link` `760:2837`, "아이콘 크기 수정함"). `ds_diff.py diff 2419464913593223537` → 지금 판 `2422010394129100162`(11-15T11:01Z).

- **바뀐 것**: 변형 `size=24, type=outline`(`760:2838`) 하나. 틀 24×24 그대로, 안쪽 `Vector`(`760:2850`)가 21.89×21.87 → 18.00×17.98, 자리 (1.06, 1.07) → (3.00, 3.01). 변형 추가 없음.
- **반영**: `/v1/images/0QD9tGSt8ZciDqe7ol2gYH?ids=760:2838&format=svg`를 `src/ui/icons/svg/link-outline-24.svg`에 넣고 `node src/ui/icons/generate.mjs` — `registry.ts`에서 `link/outline/24` 본문만 바뀜(98개 70종 그대로). 손으로 path를 고치지 않았다.
- **쓰는 곳**(ego-browser, `pnpm dev:mock` 3162, 390 · 1440 측정 — 틀 · 버튼 크기는 모두 그대로, 안쪽 그림만 줄어듦):

| 화면 | 근거 | 틀 | 안쪽 그림 전 → 후 | 버튼 |
|---|---|---|---|---|
| 선물링크 완료 [링크복사](`GiftActionSections`, GUI 구현됨) | GUI `908:13105` · `908:21508` — `ic_link` 인스턴스 18×18, 안쪽 13.5 | 18(`shareIcon`) | 16.4 → **13.5**(Figma와 같음) | 109×46 그대로 |
| 티켓탭 선물 취소 시트 [선물 링크 다시 보기](`TicketGiftButton`) | 디자인 없음(Q80) | 24 | 21.9 → 18 | 144×32 그대로 |
| 공연 상세 공유(`EventDetailView`) | 와이어 | 24 | 21.9 → 18 | 32×32(모바일) · 46×56(PC) 그대로 |
| 호스트 멤버 초대 링크 [링크 복사](`HostMembersView`) | 와이어 | 24 | 21.9 → 18 | 98×32 그대로 |
| 연락처 YOUTUBE(`ContactList`) | — | 24 | 21.9 → 18 | — |

**결정**
- 🤖 Claude 판단 — `design-system.md` 머리의 "동기화 기준 버전"을 올리지 않음 / 근거: 같은 비교에 나온 나머지(`ic_youtube` 새 세트 · Avatar 60 · 아바타 모서리 값 · Empty state medium 버튼 · `img_초대장_decline`)를 이 세션은 반영하지 않았다. 올리면 다음 비교에서 빠진다(§8 "범위 밖"에 적음) / 되돌리려면 기준 버전을 `2422010394129100162`로 바꾸고 범위 밖 줄을 반영 대기 표로 옮긴다.
- 🤖 Claude 판단 — 연락처 YOUTUBE 아이콘은 `link` 그대로 / 근거: 새 `ic_youtube`는 이슈가 없고 이 이슈 범위 밖 / 되돌리려면 `ic_youtube`를 뽑아 `ContactList` 대응표를 바꾼다.
- 화면 파일은 고치지 않았다 — GUI 구현 화면([링크복사])은 이미 Figma 인스턴스 크기(18)대로라 새 SVG만으로 같아짐.

**검사**: typecheck · `vitest related registry.ts` 42 파일 280 통과 · 스토리 `src/ui/icons` 6 통과 · QA `tickets` 20/0(수동 1) · `event-detail` 22/0(수동 1) · `gift` 14/0(수동 2) · e2e `tickets` · `gift-landing` · `event-detail` · `hosting-host` · `a11y` · `a11y-keyboard` 225 통과 / 0 실패(건너뜀 37).

## P10b 멤버 · 초대 GUI — 호스트 멤버 · 멤버 초대 · 초대 수락 와이어 → GUI(2026-11-15, `p10b-gui-members` #271)

Design Sync #263(마스터뷰 14) · #264(매니저 · 일반뷰 3) · #265(권한 안내 시트) · #266(초대 시트 5) · #267(초대 수락 8) · #268(이미 멤버 — Ready 표시 없음, 이슈 노드라 근거) · #269 중 `멤버 권한이란` `1418:39693` · `멤버 행` `1421:752` · `초대 대기 행` `1468:5362`(나머지 4개는 병렬 세션 `p5c-gui-host-home`) · #239(DS `img_초대장` · `_error`). Nemin 2026-11-15 12:12~12:24Z, **모바일만 Ready** — PC(1024~)는 와이어 배치 유지(🤖). 와이어(P10b-V #69 · 초대 링크 #138)를 모양 우선으로 바꿨다. 동작은 L 그대로(아래 "L 변경"만).

- **멤버 목록**(`1421:755`): 본문 위 8 · 세로 8. [ⓘ 멤버 권한에 대해서] 칩(28h · r12 · `surface/container` — GUI 로컬, `FIGMA-CUSTOM`). 멤버 행 76h(아바타 60 · 이름 `Heading/sm-emphasized` + " (나)" · 역할 `Body/sm` 색 — 마스터 `brand/primary` · 매니저 Teal 400 · 일반 `text/secondary-label`, 이제 "일반"도 보인다) + ⋮ 44. 호버(`1504:*` — 이슈 뒤 더해짐)는 좌우 12 넓은 회색 판 r12(포인터 기기만). [+] → `Fab`(검정 56, 접근성 이름 "멤버 초대하기").
- **⋮ 메뉴**(`1422:918`): DS dropdown 그대로, "멤버 삭제"는 빨강 아님(화면대로).
- **권한 변경**(`1422:1121` · `1452:42791`): [지금 권한(비활성 Input)] → [바꿀 권한 ▾ 매니저 · 일반](기본은 다른 역할). **양도**(`1422:1395`): "받는 멤버" 줄 없음 · [양도하기] Warning. **삭제**(`1422:1695`): 설명 없음 · [삭제하기] Primary. 토스트 문구는 각 완료 프레임.
- **권한 안내 시트**(`1452:54461`): `ResponsiveOverlay` flat(모바일 시트 · PC 모달) · 표(머리 아래 진한 선 · 줄마다 옅은 선, 열 39% · 17.5% · 17.5% · 26%, ✓ 20).
- **초대 시트**(`1422:1911` · `1423:4341` · `1467:5001` · `1427:4143` · `1476:6806`): flat 시트 · 제목 md2 · 설명 Body/md 진한색 · 이메일 + 역할 116 · 줄 아래 빨간 사유(`Label/md`) · 미가입이면 회색 상자(안내 `Label/sm` 3차색 + [초대 링크 만들기]) · 서버가 막은 이메일은 고치기 전까지 [초대하기] 비활성. **링크 시트**(`1427:4357` · `1427:4566`): 회색 상자(링크 한 줄 말줄임 · "만료일: 2026년 12월 11일") + [🔗 링크 복사하기] Primary, ✕로 닫음([확인] 없음). 설명은 한 문구(Q232 닫음). 토스트 "링크를 클립보드에 복사했어요."
- **초대 대기**(`1452:56710` · `1452:57010`): 위 16 · 제목 `Heading/md-emphasized` · 행 60(이메일 `Heading/sm` · "역할 · 만료까지" `Label/md`) · 행 사이 선. **초대 취소**(`1476:7882`): 설명 "보낸 초대 링크는 더 이상 쓸 수 없어요." · [닫기] · [초대 취소] Primary.
- **초대 수락**(`1427:4596`): 가운데 묶음(아바타 100 · 제목 "‘호스트’에서 역할로 초대했어요" · 회색 정보 상자 — 라벨 80 가운데 · 이메일 · 만료일) + 아래 [수락하기](위아래 36). 결과 6종(`1427:4638` · `4701` · `4746` · `4791` · `4836` + 링크 없음)은 DS `Empty state` medium(`EmptyState size="md"` 새 prop) + `img_초대장` / `_error` 150 + [Primary Large] 링크(호스트 홈 `/hosts/{id}` · 두둥 홈 `/`).
- **DS · src/ui**: `Illustration` `invitation` · `invitation-error`(#239) · `EmptyState` `size` · `Input` `invalid`(테두리만) · `formatKstKoreanDate(…, { weekday: false })`. 새 CSS는 `HostMembers.css.ts` · `HostInvitation.css.ts`(공용 `HostManage.css.ts`는 `page`만 씀 — 옛 멤버 클래스는 병렬 세션 파일이라 지우지 않음).

**L 변경**(model · 단위 테스트)
- `member-rules` `PERMISSION_GUIDE` — 행 · 문구 · 순서를 권한 안내 시트대로(10행: 모든 관리 화면 보기 · QR · 공연 쓰기 · 환불 계좌 · 엑셀 · 주문 처리(+ 입장 취소) · 호스트 홈 설정 · 멤버 추가 · 삭제(매니저 "일반만 가능") · 역할 변경 · 양도 · 공연 취소). 행이 여러 동작을 묶으면(`actions`) 모두 `can()`일 때만 가능. "호스트 삭제" 행은 여전히 없다.
- `hideRoleLabel` · `roleLabelHidden` 지움(GUI는 "일반"도 보인다).
- 초대 수락 L(`useHostInvitation`) — 이미 멤버면 수락을 스스로 한 번 부른다(위 결정, 단위 테스트 기대값 "누르지 않아도 accepted · 두 번째는 false"). 8장과 대응: ready ↔ `1427:4596`, accepted ↔ `4638`, invalid expired · used · missing ↔ `4701` · `4746` · `4791`, `landing.alreadyMember` · `result.alreadyMember` ↔ `4836`(V가 고름), 거절 `1470:5877` · `5905` ↔ 없음(서버 없음).

**결정**
- 🤖 Claude 판단 — 초대 시트 설명 "상대방 승인 후 멤버로 추가돼요." → "가입한 이메일은 바로 멤버로 추가돼요." / 근거: PH-7은 즉시 멤버(api-contract) / 되돌리려면 `InviteSheet` `description`. 코멘트 `1469:5793`(Q229).
- 🤖 [거절하기] · 거절 확인 · 완료 화면 · `img_초대장_decline` 넣지 않음 / 근거: #267 본문 "서버 미구현 · 회의 후 확정" — 데이터 계약 / 되돌리려면 서버가 생긴 뒤 `Page actions`에 [거절하기] + `openConfirm`. 코멘트 `1452:59109`(Q233), PR 사용자 대기.
- 🤖 이미 멤버 초대 링크는 초대 화면 없이 바로 "이미 멤버" 결과 / 근거: `1427:4836`이 결과 화면이고 수락해도 역할은 그대로(백엔드 #928). **수락(H-20)은 L이 스스로 한 번 부른다**(tap-review #271 — 안 부르면 초대 대기 줄이 남고 링크 소지가 자격이라 만료 전까지 남이 쓸 수 있다, `useHostInvitation` `autoAccepted`) / 되돌리려면 `ready` 분기의 `landing.alreadyMember` 처리를 지움.
- 🤖 멤버 삭제 · 초대 취소 확인 버튼 Primary(보라), 양도는 Warning(빨강) / 근거: R1 Ready 화면대로(#187 정리의 `intent="delete"`와 다름 — 그 표의 "멤버 삭제 · 초대 취소"는 이 화면에서 바뀜) / 되돌리려면 `openConfirm`에 `intent: 'delete'`.
- 매니저뷰에도 [+] — 처음엔 `1452:54924`에 없어 🤖로 두고 코멘트 `1452:54928`(Q231), 디자이너가 [+]를 더함(답 `2008671613`, 12:54Z) → 닫음, 코드 그대로.
- 링크 시트 설명 — 두 프레임 문구가 달라 코멘트 `1425:4739`(Q232), 디자이너가 `1427:4566`을 만든 직후 문구로 맞춤(답 `2008671618`, 12:55Z) → 한 문구(메일 발송 여부와 상관없이).
- 🤖 권한 변경 팝업에서 지금 역할을 고르면 요청 없이 닫힘(드롭다운에 지금 역할도 있다 — `1452:42791`).
- 🤖 PC(1024~): 멤버는 와이어 배치(폭 600 · 오른쪽 아래 FAB · 시트 대신 모달), 초대 수락은 같은 묶음을 342 가운데 · [수락하기]는 본문 아래.
- 매니저 역할 글자 대비 2.07:1 — 색은 그대로, e2e a11y `CONTRAST_PENDING_DESIGN`에 `#37c6cd #ffffff`. 코멘트 `1421:598`(Q234).
- 멤버 행 아바타는 지금 `Avatar`(캐릭터 grey · 사진) — "프로필 이미지 기본"(#269 `1452:40909`)은 병렬 세션이 만든 뒤 바꾼다.

**Figma 코멘트**(2026-11-15-impl): `1469:5793` "[개발 · 디자인 없음] 멤버 초대 시트 설명 문구" · `1452:56720` "… 초대 대기 목록에 들어오는 초대" · `1452:54928` "… 매니저뷰의 [+] 버튼" · `1452:59109` "… 초대 수락 화면 [거절하기]" · `1425:4739` "… 초대 링크 시트 설명 두 가지" · `1421:598` "[개발 · 디자인 확인] 멤버 행 '매니저' 역할 글자 대비".

**범위 밖**: 확인 팝업 폭 310(DS 다이얼로그) — Ready 화면은 342(390 − 48) · 관객 셸 모바일 헤더(로고 · 검색 · 티켓)는 GUI `basic title`(로고만)과 다름 · 권한 변경 드롭다운이 팝업 아래로 열림(GUI는 위).

**테스트**: 단위 `member-rules`(권한 표 기대값 — 시트 행) · 스토리 `EmptyState/Medium` · `Input/InvalidOnly`. QA `host-invitation` 14/0 · `host-settings`(멤버 시나리오 HS-5~ 기대값만, 설정 시나리오는 그대로) 34/0. e2e `host-invitation` · `hosting-host` · `a11y` · `legacy-urls` · `security` · `seo` · `hosting` — 기대값만 고침(테스트 지우지 않음; 이미 멤버는 "수락 → 결과"에서 "바로 결과 + POST 없음"으로).

## P5c · P10b 설정 GUI — 호스트 홈 · 공연 리스트 · 호스트 홈 설정 와이어 → GUI(2026-11-15, `p5c-gui-host-home` #272)

Design Sync #257 · #260 · #261 · #262 + #269 일부(Nemin, 2026-11-15 12:12~12:24Z — GUI 페이지 ↳호스트홈 `741:30895`, **모바일만 Ready**). 와이어 구현(P5c-V #67 · P10b-V #69)을 모양 우선으로 바꿨다. 같은 DOM, 1024부터 PC(CSS로). PC는 Ready가 없어 와이어 배치에 GUI 모양을 잇는다(🤖 Q233).

- **셸**: 페이지가 `SHELL_IMMERSIVE_ATTR`(`features/shared/shell/shell.css.ts`) 표시를 두면 관객 · 호스팅 셸이 **모바일** 로고 헤더와 그 자리(`barSpace`)를 숨긴다(`:has` + `useActivityMarker`). 호스트 홈(커버가 맨 위) · 호스트 홈 설정(Top app bar만)이 쓴다. 서비스 공지 배너는 그대로 위에 남는다. 병렬 `p10b-gui-members`도 같은 표시를 쓰면 된다.
- **호스트 홈**: 커버 390:246(없거나 못 불러오면 GUI 로컬 "커버 이미지 기본" `1452:40910` → `illustrations/host-cover-default.svg`) · 커버 안 흰 원 44 [←] [⚙](`HostCoverButtons` — 커버와 같이 스크롤돼 공지 배너와 겹치지 않음) · 커버가 64 밑으로 지나가면 고정 흰 Top app bar "← 이름 ⚙"(`HostHomeTopBar`, IntersectionObserver — 서버 HTML은 바 없음). 프로필 100(커버에 68 걸침, `Avatar fallback="host"` — "프로필 이미지 기본" `1452:40909`) · ♡ 44(관심이면 `brand/accent` 채움) · 이름 `title`(카트라이더) · 소개 `headingSm` 3줄 + [더보기 ⌄]/[접기 ⌃](`HostIntroduce` — 실제 높이로 넘침 판정) · 연락처 원 36(GUI "호스트홈_연락처" `1478:7210`) · 멤버 수 · 개설일(16 아이콘 · `labelMd`) · [멤버 >] Avatar 60 · [공연 리스트 >] 카드 163 · 빈 상태 "아직 등록한 공연이 없어요."(제목 > 없음) · [+] DS round(매니저 이상, `Fab` 모양 링크).
- **연락처**: 아이콘 줄 4개 이하면 모두, 넘으면 3 + ⋯(`contactIconsOf`). 아이콘 → 연락처 전체 보기 시트(`sheetVariant="flat"`, GUI "연락처 행" `1481:7193` — 원 36 · 유형 `labelSm` · 값 `headingSm` · 열 수 있으면 >, 가림 = 회색 · > 없음, 텍스트 = > 없음). 로그인 전 가린 값이 있으면 안내 상자 + [로그인 하기](replace). 로그인 전 가린 전화 · 이메일 아이콘 → `openConfirm` "로그인이 필요해요"(`1484:8106`) — [로그인하기]는 창이 닫힌 뒤(`useCloseOnBack` release) `push`로 로그인(닫히기 전 이동은 창이 기록을 되돌려 취소됨 — QA HH-10에서 잡음). 아이콘 대응(유튜브 DS `ic_youtube` · 기타 `ic_link`)은 호스트 홈 안 `HOST_CONTACT_ICON` — 공연 상세 `ContactList`(와이어)는 그대로.
- **공연 리스트** `/hosts/[hostId]/events`(새 화면, `(audience)/(app)` — 브라우저 무한 목록): `AudienceSubHeader align="start"`("← 공연 리스트", 새 prop) · 2열(사이 16 · 줄 24) · 준비중만 오른쪽 위 칩(`ConcertCard badgePlacement="end"` 새 prop, DS Concert state chip ready → `Chip` green weak) · [+](매니저 이상). PC는 칸 200 이상(🤖).
- **카드**: GUI 카드에 D-day · 지난 공연 칩이 없어 와이어 때 칩을 뺐다(준비중만). 날짜 줄 `2026.01.01 수요일 (18:00)`(공연홈과 같은 꼴 — `hostEventCardDate`).
- **호스트 홈 설정**: 제목 "호스트 홈 설정" · 셸 로고 헤더 없음 · 상단 바와 하단 [저장] 바를 모바일 화면 폭으로(`HostSettingsView.css` bleed) · 도움말 "호스트 홈에 보이는 정보예요." · 이미지 칸(`HostImageField` — 제목 `headingMd2Emphasized` · 프로필 160 · 커버 폭×180 · 채움 `surface/container` · 테두리 · r12 · 가운데 [이미지 업로드](Secondary md + `image-add`) · [기본 이미지로] · 실패 문구 + [다시 올리기] · 못 불러온 미리보기는 숨김). 일반 멤버는 버튼 비활성(Q53 그대로). "호스트 삭제하기"는 서버에 없어 그리지 않음. `stakeholder` `1478:9437`은 노드를 읽으니 연락처 10줄(유형별 placeholder · 줄마다 ✕ · [문의처 추가] 없음 = 최대) — L(`HOST_CONTACTS_MAX` 10 · `ContactRows`)이 이미 같아 변경 없음.
- **이미지 자르기**(새 동작, 의존성 없음): 파일을 고르면 "이미지 위치 조정"(`ImageCropSheet` — `ResponsiveOverlay` flat) — 자르기 칸 정사각 · `text/primary` 바탕 · r12, 가이드 밖 #0a0a09 85%(Figma 값), 프로필 흰 원 290/342 · 커버 흰 직사각(🤖 Q231 홈 커버 비율 390:246), 끌기(pointer · `data-vaul-no-drag`) · 확대 1~3([−] 막대 [+], GUI 로컬 "확대 축소" `1452:40749`), [다시 선택] · [적용]. 계산은 `model/image-crop.ts`(가이드 · 배율 · 끌기 한계 · 원본 영역 · 결과 크기 프로필 512 · 커버 1280 · PNG는 PNG 그 밖 JPEG 0.9), 그리기는 canvas `drawImage` → `File` → 지금 업로드 경로(PH-15 → S3 → PH-4). 서버 계약 변화 없음(JPEG · PNG만 — api-contract §1). JPG · PNG가 아니면 자르지 않고 훅이 그 자리 오류.
- **새 자산 · 컴포넌트 prop**: 아이콘 `youtube` filled(DS `ic_youtube` `946:1465` — 11-15 판 반영 대기였던 것, 사용자 허락) · 일러스트 `host-profile-default.svg` · `host-cover-default.svg`(GUI 로컬 컴포넌트 SVG 내보내기) · `Avatar` `fallback` · `ConcertCard` `badgePlacement` · `AudienceSubHeader` `align`.

**L 변경**(model · 단위 테스트, 이 PR)
- `host-home-rules` — `contactIconsOf`(4개 이하 모두 · 넘으면 3 + more) · `hostEventsHref`.
- `useHostHome` → viewer · 공연 목록을 `model/useHostEvents.ts`(`useHostViewer` · `useHostEvents`)로 떼어 공연 리스트 화면과 같이 씀(같은 캐시 · 같은 규칙, 값 그대로).
- `hosting/host/model/image-crop.ts`(새 — 자르기 계산).

**결정**
- 🤖 Claude 판단 — 연락처 아이콘 하나를 누르면 전체 보기 시트(로그인 전 가린 값만 로그인 필요 팝업) / 근거: 그려진 것은 ⋯ · 로그인 필요뿐, 시트가 값을 보여 준다 / 되돌리려면 `HostHomeView` 아이콘 `onClick`. 코멘트 `2008673514`(Q229).
- 관객 뷰 [+] 숨김(마스터 · 매니저만) — 처음엔 🤖(코멘트 `2008673516`, Q230)였는데 PR 직전 재확인에서 디자이너가 `1452:41324`의 [+]를 뺌 → Figma와 같아짐, 답글 노이슈 · Q230 닫음.
- 🤖 커버 자르기 가이드 = 홈 커버 비율 390:246(Figma 340×180) / 근거: 자른 그대로 홈에 보이게 / 되돌리려면 `CROP_GUIDE.COVER.aspect` = 340/180. 코멘트 `2008673520`(Q231).
- 🤖 올리는 중 · 실패 모습(버튼 로딩 · 빨간 문구 + [다시 올리기]) / 코멘트 `2008673526`(Q232).
- 🤖 PC — 와이어 배치(셸 상단 바 아래 둥근 커버 1280×280 · 왼쪽 정렬 · ⚙는 커버 오른쪽 위) + GUI 모양, 공연 리스트 칸 200+, 설정 폼 600 / 코멘트 `2008673530`(Q233).
- 🤖 결과 이미지 크기 상한(프로필 512 · 커버 1280) · JPEG 품질 0.9 / 근거: 홈 프로필 100(3배 여유) · PC 커버 폭 / 되돌리려면 `CROP_OUTPUT_MAX`.
- 연락처 유형 칸 폭 128(Figma 116) · 대표 연락처 줄 사이는 호스트 만들기와 같은 `CreateHostView.css`(공용 — 이 PR 밖)라 그대로.

**Figma 코멘트**(2026-11-15-impl, GUI): `1478:7248` "[개발 · 디자인 없음] 연락처 아이콘을 눌렀을 때" · `1452:41329` "관객 뷰의 [+] 버튼" · `1476:8505` "커버 이미지 자르기 가이드 비율" · `1452:40578` "이미지를 올리는 중 · 올리지 못했을 때" · `741:30898` "호스트 홈 PC(1024px 이상)". 디자이너 코멘트 답글(관제탑 전달): `2008666517`(`1484:8106` "이거 노란색이어야하나" — 위치는 팝업 [로그인하기], 지금 Figma · 코드 모두 보라 Primary라 같음 → "노란색이 맞으면 Figma만 고쳐 주시면 따라갈게요", 답글 `2008674855`).

**테스트**: 단위 `host-home-rules`(아이콘 줄 · 주소) · `image-crop`(신규 7) · `Avatar`(host 폴백). 스토리 `Avatar/HostFallback` · `ConcertCard/BadgeEnd`. QA `host-home` 24/0(HH-8~HH-13 새 — 소개글 · 연락처 6개 · 로그인 필요 · 스크롤 바 · 공연 리스트 두 시점) · `host-settings` 38/0(HS-2 자르기 단계 · HS-18 커버 시트 닫기 · HS-19 저장 없이 이동). e2e `host-home` · `hosting-host`(버튼 이름 · [적용] 단계 · 1×1 실제 PNG — 미리보기를 못 불러오면 숨기므로) · `a11y` · `font-preload` · `seo` · `hosting` · `notifications` 통과. ego-browser(dev:mock 3162, 390 · 1440): 홈 기본 · 스크롤 바 · 소개 펼침 · 연락처 시트(로그인 · 로그인 전) · 로그인 필요 팝업 · 이미지 없는 호스트 · PC · 공연 리스트 · 설정 · 자르기 시트 · 다시 선택 · 설정 PC.

## 소급 코드 리뷰(2026-11-15, `review-retro-1115` #276)

머지된 PR 39개(#134 · #137 · #138 · #143 · #144 · #147 · #148 · #151~#153 · #156 · #157 · #162 · #163 · #165 · #166 · #169~#172 · #174 · #177 · #179 · #183 · #184 · #196 · #197 · #206 · #207 · #209~#212 · #214 · #240~#242 · #250 · #255)를 tap-review Step 1~5로 다시 봤다(관제탑 지시 — 앞으로는 세션이 자기 PR마다 돈다, main-phase ⑥). 에이전트 5개(규칙 · 버그 · 이전 PR · Frontend Fundamentals · React/성능) → 점수(루브릭) → 70 미만 버림. Codex 교차 리뷰는 스킬이 없어 스킵. 규칙 스킬(tap-code-quality · tap-review-react-patterns)이 중간에 설치돼, 그 전에 돈 19개는 Agent #4 · #5만 다시 돌렸다(중첩 삼항 3건이 새로 70을 넘음). 결과 파일은 커밋하지 않는 `.review-1115/`(PR 본문에 표).

**70 이상 16건 — 모두 리뷰 시점 main에 남아 있었다**
- 버그 · 확인 창 계약: #137 입장 취소 400_9 · 400_3 · 404_1 · Event_400_27은 안내 + 다시 읽기인데 확인 창이 열린 채 → 훅이 `'reread'`를 돌려주고 호출 쪽은 `true`일 때만 토스트(patterns §6). #147 마지막 페이지가 비면 페이지 줄이 사라져 앞 페이지로 못 감 → `useClampPage`(주문 · 발급 티켓 · 환불). #152 금액 칸 쉼표 옆 Backspace · Delete가 숫자를 안 지움 → `inputType`으로 쉼표 옆 숫자를 지우고, 값이 같으면 다시 그려 커서 제자리. #172 flat 시트에서 제목 숨김 + 앞 슬롯 없으면 ✕가 왼쪽 → `marginLeft: auto`. #183 문의처를 다 지워 저장하면 대표 연락처로 다시 채움 → 처음 열 때 비어 있던 경우만 채움.
- 접근성 · CLAUDE.md: #240 환불 의무 동의 `aria-required`. `'use client'` — #151 `LegalFooter` · #179 `NoticeBox`(지웠던 것 되돌림) · #241 `CameraNotice`. #162 `ConcertCard` `ended` 변형에 `FIGMA-CUSTOM:`. #214 `next.config.ts` 주석 경로.
- 가독성(no-nested-ternary): #242 `TicketCard` 판매 기간 끝 칸 · #137 환불 칩 건수(옵션에 `count` 키 — 주문 탭과 같은 모양) · #137 · #163 발급 티켓 상세 하단(early return 함수 — `footer` 유무로 하단 칸을 그려 컴포넌트가 아니라 함수).
- 남김: #148 티켓탭 빈 상태 일러스트 아래 간격이 PC에서 48 — 티켓탭 PC는 디자인 없음, 토큰 규칙대로라 근거 없이 안 바꿈.
- 병렬 세션 범위: #138 `hosting/host/model/useHostInvitations.ts` status 3단 삼항 — #271 · #272가 고치던 범위라 손대지 않고 관제탑에 넘김.

**관제탑 추가**: 카메라 안내 설명 속 탭 이름 `[관객이 QR 스캔]` → `[관객이 스캔]`(디자이너 답 `1360:23536`, Q228 닫음 · 답글 노이슈).

**결정**
- 🤖 Claude 판단 — 걸러진 지적 중 프로젝트 공통 패턴(`onSuccess`가 invalidate를 await — `*-cache.ts` 전부)은 0~15로 매김 / 근거: 한 곳만 바꾸면 일관성이 깨진다 / 바꾸려면 cache 헬퍼를 한꺼번에.
- 🤖 #144 `useEventCancel` `cancel()` 반환 2단 삼항(55)은 남김 — 결과 3개 한 줄.

**검증**: typecheck · lint · 단위 2779/0 · e2e(hosting-guests · hosting-ticket · hosting-event · hosting-checkin · home · tickets · a11y · legal) 237/0(건너뜀 35) · QA hosting-qr 18/0 · hosting-guests 37/0. ego-browser 390 · 1440(운영 빌드 + 가짜 백엔드): 환불 칩 건수 · 발급 티켓 상세 하단(입장 완료 [입장 취소] · 선물 티켓 입장 전 [입장 처리]) · 티켓 관리 판매 기간 · 옵션 상세 ✕ · 새 티켓 금액 칸(12,345 → 쉼표 뒤 Backspace → 1,345 커서 1) · 환불 의무 체크 `aria-required` · 기본 정보 문의처 · 공연홈 푸터.

## 디자이너 코멘트 반영 — 카카오 로그인 버튼 · 초대 이메일 안내 · "딤"(2026-11-16, `fix-1115-designer` #275)

GUI 파일 코멘트(2026-11-15 13:13~13:20Z) 세 건.

**1. 카카오 로그인 버튼**(`2008666517` — Nemin "노란색으로 / 가이드대로"). 근거는 **카카오 공식 디자인 가이드 Figma `V17DxZkTnrhtUnUvAceCAP` `124:973`**(사용자 결정 2026-11-16 — 관제탑 전달). REST로 받은 값: 컴포넌트 `카카오 로그인`(`122:101`) 45h · 모서리 6 · 바깥 좌우 14 + 안쪽 24 · 간격 8 · `카카오 로고` 18(검정 #000000, SVG는 `I124:932;122:102` 내보낸 그대로) · `Label` 15 / 600 / 22.5 #000000 85% · 배경 #FEE500 · 문구 "카카오 로그인". 문서(developers.kakao.com 디자인 가이드)의 "모서리 12 · 30pt"는 2배 판 숫자다.
- `src/ui` Button `variant="kakao"`(새 값 — 기본값 · 다른 변형 그대로): 색은 변형, 크기 · 모서리 · 간격 · 글자는 compound(가장 뒤 — `size` · `iconText` compound를 덮는다). 심볼 `KakaoSymbol`을 아이콘이 없으면 자동으로 넣는다. `Popup` · `EasyOverlay` `intent="kakaoLogin"`(새 값) → [확인]이 카카오 버튼.
- 바꾼 곳: 로그인 · 세션 만료 `LoginView` · 로그인 필요 팝업(`openLoginForContacts`) · 연락처 시트 로그인 전 링크 · 선물 랜딩 로그인 전 링크. 문구는 모두 "카카오 로그인".
- Figma 프레임 수정(사용자 결정 — DS 파일에 카카오 버튼 컴포넌트 + GUI 로그인 관련 Ready 프레임 인스턴스 교체)은 **Desktop Bridge 연결 없음**(`figma_list_open_files` 빈 목록)이라 못 함 → PR "사용자 대기".

**2. 멤버 초대 이메일 안내**(`2008678247` · `2008678295`): 초대 시트 이메일 · 역할 줄 아래 "카카오톡에 가입한 이메일로 적어주세요."(`Label/sm` `text/tertiary-label`, 칸 `aria-describedby`). 답글 노이슈.

**3. "딤"**(`2008676618`, `741:30896` 커버 이미지 위): 프레임(REST — 커버 `1452:40989` 이미지 채움 하나, 덮는 층 · 효과 없음)과 코드(`HostHomeView.css` `cover`) 모두 딤 없음 → 고치지 않고 답글로 여쭘(Q235).

**결정**
- 🤖 Claude 판단 — 가이드 큰 · 꽉 찬 판(368 · 600 × 90, 모서리 12 · 심볼 36 · 글자 30)은 기본형의 정확히 2배라 같은 버튼의 2배 해상도 판으로 보고 CSS는 45h 한 벌, 폭만 자리(로그인 254 · 팝업 칸 · 시트 꽉 참). 근거: 모든 값이 2배 / 되돌리려면 compound에 `size="lg"` 90h 판을 더한다.
- 🤖 Claude 판단 — 레이블 서체는 가이드 "OS별 기본 시스템 서체"(`-apple-system, … "Apple SD Gothic Neo", "Malgun Gothic", system-ui`). 되돌리려면 compound의 `fontFamily`를 뺀다(Pretendard).
- 🤖 Claude 판단 — Hover · Pressed 색 변화 없음(가이드 "색상 규정에 벗어난 색상을 적용해서는 안 된다"). 되돌리려면 `kakao` 변형에 selectors.
- 🤖 Claude 판단 — 선물 랜딩 [두둥에 로그인하고 선물 받기]도 "카카오 로그인"(가이드 기본 레이블은 완성형 "카카오 로그인" · 축약형 "로그인"뿐). 되돌리려면 `GiftLandingView` 글자 하나(Q236).
- 🤖 Claude 판단 — PC 상단 바 [로그인](Secondary small) · 드로어 "로그인 >" · 콜백 실패 [다시 로그인]은 바로 카카오로 가지 않고 로그인 화면으로 가는 자리라 그대로(답글로 여쭘, Q236).
- 🤖 Claude 판단 — 초대 안내 자리: DS Input `helper`는 칸 위(라벨 줄)에 그려져 이메일 칸만 내려가 역할 칸과 어긋나 줄 아래(Q237). 되돌리려면 `<p id={hintId}>` 블록 하나.

**Figma 코멘트**(2026-11-16-impl, GUI 답글): `2008666517` → `2008720164`(바뀐 곳 · 그대로 둔 곳 · 프레임 수정 확인 중) · `2008678247` → `2008720168`(노이슈) · `2008678295` → `2008720170`(노이슈) · `2008676618` → `2008720173`(딤 질문).

**테스트**: 스토리 `Button/Kakao`(색 · 모서리 6 · 45h · 15px · 심볼 18 · #000000) · `Button/KakaoWidths`. QA `login` 20/0(노란 배경 · 심볼) · `host-home` 24/0(팝업 · 시트 노란 배경) · `host-settings` 38/0(초대 칸 설명) · `gift` 14/0 · `self-checkin` 14/0. e2e auth · host-home · gift-landing · hosting-host · shell · check-in · a11y 241/0. 선택자 이름만 "카카오 로그인"으로(테스트 지우거나 약하게 하지 않음).

## Figma 카카오 로그인 버튼 — GUI 프레임을 코드대로(2026-11-17, `figma-kakao` #302)

사용자 결정(2026-11-16, 관제탑 전달): 디자이너가 개발 수정을 요청한 확정 변경이라 **Figma 프레임도 코드대로** 고친다. Desktop Bridge는 GUI 화면 파일(`1Cn4WOu6TDaSajbFIuH6fO`)에만 연결돼 있어(DS 파일 연결 없음) 컴포넌트는 GUI 파일 안에 로컬로 만들었다.
- **컴포넌트 1**: `↳호스트홈` 페이지 새 `Components` 섹션(`1516:55991`)에 `카카오 로그인 버튼`(`1516:55992`). 가이드(`V17DxZkTnrhtUnUvAceCAP` `124:973`) 값 그대로 — #FEE500 · 글자 #000 85% · 45h · 모서리 6 · 좌우 38 · 간격 8 · 심볼 18(코드 `KakaoSymbol`과 같은 SVG) · Apple SD Gothic Neo SemiBold 15 / 22.5 · 문구 "카카오 로그인". 사이즈 변형은 만들지 않음(코드가 45h 한 벌 — Q236).
- **프레임 4**(보라 DS `Button`을 `swapComponent`로 교체, 폭은 원래 자리): 로그인 `1175:16950`(254 고정) · 로그인 필요 팝업 `1484:8106`(다이얼로그 인스턴스 안 [확인] 중첩 인스턴스 교체 — 칸 나눔이 취소 122 · 확인 164로 바뀜) · 연락처 시트 로그인 전 `1481:7672`(꽉 참) · 선물 랜딩 비로그인 `939:26412`(꽉 참, 문구 "카카오 로그인"). 높이 56 → 45라 시트 · 묶음 프레임 높이가 그만큼 줄었다. 그 밖의 레이어 · 프레임은 건드리지 않음. 교체 직후 보라 채움 · 여백 덮어쓰기가 남은 둘(로그인 · 선물)은 `resetOverrides()` 뒤 폭만 다시 맞춤.
- 전/후 캡처(REST, scratchpad)와 코드 비교(로컬 dev:mock `/login` 390 — 스테이징은 응답 없음): 배경 rgb(254, 229, 0) · 글자 rgba(0,0,0,0.85) · 45 · 모서리 6 · 15/600 · 좌우 38 · 간격 8 · 폭 254로 교체 당시 Figma와 같음.
- **다음 날 확인**: 11-16 밤 사이 컴포넌트가 **모서리 10 · Pretendard Bold 14 / 120%**로 바뀌어 있고(누가 고쳤는지는 확인하지 않음 — 디자이너로 보임) 데스크탑 프레임 `1495:9572` · `1495:9888`에도 쓰였다. 되돌리지 않고 답글로 여쭘(Q238) — 답이 오면 코드 compound(`Button.css.ts` kakao)를 맞춘다.
- DS 파일(`0QD9tGSt8ZciDqe7ol2gYH`)로 옮기는 건 그 파일이 브리지에 연결된 뒤.

**Figma 코멘트**(2026-11-17-impl, GUI 답글): `2008666517` → `2010728057`(바꾼 프레임 4 · 컴포넌트 · 모서리 10/Pretendard 질문 · DS 파일은 연결 뒤).

## Design Sync #300 · #301 — QR 체크인 관객 전체화면 모바일 · 관객 1440(2026-11-17, `design-300-301` #303)

**#300** 관객 전체화면 모바일 `1561:105352`(Ready — 전에는 그려지지 않아 PC `1360:27107`을 줄여 그렸다, 🤖 Q225). Figma 값(Desktop Bridge): 배경 `#eeeeed`(변수) · [✕] 흰 원 44(위 59 = 상태 표시줄 47 + 12, 오른쪽 16) · 공연 이름 Kartrider ExtraBold 32 / 130%(위 183) · QR 판 230 r24 흰색 · QR 156(이름 아래 56) · 안내 "QR 코드를 스캔하면 입장이 완료됩니다" `Label/lg` 16 / 120%, 위아래 12 · 좌우 24, 아래 끝에서 56 · **로고 없음**.
- `QrCheckIn.css.ts` `audienceFull`: 모바일은 높이 100dvh 세로 줄 — 이름 `marginTop: auto` · 안내 `marginTop: auto`로 남는 높이를 이름 위와 QR 아래에 나누고, 아래 여백 56(+ 안전 영역). PC는 전과 같이 가운데 모음(간격 32).
- 로고는 `audienceLogo`(PC만 보임). QR 판은 모바일 기본 `qrCard` 230 · `qrImage` 156 그대로, PC만 `qrCardLarge`(min(80vw, 46dvh, 486)) · `qrImageLarge` 68%. 안내는 `labelLg`, PC만 `Heading/2xl` 크기 · 굵기 · 줄 높이.
- 간격 56은 토큰이 없어 `space[8] + space[2]`(48 + 8).

**#301** 관객 1440 `1447:24498` — "관객이 스캔할 때는 밑에 티켓 번호로 입장 안 나오도록": 코드는 P13b-GUI 때부터 `mode === 'host'`일 때만 `TicketNoCheckIn`을 그려 이미 그렇다. QA QR-6에 "관객 탭에 티켓 번호 칸 없음" 단언만 더함.

**결정**
- 🤖 Claude 판단 — 세로 위치: Figma는 844 높이에 이름 위 183 · QR 아래(안내 위) 234로 고정 값이지만, 화면 높이가 기기마다 달라 남는 높이를 둘로 똑같이 나눴다(390×844에서 이름 위 약 220). 근거: 프레임이 화면 하나뿐 / 되돌리려면 `audienceTitle`의 `marginTop`을 고정 값으로.

**코드 리뷰(tap-review)**: 지적 6개(겹친 것을 합침), 70점 이상 0개. 점수가 70 미만이어도 고친 것: 낮은 화면(가로로 눕힌 폰)에서 QR · 안내가 잘리던 문제(65) — 모바일 QR 판 `min(230px, 40dvh)` · QR 68%. 그리고 gui-screens · Q225의 옛 문구(55).

**테스트**: QA `hosting-qr` 18/0(QR-6 — 모바일: 로고 숨김 · QR 판 230 · 안내 줄 아래 끝 56, PC: 로고 보임, 두 폭: 관객 탭 티켓 번호 칸 없음) · e2e `hosting-checkin` 14/0. 화면 비교는 QA 캡처(가짜 카메라 장치 Playwright — 카메라 화면이라 ego-browser 대신)와 Figma PNG.

## Design Sync #282~#286 · #289 · #296~#299 — 멤버 · 초대 · 초대 수락 수정 + PC 1440(2026-11-17, `design-282-299` #304)

Nemin 2026-11-16 14:52~18:05Z — GUI `1Cn4WOu6TDaSajbFIuH6fO` ↳호스트홈. 대상 화면은 모두 GUI 구현됨(#271 · #275). 근거 노드는 모두 Ready for dev(`figma_nodes.py ready`로 확인 — 이슈 표의 Dev Mode "—"인 #296 · #297 · #298 프레임도 지금은 Ready).

- **#282 멤버 행 매니저 글자**: Teal 400 → **Teal 500** `#2da3a9`(`colors.teal500`, `1421:598`). e2e a11y 대기 쌍 `#37c6cd #ffffff`는 빼고 `#2da3a9 #ffffff`로 — 3.03:1이라 13px 4.5:1에 못 미쳐 쌍을 아예 뺄 수는 없다(Q234 남은 질문).
- **#283 · #284 초대 시트 설명**: "카카오톡에 가입한 이메일로 적어주세요."가 시트 설명 첫 줄로 옮겨짐 → #275가 칸 아래 붙인 회색 안내(`aria-describedby`)를 지우고 설명 두 줄(`pre-line`). Q237 닫음.
- **#285 · #286 간격**: 칸 줄 ↔ 사유 8(`inviteField`), [칸 + 사유] ↔ 회색 상자 24(시트 묶음 간격 — `inviteForm` gap). 이전엔 사유와 상자가 한 묶음(간격 8).
- **#289 오류별**(오류 코드 ↔ 화면 대응은 error-codes · api-contract · 백엔드 `V2HostInvitationDomainService.issue`로 확인):
  - `1476:7024` 같은 이메일 계정 여러 개 = PH-7 `HOST_400_18` — 문구 두 줄 "같은 이메일로 가입한 계정이 여러 개라 초대할 수 없어요.\n다른 이메일로 초대해 주세요."
  - `1476:7242` 링크 한도 = H-16 `HOST_400_21`(호스트 24시간 20건) — 미가입 사유 자리를 대신하고 회색 상자는 없다. 링크 발급 실패 문구(한도 · 이미 멤버)는 이제 칸 아래 `alert` 하나로(이전엔 상자 안).
  - `1476:7459` 다시 초대 안내 = 서버 오류가 아니라 **H-16이 같은 이메일의 대기 초대를 취소하고 새 링크를 만든다**(api-contract · 백엔드 `pending.forEach { it.cancel(now) }`) — 미가입 상자 안에 분홍 상자(`status/warning-subtle`) "이미 보낸 초대가 있어요. …"를 H-17 대기 목록과 이메일(소문자 — 서버도 소문자로 저장)을 비교해 보인다(`hasPendingInvitation` · `useHostInvitations().hasPendingFor`).
  - `1476:6806` 이미 멤버 문구 끝 마침표("이미 이 호스트의 멤버예요.").
- **#296 · #297 · #298 멤버 PC 1440**(`1496:9302` 외 13장): 머리 줄 · 본문 모두 960 가운데(1440에서 좌우 240), 머리 줄 위 20, FAB 대신 머리 줄 오른쪽 [+ 멤버 초대하기](Primary md · `ic_add` 18 — 아이콘 세트가 24뿐이라 CSS로 줄임), 행 56 · 아바타 40, 권한 안내 모달 표 열 224 · 60 · 60 · 88 / 432. 모달 480 · ⋮ 메뉴 · 행 호버 · 초대 대기 · 토스트는 이미 같았다. 같은 DOM, CSS가 보이는 것을 정한다(FAB · 버튼 둘 다 있고 한쪽은 `display: none`).
- **#299 초대 수락 PC**(`1496:13112` · `1496:13198`): 초대 내용과 [수락하기] 줄을 한 덩어리로 화면 가운데, 폭 345, 사이 32(+ 버튼 줄 위 36). 만료 등 결과 화면은 모바일과 같은 가운데 Empty state.
- **리뷰 남은 것**(#276 → 이 세션): `useHostInvitations` status 3단 중첩 삼항 + 이름 없는 404 판정 → `invitationsStatusOf`(early return) · `isInvitationsApiMissing`.
- **#274 §3 확인**: 멤버 초대(PH-7)는 바로 멤버 — 지금 설명 둘째 줄 "가입한 이메일은 바로 멤버로 추가돼요." · 토스트 "멤버를 초대했어요."가 이미 맞다. "초대 대기"는 H-17(초대 링크)만 · 매니저 이상(`can(manageMembers)`) · 이메일 · 역할 · 만료 — 이미 맞다(코드 변경 없음).

**결정**
- 🤖 Claude 판단 — 초대 설명 둘째 줄은 이번 프레임들도 "상대방 승인 후 멤버로 추가돼요."인데 "가입한 이메일은 바로 멤버로 추가돼요."를 유지 / 근거: PH-7 즉시 멤버(DEC-015, 백엔드 #274 §3) / 되돌리려면 `INVITE_DESCRIPTION` 둘째 줄. 답글 `2010742982`(Q229).
- 🤖 Claude 판단 — 다시 초대 안내는 H-17 대기 목록에 같은 이메일(대소문자 무시)이 있을 때만 / 근거: 서버가 같은 이메일 대기 초대를 무효로 만드는 조건과 같음, H-17은 만료 전 대기만 준다 / 되돌리려면 `InviteSheet`의 `invitations.hasPendingFor` 블록.
- 🤖 Claude 판단 — 링크 발급 실패(한도 · 이미 멤버)는 칸을 고치면 미가입 상태와 함께 사라진다 / 근거: 사유가 칸 아래로 옮겨져 다른 이메일에 남으면 안 됨 / 되돌리려면 `linkError` 계산.
- 한도 문구 "(최대 하루 20건)"은 Figma 그대로 — 서버는 호스트 24시간 20건 · 초대한 사람 24시간 50건(여러 호스트 합)이라 후자로 막혀도 같은 문구가 나온다(드묾).

**범위 밖**: PC 확인 팝업(권한 변경 · 양도 · 삭제 · 초대 취소) Ready는 342 + ✕인데 코드는 DS `다이얼로그_데스크탑` 420(공용 `Popup` — #271 때 모바일 342 vs 310도 같은 이유로 남김) · PC 모달 아래 안쪽 Ready 34 vs `Modal` 24 · `Top app bar` 제목 x(Ready 296 · 304 프레임마다 다름, 코드 288 — 공용 `Header`) · 초대 수락 PC 상단 바는 관객 셸(Ready는 `Top bar_Host`).

**Figma 코멘트**(2026-11-17-impl, GUI 답글): `2008673803` → `2010743137`(매니저 Teal 500 반영 · 3.03:1 · 600/700 대비) · `2008671606` → `2010742982`(설명 첫 줄 반영 · 둘째 줄 유지).

**테스트**: 단위 `invitation-rules`(`hasPendingInvitation` 새 2) · `member-rules` · `useHostMembers`(문구 기대값). QA `host-settings` 41/0(HS-6 설명 두 줄 · **HS-20 오류별 4단계 · HS-21 PC 1440** 새) · `host-invitation` 15/0(**HI-6 PC 1440** 새). e2e `a11y` · `host-invitation` · `hosting-host`(한도 기대값을 칸 아래 사유 + 상자 없음으로 — 더 강하게, **다시 초대 안내** 새) · `legacy-urls` · `hosting` · `seo` · `security` 299/0(건너뜀 35).

## 백엔드 #274 — Api 2.5.15 필드 · 에러 코드 + 정책 대조 화면 · 문구(2026-11-17, `backend-274`)

백엔드 담당이 와이어프레임 · WorkBook #115 · 백엔드 코드를 대조해 낸 이슈 #274(Api 2.5.15 — 스테이징 · 운영 배포됨, Deploy #125). 항목마다 지금 코드와 대조했다.

**대조표**

| 항목 | 결과 | 무엇 |
|---|---|---|
| §1-1 H-14 · D-1 `canceledAt` | 고침 | 스키마(zod `optional`) · mock(취소된 공연 `dDay` null). 공연 사이드바 둘째 줄 D-n → "취소됨"(`eventMetaLineOf`). 공연준비 홈 · 대시보드 칩은 이미 "취소됨"(GE-1 · GE-3 `canceledAt`, #144). **호스트 홈 공연 카드 칩은 남김** — `features/shared/host-home/**`는 병렬 `design-278-295` 소유(카드에 D-n이 없어 "판매 중처럼 D-n" 증상은 없다) |
| §1-2 `Ticket_Item_400_16` | 고침 | 서버 문구 그대로 + 목록 다시 읽기(`'reread'`). 등록된 공연의 마지막 티켓 ⋮ 메뉴는 삭제 대신 판매 중단(`isLastTicketOfRegistered` — 판매 중단 티켓도 셈, 준비중은 그대로 삭제). mock T-4 · error-codes · patterns §24 |
| §1-3 선물 랜딩 `cancelReason` | 고침 | `SENDER`만 GUI 원문 "선물 보낸분이 선물을 취소했습니다.", 나머지 넷은 🤖 문구, 모르는 값 · 없음 · 수락 중 취소(`Gift_400_6`)는 "선물이 취소되었어요" |
| §2 주문취소 → 앱 취소 · 유료 계좌 필수 · DEC-036 · `canCancel` false | 이미 됨 | P9 · #105 · B28 · B42(시트 본문에 호스트 기준 우선 문장, `canCancel` false면 버튼 없음 + [호스트 문의] 늘 보임) |
| §2 결제 화면 환불 규정 | 고침 | A-7을 제안 원문 네 줄로 통째로(legal-copy "BE-274 확정 문구"). 동의 문구는 그대로라 `AGREEMENT_VERSION` 유지 |
| §2 승인 대기 앱 취소 | 이미 됨 | 서버 `canCancel` 그대로 + A-8 ⑤-b(B18) |
| §2 '입금 미확인' 거절 경고 | 고침 | "…환불 요청이 생기지 않고 되돌릴 수 없어요." |
| §3 결제 전 예매번호 · 티켓번호 | 이미 됨 | plan P7 ①(QA `checkout`가 없음을 검사) |
| §3 승인 대기 주문 티켓번호 → `lines` | 이미 됨 | `OrderTickets` — 발급 티켓이 없으면 `lines`마다 아코디언, 티켓번호 줄 없음 |
| §3 입금자명 문구 | 고침(문구만) | "입금자명은 닉네임과 동일하게 해주세요" → "아래 입금자명으로 입금해 주세요". 입력 칸은 #106 §4 운영 결정과 부딪혀 #274 질문 Q1 |
| §3 두둥 승인 토글 잠금 · 무제한 + 재고 공개 · 잠긴 티켓 폼 · 잠긴 옵션 | 이미 됨 | `ticketFieldLocksOf`(approval · quantityPublic · locked · limitedSupply), 옵션 수정 본문에 형식 없음 · 잠기면 추가금 뺌 |
| §3 반송 완료 "반환되어" | 이미 됨 | GUI 반송 완료 `908:23165` 문구 "선물 보낸분에게 선물 반송 알림이 전달됩니다."(옛 와이어 "거절되어" 안 씀) |
| §3 공연 상세 통신판매중개자 고지 | 이미 됨 | A-1 B28 확정본(`IntermediaryNotice`) |
| §3 거절 '기타' 100자 | 이미 됨 | #921 |
| §3 멤버 초대 · 대기 목록 / 관객 호스트 홈 멤버 · 소개 255자 · 호스트 삭제 | 뺌 | 병렬 `design-282-299` · `design-278-295` |
| §3 화면이 없는 것 | 계획만 | gui-screens §5 |

**결정**
- 🤖 Claude 판단 — 입금자명: 칸을 더하지 않고 문구만 / 근거: #106 §4 운영 결정(닉네임 = 입금자명)과 이슈가 부딪힌다, API 계약은 그대로 / 되돌리려면 `DEPOSITOR_NOTICE` 한 줄(#274 Q1 답에 따라 칸을 더함).
- 🤖 Claude 판단 — 체크아웃 환불 규정은 결제 방식과 상관없이 네 줄 모두 / 근거: "제안 원문 그대로" / 되돌리려면 `refundPolicyItems`에서 줄을 고른다(#274 Q2).
- 🤖 Claude 판단 — 마지막 티켓 메뉴: [수정하기 · 판매 중단](중단돼 있으면 [수정하기 · 판매 재개]) / 근거: 이슈 "삭제 대신 판매 중단을 권하는 방식" · 와이어 `424:10675` / 되돌리려면 `ticketMenuOf`의 `keepOne`.
- 🤖 Claude 판단 — 선물 취소 이유 문구 넷(정지 여부는 드러내지 않음 — "두둥을 더 이상 이용할 수 없어") / 되돌리려면 `GIFT_CANCELED_REASON_TEXT`.
- 🤖 Claude 판단 — 입금 미확인 경고에 "다른 사유를 골라 주세요"를 붙였다가 뺐다 / 근거: 바로 아래 약관 안내 C-3 "이미 입금을 받았다면 직접 환불해야 해요"와 함께 읽으면 헷갈림(ego-browser 1440).

**Figma 코멘트**(2026-11-17-impl, GUI): `567:5166` 결제정보 머리 줄 새 코멘트 `2010733503` · `564:4156` 환불 규정 스레드 답글 `2010733516`(노이슈) · `748:33140` 공연 취소 스레드 답글 `2010733532`(사이드바 "취소됨" — 디자인 없음).

**이슈 질문**: #274 댓글 — Q1 입금자명 칸 · 닉네임 최대 길이, Q2 환불 규정 결제 방식별 분리 · A-8/A-9/A-2 같이 맞출지.
## 호스트 홈 · 호스트 홈 설정 Design Sync — 커버 2:1 · 딤 · 연락처 팝업 · PC 1440(2026-11-17, `design-278-295` #307)

Design Sync #278 · #279 · #280 · #281 · #287 · #288 · #290 · #291 · #292 · #294 · #295(디자이너 2026-11-16 14:12~17:16Z) — 대상은 GUI 구현됨 화면(#272). #293(호스트 삭제 확인)은 **서버 기능 없음**(api-contract "호스트 삭제 없음 — `DELETE` 405", Backend `V2HostController`에 `DeleteMapping`은 멤버 · 팔로우뿐, Backend #274 §3 DEC-013) → 그리지 않고 `Refs`만, PR "사용자 대기".

**호스트 홈**(`src/features/shared/host-home/`)
- 커버 모바일 2:1(390×195), PC 1440 폭 가득 × 300(셸 상단 바 아래), 사진 · 기본 커버 위 딤 Neutral 900 30%(새 토큰 `overlay.coverDim`). 기본 커버 SVG는 컴포넌트 `1452:40910`을 다시 내보내고 딤 층만 뺐다(딤은 CSS 한 층).
- PC(#290): `Container` 대신 본문 칸(모바일 좌우 24 · PC 가운데 960 + 양옆 32) · 프로필 140(커버에 70 걸침) · 이름 묶음 342 · ♡ 프로필 가운데 + 147 · 섹션 간격 48/40 · 카드 163 · ⚙ 커버 오른쪽 위 흰 원 44 · [+] 없음.
- 연락처 아이콘(#281 · #287 · #291): L `hostContactTapOf`(login · sheet · link · popup) · `hostContactPopupActionOf`. 링크 유형은 `<a target=_blank>`, 전화 · 이메일 · 기타(글자)는 `openHostContactPopup` — `Modal layout="compact"`(새 값: 342 · 안쪽 24 · 글자 묶음 → 버튼 24 · ✕ PC만 오른쪽 위 23/20) + `titleAlign="center"`(새 값). 복사는 `copyText` + `toast(…, { position: 'top' })`(#288).
- 로그인 필요 팝업 PC(`1539:15046`): `Popup variant="compact"` · `openConfirm({ popupVariant: 'compact' })`(새 값) — PC도 342 + ✕.
- 공연 리스트 PC(#295): DS Top app bar(← 공연 리스트) + [+ 공연 추가하기](Primary medium 아이콘 + 글자, 오른쪽 끝) · 가운데 960 · 카드 163 고정 칸 · [+] 원 버튼은 모바일만.
- 공연 카드 "취소됨" 칩(백엔드 #274 §1-1 — #305가 남긴 줄, 관제탑 요청): `HostEventCard` 항목에 `isCanceled`(`isEventCanceled` — H-14 `canceledAt`), 포스터 오른쪽 위 "취소됨" grey fill(공연준비 홈 `eventChipOf`와 같은 모양 · 글자, 디자인 없음 Q124 🤖)이 준비중보다 먼저. 카드는 원래 D-n을 그리지 않는다. QA HH-15.

**호스트 홈 설정**(`HostSettingsView` · `HostImageField` · 설정 model)
- 커버 미리보기 폭 × 171(모바일 342×171 = 2:1), 자르기 가이드 2:1(`CROP_GUIDE.COVER.aspect` 2 — Q231 닫음), 결과 긴 변 1440.
- 이미지 칸(#278 · #292): 칸 아래 회색 안내(`HOST_IMAGE_GUIDE`) / 오류면 빨간 테두리 + 빨간 글(안내 자리), 올리는 중 흰 60% 덮개 + 버튼 자리 스피너, [다시 올리기] 뺌(#278 3). 새 L `host-image-rules.ts` — 10MB(원본, 자르기 전) · 형식 · HEIC(`createImageBitmap`으로 읽히면 자르기에서 JPEG로, 아니면 "아이폰 사진은 JPG로 바꿔서 올려 주세요.") · 업로드 실패 코드 표(형식 · S3 · NETWORK · TIMEOUT · `GLOBAL_429_1` → 칸 아래). 훅 `image.reject(message)` 추가.
- PC(#294): 가운데 960(제목 줄 포함) · 폼 960 가득 · 연락처 줄 116 + 358 + ✕.

**결정**
- 🤖 Claude 판단 — 데스크탑 호스트 홈 [+] 없음: 마스터 뷰 `1495:8685`에 없고, 관객 뷰 `1495:9022`의 [+]는 모바일 #280("잘못 들어갔었음")과 같은 실수로 봄. 근거: 관객은 공연을 만들 수 없음 / 되돌리려면 `HostHomeView.css` `fab` desktop `display: none`을 뺀다(Q241, 코멘트 `2010749945`).
- 🤖 Claude 판단 — 링크로 열 수 없는 인스타그램 · 유튜브 · 오픈채팅 값은 기타(글자)와 같은 팝업 + [닫기], 복사 실패 토스트 "복사하지 못했어요. 길게 눌러 복사해 주세요"(Q242, 코멘트 `2010749955` — 2026-12-27 답으로 문구가 바뀜, 맨 아래 `design-contact-1227`). 되돌리려면 `hostContactTapOf` · `HostContactPopup` `copy`.
- 🤖 Claude 판단 — 설정 PC [저장]은 프레임 밖이라 지금 하단 고정 바 그대로, 연락처 줄은 116 + 358 + ✕ 44에서 멈춤(Q243, 코멘트 `2010749969`). 되돌리려면 `HostSettingsView.css` `contacts`.
- 🤖 Claude 판단 — 1024~1439는 가운데 960 칸이 양옆 32를 남기고 줄어든다(Figma 1440만). 되돌리려면 `HostHomeView.css` `body` · `HostEventsListView.css` `page`.
- 🤖 Claude 판단 — 실패 문구 중 형식 오류는 실패 화면 `1524:13380`의 "JPG, JPEG, PNG 파일만 올릴 수 있어요."(안내 프레임 `1525:13546`은 "JPG, PNG"). 근거: 칸 안내도 "JPG, JPEG, PNG" / 되돌리려면 `HOST_IMAGE_ERROR.format`.
- 🤖 Claude 판단 — 이미지 규칙은 호스트 설정만. `1525:13546`은 "공연 포스터 · 상세 이미지 · 내 프로필도 같은 규칙"이라 하지만 공용 `UPLOAD_ERROR_MESSAGE`와 그 화면들은 이 작업 범위 밖(PR "범위 밖").
- 🤖 Claude 판단 — 연락처 팝업 · 로그인 필요 PC 판은 `src/ui` Modal에 `compact` 레이아웃으로(GUI 로컬 컴포넌트 "연락처 팝업" — `FIGMA-CUSTOM:`, DS 후보). 모바일 로그인 필요 팝업도 342(전엔 DS 다이얼로그 310 — Figma `1484:8106`이 342).

**Figma 코멘트**(2026-11-17-impl): 답글 `2008676618` → `2010749735`(딤 반영 노이슈) · `2008673514` → `2010749745` · `2008673520` → `2010749755` · `2008673526` → `2010749763` · `2008673530` → `2010749777`(모두 노이슈). 새 코멘트 `1495:9117` `2010749945`(Q241) · `1529:13695` `2010749955`(Q242) · `1496:12744` `2010749969`(Q243).

**테스트**: unit `image-crop`(2:1 · 1440) · `useHostSettings`(문구 기대값만 Figma대로). QA `host-home` 26/0(HH-1 링크 · HH-2 팝업 + 복사 토스트 · HH-4/5/12 PC [+] · 1440 커버 300 · 카드 163 · 새 HH-14 전화 · 기타 · 오픈채팅 · PC ✕) · `host-settings` 40/0(새 HS-20 안내 · GIF · 10MB · S3 실패 · PC 960). e2e a11y · host-home · font-preload · host-invitation · hosting-host · notifications · hosting · seo 277/0(건너뜀 35).


## Next 보안 업그레이드 16.4.1 → 16.4.6(2026-11-17, `chore-next-1646` #306)

권고 [GHSA-mfr8-8qww-v76h](https://github.com/advisories/GHSA-mfr8-8qww-v76h)(moderate, 16.3.0~16.4.4, 16.4.5부터 패치): `'use cache'` 함수를 `unstable_cache()`로 부를 때 root params 정보가 노출된다. 관제탑 지시(2026-11-17). 함께 `next dev` · `next build` 첫 실행을 멈추던 업그레이드 권고도 없어진다.
- **바꾼 것**: `package.json`의 `next` · `eslint-config-next` 16.4.1 → 16.4.6. `pnpm-lock.yaml`은 `next` · `@next/env` · `@next/eslint-plugin-next` · `@next/swc-*` · `eslint-config-next`와, next를 peer로 가진 `@vanilla-extract/next-plugin` · `turbopack-plugin`의 해시 줄만 바뀌었다. `@next/*`를 직접 쓰는 의존성은 없다.
- **영향 판단**: `src`에 `unstable_cache` · `'use cache'` · `cacheLife` · `cacheTag`가 0건이다(서버 캐시 없음 규칙). 그래서 권고 경로는 우리 코드에 없다.
- **설치본 문서 비교**(`node_modules/.pnpm/next@16.4.1…` ↔ `16.4.6…`, `dist/docs` 74개 파일이 다름):
  - `reactMaxHeadersLength.md` · `htmlLimitedBots.md`는 같다.
  - `cacheComponents.md`: 바뀐 것은 "`runtime` 세그먼트 설정을 지원하지 않으니 `runtime = 'nodejs'`도 빼라"는 문장이다. 우리는 `runtime` 내보내기가 없다.
  - `instant.md`: "`instant = false`는 instant-navigation 검사만 끄고 prerender · 스트리밍은 그대로"가 더해졌다.
  - `loading.md` 상태 코드: "Cache Components에서 페이지 안 요청 시점 검사는 셸을 보낸 뒤라 `instant = false`여도 200"이 더해졌다. 이미 알던 동작이다(브라우저 UA는 200 + not-found 화면, `htmlLimitedBots` 크롤러만 404 — tech-decisions §2·§26, `e2e/event-detail.spec.ts` 주석). 크롤러 404 e2e는 그대로 통과한다.
  - `unstable_cache.md`: "배포를 넘겨 유지해야 하는 비-fetch 데이터에는 계속 써도 된다"로 바뀌었다. 우리는 쓰지 않는다.
- **검사**: typecheck · lint · vitest 151 파일 2779 통과. build 통과(권고 멈춤 없음). e2e `response-headers` · `event-detail` · `host-home` · `shell` 95 통과 · 1 건너뜀(원래 skip). `pnpm dev:mock`은 권고 없이 바로 뜨고 `/login`이 200.


## 카카오 로그인 버튼 모서리 10 · Pretendard(2026-11-17, `fix-1117-kakao`)

디자이너 답(GUI 코멘트 `2008666517`, Nemin 2026-11-16 "radius 10으로 할수없나 / 폰트도 우리 폰트인 pretendard로 / 내가 바꿈") — Q238 닫음.
- **근거**: GUI 컴포넌트 `카카오 로그인 버튼`(`1516:55992`)을 REST로 다시 받은 값 — 45h · 모서리 10 · 좌우 38 · 간격 8 · 심볼 18 · 문구 Pretendard Bold 14 / 줄높이 120%(16.8) / 자간 -0.14(-1%) · 배경 #FEE500 · 글자 #000 85%.
- **바꾼 것**: `Button.css.ts` `kakao` compound — 시스템 서체 15 / 600 / 22.5 · 모서리 6 → `typographySpecs.labelMdEmphasized` 값(14 / 700 / 120% / -0.01em, Figma와 같다)을 속성으로 직접 · `vars.radius[3]`(10). 클래스(`typography.labelMdEmphasized`)로 얹으면 `size="sm"`에서 `labelSm`(12 / 500)이 정의 순서로 이겨 속성으로 썼다(tap-review). 높이 · 패딩 · 간격 · 색 · 심볼 SVG는 그대로. `KAKAO_LABEL_FONT` 뺌. 쓰는 곳(로그인 · 만료 · 로그인 필요 팝업 · 연락처 시트 · 선물 랜딩)은 코드 변경 없이 따라온다.
- **테스트**: 스토리 `Button/Kakao` 기대값 모서리 10 · 14px · 700 · Pretendard · 간격 8, `Button/KakaoWidths`에 sm · lg도 같은 값인지 play 더함. QA `login`에 모서리 10 · 14px 더함.
- **다른 코멘트**: `2008391963`(QR 관객 탭 번호 칸 · 전체화면 모바일)은 #303으로 반영돼 답글만. `2008678247`(초대 시트 안내 위치)은 `1422:1911` 제목 아래 설명 두 줄 — #304로 같은 자리(둘째 줄은 서버 정책 Q229, 초대 정책 변경은 서버 먼저라 범위 밖).
- **Figma 코멘트**: 답글 `2008666517` → `2011800176` · `2008391963` → `2011800200` · `2008678247` → `2011800231`(모두 노이슈). PR #310.
- **코드 리뷰(tap-review)**: 지적 1(`size="sm"`이면 글자 12 / 500 — 에이전트 4개가 같은 지적, 신뢰도 85) · 고침 1.

## 기본 정보 · 호스트 설정 Design Sync — 태그 묶음 · 지도 검색 전 · 주소 검색 틀 · 저장 확인 · 저장 바(2026-11-22, `design-311-319` #336)

Design Sync #311~#319(디자이너 2026-11-17 15:18~16:44Z) — 대상은 GUI 구현됨 화면 둘: 기본 정보 `/hosting/events/[eventId]/info`(P11) · 호스트 설정 `/hosting/hosts/[hostId]/settings`(#272 · #307). 근거는 이슈 노드(모두 Ready for dev 또는 Ready 전환 이슈).

**호스트 설정**(`HostSettingsView` · `EditorBottomBar`)
- #311 PC 저장 바 `1584:19829`: 화면 폭 흰 바 + 위 테두리(가운데 960 칸 밖은 `border-image` outset — 가로 스크롤 없음), 바 안 좌우 0 · 위아래 24, [저장하기] Large 342×56 r12가 960 칸 오른쪽 끝(1440에서 858~1200, Figma와 같음). 모바일은 "저장"(`1452:40543`) 그대로 — `EditorBottomBar`에 `saveLabel={{ mobile, desktop }}`(같은 DOM, CSS로 하나) · `large`(PC도 Large) 추가.
- #312 연락처 여러 개 `1586:15515`: PC 유형 116 · 값 358 · ✕(누르는 칸 44, 좌우 −10으로 그림 24 자리) · 제목 · 줄 · [문의처 추가] 사이 10. [문의처 추가]는 medium 46(`1452:40572` · `1496:12774` — 전엔 sm).

**기본 정보**(`EventInfoView` · `BasicInfoSections` · `PlaceParts` · `SavedNotice`)
- #316 · #317 태그: 서버 GE-11 `category`별 묶음(`1590:805` · `1590:832`) — 분류 이름 Label/md `text/secondary-label` · 이름 ↔ 칩 8 · 묶음 사이 16 · 칩은 글자 폭 줄바꿈(4열/7열 칸 나눔을 뺌) · 칸 · 줄 사이 10. 분류 이름은 관객 태그 패널과 같은 `TAG_CATEGORY_LABEL`(`features/shared/event-labels`로 옮김 — 지어내지 않고 서버 분류). 10개 한도는 모든 묶음 합 — `TagButtonGroup`에 새 prop `full`(스토리 `FullFromOutside`). 안내 문구 모바일 "(다중선택 가능)" · PC "(최대 10개까지 선택 가능)" Ready대로(🤖 Q245).
- #313 지도 검색 전 `1588:53077`: 좌표가 없으면 DS `img_지도 검색전`(새 일러스트 `map-search` 91×70, GUI 인스턴스 `1588:53078` REST SVG) + "지도를 검색하면 지도가 보여요"(Label/md `surface/strong-border`) — 2026-11-08(#184)의 빈 회색 칸을 대신.
- #314 · #315 주소 검색: Figma는 카카오 우편번호 화면을 담는 틀만 — PC 모달 480×600(`1592:16734`, 제목 18 Bold + ✕, 1440에서 Figma와 같은 좌표) · 모바일 `flat` 시트(막대 손잡이 + ✕, `1592:16559`) · 우편번호 칸 모서리 12 · 테두리 · `surface/container` 바탕(PC 432×494 · 모바일 342×650, 화면이 낮으면 줄어듦). 검색 결과 목록은 카카오 것 그대로(직접 그리지 않음 — 외부 API 계약 변경 없음).
- 우편번호 스크립트 `t1.daumcdn.net` → `t1.kakaocdn.net`(같은 경로): ego-browser로 연 우편번호 창 안에 "t1.daumcdn.net 도메인 종료 안내 - 2026년 11월 30일까지 t1.kakaocdn.net으로 변경" 공지. 새 주소 200 · 같은 스크립트(VERSION 261109) 확인, CSP `script-src`에 이미 있음. e2e 가짜 경로는 `**/mapjsapi/bundle/postcode/**`(두 도메인 다).
- #318 저장 없이 이동 `1588:53738`: DS `다이얼로그_데스크탑` 삭제 · 문구 · 버튼이 이미 같은 창(Q219) — 코드 변경 없음, 화면 대조만.
- #319 등록된 공연 저장 확인 `1595:2407`: 저장 **전** DS `다이얼로그_데스크탑`(확인 버튼 Primary) "변경 내용을 저장할까요?" / "이미 예매한 관객에게는 바뀐 내용이 따로 알려지지 않아요. 필요하면 공지로 알려 주세요." · [취소][저장하기] — `openConfirm({ onConfirm: () => info.save() })`(실패면 열린 채). 칸 오류가 있으면 묻지 않고 저장 시도로 오류를 보인다(`status.canSave`일 때만). 저장 뒤는 토스트 "저장했어요" — 옛 저장 뒤 안내 팝업은 기본 정보에서 뺌(`SavedNotice confirmedBeforeSave`, 상세 정보는 그대로). 서버 동작(등록 뒤 수정 가능 필드 · 예매자 알림 없음 — plan P11 · api-contract `Event_400_18`)은 바뀌지 않음, 모델(L) 변경 없음.

**결정**
- 🤖 Claude 판단 — #319 저장 뒤 · 모바일: [저장하기] → 창 닫힘 + 토스트, 모바일은 같은 문구 DS 다이얼로그(Q244, 코멘트 `2018254543`). 근거: PC 확인 창만 Ready, 준비중 저장도 토스트 / 되돌리려면 `EventInfoView` `onSubmit`의 `openConfirm`을 빼고 `SavedNotice`의 `confirmedBeforeSave`를 지운다.
- 🤖 Claude 판단 — 태그 안내 문구를 폭마다 다르게(Q245, 코멘트 `2018254544`). 근거: Ready 모바일 · PC가 서로 다른 문구 / 되돌리려면 `TagsSection` 설명 한 줄.
- 🤖 Claude 판단 — 우편번호 스크립트 도메인을 이 PR에서 옮김(범위 밖 같지만 이 화면의 외부 서비스가 11-30에 끊김). 되돌리려면 `DAUM_POSTCODE_SRC`.
- 🤖 Claude 판단 — 모바일 주소 검색 시트는 DS 시트 `flat` 간격(시트 위 75 · 칸 위 168 — Figma 84 · 160, 8px 차)대로. 근거: 시트 머리 간격은 DS 컴포넌트 값 / 되돌리려면 `openAddressSearch` `sheetVariant`.

**Figma 코멘트**(2026-11-22-impl): 새 `1597:54751` `2018254543`(Q244) · `748:34644` `2018254544`(Q245). 답글 `2010749969` → `2018254576`(Q243 반영 노이슈).

**테스트**: QA `host-settings` 43/0(HS-20에 PC 저장 바 · 연락처 10줄) · `hosting-event` 26/4(HE-4 주소 검색 틀 · 태그 묶음 · 지도 안내, HE-5 저장 전 확인, HE-15 기대값 — 실패 4는 공연 취소 HE-12 · HE-14, 가짜 공연 101 시작 2026-11-21이 지나서 `Event_400_29`, 범위 밖). e2e 6 spec 255/8(실패 8 같은 날짜 원인 — 공연 취소 · 티켓 목록 a11y). 스토리 `TagButton` `FullFromOutside`.
**코드 리뷰(tap-review)**: 지적 12(70 이상 0) · 고침 3(70 미만 — 저장 바 여백 세기 `.bottom.bottom > *` · PC 연락처 값 칸 358 고정 · 우편번호 칸 주석 정리).
**날짜 고정(관제탑 지시)**: `vitest.setup.ts` 단위 테스트 오늘 = 2026-11-18 12:00 KST(`Date`만 가짜 · 실제 속도로 흐름). 가짜 백엔드 `mockNow()`가 실제 오늘을 써서 11-22부터 E-11 공연 취소 6 · `useEventCancel` 5 · 공연준비 홈 myRole 1이 실패하던 것. 멈춘 시각(`setSystemTime`)은 Web Locks 테스트(시각 차이)를 깨서 흐르는 시계로. `pnpm test` 152 · 2805 통과. e2e · QA는 고정 밖(가짜 백엔드 env + Playwright clock이 필요) — 남음.



## 공연 대시보드 Design Sync — 판매 카드 v2 · 일정 패널 v2 · 통계 카드 상태 · 공연 취소 · 등록 흐름(2026-11-22, `design-321-335` #339)

Design Sync #321~#335(디자이너 2026-11-21 08:14~17:25Z) — 대상은 GUI 구현됨 화면 공연 대시보드(등록 전 P11 · 등록 후 P13a). Ready 노드 목록은 `gui-screens.md` §0 두 줄.

**등록 후**(`EventDashboardView` · `src/ui` 카드)
- 간격 토큰(#321 · #327): 모바일 본문 좌우 36 → 32 · 위 8 · 간격 12, PC 묶음 패딩 28 → 24(머리 24/16/24/24 · 통계 24 · 판매/입장 24 · 유의사항 12/0/24/24 · 공연 취소 24/24/40/24). PC 머리 연필 버튼은 화면에서 빠져 뺐다. 정보 줄 · 호스트 글자 80%.
- 통계 카드: 모바일 GUI `대시보드 모바일 버튼`(`1845:21576`, ↗ 18), PC 패딩 12/16 · 아이콘 ↔ 글자 16. 호버 · 눌림 #000000 5% 겹침(새 토큰 `overlay.cardHover` + `theme/card-hover.css.ts` — 통계 · 판매 · 입장 카드, #322 · #328). 불러오는 중 수치 스켈레톤(`StatCard` `loading`, #323 · #329), 실패 "통계를 불러오지 못했어요." + [다시 시도](`InlineError`, #324 · #330).
- 티켓 판매 정보 v2(`1905:3535`, #327 · #335): 도넛 120(12시 시계 방향) 가운데 총 매수 · 범례 "이름 · N장" · 총액. 1133처럼 좁은 칸은 세로(컨테이너 쿼리 — 안쪽 폭 250 미만). 색 · 범례 규칙(#331 가이드 `1904:2952`)은 L `salesLegendOf` — 판매량 순서 6색(반복 없음), 7종 이상이면 상위 5 + 「기타 (n종)」, 판매 0은 맨 아래 회색 흐리게. 토큰 `chart` 4~6을 가이드 값(#CDB9FF · #FFB9D3 · #86D3DA)으로, `other` #DDDCDA를 더했다.
- 입장 현황 숫자 오른쪽 정렬 · 패딩 16/24/4.
- 일정 패널 v2(`1868:2240`): "공연 일정 / 오늘 · M월 D일" + 세로 타임라인(지남 회색 · 지금 보라 고리 + 회색 상자 + "진행 중" · 앞으로 빈 고리). L `scheduleTimelineOf` — 단계 이름 "공연 홍보 · 티켓 판매 / 공연 당일 / 공연 완료", 완료 = `endAt`, 지난 공연은 모두 지남, 취소된 공연은 "공연 취소"(취소 일시)로 끝. `src/ui` `Schedule`은 `SchedulePanel` 하나로(옛 `WeekStrip` · `ScheduleStep` 지움 — 대시보드만 썼다).
- 사이드바(`1861:2065`): 포스터 카드 대신 "← 내 공연 · 공연명(`Heading/md2 - emphasized`) · 호스트 · D-n", 사이드바 위 24 · 묶음 사이 32 · "공연 페이지 보기" 패딩 24.
- 모바일 제목 ▾(`1880:34018`): 이 공연의 화면 메뉴(DS `dropdown item` `size=larger`, 고른 화면 ✓) — `DropdownMenu` `size` · 항목 `selected`, `Header` `switcher.wrap` 새 prop. 옛 공연 전환 시트를 지웠다.
- 공연 취소(#326 · #332): 맨 아래 안내 아이콘 + 제목 + 안내 + 빨간 [공연 취소하기], 확인 창(분홍 안내 · 사유 필수 placeholder "취소 사유는 관객에게도 보여요." · 확인 체크(보라 — `Checkbox` `tone="brand"`) · 돌아가기 / 취소하기 `warning`, 체크 + 사유가 있어야 켜짐), 취소된 공연 안내(분홍 상자 · 날짜 · 사유 · 빨간 결과 줄 · [주문 처리하기] / 처리 불가면 "… 두둥 고객센터에 문의해 주세요." + [문의하기]). 칩 "취소됨" grey fill → grey weak(`eventChipOf`, GUI `1912:3661`).

**등록 전**(#325 · #333 · #334): 체크리스트 불러오는 중 행 스켈레톤 3줄(160×20), 실패는 행 자리 가운데 문구 + [다시 시도], 티켓 없는 공연은 ③ 줄을 뺀다(L `checklistItemsOf` — 전에는 "필요 없어요" 표시를 단 찬 줄, `exempt` 지움), 등록 확인 "등록하면 모든 사용자에게 공개되고 삭제할 수 없어요. 공연 시작 전에는 대시보드에서 공연을 취소할 수 있어요." 돌아가기 / 등록하기, 토스트 "공연을 등록했어요.". 다 채운 순간 팝업은 새 흐름에 없어 그리지 않는다. 준비중 칩은 이미 green weak(코드 변경 없음).

**L 변경**: `salesLegendOf`(새) · `scheduleTimelineOf`(단계 이름 · `endAt` · PAST 모두 지남 · 취소 단계) · `checklistItemsOf`(티켓 없는 공연 ③ 뺌) · `cancelConfirmNotice` · `cancelLeftoverMessage` · `cancelContactMessage` 문구 · `cancelResultSummary`(`leftCount`) · `useEventCancel` `retryCount` · `statCardsOf`가 `orders`만 받음 — 단위 테스트 같이.

**고정 데이터 날짜**: 공연 101 시작일(2026.11.21)이 지나 E-11 취소 테스트가 main에서도 깨진 것은 #336(`design-311-319`)이 고친다(관제탑 지시) — 이 작업은 그 테스트 · mock 날짜를 건드리지 않고 main을 merge해 받는다.

**결정**
- 🤖 Claude 판단 — [문의하기] → 두둥 카카오톡 채널(푸터 SNS와 같은 곳, 새 창) / 근거: Figma에 목적지 없음 · 이미 쓰는 고객 창구 / 되돌리려면 `SUPPORT_CHANNEL_URL`(Q246).
- 🤖 Claude 판단 — 확인 창 숫자 = 통계(승인 대기 + 승인 완료 · 승인 완료), 결과 줄 환불 요청 = `canceled` / 근거: E-11 전에는 정확한 처리 수가 없다 / 되돌리려면 `cancelConfirmNotice` · `cancelResultSummary`(Q247).
- 🤖 Claude 판단 — 홍보·판매 끝 = 공연 시작일(Figma 예시는 전날) / 근거: 판매가 시작 시각까지 / 되돌리려면 `scheduleTimelineOf` promotion `to`(Q248).
- 🤖 Claude 판단 — 모바일 ▾ 공연 전환 시트 지움(화면대로 화면 메뉴) / 다른 공연은 ☰ → "← 내 공연"(Q249).
- 🤖 Claude 판단 — "등록 준비 완료" 팝업 지움(새 흐름에 없음). L `justCompleted`는 남김(Q250).
- 🤖 Claude 판단 — 통계 불러오는 중 · 실패 때 판매 · 입장 카드는 그리지 않음(GD-1 한 번에 옴, Q251).
- 🤖 Claude 판단 — 확인 체크 + 사유(공백 제외)가 있어야 [취소하기]가 켜짐 / 근거: 체크 전 프레임은 꺼짐 · 체크됨 프레임은 사유가 찬 상태 / 되돌리려면 `EventCancelSection` `ready`.
- 🤖 Claude 판단 — 범례 판매 0 줄은 가이드대로 글자까지 회색(화면 프레임 `712:1646`은 점만 회색) / 근거: 가이드가 "회색으로 흐리게"라고 명시.

**Figma 코멘트**(2026-11-22-impl, GUI): 새 `1905:3760` `2018256081`(로딩 · 실패 때 판매 · 입장) · `1913:36520` `2018256082`([문의하기] 목적지) · `1913:36824` `2018256084`(확인 안내 숫자) · `1901:34240` `2018256087`(▾ 공연 전환 빠짐). 답글 `1998610330` → `2018256101` · `1989715446` → `2018256102` · `1989715444` → `2018256104`(모두 노이슈) · `1989715443` → `2018256106`(홍보·판매 끝 날짜 질문) · `1989708680` → `2018256107`(준비 완료 팝업 질문).

**범위 밖**: 취소 사유 `TextArea` 글자 수가 칸 아래(Figma는 칸 안 오른쪽 아래 — 공용 컴포넌트) · 모바일 시트 머리(Figma ✕, 우리 공용 `BottomSheet` ⌄) · 호스트 홈(관객) 카드 "취소됨" 칩은 별도 규칙(grey fill 그대로) · mock 공연 101 "초대권 -1장"(취소 뒤 mock 재고 계산).

**테스트**: unit `src/features` · `src/api` 131 파일 2671 통과(main #336 날짜 고정 위). e2e 대시보드 관련 9 spec 270 통과 · 실패 20 — 실패는 a11y 사이드바 색 예외 쌍(고침, `#5f5e5a #0a0a09`)과 공연 101 시작일(2026.11.21)이 지난 날짜 탓(취소 3 · 티켓 2, main도 같음). 101을 임시로 2027.02.20에 두고(커밋 안 함) 취소 · 등록 완주 · 대시보드 a11y 16/0, QA `hosting-event` 32/0. QA `hosting-guests` 41/0(새 HG-22 · HG-23). 그대로 날짜면 QA `hosting-event` HE-12 · HE-14 날짜로 실패.

## 공연 상세 · 티켓 선택 — 와이어 → GUI(모바일, 2026-11-22, `gui-event-detail` #355)

Design Sync #337 · #338 · #340 · #343~#347(Tomato 2026-11-22) — 공연 상세(P5b)와 티켓 선택(P6)의 모바일 GUI가 Ready for dev가 됐다. 둘 다 "와이어로 구현됨"이던 화면을 다시 입힘(선례 `p5c-gui-host-home`). PC 공연 상세 Ready는 없다(`figma_nodes.py ready` 398개 중 이 페이지는 390 프레임뿐) — PC는 와이어 배치 그대로 두고 글자 · 부품만 GUI("섞임").

**근거**: GUI `759:12772` 공연상세 · `1948:25129` 공연상세(스크롤) · `759:22611` 호스트 연락처(시트 `1383:40495`) · `759:21725` · `759:21918` 티켓 구매하기 선택(시트 `1948:39697`) · `759:22015` 티켓 선택(고른 줄 `759:22112`) · `759:22129` 다른 티켓 선택(토스트 `759:22289`). 노드 값은 REST(`figma_nodes.py map`) + Desktop Bridge.

**공연 상세 모바일**(`EventDetailView` · `.css`)
- 포스터: 화면 폭 390 × 551(282:400 그대로, `contain` 유지 — Q65) · 머리(64) 아래 sticky(디자이너 메모 "포스터는 고정" `759:12772`). 모바일에서 `summary`를 `display: contents`로 풀어 sticky 범위를 글 전체로.
- 흰 판(`759:13003`): 정보 덩어리가 포스터 위로 20 겹쳐 올라옴 · 위 모서리 20 · 그림자 y −4 blur 6 15% · 안쪽 위 32. 판은 정보 · 티켓 · 탭 · 판매정보 · 중개자 고지 조각(`sheetPart` — 흰 바탕 · 화면 폭 · 위 20 · 위로 1px 흰 그림자로 틈 가림)으로 나눠 PC 두 열과 DOM을 같이 씀.
- 제목 `title` 가운데 · 해시태그 DS tag_v2 large round grey(가운데) · 아이콘 행 일시(clock) / 장소 › / 호스트 ›(사이 8, 글자 `bodyLg`).
- 티켓 카드(`759:13040`, 직접 그린 상자 → 커스텀 `TicketOptionList.css`): `brand/secondary` · 모서리 16 · 안쪽 16 · 사이 8, 이름 `headingSmEmphasized` ↔ 가격 `labelLgEmphasized`, 설명 `labelSm` · 조건 `labelXs` 보라, 잔여 칩 violet fill. **누르면 고른다**(#347 — 고른 뒤 다른 카드는 토스트). 전에는 표시만.
- 탭 줄 sticky(`top` 64 · PC 58, 흰 바탕, #340) · 탭 본문 머리(`labelLgEmphasized`, `759:13066`) · 본문 사이 16.
- 하단 고정 묶음(`dock` — 흐름 안 sticky라 본문 끝 자리를 따로 두지 않음): [고른 티켓 줄] + [문의 56][티켓 구매하기](위 테두리 · 안쪽 16/24, 사이 8) + ↑(공연홈 `ScrollTopButton` — `className` prop을 더해 묶음 위 24로).
- 연락처(`EventContactsOverlay`): 바텀시트 `rounded`(새 변형 — `raised` + 위 모서리 16) · 제목 숨김("○○ 연락처") · 사진 100(`Avatar` fallback host) · 이름 `title` · 소개 `headingSm`(GP-3에 없어 GH-3 `hostDetailQuery`를 연 동안 읽음) · 연락처 원 36(호스트 홈과 같은 로컬 "호스트홈_연락처", 아이콘 `HOST_CONTACT_ICON`, 동작 `hostContactTapOf` · `openHostContactPopup` · `openLoginForContacts`) + 호스트 홈 집 아이콘. PC는 같은 내용 모달.

**티켓 선택**
- 시트(`TicketSheet`, `759:21725` → `759:21918`): 막대 손잡이 → "ticket option list"(테두리 · 모서리 20 · 안쪽 8, 줄 모서리 16, 고른 줄 `#eeeeed`) → [문의][티켓 구매하기](사이 12). 줄을 누르면 고르고, 시트의 [티켓 구매하기]가 고른 티켓을 확정하며 시트를 닫는다 → 하단 바 위 **고른 티켓 줄**(`759:22015` — 이름 · ✕ / numbering − 1 + · 금액, 두둥 티켓이면 A-4 3줄). 그다음 하단 [티켓 구매하기]는 바로 결제(#347). 시트 [문의]는 `release()` 뒤 시트를 닫고 연락처 시트.
- 1주문 1종류: 훅 `warning` → 화면 위 토스트(Toast 새 `tone: 'danger'` + `description` — 연한 빨강 판 · 모서리 16 · 제목 16 Bold · 설명 12, `759:22289`). 목록 아래 경고 상자는 지움.
- PC 카드: 와이어 배치(주간 달력 · "티켓 옵션" · 목록 · 고른 티켓 줄 · [공유][티켓 구매하기]) + 같은 GUI 목록 · `PickedTicket`.
- `useTicketSelection`(model)은 바꾸지 않음.

**`src/ui` 새 prop만**: `BottomSheet` `variant="rounded"` · `Toast` `tone: 'danger'` · `description` · `ScrollTopButton` `className`(features/audience/home). 기본값 그대로.

**결정**
- 🤖 Claude 판단 — 시트에서 줄을 누르면 고르기만 하고, 시트의 [티켓 구매하기]가 시트를 닫아 고른 티켓 줄을 띄운다 / 근거: `759:21918`(시트 안 회색 고른 줄 + 활성 버튼) → `759:22015`(시트 없음 + 수량 줄) 순서, 시트에는 수량이 없어 바로 결제하면 수량을 못 고른다 / 되돌리려면 `TicketSheet` `onBuy`를 결제 이동으로. **→ 2026-11-22 Design Sync #386으로 바뀜: 고르면 바로 닫힘, 시트 버튼 줄 없음(`design-386`)**
- 🤖 Claude 판단 — 고르기 전 시트의 [티켓 구매하기]는 잠금(Figma는 활성 모양) / 근거: 고를 것이 없으면 할 일이 없다(Q66 PC와 같은 기본안) / 되돌리려면 `BuyButtons` `buyDisabled`. 코멘트 `2018321028`.
- 🤖 Claude 판단 — 모바일 공유 버튼은 와이어 자리(포스터 오른쪽 위)에 남김(GUI에 없음, 코멘트 `2018318026`) / 되돌리려면 `posterShare`.
- 🤖 Claude 판단 — 일시 줄 ⌄는 뺌(펼친 모습 없음, 코멘트 `2018318033`).
- 🤖 Claude 판단 — 장소 ›는 카카오맵 검색 새 탭(주소 없으면 이름), 모바일 주소 글자는 그림대로 뺌(코멘트 `2018318040`, Q35에 적음) / 되돌리려면 `kakaoMapSearchHref`.
- 🤖 Claude 판단 — 판매정보(A-2) · 중개자 고지(A-1)는 탭 본문 아래. 같은 DOM이라 PC 중개자 고지도 정보 표 아래 → 판매정보 아래로 옮겨짐(와이어와 다름) / 근거: 같은 문구 두 벌을 DOM에 두지 않음(legal e2e) / 되돌리려면 PC만 정보 표 아래 두는 CSS 순서. 코멘트 `2018321042`.
- 🤖 Claude 판단 — 금액은 `formatPrice`("6,000원") 그대로(Figma "6,000 원" · "6,000 ₩" 섞임, 코멘트 `2018321034`).
- 🤖 Claude 판단 — 두둥 티켓 안내(A-4)는 고른 티켓 줄 아래(약관 문구 — 빼지 않음).
- 🤖 Claude 판단 — 연락처 시트는 연락처를 전부(최대 10) 아이콘으로 보이고 넘치면 줄바꿈 — 호스트 홈의 4개 + ⋯ 대신(공연 문의처 전체 보기 시트가 없음). 소개는 GH-3 공개 조회(새 요청 — 시트를 연 동안만, 실패면 소개만 뺌). 코멘트 `2018321038`.
- 🤖 Claude 판단 — 연락처 시트 안 로그인 이동은 `router.replace`(오버레이 안 이동 — patterns §6, 경로가 바뀌면 `OverlayRouteReset`이 닫음).

**Figma 코멘트**(2026-11-22-impl, GUI — 모두 `[개발 · 디자인 없음]`): `759:13002` `2018318026`(공유 자리) · `1952:48262` `2018318033`(일시 ⌄) · `1952:48268` `2018318040`(장소 › 목적지) · `1948:39697` `2018321028`(고르기 전 버튼 · 살 수 없는 티켓) · `759:22112` `2018321034`(두둥티켓 안내 · 금액 표기) · `1383:40495` `2018321038`(연락처 상태 · PC) · `759:13065` `2018321042`(판매정보 · 중개자 고지 자리).

**테스트**: QA `event-detail` 22/0(EVT-1 탭 줄 sticky 단언 · EVT-3~5 연락처 아이콘 시트 · 로그인 필요 · 연락처 팝업) · `ticket-select` 14/0(TKS-1 시트 고름 → 확정 → 고른 티켓 줄 → 결제, TKS-1b 뒤로가기 · 시트 [문의], TKS-2 토스트, TKS-4 시트 연 채 1024 경계). e2e `event-detail` · `checkout` · `a11y-keyboard` · `legal` · `seo` 통과(선택자 · 흐름만 고침 — 시트 [티켓 구매하기]가 확정 → 하단 버튼이 결제, 연락처는 아이콘 → 팝업). `a11y` axe "티켓 목록(/hosting/events/101/tickets)" 2건 실패는 범위 밖(호스팅 화면 "판매 종료" 칩 grey border 대비 — 가짜 공연 101 날짜가 지나서 새로 보이는 칩, 이 PR이 건드리지 않음). 스토리 `BottomSheet` Rounded · `Toast` Danger.
**ego-browser**: 390 — 맨 위(포스터 + 흰 판) · 스크롤(탭 줄 64에 붙음, 짧은 화면에서 확인) · 티켓 시트(고르기 전 · 고른 줄) · 확정 뒤 고른 티켓 줄 · 다른 티켓 토스트(처음엔 제목이 Body/lg로 덮여 굵기가 빠짐 → 고침) · 연락처 시트. 1440 — 와이어 배치 + GUI 목록 · 고른 티켓 줄. 발견해 고친 것: 조각 사이 1px 틈으로 포스터가 비침(위 1px 흰 그림자), 터치 뒤 카드 호버 색이 남음(`(hover: hover)`에서만).
**코드 리뷰(tap-review)**: 지적 14(70 이상 1) · 고침 2 — ① 연락처 시트 실패 UI를 손으로 그림 → 공용 `InlineError`(CLAUDE.md "불러오지 못했어요는 InlineError", 신뢰도 75). ② 시트 확정 버튼이 기록 항목을 소비하지 않고 닫아, 곧바로 하단 [티켓 구매하기]를 누르면 `history.back()`과 push가 엇갈릴 수 있음 → `release()` 뒤 닫기(신뢰도 45, 싸서 고침). 남긴 것: 경고 토스트를 effect로 띄움(3개 에이전트 지적, 구조 — 훅 `warning`을 이벤트로 바꾸려면 model을 고쳐야 해 이번 범위(V만) 밖) · 연락처 아이콘 JSX가 호스트 홈과 중복 · `BuyButtons` 스타일 위치 · `onBuy` 이름 · 중첩 삼항(모두 70 미만).

## BE-961 — 백엔드 #961 답 반영(초대 승인 방식 · 초대 거절 · 호스트 삭제 · 주문상세 옵션 · 관심 호스트 정렬, 2026-11-22)

브랜치 `be-961`. 근거: Frontend #348(백엔드 답 — DEC-015 · DEC-013 폐기, DEC-042), Api **2.5.16** 스테이징 · 운영 배포(2026-11-22 17:06 KST, Deploy #126). GUI Ready: 초대 시트 `1422:1911` · 대기 `1452:56710` · `1452:57010` · `1476:7882` · 수락 `1427:4596` · 거절 `1470:5877` · `1470:5905` · 호스트 삭제 `1549:15221` · `1551:104649` · `1556:15836`(Design Sync #293) · 주문상세 `1175:19046` · `1175:19358` · 관심 호스트 `1175:20346`. Figma 코멘트 `2008671606` · `2008671610` · `2008671614`(디자이너 결정).

**L**
- 스키마(모두 `nullable().optional()` — 2.5.15 이하와도 깨지지 않게): H-17 `inviteeNickname` · `inviteeProfileImageUrl`, H-21 `HostInvitationRejectSchema`, GH-3 · PH-4 viewer `preparingEventCount` · `deletable` · `deleteBlockedReason`, H-22 `DeleteHostResponseSchema`, `OrderOptionAnswerSchema` `optionType`(`TicketOptionTypeSchema` 열린 enum) · `choices`(O-3 · R-2 · I-2 · T-2 · 선물이 같은 스키마), O-3 `issuedTickets[].giftMemo`, GM-4 `FOLLOWING_HOST_SORTS`.
- API: `rejectHostInvitationMutation`(H-21) · `deleteHostMutation`(H-22) · `followingHostsQuery({ sort })`(`FOLLOWED`면 보내지 않음). PH-7 `addHostMembersMutation`은 `@deprecated`(화면은 부르지 않는다 — 백엔드가 옮긴 뒤 지운다고 함).
- `useInviteMembers` — 줄마다 차례로 H-16(묶음 API 없음). 성공한 줄은 폼에서 빠지고, `HOST_400_15`는 그 줄 사유 + 다음 줄 계속, `HOST_400_21` · 표에 없는 실패(공용 토스트)는 남은 줄을 보내지 않는다. 하나라도 보냈으면 H-17 무효화. 멤버 목록(GH-6)은 건드리지 않는다(수락 전).
- `useCreateInviteLink` · 미가입(`unregistered`) 흐름 · PH-7 실패 매핑(`inviteServerErrors` · `inviteFailureEmails` · `toAddMembersBody`)을 지웠다 — 모든 초대가 H-16이라 미가입 오류가 없다. `invitationRowsOf`에 `name` · `profileImageUrl`.
- `useHostInvitation` — `reject()`(확인 창 계약: 성공 `rejected` · 쓸 수 없는 초대는 `invalid`로 바꾸고 `true` · 그 밖 공용 토스트 + `false`).
- `useDeleteHost` + `host-delete-rules`(`hostDeletionOf` — hidden · blocked · ready, `deleteHostConfirmDescription`). 성공하면 GH-1 · GM-4 · GE-1 · GM-1 무효화, 그 호스트 키는 `refetchType: 'none'`(지금 화면이 404를 먼저 보지 않게). `leave()`는 **확인 창이 닫힌 뒤**(창이 자기 history 항목을 소비한 뒤 — patterns §6) — ego-browser에서 `onSuccess`의 `replace`가 창의 `history.back()`에 되돌려지는 것을 보고 옮겼다.
- 권한: `can()`에 `deleteHost: 'MASTER'`(SUPER_ADMIN 막음 — "활성 마스터만"). 권한 안내 시트에는 행을 넣지 않음(GUI 시트에 없다).
- mock: H-17 닉네임(이메일 계정이 하나일 때) · H-21(`REJECTED` → 사용됨) · H-22(`HOST_400_22` · 지운 호스트는 GH-3 404 · GH-1 · GM-4에서 빠짐) · `hostSets.deletable` · `deleteFails` · O-3 `optionType` · `choices` · `giftMemo` · GM-4 `sort=LATEST_EVENT`. dev:mock에 `/api/__mock/host-deletable?hostId=&preparing=` 스위치(삭제 확인 창을 브라우저로 보려고).

**V**
- 초대 시트: 설명 Figma 그대로 "상대방 승인 후 멤버로 추가돼요." · 성공 토스트 "초대장을 보냈어요" · 이미 멤버 · 한도 사유 · 대기 초대가 있는 이메일을 적으면 분홍 안내(`1476:7459`, 보내기 전). 회색 링크 상자 · 링크 만듦 시트를 지웠다.
- 초대 대기: 닉네임이 있으면 아바타 60 + 이름 + 역할(`1476:7882` — 멤버 행 모양, 선 없음), 없으면 이메일 줄(이메일 줄끼리만 선).
- 초대 수락: [거절하기](Secondary) [수락하기] 나란히 · 확인 창(Primary [거절하기]) · 거절 완료(DS `img_초대장_decline` — `invitation-decline.svg`, 같은 REST SVG 내보내기).
- 호스트 설정: 맨 아래 위 선 + 빨간 글자 "호스트 삭제하기"(`FIGMA-CUSTOM` — DS Button에 글자만 있는 Warning 변형 없음), 막히면 비활성 + 회색 사유, 확인 창 Warning, 토스트 "호스트를 삭제했습니다." + `/hosting?tab=hosts`(replace).
- 주문상세: 객관식 답은 `SelectButton` 새 prop `readOnly`(고른 것 Default · 나머지 disabled, 값 안 바뀜), 서버 "아니요" → 표시 "아니오". 선물 중 티켓에 "선물메모" 줄.
- 관심 호스트: 목록을 `sort=LATEST_EVENT`로 읽는다(라벨 그대로).

**결정**
- 🤖 Claude 판단 — 초대 뒤 링크 복사 화면을 없앰(토스트만) / 근거: 디자이너 결정 "현재 GUI 가이드대로"(`2009908266`) · 대기 장면 `1452:56710`이 토스트로 끝남, 미가입 · 링크 프레임(`1427:4143` · `1427:4357`)은 미가입 오류가 있어야 나오는 장면 / 되돌리려면 `InviteSheet` 성공 분기에서 H-16 응답 `inviteUrlPath`로 링크 시트(git 기록 `useCreateInviteLink`).
- 🤖 Claude 판단 — 한도(`HOST_400_21`) 문구 "오늘은 더 초대할 수 없어요 (최대 하루 20건). 나중에 다시 시도해 주세요." / 근거: GUI `1476:7242` 앞 문장 "가입되지 않은 이메일이에요. 초대 링크를 보내야 하는데,"는 미가입 전제라 더 맞지 않음 / 되돌리려면 `INVITE_ERROR_MESSAGE.HOST_400_21`.
- 🤖 Claude 판단 — 다시 초대 안내(`1476:7459`)를 회색 상자 대신 칸 아래 바로, 이메일을 적는 즉시 / 근거: 상자가 미가입 흐름에만 있었다 / 되돌리려면 `InviteSheet` `reinvite`.
- 🤖 Claude 판단 — 이름 줄에는 만료일을 보이지 않음(GUI `1476:7882`대로 이름 + 역할만) / 되돌리려면 `PendingInvitations` 이름 분기.
- 🤖 Claude 판단 — 호스트 삭제 막힘 상태(디자인 없음): 버튼 비활성 + 회색 사유 "등록한 공연이 있는 호스트는 삭제할 수 없어요." / 근거: H-3 `deletable`이 미리 알려 준다, 서버 문구를 화면 말투로 / 되돌리려면 `DeleteHostSection` · `DELETE_HOST_BLOCKED_MESSAGE`.
- 🤖 Claude 판단 — 확인 창 설명은 모바일 순서 하나("준비중 공연 n개도 함께 삭제돼요. 삭제한 호스트는 되돌릴 수 없어요.") / 근거: PC `1556:15836`은 두 문장 순서가 반대지만 같은 DOM / 되돌리려면 `deleteHostConfirmDescription`.
- 🤖 Claude 판단 — 삭제 뒤 공연 준비 홈은 호스트 탭(`/hosting?tab=hosts`) / 근거: #293 "공연 준비 홈 이동", 지운 것이 호스트 / 되돌리려면 `useDeleteHost.leave`.
- 🤖 Claude 판단 — 답이 지금 선택지에 없으면(주문 뒤 옵션이 바뀜) 입력칸 / 근거: 종류 · 선택지는 지금 옵션 기준(#348) — 고른 버튼 없이 그리면 답이 사라진다 / 되돌리려면 `optionAnswerView`.

**범위 밖**: PC 확인 창 모양(`1556:15836` — ✕ · 꽉 찬 두 버튼)은 앱 공용 `openConfirm` PC 모양(오른쪽 작은 버튼)과 다르다 — 모든 PC 확인 창에 닿아 따로. 초대 수락 · 거절 셸 헤더(로고 · 검색 · 티켓)는 GUI `basic title`과 다르다(셸 몫).

**테스트**: unit — `useHostMembers`(초대 8: H-16 줄마다 · 이미 멤버 줄만 남음 · 한도면 멈춤 · 5xx 줄 남음 · 멤버 그대로) · `invitation-rules`(이름 줄) · `member-rules` · `host-delete-rules` · `useHostInvitation`(거절 2) · `option-answer` · `can`(deleteHost) · `useMyPage`(최신공연순 순서 · sort 쿼리) · API(`host-invitation-api` #348 5 · `order/schema` 3). 스토리 `SelectButton/ReadOnly`. e2e `hosting-host`(초대 대기 · 호스트 삭제 4) · `host-invitation`(거절). QA `host-settings` HS-6 · HS-15 · HS-20 · HS-22 · `host-invitation` HI-1 · HI-6 · HI-7 · `mypage` MY-6 · MY-11 · MY-14.

## 관객 PC GUI · 드로어 · 관심 호스트 — Design Sync #359~#362 · #366~#371(2026-11-22, `design-359-371`)

근거(GUI Ready · 신규 화면, 2026-11-22 Tomato): 공연 둘러보기 PC `1970:1939`(#359) · `1974:63581`(#360) · `1979:2257` 1024(#368) · 공연홈 1024 `1989:33304`(#367) · 공연상세 PC `1989:28064`(#361) · 티켓 선택 `1989:28341`(#362) · 문의하기 `1989:28614`(#366) · 햄버거 `1047:19428`(#369 · #370) · 관심호스트 `1175:20346`(#371, annotation 정렬 3가지).

**V**
- 공연 리스트 PC: 본문 최대 1280 · 좌우 40(1024) / 80(1440~) · 위 24 · 아래 80 · 묶음 24 · 일러스트 139. 격자 1024~ 4열 · 1440~ 6열(간격 24). 검색칸은 격자 가운데 열 폭(4열 중 2 = 1024에서 460, 6열 중 4 = 1440에서 846). PC "지난공연보기"는 Toggle → 글자(`Label/md` 14), 모바일은 그대로(글자 12 → Toggle). 추천 묶음은 1440에서 6장 한 줄.
- 맨 위로(↑, 공연 리스트 · 공연홈 · 공연 상세 공용 `ScrollTopButton`) PC 자리 — 본문 1280 오른쪽 끝(1024 40 · 1440 80, 옛 1200 기준 120).
- 공연 상세 PC(12열): 왼쪽 8열 격자 — 포스터(2열, 1440 193 × 273 · 모서리 8)가 요약 표와 예매 안내 문구 두 줄에 걸치고, 요약은 제목(`Title`) → 표(`dl` — 이름 `Heading/sm - emphasized` · 값 `Heading/sm`, 줄 4 · 열 12, 호스트 값 = 호스트 홈 링크, 장소는 이름만) → 구분선(`surface/container`) + 중개자 고지 A-1. 그 아래 탭 · 본문 · 판매정보가 폭 가득. PC 탭 머리("공연소개") 없음. 오른쪽 4열 예매 패널 411 — 테두리 · 모서리 16 · 안쪽 24 · 사이 24: 주간 달력(머리 → 요일 `Label/md` 회색 · 날짜 `Label/md - emphasized`, 공연일은 요일 보라 + 보라 원 24) · "티켓 옵션"(`Heading/md - emphasized`) · 목록(바깥 상자 없이 줄 사이 4 — `TicketSelector` 새 prop `framed`) · 고른 티켓 줄(구분선 아래 안쪽 16) · [문의 56][티켓 구매하기](`BuyButtons` 재사용). 중개자 고지는 모바일 판매정보 아래 그대로 — 같은 DOM 하나를 PC CSS grid로 옮긴다(`noticePart`).
- [문의] 56 정사각이 옆 버튼에 밀려 46으로 줄던 것(모바일 하단 바 · 시트도) — `contactButton` `flexShrink: 0`.
- 문의하기 PC 모달: `Modal` 새 `size="sm"`(310 · 안쪽 24 · 사이 24 · 모서리 16), `ResponsiveOverlay` 새 prop `showModalTitle`(시트는 제목 숨김 그대로, 모달은 "호스트 연락처" + ✕ — `Label/lg-emphasized`). 읽어 주는 이름도 "호스트 연락처"로 하나.
- 드로어: "호스팅 센터" → "공연 준비"(#369 · #370), 호스트 줄 최대 4칸(칸 74 · 아바타 60 가운데 · 이름 2줄, 가로 스크롤 · "N개 더 보기" 없음). 메뉴 · 만들기 줄 글자는 2026-11-22 판에서 글자 스타일 16 · 700이 걸려 `labelLgEmphasized`, 공지사항 · 로그아웃은 16 · 500 그대로.
- 관심 호스트: [최신공연순 ▾] → DS dropdown(고른 줄 ✓) 최신공연순 `LATEST_EVENT` · 최근저장순 `FOLLOWED`(훅 `useFollowingHosts`에 `sort` 상태 — 기본 `LATEST_EVENT`, 바꾸면 새 키 첫 페이지부터). 행은 아바타 · 이름 · 대표 공연 · 배지 전체가 호스트 홈 링크 하나(대표 공연 → 공연 상세 링크는 뺌, #371), ♥는 링크 밖 형제 버튼.

**결정**
- 🤖 Claude 판단 — PC 공유 버튼 뺌(Q257, 코멘트 `2018339502`) / 근거: PC 버튼 줄이 [문의][티켓 구매하기]로 바뀜 / 되돌리려면 예매 패널 `BuyButtons` 앞에 공유 `Button`.
- 🤖 Claude 판단 — "공연 기본정보" 묶음은 호스트 섹션 본문 예시로 봄(Q258, `2018339507`) / 근거: 값이 요약과 다르고 모바일 프레임에 없음 / 되돌리려면 탭 패널에 고정 묶음.
- 🤖 Claude 판단 — 예매 안내 문구 자리에 legal-copy A-1 원문(Q259, `2018339510`) / 근거: 약관 근거 문구는 바꾸지 않는다 / 되돌리려면 `noticePart`(자리만).
- 🤖 Claude 판단 — 요약 표 밑줄은 값(호스트 이름) · 일자 "(토)"(Q260, `2018339513`) / 되돌리려면 `desktopTable`.
- 🤖 Claude 판단 — 달력 머리 글자 스타일 없음(20 · 600) → `Heading/md - emphasized`(FIGMA-CUSTOM, 코멘트 `2018339558`).
- 🤖 Claude 판단 — 드로어 호스트 4개 넘으면 앞 4개만(Q261, `2018339560`) / 되돌리려면 `DRAWER_HOST_MAX` · `hostRow.more`.
- 🤖 Claude 판단 — 정렬 메뉴 두 줄 · 라벨 "최신공연순"(프레임) · "최근저장순"(annotation), 이름순은 서버 대기(Q262, `2018339564`) / 되돌리려면 `FOLLOWING_SORT_OPTIONS`.
- 🤖 Claude 판단 — 1024 ~ 1439 4열(Q263, `2018339569`) / 되돌리려면 `EventListView.css` `grid` · `search`.

**사용자 대기(서버)**: 관심 호스트 "이름순(가-하, A-Z)" — GM-4 `sort`에 이름순 값이 없다(지금 `FOLLOWED` · `LATEST_EVENT`). 백엔드 이슈로.

**범위 밖**: PC 상단 바(Figma `Top bar - web`에는 벨이 있고 "공연 준비하기"가 회색) · ConcertCard 제목 크기 · DS `tab` 크기는 셸 · DS 몫. QA SHELL-9(호스팅 대시보드 사이드바 y 57.8 ≠ 58)와 e2e `a11y` 호스팅 티켓 목록 대비는 main에서도 같다.

## 체크아웃 · 입금 확인 · 주문 완료 · 공연홈 Design Sync(2026-11-22, `design-349-357`)

Design Sync #349~#354 · #356 · #357(Tomato 2026-11-22 08:31~08:59Z) + 관제탑 추가 #363~#365(PC 프레임). 모두 `GUI 구현됨` 화면의 수정.

**근거**: 체크아웃 `567:9159` 무옵션 · `564:4156` 옵션 동일 · `567:9316` 유료 옵션 · `567:8532` 개별 옵션 · PC `1999:2832` / 입금 확인 `567:9468` · PC `1989:32426` / 주문 완료 `939:27829` · PC `1989:32727` / 공연홈 PC `1974:63985` 로그인 전 · `1960:2475` 로그인 후.

**체크아웃 모바일**(`CheckoutView` · `CheckoutForm` · `CheckoutEventSummary` 새 · `CheckoutAgreements` · `RefundPolicy` · `PaymentBlocks`)
- 머리 제목 "주문/결제"(h1도 — 숨김) + 공연 요약(`1952:50087`: 포스터 107×151 · Kartrider 20 · 호스트/일자/시간/장소 `Label/sm`, 값 불투명 0.8) — GP-3 값. 일시는 공연 상세 `eventSchedule`.
- 판매정보 묶음: 머리 줄 + 호스트 제공 동의(list second-radio — 글자 왼쪽 · 체크 오른쪽, 빨간 `*` 장식) + 회색 상자에 항목 늘 펼침(옛 [자세히] 없음) + "DUDOONG 구매 및 환불/취소 규정"(처음부터 펼침) 회색 상자 — 취소 기한 줄 · 공연 시작 · A-7 네 줄 · 중개자 문장(A-5, 하단 바에서 옮김) · [호스트 환불 기준] [이용약관].
- 결제정보 안내 "아래 입금자명으로 입금해주세요"(GUI 글자). 계좌 줄 순서 결제계좌 → 입금은행 → 예금주(`bankAfterAccount` — 주문상세는 그대로).
- 하단 바: 동의 + CTA, 위아래 16 · 사이 12, **`position: fixed`**(디자이너 답 Q62) + 폼 끝 같은 높이 빈칸.
- 입금 확인 창: 설명 "아래 버튼을 누르면 즉시 호스트에게 주문이 전달됩니다. / 화면에서 안내하는 계좌로 입금해주세요." · 버튼 [입금완료](주문 생성 — B23 흐름 그대로). 입금 전 확인(A-6) 체크는 그대로.

**체크아웃 PC**(#363 — `CheckoutSidePanel` 새): 마운트 뒤 `useMediaQueries`로 PC 트리. 본문 1280 · 좌우 80 · 위 40, 왼쪽 열(공연 요약 193×273 · Title 28 · 16 글자 + 태그 줄 / 옵션적용 / 예매정보 / 결제정보 / 결제방식 — 묶음 사이 32, 줄 좌우 0, 회색 띠 없음) · 오른쪽 열 sticky(최종 결제정보 패널: 테두리 · 모서리 16 — 결제금액 줄 + [결제하기] / 판매정보 패널: 회색 · 모서리 16 · ⌃ 접힘 — 호스트 제공 동의(왼쪽 체크) + 항목 · 선 · 환불 동의 · "환불/취소 규정" + 규정 상자 내용). 줄 좌우 여백은 `src/ui/theme/row-inset.css` `rowInlinePadding`(새 CSS 변수, 기본 24 — `InfoRow` · `Accordion`).

**주문 완료**(#354 · #365): 제목 승인 대기 "주문 접수 완료!" · 즉시 발급 "주문 완료!"(`ORDER_RESULT_TITLE`, 판정은 있던 `orderResultKind`). 승인 대기 문구 "티켓 승인 여부는 …"(띄어씀). 입금 안내(`DepositGuide`)는 유지 — 디자이너 질문 Q252.

**공연홈**(#356 · #357): 근래 6개 = GP-2 `includePast=true&size=6` 첫 페이지(`homeRecentEventsQuery` — `<Prefetch>`, 옛 GP-1 `homeQuery`는 쓰는 화면 없음). 끝난 공연(`PAST`) 카드 불투명 0.4. PC 6칸 격자(193×325 — Figma와 같음, 가로 스크롤 없음) · 본문 1280 · 좌우 80 · 섹션 위 48 · 제목 24 · 제목 ↔ ↗ 8. 모바일 캐러셀 그대로. 푸터 폭도 `CONTENT_MAX`(1280)를 따른다.

**가짜 백엔드 날짜**: 공연 101 시작을 "지금 + 3일 19:00"(`kstDaysFromNow`)으로 — 11-21이 지나 호스팅 티켓 목록이 "판매 종료"가 되며 e2e a11y가 깨짐(대비 3.09). vitest는 새 setup `vitest.clock.ts`(맨 앞)가 모듈을 읽기 전 TEST_NOW로 시계를 맞춰 값이 예전과 같다(2026.11.21). e2e 기대값(`event-detail` OG · `seo` JSON-LD · `gift-landing` OG)은 픽스처에서 계산. 다른 공연(102 · 103 · 120~)은 그대로 — 필요해지면 같은 함수로.

**결정**
- 🤖 Claude 판단 — 주문 완료 입금 안내 유지 / 근거: B23 사용자 결정(완료 화면에 계좌 · 금액) · 토스 송금 버튼 / 되돌리려면 `OrderCompleteView`의 `DepositGuide` 한 줄. 사용자 대기(Q252, 답글 `2018336000`).
- 🤖 Claude 판단 — 취소 기한 줄 문구 그대로 + "공연 시작" 줄(GUI는 "{일시} 이전까지", PC는 줄 없음) / 근거: legal-copy A-7 공통 행 / 되돌리려면 `RefundPolicyBody`. 사용자 대기(Q253, 코멘트 `2018336060`).
- 🤖 Claude 판단 — 동의 문구 "(필수) …" · 항목 ③ 꼬리 그대로(GUI 글자에 없음) / 근거: 동의 문구 변경은 `AGREEMENT_VERSION` / 사용자 대기(Q254, 코멘트 `2018336063`).
- 🤖 Claude 판단 — 중개자 문장(A-5)을 GUI 자리(규정 상자 끝)로 옮김, 문구 그대로. 접혀도 보이게 문장 · 링크(`RefundPolicyNotice`)는 접히는 영역 밖에 둔다(펼치면 GUI와 같은 한 상자 — tap-review 지적) / 되돌리려면 `CHECKOUT_INTERMEDIARY_NOTICE`를 하단 바로.
- 🤖 Claude 판단 — 공연홈 근래 6개 = GP-2 공연임박순 · 끝난 공연만 흐림 0.4 · 1024~ 6칸(Q255 · Q256, 코멘트 `2018336067`) / 되돌리려면 `homeRecentEventsQuery` · `pastItem`.
- 🤖 Claude 판단 — PC 무료 티켓 최종 결제정보 패널은 [신청하기]만(코멘트 `2018336069`).
- 🤖 Claude 판단 — PC 오른쪽 열 sticky(상단 바 아래 24) / 근거: 긴 왼쪽 열을 내려도 [결제하기]가 보이게(GUI는 정지 화면) / 되돌리려면 `sideColumn` `position`.
- 🤖 Claude 판단 — PC 판매정보 패널은 제어형 — 동의하지 않고 내면 다시 펼쳐 오류 · 포커스가 보이게(`focusFirstError`, tap-review 지적). 접어도 동의 칸은 DOM에 남김(`forceMount`).

**Figma 코멘트**: 답글 `2018336000`(`939:27829` 입금 안내 이유) · `2018336004`(`564:4156` 하단 바 고정 반영) / 새 `2018336060`(`1952:50158` 취소기한 — 약관 문구) · `2018336063`(`1989:32209` "(필수)" · 항목 — 약관 문구) · `2018336067`(`1974:63993` 흐림 값 · 고르는 기준) · `2018336069`(`1999:3013` 무료 PC 패널).

**관제탑 검토 보완(#373)**: ① 공연홈 끝난 공연 흐림이 dev:mock에서 안 보임 — 가짜 백엔드가 픽스처의 고정 `displayStatus`를 그대로 줘 10/17 · 10/24 · 11/07 공연이 UPCOMING이었다. GP-2 목록은 `liveDisplayStatus`(요청 시각: 시작 전 UPCOMING · 진행 중 ONGOING · 종료 뒤 PAST — 서버와 같게)로 준다. 서버 규칙대로면 지난 공연은 예정 공연 뒤라 기본 데이터(예정 11개)에서는 홈 6개에 들지 않는다 — 확인용 dev:mock 스위치 `/api/__mock/home-with-past`. 테스트: `HomeView.test`(PAST → `data-past` · 흐림) · `handlers.test`(상태 계산), 기대 개수는 `liveListedEvents`로 계산(e2e `seo` · QA `events`). ② #367 공연홈 1024~1439 4칸에 앞 4개(`1989:33304` — 카드 198), 1440~ 6칸(공연 리스트 #374 추천 칸과 같은 CSS).

**범위 밖(후속)**: Q62 "고정형"은 호스팅 편집 하단 저장 바 · 티켓 폼 · 새 공연 단계 버튼에도 같은 답 — 관제탑 킥오프. 공연홈 PC 히어로 · 두둥 소개는 [WEB] 프레임에서 회색 자리표시라 그대로.

## 알림함 관객 · 호스트 창 · 주문내역 정렬 — 와이어 → GUI(2026-11-22, `gui-notifications` — Design Sync #375 · #376 · #372)

근거(GUI Ready, 2026-11-22 Tomato, 페이지 `331:9383`, 모바일 390): 알림함 - 관객 `1047:4070`(#375 — 창 분리 · 정렬 최신/오래된 · 창 열면 새 알림 읽음) · 알림함 - 호스트 `2025:1471`(#376) · 주문내역 `1047:32381`(#372 — 분류 → 정렬). PC 프레임 없음.

서버 계약(백엔드 `dev` 2.5.16 코드로 확인): GN-1은 `page` · `size`만(창 · 정렬 없음), O-2는 `status` · `page` · `size`만(정렬 없음), `NotificationType` 17종 그대로(관심 호스트 알림 없음). PN-3 `notificationIds` 100개 이하 · `readAll`. → 클라이언트에서 안전한 것만: 창은 받은 `type`으로, 읽음은 ids로. 나머지는 B75(초안).

**L**
- `notification-kind`: 카테고리 · "호스트 ·" 라벨을 없애고 `type` → 창(`audience` · `host`) · 알림 이름 · 아이콘. 호스트 창 = `ORDER_PENDING_APPROVE` · `ORDER_REFUND_REQUESTED` · `ORDER_CANCELED_BY_USER` · `REFUND_ACCOUNT_CHANGED` + `HOST_MEMBER_ADDED`(받는 사람은 본인이지만 GUI 호스트 창에 있음 — 이동 규칙 `notificationAudience`는 그대로). 행 본문은 서버 `body`(비면 `title`). 주소 `?tab=host`(관객은 기본 — `parseNotificationTab` · `notificationTabSearch`, 얕은 `replaceState`).
- `useReadNotifications`: 읽음 대상에 ids 배열, `readSeen(ids)` — 100개씩 나눠 조용히(실패 토스트 없음, 행만 되돌림).
- `useNotificationInbox`: 지금 창의 행만, 창을 열면(또 다음 페이지에서 안 읽은 행이 오면) 그 창의 안 읽은 행을 `readSeen`(같은 id는 한 번만). 열 때 안 읽음이던 행은 `isNew`로 이번 방문 동안 진하게. 다른 창 빨간 점 = 불러온 행 중 그 창에 안 읽은 것. 빈 창은 다음 페이지가 없을 때만. `sortLabel` "최신순" 고정. [모두 읽음](`readAll`)은 화면에서 뺌(훅에는 남김 — 벨 등 다른 곳에서 쓸 수 있게).

**V**
- 알림함: `main`(모바일 폭 가득 · PC 640 가운데 + h1) / 창 줄(위아래 12 · 좌우 24): DS `Tabs`(md) [관객][호스트] + 다른 창 새 알림이면 DS `Badge` small(탭 글자 오른쪽 위, 스크린리더 " · 새 알림") … "최신순" `Label/md` + chevron-down 12(누를 수 없음) / 행(위아래 16 + 구분선 묶음 4 · 좌우 24 · 사이 8): `ic_*` 24 + 이름 `Heading/sm - emphasized` … 상대 시간 `Heading/sm` `interaction/inactive` / 본문 `Body/lg`. 읽은 줄은 글자 · 아이콘 `interaction/inactive`. 아이콘 관객 창 filled(선물 · 티켓 · 시계), 호스트 창 outline(주문 상세 · 사람), 모르는 타입 벨.
- 주문내역: 정렬 라벨에 chevron-down 12(간격 4) — 공연 리스트 "공연임박순"과 같은 고정 라벨.

**결정**
- 🤖 Claude 판단 — 창 구분을 `type`으로(서버 필드 없음) / 근거: GUI 두 프레임의 알림 종류 · 백엔드 `NotificationType` 수신자 주석 / 되돌리려면 `KINDS[].tab`(서버 `box`가 오면 GN-1 파라미터로).
- 🤖 Claude 판단 — "창 열면 모든 새 알림 읽음"을 **그 창만**(PN-3 ids)으로 / 근거: GUI 두 프레임 모두 다른 창 탭에 빨간 점이 남아 있음 — `readAll`이면 다른 창 점이 사라진다 / 되돌리려면 `useNotificationInbox`에서 `readAll()`.
- 🤖 Claude 판단 — 읽음 처리한 줄을 이번 방문 동안 진하게(Q266) / 근거: 열자마자 흐려지면 무엇이 새것이었는지 못 본다 / 되돌리려면 `seen` 빼고 `isNew = !isRead`.
- 🤖 Claude 판단 — 그려지지 않은 11종 이름(Q264, 코멘트 `2018351486`) / 되돌리려면 `KINDS[].label`.
- 🤖 Claude 판단 — 읽은 줄 opacity 0.3 → `interaction/inactive` 색(Q265) / 근거: 시간 글자가 #EAE9E8로 사라짐 · 대비 검사(`a11y` 대기 목록 색) / 되돌리려면 `row` `[data-new="false"]`.
- 🤖 Claude 판단 — 정렬 "최신순 ⌄" 고정(Q268, 코멘트 `2018351473` · `2018351476`) / 근거: 서버 정렬 없음(B75), 공연 리스트 선례(사용자 지정 2026-11-08) / 되돌리려면 DS dropdown(관심 호스트 `FollowingHostsView`처럼).
- 🤖 Claude 판단 — 빈 창 · PC 가운데 640 · [모두 읽음] 없앰(Q267, 코멘트 `2018351490`).
- 관심 호스트 새 공연 알림은 그리지 않음(서버 없음 — Q269, 코멘트 `2018351481`, B75-4).

**Figma 코멘트(2026-11-22, `-impl`)**: `1047:4204` [개발 · 디자인 없음] 알림함 정렬 "오래된순" · `1047:32385` 주문내역 정렬 "오래된순" · `1172:14983` "관심 호스트" 새 공연 알림 · `1047:4330` 그려지지 않은 알림 종류의 이름 · 읽은 줄 색 · `1047:4341` 알림함 빈 창 · PC.

**사용자 대기(서버)**: B75 — GN-1 창(`box`) · 창별 안 읽은 수 · 정렬, O-2 정렬, 관심 호스트 새 공연 알림. 관제탑이 백엔드 이슈로.

**테스트**: unit — `notification-rules`(17종 창 · 이름 · 아이콘, `?tab=`, ids 읽음 · 100개 나누기) · `useNotification`(읽음 7 · 알림함 9: 창 나누기 · `?tab=host` · 열면 그 창만 PN-3 · `isNew` · 탭 빨간 점 · 창 바꾸면 그 창만 한 번 · 이동 경로 · 빈 상태). e2e `notifications`(창 15건 · 열면 ids 읽음 + 공지 바 · 호스트 창 · 두 창 다 보면 다시 와도 읽음). QA `notifications` NOTI-1~7 · `mypage`(주문내역 정렬 라벨 설명).

**범위 밖**: 위 공지 띠(셸) · 벨 자리(셸 — 확인만, 읽음 뒤 빨간 점 꺼짐 확인).

## 공연 상세 PC 오른쪽 패널에서 두둥 티켓 안내(A-4) 뺌 — 사용자 지시(2026-11-22, `fix-a4-pc`)

근거: 사용자 지시(2026-11-22, 관제탑 대화) "공연상세페이지 우측패널 저 문구 지워" — 대상은 legal-copy A-4(티켓 선택, 제29조②) 3줄. 약관 근거 문구를 빼는 일이라 CLAUDE.md 규칙의 예외 — **사용자 직접 지시**.

- 범위: PC(1024~) 오른쪽 예매 패널만. 모바일 하단 고른 티켓 줄(시트를 닫은 뒤)은 그대로.
- 구현: `PickedTicket`에 `showNotice`(기본 true). PC 카드를 그리는 `TicketSelector showPicked`가 `showNotice={false}`로 넘긴다 — 서버와 클라이언트가 같은 DOM(patterns §1), 화면 크기 JS 분기 없음. 모바일은 `EventDetailView` dock의 `PickedTicket`(기본값)이라 안내가 남는다.
- 입금 전 고지(제29조②)는 체크아웃 주문 확인 창 A-6 고지 ①~③(`CheckoutAgreements`)에 그대로 있음을 확인. 동의 문구가 아니라 `AGREEMENT_VERSION`은 그대로.
- legal-copy A-4 행에 한 줄.

**테스트**: QA `ticket-select` TKS-3(PC 1440)에 "두둥 티켓을 골라도 패널에 A-4 안내 없음" 단계를 더함. TKS-1(모바일 고른 티켓 줄 A-4 3줄)은 그대로. e2e에는 이 문구를 찾는 단계 없음.

## 주문 완료 화면 입금 안내 뺌 — Q252 사용자 결정(2026-11-22, `fix-q252`)

근거: 사용자 결정(2026-11-22) "Q252 → 무조건 디자인대로". Ready 주문 완료(`939:27829` · PC `1989:32727`)에는 입금 안내가 없다(디자이너 답글 `2018288514` "여기서 주문번호/금액/계좌가 왜 떠야돼죠?"). B23(사용자 결정 2026-11-02 "완료 화면에 계좌 · 금액")의 그 부분을 대체한다 — 주문을 입금 전에 먼저 만드는 순서(B23 본체)는 그대로.

- `OrderCompleteView`: `DepositGuide` 줄을 뺐다 — 일러스트 · 제목 · 안내 문구 · [주문내역] [티켓 페이지로]만(GUI대로).
- `DepositGuide` 컴포넌트와 `DepositGuide.css.ts`를 지웠다(쓰는 곳 없음). 남은 `orderTossLink` · `TossTransferButton`은 `checkout/ui/TossTransfer.tsx`로 옮김(주문상세 · 테스트가 쓴다).
- **입금할 길 확인**: 주문상세(`/orders/[uuid]`) 결제정보(`OrderPaymentInfo`)에 입금자명 · 입금은행 · 결제계좌[복사] · 예금주 · 결제방식, 금액(`OrderAmountInfo`), 승인 대기 + 토스 송금이면 [토스 앱에서 송금하기]가 그대로 있다. 완료 화면 [주문내역] → 주문상세로 간다. 입금 확인 창(A-6, 체크아웃)에도 계좌 · 금액이 있다.
- 약관 고지 A-6(체크아웃 입금 확인 창)은 그대로.
- 문서: design-requests Q252 닫음 · Q97 한 줄, backend-questions B23 한 줄, gui-screens 주문 완료 행, figma-deviations U12.

**테스트**: e2e `checkout`(두둥 주문 — 완료 화면에 `deposit-guide` · `toss-link` 없음, 새로고침 뒤도 없음, 주문상세 결제정보에 계좌 · 금액 50,000원). QA `checkout` CHK-1(완료 화면 입금 안내 없음) · CHK-6(완료 화면엔 송금 링크 없음 → 주문상세에 [토스 앱에서 송금하기] 금액 = 총액) · CHK-7(수동 — 주문상세에서 송금).

## 주문 카드 상태 칩 3개 · 옵션 답 "아니요"(2026-11-22, `fix-381-378` — Frontend #381 · #378)

근거: Frontend #381(2026-11-22 회의 결정 — 주문 카드 O-2 칩), #378 백엔드 답(옵션 답 버튼 글자 · 알림 읽음 N-3).

**L**
- `order-status`: 주문 카드 전용 `orderCardChip(status)` — `PENDING_APPROVE` · `APPROVED` · `REFUSED`만 칩(라벨 · 색은 상세 `orderStatusView`의 같은 표에서), `CANCELED` · `REFUNDED` · `null` · 모르는 값은 `null`(칩 없음), 보조 칩(`refund`)은 늘 `null`. 주문 상세(O-3)는 `orderStatusView` 그대로(회의에서 다루지 않음 — 보조 칩 · 주문취소완료 · 환불요청 · 환불완료 유지).
- `useMyOrders`: 행 필드 `statusView` → `chip`(`orderCardChip(o.status)`).
- `option-answer`: `YES_NO` 버튼 글자를 서버 선택지 그대로("예" · "아니요") — "아니요" → "아니오" 바꿔 보이던 표를 뺌. 답이 `choices`에 없으면 입력칸 · 옵션 삭제(`null`)면 입력칸은 #348에서 이미 그렇다(확인).

**V**
- `OrderSummaryCard`: `statusView`가 `null`이면 칩 자리를 그리지 않는다(금액만). 상세 요약 카드는 그대로.

**확인만(코드 변경 없음)**
- #378 ①: 옵션 답 `optionType` · `choices`는 #358(BE-961)에서 이미 씀 — 내 주문 상세는 `SelectButton readOnly`, 호스트 주문 상세 · 발급 티켓(`hosting/guest` `OptionAnswers`)은 답 글자를 그대로(서버 "아니요"를 바꾸지 않음). 관객 선물 · 티켓 화면에는 옵션 답을 그리는 곳이 없다.
- #378 ②: 알림 읽음 PN-3 `readAll` · `notificationIds`(100개씩)는 #379에서 씀, 응답 `unreadCount`로 벨 캐시(`useNotificationBell`)를 바로 채움(`useReadNotifications`).
- #381 ③: 데스크탑 배치(가운데 열) 그대로.

**#381 ② 정렬 라벨(관제탑 검토 뒤)**: #379가 #372 GUI대로 넣은 ⌄(chevron-down 12)를 뺌 — "최신순" 글자만. 누를 수 있는 메뉴가 아니고(O-2 정렬 없음 B75) 회의 결정이 "글자만". 공연 리스트 "공연임박순 ⌄"(사용자 지정 2026-11-08)와 알림함 "최신순 ⌄"(Q268)는 이 결정 범위 밖이라 그대로.

**결정**
- 🤖 Claude 판단 — 카드만 숨기지 않고 **매핑을 나눔**(`orderCardChip` 따로) / 근거: 카드와 상세가 보여 줄 칩 종류가 달라졌다(카드 3개 · 상세 그대로). UI에서 상태를 골라 숨기면 상태 규칙이 화면으로 샌다(plan §0 — 규칙은 model) / 되돌리려면 `useMyOrders`에서 `statusView: orderStatusView(o.status, o.refundStatus)`.
- 체크아웃 옵션 입력의 [예][아니오](`checkout/ui/OptionFields` — 서버에 `YES`/`NO`로 보내는 입력)는 이 이슈 범위(주문 상세 · 호스트 주문 상세 · 발급 티켓 · 선물 상세) 밖이라 그대로 — 디자이너 답에 따라 맞출 수 있다.

**Figma 코멘트(2026-11-22)**: `2018362242` 주문상세 `1175:19046` 옵션 답 버튼 — `[개발 · 서버 값]` 버튼 글자를 서버 값 "아니요"로 맞춤 알림.

**테스트**: unit — `mypage-rules`(주문 카드 칩: 3상태 × refundStatus 4값 → 칩 하나 · 보조 칩 없음, `CANCELED` · `REFUNDED` · `UNKNOWN` · `null` → 없음) · `useOrders`(행마다 `chip` = `orderCardChip(상세 status)`, 호스트 취소 · 환불 요청 · 환불 완료 행은 칩 없음) · `option-answer`(YES_NO 글자 "아니요"). QA `mypage` MY-4(거절 유료 카드 "승인거절" 하나 · 취소 · 환불 4장 칩 없음) · 옵션 답 [아니요]. e2e `mypage` 그대로 통과.

## 모바일 티켓 시트 — 고르면 바로 닫힘(2026-11-22, `design-386` — Design Sync #386)

근거: Design Sync #386(Design: 수정, Tomato) — 공연상세 - 티켓 구매하기 선택 `759:21725`(Ready for dev): "티켓 구매하기 선택 시 → 지금처럼 바텀시트 → 티켓 선택하면 바로 바텀시트 사라지고 티켓 구매하기 위쪽에 카운터 나타남". 지금 판 프레임은 시트 안에 목록뿐(버튼 줄 `1948:25358` 없음, 옛 시트 노드 `1948:39697`은 지워짐).

- `TicketSheet`: footer(`BuyButtons` [문의][티켓 구매하기]) 뺌. `TicketSelector onPicked` → `release()` 뒤 시트 닫기(곧바로 하단 [티켓 구매하기] push와 기록이 엇갈리지 않게 — 예전 `onBuy`와 같은 순서). `onContact` prop · 부모 `contactFromSheet` 지움. `BuyButtons inSheet` · `buyButtonsSheet` 지움.
- `TicketSelector`: `onPicked?` — 줄을 눌러 그 티켓이 고른 상태가 될 때만 부른다.
- `useTicketSelection.select`: 결과를 `boolean`으로 돌려준다(새로 골랐거나 이미 고른 티켓 `true`, 다른 티켓(1주문 1종류 경고) · 살 수 없는 줄 `false`). 규칙 자체는 그대로.
- PC 오른쪽 패널은 그대로(`onPicked` 없음).

**결정**
- 🤖 Claude 판단 — 시트 버튼 줄 [문의][티켓 구매하기]도 뺐다 / 근거: #386 판 `759:21725`에 버튼 줄이 없다. [문의]는 시트를 닫은 뒤 하단 바에서 / 되돌리려면 `TicketSheet`에 `footer={<BuyButtons …/>}`(git 이력).
- 🤖 Claude 판단 — 다른 티켓이 이미 골라져 있으면(1주문 1종류) 토스트만, 시트는 열린 채 / 근거: 선택이 바뀌지 않았으니 닫을 이유가 없다(실제로는 고른 티켓이 있으면 하단 버튼이 결제로 가 시트가 열리지 않는다) / 되돌리려면 `TicketSheet` `onPicked` 조건.
- design-requests에 이 동작의 Q는 없었다 — #355의 판단은 이 문서 위 절(`gui-event-detail`) 🤖 줄이었고 거기에 "#386으로 바뀜"을 붙였다. Figma 코멘트 `2018321028`(1번 — 고르기 전 시트 버튼)에 답글 `2018377422`.

**테스트**: unit `useTicketSelection`(select 결과 true/false). e2e `checkout`(시트 → 고르면 닫힘 → 하단 → 체크아웃, 시트 DOM 없음) · `a11y-keyboard`(모바일 Enter로 고르면 시트 닫힘 → 고른 티켓 줄 수량). QA `ticket-select` TKS-1(시트 버튼 줄 없음 · 고르면 닫힘) · TKS-1b(시트 안 [문의] 없음 → 닫고 하단 [문의]) · TKS-6, `checkout` CHK-1 · `integration` 모바일 흐름.

## 공연 리스트 "지난공연보기" 토글 크기(2026-11-28, `design-390-391` — Design Sync #390 · #391)

근거: Design Sync #390(예매하기 `759:7895`) · #391(예매하기(2줄) `939:34039`) — 둘 다 Ready for dev, 변경 내용 "토글 사이즈 수정"(Tomato). 두 프레임의 Toggle 인스턴스(`759:8030` · `939:34052`)가 디자인 시스템 Toggle(`77:8`)의 새 `Size=18` 변형이다 — 직접 그린 것이 아니라 DS 변형이라 `FIGMA-CUSTOM` 주석 없이 `src/ui` Toggle에 크기 축을 더했다.

- 디자인 시스템 판 비교(`ds_diff` 11-22T10:46Z → 11-28T13:20Z): Toggle `Size` 18/24 축 — 18은 트랙 34×18 · 모서리 12(알약) · 손잡이 14 · 안쪽 2 · 켜짐 손잡이 x 18, 색 변수는 24와 같다. 같은 판의 Bottom sheet 변경은 반영 대기(design-system §8 2026-11-28 절).
- `Toggle`: `size?: Responsive<18 | 24>`(기본 24). 크기 값은 vanilla-extract 변수(`createVar`) — 모바일 클래스 + 데스크탑 미디어 클래스로 같은 DOM에서 CSS가 크기를 정한다(patterns §1).
- 공연 리스트: `size={{ mobile: 18, desktop: 24 }}` — 모바일 Ready(`759:8030` · `939:34052` · 태그 선택 `759:11882`)는 18, PC Ready(`1970:2069` · `1979:2269`)는 24.
- 다른 Toggle 화면(호스팅 티켓 폼 · 옵션 · 체크아웃 · 마이페이지 마케팅 수신)은 기본 24 그대로 — 코드 변경 없음.

**결정**
- 🤖 Claude 판단 — 결과 없음 모바일 프레임(`1184:33829` 토글 `1184:33842` · `1270:36348` 토글 `1270:36361`)은 아직 `Size=24`지만 **모바일은 모두 18** / 근거: 같은 필터 줄이고 이슈 두 개 · 태그 선택 프레임이 모두 18 — 결과가 0건이 되었다고 토글 크기가 바뀌면 어색하다. 두 프레임은 이슈 전 판 그대로 남은 것으로 봄 / 되돌리려면 결과 없음일 때만 `size={24}`. Figma 코멘트 `2026668665`(`1184:33842`)로 물음.

**Figma 코멘트(2026-11-28)**: `2026668665` 결과 없음 `1184:33842` — `[개발 · 확인]` 결과 없음 두 화면 토글 크기. 두 이슈 프레임에 열린 코멘트는 없었다.

**테스트**: 스토리 `Toggle` `Size18`(34×18 play 단언) · `Responsive`. QA `events` EVL-1에 토글 크기 단계(모바일 34×18 · PC 45×24). e2e `event-list` · `home` · `a11y` · `a11y-keyboard` 통과.

## 기본 정보 · 공연 대시보드 Design Sync — 미리보기 · 문의처 추가 버튼, 체크리스트 바운딩 없는 체크, 카드 패딩, 공연 취소 간격 + DS Box no fill · Title 24(2026-11-29, `design-398-405` — Design Sync #398~#405)

근거: Design Sync #398 · #399(기본 정보 모바일 `748:33351` · `748:33451` · `1269:29502`, PC 1440 `748:34006` · `1277:29907` · `1588:53014` · `1588:53738` · `1592:16568` · `1595:2407` — 모두 Ready. `1595:1697` 미리보기는 Ready가 아니라 보지 않음) · #400(DS `Box` `120:1249`) · #401(대시보드 등록 전 `727:23088` · `745:32167`) · #402(`티켓 판매 정보_v2` `1905:3535`) · #403 · #404(등록 후 `669:2787`) · #405(DS Typography `400:592`). 작성 Nemin 2026-11-29 16:03~16:32 KST. DS 판 비교 11-28T13:20Z → 11-29T07:17Z(design-system §8 2026-11-29 절).

- **#398 · #399 기본 정보**: [미리보기]가 DS Button `Color=Secondary`(모바일 Large 56 · PC medium 46 — 전에는 primary 2). `EditorBottomBar`에 `previewVariant`(기본 `tonal`) — 기본 정보만 `secondary`. 상세 정보 Ready(`767:39585` primary 2 · `767:39645` Primary)는 그대로 두었다. [+ 문의처 추가]가 DS Button `Color=primary 2, size=small, Icon=True`(32h · 모서리 8 · 아이콘 16) — 코드 `tonal` `sm`이 같은 값. 아이콘 16은 코드 아이콘이 24 그림뿐이라 CSS로 줄여 그림(`BasicInfoSections.css.ts` `addIcon`). 둘 다 DS 인스턴스라 `FIGMA-CUSTOM` 없음.
- **#400 DS Box `type=no fill`**: `Checkbox` `shape="none"`(테두리 · 채움 없음, 꺼짐 ✓ `text/disabled-label` · 켜짐 ✓ `text/primary-label`, Indicator를 늘 그림) + 입력이 아닌 표시 `CheckboxMark`(같은 recipe, `aria-hidden`).
- **#401 대시보드 체크리스트**: DS `필수 체크리스트`(`2184:37163` · `2184:37164`)가 no fill 변형으로 바뀌어 등록 전 모바일 · PC(`1929:*` 6장 — REST로 확인, 모두 `type=no fill`) 모두 바뀜. 행 전체가 링크라 `CheckboxMark shape="none"`(옛 직접 그린 `checkMark` 원 지움). `data-done` · 숨은 "— 완료" 글자는 그대로.
- **#402 판매 카드**: `SalesCard` 패딩 16 · 24 → 위 24 · 좌우 24 · 아래 16(세 변형 모두 — 모바일 · 1133 · 1280 · 1440 · 1920 인스턴스도 같은 값).
- **#403 입장 현황**: `EntranceCard` 패딩 위 16 · 아래 4 → 위 24 · 아래 8(모바일 `767:37454`와 DS `입장 현황` 데스크탑이 같은 값 — PC 프레임 5장도 같음).
- **#404 공연 취소**: 제목 ↔ 설명 간격 8 → 4(`space/1`). 버튼 줄 위 8은 그대로(설명 ↔ 버튼 12). PC 프레임 5장도 4.
- **#405 Title 24**: `typography` `title24`(Kartrider 24/120%/-1%) · `titleNumber24`(숫자 글꼴 Pretendard — Q14). GUI 파일 전체(REST)에서 Ready 노드 중 새 24 스타일을 쓰는 텍스트 없음 — 토큰만(design-system §8 "쓰는 화면 없음 — 반영 대기 아님").

**결정**
- 🤖 Claude 판단 — `Box` no fill은 Figma에 `Status=disabled` 두 변형뿐이라 켤 수 있는 상태(`shape="none"`을 입력으로 쓸 때)도 같은 색 / 근거: 쓰는 곳(체크리스트)은 입력이 아니고 Figma에 다른 상태가 없다 / 되돌리려면 `Checkbox.css.ts` `shape.none` selectors.
- 🤖 Claude 판단 — 체크리스트 표시는 Radix Checkbox가 아니라 `CheckboxMark`(span) / 근거: 행 전체가 링크(`<a>`)라 안에 버튼을 두면 상호작용이 겹친다(전에도 모양만 그린 span이었다) / 되돌리려면 `EventDashboardView.tsx` 체크 자리.
- 🤖 Claude 판단 — [미리보기] 색은 기본 정보만 바꿈 / 근거: 이슈가 기본 정보 프레임만, 상세 정보 Ready는 아직 primary 2 / 되돌리려면 `EventInfoView` `previewVariant` 줄 삭제.
- 🤖 Claude 판단 — [+ 문의처 추가] 글자 대비 4.03:1(Violet 400 on Violet 100, 12px)은 DS 색 그대로 두고 `e2e/a11y.spec.ts` `CONTRAST_PENDING_DESIGN`에 색 쌍을 더함(규칙은 끄지 않음) / 근거: 다른 토큰 대비 미달과 같은 처리(design-requests P14) / 되돌리려면 그 줄 삭제 — Q270, Figma 코멘트 `2026789408`(`748:33414`).

**Figma 코멘트(2026-11-29)**: `2026789408` `748:33414` — `[개발 · 디자인 확인] [+ 문의처 추가] 글자 대비`. 대상 프레임의 열린 코멘트(11-22 Nemin 메모 "글씨 밸런스" · "크기, 색깔 개선" · "색깔 다시보기" · "왼쪽정렬로 수정" 등)는 이번 이슈 범위 밖 — 손대지 않음.

**범위 밖(PR 본문)**: 입장 현황 숫자 정렬 — Figma 렌더는 왼쪽(묶음 정렬 MIN, 글자 칸 안에서만 오른쪽)이고 코드는 #327 반영대로 오른쪽. 문의처 추가 · 미리보기 버튼 폭이 Figma보다 몇 px 좁음(글자 폭 차이). `공연 리스트_Desktop` 칩 `tag_v2`, 11-28 Bottom sheet — DS 반영 대기.

**테스트**: 스토리 `Checkbox` `NoFill`(꺼져도 ✓ · 바탕 투명) · `Mark` · `Matrix`에 none 줄. QA `hosting-event` HE-1(꺼짐 회색 ✓ · 바운딩 없음) · HE-2(켜짐 검정 ✓) · HE-4([미리보기] Secondary · [+ 문의처 추가] primary 2 32h) · HE-12(공연 취소 제목 ↔ 설명 4), `hosting-guests` 등록 후 대시보드(판매 24/16 · 입장 24/8). e2e `hosting-event` · `hosting` · `hosting-guests` · `hosting-ticket` · `hosting-checkin` · `a11y`(Q270 색 쌍) · `a11y-keyboard` · `shell` · `shell-activity` · `response-headers` 통과.

## 대시보드 PC 글자 크기 · DS Button primary 2 색 · 기본 정보 [+ 문의처 추가](2026-11-29, `design-408-410` — Design Sync #408 · #409 · #410)

근거: Design Sync #408(대시보드 PC 23장 — 등록 후 `669:2350` · `669:2972` · `680:672` · `712:1646` · `745:32726` · 통계 `1887:*` · 가이드 `1904:2952` · 취소 `1912:*` · `1913:37541` · 등록 전 `727:23210` · `1929:*`, 모두 Ready) · #409(DS `Button` `36:24`) · #410(기본 정보 모바일 `748:33351` · `748:33451` · `1269:29502`). 작성 Nemin 2026-11-29 17:52~17:57 KST. GUI 판 비교 `2427139010836603360`(07:30Z) → 지금, DS 판 비교 07:17Z → `2427182119958720537`(09:02Z, design-system §8 "2026-11-29 저녁" 절).

- **#408 대시보드 PC 글자**: PC 프레임 5폭(1133 · 1280 · 1440 · 1920)이 모두 같은 값으로 모임 — 머리 호스트 `Heading/sm` → `Label/md`, 일자 · 시간 · 장소 · 태그 16 → `Label/md-emphasized` / `Label/md`, 통계 숫자 20 → `Heading/md2 - emphasized`(18), 판매 · 입장 제목 18 → `Heading/sm - emphasized`, 도넛 · 입장 숫자 24 → 18, 금액 20 → 18, "총액" · 판매 전 문구 `Body/md` → `Label/md`, "QR 체크인 열기" 16 → `Label/md-emphasized`, 사이드바 메뉴 18 → 16(DS `사이드바 메뉴`). 모바일 3장(`669:2787` · `727:23088` · `745:32167`) 글자는 안 바뀜 → `SalesCard` · `EntranceCard`는 모바일 값 그대로 PC(1024~)만 `desktopText()`(새 `src/ui/theme/text-style.ts`, 호스팅 티켓의 `textOf`를 옮겨 옴)로 덮음. 통계 카드는 글자와 같이 PC 패딩 12 · 16 → 16 · ↗ 위 16 · DS `ic_대시보드` 36 → 28(PC 28 · 모바일 인스턴스 32).
- **#409 Button primary 2**: 글자 있는 변형 배경 Violet 100 · 200 · 300 → 50 · 100 · 200(아이콘만 판과 같은 색). `tonal` 배경을 `brand.secondary` 계열로, 아이콘만 compound는 지움. 글자 그대로 → Normal 대비 5.47:1로 Q270 풀림 — `e2e/a11y.spec.ts` `CONTRAST_PENDING_DESIGN`의 `#633ee7 #d5c9ff` 줄 지움. 쓰는 곳: 기본 정보 [+ 문의처 추가] · 상세 정보 [미리보기](`EditorBottomBar` 기본) · 선물 받기 · 선물 완료 [홈] Large · 아이콘만(공연 상세 [문의] · 주문 상세 말풍선 — 색 원래 같음).
- **#410 [+ 문의처 추가]**: 노드 다시 받음 — DS `primary 2, small, Icon=True` 그대로, 99×32 · 패딩 12 · 간격 4 · 아이콘 16(DS도 `ic add size=24`를 16으로 줄인 것 — 16 변형 없음) · 글자 12/500. 바뀐 것은 바탕 #F2EEFF뿐(#409로 해결). CSS 축소(`addIcon`)는 유지. PC `748:35297`도 같음.

**결정**
- 통계 카드 PC 패딩 16 · 아이콘 28 · 숫자 18은 판단이 아니라 DS 값 — PC 인스턴스가 새 DS `대시보드 _ 티켓`(`1044:911`) `tablet`, 입장 현황 PC는 DS `입장 현황` `type=tablet`(둘 다 크기 외 override 없음, tap-review에서 다시 확인). 모바일 통계 아이콘 32는 GUI 로컬 `대시보드 모바일 버튼` 인스턴스 값(기존 FIGMA-CUSTOM).
- 🤖 Claude 판단 — DS `사이드바 메뉴` 16은 대시보드뿐 아니라 공연 사이드바 전체(모든 공연 화면 PC · 모바일 공연 메뉴 드로어)에 퍼짐 / 근거: DS 컴포넌트 값 자체가 바뀜(인스턴스 override 아님), 드로어는 와이어 근거라 같은 컴포넌트 / 되돌리려면 `SidebarMenu.css.ts` `headingSm` → `headingMd2`.
- 🤖 Claude 판단 — primary 2 새 변수 이름 없이 값으로 매핑(`brand.secondary` 계열) / 근거: Desktop Bridge 라이브러리 조회가 시간 초과, 값이 Violet 50 · 100 · 200으로 기존 토큰과 같음 / 되돌리려면 `Button.css.ts` `tonal`.

**Figma 코멘트**: 없음.

**범위 밖(PR 본문)**: 사이드바 공연 카드 공연 이름(코드 `Heading/md2 - emphasized` 18, Figma 16/700 — 이번 판에서 안 바뀜) · 등록 전 [공연 등록하기] Disabled 글자(GUI 인스턴스 `Label/lg` 400 — DS는 700, 코드 700) · 취소 확인 체크됨 `1913:37541`만 유의사항 16(다른 프레임 14) · 태블릿 `680:672` 사이드바 "대시보드"가 선택인데 500 · 입장 숫자 정렬(#406 그대로) · 일정 패널 단계 날짜 `Label/xs` 11 vs `Body/sm` 13 섞임.

**테스트**: 스토리 `Button` `StateColors`(tonal 바탕 #F2EEFF · hover/active `brand.secondary*`). QA `hosting-guests` HG-1 새 단계(PC/모바일 글자 크기 · 통계 아이콘 28/32 · 사이드바 16/700), `hosting-event` HE-4([+ 문의처 추가] 바탕 Violet 50). e2e는 PR 본문.

## 공연 리스트 태그 선택 새 프레임 — 패널 위 고른 칩 · 목록 위 태그 줄(2026-11-29, `design-394-396` — Design Sync #394 · #395 · #396)

근거: Design Sync #394(`2170:3574` 예매하기 - 태그선택, Ready) · #395(`2168:5298` 예매하기 - 태그선택 (선택 칩)) · #396(`2168:5503` 예매하기 - 태그선택된 상태). 작성 Tomato 2026-11-29 00:01~00:03 KST. **#395 · #396은 이슈 때 Ready가 아니었지만 사용자 결정 2026-11-29로 지금 구현**(이 세 프레임 한정 예외) — 작업 중 REST devStatus를 보니 둘 다 `READY_FOR_DEV`로 바뀌어 있었다. 데이터 계약(GP-2 `tagIds` · 주소 `?tagIds=1,2`)은 그대로.

- **#394 태그 패널**: 첫 분류 머리 오른쪽 [초기화]가 없어짐(옛 `759:11869`) — 분류 · 칸 · 구분선은 같음.
- **#395 패널 위 고른 칩**(`2168:5701`): 고르면 패널 맨 위에 칩(줄바꿈 · 간격 8) + 오른쪽 위 [초기화](12 tertiary 밑줄). 칩은 `tag_v2` small · round · grey · weak를 떼어 `ic_close` 12를 붙인 모양(왼 8 · 오 4 · 간격 1, 글자 · ✕ #b8b7b3) → `src/ui` `Chip`에 `RemovableChip`(칩 전체가 버튼, `"<이름> 빼기"`)을 더하고 글자색만 화면에서 `text/tertiary`로 덮어씀(FIGMA-CUSTOM). 안 고르면 줄 · [초기화] 없음.
- **#396 목록 위 고른 태그 줄**(`2168:5596`): 필터 줄과 카드 격자 사이(위아래 16). 칩 묶음은 가로 스크롤(스크롤바 숨김) + 오른쪽 16 흰 흐림(`2168:5622` 그라데이션 → `mask-image`), [초기화]는 스크롤 밖 오른쪽(간격 16). 칩 ✕ → 그 태그만(`useEventList.removeTag`), [초기화] → 태그만(`resetTags`, 검색어 · 지난공연 그대로).
- L: `toTagPanel`에 `selectedTags`(패널 순서), `useEventList`에 `tags.selected` · `removeTag`.

**결정**
- 🤖 Claude 판단 — 칩 순서는 패널 순서(분류 → 분류 안, GE-11 응답 순) / 근거: Figma는 고른 순서처럼 보이지만(정기 · 연합 · 클래식 · 어쿠스틱) 주소 `tagIds`는 정렬된 id라 고른 순서가 남지 않음 — 계약을 바꾸지 않고 새로고침 · 공유에도 같은 순서 / 되돌리려면 주소에 고른 순서를 남겨야 함(`normalizeTagIds` 정렬 — 캐시 키 · 공유 주소가 바뀌는 계약 변경). Figma 코멘트 `2168:5596`.
- 🤖 Claude 판단 — 칩 전체가 ✕ 버튼 / 근거: 22h에서 ✕ 12만 누르기에는 작음 / 되돌리려면 `RemovableChip`을 span + ✕ 버튼으로. Figma 코멘트 `2168:5701`.
- 🤖 Claude 판단 — PC(1024~)는 칩 묶음이 내용 폭만 차지해 [초기화]가 마지막 칩 뒤 / 근거: PC 판 없음, 1280 줄 끝이면 칩과 멀다 / 되돌리려면 `SelectedTagBar.css.ts` `media.desktop` `flex` 줄 삭제. Figma 코멘트 `2168:5596`.
- 🤖 Claude 판단 — 오른쪽 흐림은 늘(넘치지 않아도), 왼쪽 흐림 없음 / 근거: Figma가 칩이 다 보일 때도 그라데이션을 그림 / 되돌리려면 `scroller` `maskImage`.
- 🤖 Claude 판단 — 패널 위 칩은 많아도 줄바꿈만(창 안 스크롤 없음, 창이 길어짐) / 근거: Figma 칩 묶음이 줄바꿈(`counterAxisSpacing`) / 되돌리려면 `selectedList`에 최대 높이. Figma 코멘트 `2168:5701`.
- 🤖 Claude 판단 — 고른 태그로 0건이면 줄은 그대로 + 아래 기존 `1270:36348` 결과 없음([필터 초기화]) / 근거: 두 프레임이 따로 있고 겹친 판이 없음.
- [초기화] 높이 22(Figma 21 — 칩과 같은 줄 높이로 위아래 간격 16을 맞춤). 읽어 주는 이름 "태그 선택 초기화"는 그대로.
- 뒤로가기: 태그 패널은 Radix Popover라 patterns §6 "팝오버는 해당 없다"대로 뒤로가기가 패널을 닫지 않고 이전 화면으로 간다(ego-browser 확인). 바꾸려면 Popover에 `useCloseOnBack`을 붙여야 하는데, 칩 클릭마다 주소를 `history.replaceState(null, …)`로 바꿔 오버레이 표시(`ddOverlay`)가 지워진다 — 그대로 둠.

- tap-review(#413): 태그 목록(GE-11)을 못 읽으면 칩 이름을 몰라 목록 위 줄이 통째로 사라져 `?tagIds`로 걸린 필터를 풀 길이 없었다 → 그때는 칩 없이 [초기화]만 둔다(`hasHiddenTags`). QA EVL-8에 단계 추가.

**Figma 코멘트(2026-11-29)**: `2026859733` `2168:5596` — `[개발 · 디자인 없음] 목록 위 고른 태그 줄 — 비어 있는 상태들` · `2026859737` `2168:5701` — `[개발 · 디자인 확인] 태그 창 위쪽 고른 태그 칩`.

**테스트**: 단위 `event-list-filter.test`(고른 태그 패널 순서) · `useEventList.test`(`removeTag`). 스토리 `Chip` `Removable`(22h · 누르면 `onRemove`). QA `events` EVL-2(#394 [초기화] 없음 · #395 패널 위 칩 · ✕ · [초기화] 뒤 사라짐) · 새 EVL-2b(#396 줄 없음 → 8개 · 모바일 가로 넘침 → ✕ → [초기화]로 태그만). e2e `event-list`(태그 버튼 선택자 `/^태그(\s*,|$)/` — [태그 선택 초기화]와 겹쳐서) · `a11y` · `font-preload` · `home` · `shell-activity` · `response-headers` · `shell`.

## Ready 고치기 — DS 2026-12-06 반영 · Button Secondary small · Toast 폭(2026-12-06, `ready-fix-ds-1206` — Ready 전수조사 A #4 · #14, B #1)

근거: Ready 전수조사 A(`ready-audit-2026-12-06-a.md`) 작업 #4 · #14, B(`ready-audit-2026-12-06-b.md`) 작업 #1. DS 판 비교 `ds_diff.py diff 2427182119958720537` → `2429860361715908560`(12-06T13:47Z). GUI 노드는 작업 시작 때 REST로 다시 받음(판 `2429860542610144870`).

- **Fab(DS Button `round Primary`)**: DS 채움이 검정 → 보라 `brand/Primary`(Hover #4b36c4 · Pressed #301891). `Fab` 기본을 `tone="brand"`로. 관객 ↑ · 티켓 [+]는 Figma도 보라. 호스트 홈 · 호스트 공연 리스트 · 멤버 [+](`1452:40792` · `1423:2693` · `1418:39654` · `1418:39658`)는 Ready가 채움을 #0a0a09로 덮어써 `tone="dark"`(FIGMA-CUSTOM). 보고서의 "[+]도 보라"는 호스트 쪽 Ready와 다름 — 노드 채움으로 확인.
- **Button Secondary small 글자** `text.secondaryLabel` → `text.primary`(compound `secondary × sm`). medium · Large 그대로. 스토리 `SecondaryLabelColor`.
- **BottomSheet `raised`**(DS 11-28 대기분): 테두리 · 그림자 없음 · 위 모서리 16 · 막대 위 12 · 버튼 줄 위 24 · 버튼 사이 8. 쓰는 곳은 선물 확인 시트(`GiftActionSections` · `TicketGiftButton` — Ready 프레임 밖이라 DS가 근거). flat의 아래 32/34는 O12 그대로(16 + 안전 영역). 12-06 판의 2단 버튼 글자 칸 폭은 코드 영향 없음.
- **list `202:2034`**: `state` 축 + `second-radio` drop down/up 4변형 — 쓰는 Ready는 체크아웃 판매정보 동의(#415)뿐이라 반영 대기(RA-A1). `List` `274:1669`는 변형 이름만.
- **Toast 폭**: Figma를 다시 읽으니 DS `Toast popup`은 358 그대로이고, 342는 호스트 홈 · 멤버 Ready 7장만 덮어쓴 값(대시보드 `1913:46871` · 상세 정보 `1336:1131` · 티켓 `958:20841` · 예매자 `1029:5720` 등은 358). 그래서 앱 전체가 아니라 그 화면만 342 · 모바일 좌우 24 — `ToastNarrowArea`(숨은 Activity 표시는 빼고 봄). sonner `--width` · `mobileOffset` 좌우를 CSS 변수(`toastPosition.width` · `mobileInset`)로.

**결정**
- 🤖 Claude 판단 — Toast 342를 호스트 홈 · 멤버만 / 근거: DS 컴포넌트 358, 다른 Ready 화면 358, 342는 그 화면 인스턴스 덮어쓰기(R1 화면대로) / 되돌리려면 `Toast.css.ts` `toastWidth` 기본을 342 · `mobileInset` 24로 하고 `ToastNarrowArea` 두 곳을 지운다. Figma 코멘트 `1422:1392`로 확인 요청.
- 🤖 Claude 판단 — PC 토스트 가로 위치(Q279)는 지금대로 공연 화면 본문 영역 가운데 / 근거: `1929:7691`(대시보드 등록 완료)만 화면 가운데, 같은 사이드바 화면 `1325:15101` · `975:8897` · `975:9788` · `956:3647` · `1029:5720`은 본문 가운데(x 854). design-requests Q279 "지금: … 화면 가운데"는 지금 코드(본문 가운데)와 다르게 적혀 있어 다수 Ready를 따름 / 되돌리려면 `EventScopeFrame.css.ts` `shiftX`를 0으로. Figma 코멘트 `1929:7757`.
- 🤖 Claude 판단 — list drop down/up 변형은 코드에 넣지 않음 / 근거: 쓰는 Ready가 #415 체크아웃 동의 하나이고 그 작업(RA-A1)이 동의 방식 · 문구(legal-copy · `AGREEMENT_VERSION`)와 같이 바꿔야 함 / 되돌리려면 RA-A1에서 `InfoRow` 또는 체크아웃 css로.
- 🤖 Claude 판단 — `Fab` `dark` 색은 옛 DS 값(#141413 · Hover #232220 · Pressed #0a0a09)을 그대로 / 근거: Ready 덮어쓰기 값 #0a0a09는 1단계 차이, 상태 색이 없음 / 되돌리려면 `Fab.css.ts` `tone.dark` 배경을 `surface.inversePressed`로.

**Figma 코멘트**: GUI `1422:1392`(토스트 342 — 앱 전체 한 폭이면 어느 쪽인지) · GUI `1929:7757`(PC 토스트 화면 가운데 ↔ 본문 가운데).

**테스트**: 스토리 `Fab`(Default 보라 · StateColors · Dark), `Button` `SecondaryLabelColor`, `Toast` `Width`(358 · 좌우 16) · `Narrow`(342 · 좌우 24), `BottomSheet` `Raised`.

## Ready 고치기 2 — 체크아웃 판매정보 동의 · 결제방식 처음 상태 · 개별 옵션 펼침(2026-12-06, `ready-fix-checkout-agree` — Design Sync #415, RA-A1)

근거: GUI `564:4156` · `567:9316` · `567:9159` · `567:8532` · `567:9468` · PC `1999:2832`(판 `2429848633220510407`, 작업 시작 때 다시 받아 보고서와 같음을 확인). 보고서 [`ready-audit-2026-12-06-a.md`](./ready-audit-2026-12-06-a.md) 작업 목록 #1.

**고친 것**
- 모바일 판매정보 = ○ 전체 동의* · ○ (필수) 호스트에게 개인정보 제공 동의* · ○ DUDOONG 구매 및 환불/취소 규정 동의* — 체크 왼쪽 · 오른쪽 ⌄로 내용을 편다(처음 닫힘). 새 `ui/SaleInfoAgreements.tsx`(DS list `second-radio` `drop down/up` 조합이 `InfoRow`·`Accordion`에 없어 화면 css — `FIGMA-CUSTOM`). 옛 `HostProvisionField` · `RefundPolicy`(아코디언) 지움.
- 하단 고정 바의 "주문내용과 환불/취소 규정을 확인하였으며 이에 동의합니다." 줄을 없앴다 — 같은 칸(`agreeRefundPolicy`) · **같은 문구**로 판매정보 셋째 줄로. 바는 [결제하기]만(바 높이 · 비움 칸 다시 셈).
- 동의 칸 글자는 운영 승인 확정 문구 그대로("(필수) 호스트에게 개인정보 제공 동의" · "주문내용과 …") — GUI 글자("호스트에게 개인정보 제공 동의" · "DUDOONG 구매 및 환불/취소 규정 동의")와 의도된 차이(B76-2 대기). `AGREEMENT_VERSION` `'2026-11'` 그대로. 처음 판에서 글자를 Figma대로 바꾸고 `'2026-12'`로 올렸다가 관제탑 검토(#422)로 되돌림. ⌄ 단추 이름은 GUI 줄 이름("DUDOONG 구매 및 환불/취소 규정 내용" 등).
- 결제방식은 처음에 아무것도 고르지 않는다(`paymentChannel: null`) — 안 고르고 내면 "결제방식을 선택해 주세요"(잠정 문구).
- "모든 티켓에 동일 옵션 적용"을 끄면 티켓 아코디언을 모두 편다(`567:8532`).
- 입금 확인 창: 카드 ↔ 두둥 안내 사이 겹친 간격(16 + 16)을 16 하나로 — 390×844에서 덜 잘린다. 여전히 본문이 ~40px 스크롤(안내 3줄 + 체크는 legal-copy A-6 — 의도).

**남긴 것**
- 취소기한 한 줄 "{일시} 이전"(B76-1 · Backend #969 답 전 — 지금 두 줄), 호스트 동의 "(필수)" 글자(B76-2).
- PC 판매정보 패널(Q273 답 전 — 지금 판). PC "취소 기한 · 공연 시작" 두 줄도 B76 대기.
- 확인 창 판 색(흰 판) — RA-A12(`ready-fix-audience-polish`) 몫.

**결정**
- ~~🤖 Claude 판단 — 전체 동의의 ⌄는 두 내용을 같이 펴고 접는다~~ → **디자이너 코멘트로 확정(2026-12-11)**: 전체 동의 줄은 체크만, ⌄ 없음(Figma 코멘트 `2036079117` "전체동의에서 드롭다운 기능 빼기" — 프레임 `567:9159`, 그림에는 ⌃가 남아 있지만 코멘트가 정본). 아래 두 줄의 개별 ⌄는 그대로.
- 🤖 Claude 판단 — 중개자 문장(A-5) · 링크는 처음 닫힘이어도 셋째 줄 아래 회색 상자에 늘 보인다(Figma는 규정 상자 끝). 근거: 약관 제24조① 결제 화면 표시. 되돌리려면: 상자를 `open.refund` 조건 안으로.
- 결제방식 미선택 오류 문구 "결제방식을 선택해 주세요" — 디자인 없음(잠정).

**검사**: typecheck · eslint(바꾼 파일) · vitest(체크아웃 · 동의 · 인증 · 호스트 크리티컬 패스 644) · `pnpm qa checkout` 34/0(새 CHK-22) · `pnpm qa integration` 8/0 · `pnpm qa hosting-guests` 41/0 · e2e checkout · a11y · a11y-keyboard · legal · hosting-guests · response-headers 186/0.

## Ready 고치기 — 앱 공용 확인 창 342 + PC ✕ · DS dropdown 화살표(2026-12-06, `ready-fix-confirm-dialog` #424 — Ready 전수조사 A #5, Design Sync #421)

근거: Ready 전수조사 A(`ready-audit-2026-12-06-a.md`) 작업 #5(Q275) · [팝업M] · [팝업PC]. GUI 노드 15장은 작업 시작 때 `figma_nodes.py shot`으로 다시 받아 보고서 판과 같음을 확인. PC "다이얼로그 + 닫기"(`1496:10812`)를 REST로 재니 DS `다이얼로그` 인스턴스(`2245:32438`) 342 · 안쪽 24 · 묶음 간격 24 · 제목 16/700 · 본문 12/500 · 버튼 줄 꽉 참(45h) + ✕ 24(위 23 · 오른쪽 20) — 이미 있던 `Modal layout="compact"`(연락처 팝업 · 로그인 필요 PC)와 값이 같다.

- **확인 창(`Popup` 기본 · `openConfirm`)**: 모바일 310 → **342**(좌우 24), PC DS `다이얼로그_데스크탑` 420(제목 18 · 본문 14 · 오른쪽 글자 폭 버튼) → **342 + 오른쪽 위 ✕ · 꽉 찬 두 버튼 · 글자 모바일과 같음**. `Popup` `dialog` → `Modal layout="compact"`, `layout="popup"` · `contentPopup` · `popupVariant`(EasyOverlay) · `Popup variant="compact"`는 하나로 합쳐 없앰. 입금 확인 `summary`는 그대로. `openConfirm` 계약(false/throw면 열린 채)은 그대로.
- ✕를 DOM에서 버튼 줄 뒤로 옮김(화면 위치는 그대로 오른쪽 위) — PC에서 첫 포커스가 ✕로 가서 "첫 포커스 [취소]"가 깨졌다(스토리 `Default`가 잡음). 연락처 팝업도 같은 판이라 같이 바뀜(✕가 마지막 탭 순서).
- 확인 창에 본문(content)이 있으면 글자 → 본문 24(권한 변경 `1496:10331` · `1422:1121` — 옛 16). 연락처 팝업(dialog)은 제목 → 값 8 그대로(`[role=alertdialog]`에만).
- 새 `hideCancelOnDesktop`(`Popup` · `openConfirm`) — PC만 [취소]를 숨겨 ✕ + 확인 하나(멤버 권한 변경 PC `1496:10331` "[변경하기] 하나"). 멤버 화면 권한 변경에만 줌.
- **#421 dropdown 화살표**: DS `ic_up-down` 모양이 두 꺾쇠로 바뀜 → SVG 교체 + registry 생성. dropdown 안 색 #8e8d89 → `Dropdown` 아이콘 색.

**결정**
- 🤖 Claude 판단 — Q275 답 전에 기본안(Ready 다수 = 342 + PC ✕ + 꽉 찬 버튼)으로 앱 전체 확인 창을 한 모양으로 / 근거: design-requests Q275 기본안, Ready 모바일 6장 · PC 5장이 같은 판. 어긋난 Figma(대시보드 등록 PC `1929:7633` 310 · ✕ 없음, 기본/상세 저장 PC `1595:2407` · `1331:838` DS 420, 저장 없이 이동 `1452:42653` 310, 티켓 · 옵션 · 입장 취소 PC 480/520 — B 보고서 Q213 판정)도 같은 판이 됨 / 되돌리려면 `Popup.tsx` `POPUP_LAYOUT.dialog`를 옛 `popup` 판으로(이 PR의 `Modal.css.ts` `contentPopup` 되살림). Figma 코멘트로 확인 요청.
- 🤖 Claude 판단 — PC 제목 칸 오른쪽 28 비움(가운데 제목은 양쪽) / 근거: Figma 제목은 HUG라 ✕와 겹칠 일이 없지만 긴 제목이 ✕ 밑으로 들어가지 않게 / 되돌리려면 `Modal.css.ts` `contentCompact ${title}` 두 줄 삭제.
- 🤖 Claude 판단 — dropdown 아이콘 색은 `surface/strong-border`(Neutral 400) / 근거: DS가 원시 변수 `36:90`(#8e8d89)에 직접 묶음 — 같은 값의 의미 색. Desktop Bridge 미연결로 변수 이름은 못 읽음 / 되돌리려면 `Dropdown.css.ts` `icon` color 삭제(글자색 상속).
- 권한 변경 창이 열릴 때 첫 포커스가 드롭다운(보라 테두리)인 것과 모바일 [취소] 포커스 테두리는 원래 동작 — 작업 #17(첫 포커스 `:focus-visible`) 몫으로 둠.
- tap-review(#424): PC에서 `hideCancelOnDesktop`이면 첫 포커스가 확인 버튼으로 갈 수 있었다 → `Modal` alertdialog는 확인 버튼(버튼 줄 마지막)에 처음 포커스를 주지 않음(취소 · 본문 칸 · PC ✕ 순). 제목 여백 28 → `Space/5 + Space/1`.

## Ready 고치기 4 — QR 체크인 위치 · 간격 · 스피너 · 관객 탭(2026-12-06, `ready-fix-qr` #425 — Ready 전수조사 B #2, J-B2)

근거: [`ready-audit-2026-12-06-b.md`](./ready-audit-2026-12-06-b.md) 작업 목록 #2 ①~⑪ + QR체크인 표 "작음" 71줄. GUI 노드는 작업 시작 때 REST로 다시 받음(파일 lastModified 2026-12-06T14:09Z — 보고서 수치와 같음).

**고친 것**
- ① 스캔 가이드 — 카메라 자리 위에서 64(모바일 `1360:13502` · PC `1352:31250`), 가운데 정렬은 가로만. 전체화면 모바일은 가운데보다 27 위(844에서 275 — `1359:399`), PC 전체화면은 가운데(332) 그대로.
- ③ 전체화면 모바일에서 결과 카드(확인 중 포함)가 뜨면 가이드를 가운데보다 102 위(844에서 200 — `1367:4127` · `1367:4189`). PC는 그대로(`1367:4147`).
- ④ PC 전체화면 결과 카드 아래 48 → 40(`1367:4147` — PC에서 48이 되는 간격 토큰 대신 값).
- ⑤ 결과 카드 · 번호 카드 제목 ↔ 설명 0 → 4(`1362:1203` · `1368:4838` 텍스트 gap 4).
- ⑥ 번호 오류 문구 — Input 칸 아래 13(`Body/sm`) 대신 입력 줄(칸 + 버튼) 아래 한 줄 `Body/md` 14 빨강(로컬 `티켓 번호 오류 문구` `1368:4839` · `1368:6862`). 칸은 `invalid` + `aria-describedby`. FIGMA-CUSTOM(이 화면만).
- ⑦ 카메라 코드 받는 중 스피너 24 → 48 굵기 5 — `Spinner`에 `xl`(48, viewBox 선 2.5) 크기를 더함(`1360:23251` · `1360:23028`). DS `Spinner`(20) 자체는 바뀌지 않아 design-system.md는 그대로.
- ⑧ [관객이 스캔] — 모바일: QR 판 위 64 · 안내 자리 아래 끝(아래 15 — `1360:25912`). PC: QR 판 위 64 · 안내 판 아래 40(글자까지 52 — `1447:24697`). 관객 전체화면 PC: 위 58 로고 → 49 → 이름 → 38 → QR 판 486(모서리 판의 10.4% ≈ 50) → 49 → 안내, 위부터 쌓음(`1360:27107`). 낮은 화면은 QR 판이 `100dvh - 538`까지 줄어듦. 모바일: 남는 높이를 이름 위 : QR 아래 = 2 : 3(844에서 이름 181 · 판 279 — Figma 183 · 281). 전체화면 [✕] 위 12(상태 표시줄 아래 — `1359:404`).
- ⑨ [입장 처리] 처리 중 스피너 16 → 20 — 이 화면 css로만(`1368:5079`, Button 공용 그대로). FIGMA-CUSTOM.

**그대로 둔 것(답 대기 — 기본안)**: ② 짧은 결과 카드 뒤 가이드(Q288 — 확인 중에만) · ⑩ 끝난 공연 읽기 전용 안내(Q290 — 그대로) · ⑪ PC 브라우저 미지원 [다시 켜기] · 모바일 토스트 자리(Q287 — 버튼 있음 · 공용 자리) · 번호 칸 값(Q289 — 보내면 비움). 모두 지금 코드가 기본안이라 바꾼 것 없음.

**결정**
- 🤖 Claude 판단 — 전체화면 모바일 가이드 275 · 200을 화면 가운데 기준 오프셋(-147 · -222)으로 / 근거: Figma는 390×844 한 장이라 고정 275는 낮은 폰에서 카드와 겹침, 가운데 기준이면 844에서 같은 자리 / 되돌리려면 `QrCheckIn.css.ts` `guideFullscreen` · `guideRaised`의 `top`을 275 · 200으로.
- 🤖 Claude 판단 — 관객 전체화면 모바일 세로 배치를 2 : 3 비율 여백으로 / 근거: Figma 위 183 · 아래 234가 한 높이(844)뿐이라 다른 높이에서 비율 유지 / 되돌리려면 `audienceSpacer`를 지우고 `audienceTitle`에 `marginTop: 'auto'`.
- 🤖 Claude 판단 — Q287~Q290 답이 없어 기본안(지금 코드) 유지 / 근거: 작업 지시("답 없으면 지금 그대로") / 되돌리려면 답 뒤 각 줄을 고침.

**Figma 코멘트**(2026-12-06): `1352:32046`(Q287 — 미지원 [다시 켜기] · 토스트 자리) · `1365:3202`(Q288 — 결과 카드 뒤 가이드 규칙) · `1368:5337`(Q289 — 보낸 번호 칸 값) · `1360:25576`(Q290 — 끝난 공연 안내).

**검사**: typecheck · eslint · vitest related 248/0 · e2e hosting-checkin · a11y · legacy-urls · hosting · security 241/0 · `pnpm qa hosting-qr` 18/0(QR-5 가이드 올림 · QR-10 오류 14 단언 더함) · `pnpm qa self-checkin` 14/0. ego-browser 390 · 1440(가짜 카메라 영상) — 가이드 64 · 275/200 · 332, 카드 아래 34/40, 관객 탭 · 전체화면 수치 Figma와 같음.

## Ready 고치기 5 — 예매자 관리 작은 차이(2026-12-07, `ready-fix-guests` #429 — Ready 전수조사 B #3, J-B3)

근거: [`ready-audit-2026-12-06-b.md`](./ready-audit-2026-12-06-b.md) 작업 목록 #3 ①~⑩ + 예매자관리 표 "작음". GUI 노드는 작업 시작 때 REST로 다시 받아 보고서 판(`2429848633220510407`)과 비교 — 바뀐 것은 셸 · 아이콘 교체 · 줄 높이뿐, 예매자 본문은 같음.

**고친 것**
- ① 기타 사유 글자 수 — DS Input 카운터(12 `text/tertiary`) 대신 `Body/md` 14 `text/primary`(`1029:6920` · `996:1410` · `1029:7509` · `1000:1695`). `Input showCount={false}` + 화면이 직접 그림. FIGMA-CUSTOM.
- ② 모바일 **거절** 사유 라디오 · 기타 칸 좌우 16(`996:1410` "사유 목록" 패딩 16). PC · 모바일 취소(`1000:1695`)는 Figma도 0이라 그대로(`ReasonFields indentMobile`).
- ③ 버튼 없는 상세 모달 아래 48 → 24(`1029:8322` · `1029:8733`) — 처리 버튼이 없어도 빈 footer 칸을 넘겨 묶음 간격 24가 한 번 더 생겼다. `hasOrderDetailFooter`로 그릴 것이 있을 때만 footer.
- ④ PC 칩 줄을 검색 칸과 위쪽 정렬(`980:24267` — 칩 y = 검색 y) · 검색 칸 돋보기 회색(DS `73:19`도 #AAAAAA → 가까운 `text/tertiary`, 이 화면 css로만 — 공용 `SearchField`는 남긴 것).
- ⑤ 목록이 실패해도 칩 숫자 유지 — 건수가 목록 응답에 실려 와 실패하면 사라졌다. `useLastCounts`(주문 · 발급된 티켓). 첫 조회부터 실패하면 숫자 없음.
- ⑥ 모바일 빈 · 결과 없음 · 실패 칸 320 → 240(`987:790` · `987:596` · `1009:4796`, 이 화면 css로 공용 `DataTable` 슬롯 칸을 덮음 — FIGMA-CUSTOM), 모바일 실패 때 머리 체크박스 숨김(칸 자리는 둠 — PC `1029:5135`는 보임).
- ⑦ 모바일 주문 표 칸 — 선택 37 · 주문자 65 · 티켓 수 153(44) · 상태 205(124) · 상세 337(`980:24474`와 같음, `mobileWidth`).
- ⑧ 입금 미확인 거절 안내 — 가운데(이미 가운데였음) · 사유 목록 아래 8 → 24 · 모바일 두 줄을 낱말 단위로 고르게(`keep-all` + `text-wrap: balance`).

**결정**
- 🤖 Claude 판단 — Q284 "취소한 사람" 줄 유지 / 근거: design-requests 기본안 · 서버 값 그대로 / 되돌리려면 `OrderInfo` 거절 상태에서 줄을 뺀다. Figma 코멘트 `2036112819`.
- 🤖 Claude 판단 — Q285 문구 "…생기지 않고 되돌릴 수 없어요." 유지 / 근거: 기본안(되돌릴 수 없다는 사실 안내) / 되돌리려면 `REFUSE_DEPOSIT_UNCONFIRMED_NOTE`. Figma 코멘트 `2036112823`.
- 🤖 Claude 판단 — Q286 ① 드롭다운 항목 DS 36 ② 페이지 줄 비활성 회색 · 36 유지, ③ 들여쓰기는 프레임대로 모바일 거절만 16 / 근거: 기본안 · 모바일 취소 `1000:1695`는 Figma도 0(보고서는 "같음"이라 적었지만 다시 읽으니 0) / 되돌리려면 `CancelStep`에도 `indentMobile`. Figma 코멘트 `2036112825`.
- 🤖 Claude 판단 — 돋보기 #AAAAAA는 토큰이 아니라 `text/tertiary`(#B8B7B3, 지우기 ✕와 같은 색) / 되돌리려면 `GuestParts.css.ts` globalStyle 삭제.

**검사**: typecheck · eslint · vitest related 36/0(+ `useLastCounts` 1) · `pnpm qa hosting-guests` 41/0(HG-11 실패 칩 숫자 · 모바일 머리 체크박스 단언 더함) · e2e hosting-guests · hosting · a11y · notifications 205/0. ego-browser 390 · 1440 — 칩 y = 검색 y · 돋보기 #B8B7B3 · 모바일 칸 x 37/65/153/205/337 · 거절 라디오 x 40 · 기타 칸 68/282 · 글자 수 14 #141413 · 모달 아래 24 · 실패 칩 숫자 유지 · 모바일 슬롯 240 / PC 320.

## Ready 고치기 6 — 관객 PC 상단 바 🔔 · 메뉴 색 · 아바타 메뉴 · 호스트 공연 리스트 PC ←(2026-12-07, `ready-fix-audience-pc-shell` #430 — Ready 전수조사 A #2, RA-A2)

근거: [`ready-audit-2026-12-06-a.md`](./ready-audit-2026-12-06-a.md) 작업 #2 + [셸PC]. GUI 노드 11장 중 `1960:2475` · `1974:63985` · `1989:33304` · `1970:1939` · `1989:28064` · `1495:8685` · `1496:12596` · `1496:13112`를 작업 시작 때 `figma_nodes.py shot`으로 다시 받음 — 보고서 판과 같음. 수치는 REST 노드(`Top bar - web` `1989:2786`, `My`, DS `538:4222`)에서.

**고친 것**
- 🔔 — 로그인 PC 상단 바에 `ShellBell`(모바일 햄버거 벨과 같은 값 · 안 읽은 알림이면 빨간 점, 누르면 알림함). 익명은 [로그인]만(`1974:63985`). 1440에서 벨 x1252 · 아바타 x1312 — Figma와 같음.
- 메뉴 색 — 관객 화면은 "공연 둘러보기" 지금 섹션(검정) · "공연 준비하기" 회색(`text/tertiary-label`). 공연홈만 둘 다 검정 — 홈 `main`에 `PLAIN_NAV_ATTR` 표시(셸은 경로를 읽지 않음, `NO_SEARCH_ATTR`와 같은 `:has` 방식).
- 아바타 메뉴(`AccountMenu`, 호스팅 PC도 같이) — 바 아래 12 · 화면 오른쪽 21(`sideOffset` 8 → 21 · `alignOffset` 9, Figma `My` x1156 y70과 같음). 닉네임 ↔ ⌄ 0 → 14.
- 호스트 공연 리스트 PC(`1496:12596`) — ← 누름 칸이 960 칸 왼쪽 끝(← 아이콘 x248 · 제목 x296, 전에는 266 · 312).
- `TopBar` 스토리 `AudienceSession`을 Ready 판(지금 섹션 + 🔔)으로, QA `SHELL-13`(벨 · 메뉴 색 · 메뉴 자리 · 익명 벨 없음) 추가.

**결정**
- 🤖 Claude 판단 — 🔍(공연 검색)는 PC 상단 바에 남김 / 근거: design-requests Q272 기본안(공연 리스트로 가는 길) / 되돌리려면 `AudienceShell.tsx` `TopBar` `trailing`의 `TopBarIconLink`(공연 검색) 삭제. Figma 코멘트 `1989:2786`.
- 🤖 Claude 판단 — 공연홈은 메뉴 둘 다 검정(1440 판), 1024 판(`1989:33304` "공연 준비하기" 회색)과 Figma끼리 다름 / 근거: Q272 기본안 / 되돌리려면 `HomeView.tsx`의 `PLAIN_NAV_ATTR` 삭제. Figma 코멘트 `1989:2786`.
- 🤖 Claude 판단 — 공개 호스트 홈 · 초대 수락 PC는 관객 상단 바("공연 둘러보기" 검정) — Figma는 `Top bar_Host`("공연 준비하기" 검정) / 근거: Q272 기본안(관객 화면) / 되돌리려면 그 화면에 "공연 준비하기"를 지금 섹션으로 하는 표시를 더함. Figma 코멘트 `1495:8686`.
- 🤖 Claude 판단 — 닉네임 ↔ ⌄를 고정 14로 / 근거: DS는 닉네임 칸 폭 50 고정이라 "김두둥"(약 36)이면 14 — 고정 폭은 이름 길이마다 간격이 달라짐 / 되돌리려면 `AccountMenu.css.ts` `triggerChevron` 삭제.
- 아바타 메뉴 오른쪽은 1440 판(21)에 맞춤 — 1024 판(`1989:33304`)은 24라 3px 다름(Figma끼리).
- tap-review(#430): NAV `active: true`가 모든 관객 화면에서 "공연 둘러보기"를 `aria-current="page"`로 읽히게 했다 → `active` 빼고 셸 CSS(PC 바 안 `a[href="/events"]`)로 색만 칠함. 공연홈 "둘 다 검정" 선택자도 PC 바 안으로 좁힘.

## Ready 고치기 7 — 티켓 관리 목록 · 옵션 시트 · 판매 기간(2026-12-07, `ready-fix-ticket` #431 — Ready 전수조사 B #4 · #5 · #6, J-B4 · J-B5 · J-B6)

근거: [`ready-audit-2026-12-06-b.md`](./ready-audit-2026-12-06-b.md) 작업 목록 #4 · #5 · #6 + 티켓관리 표 "작음". 근거 노드 13장을 작업 시작 때 REST로 다시 받아 보고서 판과 비교 — 바뀐 것 없음.

**고친 것**
- #4 ① PC 카드 두 열 따로 쌓기(`767:46943` · `975:8299` · `975:9190`) — DOM 순서는 그대로(모바일 한 열 · 읽기 · 탭 순서), 마운트 뒤 카드 높이를 재 1px 줄 grid의 `--rows`로(`ui/useCardColumns`). 홀수 카드 왼쪽 · 짝수 오른쪽 열 고정, 같은 열에서 앞 카드 바로 아래 16. 재기 전 · 모바일은 원래 grid.
- #4 ② 재고 칩 "42/100매 (공개)" → "42/100 (공개)"(`767:50048`).
- #4 ③ 카드 순서 판매 중 → 판매 예정 → 판매 중단 → 판매 종료(같은 칩끼리 서버 순서 — `sortTicketCards`, `958:20841` · `975:9788` · `975:9190`).
- #5 ① [새 옵션 직접 만들기] "+"를 왼쪽 안쪽 16, 글자는 가운데(`931:1291` · `956:3281` — DS Button 인스턴스의 글자 칸이 늘어남). 공용 Button은 그대로, 이 버튼 css만. FIGMA-CUSTOM.
- #5 ② 이미 붙은 옵션 — Figma는 DS 체크박스 `checked · Status=default`(검정)를 항목째 불투명도 0.4로 그림(`940:13011` · `956:3525`). 항목 0.5 → 0.4, 체크 상자는 disabled 회색 대신 켜짐 색(`attachedCheck`). DS Checkbox disabled+checked 변형이 아니라 `src/ui/Checkbox`는 그대로.
- #5 ③ 머리(‹ 제목 / [✎ 수정]) · 노란 안내 → "옵션 이름" 40 → 24(첫 `FormSection`의 위 16을 뺌 — `932:1544` · `943:2200` · `933:1822` · `956:3753` · `956:5804` · `956:6109`).
- #6 판매 기간을 켜면 "공연 등록 즉시 판매 시작" 해제 + 시작 날짜 · 시각 칸 보임(`767:46664` · `821:25649`) — **L 규칙 변경**: `initialTicketFormValues().saleStartNow` true → false. 판매 기간을 켜고 시작을 비우면 "날짜와 시각을 입력해 주세요"(전에는 등록 즉시). 날짜 · 시각 자리 글자 "2026-10-11" · "21:00". 수정 폼(`ticketFormValuesOf`)은 그대로(시작이 없으면 체크).

**결정**
- 🤖 Claude 판단 — Q281 ③ 카드 상태순 정렬(Ready 그대로) / 근거: 작업 지시 "Q281~Q283 Ready 그대로" · 중단 전후 프레임 네 장 모두 같은 순서 / 되돌리려면 `useTicketList`에서 `sortTicketCards`를 뺀다. Figma 코멘트 `2036118509`.
- 🤖 Claude 판단 — Q281 ①② 코드대로([판매 중단] 메뉴 · 칩 "판매 중단") / 근거: Figma 프레임끼리 어긋나 "Ready 그대로"가 하나로 정해지지 않음 · 다수 프레임대로.
- 🤖 Claude 판단 — Q282 ① [옵션 삭제] **유지**(작업 지시의 "Ready 그대로"와 다름) / 근거: Ready대로 빼면 plan P12 L 범위의 옵션 삭제(O-4)가 화면에서 사라짐 — 범위가 바뀌는 결정이라 기본안(design-requests)대로 / 되돌리려면 `OptionDetailOverlay`의 [옵션 삭제] 블록 삭제. ② PC 모달 화면 가운데(프레임끼리 어긋남 — 지금 코드 = `956:3525`) ③ "'네' 선택 시"(다른 프레임대로). Figma 코멘트 `2036118515`.
- 🤖 Claude 판단 — Q283 ①② Ready 그대로(즉시 판매 해제 · 자리 글자 "2026-10-11" · "21:00") / 근거: 작업 지시 · Figma 자리 글자가 placeholder 색(#B8B7B3) / 되돌리려면 `saleStartNow: true` · `TicketFormToggles` `DATE_PLACEHOLDER`. ③ 환불 의무 안내는 늘 보임(약관 C-1 — 근거 문구는 빼지 않는다). Figma 코멘트 `2036118517`(체크 상자가 Figma에선 "checked + disabled"라 해제로 읽었는지도 확인 요청).
- 남긴 것: 판매 시작 체크 상자 크기 Figma 16 ↔ DS Checkbox 20(보고서 "같음" — 손대지 않음).

**검사**: typecheck · eslint · vitest `src/features/hosting/ticket` 174/0(`sortTicketCards` 2 · 판매 기간 기본값 1 더함, 판매 기간 검사 4개는 `saleStartNow: true`를 명시, 목록 훅 2개는 카드를 id로 찾음) · `pnpm qa hosting-ticket` 30/0(HT-2 PC 두 열 · HT-7 판매 기간 기본값 단언 더함) · e2e hosting-ticket · hosting · a11y 187/0. ego-browser 390 · 1440 — 두 열(왼쪽 카드 아래 17 · 오른쪽 길이와 무관) · 중단 뒤 순서 · 칩 "42/100 (공개)" · 옵션 시트 + 왼쪽 16 · 이미 붙은 옵션 회색 체크 · 머리 → "옵션 이름" 24 · 판매 기간 시작 칸.

## Ready 고치기 8 — 관객 PC 간격 · 공연홈 PC 히어로 · 두둥 소개 · 주문 완료 가운데(2026-12-07, `ready-fix-audience-pc` #432 — Ready 전수조사 A #8 · #3, RA-A8 · RA-A3)

근거: [`ready-audit-2026-12-06-a.md`](./ready-audit-2026-12-06-a.md) 작업 #8 · #3 + 페이지 표 ①(공연 리스트 · 상세) · ②~④(공연홈 PC) · 주문 완료 두 줄. GUI 노드 10장(`1960:2475` · `1974:63985` · `1989:33304` · `1970:1939` · `1979:2257` · `1989:28064` · `1989:28341` · `939:27829` · `1989:32727` · `1999:2832`)을 작업 시작 때 `figma_nodes.py shot` + REST 노드로 다시 받음 — 보고서 판과 같음.

**고친 것**
- PC 간격 — `space[7..10]`은 PC에서 48 · 64 · 80 · 96(토큰은 그대로, 쓰는 곳만): 공연 리스트 좌우 1024 48 → 40(32 + 8) · 1440 96 → 80(`space[9]`) · 아래 96 → 80, 공연 상세 위 48 → 40, ↑ 1024 오른쪽 48 → 40(보고서 밖 — 같은 원인). 체크아웃은 이미 40 · 80 · 80.
- 공연홈 PC 히어로 — 폭 가득 판, 높이 1024 566 → 1440 752(상단 바 아래, 사이는 폭에 따라 곧게 · 1440 위 752). 안은 지금 그림을 판 높이 정사각으로 가운데.
- 두둥 소개 PC — 제목 20 → 24(`Heading/lg - emphasized` 크기) · 제목↔↗ 8 · 카드 높이 258 → 16:9(1280×720 · 1024 판 864×486).
- 주문 완료 — 묶음을 머리 아래 남은 높이 가운데로(위 여백 80 → 가운데), PC 그림 170 → 200 · 묶음 384 · 버튼 사이 12 → 24.
- QA `HOME-8`(PC 히어로 · 두둥 소개 크기) · `EVL-9b`(1024 좌우 40 · 1440 좌우 80 · 카드 193 · 검색칸 846) · `CHK-DONE-LAYOUT`(주문 완료 가운데 · 버튼 사이).

**결정**
- 🤖 Claude 판단 — Q271 히어로 판 안은 지금 그림(정사각 가운데 · 양옆 파랑) / 근거: design-requests Q271 기본안(Figma 판은 회색 "히어로 이미지 자리") / 되돌리려면 `HomeView.css.ts` `hero` · `heroImage`의 desktop 미디어 삭제. Figma 코멘트 `2036120342`.
- 🤖 Claude 판단 — 1024 ~ 1440 사이 판 높이는 폭에 따라 곧게, 1440 위는 752 / 근거: 두 Ready 프레임 사이 · 1920 판 없음 / 되돌리려면 `heroDesktopHeight`.
- 🤖 Claude 판단 — 두둥 소개 PC 카드는 크기만 Ready(16:9), 색은 모바일과 같은 파랑, 카드 아래 "두둥 소개글"(자리표시 글자)은 넣지 않음 / 근거: Q271 기본안 · 사용자 결정 2026-11-09(빈 카드) / 되돌리려면 `introCard` desktop 미디어 · `HomeView.tsx`에 Body/sm 글 한 줄. Figma 코멘트 `2036120343`.

**검사**: typecheck · eslint · vitest related 40/0 · `pnpm qa home` 13/0 · `events` 26/0 · `checkout` 36/0 · `event-detail` 21/0(EVT-1 달력 월 기대값이 "2026년 11월" 고정이라 12월에 실패하던 것을 mock 공연 101 `startAt`에서 `eventWeek`로 계산하게 고침 — 관제탑 검토) · e2e home · event-list · event-detail · checkout · shell · a11y 200/0. ego-browser 1440 · 1024 · 390 — 히어로 1440×752 / 1024×566 / 390×390 · 두둥 소개 24px · 카드 1280×720 / 864×486 / 342×258 · 리스트 카드 x80 · 193 / x40 · 218 · 검색칸 845 · 상세 제목 main + 40 · 주문 완료 묶음 중심 = main 중심 · 그림 200 · 버튼 180 사이 24.

## Ready 고치기 9 — 공연 제목 ▾ 메뉴 이탈 확인 · 대시보드 PC · 모바일(2026-12-07, `ready-fix-dashboard` #433 — Ready 전수조사 A #7 · #10 · #15, RA-A7 · RA-A10 · RA-A15)

근거: [`ready-audit-2026-12-06-a.md`](./ready-audit-2026-12-06-a.md) 작업 #7 · #10 · #15 + 대시보드 표 "작음" · `1336:1168`. 근거 노드를 작업 시작 때 `figma_nodes.py shot` · REST로 다시 받음 — 보고서 판과 같음. 수치는 REST 노드에서(`dropdown open` 62 · 58, `티켓 판매 정보` 판매 전 인스턴스 159 = 위 24 · 간격 4 · 문구 칸 40/48 · 아래 4, 체크리스트 `ic` 20 #8E8D89).

**고친 것**
- #7 제목 ▾ "공연 화면 바꾸기" 메뉴 이동도 "저장하지 않고 이동할까요?"(`1336:1168`) — `useLeaveGuard`가 켜 둔 수를 모듈 상태로 세고, 링크가 아닌 이동은 `confirmLeave()`(같은 확인 창)를 거친다. 지금 경로와 같으면 묻지 않음. 테스트 3개(`EventScopeView.test.tsx` — 묻기 · [계속 작성] 머묾 · [이동하기] 이동 · 변경 없으면 바로) + QA HE-3 단계.
- #10 사이드바 공연명 18 → 16(`Heading/sm - emphasized`) · 1024~1279 머리 포스터 120×169(1280~ 176) · 등록 전 PC 가운데 784 + 오른쪽 빈 칸(`prePanel` — 일정 패널과 같은 단계 폭, `<aside>` 없음) · 체크리스트 › Neutral 400(`surface.strongBorder`)과 PC는 글자 바로 옆 · 판매 0 카드 172 → 159 · 실패 칸 [다시 시도] 검정(이 화면 css, FIGMA-CUSTOM).
- #15 입장 숫자 왼쪽(`EntranceCard` — 대시보드만 씀) · 모바일 체크리스트 불러오는 중 줄 끝 › · 제목 ▾ 메뉴가 제목을 덮어 열림(`DropdownMenu`에 `sideOffset` · `alignOffset` 더함, 기본값 그대로 — 쓰는 곳은 이 메뉴뿐). 메뉴가 트리거를 덮으면 Radix가 pointerdown에 열고 pointerup 자리 항목을 고르므로(눌러 끌어 떼기 고르기), 이 메뉴는 포인터 pointerdown을 막고 click에 연다(키보드는 그대로).
- 판매 0 모바일은 163 — Figma 모바일 판(`1913:37905`)이 옛 `티켓 판매 정보` 인스턴스라 제목 16, 앱은 v2 제목 18 유지.

**결정**
- 🤖 Claude 판단 — Q278 입장 숫자 왼쪽(Ready 그대로) · 불러오는 중 › 모바일만 / 근거: 작업 지시 "Q278 · Q279 기본안: Ready 그대로" · Ready 렌더(글자 상자가 왼쪽에 붙음) / 되돌리려면 `EntranceCard.css.ts` `figure` `alignItems: 'flex-end'`, `checkSkeletonChevron` 삭제. Figma 코멘트 `2036125060`.
- 🤖 Claude 판단 — Q279 등록 전 PC 가운데 784 + 오른쪽 빈 칸 / 근거: 같은 지시 · `727:23210` · `1929:*` 7장 모두 / 되돌리려면 `EventDashboardView`의 `prePanel` 감싸기 삭제. Figma 코멘트 `2036125063`. Q279의 1920 가운데 고정 · 불러오는 중 일정 패널 · 칩 · PC 토스트 위치(공용 Toast)는 이 범위에서 바꾸지 않음.
- `src/ui` 손댐: `EntranceCard` · `SalesCard`(대시보드만 씀) · `DropdownMenu`(선택 prop 두 개 추가, 기본 동작 그대로).

**검사**: typecheck · eslint · vitest related 33/0 · `pnpm qa hosting-event` 32/0(HE-1 PC 체크리스트 736 · › 색, HE-3 ▾ 메뉴 자리 · 이탈 확인 단계 더함) · `pnpm qa hosting-guests` 41/0(HG-1 입장 숫자 왼쪽 · 사이드바 공연명 16, HG-2 판매 0 높이, HG-3 1133 포스터 120) · `pnpm qa shell` 19/0 · e2e 12 spec(a11y · a11y-keyboard · hosting* · host-home · notifications · shell · shell-activity · response-headers) 332/0. ego-browser 390 · 1133 · 1440 — ▾ 메뉴 x 62 · y 10.5(Figma 62 · 11) · 열 때 항목 안 골라짐 · 기본 정보 고친 뒤 메뉴 → 확인 창 · 1133 포스터 120 · 등록 전 카드 x 292 · 폭 736 · 판매 0 PC 158 · 모바일 불러오는 중 ›.

## Ready 고치기 10 — 호스트 설정 · 멤버 헤더 · 초대 수락 · 공개 호스트 홈 소개(2026-12-11, `ready-fix-host-pages` #434 — Ready 전수조사 A #9 · #6 · #13 · #18, RA-A9 · RA-A6 · RA-A13 · RA-A18)

근거: [`ready-audit-2026-12-06-a.md`](./ready-audit-2026-12-06-a.md) 작업 #9 · #6 · #13 · #18 + §4 호스트홈 표의 [설정M] · [설정PC] · [멤버헤더M] · [셸초대M] 칸과 그 화면 "작음" 줄(FAB 21 · "(나)" · 매니저 잠긴 역할 칸 · 거절 완료 밑줄). 작업 시작 때 `figma_nodes.py shot`으로 근거 노드를 다시 받음 — **`1504:13355` 행 호버는 지금 판이 좌우 12 넘침(228~1212) + 모서리 12라 앱과 같아 고치지 않음**, 나머지는 보고서와 같음.

**고친 것**
- 호스트 설정(#9): 제목 줄 → 첫 라벨 40(모바일 · PC) · 마지막 묶음 → 삭제 선 40 · PC 묶음 사이 40(32 + 8) · 프로필 ↔ 커버 16(PC 24) · PC 제목 줄 위 20 · ← x248 · 제목 x296 · 삭제 영역 위아래 32 → 24. 소개글 TextArea → 한 줄 DS `input Field`(`Input`). [+ 문의처 추가] Secondary medium → primary 2 small(아이콘 16). [저장] · [저장하기] 14 → 16/700(화면 css — `EditorBottomBar`는 기본 정보와 같이 써서). 연락처 줄 유형 116 · ✕ 24 자리를 모바일에도. 올리는 중 — 버튼에 `aria-busy`를 달아 DS가 흰 바탕 · 테두리를 유지하던 것을 상자로 옮겨 DS Disabled(회색 채움 · 테두리 없음) + 보라 스피너. 자르기 칸 · 확대 막대 342(PC 모달 안 가운데 — 막대 270).
- 멤버(#6): 모바일 셸 로고 헤더 없이 Top app bar "← 멤버"만(`SHELL_IMMERSIVE_ATTR` — 호스트 설정과 같은 방식, ← x24 · 제목 x72) · PC ← x248 · 제목 x296 · "두둥이(나)" 붙여 씀 · FAB 오른쪽 16 → 21 · 매니저 초대 시트 잠긴 역할 칸 ⌃⌄ 숨김(`1423:4341`).
- 초대 수락(#13): 모바일 `basic title`(가운데 로고만 — 화면이 관객 셸 로고 헤더를 숨기고 그림) · 프로필 없는 호스트 아바타 = 호스트 기본 이미지(`Avatar fallback="host"`) · 버튼 사이 12 → 10 · PC [수락하기] 위 · [거절하기] 아래 세로로 꽉 참(`column-reverse`) · 거절 완료 설명 "호스트" 밑줄.
- 공개 호스트 홈(#18): 소개 3줄 말줄임 — `pre-wrap`이 셋째 줄 끝 공백을 남겨 "기대해 ."처럼 보이고, 가운데 정렬에서 Chrome이 말줄임을 줄 끝 바깥에 그려 `overflow: hidden`에 반쯤 잘림. `pre-line` + 클램프 상자 좌우 0.5em 여백(같은 만큼 바깥으로 넓혀 글줄 폭은 그대로).
- QA `HS-1`(소개글이 한 줄 칸) · `HI-1`(호스트 기본 아바타) · `HI-7`(설명 "호스트" 링크).

**결정**
- 🤖 Claude 판단 — 거절 완료 설명의 "호스트" 밑줄은 호스트 홈 링크 / 근거: 웹에서 밑줄은 링크 표시 · 같은 화면 [호스트 홈으로 가기]와 같은 곳 / 되돌리려면 `HostInvitationView` rejected 설명을 글자로, `inlineLink`를 밑줄만으로.
- 🤖 Claude 판단 — 올리는 중 [기본 이미지로]는 비활성 그대로(Figma `1524:13269`는 보통 모양) / 근거: 올리는 중에 기본으로 되돌리면 올린 결과와 경합 / 되돌리려면 `HostImageField` [기본 이미지로] `disabled={readOnly}`.
- 🤖 Claude 판단 — PC 초대 수락 버튼 순서는 CSS(`column-reverse`)로만 뒤집음(DOM · 탭 순서는 거절 → 수락) / 근거: 모바일(거절 왼쪽)과 같은 DOM / 되돌리려면 `HostInvitation.css.ts` `actions` desktop `flexDirection`.
- 🤖 Claude 판단 — 소개글 한 줄 칸: 이미 줄바꿈이 있는 소개는 손대지 않으면 그대로 저장되고(바뀐 칸만 PH-4), 고치면 줄바꿈이 빠진다 / 근거: Ready가 한 줄 `input Field` / 되돌리려면 `HostSettingsView` 소개글을 `TextArea`로.
- 초대 수락 PC 상단 바는 관객 상단 바 그대로(Q272 기본안 — #430 결과).
- 남긴 것: 올리는 중 버튼 폭(Figma 92 — 숨긴 글자가 "텍스트" 자리표시라 줄어든 것, 앱은 글자 자리를 지킨 원래 폭) · 올리는 중 사진 미리보기(Figma는 덮개 아래 사진 — 앱은 올리기 전 사진이 없으면 빈 상자).

**검사**: typecheck · eslint · vitest `hosting/host` · `host-invitation` · `host-home` 189/0 · e2e host-invitation · hosting-host · host-home · hosting · a11y 252/0(마스터 양도 1건은 맥이 잠든 동안 타임아웃 — 다시 돌려 2/0) · `pnpm qa host-settings` 45/0 · `host-invitation` 17/0(HI-6 PC 버튼 기대값을 Ready대로) · `host-home` 28/0. ego-browser 390 · 1440.

## Ready 고치기 12 — 기본 정보 PC + 티켓 있음/없음 글자 14(2026-12-11, `ready-fix-info` #435 — Ready 전수조사 A #16, RA-A16 · Design Sync #418 · #419)

근거: [`ready-audit-2026-12-06-a.md`](./ready-audit-2026-12-06-a.md) 작업 #16 + §6 ↳기본정보 표(`748:34006` · `1277:29907` · `1588:53014` "작음", `748:33351` 버튼 안 배치) + #418 · #419("티켓 있음 / 티켓 없음" 16 → 14). 작업 시작 때 `figma_nodes.py shot` · 노드 JSON으로 다시 읽음 — 보고서와 같고, "티켓 여부" 설명은 모바일 `748:33397`도 이제 "…선택해야 합니다."(11-07 전수조사 때는 모바일 "해요" · PC "합니다"로 갈려 있었음).

**고친 것**
- 포스터 · [이미지 업로드/수정] PC도 왼쪽 정렬(x 292 — `748:34424` 342 칸 안 x 0). 옛 판은 PC 두 열에서 가운데.
- 모바일 [이미지 업로드] 180 폭 — 아이콘 왼쪽(안쪽 16) · 글자는 남은 칸 가운데(`748:33369`). PC는 글자 폭 그대로.
- "티켓 여부" 설명 강제 줄바꿈 빼고 한 문단 · 문구 "해요" → "합니다"(두 판 모두 Figma 문구).
- 티켓 있음/없음 `Radio size="sm"`(14 Body/md — #418 · #419).
- PC 문의처 ✕를 600 칸 밖 — 줄 632 = 600 + 8 + 24(`748:35289`), 값 칸 끝이 다른 칸 끝(1284)과 맞음. ✕가 없는 읽기 전용 줄은 600 그대로(`:has`).
- QA `HE-4`에 배치 단계(포스터 왼쪽 · 라디오 14 · ✕ 칸 밖).

**결정**
- 🤖 Claude 판단 — 1024~1279(한 열 600)에서도 ✕를 칸 밖으로 / 근거: 그 폭 Ready 프레임 없음, 1440과 같은 칸 기준(본문 좌우 24 안에 들어감) / 되돌리려면 `BasicInfoSections.css.ts` ✕ `globalStyle`의 `media.desktop`을 `media.desktopS`로.

**검사**: typecheck · eslint · `pnpm qa hosting-event` 32/0(수동 1) · e2e hosting-event · hosting · a11y · a11y-keyboard 201/0. ego-browser 390 · 1440(101 · 140).

## Ready 고치기 11 — 관객 작은 차이 묶음(2026-12-11, `ready-fix-audience-polish` #436 — Ready 전수조사 A #12, RA-A12)

근거: [`ready-audit-2026-12-06-a.md`](./ready-audit-2026-12-06-a.md) 작업 #12 + 페이지 표 `759:12772` · `1948:25129` · `1989:28064` · `1989:28341` · `759:22611` · `2170:3574` · `2168:5298` · `759:7895` · `1047:19428` · `1175:20346` · `567:9468`. 작업 시작 때 `figma_nodes.py shot` · REST 노드로 다시 받음 — 보고서 판과 같고, `567:9468` 확인 창은 지금 `Modal` `2251:13526`(흰 판 · 안쪽 24 · 사이 24 · 카드 안 `list` 좌우 16)로 읽었다.

**고친 것**
- 공연 상세 모바일 티켓 카드 "잔여 n매" · 상태 칩 lg 14 → sm 12(`808:36120` `tag_v2` small — 시트 · PC 카드는 large 그대로).
- 공연 상세 모바일 탭 줄 아래 회색 선(`759:13060` 아래 1 안쪽 #dddcda — `boxShadow` inset, 고른 탭 밑줄 2가 위에 겹침). PC는 선 없음.
- PC 달력 아래 선 `strongBorder` → `defaultBorder`(#dddcda, `1989:28146`).
- PC [티켓 구매하기] — 고르기 전에도 활성(살 수 있는 티켓이 있으면 — 모바일 `canBuy`와 같은 조건), 고른 티켓이 없으면 토스트 "구매할 티켓을 먼저 골라 주세요".
- 태그 패널 폭 319 → 306 — 루트 `min(274px, 100%)`가 Popover 내재 폭 계산에서 auto로 풀려 4열 격자 max-content로 커지던 것. `width: 272`(Popover 테두리 1×2 바깥) + `minWidth: min-content`(긴 태그 분류만 넓어짐 — #106 §3 줄바꿈 방지 유지).
- 드로어 섹션 "공연 준비" → "공연 준비하기"(Ready `1047:19428`).
- 관심호스트 머리 제목 "관심호스트"(드로어 · 아바타 메뉴 항목은 "관심 호스트" 그대로 — 각 Figma대로) · 배지 62 고정 가운데(`1175:21264` 등 — FIGMA-CUSTOM 화면 css).
- 체크아웃 주문 완료하기 확인 창 — 흰 판 · 위아래 24 · 묶음 사이 24 · 카드 판 끝 16 · 머리/버튼 판 끝 24 · 카드 안 줄 좌우 24 → 16. 공용 `Popup` `summary` 판(이 창만 씀)은 고치지 않고 화면 css에서 `[role=alertdialog]:has(표식)`으로 덮음(FIGMA-CUSTOM). 카드를 음수 여백으로 넓히면 본문 스크롤 칸에 잘려 판 좌우 16 + 머리 · 버튼 줄 8로 맞춤.
- QA: `EVT-1`(탭 선 · 잔여 칩 12 · PC 달력 선 · 고르기 전 활성) · `TKS-3`(고르기 전 누르면 토스트 · 주소 그대로) · `EVL-2`(패널 306~308) · 관심 호스트(제목 · 배지 62) · `CHK` 확인 창(흰 판 · 위 24) · shell 드로어 "공연 준비하기" 정확히.

**결정**
- 🤖 Claude 판단 — PC [티켓 구매하기] 고르기 전 누르면 토스트 "구매할 티켓을 먼저 골라 주세요", 스크롤 없음 / 근거: Ready `1989:28064` 보라(활성) · Q66 제안 · 디자인 없음 / 되돌리려면 `EventDetailView` 예매 패널 `BuyButtons`의 `onBuy`를 `goCheckout` · `buyDisabled={!checkoutHref}`로. Figma 코멘트 `1989:28155`(2043426689).
- 🤖 Claude 판단 — Q274 카드 제목 18 그대로 · Q280 연락처 호스트 홈 아이콘 맨 뒤 그대로 / 근거: design-requests 기본안 / 되돌리려면 `ConcertCard` 제목 · `EventContactsOverlay` 순서. Figma 코멘트 `759:7895`(2043426839) · `759:22611`(2043426846).
- 🤖 Claude 판단 — 확인 창 판은 화면 css로만(공용 `Modal` summary 판은 2단계), 설명 글자(Figma 12 회색 ↔ 앱 14 진한색)는 남김 / 근거: 세션 지시 "공용 src/ui 고치지 않음" / 되돌리려면 `CheckoutForm.css.ts` `depositDialog` globalStyle 삭제. Figma 코멘트 `2251:13526`(2043426697).
- 확인 창 안 두둥 입금 전 안내 3줄 + 필수 체크로 390×844에서 창 안이 스크롤되는 것("버튼 뒤로 잘림")은 의도(#101 · legal-copy A-6) — 그대로.

**검사**: typecheck · eslint · vitest related 28/0 · ego-browser 390 · 1200(상세 칩 · 탭 선 · PC 버튼 토스트 · 달력 선 · 태그 패널 306 · 관심호스트 · 드로어 · 확인 창) · e2e 9 spec 241/0 · QA `event-detail` 21/0 · `ticket-select` 14/0 · `checkout` 36/0 · `shell` 19/0 · `mypage` 39/0 · `events` 26/0

**관제탑 검토 보완(#436)**: QA `events` EVL-4 · EVL-6이 main에서도 깨지던 것 — 공연 목록 mock 120~129회차가 `2026.12.10~19` 고정이라 날이 지나며 지난 공연으로 빠져 목록이 10장(한 페이지)이 됐다. 101처럼 `kstDaysFromNow(22 + i)`(지금 + 22~31일, vitest TEST_NOW 기준 예전 값과 같음)로 바꿔 언제 돌려도 11장 · 두 페이지. 기대값 · 테스트는 그대로. 검사: vitest 263/0 · e2e `event-list` · `home` · `event-detail` · `checkout` 77/0 · QA `events` 26/0 · `home` 13/0 · `event-detail` 21/0 · `ticket-select` 14/0 · `checkout` 36/0.

## Ready 고치기 13 — 공연 취소 확인 + 상세 정보 시트 · 창(2026-12-11, `ready-fix-event-sheets` #437 — Ready 전수조사 A #11 · #17, RA-A11 · RA-A17)

근거: [`ready-audit-2026-12-06-a.md`](./ready-audit-2026-12-06-a.md) 작업 #11 · #17 + §5 대시보드 표(`1912:3581` · `1913:37541` · `1912:4413` · `1913:37303`) · §7 ↳상세정보 표(`1336:957` · `1336:1015` · `1325:14881`). 작업 시작 때 `figma_nodes.py shot`으로 다시 받음 — 보고서 이후 바뀐 것 없음. 값은 REST 노드로 잼.

**고친 것**
- `TextArea` `countPlacement="inside"` — 글자 수를 칸 안 오른쪽 아래(입력 글자 ↔ 글자 수 8, GUI "글자수 포함 input"), 크기 조절 손잡이 없음. 기본(`below`)은 그대로.
- 공연 취소 확인 창: 제목 18(`Heading/md2`) · 분홍 안내를 제목 묶음(설명 자리)으로 — 제목 ↔ 안내 PC 4 · 모바일 16(Figma 헤더 간격) · "취소 사유" 라벨 16 `Label/lg - emphasized`(Q280 기본안 — Field 라벨 18을 화면 css로, `FIGMA-CUSTOM`) · 칸 높이는 글자에 맞춤(`field-sizing: content`, 모르는 브라우저는 2줄) · 모바일 시트 `flat`(막대 손잡이 + ✕ · 버튼 위 구분선 없음).
- `useQuietOpenFocus`(새 `src/ui/hooks`) — Modal · Popup · BottomSheet를 누르거나 탭해서 열면 첫 포커스(✕ · [취소])의 테두리를 키를 누를 때까지 감춤. 마지막 입력(pointerdown ↔ keydown)으로 판정 — Radix 탭을 탭해도 탭 자체가 `:focus-visible`이라 브라우저 판정은 못 씀. 키보드로 열면 그대로 보임. 첫 포커스 위치(Popup 계약)는 그대로.
- `BottomSheet` 제목 칸 `display: grid` — h2 기본 글자(24px)가 머리 줄을 29로 키우던 것(Figma 24, 모든 막대 시트). grid라 `raised` 가운데 정렬은 그대로.
- 모바일 탭 이름 바꾸기 창: 제목 ↔ 입력칸 8(확인 창 기본 24 대신 — 새 `Popup tightBody` → `Modal` 본문 위 여백 0) · 글자 수 칸 아래 8 · `text/secondary`(Figma 진한 회색).
- QA `hosting-event` 공연 취소에 배치 단계(제목 ↔ 안내 4/16 · 글자 수 칸 안 · ✕), TextArea 스토리 `CountInside`, 훅 테스트.

**결정**
- 🤖 Claude 판단 — 첫 포커스 테두리는 "누르거나 탭해서 열었을 때만" 감춤(키보드로 열면 보임, 판 안에서 키를 누르면 다시 보임) / 근거: 보고서 "`:focus-visible`만"은 이미 전역 규칙이었고, 테두리가 보인 원인은 브라우저가 코드 포커스에 `:focus-visible`을 준 것 — 키보드 사용자 표시는 지켜야 함 / 되돌리려면 `Modal.tsx` · `BottomSheet.tsx`의 `useQuietOpenFocus` 두 줄과 두 `.css.ts` 끝 `globalStyle`을 뺀다.
- 🤖 Claude 판단 — 이름 바꾸기 창 제목 ↔ 입력칸은 Figma 노드 값 8(작업 줄 "12"는 화면 캡처에서 글자 아래끝 기준으로 잰 값) / 되돌리려면 `SectionTabMenu.tsx` `RenameTabPopup`의 `tightBody`를 뺀다(24로).
- "취소 사유" 라벨 16은 Q280 기본안(Figma 체크됨 PC `1913:37541`만 14).
- 남긴 것: 탭 삭제 확인 PC는 Figma `1325:14881`이 DS 420 판 — Q275 기본안(앱 전체 342 + ✕)대로 둠. 시트 아래 여백 32/34(앱 16 + 안전 영역 — O12).

**검사**: typecheck · eslint · vitest related 134/0 + 훅 2/0 · 스토리 TextArea · BottomSheet · Modal · Popup · EasyOverlay 35/0 · e2e hosting-event · a11y-keyboard · a11y · hosting · hosting-guests · hosting-ticket 253/0 · `pnpm qa hosting-event` 32/0. ego-browser 390 · 1440(101).

## Ready 고치기 14 — 공연준비 홈 + 호스트 만들기 GUI(2026-12-11, `ready-gui-hosting-home` #438 — Design Sync #426 · #427, RA-N1)

근거: GUI `2257:51614` 공연있음 · `39:1503` 호스트있음 · `2260:55771` 공연없음 · `37:758` 호스트없음 · `61:3484` 새 호스트 만들기(모두 모바일, 2026-12-07 Ready). PC Ready 없음 → 와이어 그대로. 전수조사 보고서에는 이 페이지(`14:3`) 줄이 없다(조사 때 Ready 0).

**고친 것**
- 공연 카드 → DS `Card list`(바탕 없음 · 위아래 8 · 포스터 r4 · 칩 위/제목 묶음 아래 · 정보 13 · 칩 sm). 호스트 카드 → DS `List` 호스트 행(아바타 60 · `fallback="host"` · "등록된 공연 n" 13 · 역할 칩 sm 네모).
- 탭 줄 아래 선 `surface/default-border`. 모바일 [+ 새 … 만들기] 검정 알약 → 보라 DS round Primary [+](링크, `data-fab`). PC 탭 줄 검정 버튼은 그대로.
- 빈 상태 "두둥! 등록한 호스트가 없어요." → "호스트가 없어요"(회색 `interaction/inactive` 16) + 보라 Primary [+ 새 … 만들기] 48(FIGMA-CUSTOM 높이). 탭 선 → 그림 128.
- 호스트 만들기: 셸 로고 헤더 없이 ←만(`SHELL_IMMERSIVE_ATTR`), 제목 묶음 20 + 14, 소개글 한 줄 Input, 글자 수 표시 끔, 연락처 유형 116, 아래 고정 Large [만들기] — 이름이나 연락처 값(하나 이상)이 비면 Disabled(`isCreateHostFilled` — 늘린 빈 줄은 막지 않고 누른 뒤 칸 오류, tap-review 반영). 폼을 `features/hosting/shared/ui/CreateHostForm`으로 빼 간편 공연 만들기가 같이 쓰게 함(`submitLabel` "다음").
- e2e `hosting.spec` 빈 상태 문구 · "칸이 비면" 테스트를 Disabled + 유형 오류로(요청 없음 확인 유지). QA `hosting-home` 근거 · 문구 · HH-8 같은 방식.

**결정**
- 🤖 Claude 판단 — 공연 탭 빈 상태 "공연이 없어요" + [+ 새 공연 만들기] / 근거: Ready `2260:55771`의 글자가 호스트 탭 것 그대로(복사로 보임), 호스트가 있어도 공연이 없을 수 있음 / 되돌리려면 `home-cards.ts` `EVENTS_EMPTY_TITLE` · `HostingHomeView` 공연 탭 `Empty` action. Figma 코멘트 `2260:55771`(2043454657).
- 🤖 Claude 판단 — 검색 🔍 유지(탭 줄 오른쪽) / 근거: GUI에 없지만 와이어 검색 동작이 있고 세션 지시 "검색 유지" / 되돌리려면 `HostingHomeView` 검색 열기 버튼 · `searchOpen` 삭제. Figma 코멘트 `298:2540`(2043454663).
- 🤖 Claude 판단 — [+ 연락처 추가] · ✕ 유지(primary 2 small — 호스트 설정과 같게), 처음 유형 미선택, CTA "만들기"(Q19 기본안), 소개글 255 / 근거: GUI 한 줄뿐 · 모델(`initialCreateHostValues`) · 서버 계약 그대로 / 되돌리려면 `CreateHostForm` 추가 버튼 · `create-host-form.ts` 처음 값. Figma 코멘트 `467:3323`(2043454676).
- 🤖 Claude 판단 — D-day 칩은 DS 빨강 그대로(Ready 견본 보라) · 기본 프로필 이미지 회색 그대로(Ready 검정 — `src/ui` 에셋이라 범위 밖) / Figma 코멘트 `2257:51624`(2043454682) · `2245:32972`(2043454672).
- 🤖 Claude 판단 — 모바일 [+] 오른쪽 24(Figma 21) / 근거: 다른 호스팅 화면 [+]와 같은 `fabBottom` · 24 / 되돌리려면 `HostingHomeView.css.ts` `fab.right`.

## Ready 고치기 15 — 간편 공연 만들기 GUI(2026-12-11, `ready-gui-new-event` #439 — Design Sync #428, RA-N2)

근거: GUI `41:1996` 호스트 선택 · `41:2343` 새 호스트 만들기 · `2252:36353` _입력 · `55:3164` 공연정보입력 · `82:2978` 공연정보입력완료 · `298:2617` 완료(모두 모바일, 2026-12-07 Ready). PC Ready 없음. 전수조사 보고서에는 이 화면 줄이 없다(조사 때 Ready 아님).

**고친 것**
- 머리: 가운데 제목 "간편 공연만들기" → 셸 로고 헤더 없이 ←만(DS Top app bar `no title`, `SHELL_IMMERSIVE_ATTR` — 호스트 만들기와 같음).
- 진행 막대: 폭 가득 8 → 72×7(바탕 neutral 200 · 채움 neutral 500 35).
- Step1: 회색 상자 줄 + [다음] → DS `List` 호스트 행(아바타 60 · 16/700 · "등록된 공연 n" 13 · 역할 칩, 사이 12) + "새 호스트 추가"(점선 원 60 + ＋, 회색 글자). **줄을 누르면 바로 Step2**(새 훅 함수 `pickHost` — 고를 수 없는 호스트면 아무 일 없음). 고른 줄은 `aria-current`(모양 없음).
- Step1 안 새 호스트: 화면 안 폼 → `shared/ui/CreateHostForm`(#438, "다음").
- Step2: 제목 "<호스트>의\n공연을 새로 만들어볼까요?"(옛 "호스트: …" 줄 뺌), 묶음 위아래 16 · 라벨 18, 시작 ~ 종료 사이 10, 라디오 사이 34, 안내 "…선택해야 해요." 아래 고정 Primary Large [완료] — 이름 · 날짜 · 시작 · 종료가 비면 Disabled(`isCreateEventFilled`), 형식 오류는 누른 뒤.
- 티켓 여부 처음 값 `null` → `true`("티켓 있음" — `55:3164` 빈 폼에 골라져 있음). 그래서 "티켓 여부를 골라 주세요" 오류는 정상 흐름에서 나지 않는다(검증은 그대로).
- e2e `hosting-event` · `a11y-keyboard` · `hosting-ticket`, QA `integration` · `hosting-event` HE-8: 호스트 radio + [다음] → 호스트 버튼 클릭, "호스트: X" → 제목 안 호스트 이름, `aria-checked` → `aria-current`. 고를 수 없는 줄을 눌러도 Step1에 남는지 확인을 더함.

**결정**
- 🤖 Claude 판단 — 머리는 모든 단계 ←만 / 근거: Ready 6장 중 5장이 `no title`, `82:2978`만 제목 + 프로필 / 되돌리려면 `NewEventView` `WizardHeader`에 `title`. Figma 코멘트 `523:3144`(2043477437).
- 🤖 Claude 판단 — Step2 안내 문구는 `82:2978` 판("언제든 수정할 수 있어요. / 자세한 정보는 나중에…") / 근거: 원래 코드 문구와 같음, `55:3164`와 두 판이 다름 / 되돌리려면 `EventStep` 안내 문자열. 같은 코멘트.
- 🤖 Claude 판단 — 2단계 진행 막대는 끝까지 / 근거: `55:3164` · `82:2978`이 1단계와 같은 그림(복사로 보임), 2단 흐름 / 되돌리려면 `NewEventView.css.ts` `progressFill` `data-step="2"`. Figma 코멘트 `2257:46267`(2043477427).
- 🤖 Claude 판단 — 일반 멤버 호스트 줄은 흐리게 50% + "일반 멤버라 고를 수 없어요" + 회색 "일반" 칩, 누른 모양 없음(focus 테두리만) / 근거: GUI에 상태 없음, patterns §22 / 되돌리려면 `NewEventView.css.ts` `hostRow`. Figma 코멘트 `2245:33251`(2043477447).
- 🤖 Claude 판단 — 호스트 홈 `?hostId=` 미리 고름은 그대로 두되 [다음]이 없어 줄을 한 번 더 눌러야 함(고른 줄 `aria-current`) / 근거: 훅 동작(L) 유지, 자동으로 Step2로 건너뛰는 것은 흐름 변경 / 되돌리려면 `useNewEventWizard`에서 `preselected`면 `?step=2`로 `replace`.
- [완료] 뒤 대시보드 + 토스트 그대로(Q7 기본안 — GUI `298:2617`은 공연준비 홈 + 같은 토스트 문구).

**검사**: typecheck · eslint · vitest related(이 화면 · 훅 · 규칙). ego-browser 390(Step1 · 새 호스트 · Step2 빈 폼/입력 · 완료 → 대시보드 토스트) · 1440(Step2).

## Design Sync 2026-12-12~13 — 관객 공연 리스트 태그 · 공연 상세 · 체크아웃 · 호스트 연락처(2026-12-13, `ds-audience-event-1212` #523)

**상태**: done (2026-12-13)
**변경**: 이슈 10개(#455~#464) — 지금 Figma에서 모두 Ready for dev라 전부 구현. 고른 태그 칩 violet(DS `tag_v2 - removable`) · Badge `color` 축(violet) · PC 고른 태그 줄 [초기화] 오른쪽 끝 · 호스트 연락처 시트 `raised`(DS `Bottom sheet - profile`) · 인스타그램 연락처 팝업(공연 상세만) · 공연 상세 PC [호스트홈으로] · [지도보기] · 포스터 위 공유 · 달력 머리 `Title_number` 24 · 체크아웃 PC 전체 동의 · 공연 요약 링크 · 옵션 글자 `Label/md` · 무료 PC 금액 "무료". Figma 코멘트 답 둘: PC 상단 바 메뉴 색(공연 리스트만 "공연 준비하기" 회색, 나머지 둘 다 검정) · 초대 거절 완료 "호스트" 밑줄 걷음. B99(확인 창 입금 전 고지) 기록만.
**완료 기준**: `pnpm qa` shell 19 · event-detail 21 · checkout 36 · events 26 · home 13 · host-invitation 17 · host-home 28 통과. e2e shell · shell-activity · checkout · event-detail · event-list · home · host-home · host-invitation · a11y · a11y-keyboard 통과.
**허들**: 체크아웃 공연 요약 값의 불투명도 0.8이 옆 링크에 묻어 새 색 쌍(#c6c5c2)으로 axe 대비 위반 — 불투명도를 값 글자 span으로 옮김. QA CHK-8의 `region '결제정보'`가 PC "최종 결제정보" 패널과 부분 일치 — `exact`.
**결정**(🤖):
- 인스타그램 팝업은 공연 상세 호스트 연락처만(`hostContactTapOf(…, { instagramPopup: true })`). 호스트 홈은 #281 "바로 링크가 열림" 그대로 — 되돌리려면 옵션을 빼거나 기본값으로.
- 공연 상세 · 체크아웃 PC [지도보기]: "모바일처럼 미니지도"라 했지만 모바일에 미니 지도가 없어 모바일 장소 ›와 같은 카카오맵 검색 새 탭(`model/place-map.ts`로 옮겨 같이 씀). Figma 코멘트.
- 무료 PC CTA는 [신청하기] 그대로(GUI는 [결제하기] — 결제가 없는 주문). Figma 코멘트.
- 체크아웃 요약 아래 예매 안내 문구(`2301:45969` 견본)는 넣지 않음 — 판매정보 패널에 중개자 문장(A-5)이 이미 있다. Figma 코멘트.
- PC 공유 버튼 40×40 · 모서리 12는 DS 아이콘형 크기(32 · 46 · 56)에 없어 화면 css(`FIGMA-CUSTOM`).
**문서 반영**: gui-screens §0(공연 리스트 · 공연 상세 · 체크아웃 · 초대 수락 · 관객 셸) · progress "다음 순서" DS-AE · backend-questions B99.


## Design Sync 반영 — 관객 티켓탭 · 선물 · 입장 QR(2026-12-13, `ds-ticket-tab-1212` — #466~#490 · #499~#506)

근거: GUI 2026-12-12 Ready(버전 `2432457327632223396`) — 모바일 `2301:69913` · `2301:69830` · `2301:69515` · `2301:70415` · `2316:1871` · `908:13105` · `908:21508` · `2301:72336` · `2301:72442` · `2301:72564` · `2301:72670` · `2301:70074` · `2301:75036` · `2301:75077` · `2301:75256` · `2301:75335` · `2301:86880` · `2301:70229` · `2301:70290` · `2301:70352` · `2301:71797` · `2301:71853` · `2301:71913`, PC `2322:88725` · `2322:88448` · `2322:88643` · `2322:89142` · `2322:89404` · `2322:89973` · `2322:90227` · `2322:90358`. 모두 Ready → 전부 `Closes`.

**고친 것**
- 공지 바: 검정 #202020 + 빨강 NEW + 흰 글자 → 옅은 보라(`brand.primarySubtle`) · `tag_v2` large square violet(NEW fill · TIP/Notice border) · Label/md 검정 · [티켓보기 →] 보라 굵게. 기본 칩 "Notice" → "TIP". PC 바 410 · 위 48.
- 새 공지 `PENDING`(승인 대기 주문 — "Notice · 티켓 주문이 완료되었습니다!", `2301:70290`). 우선순위 거절 > 승인 > 공연 중 > 승인 대기 > 기본.
- 입장 QR 층: 선물중 번호 자리 "GIFT SENT"(#474), 그림 170. PC 여러 장이면 카드 양옆 56 원형 [이전 티켓] · [다음 티켓](`Fab`에 DS round Secondary `secondary` 변형 + `floating` 끄개 — 토스트 올림 표시를 달지 않음), PC는 이웃 카드를 버튼 바깥으로(눈에 104).
- 선물하기: 체크 문구 "티켓 선물하기 관련 유의사항 확인", PC는 모달(`ResponsiveOverlay` — `2322:89973`).
- 취소 시트 "선물을 취소할까요?" / "…취소돼요." + [선물 취소하기] 하나(옛 [아니요] Q81 뺌 — Ready 판대로), 반환 시트 "돌려주시겠어요? / 되돌아가요.", 거절 시트 "거절할까요? / 반환돼요.", 결과 문구 "…전달돼요." · "취소했어요.". 결과 틀 PC 세로 가운데, `tall` 뺌(모든 판 같은 위 여백).
- 선물티켓 칩 purple → violet(`2301:70133`). 선물 랜딩 포스터 "승인완료" 칩, 보낸 사람 줄 위 16.
- #466(옛 판 섹션 `2301:70073` "이전 버전. 삭제"): 코드 · QA · e2e · gui-screens가 근거로 쓰던 옛 노드 176곳을 새 Ready 노드로(프레임 이름 경로로 맞춤, 못 맞춘 안쪽 노드는 새 프레임 id). 지난 보고서 · 로그는 기록이라 두었다.

**결정**
- 🤖 Claude 판단 — 승인대기 공지 판정은 "티켓 없는 묶음에 `counts.PENDING_APPROVE` > 0"(서버 값 없음), 우선순위 공연 중 다음 / 되돌리려면 `ticket-groups.ts` `noticeBar`의 `PENDING` 분기.
- 🤖 Claude 판단 — 선물 랜딩 "승인완료" 칩은 받을 수 있는(AVAILABLE) 선물이면 늘(GG-3에 티켓 상태 없음, 받을 수 있는 건 승인된 티켓뿐) / 되돌리려면 `GiftLandingView` `approvedChip`.
- 🤖 Claude 판단 — 선물 취소 완료 설명은 "선물 링크는 더 이상 쓸 수 없어요…" 그대로(Figma "받는분에게 선물 취소 알림이 전달돼요" — 취소 알림은 기획상 없음, 이슈 #106 운영자 답) / 되돌리려면 `GIFT_CANCELED_DESCRIPTION`.
- 🤖 Claude 판단 — PC 취소 완료 그림은 모바일과 같은 `gift-return`(PC `2322:90358`은 `img_선물`) — 같은 DOM, 화면 폭으로 그림을 바꾸지 않음.

**검사**: typecheck · eslint · vitest related(171 파일) · `pnpm qa tickets` · `pnpm qa gift` · e2e tickets · gift. ego-browser 390 · 1440(티켓탭 · 공지 바 · QR 층 GIFT SENT · PC 좌우 넘김 · 선물하기 시트/모달 · 취소 시트 · 랜딩 · 거절 완료).

## Design Sync 반영 — 공연준비 홈 · 호스트 만들기 · 간편 공연 만들기 · 호스트 설정(2026-12-13, `ds-hosting-home-1213` #520 — Design Sync #491~#498 · #507~#514)

근거: 이슈 노드 31개 모두 Ready(GUI 판 `2432457327632223396`). 모바일 `2318:2564` · `2331:61047` · `2331:61206` · `2331:61300` · `2331:61417` · `2260:55771` · `61:3484` · `2314:47440` · `41:1996` · `2320:2598` · `2331:55767` · `55:3164`, PC `2332:2726` · `2332:2883` · `2332:3563` · `2332:3048` · `2332:3209` · `2331:55316` · `2332:4048` · `2332:4231` · `2332:4310` · `2332:4586` · `2332:4687`, 호스트 설정 `1452:40541` · `1496:12683` · `1586:15515`.

**고친 것**
- 공연준비 홈 검색: 옛 ← + `SearchField` → DS `Input`(search) "공연·호스트 검색" + ✕(닫으면 검색어 비움), 열린 동안 🔍 감춤, 브라우저 기본 × 감춤. 맞는 글자 `<mark>` 보라(`splitByKeyword` — 대소문자 무시). 결과 없음 "해당 공연/호스트를 찾을 수 없어요." + [+ 새 … 만들기], 빈 상태엔 🔍 · PC 만들기 · FAB 없음.
- 공연 카드 칩: `homeEventChipOf` — 준비중 · D-n 보라 weak, D-day · 공연중 보라 fill, 지난 · 취소 회색. 대시보드 칩은 그대로(`eventChipOf`).
- 공연준비 홈 PC: 가운데 960 · 제목 Title 28(위 108) · 탭 줄 🔍 + Primary md [+ 새 … 만들기] · 검색 칸 300 · 카드 포스터 145×205 · 20/700 · 16/400 · 위아래 24 + 아래 선.
- 새 호스트 만들기: 글자 수 표시 · [+ 문의처 추가] · 유형 전 값 칸 견본(`ContactRows` `emptyPlaceholder`) · "완료". PC는 공용 `CreatePageFrame.css`(960 · 안쪽 24 · 아래 바 화면 폭 선)와 칸 520 · 라벨 ↔ 칸 12 · 값 396 · 버튼 md 342×45(`desktopButton="md"`, 간편 공연 만들기 안은 Large).
- 간편 공연 만들기: 일반 멤버 줄 `dimmable` 30%(칩 제외) · "등록된 공연 n" · 토스트 `GUEST_HOST_TOAST` · 누름/올림 바탕(`::before` 줄 밖 12 · 8, r12) · 새 호스트 추가 보라 · 안내 문구 통일 · 공연 이름 n/25 · PC 960 · 칸 520 · 일정 342. `FormSection`에 `className`.
- 호스트 홈 설정: 라벨 ↔ 칸 12(DS Input 머리 8 덮음) · 연락처 묶음 간격 12(모바일 · PC).
- `pnpm dev:mock`에 `/api/__mock/hosting-mixed-roles`(일반 멤버 호스트 확인용).
- QA HH-4 · HH-7 · HH-8 · HE-8a(새), e2e `hosting` · `hosting-event` 문구 · 버튼 이름 · 토스트 확인.

**결정**
- 🤖 Claude 판단 — 공연중 칩은 D-day와 같은 보라 fill / 근거 없음(그려진 곳 없음) / 되돌리려면 `home-cards.ts` `homeEventChipOf`. Figma 코멘트 `2332:2741`(2045048578).
- 🤖 Claude 판단 — PC 호스트 줄 역할 칩을 960 칸 오른쪽 끝에 / 근거: Figma 줄이 1280 폭이라 칩이 프레임 밖 / Figma 코멘트 `2332:3721`(2045048571).
- 🤖 Claude 판단 — PC 공연 없음 가운데 버튼 "새 공연 만들기"(Figma "새 호스트 만들기" — #493과 같은 경우), 빈 상태에선 위 만들기 버튼 감춤 / 되돌리려면 `HostingHomeView` `list.status !== 'empty'` 조건. Figma 코멘트 `2332:3208`(2045048570).
- 🤖 Claude 판단 — #510 "호스트 홈 전체"를 호스트 홈 설정 모바일 · PC로 읽음(새 호스트 만들기 모바일은 Figma 10 그대로 — 2026-12-27 답으로 12가 됨, `design-contact-1227`) / 되돌리려면 `HostSettingsView.css.ts` `fieldHeader` globalStyle · `contacts` gap. Figma 코멘트 `1496:12683`(2045048580).
- 🤖 Claude 판단 — 마우스 올림도 누름과 같은 바탕(hover 기기만) / 근거: #497 "누른(Hover) 상태" / 되돌리려면 `NewEventView.css.ts` `hostRow` `(hover: hover)` 블록.
- #507 토스트 문구가 #496의 "일반 멤버라 고를 수 없어요"를 대체(나중 이슈를 따름).
- Figma 코멘트 답글(→ 노이슈): 2043454682(D-day 칩) · 2043477447(일반 멤버 줄) · 2043454663(검색) · 2043454676(연락처).

**범위 밖**: 대시보드 공연 칩 색(옛 DS 색 그대로) · 새 호스트 유형 placeholder 글자색(#141413 — DS dropdown 몫) · 기본 프로필 이미지 색.

**코드 리뷰(tap-review)**: 지적 14건 중 70 이상 1건(`SelectableHost` 주석 자리) 고침 + 검색 ✕ 뒤 300ms 빈 화면(`clearKeyword`) 고침. 토스트 `id` · 600~1023 폭 · `FIGMA-CUSTOM` 주석 등은 70 미만으로 남김(PR 본문 표).

**검사**: typecheck · eslint · vitest related 162 · `pnpm qa hosting-home` 20 · `hosting-event` 34(+수동 1 · 건너뜀 2) · `host-settings` 45 · e2e `hosting` · `hosting-event` · `hosting-host` 148. ego-browser 390 · 1440(검색 · 강조 · 호스트 탭 · PC 홈 · 새 호스트 · 호스트 선택 · 토스트 · 누름 · 공연 정보 · 호스트 설정).

## 백엔드 변경 반영 — 이미지 업로드: 저장 에러 · 브라우저에서 줄이기(2026-12-14, `be-image-1212` — 프론트 #446 · #465, 백엔드 #1014)

근거: 프론트 이슈 #446(백엔드 PR Gosrock/DuDoong-Backend#1014 — 2026-12-12 머지, 댓글 "저장 API가 새 key로 복사") · #465(올리기 전 줄이기). 계약은 api-contract §1 "이미지 업로드"에 적었다.

**고친 것**
- `features/shared/image-upload/shrink-image.ts`(새): 긴 변 2000 초과면 2000(비율 · 확대 없음), `createImageBitmap(file, { imageOrientation: 'from-image' })`로 EXIF 회전 반영, 불투명 → JPEG 0.8, 실제 투명 픽셀 있는 PNG만 PNG, 결과가 원본보다 크면 원본(원본이 JPEG · PNG가 아니면 결과), 못 읽으면 원본. 브라우저 쪽(`ShrinkCodec`)은 주입 — 단위 테스트는 가짜.
- `uploadShrunkImage`(같은 폴더 `upload.ts`) = 줄이기 → `uploadImage`. 호스트 설정 · 포스터 · 섹션 본문 · 프로필 네 곳이 같이 쓴다. 발급 `extension` · PUT `Content-Type`은 줄인 파일의 `type`에서 정해지므로 PNG → JPEG면 `JPEG` 발급 + `image/jpeg` PUT이 저절로 맞는다.
- `src/api/upload.ts`: 10MB(`IMAGE_MAX_BYTES`) 넘으면 발급 전에 `UPLOAD_TOO_LARGE` — 줄인 뒤 크기로 본다. 호스트 칸 `hostImagePickOf`는 크기를 보지 않는다(자르기 전 검사 뺌 — Q314). 자르기 시트는 JPEG 품질을 0.8로 맞추고(줄이기가 다시 담아도 커지지 않아 그대로 올라감), 못 그리는 원본이면 시트 안 "자르지 못했어요".
- 저장 `FILE_400_2`·`3`·`4`: 호스트 설정은 `HOST_400_17`과 같은 처리(`dropNewImages` — 이번에 새로 올린 자리 버림 + 칸 아래 문구 `HOST_IMAGE_SAVE_ERROR`), 포스터는 `Event_400_22`와 같은 처리 + `poster.canRetry`, 프로필은 이미지 경고 + `image.canRetry`. `3`·`4`면 [다시 시도] · [다시 올리기] 감춤(`canRetrySameFile`).
- 저장 뒤에는 응답의 key · url만 쓴다 — 세 훅 모두 성공하면 폼을 응답으로 `reset`(올린 key를 다시 보내지 않음). 저장은 S3 PUT이 2xx로 끝난 뒤에만(업로드 중 저장 막힘) — 바꿀 것 없음을 확인.
- mock: `acceptUploadedKey`(upload-handlers) — 발급한 key를 저장하면 같은 경로의 새 UUID key로 옮기고 저장이 성공한 뒤 원본을 지운다. 같은 업로드 key를 다시 보내면 `FILE_400_2`. PH-4 · PE-4 · PM-2에 붙임(백엔드 순서: 소유 확인 → S3 확인 → 도메인 검증).
- 테스트: `shrink-image.test.ts` · `upload.test.ts`(10MB) · 세 훅 `FILE_400_*` · mock 두 번 저장. QA HS-23(저장 `FILE_400_3`) · HS-20 10MB 단계 바꿈 · HS-2 저장 뒤 새 주소. e2e `mypage`(불투명 PNG 2600 → JPEG 2000×1000 · 투명 PNG 그대로).

**결정**
- 🤖 Claude 판단 — 10MB는 자르고 줄인 뒤 크기로 본다(GUI `1525:13546` "원본 선택 기준, 자르기 전"과 다름 — #465 요청) / 되돌리려면 `hostImagePickOf`에 크기 검사. Q314.
- 🤖 Claude 판단 — 저장 거절 문구: `3`·`4`는 업로드 전 검사와 같은 말, `2`는 서버 문구 / `HOST_IMAGE_SAVE_ERROR` · `SAVED_IMAGE_ERROR_MESSAGE`. Q315.
- 🤖 Claude 판단 — `3`·`4`면 같은 파일 다시 올리기 버튼 감춤 / `canRetrySameFile`. Q316.
- 🤖 Claude 판단 — 섹션 본문 이미지도 줄인다(#465 본문은 포스터 · 호스트 · 프로필, GUI `1525:13546`은 "상세 이미지도 같은 규칙") — 서버 Lambda가 어차피 모든 업로드를 줄인다.
- Figma 코멘트: `1525:13546` [개발 · 디자인 없음] 이미지 업로드 — 10MB 검사 시점 · 저장 때 서버 거절 문구(2045069651).

**서버 배포 전 호환**: 응답 모양은 같고, 옛 서버(key 그대로 저장)든 새 서버(새 key로 옮김)든 화면은 응답 url만 쓴다. `FILE_400_*`는 옛 서버에서 오지 않을 뿐이다. 줄이기는 서버와 무관(발급 extension · PUT Content-Type만 맞춘다).

## 백엔드 변경 반영 — 회원가입 이메일 · 대기 초대 가린 이름 · PH-7 정리(2026-12-14, `be-auth-host-1212` #526 — Frontend #444 · #445 · #448)

근거: Backend #991(`214dad9`) · #999(`a6c5e68`) · #1019(`9338e79`) — 모두 2026-12-12 dev 머지, 배포 버전 댓글 없음(배포 전으로 본다).

**고친 것**
- #444 가입 이메일: 이메일 칸 `readOnly` + 도움말(카카오 값 그대로), `setValue`는 이름 · 전화번호만(`RegisterEditableField`). 카카오 프로필 이메일이 비었거나 서버 `USER_400_9`면 `emailConsentRequired` — 칸 아래 안내 + [카카오에서 이메일 동의하기](`kakao-email-consent.ts` — 1 링크에 `scope=openid,account_email`을 달아 하드 이동, 링크 실패면 `reconsent: 'failed'`), 가입 버튼 막힘. 본문 `email`은 계속 싣는다(배포 전 서버 `@NotEmpty`). mock 가입은 #991 순서(이름 → 전화번호 → id_token 이메일 `USER_400_9` → 이미 가입), 배포 전 서버는 `authHandlers.registerBeforeKakaoEmail`. `errors.kakaoEmailRequired`.
- #445 H-17: mock `inviteeNickname`을 `maskName`(백엔드 `PrivacyMasker.maskName`)으로. 대기 이름 줄에 이메일 한 줄(이름 → 이메일 → 역할). 화면은 받은 값을 그대로 보인다(원문 · 가린 값 모두).
- #448 PH-7: `addHostMembersMutation` · `AddHostMembersRequestSchema` · mock POST `/members`(`readAddMembers`) · api 테스트 2개 삭제. `HOST_MEMBERS_INVITE_MAX`는 H-16 초대 줄 한도로 남김(설명 고침). 알림 `HOST_MEMBER_ADDED` 그리기는 그대로. 주석 · 문서(api-contract · plan · storyboard · directory-structure)의 PH-7 정리.

**결정**
- 🤖 Claude 판단 — 이메일 칸을 없애지 않고 읽기 전용 + 도움말(Q311) / 근거: 가입 창 디자인 없음(Q25), 되돌리기 쉬움 / 되돌리려면 `RegisterOverlay` 이메일 `Input`.
- 🤖 Claude 판단 — 재동의는 서버 링크에 카카오 `scope=openid,account_email`을 덧붙임(Q313) / 근거: 그냥 다시 로그인하면 카카오가 동의 화면 없이 돌려보낼 수 있고, OIDC라 `openid`가 있어야 id_token이 나온다. 서버에 재동의 링크 API가 없다 / 되돌리려면 `startKakaoEmailConsent`에서 `withEmailConsentScope`를 뺀다.
- 🤖 Claude 판단 — 안내 문구는 서버 문구의 해요체 "카카오 계정 이메일 제공에 동의해야 가입할 수 있어요."(`KAKAO_EMAIL_REQUIRED_MESSAGE`), 버튼 "카카오에서 이메일 동의하기"(Q313).
- 🤖 Claude 판단 — 대기 줄 이름 아래 이메일(Q312, 이슈 기본안) / 되돌리려면 `HostMembersView` `PendingInvitations`의 이메일 `Txt`. Figma 코멘트 `1476:7882`(2045065082).
- PH-7을 mock에서 405로 흉내 내지 않고 핸들러를 지웠다(부르는 곳이 없다).

**코드 리뷰(tap-review)**: 지적 7건(중복 합침) 중 70 이상 1건 — 재동의 뒤 bfcache 복원 때 버튼이 `starting`에 굳음(80) → `pageshow`(persisted)에서 `idle`로(`useKakaoLogin`과 같은 패턴) + 테스트. 나머지(쓰지 않는 `field` 인자 50 · 죽은 `emailConsent` 문구 35 · 빈 이메일 판단 두 곳 20 · scope 덮어씀 20 · `FIGMA-CUSTOM` 없음 15 · 이동하면 입력 사라짐 10)는 남김.

**서버 배포 전 호환**: 가입 본문은 그대로(카카오 이메일을 `email`로 실음 — 배포 전 서버 통과, 뒤 서버는 무시). 빈 이메일은 보내지 않는다(배포 전 400 `BAD_REQUEST`, 뒤 `USER_400_9` — 둘 다 같은 안내). `USER_400_9`는 배포 전엔 오지 않을 뿐. H-17은 문자열 그대로 보여 원문 · 가린 값 모두 된다. PH-7은 부르는 곳이 없어 배포 시점과 무관.

## 백엔드 변경 반영 — 예매자 관리 가린 값 · 연락처 검색(2026-12-14, `be-guests-1212` — 프론트 #447 · #485)

**상태**: done (2026-12-14)
**근거**: 이슈 #447 본문 + 댓글 3개(최종 — 백엔드 PR #1018 · #1034 · #1033, dev 머지 2026-12-12), #485(백엔드 PR #1047, dev 머지 2026-12-12). 백엔드 `HostPrivacyPolicy` · `PrivacyMasker` · `ContactSearch`(dev) 코드를 읽고 맞췄다. **이슈 제목 · 본문의 "6개월"은 댓글 · PR #1034로 "공연 종료 1주"로 바뀌었다** — 1주 기준으로 반영.
**변경**:
- 계약: `BUYER_INFO_EXPIRED_ANSWER = '기간 만료로 가려짐'`(`api/order/schema.ts`), 스키마 모양은 그대로(값만). api-contract §2 권한 표 + "가림 기간이 지난 공연" 절, §6 "연락처 검색" 줄.
- 규칙(`guest-rules.ts`): `searchHintOf` · `searchPlaceholderOf` · `searchEmptyMessageOf(role, type, masked)` — 일반 멤버 연락처 · 입금자명 완전 일치(#846), 매니저 이상 연락처는 뒤 4자리 또는 전체 번호(#485), 가린 공연은 이름까지 완전 일치. `isMaskedValue` · `isExpiredOptionAnswer` · `buyerInfoMaskedIn`(응답에 가림 표시 칸이 없어 값으로 짐작) · `BUYER_INFO_MASKED_NOTICE`. 옛 `exactMatchHintOf` → `searchHintOf`, 훅 필드 `exactMatchHint` → `hint` · `placeholder` · `maskedNotice`.
- 훅: `useBuyerInfoMasked`(한 번 보이면 같은 공연 · 역할인 동안 유지 — 0건 검색에도 안내 유지, 공연 · 역할이 바뀌면 버림 — tap-review). 주문 · 발급된 티켓 · 환불 탭 훅에 연결.
- 화면: 검색 칸 placeholder(연락처만), 검색 안내 testid `exact-hint` → `search-hint`, 표 위 회색 안내 한 줄(`masked-notice`), 가린 계좌번호(`*` 포함)는 [복사] 없음, "기간 만료로 가려짐" 응답은 `text/tertiary`.
- mock: `buyerAccessOf` · `accessForOrder`(서버 `BuyerInfoAccess` · `forOrder` — 환불 요청 중 유료 주문 예외), 이름 · 입금자명 · 이메일 · 계좌(`********`) · 응답 가림, 변경 응답도 같은 규칙, 이름 완전 일치 검색, 매니저 이상 연락처 검색 `phoneContactMatch`(숫자 4개 = 뒤 4자리). 가림은 날짜가 아니라 `setBuyerInfoExpiredScenario([id])` · `MOCK_BUYER_INFO_EXPIRED=101`로만 켠다(fixture 날짜가 고정이라 기존 시나리오가 흔들리지 않게).
**서버 배포 전 호환**: 응답 모양이 같아 스키마는 그대로. 가림 판단은 값(`*` · 만료 문구)으로만 하므로 배포 전(가림 없음)에는 안내 · 회색 · 복사 막기가 나오지 않는다. 연락처 안내("뒤 4자리 또는 전체 번호")는 배포 전 서버(부분 일치)에서도 찾아지는 입력이라 틀리지 않는다.
**완료 기준**: vitest related 2930+ 통과(새: 검색 안내 · 가림 판정 · mock 검색 · 가림 · 훅 시나리오), e2e `hosting-guests` 32 통과(새 2 × 2), `pnpm qa hosting-guests`(새 HG-24 · HG-25).
**결정**(🤖):
- 안내 위치 · 모양: 표 바로 위 회색 `Body/md` 한 줄(노란 NoticeBox보다 되돌리기 쉬움). 되돌리려면 탭의 `notice` prop을 빼면 된다 — Q317.
- 연락처 placeholder · 안내는 이슈 예시 문구 — Q318. 결과 0건 문구 "검색 결과가 없어요. 휴대전화번호는 뒤 4자리 또는 전체 번호로 찾아 주세요."
- 만료 응답 회색(`text/tertiary`) — Q319.
- 상세 오버레이 안에는 안내를 따로 두지 않음(목록 안내로 충분 — 가린 값이 그대로 보인다).
- SUPER_ADMIN(`myRole` null)의 검색 안내는 지금처럼 완전 일치 안내(`can(null, …)` false — 바꾸지 않음).
**범위 밖**: 엑셀 옵션 칸(서버가 채움), v1 화면, 관객 O-3 `maskedAccountNumber`(뒤 4자리 그대로 — #1033 정정), 개인정보 처리방침 "6개월" 문구(백엔드 판단).

## Design Sync 반영 — 셸 햄버거바 · 로그인 화면 · PC 티켓 제목(2026-12-19, `ds-shell-login-1219` #545 — #537~#539 · #542~#544)

근거: GUI 2026-12-19 판(버전 `2434652433346145637`) — PC 티켓 `2322:88643`(1종) · `2322:88448`(2종) · `2322:88725`(3종 이상), 햄버거바 - 로그인 `1047:19428`, 햄버거바 - 비로그인 `2386:24102`(옛 `1174:15071`), 로그인 화면 `2386:24635`(옛 `1175:16950`). 여섯 모두 지금 Ready for dev → 전부 `Closes`.

**고친 것**
- 티켓탭 PC 제목(#537~#539): 숨은 h1 "내 티켓" → "티켓 페이지" — PC(1024~)만 보임, Heading/lg-emphasized 24 · 700 가운데(열 580 + 좌우 24), 위 40(PC `space[7]`은 48이라 값) · 아래 8, 공지 바 영역 위 48 → 8(제목 ↔ 공지 바 16). 모바일 Ready와 PC 선물 결과 화면(`2322:90227` 외)에는 제목이 없어 그때는 읽기 전용(`:has(tabBody[hidden])`).
- 햄버거바(#542): 드로어 아이콘을 DS filled 24로 — `ic_order-detail` `1119:1167` · `ic_favorite` `791:2061` · `ic_archiving` `1128:1167` · `ic_add host` `1128:1173` · `ic_add concert` `1128:1176` · `ic_settings`(ic_v2 `740:1356` — 검정 톱니 단색, 옛 ic 세트 Settings filled의 회색 원과 다름. 코드에서 쓰는 곳이 없어 같은 키로 바꿈). 공지 · 로그아웃 글자 16 · 500(스타일 없음 FIGMA-CUSTOM) → `Label/lg` 16 · 400.
- 햄버거바 비로그인(#543): "로그인 ›" 간격 8 → 4 · 화살표 20, 공지 줄 "업데이트 노트" + `ic_update` filled 24(`1133:49`, 새 아이콘).
- 로그인 화면(#544): 안내 "두둥에 로그인하고 …" → "로그인하여 …"(약관 문구 아님), 묶음 간격 24 → 일러스트 ↔ 안내 16 · 안내 ↔ 버튼 32, [카카오 로그인] 폭 254 → 294, 위 1 : 아래 2 → 3 : 5. 카카오 버튼 모양(#FEE500 · 45 · 모서리 10 · 심볼)은 Figma 인스턴스 `2386:24813`과 같음 — 2026-11-16 확정 그대로.
- 마이페이지 바로가기 `<Icon variant="outline">` 명시(세 아이콘에 filled가 생겨 타입이 좁혀지지 않음 — 모양 그대로).

**결정**
- 🤖 Claude 판단 — 공지 줄 이름 · 아이콘은 프레임마다 그대로(로그인 "공지사항" + 톱니, 비로그인 "업데이트 노트" + 해). 같은 날 올라온 두 Ready가 달라 하나로 맞추지 않음. Figma 코멘트 `2053674521`(`2386:24164`)로 물음 / 되돌리려면 `ShellDrawer.tsx` `DRAWER_NOTICES`.
- 🤖 Claude 판단 — PC 티켓 제목은 공지 바 · 빈 상태 모두 위에 둔다(Ready는 사용 가능 티켓 1 · 2 · 3종만) / 되돌리려면 `TicketTab.css.ts` `title`.

**검사**: typecheck · eslint · vitest related · `pnpm qa shell`(19) · `pnpm qa login`(20) · `pnpm qa tickets`(23, 새 TIX-9t) · e2e shell · shell-activity · auth · mypage · a11y · tickets · auth-bfcache · gift-landing · check-in · notices · legal · hosting. ego-browser 390(드로어 로그인 · 비로그인, 로그인 화면, 티켓탭) · 1440(티켓탭 PC 제목).

## Design Sync 반영 — 마이페이지 — 주문내역 · 관심 호스트 · 알림함(2026-12-19, `ds-mypage-1217` #546 — #529~#536 · #540 · #541)

근거: GUI 2026-12-17 판(버전 `2434652433346145637`, `lastModified` 2026-12-19T12:42:10Z) — 10개 노드 모두 Ready for dev: `2360:8336` 상세내역 · `2360:20625` 상세내역(선물) · `2360:20804` 승인거절 · `1047:32381` 주문내역 · `1175:20346` 관심호스트 · `2369:1149` 정렬 메뉴 펼침 · `1047:4070` 알림함 - 관객 · `2025:1471` 알림함 - 호스트 · `2370:1544` 빈 상태 · `2370:1673` [WEB] 알림함 - 관객(1440).

**고친 것**
- 공용 `src/ui/components/SortButton`(새): DS SortButton(라벨 + chevron 12, 열리면 위) + DS `dropdown`(고른 항목 ✓, 버튼 아래 8). `disabled` 항목은 보이되 고를 수 없다. 관심 호스트 · 주문내역 · 알림함이 같이 쓴다.
- `ScrollTopButton`을 `features/audience/home/ui` → `src/ui/components/ScrollTopButton`으로 옮김(알림함 `features/shared`가 `features/audience`를 import할 수 없어서). 홈 · 공연 리스트 · 공연 상세 · 주문상세 import만 바뀜.
- `EmptyState` `size="sm"`(DS Empty state small — 제목 `Heading/md2` regular · 설명 `Body/md` tertiary). 알림함 빈 상태.
- 주문내역(#532): 카드 머리 [칩] 날짜 … 상세내역 ›, 본문 `OrderListSummary`(포스터 + 공연 이름 Kartrider 20 FIGMA-CUSTOM + 표 일자 · 티켓 · 금액). 정렬 메뉴 최신순 · 오래된순(비활성).
- 주문상세(#529 · #530 · #531): 화면 아래 고정 바 `OrderDetailBar` — [💬](아이콘만, 호스트 문의) + [주문취소 요청하기](Secondary Large). 맨 위로는 바 위. 선물한 티켓의 선물메모가 비면 "-".
- 관심 호스트(#533 · #534): 라벨 "공연임박순"(값 `LATEST_EVENT` 그대로) · 메뉴는 `SortButton`.
- 알림함(#535 · #536 · #540 · #541): `useNotificationInbox`가 창을 열 때 읽던 것을 없애고 `readAllInTab`(지금 창의 받은 안 읽은 id를 `readMany` — PN-3, 100개씩) · `hasUnreadInTab` · 정렬 옵션. 행은 `isNew = !isRead`. 읽은 줄 회색 글자 + 회색 바탕(모바일). PC는 제목 24 · 맨 위로 FAB.
- 테스트: `useNotification.test` 세 개를 새 동작으로(열어도 안 읽음 · [모두 읽음]은 그 창만 · 다시 눌러도 안 보냄), `useOrders.test` 정렬. 스토리 `SortButton` · `EmptyState/Small`. QA MY-4 · MY-6 · MY-11 · MY-14 · NOTI-1~3 · NOTI-5, e2e `notifications.spec` 세 개.

**결정**
- 🤖 Claude 판단 — 창을 열어도 읽지 않는다(옛 #375 "창 열면 읽음처리" · Q266). [모두 읽음]이 생긴 #535가 뒤 이슈라 이김 / 되돌리려면 `useNotificationInbox`에 `readSeen` effect를 되살림.
- 🤖 Claude 판단 — [모두 읽음]은 지금 창의 받은 페이지 안 읽은 알림만(PN-3 창 한정 readAll 없음 — B75-1), 없으면 비활성 · 빈 창이면 숨김. Figma 코멘트 `2371:43609`.
- 🤖 Claude 판단 — 주문내역 · 알림함 정렬 "오래된순"은 메뉴에 비활성(O-2 · GN-1 정렬 없음 — B75-3 · B75-2). Figma 코멘트 `1047:32385` · 답글 `2018351473`.
- 🤖 Claude 판단 — 주문내역 카드 호스트 · 장소 줄 뺌(O-2에 값 없음 — B100). "일자"는 공연 시작일 + 요일. Figma 코멘트 `2367:21567`.
- 🤖 Claude 판단 — 취소할 수 없는 주문의 바는 [💬 호스트 문의] 글자와 함께 전체 폭, 문의도 못 하면(삭제된 공연) 바 없음. [목록]은 본문 맨 아래 그대로(Q176). PC는 바 안쪽 640 가운데. Figma 코멘트 `2360:8752`.
- 🤖 Claude 판단 — 읽은 줄 회색 바탕은 모바일만(PC 프레임 `2370:1673`은 바탕 없음, hover는 그대로). 빈 상태 위 여백 토큰 반올림(`space10 + space7`).
- 🤖 Claude 판단 — 알림함 맨 위로 FAB은 PC만(모바일 프레임에 없음).

**범위 밖**: 주문상세 요약 카드의 새 줄(호스트 · 일자 · 시간 · 장소 · 티켓 — `2360:8336`, 이슈 본문에 없음) · 관심 호스트 아바타 40 변형 · 관심 호스트 알림 종류(`ic_favorite`, 서버 type 없음 B75-4) · 알림 읽은 첫 줄 위 여백 20.

## 직접 써 보기 — 호스팅 동작 버그(2026-12-19, `dog-hosting-1219` #548)

사용자 요청(2026-12-19) "직접 써 보면서 동작 이상한 거 있으면 수정". dev:mock(:3125 · :4125)을 ego-browser(1440)로 사람처럼 눌러 봤고, 도중에 엑셀 더블클릭이 브라우저 "여러 파일 다운로드" 권한 창을 띄워 ego 스페이스가 사용자에게 넘어가서 나머지(대시보드 등록 · 공연 취소 · QR · 공지 · 390 셸 · 호스트 설정/삭제)는 프로젝트 Playwright Chromium(1440 · 390, 같은 dev:mock)으로 이어 눌렀다.

**발견 표**

| # | 화면 | 한 일 | 기대 | 실제 | 판정 | 처리 |
|---|---|---|---|---|---|---|
| 1 | 멤버 · 확인 창 전부 | 권한 변경 [변경하기] · 멤버 삭제 [삭제하기]를 더블클릭 | 요청 1번 | PATCH · DELETE 2번, 토스트 2번 | 버그 | `EasyOverlay` 진행 중 가드를 state → ref(공용 — 모든 `openConfirm`) |
| 2 | 예매자 관리 · 발급 티켓 | [입장 처리] 더블클릭 | POST 1번 | POST 2번 + "이미 입장한 티켓이에요" 토스트 | 버그 | `useIssuedTicketList` `manualCheckIn` ref 가드 |
| 3 | 예매자 관리 · 엑셀 | [엑셀로 다운로드] 더블클릭 | 파일 1개 | 내려받기 2번(브라우저 "여러 파일 다운로드" 권한 창) | 버그 | `useGuestExport` ref 가드 |
| 4 | 예매자 관리 · 주문 | 행 · 일괄 [승인], 주문 상세 [승인]을 같은 틱에 두 번 | 요청 1번 | 2번(훅 테스트로 재현 — 1~3과 같은 원인) | 버그 | `useBulkOrderActions` · `useOrderDetail` ref 가드 |
| 5 | 대시보드(공연 취소 뒤) | 101 취소 | 판매 수 0 이상 | "초대권 -1장"(무제한 티켓에 재고를 공급량 넘게 돌려줌) | mock 문제 | `guest-store` `restoreStock` — 공급량까지만 |
| 6 | 호스트 설정 · 기본 정보 이미지 | 이미지 올리기 | 미리보기 | dev:mock에서 PUT `s3.mock.dudoong.test`가 안 열려 "이미지를 올리지 못했어요"(올린 이미지 주소도 안 열림) | mock 문제 | 기록만 — e2e · QA는 `page.route`로 가로챈다. 기존 "mock 이미지 주소가 안 열림"과 같은 한계 |
| 7 | QR 체크인 | 통계 · 번호 입장 | 대시보드 · 발급 티켓과 같은 수 | 통계 · 번호 입장은 관객 티켓 저장소(`fixtures/my-ticket`), 발급 티켓 · 대시보드는 `guest-store` — 수가 다르다 | mock 문제 | 기록만(저장소 합치기는 큼) |
| 8 | 기본 정보 장소 | 주소 검색 → 선택 | 지도 · 좌표 | localhost에서 카카오 지도 SDK가 안 불림 → "지도 서비스를 불러오지 못했어요" | 환경 | 기록만(키 도메인) |
| 9 | 기본 정보 · 티켓 수정 · 호스트 설정 | 고친 뒤 브라우저 뒤로가기 | 확인 창? | 확인 없이 이동 | 의도 | `useLeaveGuard` 주석 · 위 1286줄 — App Router에 이동 차단 API 없음(링크 · 새로고침만 막음) |
| 10 | 편집 폼 · 새 티켓 | 빈 값으로 [저장] | 첫 오류 칸 포커스? | 버튼에 남음 | 의도 | `EDIT_FORM_OPTIONS.shouldFocusError: false`(전환 전 동작 유지) |
| 11 | 새 호스트 만들기 | 전화번호에 `abc` | 형식 오류? | 통과 | 의도 | 서버도 길이만 본다(`contactError` · `HOST_400_16`) |
| 12 | 주문 행 [승인] · 발급 티켓 [입장 처리] | 누르기 | 확인 창? | 확인 없이 바로 처리 + 토스트 | 의도 | 행 [승인]은 GUI 일괄 승인 화면(#175), 입장 처리는 `IssuedTicketsTab` 주석(백엔드 #929 B37 "수동 [입장 처리]의 확인 팝업은 GUI대로 빼도 돼요") |
| 13 | 취소된 공연(E-11) | QR 체크인 열기 | 막힘? | 카메라 · 번호 입장이 열림(티켓은 모두 취소라 스캔하면 "취소된 티켓") | 근거 없음 | 🤖 그대로 — 계약상 `status`가 OPEN 그대로(api-contract E-11), 막을지는 기획 질문 |
| 14 | 티켓 옵션 빼기 | 티켓 카드 옵션 ✕ | — | 확인 창 "티켓 옵션을 삭제할까요? 삭제한 옵션은 되돌릴 수 없어요." — 실제로는 티켓에서 떼기만(옵션 풀에 남아 다시 붙일 수 있음) | 디자인 몫 | 문구 — 고치지 않음 |
| 15 | 대시보드 시간 | 종료가 시작보다 이른 공연(다음 날 끝남) | — | "20:00 ~ 19:00 (1380분)" — 다음 날 표시 없음 | 디자인 몫 | 고치지 않음 |
| 16 | 공연준비 홈 · 간편 공연 만들기 · 새 티켓 · 옵션 만들기/붙이기 · 초대 · 초대 취소 · 상세 정보 탭(추가 10개 한도 · 이름 20자 · 빈 이름 · 삭제) · 공연 등록 · 공연 취소(공백 사유 · 100자) · 호스트 삭제 · 주문 상세 뒤로가기 · 드로어 뒤로가기 · QR 카메라 거부 · 번호 형식 오류 · 공지 404 | 빈 값 · 두 번 · 뒤로가기 · 긴 글자 · 특수문자 | — | 정상(요청 1번, 창 계약 지킴) | 정상 | — |

**재현 테스트**(고치기 전 실패 확인): `EasyOverlay.test` "두 번 빨리 눌러도(같은 틱 — 다시 그리기 전) onConfirm은 한 번만 부른다" · `useGuestLists.test` "수동 입장 처리를 두 번 빨리 눌러도 … PQ-2는 한 번만" · "엑셀을 두 번 빨리 눌러도 … 한 번만 받는다" · "[승인](행 · 일괄)을 두 번 빨리 눌러도 … 한 번만 보낸다" · `useOrderDetail.test` "[승인]을 두 번 빨리 눌러도 … PR-3은 한 번만" · `src/api/__mocks__/guest-store.test` "공연 취소(E-11) 뒤 대시보드 판매 수가 음수가 되지 않는다".

**결정**
- 🤖 Claude 판단 — 진행 중 가드는 `useRef`(요청을 보내는 함수 안에서 켜고 끝나면 끈다). `isPending` · state는 다시 그린 뒤에야 바뀌어 같은 틱의 둘째 클릭을 못 막는다. 버튼의 `loading` · `disabled`는 모양으로 그대로 둔다 / 되돌리려면 각 훅의 `running` · `busy` ref를 지운다.
- 🤖 Claude 판단 — `EasyOverlay`(공용 `src/ui`)를 고쳤다 — 호스팅 확인 창 전부(멤버 · 공연 삭제 · 등록 · 취소 · 호스트 삭제 · 입장 취소)가 이 하나를 지나서. 성공하면 닫히므로 가드는 풀지 않는다.
- 🤖 Claude 판단 — 취소된 공연의 QR 체크인은 막지 않음(#13).

**범위 밖**: 같은 `isPending` 가드 패턴이 관객 쪽 훅(`useGiftActions` · `useOrderDetail`(마이페이지) · `useProfileEdit` 등)에도 있다 — 관객 직접 써 보기 세션 몫. dev "Could not validate … instant navigation"(기존).

## 직접 써 보기 — 관객 동작 버그(2026-12-19, `dog-audience-1219`)

사용자 요청(2026-12-19): "직접 agent browser로 써보면서 동작 이상한 거 있으면 수정". 화면 모양(Figma 대조)은 전수조사로 끝났고, 이번에는 dev:mock(:3123/:4123) 위에서 ego-browser로 사람처럼 눌러 보며 **동작**만 봤다 — 390 · 1440. 빈 제출 · 연타 · 뒤로가기 · 새로고침 · 주소 직접 입력 · 시트 연 채 뒤로가기 · 폭 바꾸기 · 한도 · 특수문자 · 캐시 반영 · 5xx 주입(fetch 가로채기) · 콘솔.

**발견 표**

| # | 화면 | 한 일 | 기대 | 실제 | 판정 | 처리 |
|---|---|---|---|---|---|---|
| 1 | 체크아웃(옵션 동일 적용) | 빈 채로 [결제하기] | 첫 오류(예/아니오 "뒤풀이 참석")로 포커스(tech-decisions §18) | 둘째 칸(주관식)으로 | 버그 | 고침 — 화면 순서로 첫 `aria-invalid` 칸에 포커스 |
| 2 | 체크아웃(2매 · 동일 적용 끔) | 빈 채로 [결제하기] | 1번 티켓 첫 칸 | 결제방식으로 | 버그 | 고침(#1과 같은 원인) |
| 3 | 주문상세 취소 시트(환불 계좌) | 입력하다 폭이 1024를 넘나듦(태블릿 회전 · 창 크기) | 입력이 남는다 | 시트 ↔ 모달이 바뀌며 지워짐 | 버그 | 고침 — `ResponsiveOverlay`가 열린 동안 연 때 모양 유지(공용) |
| 4 | 카카오 가입(신규) | 가입 → 이동한 화면에서 뒤로가기 | 콜백(쓴 인가 코드)이 기록에 없다(`finishLogin` 주석) | 가입 창이 다시 뜸 | 버그 | 고침 — 가입 창 기록을 먼저 소비하고 콜백 항목을 `replace` |
| 5 | 마이페이지 프로필 이미지 | `.txt` 고르기 | 안내만(같은 파일은 또 막힘 — 서버 `FILE_400_3`·`4`와 같게) | [다시 올리기]가 보이고 눌러도 같은 오류 | 버그 | 고침 — 업로드 전 검사 실패는 다시 고르게 |
| 6 | 마이페이지 프로필 이미지(dev:mock) | PNG 올리기 | 성공 | S3 PUT `NETWORK` 실패(브라우저가 `s3.mock.dudoong.test`에 못 닿음) | mock 문제 | 고침 — dev:mock만 같은 출처 `/api/__mock/s3`(테스트 · e2e는 그대로 가로챔) |
| 7 | 관심 호스트 → 호스트 홈 | 31 · 32 · 40~61 카드 누르기 | 호스트 홈 | 404(팔로우 목록 fixture만 있고 호스트 저장소에 없음) | mock 문제 | 기록만(🤖 아래) |
| 8 | 주문 취소 확인 창 외 관객 변경 15곳 | [취소할래요] 더블클릭(자동화 — 수 ms 간격) · 같은 틱 두 번 호출 | 요청 1번 | 2번(둘째 `Order_400_5`) — `isPending` · state 가드는 다시 그린 뒤에야 막는다(호스팅 #548과 같은 원인) | 버그 | 고침 — `useRef` 가드: 선물 보내기 · 메모 · 취소 · 반환 · 받기 · 거절, 주문 취소 · 환불 계좌, 닉네임 · 프로필 이미지 · 마케팅 · 탈퇴, 관심 호스트 해제, 셀프 체크인, 초대 수락 · 거절, 로그아웃. 확인 창 자체(`EasyOverlay`)는 #548 |
| 9 | 공연 리스트 태그 패널 | 연 채 뒤로가기 | — | 패널째 이전 페이지 | 의도 | 팝오버는 뒤로가기 대상 아님(patterns §6) |
| 10 | 공연 리스트 | "공연임박순" 누르기 | — | 고정 라벨 | 의도 | patterns §13 |
| 11 | 주문내역 | 취소 · 환불 카드 | — | 상태 칩 없음 | 의도 | `order-status.ts`(칩은 승인 단계만) |
| 12 | 주문 취소 시트 | 빈 제출 | — | 포커스는 버튼에, 칸 오류는 `role=alert` | 문제 없음(🤖) | 첫 오류 포커스 근거는 체크아웃만(tech-decisions §18). 짧은 시트라 두었다 |
| 13 | 주문 취소 시트 | 계좌번호에 글자 | — | 입력되고 제출 때 "숫자와 하이픈만" | 의도 | 제출 때 검증(`refund-account-form.ts`) |
| 14 | 마이페이지 닉네임 | 1자 저장 → 고쳐 씀 | — | 다음 저장까지 오류 문구가 남음 | 디자인 몫 | 제출 때 검증 방식. 바꾸려면 입력 때 지우기 |
| 15 | 입장 QR 창 | 방향키 → | — | 넘어가지 않음(버튼 · 스와이프로 넘김) | 문제 없음(🤖) | 넘김 버튼은 Tab으로 닿는다 |
| 16 | 초대 수락 | 새로고침 | — | "초대 링크를 다시 열어 주세요" | 의도 | 토큰을 주소에 남기지 않음(보안) |
| 17 | 알림함 | [모두 읽음] 뒤 PC 벨 | — | "새 알림 있음" 그대로 | 의도 | 호스트 창에 안 읽은 알림이 있다 |
| 18 | 관심 호스트 · 아카이빙 오류 | 5xx | — | "불러오지 못했어요." (설명 없음) — 다른 화면은 "불러오지 못했어요 / 잠시 후 다시 시도해 주세요." | 디자인 몫 | 문구 · 모양 차이만, [다시 시도]는 다시 읽음(확인) |
| 19 | 아카이빙 | 연도 탭 → 새로고침 · 뒤로가기 | — | "전체"로 돌아감(주소에 안 남음) | 문제 없음(🤖) | 기록만 |
| 20 | dev 콘솔 | `/events/[id]/checkout` · `/orders` · `/orders/[uuid]` | — | "Could not validate … instant navigation" | 범위 밖 | 이전부터(구현 기록 여러 절), dev 검증 경고 |

정상으로 확인한 것(390 · 1440): 공연홈 → 리스트(검색 특수문자 · 50자 · 지우기 · 태그 · 지난 공연 · 무한 스크롤), 상세(공유 · 문의 시트 뒤로가기 · Esc · 탭 방향키 · 판매정보 · 매진 비활성 · 수량 한도 4 · 한 종류 토스트), 무료 신청 → 주문 완료 → 뒤로가기 상세, 주문상세 취소(유료 환불 계좌 · 무료 확인 창 — 요청 중 잠금 · 뒤로가기 무시 · 5xx면 열린 채 · 다시 누르면 성공), 티켓탭(티켓보기 → 해당 카드 · QR 넘김 · 선물하기 동의 → 링크 · 메모 저장 · 선물 취소 창 뒤로가기), 선물 받기 → 티켓탭 → 뒤로가기 "이미 받은 선물", 셀프 체크인(여러 장 고르기 · 확인 창 · 끝난 공연 · 잘못된 QR), 마이페이지(닉네임 빈 값 · 1자 · 7자 넘김 · 공백 · Enter, 알림 설정 저장 · 새로고침, 탈퇴 창 뒤로가기), 관심 호스트 해제 → 호스트 홈 → 목록 반영, 알림함(누르고 돌아오면 읽음), 공지(없는 id · 문자 id), 비로그인 보호 화면 → 로그인 → 가입 → 원래 주소, 가입 창 뒤로가기 → 로그인, 호스트 홈, 초대 수락 · 거절 창, 햄버거(뒤로가기 · 링크 이동), 5xx 주입(티켓탭 · 주문내역 · 알림함 · 관심 호스트 · 아카이빙 — [다시 시도]로 회복).

**고친 것**
- `CheckoutForm` `focusFirstError` — RHF `shouldFocus`(칸 등록 순서) 대신 다음 틱에 폼 안 첫 `[aria-invalid="true"]`(화면 순서)에 포커스, 묶음(radiogroup)이면 고른 버튼 · 없으면 첫 버튼. 못 찾으면 RHF에 맡긴다. 예/아니오(`OptionFields`) · 결제방식(`CheckoutPayment`) 묶음에 `aria-invalid`를 단다. 원인: 주관식은 부모 본문의 `register`, 예/아니오는 자식 `Controller`라 등록이 뒤집히고, 개별 옵션 칸은 모드를 바꿀 때 결제방식보다 늦게 등록된다.
- `src/ui` `ResponsiveOverlay` — 열린 동안은 연 때의 판정(모달/시트)을 붙든다. 닫혀 있으면 지금 폭. 이 오버레이를 쓰는 입력 화면 전부(환불 계좌 · 가입 · 호스트 · 티켓 옵션 등)에 해당.
- `finishLogin` — 맨 위가 오버레이 기록(`ddOverlay`)이면 뒤로 소비(popstate 대기, 1초 폴백) 뒤 `replace`. 없으면 지금처럼 바로. `RegisterOverlay`는 제출(이동) 중 닫힘을 `onCancel`로 넘기지 않는다(그 popstate로 로그인 화면에 가지 않게).
- `useProfileEdit` — 업로드 전 검사 실패(`UPLOAD_INVALID_EXTENSION` · `UPLOAD_TOO_LARGE`)는 `canRetry: false`, S3 PUT 실패만 같은 파일로 다시.
- `upload-handlers` `setMockS3Origin` + `scripts/dev-mock.mjs` — dev:mock은 presigned URL을 상대 경로 `/api/__mock/s3/…`(dev rewrite로 가짜 백엔드 PUT 200).

- tap-review(#549, 신뢰도 70): 가입 창이 제출 중 닫힘을 무조건 무시하면, 요청 중 사용자 뒤로가기가 기록만 빼고 창을 남겨 실패 뒤 뒤로가기가 창을 닫지 못했다 → `finishLogin`이 자기 뒤로가기 동안만 `isLeavingAfterLogin()`을 켜고 가입 창은 그때만 무시(사용자 뒤로가기는 제출 중에도 그만두기). 테스트 `useKakaoCallback.test` "가입 요청 중 뒤로가기는 그만두기…".

**재현 테스트**: "두 번 빨리 누르기(같은 틱 — 다시 그리기 전) — 요청은 한 번" 묶음(`useGiftActions.test` 4 · `useGiftLanding.test` 2 · `useOrders.test` 2 · `useMyPage.test` 5 · `useSelfCheckIn.test` 1 · `useHostInvitation.test` 2 · `session.test` 로그아웃 1 — 모두 고치기 전 실패 확인) · `CheckoutForm.test.tsx` "빈 채로 [결제하기]를 누르면 첫 오류 칸…" · "개별 옵션(동일 적용 끔)에서도 첫 티켓의 첫 오류 칸으로…"(둘 다 고치기 전 실패 확인) · `ResponsiveOverlay.test.tsx` "모바일 시트에서 입력한 값이 폭이 PC로 바뀌어도 남는다" · `finish-login.test.ts` "가입 오버레이가 넣은 기록(ddOverlay)이 맨 위면…" · `useMyPage.test.tsx` "업로드 전 검사로 막힌 파일(형식 · 10MB)은 [다시 올리기] 없음…".

**결정**
- 🤖 Claude 판단 — 진행 중 가드는 `useRef`(#548과 같게). 성공하면 화면이 바뀌거나 이동하는 동작(선물 취소 · 반환 · 받기 · 거절, 초대 수락 · 거절, 탈퇴, 로그아웃)은 성공 뒤 풀지 않고, 실패면 풀어 다시 누를 수 있다. 버튼의 `pending`(모양)은 그대로 / 되돌리려면 각 훅의 `busy` · `running` · `sending` · `started` ref를 지운다.
- 🤖 Claude 판단 — 호스트 홈 [팔로우] 토글은 그대로 — 두 번 누름은 켜고 끔(뜻이 있는 두 요청)이고 mutation `scope`로 차례대로 가며 마지막 응답만 반영한다. 알림 읽음은 같은 요청이 두 번 가도 결과가 같다(멱등). 체크아웃 제출 · 가입은 이미 ref(`inflight`).
- 🤖 Claude 판단 — `useGiftActions.test` "DELETE 뒤 티켓 쿼리가…"가 가끔 실패(고치기 전 코드에서도) — `done`(`isSuccess`) 알림이 다음 틱이라 `waitFor`로 기다리게 했다(약하게 만든 것 아님).
- 🤖 Claude 판단 — 열린 오버레이는 폭이 바뀌어도 모양을 바꾸지 않는다(입력 보존 우선). 회전한 태블릿에서 시트가 가로로 넓게 보일 수 있다 / 되돌리려면 `ResponsiveOverlay`의 `held`를 지우고 `live`만 쓴다(입력이 다시 지워진다).
- 🤖 Claude 판단 — 관심 호스트 fixture의 가짜 호스트(31 · 32 · 40~61)는 호스트 저장소에 넣지 않았다 — 페이지 수를 채우는 줄이고, 넣으면 팔로우 상태를 두 저장소(`me.handlers` · `host.handlers`)가 같이 들어야 해 범위가 크다.
- 🤖 Claude 판단 — 환불 계좌 시트 빈 제출 포커스 · 닉네임 오류 남음 · QR 방향키 · 아카이빙 연도 주소는 문서 근거가 없어 고치지 않음(표 12 · 14 · 15 · 19).

**범위 밖**: dev "instant navigation" 경고(#20), `features/hosting`(이번 범위 아님 — 단, `ResponsiveOverlay` 고침은 호스팅 오버레이에도 닿는다).

## Design Sync 2026-12-20 — PC 로그인 · PC 공연결제 글자 · 태그선택 제목(`ds-web-misc-1220`, #558 · #559 · #560)

근거(지금 Ready — `figma_nodes.py ready gui`, 2026-12-20): `2402:37557` "[WEB] 로그인 화면" · `1999:2832` "[WEB] 공연결제" · `2170:3574` "예매하기 - 태그선택" 셋 다 READY_FOR_DEV.

- **#558 PC 로그인** — Figma 본문 `2402:37559`(342 폭 · 세로 · 간격 24 · 위아래 80 · 한가운데)와 모바일 `2386:24638`(간격 16 · 3:5)의 차이만. `LoginView.css.ts` PC: `content` 간격 `space[5]`(24), `main` 위아래 `space[9]`(PC 80) + `::before`/`::after` 1:1. 일러스트 170 · 안내 14/500 · 본문 위아래 16 · 버튼 294 · 45는 같음. ego-browser 1440: 일러스트 ↔ 안내 24 · 안내 ↔ 버튼 40(Figma 24 · 40), 1024 · 390도 봄(390은 그대로).
- **#559 PC 공연결제 글자** — REST로 프레임 글자 72개의 크기 · 굵기 · 글자 스타일을 뽑아 앱 1440 계산값과 줄마다 맞춤. 다른 것은 DS `list` `Hierarchy=third` 라벨뿐: Figma `Label/md` 500(인스턴스 덮어쓰기 없음 — 메인 컴포넌트 값, 모바일 `564:4156`도 같음) ↔ 코드 `InfoRow` third 라벨 `labelMdEmphasized` 700 → `labelMd`. 공용 `InfoRow`라 주문상세 · 셀프 체크인의 third 줄도 500(같은 DS 컴포넌트라 DS대로).
- **#560 태그선택 제목 18** — `2170:3574`의 카드 제목 = 코드 `ConcertCard` 18(Q274 기본안). 코드 그대로, 확인만.

**결정**
- 🤖 Claude 판단 — PC 로그인 "본문 한가운데"는 Figma 오토레이아웃(본문 프레임이 상단 바 아래 높이를 채우고 가운데 정렬)을 남는 높이 1:1로 옮김. 공지 바가 있으면 그 아래 본문 기준 / 되돌리려면 `LoginView.css.ts` PC `selectors` 줄을 지운다(모바일 3:5로 돌아감).
- 🤖 Claude 판단 — `InfoRow` third 라벨을 공용으로 바꿈(체크아웃만 덮어쓰지 않음) — Figma에서 바뀐 것이 DS 컴포넌트 값이라 다른 화면 Ready도 같이 500이 된다 / 되돌리려면 `InfoRow.css.ts` `label.third`.

**범위 밖**: 결제계좌 [복사] 10/600(Figma 글자 스타일 없음 — 코드 `labelXs` 11/400, design-system §5 그대로) · PC 공지 바 · 상단 바 검색 아이콘(셸) · 카카오 버튼 색(2026-11-16 결정대로).

## Design Sync 2026-12-20 — PC 마이페이지 — 알림함 · 주문내역 · 관심 호스트(`ds-web-mypage-1220` #574, #550~#557)

근거(지금 Ready — `figma_nodes.py ready gui`, 2026-12-20): `2394:1999` [WEB] 알림함 - 관객 - 카드 2열 · `2404:2142` (1024) · `2390:5365` [WEB] 주문내역 · `2404:2256` (1024) · `2390:33002` [WEB] 주문내역 - 상세내역 · `2404:2427` (1024) · `2405:2157` [WEB] 관심호스트 — 일곱 개 모두 READY_FOR_DEV. 옛 `2370:1673`([WEB] 알림함 한 열, #541)은 Ready 목록에서 빠짐(#550 "삭제").

- **공용 PC 틀**(`mypage.css` `widePage` · `cardGrid` · `cardRow` · `cardBox` · `detailPage`): Figma "본문(좌우 여백 최소 80/40)" — 위 40 · 좌우 40(1024~) → 80(1440~) · 최대 1280(공용 `Container`와 같은 그리드), 제목 `Heading/lg-emphasized` 24 → 24 → 정렬 → 24 → 카드 2열(사이 24 · 테두리 `surface/default-border` · 모서리 16). 간격 토큰 `space[7]`은 PC에서 48로 바뀌어(tokens `:root` 미디어) 그리드 값 40을 직접 씀.
- **#550 · #551 · #556 알림함** — 행 → 카드(안쪽 24 · 머리 ↔ 본문 8). 코드 주석 · QA 근거 `2370:1673` → `2394:1999` · `2404:2142`.
- **#552 · #555 주문내역** — 카드 안쪽 24 · 머리 ↔ 본문 16, 포스터 133×188 · 사이 24 · 글자 세로 가운데 · 이름 → 표 16, 표 `Heading/sm`(이름 700 · 값 500 `text/primary`), "금액" → "결제금액"(PC 칸만).
- **#553 · #554 주문상세** — 마운트 뒤 `useMediaQueries`로 두 열(결제 화면 PC `CheckoutForm`과 같은 틀 — 845fr | 411fr, 왼쪽 묶음 사이 32 · 줄 좌우 0 · 회색 띠 숨김, 오른쪽 붙는 열). 첫 줄 "주문일시", 요약 `OrderSummaryWide`(포스터 193×273 · `Title` 28 · 일자 "(토)" · 시간 · 티켓), 오른쪽 최종 결제정보 패널(제목 + 금액 줄, 총액 위 선 없음 + [💬] [주문취소 요청하기]) · 회색 예매취소 안내 패널. 모바일 하단 고정 바 · 요약 카드는 그대로. h1 "주문상세"는 PC 프레임에 없어 화면 읽기 전용.
- **#557 관심호스트** — 카드(안쪽 24 · 테두리 · 모서리 16) 2열, 카드 = 호스트 홈 링크(이미 #371), ♥ 자리 PC 안쪽 24 기준, 제목 "관심호스트".
- 세 목록 · 상세 모두 맨 위로(PC만 — 마운트 뒤, 모바일 `data-fab` 토스트 밀림 없게).

**결정**
- 🤖 Claude 판단 — 주문상세 PC 요약 표의 호스트 · 장소 · 끝 시각은 O-3에 없어 뺌(B104) / 되돌리려면 `OrderSummaryWide` `rows`에 줄을 더한다.
- 🤖 Claude 판단 — PC 요약에 상태 칩을 남김(프레임에 없음 — 승인 대기 주문은 티켓상태 줄이 없다) / 되돌리려면 칩 한 줄을 지운다.
- 🤖 Claude 판단 — [목록]은 PC 프레임에도 없어 왼쪽 열 맨 아래(Q176 그대로).
- 🤖 Claude 판단 — 오른쪽 열은 결제 화면처럼 상단 바 아래에 붙는다(sticky — GUI는 정지 화면).
- 🤖 Claude 판단 — 읽은 알림 카드 글자색: Figma 불투명도 40%(≈ #A1A19F) 대신 모바일과 같은 토큰 `interaction/inactive`(#B8B7B3).
- 🤖 Claude 판단 — 관심호스트는 1024 프레임이 없어 1440과 같은 틀(여백만 40).

**Figma 코멘트**: `2390:33010`(`2053849945`) "[개발 · 디자인 없음] PC 주문 상세 — 공연 요약"(호스트 · 장소 · 끝 시각 · 상태 칩 · [목록]).

**검사**: typecheck · lint · `vitest related`(34) · `pnpm qa notifications`(16 — NOTI-PC-1440/1024 새로) · `pnpm qa mypage`(44 — MY-21/22-1440·1024 · MY-23 새로, MY-4 · MY-6 · MY-14는 PC 구조에 맞춰 선택자만 고침) · e2e `mypage` · `notifications` · `a11y` 147 통과.

**범위 밖**: 주문내역 칩 없는 카드의 머리 줄 높이(칩 22 ↔ 날짜 17 — 모바일과 같음) · 결제정보 머리 줄 "아래 입금자명으로 입금해주세요"(옛 결정으로 뺌 — #553 PC에는 있음) · 옵션 상자 PC 안쪽 12(`2390:33039` — 결제 화면과 같은 값, 이번 이슈 변경 아님).

## Design Sync 2026-12-20 오후 — 관객 — 무료 결제 · 선물 취소 문구 · 햄버거바 · 주문 취소 불가(`ds-audience-1220b`, #561~#565)

근거(지금 Ready — `figma_nodes.py ready gui`, 2026-12-20): `2301:45615` [WEB] 공연결제 - 무료티켓 · `2301:72564` 티켓 - 선물취소 완료 · `2386:24102` 햄버거바 - 비로그인 · `1047:19428` 햄버거바 - 로그인 · `2420:5508` 주문내역 - 상세내역(주문취소 불가) — 다섯 개 모두 READY_FOR_DEV(#565는 "신규 화면" 라벨이지만 노드가 Ready라 구현).

- **#561 무료 결제** — GUI CTA가 [결제하기] → [신청하기]. 코드는 원래 `ctaLabel`이 [신청하기](2026-12-13 🤖 판단 · Figma 코멘트의 답) — 주석 · QA 근거만 고침.
- **#562 선물 취소 완료** — 설명 "선물 링크는 만료되고, 티켓은 내 티켓으로 돌아와요."(GUI 원문, #521 🤖 문구 대체). `GIFT_CANCELED_DESCRIPTION` 하나라 티켓탭 · 선물 랜딩이 같이 바뀐다.
- **#563 · #564 햄버거바** — 공지 줄이 두 프레임 모두 "공지사항" + DS `ic_update` filled(map: `1047:32324` · `2386:24165`). 로그인/비로그인 표(`DRAWER_NOTICES`)를 없애고 하나로(#545 🤖 판단의 답).
- **#565 주문취소 불가** — `cancelUnavailable(order)`(model): `canCancel=false` · 공연 있음 · 상태 승인 대기/승인. 그때 [💬](아이콘만) + DS Button Secondary Large **Disabled** [주문취소 요청하기](`2420:5581`) — 모바일 하단 고정 바 · PC 최종 결제정보 패널 같은 줄. 권한 판정은 그대로 서버 `canCancel`(누를 수 없다).

**결정**
- 🤖 Claude 판단 — 비활성 버튼은 "진행 중(승인 대기 · 승인완료) 주문"에만. Ready는 승인완료 한 장이라 취소 · 거절 · 환불 주문은 전처럼 [💬 호스트 문의] 한 줄 전체 폭 / 되돌리려면 `cancelUnavailable` 조건만 바꾼다. → **2026-12-27 디자이너 답("이미 취소된 주문도 그냥 비활성화 버튼으로 해서 동일하게 보여주기")으로 모든 주문이 같은 줄.** `cancelUnavailable`은 없어지고 예매취소 안내 조건만 `showsCancelNotice`로 남았다(🤖 이미 취소 · 거절 · 환불된 주문에는 취소 기한 안내를 두지 않음).
- 🤖 Claude 판단 — 선물 안내(`giftNotice`)가 뜨는 주문도 같은 비활성 버튼을 같이 보인다(안내 + 비활성 버튼).

**Figma 코멘트**: `2420:5581`(`2053855567`) "[개발 · 디자인 없음] 주문취소 불가 — 어떤 주문에 비활성 버튼을 보일지".

**검사**: typecheck · lint · vitest(5 피처 551) · `pnpm qa shell`(19) · `mypage`(44) · `tickets`(23) · `gift`(14) · `checkout`(36) · e2e `shell` · `shell-activity` · `mypage` · `gift-landing` · `tickets` · `checkout` 통과. CHK-6 PC 선택자 `결제정보`가 #574의 "최종 결제정보" 패널과 겹쳐 `exact` 붙임(앞 PR에서 생긴 실패).

**범위 밖**: #565 프레임의 예매취소 안내 블록(취소 불가 주문에도 보임 — 지금은 `cancel.kind !== 'none'`일 때만) · 요약 카드 호스트 · 장소 줄(B100) · 드로어 AD 칸(Q4 · Q131).

## Design Sync 2026-12-20 오후 — 호스트 설정 · 호스트 삭제 불가 · 멤버 토스트 · PC 호스트 줄 · 티켓 수정(`ds-hosting-1220b`, #566 · #567 · #568 · #569 · #570)

근거(지금 Ready — `figma_nodes.py ready gui --contains`, GUI 판 `2435037519588294848`, 2026-12-20): 노드 11개 모두 READY_FOR_DEV.

- **#566 업로드 중 [기본 이미지로]** — `1524:13269`의 버튼은 #EEEEED · 글자 #B8B7B3 · 테두리 없음. 코드(`HostImageField` — 업로드 중 `disabled`, DS Button 비활성)가 이미 같음(ego-browser 계산값으로 확인). 코드 그대로.
- **#567 호스트 삭제 불가** — `2429:15910`(모바일) · `2429:16009`(PC): [호스트 삭제하기] 16/700 #B8B7B3 + 아래 4에 "등록한 공연이 있는 호스트는 삭제할 수 없어요." 12/500 #B8B7B3. 문구 · 버튼 회색은 이미 같았고, 사유 글자 `labelMd`(14) → `labelSm`(12) · 간격 8 → 4.
- **#568 멤버 토스트 358** — `1422:1164` · `1422:1419`의 `Toast popup`이 342 → 358(x 16). 멤버 화면의 `ToastNarrowArea`를 빼 DS 358 · 모바일 좌우 16. 공용 `Toast`는 그대로(좁은 토스트는 호스트 홈 `1522:35609`만 — 주석 · 스토리 · design-system §3 갱신).
- **#569 PC 호스트 줄** — `2332:3526`(List 960×76, `tag_v2` x 1153~1200) · 검색 열림 `2332:3721`. 지금 코드(#520 🤖 "960 끝")와 같음 — ego-browser 1440에서 행 x 240 · 폭 960 · 높이 76 · 칩 1151~1200. 주석 근거만 바꿈.
- **#570 티켓 수정(와이어 → GUI)** — `2448:9394` · `2448:9708` · `2448:9984` · `2448:10424`. 새 티켓 폼 재사용은 그대로, 판매 발생(L `locks.locked`)일 때: 안내 문구(모바일 `2448:9981`) · 잠긴 칸 비활성 모양(`TicketFormSections.css.ts` `lockedInput` — 읽기 전용은 유지해 값을 읽을 수 있게) · 잠긴 묶음 제목 · 안내 40%(`FormSection` `dimmed` — Figma 글자 opacity 0.4) · 라디오 글자 회색(막힌 `Radio`에 `disabled`) · 관리자 승인 제목도 흐림(`ToggleSection` `dimmed`). 이미 두둥인 티켓의 수정에 환불 의무 동의 칸(`2448:9513`)을 체크된 채 잠가 보이고, 판매 발생이면 제목 · 안내 글 40%.

**결정**
- 🤖 Claude 판단 — #568은 멤버 화면 전체를 358로 — 화면에 토스트 자리가 하나라 프레임별로 나눌 수 없다. 아직 342로 그려진 멤버 Ready(`1422:1719` · `1452:56710` · `1476:8144` · PC `1496:12051` · `1496:10576`)도 358이 된다. Figma 답글(`2036097775`) / 되돌리려면 `HostMembersView`에 `<ToastNarrowArea />`를 다시 둔다.
- 🤖 Claude 판단 — #570 안내 문구는 모바일 프레임 것 하나 — PC `2448:10795` "판매가 시작돼서 옵션 이름과 설명만 바꿀 수 있어요."는 옵션 화면 문구라 티켓에 맞지 않는다. Figma 코멘트 `2053855156` / 되돌리려면 `TicketFormView` 안내 문구.
- 🤖 Claude 판단 — #570 이미 두둥인 티켓의 수정에서 동의 칸은 체크된 채 비활성 — 서버가 이 저장에 동의를 받지 않고(`needsRefundObligation` false, 본문에 싣지 않음) 끄고 켜도 뜻이 없다. Figma 기본 수정 프레임은 검정 체크(누를 수 있는 모양)라 체크 색만 다르다. Figma 코멘트 `2053855159` / 되돌리려면 `TicketFormView`의 `agreedBefore` 묶음을 지운다(옛처럼 안 보임).
- 🤖 Claude 판단 — 잠긴 칸은 `readOnly`를 유지하고 모양만 비활성(`disabled`로 바꾸면 포커스 · 값 읽기가 안 된다, e2e도 `readonly`를 본다) / 되돌리려면 `lockedInput` 클래스를 뺀다.

**범위 밖**: 관리자 승인 토글 30%(Figma 인스턴스 opacity 0.3 — 새 티켓 만들기 Ready `767:46639` · `821:25584`에도 있던 것, 코드는 DS 비활성 색 그대로) · Figma 판매 발생 프레임은 무제한이라 판매 수량 라디오가 막혀 있음(코드는 L 규칙대로 수량 지정이면 무제한으로 바꿀 수 있어 열려 있다).


## 사용자 요청 2026-12-20 — 공연 상세 이어지는 섹션 · scroll-spy 탭 · 판매정보 고정 마지막 탭(`event-detail-scrollspy`, #580)

사용자 요청(원문 요지): 공연 상세 탭들을 별개 탭이 아니라 상세에 이어지는 섹션으로 — 스크롤하면 공연소개 → 예매안내처럼 탭이 바뀌고, 탭을 누르면 그 자리로 이동. 판매정보도 하나의 탭으로, 수정 · 삭제 불가 · 항상 마지막. **사용자 결정**이라 Figma(탭 패널)와 달라도 이 결정이 이긴다.

- **관객 공연 상세**(`EventDetailView`) — `Tabs`/`TabPanel` → 모든 섹션을 `<section id aria-label tabIndex=-1>`으로 차례로 + 마지막 판매정보. 탭 줄은 `TabNav`(새 `src/ui/components/Tabs/TabNav.tsx` — `nav` + `ul` 링크, `aria-current="true"` + `data-state="active"`로 `tab` 레시피 재사용, 지금 탭이 탭 줄 안에서 가로로 보이게). 붙는 자리(sticky)는 그대로(섹션 묶음 안 — 묶음이 끝나면 같이 올라간다).
- **scroll-spy**(`src/ui/hooks/useScrollSpy.ts`) — IntersectionObserver 하나, `rootMargin: -(탭 줄 아래 + 1)px 0 -50% 0`. 띠에 걸친 섹션 중 문서 순서 첫 번째 · 틈이면 앞의 값 · 스크롤한 뒤 바닥 4px 안이면 마지막. `offset`은 `useStickyOffset`(탭 줄 CSS `top` + 높이, 마운트 뒤 · ResizeObserver · resize). 누르면 바로 고르고 `scrollIntoView({behavior: smooth | 움직임 줄이기면 auto})` + 섹션 포커스, `scrollend`(없으면 1초)까지 관찰 결과 무시 — 끝난 뒤 다시 계산하지 않아 바닥 근처 짧은 섹션을 눌러도 마지막으로 튀지 않는다. 단위 테스트 8(IO 흉내).
- **판매정보** — `SaleInfo`를 `features/shared/sale-info/SaleInfoContent`로 옮김(호스팅도 쓰므로). Accordion · 바깥 section만 빼고 **문구 · 굵게 · 링크는 한 글자도 그대로**(옮기기 전후 diff로 확인). `AGREEMENT_VERSION` 그대로(동의 문구 아님). 표시 의무: 접힌 행 → 늘 펼친 섹션 + 탭에서 바로 가는 링크라 노출이 늘었다(약관 제19조②③ · 제27조 · 제29조 표시 약속을 해치지 않음).
- **호스팅 상세 정보**(`hosting/event/EventDetailView`) — 탭 줄 끝 고정 `Tab value="fixed-sale-info"`(메뉴 · `aria-haspopup` 없음 → 이름 바꾸기 · 삭제 불가, 섹션 목록 밖이라 순서 · 저장 · `canAddSection` 한도 밖). 패널은 안내 한 줄 + 회색 상자 안 `SaleInfoContent`. [미리보기]에도 마지막 탭.

**결정**
- 🤖 Claude 판단 — URL 해시를 쓰지 않는다(링크 `href="#…"`는 스크립트 전 대비, 누르면 `preventDefault`) / 되돌리려면 `scrollTo`에서 `history.replaceState`.
- 🤖 Claude 판단 — 섹션 머리(h2)를 PC에도 보인다(이어 그리면 경계가 필요 — PC GUI `1989:28100`에는 없음) / 되돌리려면 머리에 `mobileOnly`.
- 🤖 Claude 판단 — 섹션 사이 24 · 탭 누른 뒤 섹션 머리를 탭 줄 바로 아래(0)에.
- 🤖 Claude 판단 — 호스팅 고정 탭에 자물쇠 아이콘을 두지 않는다(DS 아이콘에 없음) — 안내 문구 "판매정보는 두둥이 모든 공연 상세의 마지막 탭에 넣는 안내예요. 이름을 바꾸거나 수정 · 삭제할 수 없어요." / 되돌리려면 `SALE_INFO_NOTE`.
- 🤖 Claude 판단 — 섹션 포커스 테두리는 그리지 않는다(섹션 전체가 테두리면 시끄럽다 — 포커스 이동은 읽기 위치용).

**Figma 코멘트**: `759:13060`(`2053860477`) "[개발 · 사용자 요청으로 바꿈] 공연 상세 탭 → 이어지는 섹션" · `767:40044`(`2053860478`) "[개발 · 사용자 요청으로 바꿈] 상세 정보 — 고정 "판매정보" 탭".

**검사**: typecheck · eslint(바꾼 파일) · vitest(관련 + 새 `useScrollSpy` 8 · `SaleInfo` 1 · 상세 2) · e2e `event-detail` · `hosting-event` · `legal` · `a11y` · `a11y-keyboard`(새 — Tab으로 [판매정보] → Enter → 섹션 포커스) · QA `event-detail`(21) · `hosting-event`(34) 통과. ego-browser 390 · 1440(관객 · 호스팅).

## 상단 공지 배너 — 헤더 아래 고정(`notice-banner-sticky`, 사용자 요청 2026-12-20)

요청(원문): "상단 공지 바 있잖아. 그게 있을땐 그거도 스크롤 영역에 포함 안되게 상단고정으로 넣어줄수있어??" — 사용자 결정.

- **배너**(`NoticeBannerView`): 흐름 안 → `position: fixed`, `top: var(--shell-bar-space)`(모바일 64 · PC 58) · z-index `header` · 오른쪽 끝은 바처럼 오버레이 스크롤바 여백만큼 뺀다. sticky가 아닌 fixed는 바와 같은 이유(이슈 #95 고무줄 오버스크롤). 흐름 안에는 배너 자리(`slot`, `min-height: var(--notice-banner-h)`)를 늘 그린다 — 서버 HTML에도 있고 처음엔 높이 0, 배너는 지금처럼 마운트 뒤 끼어든다(본문이 한 번 밀리는 것은 전과 같다).
- **배너 높이 변수**: 배너가 그려지는 동안 `ResizeObserver`로 잰 높이를 `html` 인라인 `--notice-banner-measured`에 걸고, 닫히거나 사라지면 뗀다. 전역 CSS가 `html { --notice-banner-h: var(--notice-banner-measured, 0px) }` — 모바일 몰입 화면(`SHELL_IMMERSIVE_ATTR` — 호스트 홈 · 호스트 설정 · 멤버 · 호스트/공연 만들기 · 초대 수락)에서는 0으로 덮고 배너도 `static`(흐름 안 맨 위 — 전과 같음).
- **이 값을 쓰는 곳**: 문서 `scroll-padding-top`(global.css) · 공연 상세 탭 줄(모바일 · PC) · 모바일 포스터 · PC 예매 패널(`top` · `maxHeight`) · 호스팅 공연 사이드바(`top` · `maxHeight`) · 체크아웃 · 주문상세 PC 오른쪽 열 · `useStickyOffset`(문서 `style`이 바뀌면 다시 잰다 — 탭 누르기 위치 · scroll-spy 띠). 헬퍼 `belowBars()` · `NOTICE_BANNER_HEIGHT`(`src/ui/theme/bars.ts`). `FULL_SCREEN_MIN_HEIGHT`도 배너 자리만큼 뺀다.
- **빼는 것**(🤖): 아래에 붙는 sticky(공연 상세 모바일 dock · 호스트 설정 · 호스트/공연 만들기 · 티켓 폼 · 편집 하단 바 — `bottom: 0`)는 해당 없음. 시트 · 모달 안은 문서 스크롤과 무관. 호스트 홈 모바일 상단 바(`HostHomeTopBar` 관찰 `rootMargin`)는 몰입 화면이라 변수 0과 같다.
- **닫기 기록**: `dd:noticeBannerDismissed`(공지 id별, `banner-dismissal.ts`) 그대로 — 한 번 닫은 공지는 새로고침해도 다시 뜨지 않는다(vitest · e2e로 확인).
- **테스트**: vitest — 배너 뷰가 높이 변수를 걸고 닫으면 떼고, 새로 그려도 닫은 공지 안 뜸(`useNotice.test.tsx`) · `useStickyOffset`가 문서 변수 변화로 다시 잼(`useScrollSpy.test.tsx`). e2e — `shell.spec.ts` "공지 배너 — 헤더 아래 고정"(관객 `/` · 호스팅 `/hosting` × 390 · 1440: 바로 아래 · 스크롤 뒤에도 · 본문 안 가림 · 닫으면 0 · 새로고침 뒤 없음), `event-detail.spec.ts` 섹션 탭(배너가 있을 때 탭 줄이 배너 바로 아래 · 섹션 머리 ↔ 탭 줄 간격 0). QA `shell` SHELL-9 · `event-detail` EVT-1 기대값에 배너 높이를 더함.
- **vanilla-extract 함정**: `NoticeBannerView.css.ts`에서 `bar` 뒤에 `:has(…) &` 선택자(`globalStyle` · `selectors` 둘 다)를 두면 vitest에서 "Styles were unable to be assigned to a file"로 깨졌다 — 몰입 화면 규칙은 `global.css.ts`의 `html:has(…) [data-notice-banner]`로 옮겼다.

**결정**
- 🤖 Claude 판단 — 모바일 몰입 화면(셸 로고 헤더 없이 화면이 자기 머리를 그림)은 배너를 고정하지 않는다 — 고정하면 화면 머리(← · ⚙ 원형 버튼 · 자체 헤더 줄)를 가린다. 전처럼 흐름 안 맨 위에서 스크롤과 같이 올라간다 / 되돌리려면 `global.css.ts`의 `NOTICE_BANNER_ATTR` 규칙과 변수 0 덮기를 지운다.
- 🤖 Claude 판단 — 배너는 sticky가 아닌 fixed + 흐름 안 자리 — 상단 바와 같은 오버스크롤 이유(#95). 자리 높이는 잰 값(변수)이라 배너가 끼어들 때 한 번, 닫을 때 한 번만 밀린다 / 되돌리려면 `bar`를 `position: sticky`로 두고 `slot`을 뺀다.

## 스테이징 시나리오 — 어드민 세션 · 회원 바꾸기 · 전체 사이클 · 스킬(`staging-scenario`, 사용자 요청 2026-12-21)

요청: 스테이징 실제 백엔드에서 테스트 회원 계정을 바꿔 가며 전체 사이클을 돌리고 단계별 스크린샷 리포트를 만든다. 이어 "(API)로 처리한 단계를 모두 화면(UI 클릭 · 입력)으로" — 사용자 결정.

- **어드민 세션**(`staging/login.mjs`, `pnpm staging:login`): 어드민(`/internal-admin`)에는 자기 로그인 폼이 없고 메인 사이트 쿠키(`accessToken` · `refreshToken`)를 쓴다(번들에서 확인). 그래서 사람이 창에서 카카오로 로그인하면 dudoong.com 쿠키만 `.auth/staging-admin.json`(gitignore, 0600)에 저장하고 `/internal-api/v1/auth/me` → 사용자 목록으로 확인한다. 저장한 어드민 세션으로 메인 사이트를 열지 않는다(재발급하면 리프레시 토큰이 바뀐다).
- **회원 바꾸기**(`staging/as-member.ts` `asMember`): 회원마다 새 컨텍스트를 어드민 세션으로 열고 `/internal-admin/users/{n}` → [이 회원으로 로그인] → [로그인] — 그 컨텍스트 쿠키가 회원 것으로 바뀐다. 85~144번 밖이거나 스테이징이 아니면 던진다(`staging/guard.ts`, vitest 23개). 끝나면 `POST /api/v1/auth/logout`.
- **러너**(`staging/run.mjs` · `staging/playwright.config.ts` · `staging/scenario.ts`): `pnpm staging:scenario <이름|all>` — 세션 없으면 "로그인 필요 …", `/healthz` 실패면 "스테이징 꺼짐 …"으로 멈춘다. 단계는 실패해도 이어 가고 `needs`가 빠진 단계는 건너뜀. 리포트는 qa 리포터 그대로(`qa/reports/staging/<이름>/latest`) — 스테이징 종류는 "가짜 응답 n개"를 빼고, `QA_MERGE_FROM`으로 지난 리포트에 ego 결과만 합친다. 스크린샷은 계좌번호 · 입금자명 · 예금주 · 긴 숫자 줄을 가린다.
- **full-cycle 32단계 모두 화면 조작**: 포스터 `setInputFiles` · 주소는 실제 카카오 우편번호 iframe(`postcode.map.kakao.com` 프레임 `#region_name` → Enter → 첫 결과) · 상세 본문 tiptap 입력 · 선물(입장 QR 층 [선물하기] → 유의사항 → 링크) · 반환([선물 반환] → [선물 돌려주기]) · 회수([티켓 페이지로] → [선물 취소] → [선물 취소하기]) · 주문취소 시트(은행 · 예금주 · 계좌) · 환불 완료 확인 창 · 공연 취소 창(사유 · 확인 체크) · 준비중이면 공연 메뉴 삭제 · 호스트 삭제. API는 확인용 읽기(알림 · 내 티켓 · 공연 상태)만.
- **ego-browser 회원 세션**(`staging/ego-session.mjs`, `pnpm staging:ego <역할|번호> [경로]`): ego는 CDP 쿠키 읽기를 막고(`Reading cookies is not allowed`) 쓰기(`Network.setCookie`)는 허용한다 — 헤드리스로 받은 회원 쿠키를 0600 임시 파일로 넘겨 ego에 넣고 바로 지운다. `--logout`으로 서버 로그아웃 + 쿠키 삭제. ego 프로필의 스테이징 로그인은 덮어써진다.
- **`--keep` · `cleanup`**: ego 확인은 살아 있는 데이터가 필요해 `--keep`으로 정리 단계를 미루고(건너뜀), 끝나면 `pnpm staging:scenario cleanup`이 latest `run-data.json`의 공연을 A가 화면으로 취소한다(`all`에서는 뺀다).
- **비밀 값 가리기**(`redactSecrets`, vitest 3개): Playwright 요청 오류의 호출 기록에 `cookie: accessToken=…` 헤더가 그대로 찍힌다(01:00 실행 리포트 하나 · `staging:login --check` 시간 초과 출력에서 봄 — 그 리포트는 지움, 커밋 · 디스코드에는 없음). 단계 오류 · 메모 · qa 리포터 · `login.mjs` · `ego-session.mjs`의 오류 출력을 모두 거친다.
- **스킬** `staging-scenario` · CLAUDE.md 명령 한 줄 · README 스킬 줄.

**발견(스테이징 실행 2026-12-21 01:05~02:31, 13회 — 마지막 02:31 `--keep` 31통과 · 정리 미룸 → cleanup 통과, ego 5항목 중 4 통과 · 1 사람 확인 필요)**

| # | 어디 | 무엇 | 근거 |
|---|---|---|---|
| 1 | 스테이징(백엔드 · 인프라) | 몇 분마다 API가 10~30초 멈춘다 — 시나리오 없이 바깥 curl `GET /api/v2/events`도 7~20초(평소 0.1초) | 리포트 "5초 넘은 API" · 지연 측정 |
| 2 | 프론트 | 변경 요청이 10초 타임아웃(`REQUEST_TIMEOUT_MS`)에 끊기면 화면은 실패인데 서버엔 반영된 적이 여러 번 — 초대 수락(HI-3, 5회 중 3회 · B가 매니저가 됨) · 선물받기 · 호스트 만들기(끊긴 POST로 호스트 91이 생김, 지움). 사람이 다시 누르면 중복 · "이미 처리됨"이 된다 — 끊긴 변경 뒤 최신 상태 다시 읽기는 아직 없다(확인 거리, 이 PR에서 안 고침) | 리포트 `ERR_ABORTED` · `me/hosts` |
| 3 | 백엔드 | 실행 중 A 세션이 한 번 401(`AUTH_401_2`)로 끊김 — 토큰 수명은 6일이라 만료가 아님(멈춤 중 재발급 실패 추정) | 01:17 실행 31 · 32단계 |
| 4 | 백엔드 | 초대 수락(HI-3)이 유독 자주 10초를 넘김 — 6회 중 4회(다른 변경은 대부분 0.1~0.5초) | 02:25 실행 10단계 |
| 5 | 프론트 · 백엔드 | 공연 취소(E-11)가 12.1초 걸린 회차에 "남은 주문 1 · 실패 1" + 확인 창이 불러오는 중으로 남음(뒤 화면은 이미 "취소된 공연") — 다른 회차는 0.1초 · 남은 0 · 창 닫힘. 이제 창이 닫히는지도 본다 | 02:25 실행 32단계 |
| 6 | 프론트(확인 거리) | ego: 선물받기 뒤 /tickets가 받은 티켓이 아니라 첫 카드를 보여 줌 · 토스트 없음 / C 선물 시트 첫 화면에서 [티켓 선물하기]가 아래로 잘려 보임(올라오는 중 캡처일 수 있음) | ego ④ |

**결정**
- 🤖 Claude 판단 — 다시 해도 같은 단계(화면 열기 · 확인 · 같은 값 저장)만 `retry`(끊김이면 15초 뒤 한 번 더), 만들기 · 보내기는 다시 하지 않고 서버 상태를 읽어 뒤 단계만 잇는다(중복 생성 방지) / 되돌리려면 `StagingStepOptions.retry`를 뺀다.
- 🤖 Claude 판단 — 시트가 있는 단계는 전체 페이지 캡처를 쓰지 않는다(고정 헤더 · 시트가 밀려 가림 상자가 어긋남) / 되돌리려면 `fullPage: true`.
- 🤖 Claude 판단 — ego 세션은 쿠키 쓰기로 넣는다(어드민 "이 회원으로 로그인"을 ego 안에서 누르면 사람의 어드민 로그인이 회원으로 바뀐다) / 되돌리려면 `staging/ego-session.mjs`를 지운다.

## 백엔드 2.5.28 반영 — 관객 (`be-2528-audience`, 2026-12-23)

사용자 결정 2026-12-23: 백엔드 답 이슈를 관객 · 호스팅 두 세션으로. 이 절은 관객(#575 · #578 · #581 4 · 5번 · #582 3번 · #573).

| 이슈 | 한 것 | 지운 대체 동작 |
|---|---|---|
| #575 | 주문내역 카드 호스트 · 장소 줄 / 주문상세 요약 표 다섯 줄(`model/order-facts.ts`) — 끝 시각 · 진행 시간, PC [호스트홈으로] · [지도보기] | 빼 둔 줄 · 주문상세 전용 시간 범위 함수(→ `scheduleTimeRange`) |
| #578 | GN-1 `box` · `sort`, 창별 안 읽은 수, `{readAll, box}`, O-2 `sort`, `FOLLOWED_HOST_EVENT_OPENED`(♥ · 공연 상세로) | `type`으로 창 나누기 · 불러온 알림 id 100개씩 읽음 · 불러온 행으로 점 판정 · "오래된순" 비활성 2곳 |
| #581 | 관심 호스트 이름순 / 발급 티켓 상세 "수락 일시"(GUI `1182:10284` · `1182:10899`) | — |
| #582 | 선물 랜딩 `ENTERED` "이미 입장 처리된 티켓이라 선물이 취소되었어요." | — |
| #573 | `utils/kakao-map.ts` `kakaoMapLinks` — 공연 상세 · 체크아웃 · 주문상세가 같이 씀. 좌표 `link/map` · `link/to`, 없으면 `link/search`, 장소 없으면 숨김 | 주소 검색 전용 `place-map.ts` |

- `startAt`으로 D-day를 직접 계산하는 관객 화면은 없다 — 관심 호스트는 서버 `dDay`, `ddayOf`는 쓰는 화면이 없음. 그래서 `canceledAt`으로 숨길 곳도 없다.
- PN-3 응답 수는 전체라 창별 수는 앞선 GN-2에서 계산한다(`countsAfterRead`). 앞선 수나 창을 모르면 GN-2를 다시 읽는다.
- 창 · 정렬을 바꾸면 조회 키가 바뀌므로 `useDeferredValue`로 앞 목록과 도구 줄을 둔 채 읽는다.
- 함정(PR #587 리뷰): Next는 `replaceState` 뒤의 `useSearchParams`를 트랜지션으로 준다 — 그 안에서는 `useDeferredValue`가 미루지 않아 새 창을 읽는 동안 탭이 앞 창에 멈췄다. 누른 창을 상태로 바로 들고 주소 변화를 따르게 했다(`useInboxTab`). 훅 테스트의 `useSearchParams` 흉내도 트랜지션으로 바꿨다.

**결정**
- 🤖 Claude 판단 — [길찾기]는 공연 상세만, 좌표가 있을 때만(Q320) / 되돌리려면 `EventDetailView`의 `directions` 링크를 뺀다.
- 🤖 Claude 판단 — 주문상세 [호스트홈으로] · [지도보기]는 PC만(모바일 Ready에 없음, 체크아웃과 같게) · 상태 칩은 유지(Q321) / 되돌리려면 `OrderSummary`.
- 🤖 Claude 판단 — 이름순은 정렬 메뉴 맨 아래(annotation 순서) / 되돌리려면 `FOLLOWING_SORT_OPTIONS`.
- 🤖 Claude 판단 — `ENTERED` 문구 / 되돌리려면 `gift-landing-state.ts`.

**남은 것**: 스테이징 실제 응답으로 화면 확인(2026-12-23 스테이징이 응답하지 않아 못 함). `e2e/a11y.spec.ts` "티켓 수정" 색 대비 실패 2건은 `main`에서 이미 나던 것(#577 잠긴 칸 — 이 작업과 무관).

---

## 백엔드 2.5.28 반영 — 호스팅(2026-12-23, `be-2528-hosting`, #579 #581 #582 #584)

**한 것**
- **티켓 옵션(#579)**: 공연 단위 풀 O-1~O-5를 모두 걷어 내고 티켓 단위 O-6(추가) · O-7(수정) · O-8(삭제)만 쓴다. `api/option/queries.ts`(O-1)를 지웠고, 상세는 T-1 `options[].description`에서 읽는다. "만들어졌지만 붙이지 못했어요" [다시 붙이기]는 O-6이 전부 아니면 전무라 없앴다. O-7 뒤에는 T-1을 다시 읽는다.
- **호스트 공연 목록(#581 1번)**: 프론트 재정렬 코드는 원래 없었다(B85 답을 기다리던 자리) — mock과 문서를 서버 순서로 맞추고 지난 공연 카드에 흐림 + "공연종료"를 더했다(SA-A1을 여기서 끝냄).
- **공연 취소 결과(#581 2번)**: 결과 줄을 E-11 응답이 아니라 GE-3 `cancelResult`로 그린다 — 새로고침 · 다른 멤버도 같은 수. 환불 요청 수도 근사(`canceled`)가 아니라 서버 값(`refundRequested`). 취소 직후 "처리하지 못한 주문이 있을 수 있어요"가 잠깐 보이던 것도 고쳤다.
- **초대(#581 3번)**: `HOST_400_18`은 연결하지 않는다. 닉네임 null → 이메일은 이미 돼 있었다(`invitation-rules.ts`).
- **선물 대기 입장(#582 1번)**: 호스트 QR · 번호 입장의 선물 대기 카드를 없앴다. 셀프 체크인은 그대로. 예매자 관리의 [입장 처리]도 열었다.
- **태그(#584 1 · 2번)**: 태그 이름 · id를 적어 둔 코드는 없음(mock · 테스트만).

**결정**
- 🤖 Claude 판단 — 예시 질문 3개(Q322) / 되돌리려면 `example-options.ts`.
- 🤖 Claude 판단 — 선물 대기 티켓의 [입장 처리]를 연다(Q323 — GUI는 비활성). 선물 취소는 되돌릴 수 없어 확인 창을 먼저 연다(코드 리뷰) / 되돌리려면 `IssuedTicketsTab` · `IssuedTicketDetailOverlay`.
- 🤖 Claude 판단 — 상세 [옵션 삭제]를 카드 ✕와 한 동작으로. 옛 문구 "이 옵션이 붙은 모든 티켓에서 빠지고…"는 사실이 아니게 되어 뺐다.
- 🤖 Claude 판단 — 지난 공연 카드 모양은 공연 리스트(`939:34039`)를 따른다(호스트 홈 디자인 없음, Q291).

**남은 것**
- (끝) mock의 선물 취소 이유 `ENTERED` 타입 단언은 `be-2528-audience`(#587)가 값을 더하면서 뺐다.
- ~~`e2e/a11y.spec.ts` "티켓 수정"의 색 대비 실패(잠긴 칸 40% — #577 디자인)~~ → 아래 "main CI 살리기"에서 고침.

## main CI 살리기 — 이미지 빌드 · a11y 잠긴 칸(2026-12-23, `fix-main-ci-1223`, #589)

**원인과 처리**
- **이미지 빌드**(#586부터 실패 → 스테이징 배포 막힘): `staging/scenario.ts`가 `../qa/scenario`를 import하는데 `.dockerignore`는 `qa`만 뺐다. `staging` · `.auth`(어드민 세션 — 이미지 레이어에 들어가면 안 된다)를 뺐다. `tsconfig`는 나누지 않았다 — 로컬 `pnpm typecheck`는 전처럼 `staging`까지 본다.
- **a11y "티켓 수정"**(#577부터): 잠긴 칸 40%는 그대로 두고 비활성임을 드러냈다. `FormSection`은 흐리면 `role="group"` + `aria-disabled`. `ToggleSection`은 ⓘ가 눌리므로 칸 전체가 아니라 제목 `aria-labelledby` · 안내 `aria-describedby`로 토글에 묶었다. 은행 목록을 못 불러와 [다시 불러오기]가 있는 동안은 계좌 묶음을 비활성으로 알리지 않는다.
- **a11y 스펙 예외 하나**: axe는 `aria-describedby`를 보지 않아, 잠긴 토글 칸(`data-locked`)의 안내 글만 대비에서 뺀다("관리자 승인 여부" 한 줄). 버튼이 막힌 사유 같은 글은 빼지 않는다.
- **가끔 실패하던 것 둘**: ① `mypage.spec` 아카이빙 포스터 — 4바이트짜리 가짜 JPEG라 디코딩 실패 뒤 자리표시로 바뀌었다. 1×1 진짜 JPEG로(20회 연속 통과). ② `a11y.spec` 기본 정보 30초 초과(50634059707) — 바깥 `dapi.kakao.com` 응답이 멈춰 `networkidle`에 닿지 못했다. 이 스펙에서는 부르지 않는다.

**재발 방지**: PR gate에 `changes` → `image`(Dockerfile `builder`까지, 문서만 바뀌면 건너뜀) · `a11y`(화면 코드가 바뀐 PR만). `check`와 나란히 돈다.

**결정**
- 🤖 Claude 판단 — PR에서도 a11y e2e를 돌린다(2026-11-01 "e2e는 main push에서만"에서 이 스펙만 예외) / 되돌리려면 `pr-gate.yml`의 `a11y` job을 지운다.
- 🤖 Claude 판단 — 잠긴 토글 칸의 안내 글은 대비에서 뺀다 / 되돌리려면 `a11y.spec.ts`의 `isLockedDescription`.

## 보안 점검 낮음 항목(2026-12-23, `security-fix-1223`, #590)

관제탑 읽기 전용 점검(main `fdb6989`)의 프론트 낮음 · 정보 항목. HttpOnly(백엔드) · CSP 강제 · nginx 헤더는 범위 밖.

**한 것**
- **sanitize-html 2.18.1 → 2.18.2**(GHSA-8g6g-w2rq-xcmc). 하위 `domutils` 4.0.2는 업데이트로 풀리지 않아 `pnpm.overrides`로 4.1.2(htmlparser2 12가 받는 `^4.0.2` 범위 안). `pnpm audit --prod` 12건(high 2) → 5건(high 0). 남은 5건은 `@vanilla-extract/css>css-what` 3 · `next>…>semver` 2(모두 moderate).
- **로그아웃 실패**: 세션은 `dd:session`이 아니라 GM-1(쿠키)이 정한다 — 표시가 없어도 GM-1이 성공하면 `ensureSessionFlag`가 다시 세운다. 그래서 실패했는데 로컬만 지우면 다시 로그인 상태가 됐다. 이제 성공했을 때만 정리 · 이동하고, 실패면 토스트 + 확인 창 [다시 시도](`features/shared/auth/logout-retry.ts`, 드로어 · 아바타 메뉴 · 마이페이지 공통).
- 만들다 찾은 것 둘: ① 재시도 성공 때 창이 닫히며 부르는 `history.back()`이 로그아웃 이동을 취소해 앞사람 화면이 남았다 → 창이 닫힌 뒤 이동. ② 요청이 빨리 실패하면 두 번 누르기에 창이 둘 겹쳤다 → 창이 뜰 때까지 막음.
- **`/csp-report`**: 스트림을 16KB(바이트)까지만 읽고 넘으면 끊고 413. 예전에는 `content-length`가 없으면 끝까지 받은 뒤 글자 수를 봤다.
- **`.dockerignore`**: `scripts` · `tools` · `vitest.*` · `components-input--matrix`(`staging` · `.auth`는 #589와 같음). 걸러 낸 사본에서 `pnpm build` 통과.
- **QR 판독 주입**: `GIT_SHA`가 있는 빌드에 `NEXT_PUBLIC_QR_SCAN_INJECTION=1`이면 `next.config.ts`가 실패시킨다(`src/env/build-guard.ts`).
- **`mailto:`**: 아이디는 인코딩, 도메인에 `? & # % , ;`가 있으면 링크를 만들지 않는다.

**결정**
- 🤖 Claude 판단 — 로그아웃이 실패하면 이동을 멈추고 로그인 상태로 둔다. 토스트는 3초면 사라져 로그아웃된 줄 알 수 있으니 확인 창도 띄운다(디자인 없음 — DS `Popup`, 문구 잠정) / 되돌리려면 `logoutOrRetry`.
- 🤖 Claude 판단 — sanitize-html은 2.19.0(2026-12-16, 일주일)이 아니라 고침만 든 2.18.2.

**결정 필요**: 본문 `img` 외부 주소 허용 정책(바꾸지 않음).

## 스테이징 테스트 버그 — 끊긴 변경 · 공연 취소 창 · 선물받기 뒤 티켓탭(2026-12-23, `staging-bugfix-1223`, #591)

**원인과 처리**
- **끊긴 변경(버그 2)**: 10초 타임아웃은 "실패"가 아니라 "모름"인데 실패로만 처리했다. `src/api/uncertain.ts` — `confirmLost`가 응답을 잃은 변경을 조회로만 확인한다(0 · 2 · 4 · 8초 쉬며 네 번, 30초를 넘기면 새 확인을 시작하지 않음). 판정: 초대 수락 = GH-3 `myRole`(그 뒤 다시 눌러 `HOST_400_20`이어도 멤버면 합류 결과) · 초대 거절 = H-19 `HOST_400_20` + 멤버 아님 · 선물받기 = GG-3 viewer `ALREADY_ACCEPTED` + `isReceiver` · 호스트 만들기 = GH-1에서 보내기 전보다 id가 큰 같은 이름 · 마스터.
- **공통**: 그 밖의 변경(주문 승인 · 거절 · 취소 · 환불 등)은 `MutationCache`가 보이는 조회를 다시 읽는다(바로 · 5초 뒤). 주문 생성은 뺐다 — 원래 `ORDER_UNCERTAIN`과 같은 멱등 키로 사람이 다시 누르고, 다시 읽으면 마지막 재고를 내가 산 경우 O-0이 404가 되어 안내가 사라진다. 자동 재전송은 어디에도 없다.
- **공연 취소 창(버그 4)**: 옵션 `onSuccess`가 여섯 조회의 다시 읽기를 `await`해, 캐시로 뒤 화면은 "취소된 공연"인데 `mutateAsync`가 끝나지 않았다. 기다리지 않는다. 끊기면 GE-3으로 확인해 취소됐으면 닫고 결과, 아니면 창을 연 채 안내(전에는 창을 닫았다 — 확인 창 계약과 어긋남).
- **티켓탭(버그 6)**: `/tickets?gift={선물 id}`로 가서 그 카드를 고르고 주소에서 지운다. 티켓 uuid는 입장 QR 값이라 주소에 싣지 않는다.

**테스트**: `src/api/uncertain.test.ts` · 각 훅 테스트의 "끊긴 변경"/"느린 서버" 묶음 · `e2e/lost-change.spec.ts`. 도우미 `src/test/lost-response.ts`.

**결정**
- 🤖 Claude 판단 — 문구 셋: "결과를 확인하고 있어요. 잠시만 기다려 주세요." · "처리 결과를 확인하지 못했어요. 반영됐는지 확인한 뒤 다시 시도해 주세요." · "선물을 받았어요"(디자인에 없음) / 되돌리려면 `uncertain.ts` · `error-toast.ts` · `useGiftLanding.ts`.
- 🤖 Claude 판단 — 공연 취소 안내의 "[주문 처리하기]를 누르면"을 "다시 누르면"으로(열린 창과 대시보드가 같이 쓴다) / 되돌리려면 `event-cancel.ts`.
- 🤖 Claude 판단 — 호스트 만들기는 기준이 되는 호스트 목록이 없으면(소속 10개 초과 + 목록을 연 적 없음) 만들어졌다고 단정하지 않는다.

**코드 리뷰(tap-review)에서 고친 것**
- 간편 공연 만들기 Step1에서 호스트를 만들면 목록을 다시 읽은 뒤에 Step2로 간다 — 기다리지 않으면 새 호스트가 목록에 없어 Step1로 되돌아간다(`onCreated`가 있을 때만 기다린다).
- 공연 취소: 결과를 모른 채 열어 둔 창은 취소가 뒤늦게 보이면 닫힌다. 그 상태로 사람이 닫으면 사유를 남긴다([주문 처리하기]가 그 사유로 보낸다). 확인으로 이어진 취소는 5초 뒤 한 번 더 읽는다(남은 수가 중간 값일 수 있다).
- 이미 멤버인 초대의 자동 수락은 역할이 아니라 초대가 쓰였는지로 확인한다.
- 선물 거절 확인 창도 다시 읽기를 기다리지 않는다. 확인 조회는 오프라인에서도 멈추지 않고(`networkMode: 'always'`) 화면 캐시를 건드리지 않는다. `meta.rereadOnLost`는 타입이 있다.

**재현 안 됨**: 선물 시트 [티켓 선물하기]가 아래로 잘림 — 390×844 · 390×664 · 1440×900에서 다 열린 뒤에는 화면 안(아래 여백 16). 시트가 올라오는 동안에만 화면 밖이라, 그 순간의 캡처로 본다.

**남은 것**: 재조회를 `await`하는 `onSuccess`가 다른 변경에도 있다(예매자 주문 승인 · 거절 · 취소, 멤버 · 설정 · 티켓 등). 느린 서버에서 같은 모양으로 확인 창이 남을 수 있다.

## 느린 응답에 확인 창 · 버튼이 멈추는 나머지 화면(2026-12-24, `slow-confirm-1224`)

#591의 "남은 것". 변경 훅을 모두 훑어 다시 읽기를 기다리는 곳을 없앴다(patterns §6). 표는 PR 본문.

**처리**
- **공용 헬퍼**: `ticket-cache` · `event-cache` · `host-cache` · `guest-cache` · `gift-cache`의 `apply…` · `refresh…`가 아무것도 돌려주지 않는다 — 호출 쪽이 기다릴 수 없다.
- **먼저 채우는 값**: 승인 · 거절한 주문 행의 상태, 마스터 양도 뒤 내 역할, 등록 뒤 공연 상태, 지운 호스트 · 공연을 목록에서 빼기, 공연 만들기 Step1에서 만든 호스트를 목록 맨 앞에, 선물 보낸 티켓의 선물 대기. 나머지는 다시 읽은 값으로 바뀐다.
- **늦게 온 옛 값**: 다시 읽기를 기다리지 않으면 저장이 앞선 조회와 겹칠 수 있다. `putFresh`가 도는 조회를 취소하고 새로 읽는다.
- **끊긴 주문 처리**: 승인 · 거절 · 승인 후 취소 · 환불 완료는 GR-2로, 내 주문 취소는 O-3으로 확인한다(`guest/model/lost-order.ts`). 다시 보내지 않는다.

**테스트**: 피처마다 `slow-server.test.tsx`(event · guest · home · host · ticket)와 `useGiftActions.test.tsx`의 "느린 서버" 묶음 — 고치기 전에 실패하는 것을 확인했다. "끊긴 변경" 묶음은 `useOrderDetail` · `useGuestLists` · `useOrders` 테스트. e2e는 `lost-change.spec.ts`.

**결정**
- 🤖 Claude 판단 — 일괄 승인 · 거절이 끊기면 모두 처리됐을 때만 성공으로 본다. 일부만 처리됐으면 나머지가 왜 안 됐는지 알 수 없어 "확인하지 못했어요"로 안내하고 목록을 다시 읽는다 / 되돌리려면 `readProcessedOrders`.
- 🤖 Claude 판단 — 내 주문 취소는 환불 계좌가 비어 있으면(`refundAccountRequired`) 내 취소가 아니라 그 사이 호스트가 취소한 것으로 보고 성공으로 치지 않는다 / 되돌리려면 `useCancelOrder`의 확인 함수.
- 🤖 Claude 판단 — 선물 에러 뒤 다시 읽기(`refetchForGift`)는 그대로 기다린다. 다시 읽은 값으로 안내 문구를 고르고, 버튼은 이미 풀려 있다.

## QR 스캔 · 의존성 · 정리 — 전수 리뷰 1차(2026-12-24, `fix-qr-deps-1224`, #595)

코드 전수 리뷰 묶음 D(6-1 · 6-2 · 6-3 · 1-2 · 1-3 · 2-7 · 2-8 · 6-13 · 7-9 · 7-10 · 8-5 · 8-8 · 8-9)와 보안 전수 검토 M1 · I9 · I13 · I14 · I15 · I16.

**처리**
- **QR**: 라이브러리(`@yudiel/react-qr-scanner`)의 중복 제거를 끄고(`allowMultiple`) 우리가 값마다 "마지막으로 보인 때"를 적는다 — 3초 안 보였다가 다시 보이면 다시 보낸다. 한 화면의 값은 모두 `submitFrame`으로 넘긴다. 성공(`ENTERED`)이 아닌 결과는 스태프가 넘길 때까지 남는다(사용자 결정 2026-12-24).
- **늦은 본문**: 요청마다 `AbortController`를 두고 본문 읽기가 시간을 넘기면 요청을 끊는다(`src/api/client.ts`). 읽는 중인 본문의 `cancel()`은 거절되고 연결도 남는다.
- **의존성**: `pnpm.overrides`로 `vite` 8.3.8 등. `pnpm audit` 16건 → 0건(`--prod` 5 → 0). 메이저가 오른 `css-what` 8 · `glob` 14 · `minimatch` 11은 빌드 · 스토리북 빌드 · 스토리 테스트로 확인했다.
- **QR 주입**: `next.config.ts`의 `env`가 언제나 `'0'`/`'1'`을 넣는다. 플래그 없는 빌드의 `.next/static`에 `dd:qr-scan`이 없다(전에는 있었다).
- **지운 것**: `/gate-check`(e2e · QA는 `/mypage`로) · `DropZone` · `ListHeader` · `Tooltip` · 환불 탭의 환불 완료 로직(상세에만 있다) · 옛 초대 링크 함수.
- 날짜 칸 기본 `max` 9999-12-31 · 이미지 자르기 화살표 키 · 사용자 정보(`@` 앞)가 든 연락처 주소는 링크 아님 · 역할을 잃으면 호스트 홈 멤버 줄 비움.

**테스트**: `e2e/hosting-qr-camera.spec.ts`(가짜 카메라 영상 → 실제 라이브러리 판독, 도우미 `e2e/support/camera.ts`) · `useQrCheckIn` · `http` · `contact-link` · `useHostHome` · `DatePicker` · `ImageCropSheet` 테스트 · `hosting-event.spec` 날짜 칸. 고치기 전에 실패하는 것을 확인했다.

**결정**
- 🤖 Claude 판단 — 실패 카드([다시 시도])에도 [다음 스캔]을 둔다. 결과가 남는 동안 다음을 읽지 않아 넘길 길이 필요하다 / 되돌리려면 `ScanResult.tsx`.
- 🤖 Claude 판단 — 결과가 남은 동안 새로 보인 값은 대기시키지 않는다. 아직 비추고 있으면 [다음 스캔] 뒤 바로 읽힌다 / 되돌리려면 `useHostScan`의 `held`.
- 🤖 Claude 판단 — 티켓과 다른 QR(주소 모양이거나 64자 초과)이 같이 잡히면 티켓만 보고, 그 QR은 계속 보이는 동안 읽지 않는다 / 되돌리려면 `submitFrame` · `looksLikeTicket`.
- 🤖 Claude 판단 — 자르기 영역 이름을 "끌거나 화살표 키로 위치를 옮겨요"로(화면낭독기에만), 한 번에 10px / 되돌리려면 `ImageCropSheet.tsx`.
- 🤖 Claude 판단 — Docker 기반 이미지는 다이제스트로 고정하지 않는다(I16). 갱신을 올려 주는 도구(Dependabot · Renovate)가 없어 고정하면 Node · 알파인 보안 패치가 멈춘다 / 그 도구를 들이면 고정한다.

**남은 것**: 실제 휴대폰 카메라 확인(3초 값 포함).

**코드 리뷰(tap-review)에서 고친 것**
- 옆에 걸린 포스터 QR이 티켓을 치운 뒤 "입장 완료"를 덮고 스캔을 멈추던 것 — 버린 값도 본 것으로 적고, 64자 이하 주소도 티켓으로 보지 않는다.

## 다시 들어온 화면 · 뒤로가기 · 세션 — 전수 리뷰 1차(2026-12-24, `fix-reentry-1224`, #596)

코드 전수 리뷰 묶음 A(3-1 · 5-1/7-1 · 1-1/8-11 · 2-2/4-5 · 2-3 · 4-9 · 5-2/7-6 · 8-1 · 4-6 · 8-2 · 8-4)와 보안 전수 검토 L4 · L5 · L6 · I6. 규칙은 patterns §6 · §4-4.

**처리**
- **다시 들어온 폼**: 체크아웃 · 공연 만들기 · 호스트 만들기 · 기본 정보 · 상세 정보 · 호스트 설정에 `bfcacheId` key(티켓 폼은 이미 있었다). 같은 꼴로 마이페이지 닉네임도.
- **최신 서버 값**: key만으로는 캐시의 옛 값으로 시작한다. 상세 정보 저장은 전체 교체라 다른 매니저가 쓴 내용을 지울 수 있어, 손대지 않은 폼은 다시 온 값을 따라간다(`useFollowServer`). Tiptap은 `content` 변경을 받지 않아 `revision`으로 새로 만든다.
- **뒤로가기 기록**: `useCloseOnBack`이 연 순서대로 커지는 id를 쓰고, 주인이 사라진 항목을 따로 적어 맨 위에 오면 걷는다. 겹친 창이 한꺼번에 닫혀도, 세 겹에서 맨 위만 닫혀도 맞다.
- **로그아웃 · 만료 뒤 복원**: 값 비교에 더해 "이 문서가 세션을 끝냈다"를 기억한다. **계정 바뀜**: GM-1의 `userId`가 캐시와 다르면 비우고 새로고침.
- **`state` 없는 콜백**: 운영 · 스테이징의 카카오 링크에 `state`가 있는 것을 확인하고 막았다.

**테스트**: `e2e/reentry.spec.ts` · `e2e/overlay-back.spec.ts` · `auth-bfcache.spec.ts` · `host-invitation.spec.ts`, 단위는 `useCloseOnBack` · `rhf-form` · `session` · `auth-outcome` · `invite-token`. 고치기 전에 실패하는 것을 확인했다.

**허들**
- `useSuspenseQuery`는 TanStack이 `staleTime`을 최소 1초로 올린다 — 1초 안에 같은 화면으로 돌아오면 다시 읽지 않는다.
- 스토리 공통 검사(`overlayPlay`)가 앞 스토리가 남긴 기록을 기준값으로 삼고 있었다. 이제 그 기록도 걷혀 "닫으면 오버레이 기록 없음"으로 바꿨다.

**결정**
- 🤖 Claude 판단 — 닉네임 칸도 다시 들어오면 저장된 이름으로 시작한다 / 되돌리려면 `MyPageView`의 key.
- 🤖 Claude 판단 — 편집 중에 서버 값이 바뀌면 알리지 않고 쓰던 값을 둔다. 고친 값을 되돌리면 그때 최신 값이 된다 / 되돌리려면 `useFollowServer`.
- 🤖 Claude 판단 — 초대 토큰은 로그인 길(`/login?redirect=/host-invitations` · `/kakao/callback`) 밖의 화면에 가면 바로 지운다. 돌아오려면 링크를 다시 연다 / 되돌리려면 `InviteTokenReset`.

**남은 것**: `TicketCard`의 [옵션 추가] 시트가 티켓이 잠기면 떼어지는 것(7-7)은 2차 C. 코드 리뷰(tap-review) 11건은 모두 신뢰도 70 미만이라 고치지 않았다 — 표는 PR #596. 먼저 볼 것:
- 선물 결과 화면에서 헤더로 나갔다가 다시 들어오면 옛 결과가 나온다(60). 4-9는 [다른 공연 둘러보기] 경로만 고쳤다.
- `leaveOverlayEntry` · `release`가 도는 뒤로가기(`step`)를 확인하지 않는다(55).
- 낡은 설명: patterns §6 "남는 경우"(아래 것을 닫아도 이제 항목이 걷힌다) · §23 "처음 값은 한 번"(`useFollowServer`가 예외), `useEventBasicInfo` · `useHostSettings` 머리 주석.
- 같은 꼴 후보(재현 안 함): 공연 메뉴 드로어의 메뉴 링크, 번호 입장 칸의 `bfcacheId` key.

## 나머지 보안 — URL · 본문 · CSP 준비 · 체크인 주소 · CI · 사이트맵(2026-12-24, `fix-security-rest-1224`, #597)

보안 전수 검토 묶음 4(L8 · L10 · L11 · I1 · I3) · 5(CSP 준비) · 6(L7) · 7(L14) · 8(L12)과 I7 · I11. L9는 Backend #1069 대기, L13과 비밀 검사는 관리자 설정이라 하지 않았다.

**처리**
- **주소 · 링크**: `safeRedirect`는 접은 경로도 다시 본다(L8). 인스타그램 · 유튜브 · 오픈채팅은 공식 도메인만 링크(L10). `?order=`는 `[A-Za-z0-9-]{1,64}`만(I1). 카카오 로그인 주소는 `https://kauth.kakao.com`이나 같은 출처만(I3 — 이메일 재동의도 같은 함수).
- **본문**: 마크다운이 10,000자 · 강조 기호 1,000개를 넘거나 변환이 예외를 내면 변환하지 않고 sanitize만 한 글을 보인다(L11).
- **체크인 주소**: `/check-in?token=`의 토큰을 진입 직후 지우고 로그인 왕복 동안만 탭 저장소에 둔다(L7). 초대 토큰과 규칙을 `isOnLoginRoundTrip`으로 합쳤다.
- **권한 상실**: GE-3 · GH-6 재조회가 403 · 404면 화면을 바꾸고 받은 값을 비운다. 하위 조회가 403이면 GE-3을 다시 읽는다(I7). 호스트 설정 · 멤버 화면에도 같은 꼴이 있어 같이 고쳤다.
- **오프라인 변경**: `networkMode: 'always'`(I11). ego-browser에서 체크인을 끊고 누르면 바로 실패, 다시 연결해도 늦게 나가지 않았다. `confirmLost`로 감싼 변경은 약 14초 확인한 뒤 실패한다.
- **사이트맵**: 겹친 요청을 하나로 합치고 성공 응답에만 `max-age=600`(L12). `next.config`의 `headers()`는 500에도 붙어 route handler로 바꿨다.
- **CSP(켜지 않음)**: `form-action`에 `https://sharer.kakao.com`, `CSP_ENFORCE` 빌드 인자 자리, 쓰지 않는 `*.daumcdn.net` · `*.daum.net` 제거(실제 SDK 파일에 0건), S3는 리전까지 좁힘.
- **CI**: 액션을 모두 커밋 SHA로 고정(L14).

**허들**
- ego-browser로 로그인 왕복을 보다가 찾은 것: `no-referrer` 메타가 `/login`으로 옮긴 뒤에도 문서에 남아 카카오 링크 요청에 Referer가 빠졌다. 백엔드는 Referer로 `redirect_uri`를 고르므로 **체크인 · 호스트 초대에서 온 사람만** 다른 주소로 돌아갈 수 있었다(초대는 #267부터 있던 문제). 이 요청만 `referrerPolicy`를 정했다 — `e2e/login-referer.spec.ts`. 실제 백엔드의 폴백 주소는 확인하지 않았다.
- `127.0.0.1`로 연 dev:mock은 하이드레이션이 되지 않는다(이 화면만이 아니라 `/events`도). ego-browser 확인은 `localhost`로 한다.

**결정**
- 🤖 Claude 판단 — `?order=`는 엄격한 uuid 대신 안전한 글자만 본다(mock 주문번호가 uuid 모양이 아님) / 되돌리려면 `guest-rules.ts` `ORDER_UUID`.
- 🤖 Claude 판단 — 오픈채팅은 `kakao.com` 하위 전체(채널 `pf.kakao.com` 포함)를 공식 도메인으로 본다 / 되돌리려면 `contact-link.ts` `OFFICIAL_DOMAINS`.
- 🤖 Claude 판단 — 마크다운 상한 10,000자 · 기호 1,000개, 넘으면 줄바꿈만 살린다 / 되돌리려면 `render-section.ts` 상수.
- 🤖 Claude 판단 — 체크인 화면을 새로고침하면 "잘못된 체크인 QR" 안내가 나온다. QR을 다시 찍으면 된다(초대 링크와 같은 절충) / 되돌리려면 `SelfCheckInEntry`.
- 🤖 Claude 판단 — 사이트맵은 서버 캐시를 두지 않는 규칙을 지키려고 겹친 요청 합치기 + 10분 헤더까지만. 막는 것은 nginx 몫 / 되돌리려면 `sitemap-source.ts`.

**남은 것**: `main` 브랜치 보호(L13) · 비밀 검사(L14) 관리자 설정, nginx의 사이트맵 캐시 · 요청 수 제한, 스테이징 업로드 1회 뒤 S3를 버킷 주소로 좁히기. 코드 리뷰(tap-review) 7건은 모두 신뢰도 70 미만이라 고치지 않았다 — 표는 PR #597. 먼저 볼 것:
- 체크인 화면에 머무는 동안 다른 조회가 세션 만료를 먼저 알면, 다시 로그인한 뒤 QR을 다시 찍어야 한다(65).
- 오프라인에서 승인 · 취소 · 초대 수락 등을 누르면 "결과를 확인하고 있어요"가 뜨고 약 14초 버튼이 잠긴다(60).
- `sitemap.xml/route.ts` 주석의 `generateSitemaps` 안내는 route handler에서 쓸 수 없다(60). `directory-structure.md`에 옛 `sitemap.ts`가 남아 있다(55).

## 체크아웃 — 결과 모름 · 주문 재시도 · 폼 오류 — 전수 리뷰 2차(2026-12-24, `fix-checkout-1224`, #598)

코드 전수 리뷰 3-2 ~ 3-7과 보안 전수 검토 L1 · L2 · L3(프론트 몫). 규칙은 patterns §4-5 "끊긴 변경" 줄.

**처리**
- **보낸 주문을 남긴다**(3-2 · L2): 키 · 본문 · 그때의 티켓 · 금액을 `Attempt` 하나로 둔다. [다시 시도]는 폼을 다시 읽지 않고 그대로 보내고, 화면도 그 값으로 그린다. 그동안 칸과 CTA를 잠근다(`locked`, 보내는 중 포함). 고른 답은 보인다(`SelectButton readOnly`).
- **키를 버리는 조건을 뒤집었다**(L1): 주문이 없다고 확실한 4xx만 버린다(`orderMayExist`). 401 · 403은 재시도 중이면 여전히 모르는 것으로 본다.
- **매진 판정과 분리**(3-3): 보낸 뒤 결과를 알 때까지 `useCheckoutData`의 `hold`가 폼을 지킨다. 화면을 옮기는 실패면 `hold`를 풀지 않아 안내 · 이동이 두 번 나지 않는다. `bfcacheId` key를 `CheckoutContent`로 올렸다 — `hold`도 다시 들어오면 새로 시작해야 한다.
- **안내**(3-5 · L3): 살 수 없어 돌려보낼 때 같은 문구를 토스트로도 남긴다. 응답 총액이 화면과 다르면 토스트 10초.
- **폼**: `validate`가 `trigger`라 RHF의 다시 검사가 켜지지 않았다 — 한 번 실패하면 바뀐 칸을 다시 검사(3-4). 수량이 1이 되면 첫 티켓의 답을 공통 답으로(3-6), 늘면 빈 묶음을 더한다(3-7).

**테스트**: `useCheckout.test` · `CheckoutForm.test` · e2e `checkout` 3건 · QA CHK-16b. 재현 테스트는 고치기 전에 실패하는 것을 확인했다. 기대를 바꾼 것 둘: 입금형 5xx(공용 토스트 → 잠금 + [다시 시도]), 정체를 모르는 예외(키 버림 → 남김) — L1 · L2가 뒤집은 규칙이다.

**결정**
- 🤖 Claude 판단 — 결과를 모르면 [다시 시도]로 포커스 · 스크롤을 보낸다. CTA가 잠겨 모바일 아래쪽에서는 할 일이 보이지 않는다 / 되돌리려면 `CheckoutForm`의 `awaitingRetry`.
- 🤖 Claude 판단 — 총액이 다를 때 문구 "주문 금액이 화면과 달라요. 입금할 금액은 N원이에요. 주문내역에서 확인해 주세요."(디자인 없음).

**코드 리뷰(tap-review)**: 70 이상 3건. 결과를 모르는 채 5분 넘게 떠나면 O-0 캐시가 지워져 폼과 키가 사라지던 것 — `hold`가 보낸 때의 값을 들고 폼을 지킨다(재현 테스트). 지운 함수를 가리키던 api-contract. 나머지 하나는 아래 Figma 코멘트.

**남은 것**
- Figma 코멘트(design-workflow §7)를 아직 달지 않았다 — 결과를 모를 때의 폼 잠금 · 총액이 다를 때 문구. 문안은 PR #598.
- 결과를 모르는 채 새로고침하거나 나갔다 다시 들어오면 새 키다 — 주문내역을 보지 않고 다시 내면 중복될 수 있다(서버의 10초 같은 본문 판정만 남는다).
- 주문이 아닌 변경의 `confirmLost`는 TIMEOUT · NETWORK만 본다. 200 해석 실패 · 게이트웨이 5xx는 다루지 않는다(범위 밖).

## 조회 실패 화면 · 무한 목록 · 표 — 전수 리뷰 2차(2026-12-24, `fix-query-errors-1224`, #599)

코드 전수 리뷰 묶음 B 16건과 PR #596 리뷰가 남긴 둘(60 · 55). 규칙은 patterns §4-5 "화면의 조회 상태" 줄.

**처리**
- **공용 판정** `queryStatus`: 데이터가 있으면 `success`, 없을 때만 `error`. F1 · 4-2 · 4-3 · 6-4 · 6-11 · 7-8과 같은 꼴(주문 상세 · 셀프 체크인 QR · 은행 목록 둘 · 태그 패널 · 호스트 초대)이 쓴다. 404 · 무효 초대는 받아 둔 값이 있어도 훅이 먼저 가른다(4-4).
- **무한 목록 멈춤**(2-1): TanStack은 렌더 중에 읽은 값만 추적한다. `isFetching`을 `loadMore` 안에서만 읽어 재조회가 끝나도 다시 그리지 않았고 옛 `true`에 남았다. `infiniteListControls`가 렌더 중에 읽는다.
- **표 칸**(6-8): `FlexRender`는 함수를 컴포넌트로 그린다 — 렌더마다 새 `columns`면 칸이 다시 마운트된다. 칸 함수를 직접 부른다. 칸 함수 안에서 훅을 쓰지 않는다.
- **입장 QR 층**(4-1): 실패 화면이 "바깥"으로 읽혀 [다시 시도]가 층을 닫았다. `throwOnError` 조회는 실패한 뒤 다시 붙어도 읽지 않으므로 층을 열 때 실패한 상세를 버린다(`dropFailedTicketDetails`).
- **예매자 관리**: 상세 실패 안내(6-5), 수동 입장은 결과와 상관없이 다시 읽기(6-7), 이번 요청의 주문만 선택에서 빼기(6-9), 공연 쪽 코드면 GE-3 다시 읽기(6-10).
- 아카이빙 연도 탭 유지(4-7), 공연 만들기 [더 보기]의 로딩 · 실패(5-10).
- **뒤로가기**(55): `leaveOverlayEntry` · `release`는 도는 호출을 같이 쓰고, 다른 뒤로가기가 도는 중이면 끝난 뒤에 표시를 다시 본다.
- **티켓탭 재진입**(60): `bfcacheId`가 바뀌면 앞 방문의 선물 결과 · QR 층을 비운다.

**테스트**: 피처별 `refetch-failure.test.tsx` · `new-event-more-hosts.test.tsx` · `DataTable.test` · `page.test` · `query-status.test` · `useCloseOnBack.test` · e2e `refetch-failure.spec.ts`. 재현 테스트는 고치기 전에 실패하는 것을 확인했다.

**결정**
- 🤖 Claude 판단 — 티켓탭은 `key` 대신 두 state만 비운다. `key`면 보던 카드 위치까지 처음으로 간다 / 되돌리려면 `TicketTabView`의 `visit`.
- 🤖 Claude 판단 — 발급 티켓 상세의 실패 문구 "티켓을 불러오지 못했어요."(디자인 없음, 목록 문구와 같은 꼴).

**코드 리뷰(tap-review)**: 70 이상 1건 — 404를 바로 `gone`으로 보면서, 선물을 취소하는 사이 상대가 받았을 때 "이미 처리된 선물이에요"가 층과 함께 사라지던 회귀. 선물 시트가 열려 있는 동안은 받아 둔 상세를 유지한다(`useTicketDetail`의 `hold`). 70 미만이지만 재현돼 함께 고친 것 1건 — 다른 뒤로가기를 함께 기다린 `leaveOverlayEntry`와 `release`가 둘 다 뒤로 가던 것.

**남은 것**: 입장 QR 층의 실패 문구가 어두운 배경에서 잘 읽히지 않는다(전부터 — 화면 모양이라 범위 밖). `logout-retry.test.tsx`는 여러 파일과 같이 돌리면 가끔 실패한다 — 확인 창 `import()`가 1초를 넘긴다(`main`에서도 같음).

## 호스팅 폼 저장 · 확인 창 — 전수 리뷰 2차(2026-12-24, `fix-hosting-forms-1224`, #600)

코드 전수 리뷰 묶음 C의 호스팅 쪽 14개 번호 중 13개를 고쳤다. 5-6(v1 본문 원문 유지)은 서버가 받지 않아 하지 않았다.

**처리**
- **저장**: 칸 오류가 있어도 [저장하기]를 누를 수 있고 이유가 보인다(5-3). 요청 중에 고친 칸은 `resetToSaved`가 남긴다(5-5 · 7-3). 미리 채운 문의처인지는 "서버가 비었고 처음 값이 호스트 연락처 그대로"일 때로만 봐서, 다른 매니저가 바꾼 문의처를 덮지 않는다(5-4).
- **이미지**: 호스트 설정은 칸마다 따로 올린다(7-2). 상세 정보는 올리는 중인 탭의 에디터를 떼지 않는다(5-8).
- **확인 창**: 공연 취소 창은 요청 중에 닫히지 않고, 사유를 비운 뒤의 재시도는 보냈던 사유를 쓴다(5-9). 공연 등록의 표 코드는 `'reread'`로 창을 닫는다(5-7). "그만둘까요?"는 [닫기]를 눌렀을 때만 버린다 — `openConfirm`에 `onCancel`(7-5).
- **그새 바뀐 대상**: 닫았거나 다른 주문을 연 뒤의 실패는 토스트 + 시작한 주문 다시 읽기(6-6). 할 수 없게 된 동작의 사유 단계는 상세로 돌아간다(6-12). 잠긴 티켓은 잠긴 칸을 처음 값으로 되돌려 설명은 저장된다(7-4). 옵션 추가 시트는 잠겨도 남아 이유를 보인다(7-7).
- **같은 꼴**: 공연 메뉴 드로어 링크(`useDrawerNavigate`), 번호 입장 칸(`bfcacheId`), 거절 사유 창의 요청 중 닫기, 옵션 만들기 · 수정의 저장 중 입력.

**허들**
- `playwright test hosting-forms`는 파일 이름만이 아니라 **경로 전체**에 맞춰 본다. 워크트리 폴더가 `fix-hosting-forms-1224`라 전체 e2e가 돌았다 — `e2e/hosting-forms.spec.ts`로 적는다.
- 5-6: `V2EventSectionRequest`에는 `title` · `content` · `sortOrder`만 있고, 저장 유스케이스가 모든 섹션을 `HTML`로 바꾼다. 전체 교체라 다른 탭만 고쳐도 v1 섹션의 형식이 바뀐다.

**결정**
- 🤖 Claude 판단 — 옵션 만들기 · 수정은 요청 중 입력을 받지 않는다(끝나면 시트가 닫혀 남길 곳이 없다) / 되돌리려면 `useOptionForm` `setField`.
- 🤖 Claude 판단 — 그새 잠긴 티켓은 묻지 않고 잠긴 칸을 처음 값으로 되돌린다. 안내 문구는 기존 것 그대로 / 되돌리려면 `useTicketForm` `revertLocked`.

**코드 리뷰(tap-review)**: 70 이상 5건을 고쳤다. 가장 큰 것은 5-3을 고치며 생긴 문제 — 상세 정보에서 고르지 않은 탭에 칸 오류가 있으면 [저장하기]가 아무 반응이 없었다. 이제 그 탭을 연다. 표는 PR #600.

## 불안정한 `logout-retry` 테스트(2026-12-24, `fix-flaky-logout-1224`)

**원인은 둘이었다**
- **테스트**: 이 파일이 확인 창 모듈을 처음 읽으면 변환 · 실행 시간이 `waitFor`의 1초에 들어갔다(단독 약 230ms, CPU 부하에서 1초 넘음). 다른 파일이 먼저 변환해 두면 빨라서 실패가 들쭉날쭉했다.
- **제품**: `openConfirm()`을 부른 뒤 overlay-kit이 창을 여는 것은 다음 프레임인데 `logoutOrRetry`는 부르자마자 막기를 풀었다. 그 틈의 둘째 누름이 로그아웃을 또 보내 창이 둘 겹쳤다(겹친 창은 서로 `aria-hidden`). 모듈을 미리 읽게 하자 드러났다 — 미리 읽기만 했을 때는 같은 부하에서 10번 중 10번 실패.

**처리**: 테스트는 모듈을 정적으로 미리 읽고, 두 번 누르기는 응답을 붙잡아(`holdResponse`) 늘 요청 중에 둘째가 들어가게 한다. `openConfirm`에 `onOpened`(창이 열렸을 때)를 더해 `logoutOrRetry`가 그때까지(최대 1초 — 뜨기 전에 경로 이동으로 사라지면 알림이 없다) 막는다. 프레임을 붙잡아 틈을 재현하는 테스트를 더했다(옛 코드에서 실패). 대기 시간은 늘리지 않았다.

**같은 꼴**: 동적 `import()`에 닿는 테스트를 import 그래프로 찾았다 — 이 파일 말고는 누르지 않거나(`AudienceShell.test`) 이미 정적으로 읽는다(`EventScopeView.test`).

**코드 리뷰(tap-review)**: 70 이상 1건 — "사라졌을 때"를 effect cleanup으로 알렸더니 StrictMode(개발 모드)의 가짜 cleanup이 창이 열리기 전에 막기를 풀었다. cleanup을 없애고 부르는 쪽이 최대 1초만 기다리게 바꿨다(StrictMode · 사라진 창 테스트 추가).

## 후속 — 디자이너 답 · 옵션 삭제 버튼 · 호스팅 남은 것(2026-12-25, `followups-1225`, #602)

디자이너가 답한 Figma 스레드 10개를 코드와 대조하고, #600이 남긴 4개를 처리했다.

**디자이너 답**
- **반영함 4 + 옵션 삭제**: 초대 대기 줄(2045065082 — 이메일 + 역할 · 만료일시로 통일), 공연중 칩(2045048578 — "공연중 ON AIR"), 판매 기간 자리 글자(2036118517 — "날짜 선택" · "시간 선택"), 알림 이름(2018351486 — 서버 `title`), 옵션 상세 [옵션 삭제](2036118515).
- **이미 반영 5**: 2053674521 · 1989708674 · 1998891889 · 2045048571 · 2026789408.
- **사용자 결정 필요 1**: 2045055874(결제 화면 예매 안내 문구). 약관 근거 문구의 자리라 바꾸지 않았다.
- 칩을 대조하다 공연준비 홈의 보라가 `purple`(`#7328DC`)인 것을 찾았다. GUI는 `#633EE7`이라 상태 칩과 마스터 역할 칩을 `violet`으로 바꿨다.

**#600이 남긴 것**
- `useIssuedTicketList`: 상세를 닫고 다른 티켓을 열면 앞 티켓의 입장 결과가 훅의 `checkIn.result`에 들어갔다(재현). 그 값을 그리는 화면이 없고 `run`이 결과를 돌려주므로 값을 없앴다.
- `useInviteMembers`: 보내는 중에 고친 줄은 고친 값으로 남고 옛 사유를 붙이지 않는다. 고친 줄만 남으면 `submit()`이 `'kept'` — 시트를 열어 둔다. 보내는 중에는 줄을 더하거나 빼지 않는다.
- 저장 버튼(5-3과 같은 증상): 티켓 폼은 나지 않는다 — 화면이 `canSave`를 쓰지 않는다(테스트로 고정). 옵션 수정은 났고, 바뀐 것이 있으면 누를 수 있게 고쳤다.
- 잠긴 칸 목록은 `LOCKED_FIELDS` 하나로 합쳤다. 승인 칸은 두둥 티켓에서도 잠겨 `locks.approval`을 따로 본다.

**결정**
- 🤖 Claude 판단 — 알림 이름은 Ready 프레임에 그려진 이름("주문 승인" 등)보다 뒤에 온 디자이너 답을 따랐다 / 되돌리려면 `toNotificationView`의 `label`.
- 🤖 Claude 판단 — 칩 정의의 "공연종료"는 쓰지 않고 Ready 카드에 그려진 "지난 공연"을 유지 / 되돌리려면 `homeEventChipOf`.
- 🤖 Claude 판단 — 옵션을 바꿀 수 없는 나머지 경우(읽기 전용 · 안 팔린 판매 종료)는 지금처럼 [옵션 삭제]를 숨긴다. "판매된 옵션"이라는 이유가 맞지 않아서다 / 되돌리려면 `TicketCard`의 `removeLocked`.
- 🤖 Claude 판단 — 보내는 중에 고친 초대 줄을 남기는 규칙(위) / 되돌리려면 `useInviteMembers` `submit`.

**코드 리뷰(tap-review)**: 70 이상 2건 — `api-contract.md`(초대 대기 줄)와 `patterns.md`(옵션 상세 삭제)에 옛 동작 설명이 남아 있었다. 둘 다 고쳤다. 코드 버그 지적은 없었다. 표는 PR #602.

## 관객 셀프 체크인 GUI(2026-12-25, `design-604`, #606)

Design Sync #604(Ready 모바일 10장)로 `/check-in`을 와이어에서 GUI로 다시 입혔다. 훅(`useSelfCheckIn`) · 토큰 처리 · 로그인 게이트는 그대로다.

**변경**
- `SelfCheckInView`: 아이콘 48 → 제목 20 → 설명 14(가운데), 본문이 남은 높이를 채우고 버튼은 아래(티켓이 많으면 화면 아래에 붙음). PC는 프레임이 없어 390폭 한 열에 버튼을 본문 바로 아래.
- 티켓 정보 판은 호스트 QR 결과 카드와 같은 모양이라 `features/shared/checkin-result/ui/CheckInTicketInfo`로 옮겨 같이 쓴다. 경고 색이 노랑으로 같아져 `SCAN_TONE`을 지우고 `CHECKIN_TONE` 하나로 합쳤다.
- 문구는 GUI 원문(관객 `self` 쪽만 — 호스트 문구는 그대로).
- 디자인 시스템 아이콘 `circle-check` · `circle-reject` · `circle-request` filled를 새 그림으로(design-system §8).

**결정**
- 🤖 Claude 판단 — 여러 장 한 번에 입장 · 로그인 안내 화면은 동작이 바뀌는 것이라 넣지 않고 Q324 · Q325로 / 되돌리려면 `SelectTicket` · `SelfCheckInEntry`.
- 🤖 Claude 판단 — 서버에 없는 공연 정보 · 입장 전 티켓 정보는 빼고(B105 · Q326), 확인 단계의 포스터 자리에는 원래 있던 QR 아이콘을 둔다 / 되돌리려면 `Ready`.
- 🤖 Claude 판단 — 고르는 화면은 누르면 확인 창이 먼저 떠서 "[입장하기]를 누르면 바로 입장 처리돼요"를 빼고 "입장 처리는 되돌릴 수 없어요."만 / 되돌리려면 `SelectTicket`의 `Notice`.
- 🤖 Claude 판단 — 하단 버튼 아래 34는 홈 인디케이터 자리로 보고 16 + 안전 영역(다른 하단 바와 같음) / 되돌리려면 `actions`.

## 끝난 공연 QR 체크인 안내(2026-12-25, `design-605`, #607)

Design Sync #605(Ready 9장 — 지난 공연 · 모르는 상태 · 정산중)로 "끝난 공연은 수정할 수 없어요." 안내를 GUI 모양으로 바꿨다. 안내 자체는 공연 스코프의 회색 줄로 이미 떠 있었다(Q290).

**변경**
- `QrCheckInView`: 제목 아래 · 통계 위에 `NoticeBox`(`important`, 이미 있는 노란 상자). 위치와 간격은 본문 틀(모바일 16 · PC 20)을 그대로 쓴다.
- `ReadOnlyNotice`(공연 스코프): QR 체크인에서 이유가 `ended`면 내지 않는다. 다른 화면과 일반 멤버 안내는 그대로.

**결정**
- 🤖 Claude 판단 — 마침표는 QR 화면에서만 붙인다. `EVENT_ENDED_MESSAGE`는 다른 화면의 안내 · 폼 오류가 같이 쓰고 그쪽은 GUI가 없다 / 되돌리려면 상수에 마침표.
- 🤖 Claude 판단 — 다른 공연 화면의 회색 줄은 이슈 밖이라 두고 Figma 코멘트 문안으로 묻는다 / 되돌리려면 `ReadOnlyLine`을 `NoticeBox`로.
- 🤖 Claude 판단 — 일반 멤버는 끝난 공연에서도 지금처럼 "일반 멤버는 공연 정보를 볼 수만 있어요"(역할 먼저) / 되돌리려면 `readOnlyReasonOf`.

**코드 리뷰(tap-review)**: 지적 0건. 표는 PR #607.

## 관객 셀프 체크인 여러 장 결과 · 추가 상태(2026-12-25, `design-608-609`, #610)

Design Sync #608(`2497:7246` · `2497:7344`) · #609(`2498:7331` · `2498:7399` · `2498:7449`)와 디자이너 답(Figma 코멘트 `2058616049` · `2058616066`)대로 여러 장을 한 번에 입장시킨다.

**변경**
- `useSelfCheckIn`: `select` → `enter(ticketUuids)`. 서버(PQ-5)는 한 요청에 한 장만 받아 차례로 보내고 `batch`로 모은다. 확인 창은 없앴다(디자이너 답). `ALREADY_ENTERED`도 입장으로 센다.
- 응답이 끊기면 다시 보내지 않고 내 티켓 목록(T-1)으로 확인한다(`confirmLost`). 끝내 모르면 남은 티켓은 보내지 않는다.
- [다시 시도]는 못 들어간 티켓만 보낸다. 고른 뒤에는 토큰만 보내지 않는다 — 남은 티켓이 한 장이면 서버가 고르지 않은 티켓을 입장시킨다(전에는 토큰만 보냈다).
- 취소 · 결과 확인 불가 · 내 티켓 아님 문구와 버튼. [내 티켓 QR 보기]는 `/tickets?qr=<티켓 번호>`로 가서 그 티켓의 QR 층을 연다(uuid는 QR 값이라 주소에 싣지 않는다, 열면 주소에서 지운다).
- PC 한 열 최대 폭 438 → 480(좌우 여백 포함).

**결정**
- 🤖 Claude 판단 — 모두 실패하면 이유가 같을 때 그 이유 화면, 섞이면 "입장 처리를 하지 못했어요"(Q327) / 되돌리려면 `noneEntered`.
- 🤖 Claude 판단 — 끊긴 요청을 끝내 확인하지 못하면 "결과 확인 불가"가 아니라 [다시 시도]가 있는 실패 화면(여러 장이면 "입장 실패" 줄). 다시 보내도 이미 입장했으면 서버가 그렇게 답한다 / 되돌리려면 `request`의 `catch`.
- 🤖 Claude 판단 — 아무것도 고르지 않았을 때 버튼은 "입장하기"(비활성) / 되돌리려면 `SelectTicket`.
- 🤖 Claude 판단 — 결과에 티켓 번호가 없으면 [내 티켓 QR 보기]는 티켓탭까지만 / 되돌리려면 `ticketQrHref`.

## 예매자 관리 가림 · 응답 가려짐 · 연락처 검색 안내(2026-12-26, `design-611-614`, #617)

Design Sync #611(`2503:11005`) · #612(`2507:12021`) · #613(`2507:11283`) · #614(`2507:11653`)와 디자이너 답(Figma 코멘트 `2058705436` · `2058993779`)대로 Q317~Q319의 잠정안을 바꿨다.

**변경**
- 제목 아래 노란 상자(`NoticeBox`) 하나에 끝난 공연 안내와 가림 안내를 같이 둔다(`useGuestsNotice` · `guestsNoticeOf`). 표 위 회색 한 줄은 뺐다. 가림은 목록 값으로만 알 수 있어 탭의 `useBuyerInfoMasked`가 `mask.onMasked`로 알리고, 한 탭에서 알면 다른 탭의 검색 안내도 따라간다(tap-review).
- `ReadOnlyNotice`(공연 스코프): 예매자 관리에서도 이유가 `ended`면 내지 않는다(QR 체크인과 같게, #605).
- 가린 응답은 회색 "응답 기간이 지나 가려졌어요", 하나라도 있으면 "발급 티켓" 제목 아래 안내 한 줄. "주문한 티켓"에는 없다(`2507:12021`).
- 연락처 검색 안내 문구(#613)와 가린 상세(#612)의 [복사] 없음은 이미 같았다. 검색 줄 ↔ 안내 간격만 PC 12 → 20.

**결정**
- 🤖 Claude 판단 — 가린 공연의 검색 안내는 GUI("뒤 4자리 또는 전체 번호")와 다르게 "이름·입금자명·휴대전화번호는 전체를 입력해야 찾을 수 있어요." 백엔드 dev 코드가 가린 공연은 `phoneExact`로만 찾는다(Q328) / 되돌리려면 `MASKED_EXACT_MATCH_HINT` · `searchPlaceholderOf`.
- 🤖 Claude 판단 — 끝나고 1주 안(가리기 전)이면 같은 노란 상자에 "끝난 공연은 수정할 수 없어요."만. 목록을 받은 뒤 회색 줄이 노란 상자로 바뀌지 않게 / 되돌리려면 `ReadOnlyLine`의 `guests` 조건과 `guestsNoticeOf`.
- 🤖 Claude 판단 — 취소된 공연의 응답 안내는 "공연이 취소되고 1주가 지나 …"(Q329) / 되돌리려면 `expiredAnswersNoticeOf`.
- 🤖 Claude 판단 — 가린 응답에는 추가 금액도 보이지 않는다(금액으로 고른 답을 짐작할 수 있다) / 되돌리려면 `OptionAnswers`.
- 🤖 Claude 판단 — 발급 티켓 상세(모달)의 옵션 응답은 글자만 바꾸고 안내 줄은 넣지 않는다(디자이너 답이 주문 상세만) / 되돌리려면 `IssuedTicketDetailOverlay`.

**#615 · #616 추가(같은 PR, 관제탑 요청)**

- #615 일괄 승인 · 거절 실패 안내(가이드 `2510:11553`): "시간 초과" → "응답 지연", "기타" → "알 수 없는 오류", 뒤 문장은 하나만(승인은 "거절로 정리" 먼저, 거절은 "잠시 후 다시 시도"). "최신 상태를 불러왔어요"와 서버 `reason` 덧붙임은 가이드에 없어 뺐고, 쓰는 곳이 없어진 `message` · `bulkFailureMessage`도 지웠다.
- #616 입금 미확인 거절 안내(`1029:7305` · 모바일 `2506:18963`): 두 줄 · 왼쪽 · `textDangerLabel`, 모바일은 라디오와 같이 16 들여쓰기. 표의 [거절]로 여는 창은 라디오가 들여쓰기 없이 24라 안내와 어긋나, 상세와 같이 16을 넣었다.
- 🤖 Claude 판단 — `Order_400_30`(그 사이 승인되고 입장 · 선물됨)은 "이미 처리된 주문"으로, 가이드 표에 없는 코드는 "알 수 없는 오류"로 묶었다. 되돌리기: `FAILURE_LABEL`.
- 확인 요청 Q330 — 시작된 · 판매 중 아닌 공연은 서버가 거절도 막는데 가이드는 "거절로 정리해 주세요"다. 가이드대로 두었다.
- 🤖 Claude 판단 — 응답이 끊긴 일괄 처리(`TIMEOUT` · `NETWORK`)는 가이드의 "잠시 후 다시 시도" 대신 "처리 결과를 확인하지 못했어요. 반영됐는지 확인한 뒤 …"(Q331, tap-review가 찾은 회귀).

## 가린 구매자 검색 안내 · 일부 실패 안내(2026-12-26, `design-618-619`, #620)

Design Sync #618(`2507:11653`) · #619(가이드 `2510:11553`) — #617에서 물은 Q328 · Q330 · Q331의 답.

**변경**
- #618 가린 공연의 검색 안내(`MASKED_EXACT_MATCH_HINT`): "이름, 연락처, 입금자명은 전체를 정확히 입력해야 찾을 수 있어요."
- #619 일괄 승인 · 거절 실패 안내: 시작된 공연 · 판매 중이 아닌 공연은 승인 · 거절 모두 뒤 문장이 없다. 다른 이유와 섞이면 그 이유의 뒤 문장이 붙는다.
- #619 연결 끊김(`TIMEOUT` · `NETWORK`): 문구는 그대로인데 가이드가 "이유를 세지 않고 안내 전체를" 바꾸라고 해 앞의 건수 · 이유를 뺐다(`bulkFailureNotice`). 다른 이유와 섞여도 같다.

**결정**
- 🤖 Claude 판단 — 가린 공연의 연락처 입력 칸은 GUI("뒤 4자리 또는 전체 번호")와 다르게 "휴대전화 전체 번호" 그대로. 바뀐 안내와 어긋나고 뒤 4자리로는 찾을 수 없다(Q332) / 되돌리려면 `searchPlaceholderOf`.
- 확인 요청 Q333 — 연결이 끊겼을 때 토스트는 여전히 "n건 모두 승인하지 못했어요."라 노란 안내와 어긋난다. 이슈에 없어 고치지 않았다.

## 디자이너 답 반영 — 거절 상세 · 사유 들여쓰기 · 카메라 미지원(2026-12-26, `designer-answers-1226`, #624)

Design Sync 이슈 없이 Figma 답글(2026-12-25)이 근거다. 답글과 지금 Ready 프레임이 모두 같았다.

**변경**
- Q284(코멘트 `2036112819`): 거절 주문 상세에서 「취소한 사람」 줄을 뺐다. 서버는 거절에도 `canceledBy: HOST`를 주므로 `OrderInfo`가 주문 상태 `REFUSED`로 가른다. 공연 취소로 한꺼번에 거절된 주문도 같다.
- Q286 ③(코멘트 `2036112825`): 거절 · 취소 사유 목록을 모바일 · PC 모두 좌우 16으로. `ReasonFields`의 `indentMobile`을 지웠다. 기타 입력 칸도 같이 들어간다(라디오 40 · 입력 칸 왼쪽 68 · 오른쪽 40, 창 가장자리 기준).
- Q287 ①(코멘트 `2036107131`): 카메라 "이 브라우저에서는 카메라를 쓸 수 없어요"에 [다시 켜기]가 없다.
- 확정만(코드 그대로): Q286 ①② 드롭다운 · 페이지 줄, Q287 ② 토스트 자리, Q288 스캔 가이드(`2036107133`), Q289 번호 칸 비우기(`2036107136`), 티켓 수정의 환불 의무 동의 칸 회색 체크(`2053855159`).

**결정**
- 🤖 Claude 판단 — 입금 미확인 거절 안내도 PC에서 16 들여쓴다. 답글은 "사유 목록"만 말하지만 PC 프레임 `1029:7305`가 라디오와 같은 x다 / 되돌리려면 `depositNote`에 PC `paddingInline: 0`.
- 🤖 Claude 판단 — 보안 연결이 아닌 주소(`insecure-context`)도 같은 화면이라 버튼이 없다. 다시 켜도 안 되는 것이 같다 / 되돌리려면 `cameraProblemOf`에서 갈래를 나눈다.

## 판매정보 탭 자물쇠 · 셀프 체크인 선물 대기 문구 · 결과 모를 때 토스트(2026-12-26, `design-622-625`, #628)

Design Sync #622 · #623 · #625와 디자이너 답(2026-12-25)이 근거다. 답글과 지금 Ready 프레임이 모두 같았다.

**변경**
- #622 상세 정보의 고정 "판매정보" 탭(PC `2517:1012` · 모바일 `2517:1305`): 이름 옆 자물쇠(DS `ic_lock` filled, 16), 노란 안내 상자(`NoticeBox`), 회색 상자(테두리 `surface/default-border` · 모서리 12 · 안쪽 24 · 최소 높이 402). 자물쇠는 탭 버튼 안에 있되 상자 밖으로 빼, 밑줄은 글자 폭까지만이고 자물쇠를 눌러도 탭이 골라진다. 고르지 않은 모양은 기본 프레임(`2518:1562` · `2518:1540`)에 있다 — 글자와 같은 회색. [미리보기]와 관객 화면에는 자물쇠가 없다. 판매정보 본문(`SaleInfoContent`)은 그대로다.
- #625 셀프 체크인 선물 대기(`2488:7183`): 설명 두 줄을 GUI대로(`GIFT_PENDING_SELF`). 여러 장이 모두 선물 대기로 실패했을 때도 같은 문구를 쓴다.
- 일괄 승인 · 거절에서 결과를 모르면(`TIMEOUT` · `NETWORK`) 결과 토스트를 띄우지 않는다(코멘트 `1999000148`). 안내와 토스트가 `isBulkResultUnknown` 하나로 판정한다. 행의 [승인] · [거절]도 같은 길이다.
- 확정만(코드 그대로): #623 가린 공연의 연락처 입력 칸(Q332), 공연 취소로 거절된 주문도 「취소한 사람」 줄 없음(`2036112819`), 여러 장이 모두 실패했을 때의 화면(`2058616049`, Q327).

**결정**
- 🤖 Claude 판단 — 탭의 접근성 이름은 "판매정보 (읽기 전용)". 자물쇠는 장식(`aria-hidden`)이라 이름으로 전한다 / 되돌리려면 `EventDetailView` 고정 탭의 `aria-label`.
- 🤖 Claude 판단 — 상자 안 제목 "판매정보"(`2517:1057`)는 예시 글로 보고 넣지 않았다. 기본 프레임의 같은 자리도 "안녕하세요 / 반가워요"다 / 되돌리려면 `fixedPreview` 안에 제목을 더한다.

## 선물 대기 입장 확인 창 · 대시보드 불러오는 중(2026-12-26, `design-626-629`, #630)

Design Sync #626 · #629가 근거다. #627은 서버 값이 없어 문서에만 적었다(Q334).

**변경**
- #626 선물 대기 티켓 [입장 처리] 확인 창(`2521:20784`): 설명을 GUI대로(`GIFT_PENDING_CHECK_IN_CONFIRM`). 제목 · 버튼은 이미 같았다. 티켓 상세(PC `1182:10514` · 모바일 `1182:10057`)도 머리 · 줄 · 옵션 응답 · [입장 처리]가 같아 바꾸지 않았다. 확인 창 폭은 프레임이 480이지만 공용 확인 창 342 + PC ✕ 그대로다(Q275).
- #629 대시보드 불러오는 중(`1887:2127`): `SalesCard` · `EntranceCard`에 `loading`. 제목만 글자이고 도넛 고리(120, 안쪽 66%) · 범례 네 줄(96 · 28 × 14) · 합계(32×17 · 90×23), 숫자(72×23) · 막대(전체 폭 × 10) · 링크 자리(102×17)는 `Skeleton`. 카드에 `aria-busy`, 스켈레톤은 읽히지 않는다. 글자 줄 높이로 자리를 잡아, 티켓 4종이면 불러온 뒤 높이 차이가 1px 안쪽이다(판매 전이거나 종류 수가 다르면 카드 높이가 바뀐다). 실패 상태는 그대로다.

**결정**
- 🤖 Claude 판단 — 모바일 불러오는 중 프레임(`1901:34559`)은 두 카드에 값이 그려진 옛 모양 그대로라, PC와 같은 막대를 모바일 카드 여백 · 줄 높이에 맞춰 썼다 / 되돌리려면 두 카드의 `loading` 스타일.
- 🤖 Claude 판단 — 스켈레톤은 통계 카드와 같이 반짝인다(프레임은 멈춘 회색) / 되돌리려면 `Skeleton`.

## 옵션 추가 시트 예시 질문 두 개 · 티켓 수정 PC 안내 문구(2026-12-26, `design-632-633`, #635)

Design Sync #632 · #633이 근거다. 둘 다 Figma에 단 확인 요청의 답이다.

**변경**
- #633 [티켓 옵션 추가] 시트의 예시 질문(`EXAMPLE_OPTIONS`): "학번을 입력해 주세요"를 빼 프레임 여섯 장과 같은 두 개로. 옵션 가이드(`924:1281`)의 "예시1) 학번을 입력해 주세요"는 다른 프레임이라 그대로다. 이미 붙은 옵션(체크된 채 항목째 0.4)은 `940:13011` · `956:3525`와 같아 바꾸지 않았다.
- #632 티켓 수정(판매 발생) PC 안내(`2448:10795`): 문구가 모바일 · 코드와 같아져 화면은 그대로, `TicketFormView` 주석만 고쳤다.
- 확정만(코드 그대로): 티켓 카드 순서 판매 중 → 판매 예정 → 판매 중단 → 판매 종료(Q281 ③).

**결정**
- 새로 정한 것 없음. 예시 질문의 설명 문구는 Figma에 없어 #579 때 정한 그대로다.

## 티켓 카드 옵션 줄 아이콘 크기(2026-12-26, `design-634`, #636)

Design Sync #634(PC `956:6587`)가 근거다. 모바일 프레임(`913:949` · `934:2034` · `940:12844` 등)도 이미 같은 값이라 폭을 나누지 않았다.

**변경**
- 옵션 줄(`OptionRow`)의 `›` · `✕`를 12 → 16으로. 줄 오른쪽 끝에서 13, 누르는 자리 24×24는 그대로다. 옵션 가이드의 예시 줄(`924:1281` · `956:3157`)도 같은 컴포넌트라 같이 바뀐다.
- `›`는 `chevron-right` 16 원본 그대로(선 4×8 · 굵기 1.33).
- `✕`는 DS에 16 원본이 없고 프레임은 `close` 24를 16으로 줄이되 굵기 2를 지킨다. 24 원본을 CSS로 16에 그리고 `stroke-width: 3`(viewBox 24 기준 → 화면 2)을 준다. Figma API의 Vector 크기 13.2는 45° 돌린 "+"의 바깥 상자이고, 실제 선은 6.6×6.6이다.

**결정**
- 새로 정한 것 없음.

## 시안 ↔ 화면 차이 — 상단 바 · 탭 · 시트 · 토스트 · 표 공용 틀(2026-12-26, `parity-shell`)

전수 비교(Ready 514개)에서 나온 "고칠 것" 가운데 공용 틀 43건. 항목마다 다시 재고 고친 뒤 또 쟀다. 42건 고침 · 1건 판단 필요(검색 결과 탭 오른쪽 여백 — 1024 시안 24, 1440 시안 21). 값은 PR 표에 있다.

**변경**
- 상단 바 · 사이드바 · 드로어: 머리 오른쪽 아이콘 자리(`HeaderIconLink`), 로고 폭 75, 안 읽은 알림 점을 종 바깥 위로, 드로어 구분선 묶음 8 · 긴 호스트 이름은 글자 단위 줄바꿈.
- `Tabs`: PC 44, 포커스 테두리 안쪽 · 누르면 숨김(`useQuietPointerFocus`).
- `BottomSheet` · `Modal`: `bottomSpace` · `headGap`. 시트 설명 칸을 grid로 바꿔 설명 위 여백 4가 안쪽 여백과 겹치지 않는다 — 공연 취소 안내 상자는 위 여백 16 → 12로 같은 자리(16)를 지킨다.
- `Toast`: 높이 54 · PC 아래 48 · `ToastBottomArea` · `success` 변형 삭제. `ToastBottomArea`의 표시는 화면이 보일 때만 붙인다 — 숨은 Activity 안에서 새로 만들어진 요소에는 `useActivityMarker`의 숨김 표시가 붙지 않아, 공연을 만든 뒤 대시보드 토스트가 [공연 등록하기]를 가렸다(REG-1). `DataTable` 아래 줄, `DropdownMenu` 테두리 포함 안쪽 12 · 8.

**결정**
- 🤖 Claude 판단 — 시트 아래 여백은 시안 값과 안전 영역 가운데 큰 값(더하면 홈 표시줄 있는 폰에서 시안보다 34 커진다) / 되돌리려면 `BottomSheet.css.ts`.
- 🤖 Claude 판단 — 모달 기본 설명을 보조색 · 간격 4로(근거 프레임 `2322:89973` 하나) / 되돌리려면 `overlay-text.ts`.
- 🤖 Claude 판단 — 관객 PC 토스트도 아래 48(관객 PC 시안 없음) / 되돌리려면 `Toast.css.ts`.
- 🤖 Claude 판단 — 옛 `default` 모양 시트는 시안이 없어 아래 여백 그대로.

## 시안과 다른 곳 고치기 — 버튼 · 칩 · 입력 · 아이콘 공용 부품(2026-12-26, `parity-parts`, #639)

Ready 전수 비교(2026-12-26)의 공용 부품 38건. 시안은 Figma REST로 다시 읽었고, 고치기 전 · 후 빌드를 같은 화면(390 · 1440)에서 재서 비교했다. 35건 고침, 3건 판단 필요.

**원인이 같은 것**
- **테두리**: Figma 테두리는 상자 안쪽이라 여백 값에 들어 있다. CSS는 `border` + 여백이라 폭이 2 넓었다. 1px 테두리가 있는 상자는 `insideBorder()`(`src/ui/theme/inset.ts`)로 여백에서 1을 뺀다 — `Button` · `Chip` · `RemovableChip` · `FilterChip` · `TagButton` · `SelectButton` · `Accordion`.
- **줄인 아이콘의 선**: Figma는 아이콘을 줄여도 선 굵기를 유지한다. 24 원본을 16 · 18로 줄이는 곳은 `vector-effect: non-scaling-stroke`(날짜 · 시간 칸, 모바일 통계 카드 ↗).
- **작은 글의 줄 높이**: `<p>` · 표 칸 안의 `Txt`(span)는 부모 줄 높이 19.2가 이긴다. 그 자리의 부모에 `line-height: 0`(권한 안내 표 · 분홍 상자 · 초대 오류 · 로그인 안내).

**변경**
- 새 속성: `Button compact`(높이 30, [주문상세]) · `Chip wide`(좌우 10, 호스트 공연 카드 "준비중") · `SelectButton gap`(결제방식 16) · `Radio labelGap`(기본 10, 예매자 사유 목록 8) · `Dropdown placeholderTone`(새 호스트 만들기 "유형 선택" 검정).
- 아이콘: `search` 20 · `check` 20 추가, `add` · `minus` 12의 선 1 → 1.5. `circle-check` · `circle-request` · `circle-reject` filled는 DS `ic` 세트의 매끈한 원으로 바꾸고, 옛 손그림 원은 `*-v2`로 남겨 관객 셀프 체크인 맨 위 그림에만 쓴다(시안도 그 자리만 손그림).
- `QrCode`는 바탕을 그리지 않는다 — 밝은 바탕은 놓는 쪽 몫. 티켓 QR은 카드 `#F7F7F6` 위.
- `Accordion`은 위 줄이 이미 선을 그렸으면 자기 위 선을 비운다. 줄 간격 48.
- 고르는 칸은 열거나 골라도 테두리가 그대로다. 키보드 포커스는 바깥 보라 선.
- 아이콘 타입(`generate.mjs` → `IconSpec`): 변형 · 크기가 같은 이름을 한 줄로 묶었다. 허용 조합 336개는 같다. 낱개일 때는 아이콘마다 SVG 속성 전체가 합쳐져 타입 검사가 4GB 한도에 닿아 있었고, 이 PR의 아이콘 추가로 CI가 메모리 부족으로 죽었다(4.3GB → 1.4GB).

**결정**
- 🤖 Claude 판단 — 수량 1의 빼기는 평소 모양이지만 눌리지 않는다(`disabled` 그대로) / 근거: 시안이 수량 1에서도 검정 / 되돌리려면 `Counter`의 `data-at-min`.
- 🤖 Claude 판단 — 고르는 칸의 목록 줄 높이는 36 유지, 고른 줄 색만 고침 / 근거: Q286 ①.
- 🤖 Claude 판단 — 대시보드 포스터 칩은 PC의 D-day만 좌우 10, 나머지는 8 / 근거: PC 프레임만 옛 `Concert state chip`.

## 시안과 다른 곳 고치기 — 티켓 관리(2026-12-26, `parity-ticket`)

Ready 전수 비교의 티켓 관리 42건. 전부 다시 재서 고치고 390 · 1440에서 또 쟀다. 값은 PR 표에 있다.

**변경**
- 공용 `EditorParts`: 아래 버튼 글자 모바일 16 · PC 14, 두 버튼 사이 10. 기본 정보 · 상세 정보도 같이 바뀐다. `NoticeBox`: 두 줄이면 아이콘을 첫 줄에, 닫기 ✕ 선 2.
- 티켓 폼 `ToggleSection`: `contentGap`(머리 → 내용 간격) · `dimmedToggle`(판매된 티켓의 승인 토글 30%) 추가. `dimmed`는 제목 · 안내 글에만 걸린다 — ⓘ · 아래 선은 제 색.
- 가격 | 판매 수량 줄은 flex-wrap — 1280에서 수량 칸이 오른쪽 판을 침범해, 자리가 모자라면 가격 아래로 내려간다.

**결정**
- 🤖 Claude 판단 — 무제한일 때 수량 칸은 시안대로 흰 칸이라 쓸 수 있게 하고, 숫자를 쓰면 "수량 지정"으로 바꾼다 / 되돌리려면 `TicketFormFields.tsx` 수량 칸 `onChange` · `disabled`.
- 🤖 Claude 판단 — 오른쪽 판 위아래 여백은 12(네 장 중 `821:25116`만 16) / 되돌리려면 `TicketFormView.css.ts`.

## 시안과 다른 곳 고치기 — 공연홈 · 공연 상세 · 결제(2026-12-26, `parity-buy`)

Ready 전수 비교의 관객 화면 26건. 고치기 전 · 후를 같은 화면(390×797 · 1440)에서 쟀다. 25건 고침(`a11`은 숫자 글꼴만 판단 필요로 남김) · 1건 사실 아님(`a85` 줄 94 — Figma의 글자 상자 정수 반올림). 값은 PR 표에 있다.

**원인이 같은 것**
- **화면 세로 가운데**: 시안의 주문 완료 · 로그인은 머리를 뺀 본문이 아니라 화면 전체의 가운데다. 아래를 머리 몫만큼 더 비운다 — 모바일 `MOBILE_SCREEN_CENTER_OFFSET`(헤더 64 + 시안 상태 바 47), PC 상단 바 58.
- **포스터 옆 정보**: 포스터가 격자 두 줄에 걸쳐 남는 높이가 두 줄에 나뉘었다. 정보는 첫 줄 아래, 고지는 둘째 줄 위에 붙인다.
- **줄 높이에 안 들어가는 장식**: 달력 날짜 원 · 달력 아래 선 · 태그 패널 구분선은 높이를 차지하지 않는다(시안의 선은 높이 0).

**변경**
- 섹션 본문: 문단 사이 0. 에디터는 줄바꿈마다 문단을 만들어 줄마다 12씩 벌어졌다. 마크다운 본문은 문단과 문단 사이의 빈 줄만 빈 문단으로 남긴다(`render-section.ts`). 호스팅 편집기 · 미리보기 · 공지 상세도 같은 CSS라 함께 바뀐다.
- `intro-noise.svg`: Figma가 내보낸 `759:22571`의 필터 그대로, 바탕색만 뺐다. 342×258 타일을 이어 붙인다(위 "노이즈 효과는 CSS로 옮기지 않았다" 대체).

**결정**
- 🤖 Claude 판단 — 달력 머리 숫자는 Pretendard 유지, "년 · 월"만 Kartrider / 근거: Saira를 쓰지 않기로 한 디자이너 답(Q14) / 되돌리려면 `weekUnit`.
- 🤖 Claude 판단 — 옵션 별표는 모든 옵션에 / 근거: 서버가 모든 옵션 답을 요구한다(`option-form.ts`) / 되돌리려면 `OptionFields.tsx`.
- 🤖 Claude 판단 — 태그 목록을 못 읽었으면 패널이 열려도 [초기화] 줄을 남긴다 / 근거: 패널 안에 풀 방법이 없다 / 되돌리려면 `EventListView.tsx`.

## 시안과 다른 곳 고치기 — 주문내역 · 티켓 · 선물 · 알림(2026-12-26, `parity-mine`)

Ready 전수 비교의 관객 화면 33건. 전부 다시 재서 고치고 390 · 1440에서 또 쟀다. 값은 PR 표에 있다.

**변경**
- 티켓 카드 폭은 `CARD_WIDTH`(294 상한, 좁은 화면은 화면 폭에 비례) 하나로 티켓탭 · 선물 랜딩이 같이 쓴다.
- PC 입장 QR 층은 지금 카드의 QR 면만 보인다. 옆 카드는 아래 화면의 포스터가 비친다.
- 취소할 수 없는 주문(`cancelDisabled`)에도 예매취소 안내를 보인다. 승인거절 주문은 그대로 없다.
- `people` filled 24를 Figma `2371:43561`에서 추가했다.

**결정**
- 🤖 Claude 판단 — "아래 입금자명으로 입금해주세요"는 계좌가 있는 승인대기 · 승인완료 주문에만 / 근거: 거절 · 취소 · 환불 주문에 입금하라고 하지 않는다(시안은 승인거절 `2360:20804`에도 있다) / 되돌리려면 `OrderDetailPayment.tsx`.
- 🤖 Claude 판단 — 주문상세 옵션 별표는 모든 옵션에 / 근거: 서버가 모든 옵션 답을 요구한다(결제 화면과 같다) / 되돌리려면 `OrderDetailTickets.tsx`.
- 🤖 Claude 판단 — 주문 정보 80%는 값 글자에만, 옆 링크는 그대로 / 되돌리려면 `OrderDetail.css.ts` `summaryValue`.
- 예매취소 안내의 "취소기한 … 이전" 줄은 고지 문구라 넣지 않았다(판단 필요).
- 예매취소 안내의 "지금 취소할 수 있으며" 줄(⑤-b)은 취소할 수 있는 승인 대기 주문에만 보인다 — 취소 불가 주문에도 안내를 보이게 되어 조건에 `canCancel`을 더했다.
- 🤖 Claude 판단 — PC 읽은 알림 카드는 시안의 40% 대신 회색 토큰 그대로 / 근거: 40%면 시간 글자 대비가 1.29:1이라 접근성 검사에 걸린다(판단 필요) / 바꾸려면 `NotificationInboxView.css.ts`.

## 시안과 다른 곳 고치기 — 호스트 홈 · 기본 정보 · 상세 정보(2026-12-26, `parity-host`)

Ready 전수 비교의 호스트 쪽 38건. 고치기 전 · 후를 같은 화면(390 · 1440)에서 쟀다. 36건 고침 · 1건 사실 아님(`h33` — 글자 상자 크기 차이, 그려진 자리는 같음) · 1건 판단 필요(`h40`). 값은 PR 표에 있다.

**공용 부품**
- `Button`: 글자 옆 아이콘을 sm 16 · md 18 · Large 20으로 그린다(전에는 24 틀 그대로라 버튼이 6 넓었다). 아이콘만 있는 버튼은 24 그대로.
- `Dropdown` `sideOffset`(기본 4) · `Fab` `fabCorner`(오른쪽 21 · 아래 25) · `EmptyState` medium 버튼 아래 10 · 아이콘 `chevron-right-narrow` 20.

**결정**
- 🤖 Claude 판단 — 사진 없는 멤버의 캐릭터 색은 회원 번호로 정한다(보라 · 주황 · 회색 · 청록 차례) / 근거: 시안에 규칙이 없고 화면마다 다르다. 같은 사람이 늘 같은 색이게 / 되돌리려면 `memberAvatarColor`(`host-home-rules.ts`).
- 🤖 Claude 판단 — 권한 표의 "일반만 가 / 능"은 따라 하지 않고 한 줄로 둔다 / 근거: 폭이 모자라 낱말이 잘린 그림 / 되돌리려면 `HostMembers.css.ts` `guideRoleCol`.
- 🤖 Claude 판단 — 초대 대기가 여러 줄이면 마지막 줄만 선이 없고, 한 줄이면 선이 있다 / 근거: 시안 네 장이 그렇게 그려져 있다 / 되돌리려면 `pendingRow`.

## 가입할 때 닉네임 2~7자 검사(2026-12-26, `signup-nickname`, #274)

마이페이지만 2~7자를 보고 가입은 빈 값만 봐서, 긴 카카오 닉네임이 그대로 예매자명 · 입금자명이 됐다. 백엔드도 가입에 같은 검사를 넣었다(Backend #1070 — 400 `USER_400_10`, 서버 설정으로 켠다).

- 판정은 `features/shared/nickname.ts` `nicknameIssue` 하나를 가입 · 마이페이지가 같이 쓴다. 문구만 화면마다 다르다(이름표가 "이름" · "닉네임"). 길이는 서버와 같은 UTF-16 길이.
- 카카오 닉네임은 자르지 않고 채운다. 2~7자가 아니면 칸을 건드리지 않아도 처음부터 오류가 보인다(`prefilledNameInvalid`). 그 밖에는 전과 같이 칸을 떠난 뒤부터.
- 서버가 `USER_400_10`으로 거절하면 이름 칸 오류(`nameInvalid`). 이름을 고치면 풀린다.
- mock: 기본 가입 핸들러가 검사를 켠 서버처럼 답한다. 가짜 카카오에 "긴 닉네임" · "한 글자 닉네임" 사용자를 더했다.

**결정**
- 🤖 Claude 판단 — 문구 "이름은 2~7자로 입력해 주세요" / 근거: 가입 화면은 디자인이 없고(Q25) 이름표가 "이름"이다. 디자이너 답(Backend #1070에서 물음)이 오면 맞춘다 / 되돌리려면 `NAME_LENGTH_MESSAGE`.
- 🤖 Claude 판단 — 이름 칸에 `maxLength`를 두지 않는다(마이페이지는 있다) / 근거: 긴 닉네임이 채워진 채로는 글자를 바꿔 넣을 수 없고, 붙여넣은 긴 이름이 말없이 잘린다 / 되돌리려면 `RegisterOverlay.tsx` 이름 `Input`.

## 시안과 다른 곳 고치기 — 예매자 관리 · QR · 공연 준비 · 대시보드(2026-12-26, `parity-ops`)

Ready 전수 비교의 운영 화면 36건. 고치기 전 · 후를 같은 화면(390 · 1440)에서 쟀다. 34건 고침(그중 `h147` 돋보기는 #639가 먼저 고침) · 1건 사실 아님(`q56` — 전수조사가 잰 색은 가짜 카메라 영상 색, 바탕은 전부터 `#0A0A09`) · 1건 판단 필요(`q37` — PC 공연 이름 글자 크기 `q36`이 정해져야 자리가 맞는다). 값은 PR 표에 있다.

**자주 나온 원인**
- 글자 · 아이콘을 `inline-flex`로 두면 바깥 기본 글꼴의 줄 높이가 더해져 1~6px 밀린다(표의 ›, QR 제목 · 숫자 카드, 사유 창 제목). `display: flex`로 줄 상자를 없앤다.
- `DataTable`의 `width`는 칸 여백을 포함한다(PC 안쪽 칸 8 + 8, 첫 칸 16 + 8, 끝 칸 8 + 16). 체크박스를 그리지 않아도 칸이 줄지 않게 선택 칸은 44로 적는다.

**결정**
- 🤖 Claude 판단 — 공연이 시작됐고 입장한 티켓도 있는 주문은 "입장했거나 선물한 티켓이 있어…"를 먼저 보인다 / 근거: 시안 `2503:11005` / 되돌리려면 `useOrderDetail.ts` `ticketUsed`.
- 🤖 Claude 판단 — 모서리 0은 준비중 그림에만, 올린 포스터는 10 그대로 / 근거: 모바일 시안이 모두 준비중 그림이다 / 되돌리려면 `EventDashboardView.css.ts` `posterDefault`.
- 🤖 Claude 판단 — 호스트 탭의 선은 만들기 버튼 앞 24에서 끝난다(시안 766, 화면 791) / 근거: 버튼 크기가 시안마다 달라(`q12`) 버튼을 그대로 뒀다 / 되돌리려면 `HostingHomeView.css.ts` `tabLine`.

## 옵션 추가 시트 예시 질문에 학번 다시 추가(2026-12-26, `design-649`, #651)

Design Sync #649가 근거다. 같은 날 #633(#635)으로 뺀 질문을 디자이너가 프레임 여섯 장에 다시 넣었다.

**변경**
- `EXAMPLE_OPTIONS` 맨 위에 "학번을 입력해 주세요."(주관식)를 더해 세 개. 순서는 학번 → 어느 팀 → 뒤풀이, 문구 끝 마침표까지 프레임 그대로다. 옵션 가이드(`924:1281`)의 "예시1) 학번을 입력해 주세요"는 다른 프레임이라 그대로다.
- 이미 붙은 옵션이 모두 위로 모이던 것을 프레임(`940:13011` · `956:3525`)대로 고쳤다(`optionPickRowsOf`): 예시와 이름 · 형식이 같은 붙은 옵션은 예시 순서의 제자리, 예시에 없는 붙은 옵션만 위.

**결정**
- 🤖 Claude 판단 — 같은 질문이 둘 이상 붙어 있으면 그 자리에 모두 잇는다 / 근거: 프레임에 없는 경우이고, 붙은 옵션이 목록에서 빠지면 안 된다 / 되돌리려면 `optionPickRowsOf`.
- 🤖 Claude 판단 — 설명은 "학번을 숫자로 적어 주세요." / 근거: Figma에 없고 서버 필수(1~50자)라 #633 전 문구를 다시 썼다 / 되돌리려면 `example-options.ts`.

## 티켓 옵션 삭제 확인 창 문구 통일(2026-12-26, `design-653`, #654)

Design Sync #653과 같은 날 디자이너 답(Figma 코멘트)이 근거다. 모바일과 PC의 확인 창 문구가 달라 물어 둔 것(#579)과 판매된 옵션의 표시(#602)가 같이 정해졌다.

**변경**
- 확인 창: 카드 ✕와 상세 [옵션 삭제] 모두 "옵션을 삭제할까요? / 이 티켓에서 옵션이 삭제되고, 되돌릴 수 없어요."(`934:2034` · `956:6693`). 전부터 한 함수(`TicketCard` `removeOption`)라 문구만 바꿨다.
- 상세 버튼 이름은 폭과 상관없이 "옵션 삭제". 카드 ✕의 읽는 이름도 "<옵션 이름> 옵션 삭제"로 맞췄다(전에는 "옵션 빼기"). 판매된 티켓은 버튼과 이유 줄을 그리지 않는다(`943:2398` · `956:5957`). 카드 ✕는 전부터 없었다. 쓰지 않게 된 `removeLocked` · `lockedOnly` · `removeRow`를 지웠다.
- 상세를 연 사이 티켓이 잠기면 전과 같이 창 · 상세가 닫히고 카드에 이유가 보인다(화면 테스트를 더했다).

## 티켓 수정 환불 의무 안내를 흐리지 않게(2026-12-26, `design-655`)

Design Sync #655가 근거다. 판매된 티켓을 고칠 때도 환불 의무 안내를 읽을 수 있어야 한다는 디자이너 수정이다.

**변경**
- 판매된 티켓에서 환불 의무 제목 · 안내 글에 걸던 40%를 없앴다(`RefundObligationField`의 `dimmed`). 이름 · 가격 같은 다른 잠긴 칸의 흐림은 그대로다.
- 동의 칸은 전과 같이 체크된 채 잠겨 있고 저장 본문에 동의 값을 싣지 않는다. 약관 문구와 `AGREEMENT_VERSION`도 그대로다.
- QA `hosting-ticket` HT-10 · HT-10b가 흐리지 않은 것과 마우스 · 키보드로 못 바꾸는 것을 같이 본다.

**남은 차이**: 동의 문구 색은 DS Checkbox 비활성 색(`#B8B7B3`)이다. Figma는 `#141413`의 40%(흰 바탕에서 약 `#A1A1A1`)로 조금 더 진하다. DS 색을 이 화면만 바꾸지 않는다.

## PC 확인 창 342 — 시안이 앱과 같아짐(2026-12-26, Design Sync #658 · #659)

디자이너가 Q275 기본안(앱의 342 + ✕ + 꽉 찬 두 버튼)대로 시안을 고쳤다. 코드 변경 없이 값만 대조했다.

`dev:mock` 1440에서 네 창을 띄워 쟀다(Figma REST ↔ 앱).

| 창 | 판(Figma → 앱) | 제목 · 본문 자리 | 버튼 | ✕ |
|---|---|---|---|---|
| 상세 정보 탭 삭제 `1325:14881` | 342×174 → 342×174.6 | (24, 24) · (24, 53) 같음 | 144 + 142 → 143 + 143, 높이 45 · 사이 8 · r10 같음 | (298, 23) 24 같음 |
| 상세 정보 저장 없이 이동 `1331:838` | 342×160 → 342×160.2 | 같음 | 〃 | 같음 |
| 기본 정보 저장 없이 이동 `1588:53738` | 342×160 → 342×160.2 | 같음 | 〃 | 같음 |
| 기본 정보 저장 확인 `1595:2407` | 342×174 → 342×174.6 | 같음 | 〃 | 같음 |

- 버튼 폭은 앱이 두 칸을 같게 나눈다(시안은 144 · 142). 다른 확인 창과 같은 규칙이라 그대로 둔다.
- 모바일 시안 다섯 장은 아직 310이다(Q295).

## 기본 정보 태그 안내 문구 통일(2026-12-26, Design Sync #661)

Q245의 답이다. 폭마다 다르던 문구를 "공연과 관련된 태그를 선택해 주세요. (최대 10개까지 선택 가능)" 하나로 바꿨다. 쓰지 않게 된 `mobileOnly` · `desktopOnly` 스타일을 지웠다. 숫자는 전과 같이 `EVENT_TAGS_MAX`에서 온다.

`dev:mock` 확인: 1440 · 1024 · 390은 한 줄(폭 341, Figma 342), 360은 두 줄로 접히고 가로 넘침이 없다. Figma 모바일 입력 전 프레임(`748:33419`)만 "선택해주세요"로 붙여 쓰여 있어, 이슈 문구와 나머지 다섯 장을 따랐다.

## 티켓탭 캐러셀 e2e가 가끔 QR 창을 먼저 여는 경합(2026-12-26, `fix-e2e-tickets`)

`main` e2e 실행 51925578762에서 `[mobile] e2e/tickets.spec.ts:63` 하나가 실패했다. 제품은 정상이고 테스트가 카드를 누르는 방식의 문제다.

**원인**
- Playwright `click()`은 화면 밖 카드를 보이게 하려고 캐러셀을 먼저 스크롤한다. 이 캐러셀은 스크롤이 "지금 카드"를 바꾸므로, 다시 그리기가 클릭보다 빠르면 옆 카드가 아니라 가운데 카드를 누른 것이 되어 입장 QR 층이 열린다.
- 그대로 반복해서는 재현되지 않는다(480회 · CPU 스로틀 1 · 4 · 10배 모두 통과). 순서를 강제하면 늘 재현된다: `click({ trial: true })`만으로 `data-active`가 `true`가 되고, `click({ delay: 200 })`은 10번 중 10번 QR을 연다.

**변경**
- `e2e/support/carousel.ts` `centerCard` — 캐러셀이 멈춘 뒤 가운데 카드가 아니면 자동 스크롤 없이(`dispatchEvent('click')`) 넘기고 다시 멈출 때까지 기다린다. 티켓탭 카드를 넘기는 e2e · QA는 이것을 쓴다(`tickets` · `refetch-failure` · `overlay-back`, QA `tickets` · `gift` · `integration`).
- `tickets.spec.ts`는 옆 카드를 넘긴 뒤 QR 층이 없는지도 본다.
- `carousel.ts` `toLayerTicket` — 입장 QR 층 안에서 옆 티켓으로 넘기기. 층의 캐러셀도 같은 성질이라, 6개를 동시에 돌려 부하를 주면 "2번째 티켓으로" 버튼이 누르기 전에 사라졌다(모바일 40번 중 7번). 화면에 걸친 부분을 마우스로 바로 누른다.
- `overlay-back.spec.ts` 알림 벨 뒤로가기는 `/orders` 대신 `/events`에서 연다. 모바일 `/orders`는 하위 화면 헤더가 ☰를 숨겨서, 숨기 직전의 틈에 눌러야만 통과했다(20번 중 1번 실패).
- QA TIX-4의 층이 열린 단계는 `fullPage: false`로 찍는다. 전체 페이지 캡처가 층의 캐러셀을 밀어낸다(스크롤 271 → 168). 전에는 넘어가는 도중에 찍혀 드러나지 않았다. 창 높이만 바꿀 때는 밀리지 않는다.

## 체크인 — 백엔드 2.5.30 값 붙이기(2026-12-26, `checkin-2530`, Design Sync #627 · #664)

서버 값을 기다리던 두 곳을 GUI대로 채웠다. 백엔드 #1087(`giftCanceled`) · #1089(셀프 체크인 미리보기).

**호스트 체크인**
- `giftCanceled`가 `true`면 입장 완료 카드 설명이 "선물 대기 중이던 티켓이라 선물은 취소했어요."(`2521:21431` · `2521:21539`). 값이 없거나 `false`면 전과 같다.
- "티켓 번호로 입장" 결과 카드는 본인 확인 안내 아랫줄에 같은 문구를 더한다.

**셀프 체크인**
- 주소를 열면 PQ-5b로 읽기만 한다. 입장할 티켓이 한 장이면 포스터 · 공연 이름 · 일시 · 티켓 정보와 [입장하기](`2488:6920`), 여러 장이면 바로 고르기(`2488:6985`), 없으면 입장 요청 없이 있던 결과 화면. 입장 완료 · 모두 입장에는 `공연 이름 · 일시` 한 줄(`2488:7055` · `2497:7246`).
- 한 장일 때는 화면에 보인 티켓의 uuid를 같이 보낸다. 토큰만 보내면 그 사이 티켓이 바뀌었을 때 보이지 않은 티켓이 입장될 수 있다.
- 토큰은 쿼리 키에 남지 않게 `useMutation`으로 부른다. 미리보기 중 세션이 끊기면 토큰을 보관해 로그인 뒤 이어 간다.

**#664** — 번호 입장 여섯 상태 모두 카메라가 그대로라 [전체화면 전환]이 이미 있었다. 코드 변경 없이 QA `hosting-qr` QR-11로 고정했다(모바일 44 · 위와 오른쪽 16).

**🤖 근거 없이 정한 것**: 상태가 섞이면 입장할 수 있는 티켓만 · 하나도 없을 때 이유는 PQ-5와 같은 순서(선물 대기 → 이미 입장 → 취소 → 없음) · 미리보기 실패는 다시 시도 없이 공연 정보 없는 확인 단계로(5초) · 번호 카드의 두 줄 문구 · 포스터가 없으면 빈 상자, 이름이 없으면 "이름 없는 공연".

## 주문 금액 확인 · 계좌번호 형식 · 공연 취소 안내 숫자(2026-12-26, `order-2530`)

백엔드 Api 2.5.30(#1069 2번 · 8번)과 디자이너 답 Q247.

**주문 금액 확인**
- 주문 본문에 화면 총액 `expectedTotalAmount`를 늘 싣는다(무료 0). 값은 화면이 그리는 `orderTotalAmount` 하나에서 온다.
- `Order_400_31`이면 `useCheckout`의 `mutationFn`이 O-0을 다 읽은 뒤에 실패한다. 그동안 요청 중이라 확인 창과 폼이 잠겨 있고, 풀릴 때는 새 금액이 그려져 있다. 입력은 그대로고 다시 주문하지 않는다. 다음 제출은 새 `Idempotency-Key`다.
- O-0을 못 읽으면 "새 금액을 불러오지 못했어요"로 안내한다. 옛 금액을 새 금액이라고 하지 않기 위해서다. 다시 내면 서버가 또 막고 또 읽는다.
- 안내는 폼 맨 위라 [결제하기] 자리에서 안 보인다. 확인 창이 닫히면 안내로 스크롤한다.
- 주문 뒤 금액 다름 토스트(#598)는 남겼다. 서버가 중복으로 본 주문은 금액을 대조하지 않는다.

**티켓 입금 계좌번호**
- `TICKET_ACCOUNT_NUMBER_PATTERN`은 숫자와 하이픈만, 환불 계좌는 가운데 공백도 받는다. 서버 규칙이 서로 달라 나눠 둔다.
- 저장된 값과 같으면 형식을 보지 않는다. 옛 형식으로 저장된 티켓도 다른 칸을 고칠 수 있다.

**공연 취소 확인 창 — 결제한 주문**
- 유료 수는 GD-1 `orders.approvedPaid`(이슈 #669, 백엔드 PR #1102 — 배포 전)를 쓴다. 두 값은 스키마에서 선택 값이다.
- 값이 없는 옛 서버는 통계로 추론한다(`paidOrdersFromStats`): 승인 완료 0 또는 판매금액 0이면 0, 팔린 티켓이 두둥뿐이면 승인 완료 수. 무료와 섞였으면 수 없이 "결제한 주문은 환불 요청이 생겨요".
- 처음에는 창을 열 때 GR-1을 100건 읽어 셌다. 서버 값이 생겨 뺐다.
- `pendingApprovePaid`(승인 대기 유료)는 받기만 하고 더하지 않는다. 디자이너 답이 승인 완료만이라서다. 더할지는 Q247에 열린 질문으로 남겼다.
- 가짜 대시보드의 판매 수가 무료 승인 주문을 빠뜨려(재고를 줄이지 않는 시드) 실제로 팔린 매수 이상이 되게 고쳤다.

스테이징 시나리오 `full-cycle`의 캐러셀 두 곳도 #663의 `centerCard` · `toLayerTicket`으로 바꿨다(실행하지 않고 typecheck만).

## 공연 상세 — 구역 머리 · 판매정보 상자 · 길찾기 제거(2026-12-26, `design-673`, Design Sync #673~#677)

근거는 GUI Ready `759:12772` · `1948:25129` · `2543:3922`와 스크롤 상태 `2543:3784`다. #677은 #676과 같은 노드 · 같은 내용의 중복이다.

**구역 머리(`SectionHeading`)**
- 별과 물결선은 Figma 벡터를 SVG로 받아 그대로 옮겼다. 물결선은 넓은 폭에서 늘이지 않고 같은 경로를 340.5씩 옮겨 세 번 그린다. 두 끝의 높이가 같아 이어진다. `repeat-x`로 깔면 1배율 화면에서 소수점 위치의 선이 두 줄로 흐려져 쓰지 않았다.
- 섹션 사이 32는 `margin`이 아니라 앞 섹션 아래 12 + 다음 섹션 위 20이다. 섹션이 맞닿아 있어야 머리가 탭 줄 아래 20에 오는 순간 `useScrollSpy`가 넘어간다. 틈이 있으면 32에서 먼저 넘어갔다.
- 붙은 탭 줄과 머리 사이 12는 탭 줄의 안쪽 여백이다(모바일만). 그만큼 섹션의 `scroll-margin-top`도 56이다.

**판매정보**
- 상자는 `SaleInfoCard`, 본문은 `SaleInfoContent`다. 관객 화면과 호스팅 [미리보기]는 상자까지, 호스팅 편집의 고정 탭은 자기 회색 상자가 있어 본문만 쓴다. 본문의 글자 크기와 간격은 세 곳이 같이 바뀐다.
- 프레임 문구를 우리 문구와 글자 단위로 대조했고 같았다. 약관 제19조③ 굵은 문장도 같다.
- 중개자 고지(A-1)는 모바일에서 상자 안 마지막 묶음, PC에서 요약 표 아래다. 자리가 멀어 두 번 그리고 CSS로 하나만 보인다.

**🤖 근거 없이 정한 것**: PC의 머리 · 상자 · 간격은 모바일 모양(글자 크기는 전 그대로 16) · 물결선을 늘이지 않고 이어 그림 · "본문에 구역마다 제목넣기 X"의 해석(design-requests `2059063138` 4번) · 공유와 ↑의 Hover · Pressed 색 · 링크 밑줄("티켓탭" · "이용약관")은 프레임에 없지만 남김.

## 매진 · 판매종료 티켓 · 선물완료 티켓 · 지난 티켓 숨김(2026-12-26, `design-679`, Design Sync #679~#681 · #684 · #685)

근거는 GUI Ready `2569:17154` · `2569:17067` · `2569:20190`과 Figma 코멘트 답 `2059110716`이다. #686(길찾기 제거)은 #683에서 이미 반영돼 있어 코드에 남은 것이 없는지만 확인했다.

**살 수 없는 티켓(`TicketRowContent`)**
- 매진 · 판매종료 · 판매 중단을 한 갈래로 묶었다. 상태 칩이 있으면 글자를 회색으로 그린다. 카드는 #5F5E5A와 진한 회색 칩, 시트는 #B8B7B3과 옅은 회색 칩이다.
- 카드 바탕은 `:disabled`가 정한다. 눌리지 않는 조건과 모양의 조건이 같다.

**선물완료 티켓**
- 선물중과 같은 틀이고 칩 글자 · 제목만 다르다(`GIFT_CHIP` · `GIFT_TITLE`). 그림은 프레임의 벡터와 `gift.svg`를 좌표로 대조했고 같았다.
- 꺼진 선물 취소 버튼은 프레임이 DS Disabled(회색 바탕)가 아니라 Normal에 아이콘 색만 바꾼 것이라, 흰 바탕과 테두리를 덮어썼다. 읽어 주는 이름은 "선물 취소"다.

**지난 티켓 숨김(`visibleTicketGroups`)**
- 끝났고(`PAST`) 시작일의 자정이 지났으면 뺀다. 공지 바와 카드 찾기(`locateGift` · `locateTicketNo`)도 뺀 목록을 쓴다. 숨긴 묶음의 주문은 승인 공지에서도 뺀다(`noticeWithoutHidden`) — 서버 T-3은 지난 공연의 안 읽은 승인 알림도 계속 줘서, 카드가 없으면 풀 수 없는 공지가 남는다.
- 기준 시각은 렌더 시각이 아니라 목록을 받은 시각(`dataUpdatedAt`)이다. 서버가 `displayStatus`를 계산한 때와 맞고, 렌더마다 값이 바뀌지 않는다.
- 오늘 끝난 공연은 자정까지 남으므로 다가오는 공연 뒤로 보내는 정렬은 남겼다. 삭제된 공연을 맨 뒤로 보내던 갈래는 지웠다.

**🤖 근거 없이 정한 것**: 판매 중단도 같은 모양(글자는 그대로) · PC 예매 패널은 시트 모양 · 선물완료 PC는 선물중 크기 · 자정을 넘기는 공연은 끝날 때까지 보임 · 삭제된 공연은 숨김 · 시작 시각이나 상태를 모르면 보임.

## 입금 확인 창 고지 · 체크 빼기 + 판매정보 동의 문구(2026-12-27, `design-682`, Design Sync #682 · #584 3번)

근거는 GUI Ready `567:9468` · `1989:32426`과 백엔드 #584 댓글(운영 승인) · 사용자 승인 2026-12-27이다. 문구 · 자리 · 버전은 legal-copy "판매정보 동의 문구 · 2026-12".

- 고지 확인은 폼 칸이 아니다. `toOrderBody`가 두둥티켓이고 `agreeRefundPolicy`가 체크됐을 때만 `dudoongTicketNoticeConfirmed: true`를 싣는다. `DUDOONG_NOTICE_FIELD`와 확인 창 전용 검증 목록(`PRE_CONFIRM_FIELDS`)은 지웠다.
- PC 확인 창의 옛 덮어쓰기(좌우 16 · 카드 310)는 지웠다. 시안이 `2569:23133`으로 바뀌어 모바일과 같은 판이다.
- 거절(`Agreement_400_1`) 뒤 포커스는 `OVERLAY_EXIT_MS` 뒤에 옮긴다. 확인 창이 닫힘 애니메이션이 끝날 때 [결제하기]로 포커스를 돌려놓아, 바로 옮기면 되돌아간다(jsdom에는 애니메이션이 없어 단위 테스트로는 안 잡히고 e2e가 잡는다).

**🤖 근거 없이 정한 것**: 고지 자리(관제탑) · 거절되면 두 동의를 모두 풀고 칸 오류를 띄운 뒤 첫 동의 칸으로 포커스 · 고지 목록에 제목을 붙이지 않음(승인된 문구 밖이라).

## 시안과 다른 곳 고치기 — 호스팅 재비교 18건(2026-12-27, `parity-host-1227`, #736)

Ready 재비교에서 나온 호스팅 18건. 390 · 1440에서 고치기 전 · 후를 쟀다. 17건 고침 · 1건(PC 호스트 설정 저장 바 윗선 끝)은 화면 배율 1 · 2에서 전체 폭이 `#DDDCDA`로 같아 고치지 않았다. 값은 PR 표에 있다.

**알아 둘 것**
- 날짜 · 시간 칸 아이콘은 시안이 화면마다 다르다. 새 공연 만들기만 줄여도 선 2(`iconWeight="bold"`), 나머지는 1.33이 기본이다 — "줄여도 선 굵기를 유지한다"(2026-12 초 기록)는 새 공연 만들기에만 맞다.
- `space[7]`은 PC에서 48로 커진다. 시안의 40을 PC에 쓰려면 값으로 적는다.
- 앱은 `viewport-fit=cover`를 쓰지 않아 `env(safe-area-inset-bottom)`이 0이다. 시안의 아래 34는 값으로 둔다.
- Radix Select는 마우스로 골라도 코드로 포커스를 돌려줘 `:focus-visible`이 붙는다. `Tab`처럼 `useQuietPointerFocus`로 감춘다.
- Figma 글자 상자는 정수로 올림 · 반올림돼 소수점이 쌓인다. 칩은 숫자 뒤 1, 호스트 설정은 묶음 사이 39.2로 맞췄다.

**결정**
- 🤖 Claude 판단 — 모바일 티켓 폼 아래 간격은 기본 화면의 48 / 근거: 시안이 48 · 54 · 38로 갈린다 / 되돌리려면 `TicketFormView.css.ts` `body`.
- 🤖 Claude 판단 — 잠긴 체크박스 · 라디오 글자색(40%)은 부품에 넣어 모든 화면에 적용 / 근거: 티켓 수정 시안 / 되돌리려면 `Checkbox.css.ts` · `Radio.css.ts`.
- 🤖 Claude 판단 — 날짜 · 시간 칸의 기본은 얇은 선 / 근거: 쓰는 화면이 더 많다 / 되돌리려면 `DateTimeField` `iconWeight`.

## 공연 취소 안내 문구 — 결제한 주문에 승인 대기 유료 포함(2026-12-27, `design-739`, Design Sync #739 · Q247)

근거는 GUI Ready 가이드 `2638:7187`과 코멘트 `2018256084` 답이다. 창(`1912:3581` · `1912:4413`) 모양은 그대로고 분홍 안내 문구만 바뀐다.

- "결제한 주문" = GD-1 `approvedPaid + pendingApprovePaid`. 서버가 공연 취소 때 환불 요청을 만드는 기준(결제금액 0원 초과)과 같다.
- 문구는 앞부분(승인 완료 유무)과 뒷부분(결제한 주문 유무)을 따로 정해 잇는다. 승인 대기 유료만 있어도 "모두 거절되고, 결제한 주문 m건은 환불 요청이 생겨요."가 나온다.
- 안내 끝의 "취소하면 다시 되돌릴 수 없어요."는 창 시안에 있어 그대로 둔다(가이드 표는 앞 문장만 다룬다).

**결정**
- 🤖 Claude 판단 — 값이 없는 옛 서버는 승인 완료 · 승인 대기를 따로 추론하고, 하나라도 모르면 수 없이 안내 / 근거: 틀린 수보다 낫다. 승인 대기는 판매금액에 안 잡혀 티켓 종류로만 본다 / 되돌리려면 `paidOrdersFromStats`.

## 사진 없는 호스트 그림을 검정으로(2026-12-27, `host-default-black`, 코멘트 `2059160587`)

디자이너 답 "1. 검정으로 바꿔주세요 2. 낱말단위 줄바꿈 유지해주세요 3. PC 시안도 4 떨어져있게 바꿔놨어요". 1만 코드가 바뀐다 — `host-profile-default.svg`의 색을 회색(`#EEEEED` · `#DDDCDA`)에서 호스트 목록 시안(`2245:32972`)의 `#141413` · `#FFFFFF`로. 모양은 같다.

- 이 그림을 쓰는 곳: 공연 만들기 호스트 고르기 · 공연준비 홈 호스트 탭 · 호스트 홈 · 호스트 초대 수락 · 공연 상세 연락처 창.
- 관심 호스트 · 메뉴의 호스트 줄은 시안(`1175:20346` · `1047:19428`)이 캐릭터라 그대로 둔다.
- 부품 원본 `1452:40909`는 아직 회색이다. 다시 내보내면 회색으로 돌아가니 색을 확인한다.
- 초대 수락 시안(`1427:4596`)만 순검정 `#000000`인데 손으로 그린 원이라 부품 색 `#141413`을 따른다.

## 연락처 입력 규칙 · 새 호스트 만들기 모바일 간격(2026-12-27, `design-contact-1227`, #746, Q242 · Design Sync #743 · #744 · #745)

근거는 디자이너 답 셋(코멘트 `2010749955` · `2045048580` · `2059063145`)이다.

- 인스타그램 · 유튜브 · 오픈채팅은 링크로 열리는 값만 받는다. 판정은 보여 주는 쪽의 `contactLink(...).href`를 그대로 쓴다(`contactLinkError`, `host-fields.ts`). 규칙을 고칠 때는 `contact-link.ts`만 고친다.
- 폼의 처음 값(`defaultValues`)에 유형 · 값이 같은 줄이 있으면 이 규칙을 보지 않는다. 서버는 자유 입력을 받아 옛 값이 남아 있고, 연락처는 전체 교체라 한 줄만 고쳐도 옛 줄이 같이 가기 때문이다. 자리(순서)로 비교하지 않는다 — 앞 줄을 지우면 밀린다. 미리 채운 공연 문의처(Q76)도 처음 값이다.
- `contactError`에 두 번째 인자가 생겼다. `map(contactError)`로 넘기면 순번이 들어가므로 `(c) => contactError(c)`로 부른다.
- 새 호스트 만들기 모바일 간격은 세 자리 모두 12. 이름 · 소개글의 제목 ↔ 칸은 10이 아니라 8(DS Input 기본)이었다.
- 유튜브 핸들은 한글 등 유니코드 글자 · 숫자도 받는다(`YOUTUBE_HANDLE`, 3~30자 — 관제탑 요청). 링크는 인코딩한다. 유튜브는 한글 1~2자 핸들도 허용하지만 그런 핸들은 전체 주소로 적어야 한다.
- #743 · #744 · #745는 화면이 이미 시안과 같아 코드 변경이 없다.

**결정**
- 🤖 Claude 판단 — 세 유형의 오류 문구 / 근거: 시안에 없다 / 되돌리려면 `host-fields.ts` `LINK_ERROR`.

## "옵션 적용" · "승인 거절 사유" 띄어쓰기(2026-12-27, `docs/designer-1227c`, #751, Q72 · Design Sync #747 · #748 · #749 · #750)

- Nemin 메모 `2059245253`(`2615:3193`): 결제 화면 "옵션적용" → "옵션 적용", 주문상세 "승인거절사유" → "승인 거절 사유". 주문상세 "옵션 적용"은 이미 띄어 쓰고 있었다. 결제 화면 시안(`564:4156`)은 아직 "옵션적용"이지만 같은 라벨이라 같이 띄웠다(🤖).
- 메모 `2059244871`(`759:22015`, "6,000 원")은 `formatTicketPrice`가 이미 띄어 쓴다 — 바꾸지 않음.
- 이슈 넷은 시안 글자를 앱에 맞춘 것이라 코드가 이미 같다: #747 "공연이 없어요" · #748 "취소된 티켓이에요" · #749 "호스트 홈에 보이는 정보예요."(시안은 "정보에요" — 맞춤법대로 둠) · #750 발급된 티켓 모바일 표 머리글 "주문자 · 티켓 · 체크인"(시안은 세 칸 모두 "체크인"으로 남아 있음 — 코드 유지).

## 예매자 관리 연락처 검색 문구(2026-12-27, `design-752`, Design Sync #752)

- 390에서 자리 문구가 잘려 디자이너가 줄였다: "휴대전화 뒤 4자리 또는 전체"(글자 폭 155.7 · 칸 164). 안내 줄은 "(숫자 4개)"를 뺐다. 검색 규칙은 그대로(숫자 4개 = 뒤 4자리, 그 밖 = 전체 번호).
- 전체 번호로만 찾는 칸(일반 멤버 · 가린 공연 `2507:11684`)의 "휴대전화 전체 번호"는 바꾸지 않았다.

## 호스트 설정 이미지 칸 연필(2026-12-27, `design-754`, Design Sync #754)

- 사진이 있고 올리는 중이 아니면 상자 오른쪽 위 연필(원 32 · 아이콘 16 · 바깥 모서리에서 8), 그 밖에는 전과 같다(가운데 [이미지 업로드] · 올리는 중 회색 버튼 + 스피너). 못 불러온 사진도 "없음"으로 본다.
- 버튼은 하나를 모양만 바꿔 쓴다 — 이름("프로필 이미지 업로드")과 요소가 그대로라 스크린 리더 · 테스트가 같은 버튼을 찾는다.
- 상자에 테두리 1이 있어 `top` · `right`는 7이다(`insideBorder`).
- `Button round`를 DS `small-round`로 바꿨다. 옛 원형 34(대시보드 연필)는 쓰는 화면이 없었다.
- mock 사진 주소는 로컬에서 안 열려 `dev:mock`에서는 [이미지 업로드]로 보인다. 연필을 보려면 fixture 주소를 잠깐 열리는 것(data URI)으로 바꾸고 mock 서버를 다시 띄운다.

**결정**
- 🤖 Claude 판단 — PC도 연필 / 근거: 디자이너 답 "다 연필 버튼으로" / 되돌리려면 `HostImageField.tsx`의 `pencil`(폭에 따라 CSS로 나눠야 한다).

## 티켓 폼 — 무제한이면 수량 칸 막힘(2026-12-27, `design-755`, Design Sync #755)

- "무제한"이면 수량 칸이 회색으로 막히고, "수량 지정"을 고르면 열린다. 12-26에 정한 "흰 칸에 숫자를 쓰면 수량 지정으로 바뀐다"(🤖)는 이것으로 바꿨다.
- 적어 둔 숫자는 "무제한"으로 바꿨다가 돌아와도 남는다(전과 같다).
- 판매된 무제한 티켓은 라디오까지 막힌 채 그대로다(코멘트 `2059160581` 2번에서 물은 회색 칸과 같은 모양).

**결정**
- 🤖 Claude 판단 — 새 티켓 · PC에도 같이 적용 / 근거: 이슈의 규칙("무제한일 때 disabled")이 상태 규칙이고 폼이 하나다. 프레임은 모바일 수정 `2448:9394`만 바뀌었다 / 되돌리려면 `TicketFormFields.tsx`의 수량 칸 `disabled`.

## 상세 정보 탭 줄 — (+) 고정 · 스크롤 페이드(2026-12-27, `design-758`, Design Sync #758)

- 모바일(`2652:16989`): (+)는 줄 오른쪽 끝에 있고 탭만 민다. 탭 영역과 (+) 사이 8(전에는 24). 탭이 적어도 (+)는 오른쪽 끝이다.
- 흐림(`2653:1609` 폭 68, 흰색 0 → 100%): 탭 영역 끝에서 보이는 40만 같은 값으로 흐려진다. 흰 판을 덮지 않고 가림(mask)으로 해서 흐린 탭도 눌린다. 처음이면 왼쪽이, 끝까지 밀면 오른쪽이 꺼진다(`useTabScroll`).
- 고른 탭이 흐린 자리에 있으면 안쪽으로 옮긴다 — 새 탭을 더했을 때 `1336:957`의 자리와 같다. 탭을 지우면 첫 탭으로 가며 줄도 처음으로 간다(전에 따로 두던 처리를 합침).

**결정**
- 🤖 Claude 판단 — 왼쪽 흐림은 오른쪽을 뒤집은 같은 값 / 근거: 시안에는 처음 위치(오른쪽 흐림)만 있고 이슈 글이 "처음 위치로 돌아오면 왼쪽에는 페이드 없이"라 민 뒤에는 왼쪽도 흐려야 한다 / 되돌리려면 `EventDetailView.css.ts`의 `fadeStart`.
- 🤖 Claude 판단 — PC도 탭이 넘치면 같은 흐림 / 근거: 탭 10개면 1024에서 넘칠 수 있고 같은 부품이다. (+) 자리는 PC 시안(`767:40092`)대로 마지막 탭 뒤 24 / 되돌리려면 `editTabList`의 흐림을 모바일로 한정.
- 디자이너 답(코멘트 `2059160581`, 2026-12-27): 3번은 이 이슈, 1 · 2 · 4 · 5번은 시안을 개발대로 고침 — 코드 변경 없음.

## "섞임" 화면 다시 확인(2026-12-27, `mix-status`, 문서만)

- 디자이너 페이지에서 "섞임"인 공연홈 · 로그인 · 메뉴/헤더와 "와이어"인 호스팅 메뉴/헤더를 390 · 1024 · 1440에서 재서 Ready 프레임과 비교했다. **빠진 구현은 없고 표기가 낡았다.**
- 같은 값: 로고 헤더(`759:22453` — ☰ 24 · 로고 157.5 · 돋보기 306 · 티켓 342), 하위 화면 헤더(`1047:32383` — 64 · 뒤로 24), PC 상단 바(`1989:2786` · `1989:2767` — 높이 58 · 메뉴 134 · 아바타 1312 · [로그인] 1361×55), 드로어(`1047:19428` · `2386:24102`), 호스트 로고 헤더(`467:3192` — 로고만 시안이 가운데에서 4 오른쪽, 화면은 가운데).
- 디자인이 없는 것: 회원가입 창 · 로그인 처리 중/실패 · 404/에러. Ready 목록(544개)에 없다.

**결정**
- 🤖 Claude 판단 — 디자이너 페이지에서 회원가입 창을 로그인과 나눠 "없음"으로 / 근거: 로그인 화면은 다 GUI인데 창 하나 때문에 "섞임"이면 무엇이 필요한지 안 보인다 / 되돌리려면 `screens.json`에서 두 칸을 합친다.

## 예시 질문에 입금자명 · 환불계좌 · 판매정보 상자 바탕(2026-12-27, `design-761`, Design Sync #761)

- 옵션 추가 시트의 예시 질문이 다섯 개가 됐다: 학번 → **입금자명 → 환불계좌** → 어느 팀 → 뒤풀이. 근거는 디자이너 코멘트 `2059270807`과 **사용자 결정 2026-12-27**("약관과 문제없다" — 전에 제19조⑥을 이유로 뺀 것을 되돌림).
- 질문 글과 순서는 2026-12-26 전 판의 프레임(`931:1291` · `956:3281`)에 있던 그대로다. 지금 프레임 여섯 장은 아직 세 개라 디자이너에게 더해 달라고 답했다.
- 같은 이유로 뺐던 옵션 가이드 본문도 프레임대로 "주관식 질문으로 학번, 입금자명 등을 입력받을 수 있어요."(`924:1281` · `956:3157`).
- 추가 시트의 버튼은 몇 개를 골라도 [추가하기]다(전에는 "2개 추가하기") — 디자이너 코멘트 `2059271698`(`931:1356`). PC도 같은 시트라 같이 바뀐다.
- v1의 "승인 무료티켓 + 옵션에 계좌를 적어 입금받기" 안내는 계속 쓰지 않는다(legal-copy).
- 판매정보 상자(`2543:3922`, 카드 `2555:3886`)의 바탕이 연보라에서 옅은 회색 `#f7f7f6`이 됐다. 공연 상세와 호스팅 [미리보기]가 같은 상자다.

**결정**
- 🤖 Claude 판단 — 설명은 "입금하실 분의 이름을 적어 주세요." · "은행, 계좌번호, 예금주를 적어 주세요." / 근거: Figma에 없고 서버 필수(1~50자)다 / 되돌리려면 `example-options.ts`.
- 🤖 Claude 판단 — PC 판매정보도 같은 회색 / 근거: PC 프레임에는 상자가 없고 모바일 모양을 같이 쓴다(#676) / 되돌리려면 `SaleInfo.css.ts` `card`.

## PC 결제 화면 예매 안내 문구 · 상세에서 넘어올 때 밀림(2026-12-27, `checkout-notice`)

- PC 체크아웃 공연 요약(포스터 옆)의 표 아래에 구분선과 예매 안내 문구를 넣었다(GUI `2657:21622`, 화면 `2657:21133`). 전에는 판매정보 끝의 중개자 문장(A-5)과 뜻이 겹쳐 뺐고(코멘트 `2045055874`), 디자이너가 "그냥 넣기"로 답했다(`2059269688`).
- 공연 상세 PC와 같은 모양이다: 12 · 선 1(`surface/container`) · 12 · 13/400 `text/tertiary`. 모바일 결제 화면에는 시안에도 없다.
- 문구 컴포넌트를 `features/audience/event/ui/IntermediaryNotice`로 빼서 두 화면이 같이 쓴다. 판매정보의 A-5 문장은 그대로 둔다.

**결정**
- 🤖 Claude 판단 — 시안의 견본 글("본 공연은 두둥서비스를 이용하여…") 대신 legal-copy A-1 원문 / 근거: 공연 상세의 같은 자리(`1989:28333`)도 A-1이고 A-1이 운영 확정본이다 / 되돌리려면 `CheckoutEventSummary`에서 `IntermediaryNotice`를 뺀다.

**상세 → 결제 화면 밀림(사용자 제보 2026-12-27)**

같은 공연 요약이 넘어갈 때 사라졌다가 다른 자리에 나타났다. 원인 넷을 고쳤다.

- 결제 폼 조회를 기다리는 동안 공연 요약까지 감췄다 → 요약을 `CheckoutFrame`으로 빼서 조회와 상관없이 그린다. PC 두 열은 `CheckoutView.css` `layout` 격자가 잡고 폼은 `display: contents`로 그 칸에 들어간다.
- 주소가 바뀐 뒤 본문이 300ms쯤 비었다. 미리 받은 것이 없으면 `(app)` 레이아웃의 빈 `<Suspense>`가 먼저 커밋되고, React가 그 뒤 화면을 약 300ms 늦춘다(빌드 산출물에서 잰 값) → 페이지에 `<Suspense fallback={<CheckoutPending />}>`을 두고, 티켓을 고르면 상세가 `router.prefetch`로 뼈대를 받는다. **둘 다 있어야 한다** — fallback만 두면 10번 중 5번은 그대로 비었다.
- 1024~1439px에서 좌우 여백이 80이라 상세(40)와 달랐다 → `Container`와 같은 40, 1440부터 80.
- 포스터 폭 · 비율(193×273 고정)과 두 열 폭이 상세와 달랐다 → 상세와 같은 12열 식 · 282:400 · `contain`. 태그도 상세와 같은 표기(`toHashtags` — `#대학동아리`)로.

확인: 1440 · 1024에서 제목 · 표 · 안내 · 포스터 · 오른쪽 칸 좌표가 상세와 같다. 모바일은 두 화면의 배치가 원래 달라 "비지 않음"만 본다. 회귀는 `e2e/checkout.spec.ts` "상세 → 결제"가 프레임마다 잰다.

## 서버 에러는 서버 문구 그대로 토스트(2026-12-27, `error-toast`, 사용자 결정)

- 사용자: "이런 류의 자잘한 서버 알럿은 그냥 에러 메시지대로 토스트 띄우는 게 어때. 굳이 하나하나 다 체크하기보다는." — 코드별 문구를 화면에 쓰던 규칙(§11 옛 줄)을 뒤집었다. `code`로는 동작만 나눈다.
- `src/api/error-toast.ts`: `toastError`(공용 도우미 하나) · `REASON_OVERRIDES`(영어 · 내부 용어 · 한 코드에 문구 둘인 것만, Backend #1122 "제안" 칸. 백엔드가 고치면 지운다).
- 체크아웃: 폼 위 분홍 상자(`SubmitBanners`)와 [다시 시도] · [주문내역 확인]을 없앴다. 결과를 모르는 주문은 칸만 잠기고, 원래 버튼을 다시 누르면 확인 창 없이 남겨 둔 `Attempt`(같은 키 · 같은 본문)를 보낸다. `orderMayExist` · 키 유지 · `onHoldChange` · 금액 대조는 그대로.
- 나머지(선물 · 마이페이지 · 공연 취소/등록/수정/삭제 · 예매자 관리 · 멤버 · 티켓/옵션 · 번호 체크인 · 가입): 화면 안 안내와 우리 문구를 지우고 토스트로. 다시 읽은 화면이 답인 코드는 창을 닫는다(`'reread'`).

**허들**
- 선물 시트를 훅 상태(`blocked`)로 닫으면 다시 연 시트가 바로 닫혔다 → 동작의 반환값(`'reread'`)으로 닫는다.
- 끊긴 공연 취소는 확인하는 동안의 안내("결과를 확인하고 있어요")와 마지막 안내가 모두 토스트다 — 창은 열린 채 사유가 남는다.

**결정**
- 🤖 Claude 판단 — 체크아웃 모바일 토스트 자리 = 하단 버튼 줄(88) 위 16(`TOAST_BOTTOMS` 104) / 근거: 기본 자리는 하단 버튼을 가린다 / 되돌리려면 `CheckoutForm`의 `ToastBottomArea`를 뺀다.
- 🤖 Claude 판단 — QR 번호 체크인 · 예매자 관리 [입장 취소]의 두 문구(디자이너 답 2008391965)도 서버 문구로 / 근거: 더 새로운 사용자 결정 / 되돌리려면 `cancel-entrance-messages.ts`를 되살린다.
- 🤖 Claude 판단 — 가입 창의 제출 실패(검증 · 동의 거절 · 5xx)도 토스트, 정지 계정과 카카오 이메일 안내는 화면에 남김 / 근거: 앞의 것은 자잘한 알럿, 뒤의 것은 다음 행동이 화면에 있어야 한다.

## 서버 문구 덮어쓰기 표 제거(2026-12-28, `reason-copy`)

Backend #1130이 오류 문구 325개를 해요체로 바꿔(코드 · HTTP 상태는 그대로) `REASON_OVERRIDES` · `INTERNAL_CODE`를 지웠다. 이제 공용 토스트는 서버 `reason` 그대로다. 고정 문구는 셋만 남는다 — 검증 실패(`BAD_REQUEST`의 `reason`은 여전히 JSON) · 응답을 받지 못한 변경 · 빈 `reason`.

- `Order_409_1` · `Ticket_Item_409_1` · `USER_409_1`("암호화 키가 설정되지 않았어요")도 남기지 않았다. 던지는 곳은 암호화 변환 서비스 셋뿐이고, 부르는 곳은 운영 어드민 배치(`AdminEncrypt*UseCase`)뿐이며 모두 `requireSuperAdmin`을 먼저 거친다.
- 가짜 백엔드 · 테스트 · QA · e2e에 적힌 서버 문구를 코드 → 문구 짝을 맞춰 새 문구로 바꿨다. 입력 검증 기본 문구와 스프링 기본 400(`FRAMEWORK_BAD_REQUEST`)도 같이 맞췄다.
- 재고 부족은 "남은 티켓이 부족해요."(덮어쓴 문구)에서 서버의 "지금 예매할 수 있는 티켓이 부족해요."로 바뀐다. 구매 · 신청 · 호스트 승인에 모두 나가는 문구다.
- 새 코드: `HOST_409_1`(v1 초대 수락만) · `USER_400_7`(운영 어드민만)은 v2 화면에서 나지 않는다. `USER_400_11`(마지막 최고 관리자 탈퇴)은 마이페이지 탈퇴에서 서버 문구 토스트 — 따로 만들 동작이 없다.

## 알림함 붉은 점 — "봤음"을 서버에 저장(2026-12-28, `notif-seen`, Backend #1110)

- 창 목록이 보이면 PN-4(`POST /me/notifications/seen`)로 그 창의 가장 큰 알림 id를 남긴다(`useMarkSeen`). 벨 · 창 탭의 점은 GN-2 `hasNewAudience` · `hasNewHost`만 본다. 브라우저 저장(`seen-notifications.ts`)과 점을 정하려고 GN-1을 창마다 5건 더 읽던 것을 지웠다.
- 실패는 토스트하지 않는다. 점이 남고 다음에 열 때 다시 보낸다.

**허들**
- 서버는 "창에 새 알림이 있는지"만 주고 **마지막으로 본 id는 주지 않는다**. 카드의 점(이번 방문 동안 남음)은 PN-4를 보내기 전의 값으로 정해야 해서, GN-2가 정해질 때까지 PN-4를 미룬다 — 바로 보내면 늦게 온 GN-2가 이미 "새 알림 없음"이라 카드 점을 잃는다.
- PN-4를 보내는 중에 [모두 읽음]을 누르면 PN-4 응답의 안 읽은 수는 읽기 전 값이다 → PN-3과 같은 `scope`로 하나씩 보내고, 읽음이 기다리면 그 창의 점만 바꾼다.

**결정**
- 🤖 Claude 판단 — 새로고침한 뒤 새 알림이 있는 창을 열면 안 읽은 카드 **모두**에 점(전에 본 안 읽은 카드 포함) / 근거: 어느 것이 새것인지 서버가 주지 않는다. 같은 탭에서 다시 열 때는 메모리의 id로 새것만 가린다 / 정확히 하려면 GN-2에 마지막으로 본 id가 있어야 한다.
- 🤖 Claude 판단 — `hasNew*`가 없는 응답은 점 없음으로 읽는다(zod `default(false)`) / 근거: 벨 조회가 통째로 실패하면 [모두 읽음] 활성에 쓰는 안 읽은 수까지 잃는다.
- 🤖 Claude 판단 — 옛 브라우저 키 `dd:seenNotifications`는 지우는 코드를 두지 않는다 / 근거: 아무도 읽지 않는 작은 값(회원 번호 · 알림 id)이다.

## 상세 정보 저장 — v1 본문은 원문 그대로(2026-12-28, `section-format`, B108 · 전수 리뷰 5-6)

- 섹션 하나만 고쳐 저장해도 v1(MARKDOWN) 본문이 모두 에디터 HTML로 바뀌던 것을 막았다. `SectionInput.source`가 서버 원문을 들고 있다가 본문을 고치지 않았으면 `MARKDOWN`으로 그대로 돌려보낸다. 20,000자 검사는 HTML로 보낼 섹션에만.
- 저장 응답으로 원문을 맞춘다(서버가 한 번 정리한다). 저장 중에 이어 쓴 폼도 `withSavedSources`가 맞춘다.
- `Event_400_32`: 서버 문구 토스트 → GE-5를 다시 읽어 서버에 없는 원문만 최신 본문으로(`withLatestSources`). 쓰던 글은 남는다. 최신 섹션은 하나씩만 짝짓고(이름 · 본문이 같은 탭이 둘이어도), 본문이 바뀐 섹션의 에디터만 새로 만든다. 그사이 이미지를 올리는 중이면 다음 저장으로 미룬다(#766 리뷰).
- 가짜 백엔드 PE-6이 원문 일치 · 복제 금지 · `Event_400_32`를 따른다(백엔드의 저장 전 정리는 흉내 내지 않는다).

**허들**
- 목록 · 이미지로 끝나는 본문은 에디터를 **누르기만 해도** Tiptap이 끝에 빈 문단을 붙이고 `onUpdate`를 부른다. 그대로 두면 누르기만 한 v1 본문이 고친 것이 된다 → `transaction.docChanged`일 때만 알린다. 이 조건을 빼면 e2e `hosting-forms` "v1 본문을 누르기만"이 실패하는 것을 확인했다.

**결정**
- 🤖 Claude 판단 — 고쳤다가 되돌려도 고친 것으로 본다(HTML로 저장) / 근거: 에디터를 거친 HTML은 되돌려도 처음 값과 달라 원문과 견줄 수 없다 / 되돌리려면 에디터의 처음 HTML을 기억해 같아지면 `source`를 되살린다.
- 🤖 Claude 판단 — `Event_400_32` 뒤 최신 섹션은 제목으로 찾는다. 없으면 화면에 보이던 HTML로 남긴다 / 근거: 저장마다 섹션 id가 바뀐다 / 되돌리려면 `withLatestSources`.

## 공연 둘러보기 정렬 메뉴 — 공연임박순 · 최근등록순(2026-12-27, `sort-recent`, Design Sync #672)

- 고정 라벨이던 "공연임박순"이 메뉴가 됐다(`2168:5503`). 최근등록순은 서버 `sort=RECENT`(백엔드 #1126, B106 답).
- 관심 호스트 · 주문내역 · 알림함이 쓰는 `SortButton`을 그대로 쓴다. 이 화면은 라벨이 12라 `size="sm"`을 더했다. 메뉴는 시안과 같다(116×84 · 항목 28 · 글자 14 · 버튼 아래 8).
- 정렬도 태그 · 검색어 · 지난공연보기처럼 주소에 둔다(`?sort=RECENT`). 정렬을 바꿔도 필터가 남고, 필터를 바꾸거나 [초기화]해도 정렬이 남는다. 기본은 주소에도 요청에도 쓰지 않는다.
- 겹쳐 온 `eventId`는 이미 있던 `flattenPages`가 한 번만 남긴다. 최근등록순 경우를 테스트로 더했다.
- 이슈의 태그 문장(✕는 그 태그만, [초기화]는 모두)은 지금 동작과 같다. 코드 변경 없음.
- 백엔드는 dev에만 있다. 스테이징이 `RECENT`를 받기 전에 머지하면 최근등록순을 고를 때 목록이 에러가 된다.

**결정**
- 🤖 Claude 판단 — PC에도 같은 메뉴 / 근거: 이슈 프레임은 모바일뿐이지만 PC 프레임(`1979:2271` · `1970:2106`)에 같은 정렬 버튼이 닫힌 모양으로 있다 / 되돌리려면 `EventListView`에서 PC만 고정 라벨로.
- 🤖 Claude 판단 — 결과 없음의 "이런 공연은 어때요?"는 고른 정렬과 상관없이 공연임박순 / 근거: 추천은 조건 없는 목록 앞 6개로 정해 둔 것이다(Q91) / 되돌리려면 `useRecommendedEvents`에 정렬을 넘긴다.

## QR 체크인 — 체크인 마감 임박 안내(2026-12-29, `design-769`, Design Sync #769 · #665 · Q335)

- 입장률 아래 · 탭 위 노란 상자(`CheckInClosingNotice`). 두 탭에 모두 보이고 전체화면에는 없다. `NoticeBox`에 버튼 자리(`action`)를 더했다 — 모바일은 글 아래, PC는 오른쪽 끝(CSS).
- 규칙은 `qr-check-in-rules.ts`: `nextClosingAfter`(종료보다 뒤인 첫 22:00 · 23:00), `checkInClosingOf`(OPEN만 · 종료 1시간 전부터 마감까지), `checkInClosingMessage`(오늘 · 내일).
- 켜 둔 화면에서도 나오도록 `useNowMinute`(분이 바뀔 때만 다시 그림)를 새로 만들었다. 말단 컴포넌트만 다시 그려 카메라에는 닿지 않는다.
- 알림 영역(`role="status"`)은 비어 있을 때도 둔다 — 나타날 때 한 번 읽히고, 문구가 그대로면 다시 읽지 않는다.
- 가짜 백엔드: `setStoredEndAt`, `pnpm dev:mock`의 `/api/__mock/check-in-closing?minutes=30&role=GUEST`. QA QR-12는 브라우저 시각을 고정해 찍는다.

**결정**
- 🤖 Claude 판단 — 마감 시각이 지나면 안내를 감추고, 5분 뒤 공연 상태를 한 번 다시 읽는다. 그래도 OPEN이면 다음 배치 시각으로 넘긴다 / 근거: 화면이 아는 OPEN은 마감 전에 읽은 것이라 이미 닫혔을 수 있다. 바로 다음 시각을 말하면 틀린 안내가 된다 / 되돌리려면 `checkInClosingOf`의 `statusAt` 판정과 `CLOSING_GRACE_MS`를 뺀다.
- 🤖 Claude 판단 — [종료 시각 변경]은 기본 정보 화면 맨 위로 간다(종료 시각 칸으로 바로 가지 않음) / 근거: 칸으로 보내는 장치가 없다 / 되돌리려면 기본 정보 화면에 주소 조각을 더한다.

## 확인 창 본문 글자 14(2026-12-29, `design-770`, Design Sync #770)

- `src/ui/theme/overlay-text.ts`의 `popup` 기본값을 `labelSm` → `labelMd`로 바꿨다. `Popup`과 `openConfirm`(popup)이 모두 따라온다. 색 · 제목 아래 8 · 안쪽 24 · 버튼까지 24는 DS와 이미 같아 그대로다.
- 주문 확인 창(`variant="summary"`)은 두었다. 옛 근거 `567:9756`은 파일에서 없어졌고, 지금 Ready 프레임 `567:9468`(창 `2251:13526`) · PC `1989:32426`(창 `2569:23133`)의 설명은 `Label/sm` 12다. `CheckoutForm`이 이미 12로 덮고 있다.
- 바텀시트 · 큰 모달 설명은 건드리지 않았다.
- GUI Ready 확인 창 중 24장은 본문이 아직 12다(인스턴스 덮어쓰기 · 로컬 `확인 다이얼로그` · 직접 그린 권한 변경 창). 지시대로 DS를 따랐다. 목록은 PR 본문.

## 결제 화면 취소 기한 한 줄(2026-12-29, `refund-deadline`, B76 · Q253 · Q254)

- 백엔드 답(Backend #969, 2026-12-06)이 문서와 화면에 반영되지 않은 채 남아 있었다. 모바일은 "취소 기한 / 공연 시작 전 까지" + "공연 시작 / {일시}" 두 줄을 "취소 기한 / {공연 시작 일시} 이전까지" 한 줄로 바꾸고, PC 판매정보에서는 두 줄을 뺐다(시안에 없고 목록 1번이 같은 내용).
- 동의 문구는 그대로다("(필수)" · ③ ", 입금자명·환불 계좌"). `AGREEMENT_VERSION`도 그대로.
- 주문 취소 화면(`OrderCancelNotice`)의 "취소 기한" · "공연 시작" 두 줄은 시안(`2390:33250`)이 두 줄이라 건드리지 않는다.

## 토스간편송금 흐름(2026-12-29, `toss-transfer-1229`, 사용자 요청 · Q341)

- 고르기 → 확인 창 [주문하고 토스로 송금하기] → 주문 생성 → 완료 화면에서 송금(휴대폰은 토스 앱 버튼 + 한 번 자동 열기, PC는 QR) → 승인 대기 주문상세에서 다시 송금. 계좌이체 · 무료는 그대로.
- `model/toss-transfer.ts`(은행 표 · 링크 · 자동 열기 예약) · `model/useCanOpenTossApp.ts`(기기) · `ui/TossTransfer.tsx`(버튼 / QR, 완료 화면과 주문상세가 같이 씀) · `OrderCompleteView`의 `TossOrderComplete`. 은행 표의 근거는 tech-decisions §22 "토스 송금 링크".
- 화면은 있는 부품으로만 만들었다: `Button` · `InfoRow` · `QrCode` · 확인 창의 흰 카드(`summaryCard`). 새 모양은 QR을 담은 카드 하나.

**결정**
- 🤖 Claude 판단 — 송금은 완료 화면 안에서 / 근거: 주문이 만들어진 뒤에만 열리는 주소라 순서가 지켜지고, 토스에 다녀오거나 새로고침해도 같은 화면이다 / 버린 것: 결제 화면 위 팝업(탭이 새로 열리면 사라짐), 송금 전용 페이지(완료 화면과 겹침) / 되돌리려면 `OrderComplete`의 `tossLink` 분기를 뺀다.
- 🤖 Claude 판단 — 토스 주문의 완료 화면에는 그림을 빼고 송금 버튼 · QR을 위에 / 근거: 할 일이 남았고, 작은 휴대폰에서도 버튼이 첫 화면에 보여야 한다 / 되돌리려면 `TossOrderComplete`에 `Illustration`을 넣는다.
- 🤖 Claude 판단 — 문구는 송금 전후에 모두 맞는 말만("호스트가 입금을 확인하면 티켓이 발급돼요") / 근거: 서버는 입금 여부를 모른다.
- 🤖 Claude 판단 — 기기는 `(pointer: coarse)`, 처음 판정을 붙든다 / 근거: 폭이면 좁힌 PC 창에 안 되는 버튼, UA면 아이패드가 맥 / 되돌리려면 `useCanOpenTossApp`.
- 🤖 Claude 판단 — 추정 은행 6개는 보이고 자료 없는 3개는 숨긴다 / 되돌리려면 `TOSS_BANK` 표.
- 🤖 Claude 판단 — QR은 토스 스킴 그대로, 두둥 중간 페이지 없음 / 근거: 로그에 계좌가 남거나 사칭 송금 링크가 된다.

**확인 못 한 것**: 실기기(토스가 열리는지 · 은행이 채워지는지 · 기본 카메라로 QR · 카카오톡 안). QA CHK-7.

## 아이폰 실기기 확인에서 나온 문제 고치기(2026-12-31, `device-fix-1231`, 사용자 요청)

- **A. 바텀시트 입력칸이 화면 밖으로 사라짐** — `src/ui/hooks/useSheetKeyboard.ts`. vaul 1.1.2 `repositionInputs`는 시트를 키보드 높이만큼 올리면서 Safari가 화면을 민 만큼(`visualViewport.offsetTop`)을 빼지 않아 두 번 올라간다. iOS가 `visualViewport`로 알려 주는 숫자를 Chromium에 넣어 재현: 확대 1.143(16 ÷ 14) + 끝까지 밀림이면 시트 아래 끝이 보이는 화면 위에서 59px(사용자 캡처에서 잰 값 약 63px).
- **확대를 없애도 남는 문제**: 확대 · 밀림 없이 키보드 336만으로도 시트가 404로 줄면서 제목 · 설명 · 버튼이 자리를 다 차지해 본문이 0이 됐다. 키보드 높이가 두 번에 나눠 오면(60 넘게) vaul의 열림 표시가 뒤집혀 시트가 원래 높이로 돌아가 위가 잘렸다. 그래서 확대와 상관없이 따로 고쳤다.
- 고친 방식: 시트 자리를 보이는 범위의 아래 끝에 맞추고, 키보드가 있는 동안 시트 전체가 스크롤되고 버튼 줄만 아래에 남는다. vaul의 인라인 `height` · `bottom`은 css `!important`로 덮는다. `repositionInputs`는 켜 둔다 — 끄면 Safari가 화면을 밀지 않게 하는 처리와 스크롤 잠금도 같이 꺼진다.
- **B. 입력칸을 누르면 확대 — 이 PR에서 뺐다.** iOS는 글자가 16px보다 작은 입력칸을 누르면 화면을 확대하고, 우리 입력칸은 14다. **사용자 결정(2026-12-31)**: 아이폰만 16으로 다르게 하지 않고, Figma 시안을 먼저 16으로 바꾼 뒤 모든 기기에 반영한다. 입력칸 목록은 PR #780 "나중에 할 것". 그래서 A는 확대가 일어나는 상태를 기본으로 보고 확대 배율이 있는 테스트를 둔다.
- **C. 결제 첫 에러 칸** — 포커스를 옮기는 코드는 있었고 Chromium은 그때 스크롤도 해 준다. 포커스해도 스크롤하지 않는 브라우저에서는 변화가 없어 보여, `src/utils/focus-field.ts`가 직접 스크롤한 뒤 포커스한다. 이미 보이면 움직이지 않는다.
- **D. 공유 시트** — GUI 파일(2026-12-31 판) 전체에서 "공유 · 링크 복사 · 카카오톡 · 다른 앱"이 든 이름 · 글자를 찾음: Ready 안의 공유 버튼은 선물링크 화면(`908:13105` · `908:21508` · `2322:90227`)뿐, 공연 공유 시트는 없다. 코드는 그대로.

**결정**
- 🤖 Claude 판단 — 키보드가 있는 동안 제목 · 설명도 같이 스크롤 / 근거: 작은 아이폰은 제목 · 설명 · 버튼만으로 자리가 찬다 / 되돌리려면 `BottomSheet.css.ts` 끝의 `withKeyboard` 규칙.
- 🤖 Claude 판단 — 첫 에러 칸은 화면 가운데로 / 근거: 고정 머리와 하단 바 어느 쪽에도 가리지 않고 칸 이름과 에러 글이 같이 보인다.

**확인 못 한 것**: 실제 아이폰 키보드 · 자동 확대(이 맥에는 iPhone 시뮬레이터가 없다).

**이어서 고침(2026-12-31, `sheet-reveal-1231`, 시뮬레이터 확인 — iPhone 17 · iOS 27.3 Safari)**
- 위 수정만으로는 예금주 칸이 여전히 버튼 줄 뒤에 가려졌다. 이 Safari는 `interactiveWidget: 'resizes-content'`를 따라 키보드가 올라오면 기준 높이가 714 → 384로 줄어, "기준 높이 − 보이는 높이"가 0이라 키보드로 보지 못했다.
- `useSheetKeyboard`가 키보드 없을 때의 높이(가장 컸던 딤 높이)를 기억해 견준다. 키보드로 보는 최소 높이 60 → 120(주소창이 접히고 펴지는 것과 가르려고). 딤 높이가 늦게 줄 수 있어 `ResizeObserver`로도 다시 맞춘다. Android Chrome도 같은 방식이라 같이 적용된다(안드로이드 실기기는 안 봄).
- 시뮬레이터에서 본 것: 예금주 · 계좌번호 칸과 버튼이 키보드 위 · ∧ ∨ 이동 · 시트 스크롤 · 키보드 내리면 제자리 · 결제 화면 첫 빈 칸 이동.
- 남는 것: 확대가 남은 채 키보드를 내리면 시트 버튼이 보이는 범위 아래로 조금 밀려 화면을 밀어야 보인다 — 입력칸 글자를 16으로 바꾸면(확대 없음) 사라진다.

## 주문하다 로그인이 풀렸을 때(2026-12-31, `issue-783-expired-order`, 이슈 #783)

- **원인**: 주문 요청이 401이면 `handleSessionLost`가 바로 `/login/expired`로 보내고 체크아웃은 아무 말도 하지 않았다. 돈을 먼저 보낸 관객은 주문까지 된 줄 안다.
- **안내**: `features/shared/auth/model/expired-notice.ts`. 주소에는 코드(`?notice=`)만 싣고 문구는 표에서 고른다. 결과를 모르는 동안 체크아웃이 `order-unknown`을 걸어 두고(`holdSessionLostContext`) — 다른 조회가 먼저 401을 받아 이동해도 실린다 — 주문 요청 자신이 첫 시도에 401이면 catch에서 `order-not-placed`로 바꿔 한 번 더 이동한다(같은 틱이라 앞 이동은 시작하지 않는다).
- **로그인 확인**: 두둥티켓은 [결제하기] → 검증 → GM-1 → 확인 창. `null`이거나 조회가 **취소**됐을 때만 막는다 — 세션 상실이 캐시를 비우면 돌던 조회는 `null`이 아니라 `CancelledError`로 끝난다(PR 리뷰에서 찾음).
- 세션 표시(`dd:session`)가 없던 탭의 주문 401은 전에는 토스트만 떴다. 이제 같은 만료 화면으로 간다.

**결정**
- 🤖 Claude 판단 — 접수 여부를 모르면 로그인 뒤 주문서가 아니라 주문내역으로 / 근거: 빈 주문서로 돌아오면 또 주문 · 입금하기 쉽다 / 되돌리려면 `ORDER_UNKNOWN`의 `returnTo`를 뺀다.
- 🤖 Claude 판단 — 로그인 확인은 3초까지만 기다린다 / 근거: 스테이징이 10초 넘게 멈출 때 결제를 막지 않는다. 늦게라도 풀린 것이 확인되면 그때 만료 화면으로 간다 / 되돌리려면 `SESSION_CHECK_WAIT_MS`.
- 🤖 Claude 판단 — 문구 · 모양(Q342).

**범위 밖**: 다시 로그인하면 폼에 적은 답(옵션 · 결제방식 · 동의)은 사라진다. 티켓 · 수량은 남는다.

## 스테이징 QA 고치기 #784 · #782-1 + 디자이너 답 2건(2026-12-31, `issue-784-fixes`)

- **784-1 거절 띠** — 공연 취소로 거절된 주문도 같은 띠라 "티켓 주문이 거절·취소되었습니다."로. 처음 쓴 "…거절되거나 취소되었습니다."(217px)는 390에서 [티켓보기]와 겹쳤다(자리 191px). 글자 칸에 `overflow`가 없어 넘친 글자가 링크를 덮던 것도 고쳤다(더 좁은 폭은 말줄임). QA TIX-11이 글자와 링크의 겹침을 잰다.
- **784-2 나가기 확인** — 새 호스트 · 새 공연에 `useLeaveGuard`. 일부러 뺀 결정은 문서 · 코드에서 찾지 못했다. 쓴 것이 있을 때만(`isCreateHostTouched` · `isCreateEventTouched`), 만들고 넘어가는 이동은 묻지 않는다.
- **784-3 오프라인** — 끊긴 채 새 화면을 열면 조회가 실패가 아니라 멈춤(TanStack Query `networkMode: 'online'`)이라 뼈대만 남았다. `src/app/OfflineNotice.tsx`가 2초 넘게 끊기면 토스트를 띄우고 연결되면 지운다. 조회는 저절로 이어진다. 변경의 `networkMode: 'always'`는 그대로. `e2e/offline.spec.ts`는 고치기 전 코드에서 실패하는 것을 먼저 봤다.
- **782-1 지난 공연** — 모바일 아래 버튼 글자 "지난 공연이에요"(비활성 그대로). 재고 조회를 기다리지 않게 공연 상태(`displayStatus`)로 정한다.
- **디자이너 답** — 읽기 전용 안내는 `ReadOnlyNotice`(노란 상자) 하나로, 공연 스코프 껍데기가 아니라 화면마다 제목 아래에 둔다. 정산중 QR [호스트가 스캔]에서는 그리지 않는다.

**결정**
- 🤖 Claude 판단 — 끝난 공연 회색 줄도 노란 상자로 / 근거: 답은 일반 멤버 안내에 대한 것이지만 같은 자리에 두 모양이 섞인다 / 되돌리려면 `ReadOnlyNotice`.
- 🤖 Claude 판단 — 대시보드 · 티켓 폼 · 예매자 관리의 일반 멤버 안내도 같은 상자 / 근거: 같은 문구가 화면마다 달라지지 않게.
- 🤖 Claude 판단 — 오프라인 토스트는 위쪽, 2초 뒤 / 근거: 아래는 하단 버튼을 가리고, 잠깐 끊김에 깜빡이지 않게 / 되돌리려면 `OfflineNotice`.
- 🤖 Claude 판단 — PC 구매 버튼 글자는 그대로 / 근거: 바로 위 옵션 칸에 같은 말이 있다.
- 🤖 Claude 판단 — 새 공연의 단계 사이 이동은 묻지 않음 / 근거: 값이 남는다. 브라우저 뒤로가기는 전처럼 막지 않는다(Q219).

**남은 것**: 실제 휴대폰에서 끊김은 안 봤다.

### 공연 상세 빈 항목 숨기기(2027-01-01, #782-2 · Q343)

- 사용자 결정 "숨겨": 관객 공연 상세는 내용이 있는 섹션만 탭과 본문을 그린다(`toSectionTabs`). 에디터가 남기는 `<p></p>` · 줄바꿈만 있는 본문도 빈 것으로 본다. 그림만 있으면 보인다.
- 🤖 Claude 판단 — 모두 비면 "판매정보"만 남아 탭 줄도 숨긴다. 되돌리려면 `EventDetailView`의 `tabs.length > 0` 조건을 뺀다.
- 호스트 편집 · 미리보기는 `sections-form.ts`를 써서 바뀌지 않는다.

### 새 알림 "환불 예정" · QA 시나리오 번호 겹침(2027-01-01, #789 · #788)

- `ORDER_REFUND_RESTORED`(Api 2.5.40)를 알림 종류에 더했다 — 관객이 누르면 주문상세. 이름 · 본문은 서버 `title` · `body` 그대로.
- 되돌린 주문은 사유가 `DEPOSIT_UNCONFIRMED` 그대로라 "입금 내역을 찾을 수 없습니다"와 "환불받을 계좌를 입력해 주세요"가 같이 보였다. `isRefundRestored`로 앞 설명을 뺀다(사유 줄 "입금 미확인"은 남는다).
- 🤖 Claude 판단 — 되돌린 주문을 알려 주는 필드가 없어, 환불 상태가 거절 뒤에 바뀌었는지(`refundStatusChangedAt ≠ withdrawnAt`)로 안다. 백엔드 #1165도 같은 기준 / 되돌리려면 `isRefundRestored`.
- 호스트 알림 "주문 취소 요청"은 서버 `title`이 비었을 때만 쓰는 이름이라, 되돌린 주문은 서버가 준 "환불할 주문이 추가되었어요"로 보인다 — 바꾸지 않았다.
- QA 번호: 셀프 체크인 `CHK-` → `SCI-`, 공연준비 홈 `HH-` → `HM-`, 취소 공연 `EVT-10` → `EVT-12`, 초대 시트 오류 `HS-20` → `HS-24`(이 기록의 앞 항목은 옛 번호 그대로). `qa/scenario-ids.mjs`가 `pnpm qa`와 단위 테스트에서 겹침을 막는다.

### 입력칸 글자 16px(2027-01-01, `input-16px`, 실기기 확인에서 나온 것)

- iOS는 글자가 16px보다 작은 입력칸을 누르면 화면을 확대한다. 사용자 결정(2026-12-31): 아이폰만 키우지 않고 Figma를 먼저 바꾼 뒤 모든 기기에 반영. 디자이너가 DS 입력 컴포넌트를 `Label/lg` 16/400으로 바꿨다(높이 44 그대로).
- `Input.css.ts`의 `control` 한 곳이라 검색칸 · 날짜 · 시간 · 여러 줄 · 단위도 같이 바뀐다. 읽기만 하는 답(주문상세)도 같다. 넘치는 안내 글자는 말줄임.
- iPhone 17 시뮬레이터(iOS 27.3)로 확인: 14px 비교용 칸은 누르면 확대되고, 우리 검색칸은 그대로.
- `e2e/input-font.spec.ts`가 11개 화면의 입력 글자를 잰다.
- 🤖 Claude 판단 — PC 공연 기본 정보의 시각 칸 130 → 140 / 근거: "오후 09:00" 끝이 잘린다 / 되돌리려면 `BasicInfoSections.css.ts` `time`.
- 🤖 Claude 판단 — 티켓 판매 기간의 날짜 · 시각은 폭 390 미만에서 위아래로 쌓는다 / 근거: 360에서 "17"일이 "1"일로 보인다 / 되돌리려면 `TicketFormSections.css.ts` `dateTime`.
- Dropdown은 DS가 14라 그대로 두었다. 입력칸과 나란히 있으면 크기가 달라 보인다(디자이너에게 물음).

## 바텀시트 모양 하나로 — 옛 모양 지움 · `sheet-one-look`

**상태**: done (2027-01-01)
**변경**: `BottomSheet` `variant="default"`(⌄ 손잡이 · 위 테두리 + 그림자 · 모서리 0 · 버튼 위 구분선)를 지우고 기본값을 `flat`으로 했다. 모양을 고르지 않던 시트 8곳이 그대로 새 모양이 된다 — 공유하기 · 주문취소 · 환불 계좌 · 호스트 문의 · 포스터 크게 보기 · 회원가입 · 기본 정보 미리보기 · 상세 정보 미리보기.
**왜**: 2026-11-08(#172)에 Ready 시안이 있는 시트만 새 모양으로 바꾸고 나머지는 기본값(옛 모양)에 남았다. 같은 공연 상세에서도 [공유하기]와 [문의하기]의 모양이 달랐다. 옛 모양의 근거 시안(`331:5853` · `324:4503`)은 지워졌고 DS `Bottom sheet`도 새 모양이다(사용자 결정 2027-01-01).
**바뀌지 않는 것**: 문구 · 동작 · PC 모달. `raised`(선물 확인 · 연락처) · `rounded`(티켓 고르기)도 그대로.
**메모**: 시안이 없는 새 시트는 `variant`를 주지 않으면 된다.
**이어서(`sheet-view-no-x`)**: 보기만 하는 5곳(공유하기 · 호스트 문의 · 포스터 · 미리보기 2)은 모바일 ✕를 뺐다(사용자 결정 — 바깥을 누르면 닫히고 잃을 내용이 없다). 입력하는 3곳(주문취소 · 환불 계좌 · 회원가입)은 키보드가 올라오면 누를 바깥이 거의 없어 ✕를 둔다.

## 주문취소 버튼 문구 · 환불 전 안내 · `cancel-button-copy`

**상태**: done (2027-01-01)
**변경**: 주문취소 창의 취소 버튼을 유료 · 무료 모두 [주문 취소하기]로(이전 [확인했어요, 취소할게요] · [취소할래요]). 주문상세 환불 계좌 칸에 "아직 환불 전이에요 / 호스트가 아래 계좌로 직접 보내요. 늦어지면 호스트에게 문의해 주세요." 안내를 더했다(`RefundAccount`, `refund-waiting`).
**왜**: 취소는 바로 끝나지만 환불은 호스트가 따로 보낸다. 알려 주는 토스트는 3초 뒤 사라지고 뒤에는 "환불요청" 칩만 남아, 환불까지 끝난 것으로 헷갈릴 수 있다(사용자 결정 2027-01-01). [취소 요청하기]는 호스트가 받아 줘야 취소되는 것처럼 읽혀 쓰지 않았다.
**보이는 때**: 환불 요청(`REQUESTED`)이고 계좌가 있을 때. 호스트가 취소한 유료 주문도 같다. 환불 완료 · 계좌 입력 전(입력 유도가 대신 보임)에는 없다. 삭제된 공연은 문의 입구가 없어 "늦어지면 …" 문장을 뺀다.
**바뀌지 않는 것**: 시트의 환불 안내 · 토스트(legal-copy A-9 · A-11), Figma에 있는 [주문취소 요청하기].
- 🤖 Claude 판단 — 안내의 문구 · 모양(회색 상자) / 근거: 디자인 없음, 같은 칸의 입금 미확인 안내와 같은 상자 / 되돌리려면 `OrderDetailNotices.tsx` `refund-waiting`.

## 같은 말 다르게 적힌 곳 맞추기 · `label-spacing`

**상태**: done (2027-01-01)
**변경**: 관객 환불 칩을 붙여 쓴다 — 티켓탭 "환불 요청" · "환불 완료" → "환불요청" · "환불완료", 주문상세 보조 칩 "환불 대기" · "환불 완료" → "환불대기" · "환불완료". 선물 거절 창과 체크아웃 예/아니요 옵션의 "아니오" → "아니요".
**왜**: 같은 주문이 주문상세에서는 "환불요청", 티켓탭에서는 "환불 요청"이었다. 관객 칩 시안(승인대기 · 승인완료 · 승인거절)이 붙여 쓴다. "아니요"는 맞춤법이고 주문상세(서버 글자, #378)와도 같다(사용자 결정 2027-01-01).
**시안과 다른 곳**: 선물 거절 창(`2301:71913`) · 체크아웃 옵션(`564:4156`)의 글자는 "아니오".
**바뀌지 않는 것**: 서버로 보내는 값(`YES`/`NO`), 띄어 쓰는 호스팅 화면 · 알림 글자(시안대로).
- 🤖 Claude 판단 — 체크아웃 옵션도 같이 바꿈 / 근거: 사용자가 고른 것은 선물 거절 창이지만 같은 글자이고, 답한 뒤 주문상세에는 "아니요"로 보인다 / 되돌리려면 `OptionFields.tsx`.

## 연락처 창 하나로 · `contact-one-look`

**상태**: done (2027-01-01)
**변경**: 호스트 연락처를 보이는 창을 공연 상세 시안(`759:22611` · PC `1989:28614` — 사진 100 · 이름 · 소개 · 동그란 아이콘 줄) 하나로. 본문을 `features/shared/host-home/ui/HostContactsSheet.tsx`(`HostContactsProfile` · `ContactIcons`)로 꺼내 공연 상세 [문의하기] · 호스트 홈 [⋯] · 주문상세 [호스트 문의]가 같이 쓴다. 주문취소 창의 [호스트 연락처 확인하기]는 같은 아이콘 줄만. 줄 목록(`ContactList` · `HostContactsBody`)은 지웠다.
**왜**: 같은 연락처가 공연 상세는 아이콘, 나머지는 줄 목록으로 두 모양이었다(사용자 결정 2027-01-01).
**시안과 다른 곳**: 호스트 홈 연락처 전체 보기 `1481:7194` · 로그인 전 `1481:7672`(줄 목록)는 쓰지 않는다. 로그인 전 가린 전화 · 이메일은 안내 상자 대신 아이콘을 누르면 "로그인이 필요해요"(`1484:8106`).
**알아 둘 것**: 창에는 값이 안 보이고 눌러야 보인다. 같은 종류가 여럿이면 아이콘만으로는 구분되지 않는다(호스트 홈 아이콘 줄 `1481:7454`도 같다).
- 🤖 Claude 판단 — 호스트 홈 [⋯] 창에는 호스트 홈 아이콘을 뺌(이미 그 화면), 주문취소 창에도 뺌(눌러 나가면 적던 환불 계좌가 사라진다) / 되돌리려면 `showHostHome` · `ContactIcons hostId`.

## 모바일 알림이 아래 버튼을 덮지 않게 · `issue-803`

**상태**: done (2027-01-01)
**변경**: 아래 고정 버튼이 있는 화면에서 모바일 토스트를 버튼 줄 위 16에 띄운다(`ToastBottomArea`) — 호스팅 저장 바(기본 정보 · 상세 정보 · 호스트 설정 · 공연/호스트 만들기) · 티켓 폼 144, 주문 선택 바 108, 공연 상세 · 주문상세 105, 티켓을 고른 공연 상세 290. 체크아웃 104 · 호스트 고르기 97 · 멤버 106은 그대로. 토스트를 터치해도 정해진 시간에 사라진다(`Toaster`의 `touchend` `preventDefault`).
**왜**: 토스트가 [저장하기]를 덮고, 누르려다 토스트를 터치하면 다른 곳을 누를 때까지 남았다(#803). 터치 뒤 브라우저가 만드는 `mouseenter`를 sonner가 "마우스가 올라와 있음"으로 봐서 시간을 멈춘다.
**시안과 다른 곳**: 상세 정보 Ready `1336:1131` · 예매자 관리 `1268:12346`은 화면 아래 50으로 버튼을 덮는다 — 따르지 않는다.
**알아 둘 것**: 아래 고정 버튼을 새로 만들면 그 바 안에 `ToastBottomArea`를 둔다(값 = 바 높이 + 16, `TOAST_BOTTOMS`에 더한다).
## v1 주문 환불 완료 · 취소된 공연 읽기 전용 · `issue-802-804`

**상태**: done (2027-01-01)
**변경(#802)**: `paymentChannel: null`(v1) 주문은 환불 계좌가 없어도 [환불 완료]를 누를 수 있다. "환불 정보"에는 "아직 입력하지 않았어요" 대신 "이전 버전에서 주문해 환불 계좌가 없어요. 예매자에게 직접 확인해 주세요."(환불 완료 뒤에는 앞 문장만). 확인 창은 계좌를 따로 받아 송금했을 때만 누르라고 알린다. v2 주문은 그대로 막는다.
**변경(#804)**: `readOnlyReasonOf`에 `canceled` — 취소된 공연(`canceledAt`, 상태는 OPEN 그대로)은 기본 정보 · 상세 정보 · 티켓 · 옵션이 읽기 전용. [승인](한 건 · 여러 건)만 막고 거절 · 주문 취소 · 환불 완료는 된다. 화면을 연 사이 취소됐으면(`Event_400_30`) 공연 상태를 다시 읽는다. QR 체크인의 마감 임박 안내(종료 시각을 늦추라는 말)는 취소된 공연에서 뺀다.
**왜**: v1 주문은 서버가 계좌를 새로 받지 않아 영영 환불 완료로 바꿀 수 없었다. 취소된 공연은 저장을 눌러야 서버가 막았다.
**알아 둘 것**: 대시보드 · QR 체크인에는 읽기 전용 상자를 두지 않는다(대시보드에 "취소된 공연이에요" 안내가 따로 있다). 서버 검사(백엔드 #1172)와 무관하게 동작한다.
- 🤖 Claude 판단 — 여러 건 선택은 승인할 수 있는 주문만 고를 수 있어, 취소된 공연에서는 여러 건 거절도 못 고른다(한 건씩은 된다) / 근거: 지난 공연과 같은 방식, 남은 주문은 대시보드 [공연 취소]가 이미 거절 · 취소한다 / 되돌리려면 `useBulkOrderActions.ts` `isSelectable`.
## 호스트 줄 글자 · 태그 크기 · "지난 관람 아카이빙" · `design-801`

**상태**: done (2027-01-01)
**변경**: 공연준비 홈 호스트 탭과 간편 공연 만들기의 호스트 고르기 줄 — "등록된 공연 n" `Body/sm` 12 → `Body/md` 14/140, 역할 태그 Chip `lg`(61×25). 모바일 · PC 같음(Design Sync #801). "지난 공연 아카이빙" → "지난 관람 아카이빙"(메뉴 · 화면 제목 · 탭 제목, #805).

## 드롭다운 글자 16 · `design-806`

**상태**: done (2027-01-01)
**변경**: DS 드롭다운(트리거 `284:1737` · 항목 `284:1777` · 열린 목록 `284:1755` · `969:338`) 글자가 16/500(`Heading/sm`)이 됐다(Design Sync #806). `src/ui`의 `Dropdown`과 `DropdownMenu`를 바꿔 쓰는 화면 전부에 들어간다 — 예매자 검색 기준 · 연락처 유형 · 은행 · 멤버 역할 · ⋮ 메뉴 · 정렬 메뉴. 메뉴 항목 높이 28 → 29(글자 줄 21 + 안쪽 8).
**그대로 둔 것**: 상세 정보 탭 메뉴(`variant="card"` — 화면이 직접 그린 메뉴, 이미 16/400).
## 더블클릭 중복 요청 · 이미 바뀐 화면 · `stale-actions`

**상태**: done (2027-01-01)
**변경**:
- 되돌릴 수 없는 버튼을 빠르게 두 번 누르면 요청이 두 번 갔다(#808 — `mutation.isPending`은 다시 그린 뒤에야 바뀐다). `useEventCancel`(취소 · 다시 처리) · `useDeleteEvent` · `useDeleteHost`를 `useRef`로 막았다. 확인 창을 거치는 나머지(입장 취소 등)는 `EasyOverlay`가 이미 ref로 막는다.
- 다른 창 · 다른 멤버가 먼저 바꾼 상태에서 누르면 창이 열린 채 남았다(#809). 공연 삭제 `Event_404_1` → 목록에서 빼고 닫음, 호스트 삭제 `Host_404_1` → 닫고 공연준비 홈으로, 멤버 역할 · 삭제 · 양도 403 → 멤버 · 내 역할을 다시 읽고 닫음. 안내는 모두 서버 문구 토스트.
## 호스트 홈 [⋯] 연락처 목록 되살리기 · `host-home-contact-list`

**상태**: done (2027-01-01)
**변경**: 호스트 홈 [⋯]가 여는 창을 시안의 줄 목록(`1481:7194` · 로그인 전 `1481:7672`)으로 되돌렸다 — `HostContactListSheet.tsx`. 공연 상세 [문의하기] · 주문상세 [호스트 문의]는 공연 상세 모양(`HostContactsSheet.tsx`) 그대로.
**왜**: `contact-one-look`(#800)이 호스트 홈까지 바꿨는데, 호스트 홈은 줄 목록이 살아 있어야 한다(사용자 결정 2027-01-01).

## 결제 화면 안내 두 가지 · 마이페이지 문서 · `issue-818-820`

**상태**: done (2027-01-01)
**변경**: 결제 중 판매가 끝나면(`Ticket_Item_400_10` · `404_1`) 공연 상세로 돌아가며 티켓 목록만 다시 읽는다 — 이 화면의 주문 정보까지 읽으면 404 토스트가 겹쳤다(#818). 수량을 줄였다는 안내는 재고 · 1인 제한 어느 쪽이든 맞게 "구매할 수 있는 수량에 맞춰 n매로 줄였어요."(문구 🤖, #819). gui-screens 마이페이지 줄의 낡은 마케팅 수신 설명을 고침(#820).

## 버튼 글자 한 단계씩 크게 · `design-813`

**상태**: done (2027-01-01)
**변경**: DS Button(`36:24`) 글자가 small 14 · medium 16 · Large 18, 모두 500이 됐다(Design Sync #813). medium 높이 45 · 46 → 48 — 시안은 47인데 48로 직접 둔 버튼과 1px씩 달라 48로 통일했다(사용자 결정 2027-01-01). 화면이 버튼 글자를 덮어쓰던 곳(기본 정보 · 상세 정보 하단 바, 호스트 설정, 새 공연 · 새 호스트, 티켓 만들기, [티켓 옵션 추가])도 지금 시안 값으로 맞췄다. 공연준비 홈 모바일 빈 화면 버튼은 medium 48(#817).
**그대로 둔 것**: 카카오 로그인 버튼(14/700 — 따로 그린 컴포넌트) · 아이콘만 있는 버튼 46 · [주문상세] 높이 30 · PC 빈 화면 [새 호스트 만들기] 높이 48.
**같이 맞춘 것**: 공연 취소 안내 상자 버튼(옛 높이 45) · 빈 화면 검정 버튼 글자 18/500(디자인 없는 화면 — Large와 같게 🤖) · 예매자 일괄 처리 바 높이와 그 위 알림 자리(+2) · 선물 공유 버튼 3개 여백 16 → 12(360 폭 8 — 글자가 커져 넘쳐서 🤖).

## 스테이징 시나리오가 어드민 세션을 지우지 않게 · `issue-824`

**상태**: done (2027-01-01)
**변경**: "이 회원으로 로그인"이 늦어 실패하면 컨텍스트가 아직 어드민인데도 로그아웃해 저장한 어드민 세션이 지워졌다(#824). `/api/v2/me`가 시험 회원(85~144번)일 때만 로그아웃하고 아니면 닫기만(`staging/as-member.ts` `closeMemberContext`). 로그인 대기 30초 → 60초.

## 공연 상태 칩 보라로 · 버튼 48이 디자인 시스템에도 · `design-826`

**상태**: done (2027-01-01)
**변경**: 대시보드 포스터 칩(준비중 · D-n · D-DAY · 공연중)과 호스트 홈 · 호스트 공연 리스트의 "준비중" 칩을 공연준비 홈과 같은 보라로(디자이너 답 `2062178806`). 두 함수(`eventChipOf` · `homeEventChipOf`)를 `eventChipOf` 하나로 합쳐 대시보드의 "공연중"도 "공연중 ON AIR"가 된다 🤖. Design Sync #826: 디자인 시스템 Button medium이 48 · Large가 56이 되어 코드와 같다 — 값 변경 없음, "Figma와 다름" 표시만 지움.

## 공연을 만든 직후 토스트를 모바일 머리 아래로 · `design-830`

**상태**: done (2027-01-01)
**변경**: Design Sync #830(`298:2617`) — "새로운 공연이 추가되었습니다!"가 모바일에서 화면 위 66(상태 바 아래 56 + 안쪽 10). 토스트 `position: 'underHeader'`. PC(`2332:3763`)는 아래 그대로. 뜨는 화면은 대시보드 그대로(Q7).

## 새 호스트 만들기 모바일 — 밑줄 칸 · 연락처 유형 바텀시트 · `design-825`

**상태**: done (2027-01-01)
**변경**: Design Sync #825(`61:3484` · `2769:100857` · `2783:110000`). 모바일만 — `Input` · `Dropdown`에 `look`(밑줄), `ContactRows`에 `mobileLine`(유형을 `ContactTypeSheet` 바텀시트로). PC · 호스트 설정 · 공연 기본 정보는 그대로.
**🤖 Claude 판단**: 시안 오타는 따르지 않음(소개글 "0/15" → 0/255, "정보에요" → "정보예요"). 유형 목록은 시안 5개 + 앱에 있는 유튜브. 값 칸 견본은 "example@dudoong.com" 유지(시안 "du@dudoong.com" — PC와 고른 뒤 견본이 같은 글자라). 간편 공연 만들기 Step1도 같은 시트.
**같은 날 이어서(Design Sync #831 · #832)**: 간편 공연 만들기 모바일(`41:2343` · `55:3164` · `2252:36353` · `2788:17784`)도 밑줄 칸 — `DatePicker` · `TimePicker`에 `look="line"`, `FormSection`에 `line`(제목 14/500). 라디오 테두리 1.25 → 1.5(모든 화면).
**🤖 Claude 판단**: 네이티브 시각 칸은 "오후 06:30"이라 시안의 "18:30"보다 길다 — 폭 360 · 320에서 잘려서 `~` 자리와 사이를 먼저 줄인다(390은 시안 그대로 137). 날짜도 브라우저가 쓰는 꼴("2026. 09. 15.") 그대로.

## 새 호스트 만들기 모바일 — 연락처 글자 20 · 높이 42 · `design-834`

**상태**: done (2027-01-01)
**변경**: Design Sync #834(`61:3484` · `2769:100857` · `41:2343` · `2252:36353`). 모바일 `lineCompact` 값 칸 글자 16 → 20, 값 칸 · 유형 칸 높이 42. 유형 글자는 16 그대로(시안). PC는 그대로.
**🤖 Claude 판단**: 이 폼의 이메일 견본을 시안대로 "du@dudoong.com"으로 바꿈(#825에서는 "example@dudoong.com" 유지) — 글자 20에서 217이라 두 줄일 때(칸 186) 잘린다. PC도 같은 글자(같은 DOM). 호스트 설정 · 기본 정보는 "example@dudoong.com" 그대로. 더 좁으면 견본 끝이 "…".

## 탭 밑줄이 미끄러지는 움직임 · `tab-motion`

**상태**: done (2027-01-01)
**변경**: 사용자 요청 — `Tabs` · `TabNav`의 밑줄이 탭을 바꿀 때 이전 자리에서 새 탭으로 200ms 미끄러지고 글자 색도 같이 바뀐다(`useTabLineMotion`). 쓰는 화면 전체: 공연준비 홈 · 예매자 관리 · 공연 상세(섹션 이동 · 스크롤로 바뀔 때도) · 상세 정보 편집 · 미리보기 · 관람 아카이빙 · 알림.
- 밑줄을 아래 테두리에서 고른 탭의 `::after`로 옮겼다(멈춘 모양은 같음). 움직이는 막대 하나를 따로 두지 않은 이유: 상세 정보 편집은 고른 탭이 다시 마운트되고, 서버에서 그린 첫 화면에는 자리를 잴 수 없다.
- 탭 삭제 · 첫 화면 · `prefers-reduced-motion`에서는 움직이지 않는다.
**🤖 Claude 판단**: 밑줄 없는 탭(QR 체크인)은 글자 색만. 탭 아래 내용은 움직이지 않는다(바로 바뀜) — 넣으려면 `TabPanel`에.

## 연락처 삭제 아이콘(모바일) · `design-837`

**상태**: done (2027-01-01)
**변경**: Design Sync #837(`2769:100857`). 새 호스트 만들기 · 간편 공연 만들기의 모바일 연락처 줄 삭제를 검은 ✕ 24 → 회색(`text/tertiary`) 동그라미 ✕ 20(`circle-reject-v2` filled — Figma `ic_circle-reject` filled 20과 같은 그림)으로. 줄 높이 44 → 42(시안, 줄 사이 54). 누르는 칸 44는 그대로.
**🤖 Claude 판단**: PC는 새 시안이 없어 검은 ✕ 그대로. 호스트 설정 · 공연 기본 정보의 ✕도 그대로.

## PC 모달 글자 크기 · `design-842`

**상태**: done (2027-01-01)
**변경**: Design Sync #842(DS `Modal` `835:2889`). PC 모달(`Modal` `md` · `lg`) 제목 20/700 · 설명 16/400 · 사이 4로 통일(design-system §8). 모바일 시트 · 확인 팝업 · 연락처 창은 그대로.

## 공연준비 홈 · 새 호스트 · 새 공연 만들기 PC를 새 시안대로 · `design-841`

**상태**: done (2027-01-01)
**변경**: Design Sync #841(PC 15프레임) · #839(모바일 `55:3164` · `2788:17784`).
- 만들기 두 화면 PC도 밑줄 칸. `Input` · `Dropdown` · `DatePicker`의 `look`이 이제 모든 폭에서 밑줄이다(쓰는 곳이 이 화면들뿐이라 변형을 더 만들지 않음). `ContactRows`의 `mobileLine` → `line`, `CreateHostForm`의 `desktopButton` · `CreatePageFrame`의 칸 폭 520 삭제.
- 공연준비 홈 PC: 탭 20 · 만들기 버튼 160×48 · 검색 306 + 회색 동그라미 ✕ · 칩 25 · 빈 문구 18. 카드 ⋮는 모바일까지 회색(`2332:2749` · `2257:51624`).
- 모바일: 일정 간격 10 → 12, 라디오 사이 34 → 32.
**🤖 Claude 판단**: 시안 오타 "정보에요"는 "정보예요". 버튼 47은 48(사용자 결정 2027-01-01). 유형 목록은 유튜브를 더한 6개, 줄 높이는 디자인 시스템(`284:1777`) 36(시안은 손으로 그린 28). 모바일 검색 ✕는 그 프레임(`2318:2568` · `2331:61427`)이 검은색이라 그대로. 모바일 "티켓 여부" `*`는 시안 18이지만 다른 라벨과 같은 16. 빈 상태 버튼은 시안이 몇 px 치우쳐 있어 가운데로. 날짜 · 시각은 브라우저가 쓰는 꼴. 좁은 폰(360 이하)은 시각 칸이 잘리지 않게 `~` 양옆을 먼저 줄인다.

## 프로필 기본 그림 하나로 · `design-844`

**상태**: done (2027-01-01)
**변경**: Design Sync #844(DS `Avatar` `91:1057`). 네 색 캐릭터 → 회색 하나(`illustrations/avatar.svg`, 60 변형 `1274:2874`에서 뽑아 소수 둘째 자리로 줄임). `Avatar`의 `color`와 회원 번호로 색을 고르던 `memberAvatarColor` 삭제. 사진이 없는 회원이 나오는 모든 화면(머리 · 메뉴 · 마이페이지 · 호스트 홈 멤버 · 멤버 관리)이 같은 그림이다. 호스트 기본 그림(검정 원)은 그대로.

## GA4 바탕 · `ga4`

**상태**: done (2027-01-01)
**변경**: 이슈 #840(사용자 결정 2027-01-01 — plan P14의 "사용자가 직접"을 바꿈). gtag.js · 화면마다 `page_view` 한 번 · 주소 가리기 · CSP 출처 · 빌드 인자 `NEXT_PUBLIC_GA_ID`. 규칙과 이유는 tech-decisions §13 "GA4".
- 이슈 표에 없던 것: `/check-in?token=`, `/login?redirect=`, `/hosting/events/{id}/guests?order={주문 UUID}`, `/tickets?gift=`, 사이트 검색 · 폼 · 바깥 링크 자동 이벤트. 모두 막았다.
- 확인: `e2e/analytics.spec.ts` — 운영 빌드를 `dudoong.com`으로 열고 구글 요청을 가로채 본다. 운영 속성의 진짜 gtag.js(측정 ID만 가짜로 바꿈)로도 같은 시나리오를 돌렸다(`GTAG_JS=`).
**🤖 Claude 판단**:
- 화면 이름(`page_title`)은 라우트마다 정한 말로 보낸다 — `document.title`은 옮긴 직후 앞 화면 제목이고 사람이 쓴 글이 섞인다. v1과 이름이 달라진다.
- 바깥 링크 · 바깥 referrer는 출처만 남긴다(인스타그램 아이디 등). 카카오 로그인에서 돌아온 것은 유입으로 치지 않는다(referrer 비움).
- `connect-src`는 이슈의 `*.analytics.google.com`이 아니라 지금 구글 안내대로 `*.google.com`.
**남은 것**: 운영 쪽 — 저장소 variable 등록, 전환 날 "브라우저 기록 이벤트에 따른 페이지 변경" 끄기(cutover-runbook §7-1). 이벤트 · 전환은 다음 PR.

## GA4 이벤트 · 전환 · `ga4-events`

**상태**: done (2027-01-01)
**변경**: 이슈 #840의 둘째 — 이벤트 30개와 전환 3개. 표 · 깔때기 · GA 설정 부탁은 [`analytics-events.md`](./analytics-events.md), 타입은 `src/utils/analytics/events.ts`.
- 보내는 함수 셋(`utils/analytics/gtag.ts`): `trackEvent`(서버 성공 뒤, 뮤테이션 옵션 `onSuccess`) · `trackOncePerScreen`(화면이 열림, `page_view` 하나에 한 번) · `trackAfterReload`(로그인 · 가입 · 탈퇴처럼 바로 하드 이동하는 것 — 다음 화면이 보낸다).
- `finishLogin`은 이제 `'login'` · `'sign_up'`을 받고, `shareKakaoOrCopy`는 무엇을 공유하는지(`'event'` · `'gift'`)를 받는다.
- 확인: 훅 테스트의 성공 · 두 번 누름 · 실패 시나리오에 `sentEvents`(`src/test/analytics.ts` — 값의 모양까지 본다). `e2e/analytics.spec.ts`가 공연 상세 → 주문과 로그인을 운영 도메인으로 본다(진짜 gtag.js로도 돌림).
**🤖 Claude 판단**: `purchase` = 주문 접수(승인 아님) · `transaction_id` 안 보냄 · 상품 = 공연 번호(이름 안 보냄) · `refund` = 호스트의 [환불 완료]. 이유는 analytics-events §1.
**남은 것**: GA 관리 화면 설정(analytics-events §6) — 운영.

## 공연 취소·환불 기준 입력과 표시 · `refund-policy`

**상태**: done (2027-01-01)
**변경**: 이슈 #848(백엔드 #870, Api 2.5.44).
- API: P-3 · O-0 · O-3 · R-2 · E-3 `refundPolicy` 읽기, E-2 · E-4 쓰기, 이력 E-12 `refundPolicyHistoryQuery`. 필수 필드(O-3 · R-2는 null 가능) — 스테이징 · 운영이 2.5.44가 된 2027-01-02에 2.5.43용 대체 · 칸 숨김을 지웠다.
- 표시: 공용 `features/shared/refund-policy/RefundPolicyText`. 공연 상세 · 결제는 지금 기준, 주문상세 · 취소 창 · 호스트 주문상세는 주문할 때의 기준(null이면 그리지 않음).
- 입력: 기본 정보 "취소·환불 기준"(선택, 1,000자). 바뀔 때만 보내고 비우면 `""`.
- 서버 기본 문구는 화면에 있던 네 줄(legal-copy A-7)과 글자까지 같아 서버 값으로 바꾸고 상수 `REFUND_POLICY_ITEMS`를 지웠다.
**남은 것**: ① 이력 화면 — 디자인이 없어 만들지 않았다(바꾼 사람은 id만 온다). ② 호스팅 미리보기(공연 상세 편집)의 판매정보에는 기준이 없다 — E-3이 기본 문구를 주지 않는다.
**🤖 Claude 판단**: 시안에 없는 자리 · 제목("호스트 환불 기준" · "두둥 기본 기준" · "취소·환불 기준") · 입력 칸 안내 문구. 주문상세의 기준은 예매취소 안내와 달리 취소 · 거절된 주문에도 남긴다. 간편 공연 만들기에는 칸이 없다(시안 없음).

## 호스트 홈 공연 스켈레톤 안쪽 스크롤 · `skeleton-scroll`

**상태**: done (2027-01-02, 사용자 제보)
**왜**: 포스터 자리에 `aspectRatio`만 주고 `Skeleton` 기본 높이 100%가 남아, 늘어난 칸을 포스터가 다 채우고 글자 줄이 20px 밖으로 밀렸다. 가로 스크롤 줄(`overflowX: auto`)은 세로도 `auto`가 되어 그만큼 위아래로 스크롤됐다.
**변경**: 비율로 높이를 정하는 포스터 스켈레톤은 `<Skeleton height="auto" …>` — 호스트 홈 · 공연 리스트(글자 줄이 칸 밖으로 밀리던 것) · 공연 둘러보기 목록.

## 주문상세 예매취소 안내 — 취소·환불 기준과 한 칸으로 · `cancel-notice-merge`

**상태**: done (2027-01-02, 사용자 결정)
**왜**: 예매취소 안내(A-8)만 v1 문구("취소기한 이전까지 수수료 없이 취소 가능합니다.")로 남아 호스트 기준("50% 환불")과 어긋나 보였다. 결제 화면은 2026-11-17에 BE-274 네 줄로 바뀌었고 시안 `2390:33249`도 그 네 줄이다.
**변경**: 예매취소 안내 본문 = 주문할 때의 호스트 기준(있으면) + 네 줄. "취소·환불 기준" 칸은 예매취소 안내가 없는 끝난 주문(취소 · 거절 · 환불)에만 남는다. 기준이 null인 주문은 같은 문구의 상수 `DEFAULT_REFUND_POLICY`. 무료 주문도 같은 네 줄. 승인 전 안내(⑤-b)는 네 줄에 없는 내용이라 글 맨 위에 남긴다.
네 줄 아래에는 시안대로 중개자 문장(legal-copy A-5 첫 줄, 결제 화면과 같은 상수 `INTERMEDIARY_NOTICE`)을 한 줄 띄고 둔다(사용자 결정).

## GA4 이벤트 보강 — 막힌 곳과 이유 · `ga4-detail`

**상태**: done (2027-01-02)
**변경**: 이슈 #840의 셋째(사용자 승인 2027-01-02). 표 · 깔때기 · 빠지는 것 · 새로 등록할 측정기준은 [`analytics-events.md`](./analytics-events.md)(🆕 표시).
- 새 이벤트: `error_shown` · `add_payment_info` · `open_toss` · `view_toss_qr` · `copy_account` · `open_ticket_list` · `view_tickets` · `sign_up_start` · `check_in_fail`. 더한 값: `purchase`의 `payment_type`, `view_item`의 `event_status` · `ticketing`.
- `error_shown`은 공용 길(`toastError` · `handleError` · 조회 토스트)이 `src/api/error-tracking.ts`로 센다 — 에러 객체마다 한 번, 세션 상실 제외, 코드는 모양을 본 것만(아니면 `UNKNOWN`). 공용 길을 지나지 않는 가입 · 카카오 · 주문 결과 모름은 그 자리에서 부른다.
- 입장 네 길은 `features/shared/checkin-result/model/track-check-in.ts` 하나로 센다.
- GA의 바깥 링크 자동 이벤트에 `supertoss://`(계좌 · 금액)가 실리지 않게 `redact.ts`가 웹 주소가 아닌 링크 값을 통째로 뺀다.
- 테스트: GA 감시를 `vitest.setup.ts`로 옮겼다 — setup이 `src/api/error-toast`를 먼저 불러 테스트 파일의 `vi.mock`이 거기에 닿지 않았다. 테스트 파일에서 다시 부르지 않는다(`gtag.test.ts`만 `vi.unmock`).
- 확인: `e2e/analytics.spec.ts`(가짜 · 진짜 gtag.js). 진짜 스크립트로는 `page_view` 횟수 검사만 실패한다 — 운영 속성의 "브라우저 기록 이벤트에 따른 페이지 변경"이 켜져 있어서다(전환 날 끔, cutover-runbook §7-1).
**🤖 Claude 판단**: 판매 상태는 `view_item`을 늦추지 않으려고 `view_tickets`로 따로 · "판매 예정"은 서버 값으로 구별되지 않아 `no_tickets` · 요청이 실패한 입장은 `check_in_fail`과 `error_shown` 둘 다 · `sign_up_start`는 탭에서 로그인/가입을 마칠 때까지 한 번 · 완료 화면과 주문상세의 계좌 복사는 `placement: order` 하나.
**남은 것**: GA 관리 화면의 측정기준 등록(analytics-events §6) — 운영.

## 공연 상세 포스터 · 공연 리스트 태그 판 · `detail-scroll-tag-popover`

**상태**: done (2027-01-02)
**변경**(사용자 제보 2027-01-02 · #857).
- 태그 판: `Popover`에 `modal`. 열린 동안 배경 스크롤을 막고, 바깥을 누르면 닫히기만 한다(카드로 들어가지 않는다). 화면보다 길면 판 안에서 스크롤.
- 모바일 포스터: 높이에 맞추던 것(contain)을 화면 너비에 맞추고 위에 붙인다. 282:400보다 긴 그림은 아래가 잘리고, 짧은 그림은 아래에 회색 바탕이 남는다. PC는 그대로 contain.
- 포스터가 튀는 현상: 포스터가 글 전체 범위에서 붙어 있어, 빠르게 스크롤하면 iOS가 흰 판을 그리기 전까지 글 자리에 포스터가 비쳤다(iPhone 17 시뮬레이터 녹화 — 약 0.3초). 붙는 범위를 포스터 높이의 두 배(`posterTrack`)로 줄여, 덮인 뒤에는 같이 올라간다. 고친 뒤 내릴 때 약 0.04초만 남는다.
- 빈 화면 설명 14 → 16(DS `835:2975`).
- 모바일 흰 판 위 그림자를 뺐다(GUI `759:12772` Ready, 디자이너 코멘트 2062222693 "드랍쉐도우 수정" 2027-01-02).

## 바텀시트 글자 크기 · `design-859`

**상태**: done (2027-01-02)
**변경**: #859(DS `Bottom sheet` `835:2811`). 모바일 시트 제목 16 → 18, 설명 12 · 14 → 16. PC 모달 · 확인 팝업은 그대로.
**🤖 Claude 판단**: Ready 화면 속 시트는 아직 옛 글자라 DS와 다르다 — 모달(#842)과 같이 DS를 따랐다. 되돌리려면 `theme/overlay-text.ts`의 시트 값만 바꾼다.

## 연락처 · 문의처의 전화 · 이메일 형식 검사 · `contact-format-864`

**상태**: done (2027-01-02)
**변경**: #864. 기타 말고는 다섯 유형 모두 `contactLink(...).href`가 있는 값만 받는다(`contactLinkError` → `contactFormatError`). 문구는 이슈의 예시대로 "전화번호를 확인해 주세요" · "이메일 주소를 확인해 주세요". 호스트 만들기 · 간편 공연 만들기 · 호스트 설정 · 공연 기본 정보에 같이 적용된다.
- 처음 값 그대로인 줄은 보지 않는다(Q242와 같음). 호스트 연락처는 글자 15자도 본다. 공연 문의처 전화는 글자 수가 아니라 숫자 3~15자리다.
- 백엔드도 같은 규칙으로 막는다(`ContactFormat`, Backend #1098 — 배포 전). `contact-link.ts`를 고치면 백엔드에도 알린다.

## 바텀시트 제목 20 · 공연 카드 날짜 13 · `ds-sheet-title-card`

**상태**: done (2027-01-02)
**변경**: #873 · #869. 모바일 시트 기본 제목 18 → 20, 공연 카드 날짜 14 → 13 · 날짜와 제목 사이 4 → 0(공연홈 · 공연 리스트 · 호스트 홈이 같이 쓴다). GUI가 18로 그린 시트는 `titleSize="md2"`라 그대로다.

## 호스트 홈 모바일 글자 · 간격 · 기본 프로필 · `design-866`

**상태**: done (2027-01-02)
**변경**: #866 · #868 · #870, #877은 그림만 남음. 시안 18장(모바일)과 연락처 컴포넌트 `1478:7210`을 값으로 재서 맞췄다.
- 홈: 멤버 이름 12 → 14, [멤버 >] · [공연 리스트 >] 꺾쇠 검정 → `text/tertiary`, 멤버 줄 끝 ↔ 공연 리스트 44 → 40. PC Ready(`1495:8685`)도 같은 값이라 PC에도 적용된다.
- 연락처 전체 보기 시트: 모바일 ✕ 없음, 제목 18(시안이 직접 그림 — DS 시트 기본 20), 유형 12 → 14, 줄 65.6 → 64. PC 모달은 ✕ 그대로.
- 연락처 팝업 제목 16 → 18 · 값 16 → 18. "로그인이 필요해요" 제목 16 → 18 — `openConfirm` · `Popup`에 `titleSize`를 더했다(기본은 DS 16 그대로).
- 기본 호스트 프로필(`host-profile-default.svg`): 모양은 같고 색만 `#141413` · `#FFFFFF` → `#0A0A09` · `#F7F7F6`. 쓰는 곳 다섯(호스트 홈 · 연락처 창 · 공연준비 홈 카드 · 간편 공연 만들기 · 초대 수락)에 같이 바뀐다.
- 공연 카드 로딩 자리(`HostEventCardSkeleton`)를 한 줄 제목 카드와 같은 높이(#869 반영 뒤 281.6)로 — 홈과 공연 리스트가 같이 쓴다.
**🤖 Claude 판단**
- 기본 프로필 위치가 `1452:41324`만 183이고 나머지는 174 — 174 유지. 되돌리려면 `HostHomeView.css.ts` `logo`.
- 연락처 유형 글자 굵기가 "기본" 줄 500 · "가림" · "텍스트" 줄 400으로 갈린다 — 많은 쪽(500)으로 통일.
- 카카오 로그인 버튼 원본(`1516:55992`)이 14/700 → 16/500, 로그인 필요 창에서는 높이 48이 됐다. 로그인 · 선물 랜딩과 같이 쓰는 모양이라 여기서 바꾸지 않았다(`Button.css.ts` `KAKAO_LABEL`).
- 아이콘 그림(메일 · 전화 · 오픈채팅 · 링크 · 집 · 설정 · 하트 · 꺾쇠)은 시안과 다르지만 전체 교체 때 한 번에(사용자 결정).

## 카카오 로그인 버튼 글자 16 · `kakao-button-16`

**상태**: done (2027-01-02)
**변경**: #866의 로그인 필요 창(`1484:8106`)에서 찾음. GUI 컴포넌트 `카카오 로그인 버튼`(`1516:55992`)의 글자가 14 / 700 → `Label/lg/medium` 16 / 500이 됐다. 쓰는 곳(로그인 · 비로그인 티켓 · 연락처 시트 · 선물 랜딩 · 로그인 필요 창)이 같이 바뀐다. 로그인 필요 창에서는 옆 [취소]와 같은 높이 48, 그 밖은 45 그대로.

## 호스트 설정 · 멤버 · 초대 수락 시안 맞추기 · `design-867`

**상태**: done (2027-01-02)
**변경**: #867 · #871 · #872 · #874 · #875 · #876. 프레임 42개를 값으로 재서 맞췄다. 화면별 내용은 [`gui-screens.md`](./gui-screens.md) §0 세 줄.
- 공용 부품은 기본 모양을 그대로 두고 고를 수 있는 값만 더했다 — `Input` · `Dropdown`의 `lineMobile` · `lineCompactMobile`(1024 아래만 밑줄), `Popup` · `openConfirm`의 `titleSize`, `toast`의 `position: 'onHeader'`(화면 위 56), `ContactRows`의 `line="mobile"`, `useLeaveGuard(dirty, { titleSize })`.
- 공연 기본 정보(`ContactRows`를 같이 쓴다)는 네모 칸 그대로다.
**🤖 Claude 판단**
- 확인 창 제목 18은 이 세 화면만. DS `다이얼로그`(`758:1714`)는 아직 16이고 PC DS(`843:449`) · PC 시안은 18이라 폭과 상관없이 18. DS가 18로 바뀌면 기본값을 올리고 `titleSize`를 뺀다.
- 시안에 PC가 없는 이슈지만 권한 칩 · 역할 글자 · 대기 이메일은 PC 시안(`1496:9302`)도 같은 값이라 PC도 바꿨다. 권한 표 · 입력 칸은 PC 시안이 달라 모바일만. 다시 초대 안내의 회색 상자는 PC 시안이 없어 같은 모양으로 맞췄다.
- 모바일 연락처 유형 고르기는 새 호스트 만들기와 같은 바텀시트. 시안에는 고르는 장면이 없다.
- 문구 "정보에요"(시안) → "정보예요"(맞춤법). "찬진이(나)"처럼 붙여 쓴다.
- 토스트 폭은 시안에 358과 342가 섞여 있어 358(#568) 그대로. 실패 토스트 자리는 시안이 없어 화면 아래 그대로.
- 드롭다운 목록 한 줄은 시안 28 대신 DS 36.
**없는 흐름**: 초대 링크 만들기 장면(`1427:4143` · `1427:4357` · `1427:4566` · `1476:7024` · `1476:7242`)은 모든 초대 승인 방식(#348) 뒤로 생기지 않는다.

## 티켓탭 시안 다시 비교 · `ticket-parity`

**상태**: done (2027-01-02)
**변경**: 사용자 요청으로 `/tickets`를 시안 21장(모바일 15 · PC 6)과 값으로 다시 비교했다. 다른 곳 2개를 고쳤다.
- 줄어든 옆 카드의 모서리 — 칸을 0.68배로 줄여 눈에 11로 보였다. 시안은 옆 카드도 16이라 `16 / 0.68`로 키워 둔다(포스터 · 겹친 카드 · QR 층의 옆 카드).
- PC 입장 QR 층 뒤의 "티켓 페이지" 제목 — 시안 메모(`2594:3111`)대로 숨기고 자리만 남긴다(`tabBody`의 `data-layer-open`).
**시안과 다르지만 둔 것**: 공연 중 칩 "공연중 ON AIR"(칩 정의 `2045048578`, 시안 `2301:70352`는 "D-DAY") · 거절 띠 문구(`2062057912`) · 선물 시트 설명 16(DS 시트 글자, 시안 `2316:1871`은 14) · PC 선물 창 제목 20 · 설명 16(시안 `2322:89973`은 16 · 14) · 옆 카드 그림자는 카드와 같이 줄어든다(4 → 2.7).

## 입장 QR 층의 옆 카드는 있는 티켓만 · `qr-side-cards`

**상태**: done (2027-01-02)
**변경**: 모바일 입장 QR 층에서 넘길 티켓이 없는 쪽에 그리던 장식 회색 카드(`layerSide`)를 뺐다. 첫 장은 오른쪽만, 마지막 장은 왼쪽만, 가운데 장은 양쪽이 보인다.
**왜**: 시안 `2301:70415`가 (1/3)인데 양옆에 회색 카드가 있어 그대로 옮겼더니, 티켓이 2장이어도 늘 양쪽에 더 있는 것처럼 보였다(사용자 결정 2027-01-02).

## 공지 배너는 공연준비에만 · `banner-host-only`

**상태**: done (2027-01-03)
**변경**: 관객 셸에서 서비스 공지 상단 배너를 뺐다(사용자 결정). 관객 화면은 배너 조회(GA-3)도 하지 않는다. 메뉴의 공지사항 목록은 양쪽 모두 그대로다.
**알아 둘 것**: 전체 대상(ALL) 공지도 관객에게는 배너로 뜨지 않는다. 점검 · 약관 개정을 관객에게 알리려면 공지 목록 말고 다른 방법이 필요하다. 되돌리기는 `AudienceShell`에 `<NoticeBannerView audience="USER" />` 한 줄.

## 티켓 화면 PC 시안 다시 재기 · `ticket-pc-parity`

**상태**: done (2027-01-03)
**변경**: 사용자 요청으로 PC(1440×900) Ready 시안 8장(`2322:88643` · `88448` · `88725` · `89142` · `89404` · `89973` · `90227` · `90358`) 가운데 취소 완료를 뺀 7장을 화면과 비교했다.
- 공지 바 아래 간격 8 → 10 — 안내 글자 · 카드 · 공연 정보 · 입장 QR 층이 모두 2px 위에 있었다.
- PC 아래 여백 80 → 24 — 창 높이 900에서 14px 넘쳐 스크롤이 생겼다.
**시안과 다르지만 둔 것**: 선물하기 창 제목 20 · 설명 16(시안 16 · 14) — DS `Modal`이 #842에서 커졌고 이 화면 시안만 옛 글자다. 옆으로 티켓이 더 있으면 세 번째 카드도 보인다(시안 이름 "폭에 따라 양옆 티켓 노출"). 선물 링크 화면의 공유 버튼 높이 66(시안)은 글자가 두 줄로 접힌 것이라 48로 둔다.

## main 전체 e2e를 둘로 나눔 · `e2e-split`

**상태**: done (2027-01-03)
**결정**(사용자 2027-01-03 — 2026-11-01 "한 job"을 대신): main push의 `e2e` job을 mobile · desktop 둘로 나눠 나란히 돌린다. 1,066개를 한 job으로 돌리다 #919에서 1,063개째에 27분 상한에 끊겼다(실패한 테스트는 없었음). PR에서는 그대로 건너뛴다.

## 프로필 사진 바꾸기 진행 표시 · `profile-photo-loading`

**상태**: done (2027-01-03)
**변경**: 사진을 고르면 고른 사진을 아바타에 바로 보이고, 올리는 동안 흰 60% 덮개 + 스피너(호스트 이미지 칸 `1524:13356` · `1524:13364`과 같은 값), 끝나면 토스트("사진을 바꿨어요" · "기본 이미지로 바꿨어요"). 실패하면 옛 사진으로 돌아가고 오류 상자. 그전에는 작은 글자 한 줄뿐이라 멈춘 것처럼 보였다(사용자 지적). 시안 없음 — 문구는 Claude가 정함.

## 티켓 옵션 가이드 안내문구 (#922) · `design-922`

**상태**: done (2027-01-03)
**변경**: 바뀐 안내 상자(`924:1281`)는 #915의 `NoticeBox`와 값이 모두 같아 그대로다(노란 바탕 · 모서리 8 · 안쪽 12 · 확성기 24 · 글자 14/500). 같은 프레임과 달랐던 모바일 ✕만 뺐다 — 보기만 하는 시트. 제목은 시안 16이지만 디자인 시스템 시트 제목(20)을 따른다.

## 컨셉 아이콘과 일반 아이콘 나누기 · `icon-concept-split`

**상태**: done (2027-01-03)
**변경**: `icon-swap` · #915 · #917이 컨셉(손그림) 그림을 일반 아이콘 파일에 덮어써 모든 자리가 컨셉으로 나왔다. 사용자 지적으로 일반 그림 41개를 되살리고 컨셉은 `<key>-concept`으로 나눴다.
- Ready 프레임 552개의 아이콘 인스턴스를 세어 자리마다 시안이 쓰는 쪽으로 맞췄다(표는 `src/ui/icons/README.md`). 되살린 그림은 지금 DS와 나란히 놓고 같은지 봤다.
**🤖 Claude 판단**
- 선물 링크 공유 버튼은 모바일 시안이 컨셉, PC 시안이 옛 일반 그림이다. 공연 상세의 장소 · 출연도 프레임마다 다르다. 둘 다 새로 바뀐 쪽(컨셉)으로 통일했다.
- 시안이 없는 자리(공연 공유 시트, 셀프 체크인, 마이페이지 메뉴)는 일반 그림.

## 손그림 아이콘 반영 · `icon-swap`

**상태**: done (2027-01-02)
**변경**: 디자이너가 지금까지 그린 새 아이콘을 앱에 넣었다(#877). "다 그린 뒤 한 번에"(2026-12-30)를 사용자가 "지금까지 바뀐 것부터"로 바꿨다(2027-01-02). 짝은 `src/ui/icons/README.md`.
- 그림만 바꾸고 이름은 그대로라 쓰는 화면은 고치지 않았다. 예외: `branding-close` 새 이름, `circle-*-v2`를 `circle-*`로 합침, 햄버거 메뉴의 새 호스트 · 공지사항은 시안(`1047:19428`)대로 선 그림.
**아직 옛 그림**: 티켓 · 돋보기 · ＋ · 꺾쇠 · 화살표(대각선 · 위 · 오른쪽) · 체크 · ⋮ · QR · 선물 · 말풍선 · 헤드셋 · 이미지 추가 · 상세 정보 · 카메라 등.
**🤖 Claude 판단**
- 카메라는 짝인 "카메라 꺼짐" 새 그림이 없고 크기가 작아 미뤘다.
- 지난 관람 아카이빙은 채운 그림 하나뿐이라 선 그림 자리(마이페이지 · PC 메뉴)에도 같이 쓴다.

## 티켓 선택 창의 환불 안내를 결제 화면과 같게 (#887) · `refund-notice-887`

**상태**: done (2027-01-02)
**변경**: 모바일에서 고른 두둥티켓 아래 안내(legal-copy A-4) 둘째 줄을 백엔드가 정한 문구로 바꿨다 — 취소할 때 환불 계좌를 입력하면 호스트가 송금한다. 첫 줄과 마지막 줄은 그대로다. 글자색은 한 단계 진하게(textTertiary → textSecondary). 이 안내는 시안에 자리가 없어 색을 비교할 프레임이 없다.

## 히트맵(PostHog) — 꺼진 상태로 · `clarity`

**상태**: done (2027-01-02)
**변경**: 사용자 요청("MS Clarity 같은 히트맵")과 백엔드 답(Backend 이슈 #1200 — 선물 · 초대 · 주문 주소를 모두 가린다, PostHog를 먼저 시험, 처리방침 시행 전에는 켜지 않는다). 시험 결과 · 설계 · 백엔드에 알릴 초안 · 켜는 순서는 [`heatmap.md`](./heatmap.md).
- `NEXT_PUBLIC_POSTHOG_KEY`가 비어 있으면 스크립트도 부르지 않는다. 있어도 운영 도메인의 공개 화면 네 곳에서만.
- `before_send`만으로는 새는 길(`/flags`)이 있어 함께 껐다.
- 확인: `e2e/heatmap.spec.ts` — 운영 빌드에 진짜 posthog-js를 붙이고 본문을 풀어 본다. 떠날 때의 `sendBeacon`은 `route()`에 잡히지 않아, 운영 도메인으로 여는 e2e는 바깥 주소를 모두 막는다(`PRODUCTION_HOST_ARGS`).
**🤖 Claude 판단**: 자동 수집 끔 · 공식 스크립트를 판과 해시로 못 박음(패키지 안 넣음) · 저장소를 쓰지 않음. 이유는 heatmap §4.
**남은 것**: 백엔드에 알리기 → 처리방침 시행 → 계정과 키(사용자).

## main e2e가 시간 제한에 걸림 — 히트맵 스펙은 PC에서만 · `e2e-time`

**상태**: done (2027-01-02)
**변경**: #886 머지 뒤 main e2e가 실패한 테스트 없이 1,065/1,070번째에서 27분 제한에 끊겼다. `e2e/heatmap.spec.ts`는 점을 모아 보내는 것을 기다려 한 건에 9초쯤 걸리는데, 폭과 상관없는 검사를 모바일 · PC에서 두 번 돌았다. PC에서 한 번만 돌게 했다(약 1분).
**남은 것**: 여유가 1~2분뿐이다. 테스트가 더 늘면 job을 둘로 나누는 결정이 필요하다(사용자).

## 안내문구 상자 · 토글 · 카메라 그림 · `design-notice-0103`

**상태**: done (2027-01-03)
**변경**: Design Sync #896~#903 · #905~#910을 공용 부품에서 한 번에 맞췄다.
- `NoticeBox`: 패딩 12 · 간격 8 · 글자 14/500 · 새 확성기 그림 · 아이콘 세로 가운데(#896 · #898~#900 · #905 · #906 · #909). 누르는 상자("티켓 옵션이란?")는 회색 바탕 + 오른쪽 꺾쇠(`934:2034` · `956:4063`).
- `Toggle`: 손잡이 18(24 크기) · 12(18 크기), 둘레 3(#910).
- QR 체크인 카메라 · 막힘 그림을 손그림으로, 권한 안내에서는 검정(#901). 상세 정보 설명 글은 보조색(#896 · #898).
- 확인 창 글자(제목 16/700 · 본문 14/500 — #897 · #902 · #903 · #907 · #908)는 2026-12-28 DS 변경(#770) 때 이미 같아져 바뀐 코드가 없다.
**🤖 Claude 판단**
- 상세 정보 PC(`2517:1012`)만 안내 상자 위아래가 8(높이 40)이다. 나머지 PC 프레임은 모두 12(48)라 48로 통일했다.
- 여러 줄 모바일 상자의 아이콘은 프레임마다 위 · 가운데가 반씩이다. 닫기가 있는 상자만 위, 나머지는 가운데로 정했다.

## 대시보드 · 공연 사이드바 새 시안 · `design-891`

**상태**: done (2027-01-02)
**변경**: Design Sync #891(모바일 17장) · #892(`1904:2952`) · #893(PC 21장 · `2638:7187`).
- 유의사항과 공연 취소는 같은 칸이라 `DashboardNotice` 하나로 모았다. 모바일은 아이콘 + 제목 16 한 줄 아래 본문이 왼쪽 끝부터, PC는 아이콘 옆 칸(제목 14). 같은 DOM이고 배치는 CSS grid가 바꾼다.
- [공연 취소하기]는 직접 그린 빨간 글자 버튼을 버리고 DS `Button` warning · small(32)로.
- 도넛 색은 팔레트 200 단계. 일정 패널은 글자를 한 단계씩 키우고 선이 다음 점 가까이까지 이어진다.
- 사이드바 아이콘 여섯을 손그림으로(`src/ui/icons/README.md`). 티켓 · QR은 헤더 · 계정 메뉴 · 셀프 체크인에서도 같이 바뀐다.
- 취소 안내 문구 가이드(`2638:7187`)는 코드와 이미 같아 문구는 바꾸지 않았다.
**🤖 Claude 판단**
- 취소된 공연 PC 2장(`1912:3661` · `1912:4037`)만 일정 제목 16 · 오늘 13이고 나머지는 18 · 14 → 많은 쪽. 유의사항 제목도 PC 3장만 16 → 14.
- 범례의 판매 0 글자는 가이드대로 흐리게 둔다(화면 프레임은 진하게 그려져 있다).
**시안과 다름**: 공연 취소 시트(`1912:4413` · `1913:37303`)에는 ✕가 없지만 둔다. ✕를 빼는 것은 보기만 하는 시트뿐이고(사용자 결정 2027-01-01), 사유를 적는 동안 키보드가 올라오면 바깥을 누를 곳이 거의 없다.
**남은 것**: "준비중" · "D-7" 칩은 시안이 초록 · 빨강이지만 디자이너 답(2027-01-01)대로 보라. 도넛 색은 카드 배경과 대비가 1.2~2.2:1로 낮다(전 색도 1.3~1.6) — 범례의 이름 · 장수가 함께 있어 색만으로 읽지 않는다.

## 호스트 홈 · 멤버 · 설정 · 초대 수락 시안 다시 맞추기(#889 · #890) · `design-889`

**상태**: done (2027-01-03)
**변경**: #889(모바일 설정 10장 — 섹션 간격) · #890(PC 1440 35장)의 프레임을 지금 Figma에서 값으로 재고 맞췄다.
- **설정**: PC도 밑줄 칸(이름 · 소개글 · 연락처 글자 20, 유형 16) — 모바일만 밑줄이던 `lineMobile` · `lineCompactMobile`(Input · Dropdown)은 쓰는 곳이 없어 지웠다. 연락처 안내는 모든 폭에서 제목 안 괄호, 추가 버튼 글자는 "추가"(PC 48 높이, 읽어 주는 이름은 "문의처 추가" 그대로). 묶음 사이는 글자 수 줄까지 쳐서 모바일 · PC 모두 같은 간격.
- **PC 모달 머리**: 멤버 권한 · 멤버 초대 · 연락처 · 이미지 위치 조정만 제목 18 · 설명 14. DS `Modal` 기본(20 · 16, #842)은 그대로 두고 `headSize="sm"`(`ResponsiveOverlay` `modalHeadSize`)을 더했다.
- **멤버 권한 안내 PC**: 표의 ✓를 보라 → 초록(모바일과 같다).
- **호스트 홈**: 설정 톱니를 채운 그림(`ic_settings` concept-filled)으로 — 모바일 `741:30896`도 같다. 공연 카드 칩 좌우 10 → 8(모바일 `1478:15867` · PC `1496:12596`), 쓰는 곳이 없어진 `Chip` `wide`는 지웠다.
- 멤버 본문 · 연락처 팝업 · 초대 수락 · 만료 화면은 재서 같음.
**결정(🤖 Claude 판단 — 시안끼리 어긋난 곳은 많은 쪽)**:
- 프로필 ↔ 커버 이미지 사이: 모바일 4장은 40, 3장(`1478:9437` · `1458:4961` · `1476:8399`)은 0 → 40.
- 연락처 값 굵기(PC): 7장 400, 1장(`2429:15957`) 500 → 400.
- 업로드 실패 PC(`1556:15548`)만 이미지 아래가 16 더 넓다 → 나머지와 같게.
- 연락처 목록의 유형 글자: 기타 · 가린 줄만 400, 나머지 500 → 500.
- 삭제 영역 → 저장 바는 `1586:15515` 실측 113. `1496:12683`의 195는 프레임이 길어 벌어진 것.
- 문구 "정보에요"(시안) → "정보예요", 소개글 "0/15"(`1478:9437`) → 0/255 그대로.
- PC 이미지 칸은 가운데 [이미지 업로드] 대신 연필 유지(디자이너 답 `2059063144`).
**시안과 다르지만 둔 것**: 권한 변경 확인 창 `1496:10331`의 제목 16 · 설명 12(화면 18 · 14 — 확인 창은 관제탑이 따로 본다) · 상단 바의 메뉴 활성 표시와 로고 · 종 크기(셸).

## 햄버거 메뉴 새 모양 · 프로필 설정 · `design-911`

**상태**: done (2027-01-03)
**변경**: Design Sync #911(`2834:10476`) · #912(`3002:3529`).
- 로그인 햄버거 메뉴(관객 · 호스팅 공용): 프로필 + [설정] / 바로가기 3 / 메뉴 5줄. 아이콘 5개 · 컬러 그림 3개는 DS 새 그림(`menu-*`).
- 시안에서 빠진 호스트 목록 · 새 호스트 · 새 공연 만들기는 "공연 준비하기"(`/hosting`)에서 모두 된다 — QA SHELL-4가 본다.
- `/mypage` 모바일은 "프로필 설정". PC는 DOM만 같이 쓰고 모양은 그대로다(1024 · 1440 캡처를 수정 전과 픽셀로 대조해 차이 0).
- 닉네임을 저장하면 "저장했어요" 토스트 — 모바일에는 바뀐 이름을 보여 줄 자리가 없다.
**🤖 Claude 판단**
- 프로필 설정에 [기본 이미지로] · 닉네임 안내(이슈 #106 §4) · 마케팅 수신 철회(법적 의무) · 회원 탈퇴를 남겼다. 여기밖에 길이 없다. 바로가기 · 로그아웃은 햄버거 메뉴에 있어 모바일에서 숨겼다.
- 닉네임 글자 수는 서버대로 7(시안 10). Figma 코멘트로 물음.
- 벨은 점 자리만 새 시안에 맞췄다. 시안의 종은 일반 변형(`type=outline`)인데 지금 `notification` 파일에는 concept 그림이 들어 있다 — 관제탑이 일반 아이콘을 되살리면 맞는다(사용자 지시 2027-01-03, concept는 `<이름>-concept` 키로 나눔). 프로필 설정의 카메라(`3002:3566`)는 `type=concept`라 그때 `camera-concept`로 바꾼다.
- 배너 자리(`2834:10520`)는 보여 줄 것이 없어 그리지 않았다.

## 공연 기본 정보 새 시안(#894 · #895 · #904) · `design-894`

**상태**: done (2027-01-03)
**변경**: 프레임 11장을 지금 Figma에서 값으로 재고 맞췄다.
- **묶음**: `FormSection responsive`를 더했다 — 모바일 제목 16/700(`*`는 18 그대로), 안내 글자 보조색. 기본 정보만 쓰고 새 공연 · 티켓 폼은 그대로 18이다. 묶음 사이 모바일 12 · PC 24.
- **포스터**: 모바일 버튼은 primary 2 · `image` · 폭 180 가운데, PC는 Secondary · `image-add`. 같은 버튼이고 1024에서 CSS가 바꾼다. 모서리 모바일 8 · PC 12(빈 그림도).
- **장소**: 지도 모바일 170 · PC 147. 값이 있으면 주소 지우기 ✕. 좌표를 찾는 중에 지우면 `geocoding`이 남아 저장이 막히므로 함께 끝낸다.
- **문의처**: 모바일은 ⌄ + `ContactTypeSheet`(이미 있던 시트와 같은 모양) + 회색 동그라미 ✕, PC는 드롭다운 그대로. `Dropdown`에 `mobileChevron`을 더했다. 빈 줄 하나뿐이면 ✕가 없다(`2959:56845`).
- **태그** 33 · 모서리 8 · 분류 이름 12. **[미리보기]**는 primary 2 — 기본 정보만 쓰던 `previewVariant`를 지웠다.
- **공용 `Input`**: 쓴 글자 16/500(안내 글자는 400) — DS `State=Filled`(`282:1700` · `295:1816` · `73:15`)가 바뀐 것을 확인하고 모든 입력 칸에 반영했다.
**🤖 Claude 판단**
- "(등록 후에는 바꿀 수 없어요)"는 PC 시안대로 제목 옆에 항상. 모바일 시안에는 없어 잠긴 뒤 라디오 아래 안내만 남겼다.
- 지도 PC 높이는 한 장(`1277:29907`)만 144 → 많은 쪽 147.
- 티켓 여부 안내의 끝말은 모바일 "해요" · PC "합니다"로 시안끼리 달라 폭마다 시안대로.
- 취소·환불 기준은 PC 시안에 없어 모바일 모양 그대로 둔다.
**시안과 다르지만 둔 것**: 시각 칸 130 → 140(글자가 잘린다, 2027-01-01) · 태그 아래 120 여백(시안은 바가 내용을 덮어서 생긴 값, 우리 바는 자리를 차지한다).
**코드 리뷰(tap-review)**: 아래 바 흰 부분의 터치 통과 · 올리는 중 버튼 색 · 장소를 모두 비우면 안내 없이 옛 장소가 남던 것을 고쳤다. 포스터 버튼의 primary 2 색은 화면 CSS에 적었다 — 폭마다 변형이 바뀌는 버튼이 하나뿐이라 `Button` 변형은 두 번째가 생기면 만든다.

## 히트맵을 PostHog에서 Microsoft Clarity로 — 꺼진 상태로 · `clarity-heatmap`

2027-01-03

**변경**: 사용자 결정. PostHog 코드 · 환경 변수 · e2e 파일을 지우고 Clarity로 바꿨다. 나가는 값 · 방법 · 켜는 순서는 [`heatmap.md`](./heatmap.md).
- `NEXT_PUBLIC_POSTHOG_KEY` → `NEXT_PUBLIC_CLARITY_ID`. 비어 있으면 스크립트도 부르지 않는다.
- 공식 로더 대신 판 · 해시를 못 박은 본체를 부르고, clarity-js의 `upload` 함수 자리에서 주소를 가린 뒤 보낸다. 가리는 기준은 GA와 같다.
- clarity-js는 멈춘 뒤 부른 `stop`을 줄 세웠다가 다음 `start` 바로 뒤에 돌린다 — 도는 중(`clarity.v`)일 때만 멈춘다. 쿼리만 바뀌어도 스스로 멈춘다 — 우리가 다시 켠다.
**🤖 Claude 판단**: 글자 · 이미지를 모두 가림 · 공식 로더를 쓰지 않음. 이유는 heatmap §4. 실제 프로젝트에서 데이터가 쌓이는지는 켤 때 확인한다.

## 공연 상세 섹션 탭 — 누른 뒤 위쪽 높이가 바뀌면 어긋나던 것 · `fix-section-tab`

2027-01-03

**원인**: 부드러운 스크롤은 누른 순간의 자리를 목적지로 굳힌다. 옮기는 사이 위쪽 높이가 바뀌면 그만큼 어긋난 채 멈춘다 — 모바일은 티켓 목록(뼈대 → 카드, 85px. main e2e 53332754203), 크기를 모르는 본문 이미지는 모바일 1756 · PC 4197px. 실제 사용자에게도 생긴다.
**변경**: `useScrollSpy`의 누르기를 `scrollToAndHold`(`src/ui/hooks/scroll-pin.ts`)로 옮겼다. 사용자가 움직이기 전까지 그 섹션 머리에 맞춘다 — 옮기는 중이면 새 자리로 이어서, 멈춘 뒤면 바로. 휠 · 누르기 · 키 입력이 있거나 높이 변화 없이 스크롤되면 놓는다.
- 누르기 직전 스크롤의 `scrollend`가 누른 뒤에 올 수 있다. 도착하기 전의 끝 신호로 맞추면 화면이 한 번에 뛴다 — 목적지를 계산해 도착했을 때만 끝낸다.
- iOS Safari는 다시 부를 때마다 끊긴 스크롤의 `scrollend`를 보낸다. 부른 뒤 움직이지 않았으면 무시한다(다시 부르기 25 → 3번).
