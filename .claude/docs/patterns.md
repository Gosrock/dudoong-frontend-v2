# DuDoong-Front v2 — 구현 패턴

> 2026-10-14 개정. §1~§3(반응형 · 텍스트 · 레이아웃)은 vanilla-extract 기준이다. §4~§10(조회 · API 클라이언트 · 오버레이 · 계층 · 네이밍)은 tossinsu-desktop 인용을 지우고 DuDoong 규칙만 남겼다. §11 이후는 화면 패턴, §24는 화면별 에러 처리다. 2026-10-15 검토 2회차: 세션 상실·에러 토스트·URL 오버레이·zod enum 규칙을 확정하고 §24를 기획서 표 기준으로 채웠다. 같은 날 검토 3회차: 세션 표시를 `dd:session` 값 하나로 합치고 GM-1 결과를 셋으로 정했다(§5-1), `handleCodes` 헬퍼(§4-5), `?order=`는 열고 닫기 모두 `replace`(§6), GH-14는 브라우저에서만 읽는다(§4-2), 선물 취소 안내 조건을 백엔드 판정 순서에 맞췄다(§20).
> 2026-11-02 코드 패턴 점검 반영([`pattern-audit-2026-11-02.md`](./pattern-audit-2026-11-02.md)): 확인 창 계약(§6), 폼 방식 · 분류표(§4-4 · §23), list/detail 키 · 키 상수(§4-1), `src/utils` 범위(§7), 직접 구현하지 말 것 표에 debounce(es-toolkit) · 날짜 계산 · D-day · 금액 · `InlineError` · `infiniteListControls` · `handlersFrom`(§9), div 규칙(§3), 역할 표시 매핑(§22).
> 근거 문서: [`tech-decisions.md`](./tech-decisions.md), [`plan.md`](./plan.md), [`directory-structure.md`](./directory-structure.md), [`api-contract.md`](./api-contract.md)

---

## 1. 반응형 — CSS가 정하고, JS 분기는 마운트 뒤에만

**원칙: 서버와 클라이언트가 항상 같은 DOM을 그린다. 무엇이 보일지는 CSS가 정한다.** 첫 렌더에서 뷰포트를 JS로 판정하면 서버가 그린 것과 달라져 하이드레이션이 어긋난다.

브레이크포인트는 `src/ui/theme/breakpoints.ts` 한 곳에 있다. 지금 코드(P1): **desktop ≥ 1024px**, wide ≥ 1280px(옛 `Desktop - 27` 3단 배치용). 간격 토큰 `Space/7~10`도 같은 기준으로 데스크탑에서 커진다(design-system §1). **관객·호스팅 모두 1024부터 데스크탑이다**(사용자 결정 2026-10-31, design-requests Q38 닫힘). 호스팅 GUI 반응형 스펙의 1133 경계 대신 1024를 쓰고, 1024~1132는 GUI가 1133에서 그린 레이아웃을 쓴다. 호스팅 우측 패널 폭은 1280 · 1440에서 바뀐다(GUI 스펙). 경계가 하나라 토큰을 나누지 않는다(design-system §2).

### 1-1. 조건부 값 — sprinkles와 프리미티브 props

```tsx
// 모바일에서만 보임
<p className={sprinkles({ display: { mobile: 'block', desktop: 'none' } })}>…</p>

// 브레이크포인트별 간격
<Spacing size={{ mobile: 4, desktop: 6 }} />

// 방향 전환
<Flex direction={{ mobile: 'column', desktop: 'row' }} gap={4}>…</Flex>
```

둘 다 DOM에 있고 CSS가 하나만 보이게 한다. 조건 이름은 `mobile`(기본)·`desktop`이다(`src/ui/theme/sprinkles.css.ts`).

### 1-2. 이미지 소스가 다를 때

둘 다 렌더하고 조건부 `display`로 하나만 보이거나 `<picture>` + `<source media>`를 쓴다. 안 보이는 쪽까지 내려받는 것이 부담이면 `<picture>`를 쓴다.

### 1-3. 컴포넌트 자체가 바뀌어야 할 때 — `useMediaQueries()`

데스크탑은 사이드바, 모바일은 드로어처럼 **컴포넌트가 통째로 다를 때만** `src/ui/hooks/useMediaQueries.ts`를 쓴다. 첫 렌더는 서버와 같게 `null`이고 마운트 뒤에 `'mobile' | 'desktop'`을 판정한다. `null`일 때는 양쪽에 공통인 자리표시를 그린다.

| 상황 | 방법 |
|---|---|
| 보이기·숨기기, 간격, 방향, 크기 | sprinkles 조건부 값 / 프리미티브 props |
| 이미지 소스 | 둘 다 렌더 또는 `<picture>` |
| 컴포넌트 교체 | `useMediaQueries()` |

---

## 2. 텍스트 — `Txt`

- `<h1>`·`<p>`에 직접 글자 스타일을 주지 않는다. `Txt`를 쓴다(`src/ui/primitives/Txt.tsx`).
- 크기·굵기·행간·자간은 `typography` 프리셋으로 정한다. 프리셋은 Figma 텍스트 스타일 21개다(`src/ui/theme/typography.css.ts`, design-system §1). 이름은 Figma 이름을 정리한 것이다 — `Body/md` → `bodyMd`, `Heading/sm - emphasized` → `headingSmEmphasized`.
- 색은 **`colors`의 값**으로 넘긴다(`src/ui/theme/colors.ts`). 의미 색(`colors.textSecondary`, `colors.brandPrimary` …)은 CSS 변수라 이쪽을 먼저 쓴다(라이트 한 벌 — 다크 모드 미지원(사용자 결정 2026-10-25)). 원시 색(`colors.blue400` …)은 Figma Atomic 값 그대로다 — 의미 색에 없는 색이 꼭 필요할 때만 쓰고, 그런 색은 디자이너에게 의미 색 추가를 요청한다.
- 시맨틱 태그가 필요하면 스타일과 분리해 `as`로만 지정한다. 줄 수 제한은 `lines={1 | 2}`.
- **함정(세션 회고 10개 — 2026-11-01)**: `Txt`·`Flex`는 정해진 props만 DOM에 넘긴다 — `id`·`role`·`aria-*`·`data-*`·`ref`는 버려진다(P13b에서 e2e 8건 실패). 이런 속성은 감싸는 `div`·`span`·`p`에 단다.

```tsx
<Txt as="h2" typography="headingSmEmphasized">공연 정보</Txt>
<Txt typography="bodyMd" color={colors.textSecondary}>설명</Txt>
<Txt typography="headingSmEmphasized" lines={2}>긴 공연 제목은 두 줄에서 말줄임</Txt>
```

폰트: 본문은 Pretendard(가변, 동적 서브셋 CSS — 화면에 나온 글자 조각만 받는다), 숫자 전용 `titleNumber`는 Saira Condensed(`next/font/google`). `title`과 ConcertCard 제목의 Kartrider(넥슨 카트 고딕 ExtraBold)는 `next/font/local`로 직접 호스팅한다 — `preload: false`라 그 글자가 화면에 나올 때만 받는다(라이선스 확인 2026-11-09, design-system §1). 공연 카드가 첫 화면에 있는 라우트(`/` · `/events` · `/hosts/[hostId]`)만 page에 `<KartriderPreload />`(`src/ui/theme/KartriderPreload.tsx`)를 둬 미리 받는다 — 새로 ConcertCard를 첫 화면에 그리는 라우트도 같게. `fonts.ts`에 `preload: true`를 켜거나 라우트마다 `localFont`를 다시 부르지 않는다(모든 화면 preload · @font-face 두 벌).

---

## 3. 레이아웃 — `Flex` / `Spacing` 우선

- `div` + `display: flex` 대신 `<Flex>`, margin 대신 `<Spacing>`. 페이지 폭은 `<Container>`(Figma 그리드 여백 24 · 40 · 80), 구분선은 `<Divider>`.
- 구분선은 1px 선이든 섹션 띠든 `<Divider>` — `variant="section"`(흰 섹션 사이 회색 띠, 높이 space 4) · `inset={5}`(양 끝을 토큰만큼 들인 선). `.css.ts`에 `height: 1` · 섹션 간격 클래스를 새로 짜지 않는다(행 · 상자의 테두리 `borderBottom`은 그 요소의 모양이라 그대로). `Flex`는 `as`와 함께 `aria-label` · `role` · `id` · `data-testid`를 받는다 — `<section aria-label>`을 감싸려고 div를 하나 더 두지 않는다.
- 목록 표식 리셋은 `sprinkles({ listStyle: 'none' })`(`style([sprinkles({ listStyle: 'none' }), { … }])`). 전역 `ul, ol` 리셋은 없다 — 번호 · 글머리를 보이는 목록이 있다(체크아웃 동의 · 안내).
- 정렬은 `Flex.Center`(양축), `Flex.CenterVertical`(교차축), `Flex.CenterHorizontal`(주축).
- props는 토큰 키만 받는다 — `gap={4}`는 `Space/4`(16px). 반응형 값은 `{ mobile, desktop }`. `justify`·`align`은 CSS 값 그대로(`flex-start`·`space-between` — `start`·`between` 아님).
- 그 밖의 부품 함정: `Icon`의 `size`는 레지스트리에 있는 (이름, 크기) 조합만 받는다(대부분 24, 일부 12·20 — 다른 크기는 className으로). `Button`에 ghost 변형은 없다.
- **간격을 추측하지 않는다.** Figma 노드에서 읽고, 모르면 묻는다.

```tsx
<Flex direction="column" gap={2}>
  <Flex justify="space-between" fullWidth>
    <Txt typography="headingSmEmphasized">공연 정보</Txt>
    <Txt typography="labelSm" color={colors.textSecondary}>더보기</Txt>
  </Flex>
  <Spacing size={4} />
</Flex>
```

**함정 — 컬럼 방향 `Flex`는 자식을 가로로 늘리지 않는다.** 양끝 정렬 행이 내용 폭으로 줄어든다. 꽉 차야 하는 행에는 `fullWidth`를 준다(Storybook `Foundation/Primitives` → `FlexLayouts`).

`Flex`·`Spacing`·`Txt`·`Divider`·`Container`는 훅도 상태도 없어 서버 컴포넌트에서도 쓴다. `src/ui`의 공개 props 타입은 vanilla-extract 타입(Sprinkles, RecipeVariants)을 노출하지 않는다 — `src/ui/theme/types.ts`의 자체 타입(`SpaceKey`, `Responsive<T>` …)을 쓴다.

### 스타일을 쓰는 세 가지 방법

`css={css(...)}`처럼 컴포넌트 파일 안에 스타일을 정의하는 방법은 없다. 정의는 `.css.ts` 파일에만 둘 수 있다. 파일을 매번 만들지 않도록 층을 둔다(Storybook `Foundation/Styling methods`).

| 순서 | 방법 | 예 |
|---|---|---|
| 1 | 프리미티브 | `<Flex gap={4} align="center">` |
| 2 | `sprinkles()` 인라인 | `className={sprinkles({ marginTop: 4, background: 'grey' })}` |
| 3 | `Foo.css.ts` | 고유한 모양, 자손 선택자, 애니메이션, 변형(recipes) |

런타임에 정해지는 값은 CSS 변수에 넣는다.

```tsx
<div className={bar} style={assignInlineVars({ [progressVar]: `${rate}%` })} />
```

`Txt` · `Flex` · `Spacing`이 갖춰졌으므로 **flex·gap·margin만 하는 원시 `<div className={…}>`는 `Flex`·`Spacing`으로 쓴다**(리뷰에서 지적). 배경·테두리·자손 선택자처럼 고유한 모양을 가진 상자는 `.css.ts` + `div`로 둔다(2026-11-02 패턴 점검 D9 — 일괄로 고치지 않고 새 코드와 ⑥ `pattern-split`에서).

vanilla-extract 함정(⑥-forms, 2026-11-03): **DS 컴포넌트(`Input` · `RadioGroup` · `DatePicker` …)의 폭 · 간격을 덮는 클래스는 `selectors: { '&&': {…} }`로 세기를 올린다.** 같은 세기면 CSS 순서가 이기는데, 화면을 섹션 파일로 나누면 화면 CSS와 DS CSS가 다른 청크가 되고 페이지의 `<link>` 순서는 import 순서를 따르지 않는다(티켓 폼 "판매 수량" 칸이 136 → 199px로 풀려 320 리플로가 깨졌었다 — e2e `a11y.spec.ts` 리플로가 잡는다).

vanilla-extract 함정(회고 2026-11-01): `display`를 지정한 요소는 `&[hidden]{ display: none }`이 따로 필요하다. `selectors`의 자손 선택자(`& svg path`)는 쓸 수 없어 `globalStyle`로 쓴다. `.css.ts`는 함수를 export하지 않는다(빌드 실패). `space[8]`처럼 PC에서 값이 바뀌는 토큰이 있다 — 고정 값이 필요하면 토큰 정의를 보고 고른다.

---

### 고정 요소(2026-11-01, 이슈 #95 — tech-decisions §33)

- 스크롤은 문서(window)만 한다. 페이지 바깥 틀에 `overflow`·고정 `height`를 걸지 않는다.
- 상단 바는 `fixedBar`(`src/features/shared/shell/shell.css.ts`) — 자리는 셸 `barSpace`가 잡으니 페이지 안 헤더(하위 화면 · 공연 · 폼)도 자리를 따로 두지 않는다. sticky로 되돌리지 않는다(고무줄 때 같이 밀린다).
- 화면 높이를 채울 때 `100dvh`·`calc(100dvh - 58px)`를 쓰지 않는다 — 셸 안 본문은 `flex`로 남은 높이, 대기 화면은 `FULL_SCREEN_MIN_HEIGHT`(`src/ui/theme/bars.ts`).
- 그림·내용과 같이 움직여야 하는 늘 열린 말풍선은 흐름 안에 그린다. 포털 fixed로 띄우면 따로 논다.
- 화면 위 sticky 카드(공연 상세 PC 오른쪽 카드 · 공연 사이드바)는 `maxHeight: calc(100dvh - 바 …)` + `overflowY: auto` — 낮은 화면에서 아래가 안 닿지 않게.
- **iOS 키보드(실기기 2026-12-31)** — iOS Safari는 키보드가 올라와도 `position: fixed`의 기준 높이가 그대로고, 보이는 범위만 `visualViewport`(`height` · `offsetTop` · `scale`)로 알려 준다. 아래에 붙는 것을 키보드 위로 올릴 때는 `offsetTop`까지 빼고, `innerHeight`(확대하면 줄어든다)로 계산하지 않는다. **최신 iOS Safari(27.3 시뮬레이터)와 Android Chrome은 `interactiveWidget: 'resizes-content'`를 따라 기준 높이 자체가 줄어든다** — 지금 높이만 보면 키보드인지 모르니 키보드 없을 때의 높이와 견준다. 두 방식 모두 봐야 한다. 바텀시트는 `useSheetKeyboard`가 한다 — 시트 안에서 따로 하지 않는다.
- **빈 필수 칸으로 데려가기**는 `focusField`(`src/utils/focus-field.ts`) — 스크롤과 포커스를 같이. `.focus()`만 부르면 따라 스크롤하지 않는 브라우저가 있다.
- **공지 배너도 상단 바 바로 아래 고정**(사용자 요청 2026-12-20). 배너가 그려지는 동안 그 높이가 문서 변수 `--notice-banner-h`(`NOTICE_BANNER_HEIGHT`, 없거나 닫으면 0 · 모바일 몰입 화면 `SHELL_IMMERSIVE_ATTR`은 배너가 흐름 안이라 0)다. **바 아래에 붙는 것은 바 높이에 이 값을 더한다** — sticky `top`은 `belowBars(TOP_BAR_HEIGHT | HEADER_HEIGHT, 더할 값?)`, `maxHeight`는 `- NOTICE_BANNER_HEIGHT`, 문서 `scroll-padding-top`(global.css)과 `useStickyOffset`(문서 변수가 바뀌면 다시 잰다)은 이미 더한다. 아래(`bottom: 0`)에 붙는 바 · 시트 · 모달 안은 해당 없음.

## 4. 조회와 변경 — TanStack Query

정의와 기본 옵션의 근거는 [`tech-decisions.md`](./tech-decisions.md) §4. 여기에는 코드를 쓸 때 지킬 규칙만 둔다.

### 4-1. 정의 — 개별 export + `api` 객체

```ts
// src/api/host/queries.ts
export const hostDetailQuery = (hostId: string) =>
  queryOptions({
    queryKey: ['hosts', hostId],
    queryFn: () => api.get(`hosts/${hostId}`, HostDetailSchema, { public: true }),
    staleTime: 30_000,                  // 서버 프리페치 → 넘겨받은 직후 다시 조회하지 않는다
  });

export const hostViewerQuery = (hostId: string) =>
  queryOptions({
    queryKey: ['hosts', hostId, 'viewer'],   // 같은 엔드포인트, 쿠키와 함께 브라우저에서만
    queryFn: () => api.get(`hosts/${hostId}`, HostDetailSchema),
  });

// src/api/host/mutations.ts
export const addHostMembersMutation = (hostId: string) =>
  mutationOptions({
    mutationFn: (body: AddMembersRequest) => api.post(`hosts/${hostId}/members`, HostMemberListSchema, body),
  });
```

- 이름은 `{대상}Query` / `{동작}Mutation`. 도메인 객체로 묶지 않는다.
- queryKey는 경로를 쪼갠 모양으로 손으로 쓴다. `viewer`는 리소스 바로 뒤, `infinite`는 그 뒤, 파라미터는 마지막 원소다. 예: 호스트 공연 목록의 공개 키 `['hosts', id, 'events', 'infinite', params]`, 멤버용 `['hosts', id, 'events', 'viewer', 'infinite', params]`.
- **목록과 상세를 따로 무효화해야 하는 리소스는 `'list'`·`'detail'`을 끼운다**(2026-11-02 패턴 점검 D5 — 허용 규칙): 호스트 주문 `[…, 'orders', 'list', params]` · `[…, 'orders', 'detail', uuid]`, 발급 티켓·환불·공지도 같다. 무한 목록이면 `'list'` 뒤에 `'infinite'`(공지 `['notices', 'list', 'infinite', audience, {size}]`). 무효화는 접두 키(`hostOrdersKey(id)` 등)로 한다.
- 접두 키는 api의 상수·함수로만 쓴다 — `MY_TICKETS_KEY` · `NOTIFICATIONS_KEY` · `GIFTS_KEY` · `MY_EVENTS_KEY` · `eventManageKey(id)`(GE-3 아래 키 전부) · `hostOrdersKey(id)`. 화면·cache 파일에서 `['gifts']`·`['events', id, 'manage']`를 손으로 쓰거나 키 상수를 다시 정의하지 않는다(A12).
- `mutationOptions`에는 `mutationFn`만. 캐시 반영·토스트·이동은 화면의 `onSuccess`에.
- 의존값이 없으면 `skipToken`(또는 `useQuery`의 `enabled`). 파생 값은 호출부의 `select` 옵션. 헬퍼를 만들지 않는다.
- `useQuery(xxxQuery())`를 감싸기만 하는 훅을 만들지 않는다. 여러 쿼리를 합쳐 파생 상태를 만들 때만 훅을 둔다.

### 4-2. 공개 값과 사용자별 값은 키를 나눈다

서버 프리페치는 토큰 없이 돈다. 같은 응답에 사용자별 필드가 섞인 API(GH-3 `myRole`·`isFollowing`·**`contacts`**, GP-3 **`contacts`**, GH-14 준비중 공연, GG-3 `isReceiver`·`viewState`)는 두 쿼리로 읽는다. 연락처가 사용자별 값이 된 것은 백엔드 #846(2026-10-25 — GP-3·GH-3이 비로그인에게 전화·이메일을 가린다) 때문이다. GH-3 `members[].name`(#811로 생긴 필드)도 #846으로 비로그인에게 가려지지만 프론트는 `members`를 쓰지 않는다(멤버 줄은 GH-6).

| | 공개 쿼리 `xxxQuery` | viewer 쿼리 `xxxViewerQuery` |
|---|---|---|
| 키 | `['hosts', id]` | `['hosts', id, 'viewer']` |
| 조회 | 라우트 파일의 `<Prefetch>`(GH-14 목록은 예외 — 아래) | 브라우저, 세션이 있을 때만(`enabled`) |
| 화면이 읽는 것 | 공개 필드 | 사용자별 필드 |

- 사용자에 따라 달라지는 버튼은 viewer가 확정되거나 익명이 확정된 뒤에만 활성화한다. 그 전에는 비활성 자리표시.
- **익명이 확정되면 그 버튼은 요청을 보내지 않는 로그인 링크다**(`/login?redirect=현재경로`). 호스트 홈 ♡, 선물 랜딩 [선물받기]가 해당한다. 익명 상태에서 보호 API를 불러 401을 받는 경로를 만들지 않는다.
- 호스트 홈 공연 목록(GH-14)은 서버에서 프리페치하지 않는다. 브라우저에서 `useInfiniteQuery`로 읽는다(`(public)`이라 Suspense 없이, 스켈레톤으로). 비멤버는 공개 키, 멤버는 viewer 키. OG에 필요 없는 목록이라 서버 렌더 호출을 늘리지 않는다.
- 세션 쿼리(GM-1)가 확정된 뒤 viewer를 부르므로 요청이 직렬이 된다. 받아들인 비용이다.
- 변경의 `setQueryData`·무효화 대상은 viewer 키다. 공개 키에도 화면에 쓰는 같은 필드가 있으면 공개 키도 `invalidateQueries`한다. GH-3의 `followerCount`는 응답에 있지만 화면에 그리지 않으므로 팔로우 뒤 공개 키를 무효화하지 않는다.
- 토글 변경(♡)은 같은 `scope`로 묶어 요청을 순서대로 하나씩 보낸다. 마지막 클릭의 응답만 캐시에 반영하고, 마지막 요청이 실패하면 viewer를 다시 읽는다(P5c-L `useHostFollow`).
- 확인 전에 기다리는 영역을 화면마다 정한다.

| 화면 | 공개 값으로 그리는 것 | 세션·viewer가 확정될 때까지 기다리는 것 |
|---|---|---|
| 선물 랜딩 | OG, 공연 요약 | 상태 영역 전체(`viewState`·`isReceiver`에 따른 본문과 버튼)를 스켈레톤으로 |
| 호스트 홈 | 소개 | ♡ 상태, 설정·멤버 버튼, **연락처**(viewer 확정 뒤 `hostViewerQuery` 응답의 원문 — 추가 요청 없음. 확정 전·실패 동안은 공개(가린) 값 + `status` `pending`·`error`, 익명은 가린 값 그대로. `useHostHome().contacts`는 `ContactsState`). 공연 목록은 세션이 확정된 뒤 공개 키(비멤버) 또는 viewer 키(멤버)로 한 번만 읽는다 — 공개 목록을 그렸다가 바꾸지 않는다 |
| 공연 상세 | 연락처 시트를 열기 전 전부(공개 키 GP-3) | 연락처 시트 안 목록만: 시트를 열고(`open`) 세션이 있을 때 `eventDetailViewerQuery`(`['events', id, 'viewer']`, 쿠키, 프리페치 안 함, `staleTime` 0)로 원문을 읽는다(`useEventContacts(eventId, {open})` → `{status: idle\|pending\|ready\|error, items, masked, retry}`). 익명이면 요청 없이 가린 값. 한 번 받은 원문은 닫아도 유지 |

- **가린 값은 링크로 만들지 않는다**(`contact-link.ts` — `PHONE`·`EMAIL` 값에 `*`가 있으면 `masked: true`, `href: null`). 가린 이메일 `ab***@gmail.com`이 `mailto:` 링크가 되던 문제를 막는다. 알려진 한계: 원문 이메일 아이디에 `*`가 있으면 가린 값으로 오판한다(백엔드가 가림 여부를 따로 주지 않는다).
- 만료된 액세스 쿠키로 viewer를 부르면 #792 뒤로 401이 아니라 익명 200(가린 값)이 와서 재발급이 일어나지 않는다 → 연락처는 `masked: true`인 `ready`. 실제로 생기는 구간인지는 미확인(tech-decisions §4).

### 4-3. 경계

경계 컴포넌트는 `src/ui`의 `<ErrorBoundary>`·`<AsyncBoundary>`(= ErrorBoundary + Suspense) — **`@suspensive/react`를 감싸고 TanStack `QueryErrorResetBoundary`를 붙였다**(2026-10-31, tech-decisions §4·§15). [다시 시도]는 그 경계 안에서 실패한 쿼리의 에러 상태를 풀고 다시 그려 재조회한다. 화면은 `@suspensive/react`를 직접 import하지 않는다.

| prop | 뜻 |
|---|---|
| `rejected`(AsyncBoundary) · `fallback`(ErrorBoundary) | 에러 화면 `({ error, reset }) => …`. 기본은 "불러오지 못했어요" + [다시 시도] |
| `pending`(AsyncBoundary) | Suspense 대기 화면. 기본 `<ScreenLoader />` |
| `shouldCatch` | 이 경계가 잡을 에러 술어. **false면 부모 경계로 올라간다**(suspensive). 기본은 모두 잡는다 |
| `holdOn` | 잡되 에러 화면 없이 대기 화면을 계속 보일 에러. `isSessionLost`를 넘긴다(곧 로그인으로 이동, §5-1). `shouldCatch`보다 먼저 본다 |
| `resetKeys` | 바뀌면 에러를 풀고 다시 그린다(경로 id 등) |
| `ErrorBoundaryGroup` · `useErrorBoundaryGroup().reset` | 안의 경계를 한 번에 다시 시도(대시보드처럼 섹션이 여럿일 때 상단 [모두 다시 시도]) |
| `useErrorBoundary().setError(e)` | 렌더 밖(이펙트 등)의 에러를 가장 가까운 경계로 보낸다 |

`src/ui`는 도메인 에러를 모르므로 판별 술어는 features가 `src/api/errors.ts`에서 가져와 넘긴다: `isSessionLost`(holdOn), `isLocalBoundaryError`(shouldCatch — 세션 상실·403·404가 **아닌** 것).

**라우트 그룹별 규칙**

| 화면 | 규칙 |
|---|---|
| `(protected)` · `hosting` | `useSuspenseQuery` 화면을 `<AsyncBoundary holdOn={isSessionLost}>`로 감싼다. `@suspensive/react-query`는 쓰지 않는다 |
| 게이트 없는 `(app)` 화면(`/events`, `/login`, `/kakao/callback`) | `useQuery`만 쓴다. 서버 렌더에서 조회가 돌지 않게 한다 |
| `(public)` | 프리페치한 쿼리만 `useSuspenseQuery`. 프리페치하지 않은 쿼리(GP-5 등)는 `useQuery`. **이 그룹에는 Suspense·`AsyncBoundary`를 두지 않는다**(페이지·레이아웃 위에 두면 `notFound()` 상태 코드가 200으로 굳는다, CLAUDE.md·§6). 브라우저 조회 실패는 `model/` 훅의 `{status, retry}`로 그 자리에서 그린다. Suspense 없는 `<ErrorBoundary>`만은 화면 컴포넌트 안(서버 조회가 끝난 아래)에 둘 수 있다 |
| 오버레이 안 | 루트에서 렌더돼 라우트 경계 밖이다. 데이터를 읽는 오버레이는 안에 `<AsyncBoundary>`를 둔다 |

**바운더리 영역 설정 가이드**(V에서 화면을 그릴 때)

1. **라우트 경계 하나 — 화면 전체.** 화면 뷰의 맨 위(`*View.tsx`)에 `<AsyncBoundary holdOn={isSessionLost} rejected={…}>`. 여기서 화면 전체를 바꾸는 실패를 맡는다: 403·404는 공용 화면(호스팅은 `HostingAccessRejected`, 관객 주문은 각 `Rejected`), 그 밖은 화면 전체 [다시 시도]. 주소의 id가 바뀌면 `resetKeys={[id]}`.
2. **화면 섹션 — 지역 fallback.** 한 화면에 독립된 데이터 덩어리가 여럿이고(대시보드 카드, 상세의 부가 정보) **하나가 실패해도 나머지를 보여 줄 가치가 있으면** 섹션마다 `<AsyncBoundary shouldCatch={isLocalBoundaryError} pending={<섹션 스켈레톤 />}>`. 5xx·네트워크는 그 섹션 자리에서 [다시 시도], 403·404·세션 상실은 라우트 경계로 올라가 화면 전체 흐름(공용 화면·이동)을 그대로 탄다. 섹션이 여럿이면 `ErrorBoundaryGroup`으로 묶어 [모두 다시 시도]를 둘 수 있다.
3. **독립 위젯 — 화면을 막지 않는 것.** 벨·배너·추천처럼 실패해도 화면에 영향이 없는 것은 경계 대신 `useQuery` + `meta.silent`(토스트 없음)로 조용히 숨기거나, 경계를 쓰면 `rejected={() => null}`.
4. **지역 vs 전체 판단**: 실패한 데이터 없이 화면의 주 목적(주문 상세의 주문, 폼의 원래 값)을 할 수 없으면 화면 전체(1). 부가 정보·다른 탭·옆 패널이면 지역(2). 같은 쿼리를 여러 섹션이 읽으면 그 쿼리는 위쪽 경계 하나에서 읽는다(섹션마다 다른 fallback이 같은 에러를 두 번 그리지 않게).
5. **Suspense 대기 단위 = 경계 단위.** 경계를 나누면 대기 화면도 나뉜다(섹션별 스켈레톤). 한 번에 보여야 하는 것은 같은 경계 안에.
6. **변경(mutation) 실패는 경계로 보내지 않는다** — 호출 쪽 try/catch + `handleError`(§4-5). `throwOnError`는 조회의 첫 로딩 실패가 화면을 대체해야 할 때만.

### 4-4. 기본 옵션 요약

| 대상 | 값 |
|---|---|
| query `retry` | 5xx·네트워크 오류만 1회 |
| mutation `retry` | 없음 |
| 서버 프리페치 쿼리 | `staleTime` 30초 |
| 세션 쿼리(GM-1) | `staleTime` 5분. 로그인·로그아웃·프로필 수정 때 직접 갱신. `refetchOnWindowFocus`는 켜지만 stale일 때만 다시 조회하므로 5분 안에는 포커스로 갱신되지 않는다 — 다른 탭의 로그아웃은 `storage` 이벤트로 받는다(§5-1) |
| 조작 화면 · viewer 쿼리 | `staleTime` 0 |
| 호스팅 센터(공연준비 홈 GH-1·GE-1부터) | 전역 기본값 그대로 — `staleTime` 0, 5xx·네트워크 1회 재시도, 포커스 재조회. 브라우저에서만(게이트가 세션을 확정한 뒤 화면이 마운트된다). 변경 뒤에는 목록 접두 키(`MY_HOSTS_KEY` `['me','hosts']`·`MY_EVENTS_KEY` `['me','events']`)를 무효화한다(P10a-L, 2026-10-26) |
| 무한 목록 | 서버에서 프리페치하지 않는다. `<Prefetch>`는 `queries`만 받는다 |
| 폼 | 처음 값으로 한 번만 초기화하고 다시 온 쿼리가 편집 중인 값을 덮지 않는다 — RHF는 `defaultValues`, `useState` 폼은 처음 값(`base`)을 따로 들고 바뀐 필드는 그것과 비교한다. 어느 쪽을 쓰는지는 §23 "폼 방식"(2026-11-02 패턴 점검 D1). **손대지 않은** 호스팅 편집 폼(기본 정보 · 상세 정보 · 호스트 설정)은 다시 온 서버 값을 따라간다(`useFollowServer`, `rhf-form.ts` — 편집 · 저장 · 업로드 중이면 그대로). 저장 성공 때는 `reset(saved)`와 `markSeen(saved)`를 같이 부른다(2026-12-24) |

### 4-5. 에러 토스트와 변경 에러 처리

| 대상 | 규칙 |
|---|---|
| `QueryCache.onError` | `query.state.data !== undefined`일 때(배경 재조회 실패)만 토스트. 무한 목록의 다음 페이지 실패는 제외(하단 재시도가 맡는다, §12). 첫 로딩 실패는 화면 상태(`model/` 훅의 `{status, retry}`)·`<AsyncBoundary>`·공용 403·404 화면이 맡는다 |
| 화면의 조회 상태 | **데이터가 있으면 유지하고, 없을 때만 오류** — v5는 데이터가 남아 있어도 다시 읽기가 실패하면 `status`가 `error`다. 훅은 `query.status` · `isError` · `isSuccess`를 화면 갈래에 쓰지 않고 `queryStatus(query)`(`src/api/shared/query-status.ts`)를 돌려준다. 옛 값을 보이면 안 되는 코드(404 · 무효 초대)만 훅이 먼저 가른다. 재현은 `refetchFails`(`src/test/refetch-failure.tsx`)(2026-12-24 전수 리뷰 B) |
| `MutationCache.onError` | **로그만**(2026-10-31). 토스트는 호출 쪽 `handleError`가 띄운다 |
| 변경 호출 | `try { await m.mutateAsync(v) } catch (e) { handleError(e, { 코드: 처리 }) }`(`src/api/handle-error.ts`). 연쇄(단계마다 실패 처리가 다름)만 `const [data, error] = await tryCatch(m.mutateAsync(v))`(`src/utils/try-catch.ts`). 표에는 **동작이 있는 코드 · 칸 오류만** 적는다 — 표에 없는 코드는 공용 토스트(서버 `reason` 그대로). 동작이 있는 처리기도 문구는 `toastError(error)`로 알리고 동작한다(2026-12-27). 검증 실패(400 `BAD_REQUEST`, `isValidationError`)는 고정 문구 `VALIDATION_ERROR_MESSAGE`, `reason`이 비면 `FALLBACK_ERROR_MESSAGE`. 표에 없는 실패도 화면이 다 맡으면 `{ otherwise }` |
| `meta.silent` 조회 | 배경 재조회가 실패해도 토스트하지 않는다(벨 GN-2처럼 사용자가 할 일이 없는 배경 조회, `src/api/query-client.ts` `shouldToastQueryError` 세 번째 인자 `meta`, §21) |
| `SessionLostError` | 어디서도 토스트하지 않는다(`handleError`도 아무것도 안 한다). 경계는 `holdOn`으로 대기 화면 유지, 게이트도 무시한다(§5-1) |
| 끊긴 변경(TIMEOUT · NETWORK — `isUncertainChange`) | 서버에는 반영됐을 수 있다. **다시 보내지 않고 조회로만 확인한다**(`src/api/uncertain.ts`, 2026-12-23). 화면이 성공을 판정할 수 있으면 훅이 `mutationFn`을 `confirmLost(보내기, 확인)`로 감싼다 — 확인되면 그 값으로 성공 흐름(초대 수락 · 거절 · 선물받기 · 거절 · 호스트 만들기 · 공연 취소 · 예매자 주문 승인 · 거절 · 승인 후 취소 · 환불 완료 · 내 주문 취소). 그 밖의 변경은 `MutationCache`가 보이는 조회를 바로 · 5초 뒤 다시 읽고 공용 토스트 `UNCERTAIN_ERROR_MESSAGE`. 화면이 직접 맡으면 `meta: { rereadOnLost: false }`(주문 생성 — `ORDER_UNCERTAIN` + 같은 `Idempotency-Key`로 사람이 다시. **주문이 없다고 확실한 4xx만 키를 버리고**(`orderMayExist` — 5xx · 해석하지 못한 응답 · 408 · 429는 모름), 모르는 동안 보낸 내용을 그대로 두고 폼을 잠근다(`locked`). 그동안 매진 · 판매 종료로 화면을 치우지 않는다 — 2026-12-24) |
| 중복 | 토스트에 고정 id를 준다(쿼리는 queryKey 해시, 변경은 `mutation:<코드>`). 배경 재조회가 한꺼번에 실패해도 하나만 뜬다 |

**변경 에러는 호출 쪽이 명시적으로 처리한다**(TanStack 문서·TkDodo "Mastering Mutations" 권장과 같다). 화면이 맡는 코드와 그 처리를 `handleError`의 표 한 곳에 적는다 — 예전 `handleCodes`처럼 코드 목록(`meta.handledCodes`)을 전역에 미리 알릴 필요가 없다.

```ts
const queryClient = useQueryClient();
const mutation = useMutation({
  ...createOrderMutation(),
  // 화면이 사라져도 꼭 해야 하는 캐시 반영·무효화만(옵션 콜백은 언마운트 뒤에도 돈다)
  onSuccess: (order) => queryClient.setQueryData(myOrderQuery(order.orderUuid).queryKey, order),
});

const submit = async (body: CreateOrderRequest) => {
  try {
    const order = await mutation.mutateAsync(body);
    router.replace(orderCreatedHref(order.orderUuid));       // 성공 뒤 화면 반응(이동·안내)은 호출 쪽
  } catch (e) {
    handleError(e, {
      Order_400_22: () => setFormError('입금자명을 확인해 주세요'),
      Order_400_23: () => setFormError('옵션 답변을 확인해 주세요'),
    });                                                      // 표에 없으면 공용 토스트, 세션 상실이면 아무것도 안 함
  }
};

// 연쇄(옵션 만들고 → 티켓에 붙이기)는 단계마다 실패 처리가 달라 tryCatch로
const [option, createError] = await tryCatch(createOption.mutateAsync(body));
if (createError) return handleError(createError, CREATE_CODES);
const [, attachError] = await tryCatch(attachOption.mutateAsync(option.optionId));
if (attachError) return handleError(attachError, {}, { otherwise: () => setNotice('partial') });
```

| 어디에 | 무엇을 |
|---|---|
| `useMutation` 옵션 `onSuccess`(·`onMutate`) | 꼭 실행할 캐시 반영(`setQueryData`)·무효화·세션 정리. **화면 반응(setState·이동·토스트)은 두지 않는다** — `mutateAsync`는 옵션 `onSuccess`가 끝난 뒤 풀리므로 순서는 같다 |
| 호출 쪽(try 블록 · catch) | 성공 뒤 이동·안내는 try 블록에서 `mutateAsync` 뒤에(짧게 — 여기서 throw하면 catch의 공용 토스트로 간다), 실패 처리는 catch에서 `handleError` |
| 금지(eslint `no-restricted-syntax`) | 옵션 `onError`/`onSettled`, try 블록 밖이면서 `tryCatch(...)` 인자도 아닌 `mutateAsync`(catch 블록 안도), `mutate`. 예외: **낙관 갱신 되돌리기**는 옵션 `onError`에 두고 `eslint-disable-next-line`에 이유(알림 읽음 §21) |

테스트는 `vitest.setup.ts`가 테스트마다 등록하는 공용 토스트 스파이 `errorToast`(`src/test/error-toast.ts`)로 "화면이 맡음(`not.toHaveBeenCalled`)"·"공용 토스트(`toHaveBeenCalledWith(문구, 'mutation:<코드>')`)"를 본다.

## 5. API 클라이언트

`src/api/client.ts`에 ky 인스턴스·래퍼 해제·401 처리를 두고, `src/api/http.ts`가 그 위에 객체 둘을 연다.

| 객체 | 경로 | 기본 주소 |
|---|---|---|
| `api` | `/api/v2` | 브라우저는 `${location.origin}/api/v2`, 서버는 `API_INTERNAL_URL`(`http://localhost:8080/api/v2`, `/api/v2`로 끝나야 한다) |
| `authApi` | `/api/v1/auth` | 로그인 콜백, 재발급, 로그아웃, 탈퇴. 지금 쓰는 곳은 브라우저뿐이지만 서버 분기도 있다(`API_INTERNAL_URL`의 `/v2` → `/v1/auth`). **401 가로채기(재발급·재시도)가 없다** |

```ts
// 개념 — 훅(afterResponse)이 아니라 객체 안에서 처리한다(ky 2.x 훅 방식은 스파이크에서 실패, tech-decisions §22)
// 요약. 실제 코드는 src/api/http.ts · client.ts
const prefix = typeof window === 'undefined'
  ? (process.env.API_INTERNAL_URL || 'http://localhost:8080/api/v2')   // 요청마다 읽는다, /api/v2로 끝나야 한다
  : `${window.location.origin}/api/v2`;                                // ky의 Request가 절대 URL을 요구한다
let res;
try {
  res = await kyBase(path, { prefix, credentials: isPublic ? 'omit' : 'include', … });  // throwHttpErrors: false
} catch (e) {   // ky 에러 메시지에는 URL(토큰)이 들어 있다 → URL 없는 ApiError로
  if (isTimeoutError(e)) throw new ApiError(0, 'TIMEOUT', '', route);   // reason은 비우고 route(`GET gifts/:param`)는 따로
  if (isNetworkError(e)) throw new ApiError(0, 'NETWORK', '', route);
  throw e;
}
// 본문은 마감 시각 안에서 읽는다(끊김 NETWORK, 시간 초과 TIMEOUT)
// unwrap: JSON 파싱 실패 → NON_JSON, 래퍼 모양 아님 → BAD_ENVELOPE, 실패 응답 → ApiError(HTTP 상태, code, reason),
//         스키마 불일치 → 로그(라우트 패턴·issue 경로) 후 PARSE_ERROR
```

- 에러는 `ApiError{status, code, reason}`와 그 하위 클래스 `SessionLostError`(§5-1)다. `status`는 언제나 **HTTP 상태**다. 본문 `status`는 보지 않는다(#808 전에는 토큰 없음 401의 본문이 403이었다. 지금은 같지만 HTTP 상태 분기 원칙은 그대로, api-contract §1).
- **본문이 JSON이 아니면 `ApiError(res.status, 'NON_JSON', '')`**를 던진다. 래퍼 모양이 아니면 `BAD_ENVELOPE`, 스키마와 맞지 않으면 `PARSE_ERROR`(재시도하지 않는다 — 실제 코드는 `src/api/client.ts`). 백엔드 재기동 중 nginx가 돌려주는 HTML 502가 `SyntaxError`로 새면 "5xx만 재시도", "재발급 5xx = 일시 오류" 판정이 모두 깨진다. Vitest 대상(P3): HTML 502 → `ApiError{status: 502, code: 'NON_JSON'}`.
- ky 인스턴스(`client.ts`)는 기준 주소 없이 만든다. `http.ts`가 요청마다 `prefix`를 넘긴다(서버 판정은 `typeof window === 'undefined'`). 인스턴스를 만들 때 주소를 고정하면 "호출 시점에 읽는다"가 깨진다.
- 화면에서 코드를 꺼낼 때는 `getErrorCode(e: unknown): string | null`. 네트워크 오류·파싱 실패에서도 throw하지 않는다.
- **응답 enum은 `openEnum(name, values)` 한 가지로만 연다**(tech-decisions §4 zod 정책). 모르는 문자열은 `UNKNOWN`(enum 이름만 로그, 같은 이름은 한 번), 누락·비문자열은 `PARSE_ERROR`. 상태·타입을 화면으로 바꾸는 매핑에는 모두 `UNKNOWN` 분기를 둔다. `.or(z.string())`은 쓰지 않는다(타입이 `string`으로 합쳐져 완전성 검사를 잃는다).
- `src/api`는 리다이렉트도 토스트도 하지 않는다. 던지기만 한다.
- 서버 쪽 기본 주소는 호출 시점에 `process.env.API_INTERNAL_URL || 'http://localhost:8080/api/v2'`로 읽는다(모듈 최상위에서 읽지 않는다). 서버 전용 env 모듈이 없으므로 브라우저 번들에 서버 코드가 섞이지 않는다.

### 5-1. 401 처리

규칙의 정본은 [`tech-decisions.md`](./tech-decisions.md) §4 인증. 구현할 때 보는 요약이다.

**세션 표시 `dd:session`** — `localStorage`에 둔다. 로그인할 때마다 새로 만드는 무작위 값이다. 값이 있으면 "이 브라우저에 세션이 있었다", 값이 바뀌면 "다른 세션"이다. 로그인 성공 때 세우고, 세션 상실·로그아웃 때 지운다. 저장소 접근이 실패하면 값 없음으로 본다.

| 상황 | 처리 |
|---|---|
| `dd:session`이 없을 때의 401 | 재발급도 `onSessionLost`도 없이 `ApiError(401)`로 던진다. 익명 방문자가 재발급 요청을 만들지 않는다 |
| `dd:session`이 있을 때 보호 요청의 401(코드 무관) | 재발급을 한 번 시도 → 성공하면 원 요청 재시도 |
| 재발급 직렬화 | `navigator.locks.request('dudoong-auth-refresh', { signal: AbortSignal.timeout(15_000) }, …)`. 잠금 안에서 `dd:refreshedAt`이 원 요청을 보낸 시각보다 뒤면 다른 탭이 이미 갱신했으므로 재발급 없이 원 요청만 다시 보낸다. 아니면 `authApi`로 재발급을 부르고(타임아웃 10초), 성공하면 `dd:refreshedAt`을 기록한다. 잠금 대기가 abort되면 일시 오류 |
| 재발급 결과 | 2xx = 성공. **429·408을 뺀 4xx = 세션 상실** — 401(코드 무관), 403(`AUTH_403_1`, 정지 계정 `USER_403_1`), `USER_404_1`, 400. 재시도하지 않는다(예전의 "낡은 액세스 쿠키 401이면 한 번 더"는 백엔드 #792로 재발급이 `permitAll` 익명이 돼 2026-10-25 지웠다, api-contract §9). 429(IP 요청 제한 `GLOBAL_429_1`)·408·5xx·네트워크·타임아웃 = 일시 오류 — **재발급 응답의 에러**를 던지고 세션은 유지한다(5xx 재시도 규칙이 그대로 적용된다) |
| Web Locks가 없을 때 | 탭 안 single-flight만. 재발급이 403이어도 그 사이 `dd:refreshedAt`이 바뀌었으면(다른 탭이 먼저 갱신) 원 요청을 한 번 재시도한다 |
| 세션 쿼리(GM-1) | 결과는 셋이다. **세션** / **`null`**(`dd:session` 없음의 401, 또는 재발급이 세션 상실) / **throw**(GM-1의 5xx·네트워크, 재발급 일시 오류) |
| 로그인 게이트(`(protected)`·`hosting` 레이아웃) | pending = 스켈레톤. `null` = `/login?redirect=…`. error = children 대신 전체 화면 재시도(`AsyncBoundary`의 재시도 UI), **이동하지 않는다**. `/login/expired`로는 보내지 않는다 — 그건 `handleSessionLost`만 한다(`onSessionLost` · 체크아웃의 주문 401, #783) |
| 공개 GET(`{ public: true }`) | 항상 `credentials: 'omit'`. 401이 올 일이 없다 |
| `authApi` | 401 가로채기 없음. 잠금 안에서 재발급을 부르므로 같은 잠금을 다시 요청하는 교착이 없다 |
| 로그인 콜백 | 성공 → `dd:session`을 새 값으로 세우고 `location.assign(redirect)`(하드 이동 — 익명으로 캐시된 GM-1·viewer를 버린다). `USER_403_1` → "이용이 제한된 계정이에요". `AUTH_400_1`(OAuth `state` 불일치) → 로그인 다시 시작. 그 밖(401 포함) → 일반 실패(`failed`), 재시도 없음(예전의 401 "잠시 후 다시" 분기는 #792로 원인이 없어져 2026-10-25 지웠다) |
| 로그아웃 | 진행 중인 mutation이 있으면(`useIsMutating() > 0`) 버튼 비활성. 성공했을 때만 `queryClient.clear()` → `dd:session` 제거 → 이동. 실패(5xx·네트워크)면 로그인 상태 그대로 토스트 + 확인 창 [다시 시도] — 버튼은 `logoutOrRetry(logout)`으로 부른다(2026-12-23). 백엔드는 언제나 200 + 쿠키 삭제(#793) |

**세션 상실(`onSessionLost`)** — 모듈 플래그로 **한 번만** 실행한다. 동시에 실패한 401 N건은 모두 `SessionLostError`(`ApiError` 하위)로 끝난다. `QueryCache`/`MutationCache`의 `onError`, `<AsyncBoundary>`, 게이트는 이 에러를 무시한다(토스트·에러 화면 없이 fallback 유지, 곧 이동한다).

1. `queryClient.clear()`
2. `dd:session` 제거
3. 현재 위치에 따라 이동: `(protected)` 또는 `/hosting` 아래면 `location.assign('/login/expired?redirect=' + 현재경로)`, 그 밖(공개 화면·`/events`·`/login`)이면 `location.reload()` — 같은 주소에서 익명으로 다시 그린다. 하던 일의 상태를 알려야 하는 화면은 `holdSessionLostContext`로 안내를 걸어 둔다. 체크아웃은 주문 요청이 401이면(세션 표시가 없던 401 포함) `handleSessionLost`를 직접 한 번 더 불러 안내를 확정한다(§24 P7)

**다른 탭·뒤로가기**

- `window`의 `storage` 이벤트로 `dd:session`이 **사라지거나 값이 바뀌면** `queryClient.clear()` 후, 보호 영역이면 `location.assign('/login?redirect=…')`, 그 밖이면 `location.reload()`. 한 탭의 로그아웃·계정 전환이 다른 탭에 남은 이전 사용자 화면을 지운다.
- 루트에 `pageshow` 핸들러를 두고, `event.persisted`이면서 `dd:session` 값이 페이지 로드 때와 다르면 `location.reload()`. 값 비교라 "A 로그아웃 → B 로그인 → 뒤로가기로 A 화면 복원"도 잡는다.
- 이동은 `src/api`가 하지 않는다. `src/api`는 `setAuthHandlers({ refresh, onSessionLost })`로 주입받고, 등록은 `features/shared/auth`가 한다. 그래서 `src/api`가 `features`나 라우터를 import하지 않는다.
- `localStorage`는 Safari ITP에서 7일 미방문 시 지워질 수 있다. 그러면 리프레시 쿠키가 살아 있어도 조용한 재발급 대신 익명으로 시작한다. 운영·스테이징 토큰 수명은 6일(518400초, B2 답 2026-10-31)이라 리프레시가 7일보다 먼저 끝나 영향이 없다(tech-decisions §4 인증). 수명이 7일 이상으로 늘면 다시 본다.

### 5-2. 로그

서버 로그(`serverQuery`, 파싱 실패)에 남기는 경로는 `routePattern()`의 라우트 패턴이다(예: `GET gifts/:param`, 쿼리스트링은 버린다). 실제 토큰이 든 경로·쿼리를 남기지 않는다. 계좌번호·입금자명·토큰은 값으로도 넣지 않는다.

---

## 6. 오버레이 — `overlay-kit`

- 확인·시트·모달은 `overlay-kit` 하나로 연다. `window.confirm()`을 쓰지 않는다.
- **"확인 누르면 서버 호출 후 닫힘"은 `src/ui`의 `EasyOverlay`로 쓴다.** `onConfirm`(Promise)이 도는 동안 버튼을 잠그고, 성공하면 닫고, 실패하면 오버레이를 유지한다. 실패 토스트는 기본적으로 공용 토스트(`handleError` 기본, §4-5)에 맡긴다. 동작이 따라야 하는 코드만 `handleError`의 표에 넣고, 문구는 거기서도 서버 것이다(`toastError`). 1차 소비처는 P13a(승인·거절·취소·환불 완료)와 P8b(선물 보내기·회수·반환·거절).
  - **확인 창 계약(사용자 결정 2026-11-02, 패턴 점검 A1) — "실패하면 열린 채, 성공하면 닫힘"**: `onConfirm`이 **`false`로 resolve하거나 throw하면 열린 채**, 그 밖의 값(`true`·`undefined`)으로 resolve하면 닫히고 `openConfirm`은 `true`. model 훅은 지금처럼 `Promise<boolean>`(성공 `true`, 실패면 `handleError` 뒤 `false`)을 돌려주고, 호출 쪽은 그대로 넘긴다.

    ```ts
    const ok = await openConfirm({ title: '멤버를 삭제할까요?', onConfirm: () => m.remove(userId) });
    if (ok) toast('멤버를 삭제했어요');
    ```
  - **다시 읽기는 기다리지 않는다**(2026-12-23 스테이징 테스트 버그 4, 2026-12-24 모든 변경): 응답 값을 `setQueryData`로 먼저 넣고 무효화는 `void`. 옵션 `onSuccess`가 무효화를 `await`하거나 그 Promise를 **돌려주면** 서버가 느릴 때 창 · 버튼만 불러오는 중으로 남는다. 응답에 없는 값은 아는 만큼 먼저 바꾼다(목록에서 행 빼기 `filterPages`, 처리한 주문 행의 상태). 앞선 다시 읽기가 아직 도는 키에는 `putFresh`(`hosting/shared/model/event-cache.ts`)로 넣는다 — 그냥 넣으면 늦게 온 옛 값이 덮는다. 테스트는 `src/test/slow-server.tsx`(`open` → `stall()` → `run`)
  - **표의 코드로 "다시 읽은 화면이 답"인 실패는 닫는다**(묶음 ③ 선물 랜딩 · ④ 멤버 · 티켓 카드, 2026-11-03): 이미 없는 멤버(`HOST_404_2`)·그새 팔린 티켓(`Ticket_Item_400_7`)처럼 다시 읽은 목록이 결과인 코드는(문구는 훅이 `toastError`로) 훅이 `false`가 아닌 값(`'missing'` · `'reread'`)을 돌려주고, 호출 쪽은 성공(`true`)일 때만 토스트한다 — `onConfirm: async () => { const r = await m.remove(id); if (r === true) toast(…); return r !== false; }`. 확인 창이 열린 채면 같은 실패를 되풀이한다. 선물 시트(`GiftActionResult`) · 공연 취소 창(`CancelEventActionResult`)도 같다(2026-12-27)

    쓰지 않는 것: `let ok = false` 클로저로 결과를 따로 들기(실패해도 닫힌다), 닫힌 뒤에 서버 부르기, `false`를 throw로 바꾸기, 시트에 pending·effect 닫기를 직접 달기. 옮기기는 ③(관객)·④(호스팅). 시트 안에 에러 문구를 띄워야 하는 확인(선물 보내기 `TicketGiftButton`, 탈퇴 `USER_400_6`)은 `content`에 문구를 넣고 훅의 에러 상태를 읽는다 — ③에서 맞는지 본다.
- **뒤로가기는 열린 오버레이를 닫는다**(P2 사용자 결정). 시트·모달·팝업(`BottomSheet`·`Modal`·`Popup`·`ResponsiveOverlay`·`EasyOverlay`)은 `useCloseOnBack`으로 열 때 `window.history.pushState({ ...history.state, ddOverlay: id }, '', location.href)`로 항목을 하나 넣는다(주소는 그대로, Next의 `__NA` 등 기존 state 보존). 뒤로가기(popstate)로 표시가 빠지면 닫히고, UI로 닫으면(버튼·Esc·바깥·스와이프) 내 항목이 맨 위일 때 `history.back()`으로 소비한다. 겹친 오버레이는 맨 위 것만 닫힌다. 토스트·팝오버·툴팁·메뉴는 해당 없다. 실제 Next 16 dev 서버에서 RSC 재요청 0건을 확인했다.
- **폼 화면은 `bfcacheId` key**(2026-12-24 전수 리뷰 3-1 · 5-1 · 5-2) — Next는 떠난 화면을 `<Activity>`로 숨겨 state를 남긴다. 링크 · `push`로 다시 들어오면 앞 방문의 값 · 제출 완료 상태가 그대로라 새 폼이 아니다. 입력이나 제출 상태가 있는 화면은 본문을 안쪽 컴포넌트로 두고 `<Foo key={useRouter().bfcacheId} />`로 그린다. 뒤로 · 앞으로 가기, `refresh()`, 쿼리만 바뀌는 이동에서는 값이 같아 이어서 쓴다. e2e는 `reentry.spec.ts`. 티켓탭처럼 일부(캐러셀 위치)는 이어 써야 하면 `key` 대신 `bfcacheId`가 바뀐 렌더에서 버릴 state만 비운다(#599).
- **오버레이 기록 규칙**(`useCloseOnBack`, 2026-12-24 전수 리뷰 2-2 · 2-3): ① 조건부로 그리는(`{x && <Layer/>}`) 오버레이는 층 안이 아니라 **`open`을 false로 그리는 부모**가 `useCloseOnBack(open, close)`을 부른다 — 열린 채 떼어지면 훅은 `back()`을 부르지 않는다(화면 이동을 되돌릴 수 있다). ② 진행 중 잠금은 `dismissible={false}` — 뒤로가기도 잠긴다(`hold`). 가입 창만 `holdBack={false}`. ③ `onOpenChange(false)`에서 확인 창으로 묻는 시트는 `confirmsClose`를 준다 — 없으면 [계속 수정하기] 뒤의 뒤로가기가 묻지 않고 화면을 떠난다. ④ 오버레이 안에서 주소를 바꾸거나 같은 경로로 옮길 때는 `leaveOverlayEntry()`로 기록을 소비한 뒤에 한다. 드로어 링크는 `useDrawerNavigate`. e2e는 `overlay-back.spec.ts`.
  - `EasyOverlay`의 `onConfirm`이 도는 동안 뒤로가기는 무시한다(항목을 다시 넣는다). 요청은 이미 갔으니 결과를 보여 준다. 성공하면 항목을 소비한 뒤 resolve하므로 호출한 쪽이 `await` 뒤에 `router.push`해도 엇갈리지 않는다.
  - **오버레이 안에서 다른 경로로 갈 때는 `router.replace`·`<Link replace>`를 쓴다.** push하면 기록이 [A, A+오버레이, B]가 되어 B에서 뒤로가기를 두 번 눌러야 A로 간다.
  - **닫고 나서 이동이 더 안전하다**(회고 p6·p7·p11 — 드로어 링크와 `close()`의 `history.back()`이 경쟁해 이동이 씹힘): 먼저 닫고, `ddOverlay` 항목이 빠지는 popstate를 기다린 뒤 `push`한다(`useCloseOnBack().release()`와 같은 순서). Next 16은 뒤로가기 때 라우트 state를 살려 두므로, 열림 state를 둔 채 가면 돌아왔을 때 다시 열린다. 확인 다이얼로그 안의 변경은 `release()` 뒤에 `submit()`한다.
  - 남는 경우: 오버레이가 열린 채 새로고침하면 뒤로가기가 한 번 헛돈다. 드물어 두었다. (위에 다른 오버레이가 있는 채 아래 것을 UI로 닫을 때 남는 항목은 위 것이 닫히거나 뒤로가기로 닿을 때 훅이 걷어 낸다 — #596)
  - **[취소] 자리가 버리는 쪽인 확인 창**("그만둘까요?"의 [닫기])은 결과 `false`로 판단하지 않는다 — Esc · ✕ · 바깥 · 뒤로가기도 `false`다. `openConfirm`의 `onCancel`(버튼을 직접 눌렀을 때만 불린다)로 가른다(전수 리뷰 7-5, `confirmDiscard`).
  - **요청 중에는 창을 닫지 않는다** — 실패하면 그 창에서 다시 누르는 시트는 `dismissible={!pending}` + [돌아가기] `disabled`. 변경을 시작한 상세를 닫을 수 있는 화면은 응답이 왔을 때 지금 대상과 비교해, 다르면 토스트만 띄우고 지금 상세를 건드리지 않는다(전수 리뷰 5-9 · 6-6).
- **URL로 여는 오버레이는 `overlay.open`을 쓰지 않는다.** 예매자 관리의 `?order={orderUuid}`처럼 주소가 원본인 것은 페이지가 쿼리 값을 보고 선언적으로 렌더한다. 위 규칙과 맞춰 **열 때는 `pushState`(파라미터를 더한 주소, state에 `ddOverlay` 표시), 닫을 때는 표시가 있으면 `router.back()`, 없으면(주소로 바로 들어온 경우) `router.replace`로 그 파라미터만 지운다.** 다른 쿼리(`?tab=`)는 남긴다. Next 라우터와 `useSearchParams`가 `pushState`를 따라간다. **P13a-L 구현(`useGuestsUrlState`)**: 열기 `pushState({ ddOverlay: 'guests-order' }, '', ?order=…)` — 첫 인자에 Next state(`__NA`)를 펼치지 않는다(Next가 내부 값을 덧붙이고 `useSearchParams`를 갱신한다, `app-router.js` `copyNextJsInternalHistoryState`). 닫기는 표시가 맨 위면 `router.back()`, 없으면 `router.replace` 대신 같은 결과의 얕은 `replaceState(null, …)`(§13 — 서버 왕복 없음). 상세에서 다른 주문을 열면 항목을 더 쌓지 않는다(`replaceState`). 탭(`?tab=`)도 얕은 교체이고 탭을 바꾸면 `order`를 지운다.
- 경로가 바뀌면 `overlay.unmountAll()`을 호출한다. 이 감시는 루트 `Providers`의 children을 감싸지 않는 말단 컴포넌트 `<OverlayRouteReset />`이 하고, 형제 위치의 `<Suspense fallback={null}>` 안에 둔다. 이 파일과 `providers.tsx`는 `src/app`에 두는 루트 셸 클라이언트 파일이다(라우트 파일이 아닌 예외 둘, tech-decisions §8).
- **`usePathname`·`useSearchParams`를 쓰는 컴포넌트는 children을 감싸지 않는 말단으로 두고 자체 `<Suspense fallback={null}>`로 감싼다.** Cache Components에서 이 훅은 `generateStaticParams`가 없는 동적 경로에서 suspend하고, Suspense가 없으면 빌드가 실패한다. children을 감싸는 위치에 Suspense를 두면 `(public)` 서버 조회 라우트 위에 경계가 생겨 404 상태 코드가 깨진다(tech-decisions §2). 이 규칙은 **셸·`(public)`에 닿는 컴포넌트** 몫이다 — 서버 조회가 없는 `(app)`·`hosting` 그룹은 레이아웃이 children 전체를 `<Suspense>`로 감싸므로 그 안의 페이지·model 훅(`useEventList`·`useHostingHome`·`useGuestsUrlState` 등)은 자체 Suspense 없이 써도 된다(tech-decisions §2, 2026-11-02 패턴 점검 D8).
- **`(app)` 화면으로 `router.push`할 때 본문이 300ms쯤 비는 것** — 그룹 레이아웃의 `<Suspense>`는 fallback이 없어, 미리 받은 것이 없으면 빈 화면이 먼저 커밋된다. 앞 화면과 겹치는 내용이 있는 화면은 페이지에 `<Suspense fallback={…}>`(주소 id는 `useParams`)을 두고 앞 화면에서 `router.prefetch(href, { onInvalidate })`를 부른다(받아 둔 것은 5분 뒤 만료 — `onInvalidate`에서 다시 받는다, `EventDetailView`). 둘 다 있어야 한다(예: 상세 → 결제, `CheckoutPending`). `<Link>`는 알아서 미리 받으니 fallback만 있으면 된다.
  - 지키는 404는 **크롤러 UA(`htmlLimitedBots`)의 404**다. 브라우저 · curl 기본 UA는 이 규칙을 지켜도 빌드 때 만든 빈 셸이 먼저 나가 **200 + not-found 화면 + `noindex`**이다 — 결정된 동작(tech-decisions §26). "없는 공연이 200"을 확인할 때는 크롤러 UA(`-A Googlebot/2.1`)로 요청한다(implementation-log "404 상태 코드 — 실서버(2026-11-14)").
- **숨은 Activity DOM이 `:has`·`querySelector`에 걸린다.** Next 16은 이동할 때 이전 페이지를 지우지 않고 React `<Activity>`로 `display: none` 숨겨 DOM에 남긴다(`node_modules/next/dist/docs/01-app/02-guides/preserving-ui-state.md`). "DOM에 있으면 지금 화면"으로 판정하지 않는다 — 셸이 읽는 표시(`data-event-scope` · `data-shell-subheader` · `data-shell-no-search` · `data-protected-area`)는 그 요소에 `useActivityMarker()` ref를 걸고, 판정은 `activeMarker(attr)`(`[attr]:not([data-activity-hidden])`)로 한다(`src/ui/hooks/useActivityMarker.ts` · `src/ui/hooks/activity-marker.ts` — 셸과 무관한 유틸이라 `src/ui`(코드 패턴 점검 A15, 2026-11-03). 숨겨질 때 layout effect 정리가 `data-activity-hidden`을 붙인다. 서버 HTML에는 없어 새로고침 첫 화면은 그대로 맞는다). 표시를 단 쪽 effect로 부모에 속성을 걸고 정리하는 방식(`TicketFormView` `useHideEventHeader`)도 같은 이유다. e2e: `e2e/shell-activity.spec.ts`(fix-qa-1101).

---

## 7. 계층 — 단방향 규칙

```
src/app → src/features → src/ui → src/api → src/utils
```

- 화살표 방향으로만 import한다. `ui`는 `api`를 import할 수 있다(타입, 쿼리 정의).
- `features/audience` ↔ `features/hosting`은 서로 import하지 않는다. 같이 쓰는 것은 `features/shared`.
- `src/api`는 `src/ui`·`features`를 import하지 않는다. 예외는 `src/api/server/`가 쓰는 `HydrationBoundary`·`notFound()`.
- `src/api/server/`는 라우트 파일(`src/app`)에서만 쓴다.
- `src/utils`는 **React·앱 상태·`features`에 기대지 않는 함수**만 둔다. 브라우저 API를 부르는 작은 함수(`copy-text.ts` · `download.ts` · `log.ts`)는 둘 수 있다(2026-11-02 패턴 점검 D4). 훅은 `src/ui/hooks` 또는 `features`.
- eslint(`boundaries`)로 강제한다(P0).

---

## 8. 네이밍

| 대상 | 규칙 | 예 |
|---|---|---|
| 컴포넌트 | PascalCase | `EventCard.tsx` |
| 스타일 | 컴포넌트와 같은 이름 | `EventCard.css.ts` |
| 훅 | `use` 접두 | `useMediaQueries.ts` |
| zod 스키마 | `Schema` 접미 | `EventDetailSchema` |
| 조회 · 변경 정의 | `{대상}Query` · `{대상}ViewerQuery` · `{동작}Mutation` | `eventDetailQuery`, `hostViewerQuery`, `approveOrderMutation` |
| import alias | `@/*` = `./src/*` 하나 | `import { api } from '@/api/http'` |
| 코드의 영역 이름 | `audience` · `hosting` | `ticket`·`admin`을 쓰지 않는다 |

---

## 9. 직접 구현하지 말 것

| 용도 | 쓰지 말 것 | 쓸 것 |
|---|---|---|
| 로딩 상태 | `useState(false)` + try/finally | mutation의 `isPending`(`useLoading` 훅은 아직 없다 — 필요해지면 `src/ui/hooks`에 먼저 만든다) |
| delay · debounce · throttle | 직접 구현(`setTimeout` effect) | `es-toolkit`(설치됨 — 2026-11-02 사용자 결정, A8). 입력값을 따라가는 값은 `useDebouncedValue(value, ms)`(`src/ui/hooks`, es-toolkit `debounce` 위) |
| 마운트 뒤에만 실행 | `useEffect` + `useState` 조합 | `useIsClient()`(`src/ui/hooks/useIsClient.ts`) — 셸에 넣는 클라이언트 컴포넌트가 `Date`·localStorage를 읽으면 이것으로 마운트 뒤에만 그린다 |
| 시각이 되면 나타나는 것 | `setInterval` + `useState` | `useNowMinute()`(`src/ui/hooks/useNowMinute.ts`) — 분이 바뀔 때만 다시 그리고, 서버 · 하이드레이션 첫 렌더는 `null`. 말단 컴포넌트에서 쓴다(#769) |
| 확인 다이얼로그 | `window.confirm()` | `openConfirm()`·`EasyOverlay`(`src/ui/components/EasyOverlay`, §6) — 모양은 DS 다이얼로그(`Popup`) |
| 토스트 | 훅이나 직접 구현 | 명령형 `toast()`(`src/ui/components/Toast`). 렌더러는 루트 `Providers`에 하나. 끊긴 인터넷 안내는 `src/app/OfflineNotice.tsx` 한 곳 — 화면마다 만들지 않는다 |
| 클립보드 | `navigator.clipboard.writeText()` 직접 | `copyText()`(`src/utils/copy-text.ts`, 실패 폴백 포함 — P5b-V에서 만듦) |
| 날짜 파싱 · 표시 · 계산 | 화면마다 포맷, KST 오프셋(`9 * 3_600_000`)·요일 배열·입력칸 변환을 다시 짜기 | `src/api/shared/date.ts`(서버 형식 `yyyy.MM.dd HH:mm` ↔ 값, 표시 포맷, `KOREAN_WEEKDAYS` · `kstParts` · `kstDayDiff` · `splitKstDateTime`/`joinKstDateTime`(입력칸 `YYYY-MM-DD`·`HH:mm`) · `toKstIso`) |
| D-day · 공연 중 · 공연 종료 글자 | 화면마다 `` `D-${n}` ``·"D-DAY"·"공연종료" | `src/api/shared/dday.ts` — `formatDday`(0 → `D-DAY`, design-system §3) · `ddayOf(startAt, now)`(서버 `dDay`가 없는 응답) · `eventTimingLabel`. 당일은 모든 화면 "D-DAY"(디자이너 답 2026-12-27) |
| 금액 · 개수 | `toLocaleString('ko-KR')` + "원" | `src/utils/money.ts` — `formatWon`(`1,000원`, 붙여 씀) · `formatPrice`(0 → 무료) · `formatSignedWon`(`+1,000원`) · `formatCount`. 추가금 칩도 `formatSignedWon`(2026-12-27) |
| "불러오지 못했어요 + 다시 시도" | 화면마다 `role="alert"` + `Txt` + `Button` | `InlineError`(`src/ui`, `layout: column / row`). 경계 안이면 `AsyncBoundary`의 `rejected`로 |
| 무한 목록 하단 제어 | `hasNextPage`·`loadMore`·`retry`를 훅마다 | `infiniteListControls(query)`(`src/api/shared/page.ts`) → `LoadMoreSentinel` |
| 에러 코드 표 → 처리기 | `Object.fromEntries(Object.entries(TABLE).map(…))` | `handlersFrom(table, onCode)`(`src/api/handle-error.ts`) |
| 에러 코드 추출 | `try { e.response… }` | `getErrorCode()`(`src/api/errors.ts`, §5) |
| 엑셀 저장 | 직접 구현 | `api.download()` → `saveBlob()`(`src/utils/download.ts`). 버튼과 파일명은 `features/hosting` |
| 데이터 경계 | `<Suspense>` + ErrorBoundary를 매번 조합, `@suspensive/react`를 화면에서 직접 import | `<AsyncBoundary>`·`<ErrorBoundary>`(`src/ui`, §4-3) |

---

## 10. 그 밖의 규칙

1. **typecheck는 `pnpm typecheck`로 한다**(`next typegen && tsc --noEmit`). 라우트 타입이 생성돼 있어야 통과한다. `tsc`만 돌리지 않는다.
2. **`any` 금지.** `unknown` 또는 구체 타입. `@typescript-eslint/no-explicit-any`로 강제한다(P0).
3. **간격·치수를 추측하지 않는다.** Figma 노드에서 읽고, 모르면 묻는다.
4. **Cache Components는 이전 화면을 Activity로 숨긴 채 DOM에 남긴다**(회고 p12·p7·p9c — 2026-11-01). 다른 화면의 요소를 바꾸는 전역 `:has()`·`querySelector`는 숨긴 화면에도 맞는다. 레이아웃 밖 요소(예: 셸 헤더 숨기기)는 마운트된 화면에서 `useLayoutEffect`로 속성을 붙였다 뗀다. 테스트 로케이터도 숨긴 화면을 잡을 수 있다(qa-scenario "로케이터 함정").
5. **훅·lint 함정**: 훅이 `ref`를 담은 객체를 돌려주면 구조분해로 받는다(react-hooks/refs). 테스트 헬퍼 이름을 `use`로 시작하지 않는다. `eslint-disable-next-line`은 대상 바로 윗줄에 둔다(아니면 `--fix`가 지운다).
6. **CSP는 `src/utils/csp.ts` 한 곳에서 만든다**(P14 #79). 외부 SDK·출처를 더하는 PR은 같은 PR에서 허용 목록을 넓힌다 — e2e·QA의 `cspViolations` fixture가 위반 하나에도 실패한다.
7. **v1 → v2 차이는 표(쓰지 말 것 → 쓸 것)로 남긴다.** Phase를 끝낼 때 [`implementation-log.md`](./implementation-log.md)에 적어 리뷰 체크리스트로 쓴다.
8. **토큰이 든 주소**(셀프 체크인 · 호스트 초대): 진입 직후 주소에서 지우고, 로그인으로 갈 때만 탭 저장소에 두고, 길을 벗어나면 지운다(`isOnLoginRoundTrip` · `InviteTokenReset`). 화면에 `referrer: 'no-referrer'`를 두면 **옮겨 간 화면에도 남으므로** 서버가 Referer를 읽는 요청은 `referrerPolicy`를 직접 정한다(`getKakaoLoginLink`).
9. **접근을 정하는 조회**(GE-3 · GH-6)는 `throwIfAccessLost(error)` + `<HostingBoundary onError={usePurgeOnAccessLost(key)}>` — `useSuspenseQuery`는 데이터가 있으면 재조회 403에 던지지 않아 받은 개인정보가 화면에 남는다.
10. **오프라인에서 누른 변경은 연결된 뒤 늦게 나가지 않고 실패한다**(`networkMode: 'always'`). `confirmLost`로 감싼 변경(승인 · 취소 · 초대 수락 …)은 결과를 확인하느라 약 14초 뒤에 실패한다.
11. 새 GitHub Action은 커밋 SHA로 고정하고 태그를 주석으로 적는다(`src/env/supply-chain.test.ts`가 막는다).

---

## 화면 패턴 — 읽는 법

> 2026-10-11 전면 개정. 이전 판(§11~§23)은 백엔드 계약을 모르는 상태에서 쓴 권장안이었다. 지금은 [`api-contract.md`](./api-contract.md)가 기준이고, 아래는 그 계약 위에서의 FE 구현 패턴이다. API ID는 api-contract §5를 따른다.
> 없어진 절: 지도(화면 없음), Q&A(API·화면 없음), 토스페이먼츠 위젯(PG 없음).

## 11. 공통 — 응답·에러·공개 GET

`api` 객체의 동작은 §5. 화면 쪽 규칙:

| 규칙 | 이유 |
|---|---|
| **변경의 서버 에러는 `reason` 그대로 토스트**로 보인다(사용자 결정 2026-12-27). `code`로는 **동작**(다시 읽기 · 이동 · 동의 풀기 · 상태 화면)만 나눈다. 코드별 문구를 새로 쓰지 않는다. 우리 문구를 쓰는 곳: 입력 칸 아래 오류, 화면 자체가 결과인 곳(셀프 체크인 · QR 스캔 · 초대 링크 · 선물 상태), 일괄 처리 줄마다의 짧은 사유, 서버 답이 없는 실패, 보내기 전 검사 | 코드마다 문구를 맞추는 비용이 크고 문구 개선은 서버 한 곳에서 한다(Backend #1130에서 전부 해요체로 바뀜 — 프론트에 덮어쓰는 표를 두지 않는다) |
| 403은 HTTP 상태로 먼저 분기한다 | 호스트 권한 실패의 `code`가 `HOST_400_*`라 `code`의 숫자만 보면 400으로 오인한다 |
| 400 "이미 처리됨" 계열은 최신 상태를 다시 읽는다 | 409가 없다. 승인·거절·취소·선물 전이가 모두 이 패턴 |
| 공개 GET은 `{ public: true }`로 쿠키 없이 보낸다(§5-1) | 공개 값은 원래 익명 값이다 — 서버 조회와 같은 값을 한 키로 쓴다. (처음 근거였던 "공개 GET도 만료·잘못된 토큰이 붙으면 401"은 백엔드 #792로 없어졌다.) 사용자별 값(연락처 원문 등)은 쿠키를 싣는 viewer 쿼리로 따로 읽는다(§4-2) |
| 클라이언트 조회의 403·404는 공용 화면으로 보낸다 | 403 = "권한이 없어요"(호스팅 센터의 다른 호스트 공연 등), 404 = "찾을 수 없어요"(남의 주문 등). 서버 조회의 404는 `notFound()`(§14). 예외: 모달 안의 조회(예매자 관리 `?order=`·발급 티켓 상세) 404는 모달을 닫고 목록을 다시 읽는다(§24 P13a) |
| 변경 응답으로 캐시를 바로 채운다(`setQueryData`) | 변경 응답이 "화면을 다시 그릴 값"(수정된 리소스 · 남은 목록)이다 |
| 날짜는 표시 직전에만 변환한다 | 요청·응답 모두 `yyyy.MM.dd HH:mm` 문자열 |

`myRole` 기반 버튼 숨김은 편의이고 권한의 근거가 아니다. 숨긴 버튼이 호출돼도 서버가 403으로 막는다.

## 12. 목록 — 페이지 기반 무한 스크롤

커서가 아니라 `page`/`size`다.

```ts
// src/api/shared/page.ts — 개념
infiniteQueryOptions({
  queryKey: [...key, 'infinite', params],
  initialPageParam: 0,
  queryFn: ({ pageParam, signal }) => fetchPage({ ...params, page: pageParam, signal }),
  getNextPageParam: last => (last.hasNext ? last.page + 1 : undefined),
});
```

- 카드형 목록(공연 리스트, 호스트 공연(GH-14 — 브라우저에서만, §4-2), 알림함, 주문내역 G11/O-2, 관심 호스트 GM-4, 아카이빙 GM-5, 공연준비 홈 GH-1·GE-1, 선물 내역 GG-7)은 무한 스크롤 + 하단 sentinel. GG-7의 `direction`(`SENT`|`RECEIVED`)은 기본값이 없는 필수 파라미터다. 추가 로딩 실패는 기존 행을 지우지 않고 하단 재시도. 이 실패는 전역 토스트를 띄우지 않는다(§4-5).
- 운영 표(주문 · 발급 티켓 · 환불)는 `DataTable` + 페이지 번호 + `placeholderData: keepPreviousData`.
- 알림함(GN-1)은 `totalElements`가 `null`이다. 건수를 쓰는 UI를 만들지 않는다.
- 페이지 방식이라 스크롤 도중 새 항목이 끼면 중복이 생길 수 있다. 렌더 전에 id로 중복을 제거한다.
- 필터가 바뀌면 새 queryKey의 첫 페이지부터 읽는다.
- `(public)`의 무한 목록(호스트 홈 GH-14)은 서버에서 프리페치하지 않는다. 브라우저에서 `useInfiniteQuery`로 첫 페이지부터 읽는다. 키는 비멤버 `['hosts', id, 'events', 'infinite', params]`, 멤버 `['hosts', id, 'events', 'viewer', 'infinite', params]`(§4-2).

## 13. P5a — 태그 필터와 검색

**확정**: 드롭다운 1개 안에 4분류(`EVENT_TYPE` · `GENRE` · `AREA` · `TEAM`), 다중선택 칩, 초기화(`128:859`). 태그는 GE-11이 분류별로 묶어 준다. 서버 의미는 같은 분류 OR / 분류끼리 AND, `keyword`는 공연명 OR 호스트명, 지난공연은 `includePast`.

- 적용 필터는 **URL 쿼리**(`?keyword=&tagIds=1,2&includePast=true&sort=RECENT`), 드롭다운 열림은 로컬 상태.
- 칩 클릭 즉시 적용 + shallow `replace`. 적용 버튼은 Figma에 없다.
- shallow 교체는 `window.history.replaceState(null, '', url)`로 한다(Next의 Native History API). **첫 인자는 `null`** — `history.state`(Next 내부 `__NA` 포함)를 넘기면 `useSearchParams`가 갱신되지 않는다(P5a-L e2e에서 확인).
- `tagIds`는 정렬·중복 제거 후 queryKey에 넣는다(순서만 다른 캐시를 만들지 않는다).
- 없는 태그 id로 `Event_400_23`이 오면 GE-11을 다시 받아 **태그 필터만** 비운다(검색어·지난공연은 둔다).
- 검색어는 50자에서 입력을 막는다. debounce 후 URL 반영.
- 정렬은 메뉴(`SortButton size="sm"`)로 공연임박순 · 최근등록순을 고른다(#672, B106). 고른 값은 URL `sort`에 두고, 기본(`UPCOMING`)은 주소에도 요청에도 쓰지 않는다. 태그 [초기화]는 정렬을 지우지 않는다. 티켓탭은 정렬이 하나라 고정 라벨이다.

## 14. P5b — 공연 상세: 서버 조회 · 섹션 · 공유

- 서버에서는 GP-3 + GE-5만 조회한다. 티켓 잔여(GP-5)는 브라우저가 따로 조회한다.
- 라우트 파일이 `<Prefetch queries={[eventDetailQuery(id), eventSectionsQuery(id)]}>`로 조회하고, 화면은 `useSuspenseQuery`로 같은 쿼리를 읽는다. 서버 캐시는 없다 — 요청마다 백엔드를 부른다. 서버에서는 토큰이 붙지 않는다. `export const instant = false`는 `(public)/layout.tsx`와 각 `page.tsx`에 둔다(tech-decisions §2).
- 404(준비중·삭제·없음)는 `serverQuery`가 `notFound()`로 바꾼다. 이 라우트 위에 `<Suspense>`나 `loading.tsx`를 두지 않는다(경계 안에서 불리면 200이 된다). 5xx는 throw해서 `error.tsx`로 보낸다.
- `generateMetadata`도 `serverQuery(eventDetailQuery(id))`를 쓴다(요청당 QueryClient가 같아 조회는 한 번).
- **섹션 탭**: 관객 화면은 **내용이 있는 서버 섹션만** 탭과 본문을 그린다(이슈 #782-2, 사용자 결정 2027-01-01) — 모두 비면 탭 줄 없이 판매정보만. 호스트 편집 · 미리보기는 빈 탭도 그대로(섹션이 없으면 기본 4탭). 끝에는 늘 고정 "판매정보"(legal-copy A-2) — 서버 섹션이 아니다(호스팅 상세 정보에도 고정 마지막 탭, 저장 · 개수 한도 밖).
- **섹션은 이어 그리고 탭은 섹션 이동 내비게이션**(사용자 요청 2026-12-20): 탭 패널(Radix Tabs)이 아니라 `TabNav`(`src/ui/components/Tabs` — `nav` + 링크, 지금 섹션 `aria-current`, 모양은 `tab` 레시피) + `useScrollSpy`(`src/ui/hooks` — IntersectionObserver 띠 · 바닥이면 마지막 · 누른 뒤 `scrollend`까지 선택 고정 · 섹션으로 포커스 · 위쪽 높이가 바뀌어도 사용자가 움직이기 전까지 그 머리에 맞춤 `scrollToAndHold`) + `useStickyOffset`(붙은 탭 줄 높이). 섹션에는 `id` · `tabIndex={-1}` · `scroll-margin-top` = 탭 줄 높이(셸 머리는 문서 `scroll-padding-top`이 더함). 한 페이지에 이어진 긴 내용을 탭으로 오가는 다른 화면도 이 둘을 쓴다.
- **섹션 뷰어**(`features/shared/section-viewer`): `contentFormat`으로 렌더러를 고른다(`HTML` → sanitize 후 렌더 / `MARKDOWN` → 마크다운 렌더 후 같은 sanitize). 클라이언트 컴포넌트다(`isomorphic-dompurify`는 서버 렌더와 브라우저 양쪽에서 돈다). 미리보기가 같은 컴포넌트를 쓴다.
- **v1 본문은 고치기 전까지 원문 그대로 저장한다**(사용자 결정 2026-12-27, Backend #1111): 호스팅 상세 정보 폼은 화면용 HTML(`content`)과 서버 원문(`source`)을 따로 든다. 본문을 고치면 `source`를 버리고 HTML로 보낸다. 에디터는 **사용자가 고쳤을 때만** `onChange`를 부른다(`transaction.docChanged`) — 누르기만 해도 Tiptap이 끝에 빈 문단을 붙이며 `onUpdate`를 부른다.
- 문의처는 GP-3이 준다(공연 문의처, 없으면 호스트 연락처). 연락처 `type` 6종 → 아이콘·링크 매핑은 한 곳에서(`contact-link.ts`).
- **문의처는 사용자별 값이다**(백엔드 #846): 서버 조회(익명) 값은 전화·이메일이 가려져 있다. 연락처 시트는 `useEventContacts(eventId, {open})`로 읽는다 — 로그인 사용자는 시트를 열 때 `eventDetailViewerQuery`(쿠키)로 원문, 익명은 가린 값(§4-2). 가린 값은 링크로 만들지 않는다. 비로그인에게 가린 값을 그대로 보일지 "로그인하면 볼 수 있어요" 안내를 둘지는 design-requests Q41.
- **약관 표시 의무 — v2 계획에 위치 없음(위험)**: 2026-10-25 시행 약관은 공연 상세에 중개자 고지(제3조③)와 두둥티켓 호스트 환불 기준 우선 안내(제19조③)를 표시한다고 약속한다. v2 계획(P5b)에는 그 자리가 없다(계획은 바꾸지 않았다). v1 운영 문구·위치(참고)는 [`legal-copy.md`](./legal-copy.md) A-1·A-2 — 넣게 되면 V 착수 때 약관 원문과 대조한다.
- `displayStatus`·`dDay`는 서버가 요청 시점에 계산해 준다. 구매 가능 여부는 GP-5의 `isPurchasable`로 판단한다.
- **카카오 공유**: `features/shared/kakao-share`가 SDK 준비를 소유한다. 실패하면 `copyText(canonicalUrl)` 폴백. OG 태그는 `generateMetadata`가 서버에서 넣는다 — 크롤러는 SDK를 실행하지 않는다.
- **크롤러 확인은 실제 카카오 UA로 한다**: `facebookexternalhit/1.1; kakaotalk-scrap/1.0; +https://devtalk.kakao.com/t/scrap/33984`. `kakaotalk-scrap`만 보내면 Next가 크롤러로 인식하지 못해 OG가 `<body>`로 나간다(tech-decisions §2).

## 15. P6 — 티켓 선택과 잔여

- GP-5는 `staleTime: 0` + focus 재조회. 기간 밖·삭제 티켓은 서버가 이미 뺀다. **판매 중단 티켓은 `isSuspended: true`로 남는다**(백엔드 #894 / 2.5.2) — 상태 `SUSPENDED`(지난 공연 다음, 매진보다 먼저), 고를 수 없고 화면은 딤드(Q33). `remaining`·`isSoldOut`은 그대로 노출하고 딤드에서 숨길지는 V가 정한다(`ticket-state.ts`).
- `remaining`은 재고 − 승인 대기이고, **재고 공개 + 수량 지정일 때만 값이 있다**(그 밖엔 `null`). `null`을 0으로 표시하지 않는다.
- 구매 버튼은 `isPurchasable`로만 판단한다. 기존 PG 티켓은 목록에 남고 `false`다.
- 수량 스테퍼 상한 = `purchaseLimit` · `remaining` · 100 중 가장 작은 값(`null`은 빼고 고른다). 서버가 주문 수량을 100으로 막는다. 이미 산 수량(승인 대기 포함)은 화면이 모른다 — 넘으면 주문 때 에러.
- 다른 티켓을 고르면 "티켓은 한 주문당 한 종류만 구매할 수 있습니다"(`121:1517`).
- 선택은 페이지 이동 없이 상세 하단 인라인 스테퍼다(`424:18684`).

## 16. P7 — 체크아웃

폼 모델과 결제 흐름은 [`tech-decisions.md`](./tech-decisions.md) §18·§19.

| 컴포넌트 | 책임 |
|---|---|
| `CheckoutPage` | G11/O-0 조회, 섹션 조립, 제출 |
| `OptionAnswersForm` | same/individual 모드, 아코디언 `(n/N)` |
| `PaymentAmount` | `order/price.ts` 결과 표시. 화면에서 다시 계산하지 않는다 |
| `PaymentChannelSelect` | 직접 계좌이체 / 토스 송금 단일 선택. 무료면 렌더하지 않는다 |
| `AccountInfo` | 은행·계좌·예금주 + 복사 |
| `DepositConfirmDialog` | `EasyOverlay`. `onConfirm`에서 주문 생성 |
| `OrderComplete` | 주문 완료는 `orderUuid`를 가진 주소로 보낸다(라우트는 tech-decisions §3·§19). 생성 응답을 `setQueryData`로 G11/O-3 캐시에 넣고, 새로고침·배포 뒤 하드 리로드에도 G11/O-3으로 다시 그린다 |

G11/O-0의 `account`가 `null`(무료·매진·지난 공연)이면 결제 정보 영역을 그리지 않는다. 404면 티켓 선택으로 돌려보낸다.

## 17. P8 — 티켓탭 · 캐러셀 · QR

- **목록**: G11/T-1은 페이지 없이 전부 온다. 묶음 `groupKey` 단위 카드, 묶음 안 티켓은 좌우 스와이프 + `N/M` 텍스트 페이저(도트 근거 없음).
- 묶음 카드 오른쪽 위 상태 칩은 **하나 · 개수 없음**(GUI `908:11275` — 사용자 결정 2026-11-08, 옛 와이어 `455:8958` "승인완료 ③" 대신). 섞인 주문은 지금 페이저로 보는 티켓의 상태, 티켓 없는 주문(승인 대기·거절)은 `counts`의 상태(`cardChip` — design-requests Q223).
- 목록에는 `canGift`·`canReturn`이 없다. 버튼은 카드를 눌러 연 G11/T-2로 판단한다. **G11/T-2는 카드를 눌러 상세·QR을 열 때만 조회한다. 캐러셀에 보이는 카드마다 미리 읽지 않는다** — T-2를 읽으면 서버가 그 주문의 승인 알림을 읽음 처리해서, 미리 읽으면 티켓탭 진입만으로 공지 바가 풀린다(기획서: 진입만으로는 풀리지 않는다). [선물하기]·[선물 반환]은 상세 화면에 둔다.
- 정렬은 고정 라벨 "공연임박순"(서버 정렬이 하나).
- **캐러셀**: CSS `scroll-snap`(추가 의존성 없음). 선택 티켓은 `ticketUuid`가 아니라 **묶음 안 인덱스**로 기억한다 — uuid는 선물 수락·반환 때 바뀐다.
- **`state` → 카드**: 11값을 한 매핑 테이블에서 라벨·색·가능 액션으로 바꾼다. 모르는 값이 와도 깨지지 않게 기본 분기를 둔다.
- 받은 티켓 묶음은 `orderUuid`가 `null`이라 [주문상세]가 없다. 승인 대기·거절 주문은 티켓 없이 주문만 온다.
- **QR**: `qrValue`를 그대로 인코딩한다(값 = 티켓 uuid). 가공하지 않는다. `null`(선물 대기·취소)이면 QR 대신 사유 안내.

```tsx
// ticket/blocks/QrCode.tsx — qr-code-styling은 DOM이 필요해 effect에서 import
useEffect(() => {
  let disposed = false;
  const el = ref.current;
  if (!el) return;
  el.replaceChildren();
  void import('qr-code-styling').then(({ default: QRCodeStyling }) => {
    if (disposed) return;
    new QRCodeStyling({ type: 'svg', data: qrValue }).append(el);
  });
  return () => { disposed = true; el.replaceChildren(); };
}, [qrValue]);
```

- G11/T-2를 열면 서버가 그 주문의 승인 알림을 읽음 처리한다(비동기). 열고 나서 G11/T-3과 GN-2를 무효화한다.
- G11/T-2가 `IssuedTicket_404_1`이면 티켓탭 목록을 다시 읽는다(선물로 넘어갔거나 uuid가 바뀜).
- **QR 값 갱신**: T-2는 `staleTime` 0이라 다시 열거나 창에 돌아오면 다시 읽는다. 수락·반환·회수 뒤에는 `['me','tickets']` 전체를 무효화한다. 404면 목록을 다시 읽는다(P8-L `useTicketDetail`).
- 웹에서 화면 밝기 강제·스크린샷 차단은 할 수 없다. `navigator.wakeLock`은 QR 표시 중 선택적으로만 쓴다.
- QR 값이 고정 uuid라 스크린샷이 유출되면 타인이 입장할 수 있다. 서버가 중복 입장을 막고(`ALREADY_ENTERED`), 선물 수락 시 옛 값이 무효가 되는 것이 방어선이다.

## 18. P8b — 선물

상태와 규칙은 tech-decisions §20.

- **버튼 노출은 G11/T-2 플래그로만**: [선물하기] = `canGift`, [선물 반환] = `canReturn`. 목록(G11/T-1)에는 이 값이 없다.
- `viewState` 7종을 한 매핑으로 화면·버튼에 연결한다. Figma에 없는 4종(ALREADY_ACCEPTED · RETURNED · OWN_LINK · EXPIRED)은 문구만 백엔드 문서에 있다(2026-10-25 — CANCELED는 `696:17551`, 거절 완료는 `696:17608`이 생겼다, design-requests §1).
  - `viewState`와 `isReceiver`는 사용자에 따라 달라 viewer 쿼리로 읽는다(§4-2). 확정 전에는 수락·거절 버튼을 비활성으로 둔다.
  - `OWN_LINK`(보낸 본인): [선물 취소]로 안내한다.
  - `EXPIRED`: 보낸 사람이면(GG-3 `giftId`가 있음) [회수] 버튼을 둔다(DG-2).
- 보내기·회수·반환·거절 확인은 `EasyOverlay`. `onConfirm`의 mutation이 끝날 때까지 버튼을 잠근다. 거절 확인은 바텀시트 `128:1831`([선물 돌려주기] 한 버튼 — 2026-10-25 팝업에서 바뀜).
- 이미 선물 중인 티켓으로 보내기를 하면 `Gift_400_2`다. G11/T-2를 다시 읽어 `gift.linkPath`로 기존 링크 화면을 보여 준다.
- 링크는 `origin + linkPath`로 만든다. 공유는 [메세지] `sms:?body={링크}`, [카카오톡] `features/shared/kakao-share`, [링크복사] `copyText()` 세 가지(`455:8935`).
- 메모는 대기 중일 때만 수정할 수 있다(빈 값 = 삭제).

## 19. P8c · P13b — 체크인 결과

호스트 스캔(PQ-2)과 셀프(PQ-5)는 같은 `result` enum을 쓴다. 결과 화면 컴포넌트와 `result` → 표시 매핑은 `features/shared/checkin-result`에 둔다(`src/api`는 UI를 모른다).

| `result` | 표시 |
|---|---|
| `ENTERED` | 성공 + `ownerName` · 티켓 이름 |
| `ALREADY_ENTERED` | 경고 + `enteredAt` |
| `OTHER_EVENT` | "이 공연 티켓이 아니에요"(티켓 정보 없음) |
| `CANCELED` | "취소된 티켓이에요" |
| `GIFT_PENDING` | (셀프 전용 — 호스트 스캔은 2.5.28부터 `ENTERED`, #582) "선물 대기 중인 티켓이에요. 선물을 보낸 티켓은 셀프 체크인할 수 없어요. 선물을 취소하거나 호스트에게 입장 처리를 요청해 주세요."(GUI `2488:7183`, #625) |
| `SELECT_TICKET` | (셀프 전용) `candidates`에서 여러 장 고르기 → 한 장씩 차례로 보내고 결과를 모은다(#608). 고른 뒤의 [다시 시도]는 **토큰만 보내지 않는다** — 남은 티켓이 한 장이면 서버가 고르지 않은 그 티켓을 입장시킨다 |

- 셀프 체크인은 먼저 미리보기(PQ-5b)로 공연과 내 티켓을 읽는다(`useSelfCheckIn`, 2026-12-26). 입장할 수 있는 티켓이 한 장이면 확인, 여러 장이면 고르기, 없으면 입장 요청 없이 이유 화면. **입장 요청(PQ-5)은 [입장하기] 뒤에만** 보낸다. 미리보기가 실패하면(망 끊김 · 5xx · 옛 서버 404, 5초) 다시 시도를 시키지 않고 공연 정보 없는 확인 단계로 이어 간다.
- PQ-2는 실패도 200이다. 에러 경로가 아니라 `result`로 분기한다.
- 연속 스캔: 처리한 값은 **마지막으로 보인 때**부터 3초(`SCAN_COOLDOWN_MS`) 동안 안 보여야 다시 보낸다(값마다 기억 — QR 두 개가 같이 잡혀도 한 번씩). 요청 중에는 다음 인식을 대기시킨다. 라이브러리의 중복 제거는 끈다(`allowMultiple`).
- 연속 스캔에서 결과가 `ENTERED`가 아니면 [다음 스캔]을 누를 때까지 남기고 다음 티켓을 보내지 않는다(사용자 결정 2026-12-24). 판독 자체를 바꾸면 주입(`dd:qr-scan`) 말고 `e2e/hosting-qr-camera.spec.ts`(가짜 영상 → 실제 라이브러리)로 본다.
- 현장 확인 이름은 `buyerName`이 아니라 `ownerName`.
- 카메라 권한 거부·기기 없음은 스캔 결과와 다른 화면으로 처리한다.
- 셀프 체크인(PQ-5)은 OPEN 공연이면 시작 전에도 된다. OPEN이 아닌 공연(정산중·지난 공연, 그리고 준비중)에서 관객이 QR을 찍으면 `Event_400_5`다 — 실패 응답에 공연 상태가 없어 "지금은 입장할 수 없는 공연이에요. 준비 중이거나 이미 끝난 공연이에요."로 안내한다(GUI `2488:7391`, 2026-12-25).
- 호스트 스캔(PQ-2) 뒤에는 결과마다 GQ-1을 다시 읽고, `ENTERED`(입장 처리됨)면 발급 티켓(GI-1·GI-2)과 대시보드 GD-1(`entranceStats`)도 무효화한다(`qr-cache.ts` `invalidateAfterScan`, 계약 대조 2026-10-31 — 열려 있지 않은 쿼리는 표시만 바뀌고 열 때 다시 읽는다).

## 20. P9 — 주문상세 · 취소 · 환불 계좌

- 서버 플래그로만 정한다: [주문취소 요청하기]를 누를 수 있는지 = `canCancel`(공연이 남아 있으면 버튼은 늘 보이고, 아니면 비활성 — 이미 취소 · 거절 · 환불된 주문도, 디자이너 답 2026-12-26), 환불 계좌 입구 = `canEditRefundAccount`, 입력 유도 = `refundAccountRequired`.
- **선물 때문에 취소할 수 없을 때의 안내**: 아래 조건이 모두 맞을 때만 "선물을 먼저 취소하거나 돌려받아 주세요"를 비활성 버튼과 함께 보인다. 이 경우 버튼을 누를 수 없어 `Order_400_24`가 오지 않으므로, 안내가 없으면 사용자가 이유를 알 수 없다.

  ```ts
  const giftBlocksCancel =
    !order.canCancel &&
    order.status === 'APPROVED' &&
    order.event?.displayStatus === 'UPCOMING' &&                 // OPEN이고 시작 전(cancelBlocker의 앞 단계 통과)
    !order.issuedTickets.some(t => t.entrance === 'DONE') &&     // 입장한 티켓이 있으면 선물을 정리해도 못 취소한다
    order.issuedTickets.some(t => (t.giftState === 'PENDING' || t.giftState === 'SENT') && t.entrance !== 'CANCELED');
  ```

  조건을 좁힌 이유: 백엔드 `cancelBlocker`는 PG 결제 → 취소 가능 상태 → 공연 OPEN(`Event_400_5`) → 시작 전(`Order_400_9`) 순으로 먼저 막고, 그다음에야 차단 티켓(입장 완료 · 다른 사람 소유 · 선물 대기)을 본다. 또 `giftState`는 선물이 수락된 뒤 주문이 취소돼도 `SENT`로 남는다. `giftState`만 보면 공연 시작 후·호스트 취소 주문·입장 티켓이 섞인 주문에도 선물 안내가 잘못 뜬다.
- 사용자 주문 상태 5종 × `refundStatus` 3종을 한 매핑에서 라벨로 바꾼다.
- 유료 취소는 환불 계좌 시트가 필수(`Order_400_25`), 무료는 확인만.
- 본인 환불 계좌는 `maskedAccountNumber`로만 온다. 수정 화면은 전체를 다시 입력받는다.
- 환불 계좌 폼 제한: 은행명 20자, 예금주 20자, 계좌번호 30자(숫자·하이픈·공백, `^[0-9][0-9 -]*[0-9]$`). 티켓 계좌(30/30/50)와 다르다(api-contract §4).
- 입금 미확인 거절(`DEPOSIT_UNCONFIRMED`)은 `refundAccountRequired=false`라 입력을 유도하지 않는다. 입구(`canEditRefundAccount`)는 그대로 둔다. 입금이 확인돼 환불 대상으로 되돌린 주문(`isRefundRestored`, #789)은 유도하고, 거절 사유 아래 "입금 내역을 찾을 수 없습니다" 설명을 뺀다.
- 거절 사유: `reasonType`별 고정 문구는 프론트가 가진다. `ETC`만 호스트가 쓴 `reasonText`.
- 옵션 표시: `lines`가 1개면 "모든 티켓에 같은 옵션", 여러 개면 티켓별. 선물 상태는 `issuedTickets[]`에서 읽는다.
- 호스트 문의 시트는 주문상세에 연락처가 없어 GP-3을 따로 부른다. 공개 키로 부르면 가린 값이다(#846). 시트 컴포넌트는 공연 상세(P5b)와 같은 것을 쓴다. 공연 상세의 `useEventContacts`는 서버 프리페치를 전제로 공개 GP-3을 `useSuspenseQuery`로 늘 읽어 주문상세에는 쓰지 않는다 — **viewer만 읽기로 정함(`useOrderHostContacts` — 보호 화면이라 세션 확정 뒤, 열 때 쿠키 GP-3 한 번)**: 쿠키를 싣는 `eventDetailViewerQuery`를 `open && 세션 있음`일 때만 `useQuery`로 읽고, 공개 GP-3(`eventDetailQuery`)은 부르지 않는다. 상태 판정은 공연 상세·호스트 홈과 같은 `resolveContacts`(공개 값 자리는 빈 목록). 삭제된 공연(`eventId` null)이면 요청하지 않고 `available: false`(P9-L, 2026-10-25).
- 환불 계좌 폼의 은행은 `GET /api/v2/banks`(공개, #804·#813) 목록에서 고르고 `bankCode`를 보낸다(`bankName`은 생략 가능 — 서버가 채운다). 응답 계좌의 `bankCode`가 `null`이면(옛 자유 입력 값) 수정 폼은 목록에서 다시 고르게 한다.

## 21. P9b · P10a — 알림

벨·알림함·읽음은 P9b-L이 먼저 만들었다(S7, 2026-10-25). 코드 `src/api/notification`, `features/shared/notification/model`.

- **쿼리 키**: 모두 `['me','notifications', …]` 아래 — 벨 `['me','notifications','unread-count']`, 알림함 `['me','notifications','infinite',{box,sort,size}]`(접두 `NOTIFICATIONS_INFINITE_KEY`). 접두 `NOTIFICATIONS_KEY`는 `src/api/notification/queries.ts`에 정의됐다. 선물·티켓 변경이 이 접두로 미리 무효화를 걸어 두었다(`features/audience/gift/model/gift-cache.ts`의 `NOTIFICATIONS_KEY`, P8-L — 값이 같은 상수가 두 곳에 있다, implementation-log P9b-L).
- **벨**(`useNotificationBell`): 세션이 있을 때만 부르고, **새 알림이 있으면**(`hasNew`) 빨간 점(숫자는 그리지 않는다 — 옛 `count > 0`은 #718로 바뀜). 확정 전·실패면 점 없음(벨은 화면을 막지 않는다). 벨 조회는 `meta.silent`라 배경 재조회가 실패해도 전역 토스트를 띄우지 않는다(§4-5). GN-2의 창별 수는 [모두 읽음] 활성에도 쓴다(#578).
- **붉은 점(새 알림) ≠ 읽음**(#718): 새 알림 = 안 읽음 + 아직 알림함에서 본 적 없음. 읽음(회색)은 서버 값(PN-3) — 누르거나 [모두 읽음]. 창을 열어도 읽지 않는다.
  - "봤음"은 서버에 있다(Backend #1110). 창 목록이 보이면 그 창에서 받은 가장 큰 `notificationId`로 PN-4를 보내고(`useMarkSeen`), 응답(GN-2와 같음)으로 벨 캐시를 채운다. 빈 창이면 보내지 않고, 이 탭이 이미 보낸 id 이하도 보내지 않는다(메모리만). 실패는 조용히 — 점이 남고 다음에 열 때 다시 보낸다. PN-3과 같은 `scope`로 하나씩 보낸다.
  - 창을 보여 주면 본 것으로 남기고(벨 · 탭 점이 빠진다), 카드의 점은 **그 방문 동안** 남는다(`useNewAfter`). 방문 = 화면은 `bfcacheId`, 팝오버는 열 때마다. 서버는 창에 새 알림이 **있는지만** 주므로 **PN-4를 보내기 전의 `hasNew*`** 로 기준을 정한다(GN-2를 읽을 때까지 PN-4를 미루고, 못 읽었으면 보내지 않는다. 창을 바꿀 때도 GN-2를 같이 다시 읽는다): 새 알림이 있으면 이 탭이 마지막으로 본 id 뒤(기록이 없으면 안 읽은 것 모두 🤖), 없으면 지금 최신 뒤에 온 것만.
  - 벨 · 탭 점(`useNewNotifications`): GN-2 `hasNewAudience` · `hasNewHost`만 본다 — GN-1을 더 부르지 않는다. 다시 읽기는 창 포커스 · 메뉴/드로어 열기(`refresh()`), 읽음 · 봤음 뒤에는 응답이 채운다. 같은 브라우저의 다른 탭도 포커스 때 따라온다.
- **PC 벨은 팝오버**(#721 · #725, `ShellBellPopover`): 벨은 링크 그대로 두고 누르기만 가로챈다(⌘/Ctrl 누르기는 새 탭). 폭 판정은 없다 — PC 상단 바가 CSS로 1024부터만 보인다. 기록을 쌓지 않고(프로필 메뉴와 같음, §6) 뒤로가기 · 1024 아래로 줄면 닫는다. 창(탭)은 주소에 쓰지 않는다. 이미 알림함 화면이면 열지 않는다(🤖). 목록 코드는 누를 때 `import()`. 모바일 · 드로어 벨은 화면으로 간다. 안쪽 스크롤 상자에는 `data-scroll-root`(`LoadMoreSentinel` 관찰 기준). `useLeaveGuard`는 `aria-haspopup="dialog"` 링크를 이동으로 보지 않는다.
- **알림함**(`useNotificationInbox`): GN-1 무한 스크롤(Slice — 건수 없이 `hasNext`로 끝). 창(`box`)과 정렬(`sort`)은 서버가 나눈다 — `type`으로 나누지 않는다(#578). 항목 `{notificationId, type, box, title, body, target{type, targetId, eventId}, extra, isRead, createdAt}`. `extra` 값은 nullable(`string | null` — 서버가 null 사유를 그대로 직렬화).
- **읽음**(`useReadNotifications`): PN-3 `{notificationIds: [id]}` 또는 `{readAll: true, box}` — 화면은 늘 지금 창만 읽는다(`box`를 빼면 다른 창까지 읽힌다). 응답 `{updatedCount, unreadCount}`로 벨 캐시를 바로 갱신한다. `unreadCount`는 창 구분 없는 전체 수라 창별 수는 앞선 GN-2에서 계산하고(`countsAfterRead`), 모르면 GN-2를 다시 읽는다. 읽음 요청은 같은 `scope`(`notifications-read`)로 묶어 순서대로 보낸다 — 나중 응답의 `unreadCount`가 언제나 더 최신이다. 캐시 반영은 `useMutation` 옵션(`onMutate`·`onError`·`onSuccess`)에 둔다 — 알림을 누르고 바로 화면을 떠나도(언마운트) 벨·공지 바가 갱신된다. 이미 읽은 알림은 PN-3을 보내지 않는다.
- 행의 읽음 표시는 낙관적으로 바꾸고 실패하면 이 요청이 바꾼 행만 되돌린다. 창 전체 읽음은 그 창의 안 읽은 수도 먼저 0으로 바꾸고 실패하면 되돌린다(한 건 읽음은 응답이 올 때까지 수를 그대로 둔다).
- 승인 · 거절 알림(`ORDER_APPROVED` · `ORDER_REFUSED`)을 읽었거나 관객 창을 모두 읽었으면 티켓탭 공지 바(T-3)를 다시 읽는다. 다른 알림은 T-3을 다시 읽지 않는다.
- **타입 매핑**: 19종(#810으로 `EVENT_REMINDER_D1`·`EVENT_STARTING_SOON`, #578로 `FOLLOWED_HOST_EVENT_OPENED`, #789로 `ORDER_REFUND_RESTORED` 추가) → 카테고리 3종(티켓선물 안내 / 티켓승인 안내 / 공연 알림)·아이콘은 한 매핑에서(`notification-kind.ts`). 멤버 추가 → 공연 알림, 주문·환불·취소 → 티켓승인 안내, `GIFT_TICKET_CANCELED` → 티켓선물 안내. 모르는 타입은 `OTHER`(기본 아이콘, 카테고리 이름 없음) + `title`·`body` 그대로.
- **이동**(`notificationHref`, Q1 기본안 + #810): `HOST` → `/hosts/{hostId}`, `GIFT` → `/tickets`, `EVENT` → `/events/{eventId}`(eventId가 null이면 `targetId`로 공연 상세), `ORDER` → 관객이 받은 알림은 `/orders/{orderUuid}`, 호스트가 받은 주문 알림 4종(`ORDER_PENDING_APPROVE`·`ORDER_REFUND_REQUESTED`·`ORDER_CANCELED_BY_USER`·`REFUND_ACCOUNT_CHANGED`)은 `/hosting/events/{eventId}/guests?order={uuid}`(eventId가 null이면 이동 없음). 모르는 타입 + `ORDER` 대상은 받는 사람을 몰라 이동 없음, 모르는 `target.type`도 이동 없음(읽음 처리만). 경로 값은 인코딩한다.
- 본문은 서버가 만든 문자열이다. HTML로 넣지 않는다.
- 알림은 커밋 후 비동기 저장이라 mutation 직후 목록에 없을 수 있다. mutation 성공 직후의 알림 재조회에 기대지 않는다.
- 관객 화면과 호스팅 센터가 같은 알림함을 쓴다. 쿼리는 `src/api/notification`, 벨·알림함·타입 매핑은 `features/shared/notification`.
- **셸 메뉴의 벨**(P4s-L): 햄버거·드로어·아바타 드롭다운은 벨을 따로 부르지 않고 `useShellMenu`(`features/shared/shell/model`)의 `hasNew`·`refreshBell`을 쓴다(안에서 `useNotificationBell`). 미로그인 벨은 그리되 GN-2를 부르지 않고 `/login?redirect=%2Fmypage%2Fnotifications`로 간다(Q16). 메뉴 항목 주소는 `shellLink`가 정한다 — 화면이 `loginHref`를 직접 조립하지 않는다. 문구는 "공연준비"/"공연 준비"이고 "호스팅 센터"는 쓰지 않는다(라우트 `/hosting` 그대로)

## 22. 호스팅 센터 — 권한별 화면

- `myRole`(GH-1 · GH-3 · GE-1 · GE-3)로 화면 모드를 정한다: 매니저 이상 = 편집, 일반 멤버 = 읽기 전용.
- 권한 판정은 한 곳(`can(role, action)`)에 두고 화면에서 역할 문자열을 직접 비교하지 않는다. 표는 api-contract §2. **역할 → 라벨·칩 색 같은 표시 매핑은 판정이 아니다** — if 체인 대신 `Record<HostRole, …>` 표로 둔다(2026-11-02 패턴 점검 D10).
- 공연 만들기의 호스트 선택에서 내가 일반 멤버인 호스트는 비활성으로 둔다.
- 매니저의 멤버 초대는 역할 선택지를 "일반"으로 고정한다. 마스터 행에는 메뉴를 두지 않는다. 매니저는 일반 멤버만 지운다 — 매니저 역할을 다루는 일은 `can(role, 'manageManagers')`(마스터, P10b-L). 내 행은 이 규칙만으로 늘 메뉴가 없다(백엔드도 본인 삭제를 막는다).
- 호스트 설정에 일반 멤버가 주소로 들어오면 403이 아니라 읽기 전용으로 그린다(관리 화면 조회는 일반 멤버 읽기 전용 — api-contract §2, design-requests Q53). 공개 GH-3 viewer는 비멤버에게도 200 + `myRole: null`이라 호스트 설정은 G+ 조회 GH-6을 함께 읽는다 — 비멤버는 GH-6 403 → 공용 403(2026-10-31, 아래 SUPER_ADMIN 때문에).
- **SUPER_ADMIN(사용자 결정 2026-10-31)**: 서버는 SUPER_ADMIN이면 호스트 권한 검사(G+/M+/MS)를 건너뛰지만(`SuperAdminBypass`, #763) 멤버가 아니면 `myRole`은 `null`이고 계정 역할을 주는 응답 필드가 없다(GM-1 `V2MeResponse`·JWT 모두 없음, @fe423ed4). G+ 검사는 활성 멤버가 아니면 403이고 건너뛰는 길은 SUPER_ADMIN뿐이므로 **G+ 조회(GE-3·GH-6)가 성공했는데 `myRole`이 `null`이면 SUPER_ADMIN**으로 본다(`superAdminOrRole` → `ActorRole` `'SUPER_ADMIN'`). 공개 조회(GH-3 viewer·GH-14)의 `null`에는 쓰지 않는다. `can('SUPER_ADMIN', …)`은 매니저 범위 + 역할 변경(PH-10 — 요청자를 다시 보지 않는다)이고, 매니저 추가·삭제(`manageManagers` — `validateCanManageRole`이 요청자 = 마스터를 본다, `HOST_400_11`)와 마스터 양도(`transferMaster` — `Host.transferMaster`가 요청자를 다시 본다)는 막는다. 공연 스코프는 `useEventScope().role`, 호스트 화면은 `useHostMembers`·`useHostSettings`의 역할이 이 값이다.
- 멤버 변경 응답은 전부 "변경 후 멤버 전체 목록"이다. 그대로 캐시에 넣는다(`applyMembers`). 초대·삭제는 멤버 수가 바뀌어 GH-3 공개·viewer 두 키를 정확히(`exact`) 무효화한다.
- 호스트 설정(PH-4) 응답은 GH-3과 같은 모양(요청자 기준 `myRole`·원문 연락처, `V2UpdateHostUseCase` @432cce4)이라 viewer 키에 넣고, 공개 GH-3·GH-1·GE-1·GM-1을 무효화한다(`applyUpdatedHost`).
- **마스터 양도 뒤에는 `myRole`을 주는 쿼리를 무효화한다**(GH-1, GH-3 viewer, GE-1, GE-3 + GM-1 `hosts[].myRole` — `applyTransferredMaster`. 응답 멤버 목록의 내 역할은 GH-3 viewer에 먼저 넣는다). GE-3은 P11 전이라 키 모양 `['events', id, 'manage']` 전체를 술어(`isEventManageQueryKey`)로 무효화한다 — P11의 `eventManageQuery`는 이 모양을 지킨다. 양도하면 내가 매니저가 되므로 화면 모드가 바뀌어야 한다. 역할 변경(PH-10)은 다른 멤버의 역할이라 내 `myRole`이 바뀌지 않는다 — 응답(멤버 목록)만 캐시에 넣는다.
- **공연 스코프(P11-L)**: `/hosting/events/[eventId]/layout.tsx`가 GE-3(`eventManageQuery`, 키 `['events', id, 'manage']`)으로 메뉴(등록 전 4 / 등록 후 6)·읽기 전용(일반 멤버 `role` / 정산중·지난 공연 `ended` — `readOnlyReasonOf`)·티켓 여부 잠금(준비중이 아니면)을 정한다. 체크리스트 GE-7(`['events', id, 'manage', 'checklist']`)·편집용 GE-5(쿠키, `['events', id, 'manage', 'sections']`)도 이 키 아래라 양도 뒤 술어 무효화에 함께 걸린다. 비멤버는 GE-3 403 → `HostingAccessRejected`. 공연 삭제는 준비중 + 매니저 이상만(`canDeleteEvent` — 공연준비 홈 카드 `canDelete`).
- 멤버 목록(GH-6)에는 이메일이 없다.
- **일반 멤버(GUEST) 개인정보**(#846): 주문·발급 티켓의 구매자 연락처·이메일·입금자명은 가린 값으로 온다 — 받은 값을 그대로 그린다. 연락처·입금자명 검색은 완전 일치만 되므로 일반 멤버의 검색 칸에 "전체를 정확히 입력해 주세요" 류 안내를 둔다. 엑셀 버튼은 매니저 이상에게만 보인다(권한 판정 한 곳에서, 일반 멤버는 403).
- 권한 가이드 표(`503:30950`)는 api-contract §2로 그린다. Figma의 "호스트 삭제" 행은 뺀다.

## 23. 호스팅 센터 — 폼과 부분 수정

- **PATCH는 바뀐 필드만 보낸다.** RHF 폼은 `dirtyFields`로, `useState` 폼은 처음 값(`base`)과 비교하는 순수 함수(`isXDirty`·`toXBody`)로 본문을 만든다.
- **폼 방식(사용자 결정 2026-11-02, 패턴 점검 D1)** — 하나로 통일하지 않는다. **간단한 폼은 `useState` + 순수 함수**(`model/*-form.ts`의 `validateX`·`isXDirty`·`toXBody`, 처음 값 `base`), **복잡한 폼은 RHF**. 🤖 관제탑 판단 — RHF 기준: ① 반복 항목(`useFieldArray` — 연락처·섹션 탭·초대 행·티켓별 옵션) ② 서로 얽힌 입력이 많음(한 칸이 다른 칸의 활성·값을 바꿈) ③ 칸별 서버 에러(`setError`) 중 **하나라도**. 순수 함수(검증·본문 만들기)는 RHF로 옮겨도 그대로 쓴다. 빠른 두 번 누름은 RHF에서도 `inflight` ref로 막는다(`isPending`은 늦게 바뀐다 — 리포트 §4). 지금 있는 복잡한 폼의 전환은 ⑥ `pattern-split`(큰 훅 나누기와 같이).

  | 폼(훅 · 순수 함수) | 분류 | 이유 | 전환 |
  |---|---|---|---|
  | 체크아웃 `useCheckout` · `checkout/model/option-form.ts` | 복잡 | 티켓별 옵션 반복 · 입금자 · 동의 | 이미 RHF |
  | 가입 `useRegisterForm` · `register-form.ts` | 간단 | 칸 몇 개 + 동의 체크, 서버 에러는 폼 한 줄 | 그대로 |
  | 프로필 편집 `useProfileEdit` | 간단 | 이름 · 이미지 | 그대로 |
  | 환불 계좌 `mypage/model/useOrderDetail` · `refund-account-form.ts` | 간단 | 은행 · 계좌 · 예금주 | 그대로 |
  | 거절 사유 `hosting/guest/model/useOrderDetail` · `guest-rules.ts` `RefuseForm` | 간단 | 사유 고르기 + 글 | 그대로 |
  | 간편 공연 만들기 `useNewEventWizard` · `create-event-form.ts` | 간단 | 이름 · 일정 · 티켓 여부 3칸 | 그대로 |
  | 공연 기본 정보 `useEventBasicInfo` · `basic-info-form.ts` | 복잡 | 문의처 반복 · 장소·일정·포스터 얽힘 · 칸별 서버 에러 | RHF(⑥-forms) |
  | 공연 상세 섹션 `useEventSections` · `sections-form.ts` | 복잡 | 섹션 탭 반복 || RHF(⑥-forms) |
  | 호스트 만들기 `useCreateHost` · `create-host-form.ts` | 복잡 | 연락처 반복 || RHF(⑥-forms) |
  | 호스트 설정 `useHostSettings` · `host-settings-form.ts` | 복잡 | 연락처 반복 · 이미지 2칸 || RHF(⑥-forms) |
  | 멤버 초대 `useInviteMembers` | 복잡 | 행 반복 · 행별 서버 에러 || RHF(⑥-forms) |
  | 티켓 만들기·수정 `useTicketForm` · `ticket-form.ts` | 복잡 | 무제한↔재고 공개 · 결제 방식↔가격 · 판매 기간 얽힘 · 칸별 서버 에러 || RHF(⑥-forms) |
  | 옵션 만들기·수정 `useOptionEditor` · `hosting/ticket/model/option-form.ts` | 복잡 | 칸별 서버 에러(`OPTION_FIELD_ERRORS`) || RHF(⑥-forms) |

  리포트는 12개로 셌고 거절 사유 폼을 더해 13개다. 새 폼은 위 기준으로 고른다.
- **RHF 폼의 공용 길(⑥-forms, 2026-11-03 — `hosting/shared/model/rhf-form.ts`)**. 🤖 Claude 판단 — 규칙이 칸끼리 얽힌 폼이 많아 이렇게 정했다:
  - 처음 값은 `defaultValues`. 손대지 않은 편집 폼은 다시 온 서버 값을 `useFollowServer`가 따라간다(#596 — 편집 중이면 덮지 않는다). `values`·`resetOptions`를 쓰지 않는다. 저장이 성공하면 응답이 새 기준 — **`resetToSaved(form, { saved, sent, fields })`**: 요청 중에 고친 칸은 남고 바뀐 칸으로 둔다(통째로 `reset(응답)`하면 이어 쓴 내용이 사라진다, 전수 리뷰 5-5). 저장 뒤 닫히는 시트는 요청 중 입력을 받지 않는다(`useOptionForm`). **`handleSubmit`이 끝난 뒤에** 부른다(안에서 부르면 `handleSubmit`이 끝나며 `isSubmitted`를 다시 켠다). 그래서 저장 함수는 `const saved = await form.handleSubmit(onValid)(); if (saved) …` 꼴이고 `onValid`가 응답(과 보낸 값)을 돌려준다.
  - [저장하기]는 칸 오류로 끄지 않는다 — `canSave = !blocked && dirty`, 칸 오류는 누르면 보인다(전수 리뷰 5-3). 오류가 없을 때만 할 일([미리보기] · 확인 창)은 따로 본다.
  - 검증은 기존 순수 함수 `validateX`를 `resolverFrom`으로 감싼 resolver — 오류가 있으면 `onValid`를 부르지 않는다. **화면 칸 오류는 같은 순수 함수를 지금 값(`useWatch`)으로 다시 계산**해 `formState.isSubmitted`(= 전의 `attempted`) 뒤에 보인다. RHF의 칸 단위 재검증은 옆 칸 오류를 남기므로(바뀐 칸만 검사 · 무제한 ↔ 재고) `EDIT_FORM_OPTIONS`(`reValidateMode: 'onSubmit'`, `shouldFocusError: false`)를 쓴다.
  - 칸별 서버 에러는 `setError('root.<칸>')`, 읽기는 `serverErrorOf(errors, 칸)`. 그 칸을 이루는 값이 바뀌면 `useClearServerErrors(form, { 칸: [값 이름] })`가 지우고, 다음 제출(`handleSubmit`)도 비운다. 화면 전체 오류(공연 끝남 등)는 그대로 `useState`.
  - PATCH 본문은 `dirtyFields`(어느 칸을 건드렸나 — `dirtyKeysOf`) → 순수 함수의 값 비교(공백 · 순서만 다른 "같은 값" 거르기) 두 단계. 순수 함수는 `dirty` 인자를 받고 기본값 `ALL_DIRTY`(RHF 없이 부르는 테스트 · 만들기 폼). `dirtyFields`는 렌더 중에 읽어 둬야 RHF가 계산한다(구독). 이탈 확인 · [저장] 활성은 `formState.isDirty && isXDirty(base, 값, dirty)`(공백만 바꾼 칸은 바뀐 것이 아니다 — 전과 같다).
  - 반복 항목은 `useFieldArray`(줄 키는 `id`), 연락처 · 문의처 줄은 `hosting/shared/ui/ContactRows`. 텍스트 칸은 `register`, Radix 칸(드롭다운 · 토글)과 얽힌 입력은 훅 동작이 `setValue(…, { shouldDirty: true })`. 훅 테스트는 `rhf-test.ts`의 `typeInto`, "같은 입력 → 같은 본문"은 `editInRhf`.
  - 빠른 두 번 누름은 그대로 `inflight` ref.
- 객체·배열 필드는 통째 교체다. `place`를 고치면 `detailAddress`까지 다시 보낸다. `contacts`·`tagIds`도 전체를 보낸다.
- **티켓 수정(P10/T-3)**: 값을 비울 때는 `null`이 아니라 `clear[]`. 같은 필드에 값과 clear를 함께 보내지 않는다. `payType`을 바꾸면 `price`를 함께 보낸다.
- **티켓 폼**: "무제한"을 고르면 "재고 공개"를 끄고 비활성. 잠긴 티켓(`isSold || hasPendingOrders`)은 허용 필드만 활성.
- **섹션(PE-6)**: 전체 교체다. 탭 하나를 저장해도 모든 섹션을 보낸다.
- **옵션 추가**: 예시 질문 · 새 옵션 모두 P10/O-6 한 번(전부 아니면 전무, #579). 예시 질문은 `example-options.ts`.
- 이미지: 발급(분당 30회 제한) → S3 PUT → 폼 값에 `key` 보관 → 저장 API에 `key`. 저장 전에는 서버에 반영되지 않는다. 발급된 URL은 3분 유효라 고른 직후 올린다. PUT이 실패하면 발급부터 다시 한다.
- 장소: "주소 찾기"(다음 우편번호) → 고른 주소를 카카오맵 `services.Geocoder`로 좌표 변환 → `place{name, address, latitude, longitude, detailAddress}`. 좌표를 못 얻으면 저장하지 않고 다른 주소를 고르게 한다.
- 옵션 설명은 필수다(서버 `@NotBlank`).
- **티켓·옵션 변경 뒤(P12-L)**: 티켓 응답(T-2·T-3·T-5·T-6·O-6·O-7·O-8)은 T-1 목록 키(`['events', id, 'manage', 'ticket-items']`)에, T-4 응답(남은 목록)은 통째로 넣는다. O-7(옵션 수정)은 `optionId`가 바뀔 수 있어 T-1도 다시 읽는다. 관객 GP-5(`['events', id, 'ticket-items']`)는 티켓·옵션이 바뀌면 정확히 무효화한다(판매 중단 → 재개가 공연 상세에 바로). 만들기·삭제 뒤 체크리스트 ③ 때문에 GE-7·GE-3을 무효화한다. (`ticket-cache.ts`)
- **옵션 응답 형식은 만든 뒤 바꿀 수 없다.** 수정 요청(P10/O-7)에 `type` 필드가 없다. Figma 수정 화면(`424:10517`)은 형식 버튼이 편집 가능하게 그려져 있지만 수정 화면에서는 읽기 전용으로 그린다.
- 옵션 삭제(D10/O-8 — 이 티켓에서만)는 카드의 ✕와 상세 [옵션 삭제]가 같은 확인 창을 쓴다. 상세의 입구는 맨 아래 왼쪽 빨간 글자 [옵션 삭제](GUI `943:2200` · `956:5804`, #602). 지울 수 없으면(잠긴 티켓 · 판매 종료 · 읽기 전용) ✕와 [옵션 삭제]를 모두 그리지 않는다(`943:2398` · `956:5957`, #653). 상세를 연 사이 잠겨 서버가 거절하면 확인 창 · 상세를 닫고 카드에 이유를 보인다.
- **공연 등록(PE-8) 뒤**: 응답이 `{eventId, status, displayStatus}`뿐이라 그 상태만 GE-3에 먼저 넣고(`applyRegistered`), GE-3(사이드메뉴 항목)·GE-1(공연준비 홈)을 무효화하고(등록 뒤에는 체크리스트를 그리지 않으므로 GE-7은 무효화하지 않는다), 대시보드를 등록 후 모드(GD-1)로 바꾼 뒤 "공연이 등록되었습니다." 토스트(`424:11427`). 등록 후 통계는 GD-1(P13a-L — `useEventDashboard`의 `stats`, `dashboard-stats.ts`).
- **기본 정보·섹션 저장 뒤(P11-L)**: PE-4 응답(GE-3 모양)은 GE-3 키에, PE-6 응답(섹션 목록)은 편집용 GE-5 키에 넣는다. 체크리스트 ①②가 바뀌므로 GE-7을, 카드 값이 바뀌므로 GE-1(PE-4)·GE-3(PE-6 — `checklist`)을, 관객 공연 상세가 바로 반영되도록 GP-3 공개·viewer·GE-5 공개 키를 정확히(`exact`) 무효화한다(`event-cache.ts`). 등록된 공연이면 `savedNotice: 'registeredChanged'`(안내 팝업은 V).
- **일정 칸(P11-L)**: 날짜 1칸 + 시작·종료 시각(`YYYY-MM-DD`·`HH:mm`). 종료 ≤ 시작이면 종료를 다음 날로 보낸다. 간편 만들기와 등록된 공연의 시작 변경은 지금 이후만(`@Future`·`Event_400_24`). 바꾸지 않은 일정은 보내지 않는다(하루를 넘는 v1 공연의 일정이 단일 날짜 모델로 바뀌지 않게).
- 체크리스트를 다 채운 순간(`canOpen`이 `true`가 된 직후) "등록 준비 완료" 모달(`424:11318`)을 한 번 띄운다. [등록하기]는 같은 확인 팝업(`424:9837`) → PE-8로 이어진다.
- 미저장 이탈: 변경이 있으면 메뉴 이동·뒤로가기에서 확인(`503:22904`).
- 승인 실패(PR-3): 에러를 보여 주고 주문은 승인 대기로 남는다는 것과 거절로 정리하는 길을 함께 안내한다. 코드별 문구는 §24 P13a 행.
- 엑셀: 응답이 래퍼 없는 xlsx다. blob으로 받아 저장한다. JSON 파서를 태우지 않는다.
- **주문 처리 뒤(P13a-L)**: PR-3·PR-4·PR-5·PF-2 응답(처리 뒤 주문 상세)은 GR-2 키(`['events', id, 'manage', 'orders', 'detail', uuid]`)에 넣고, GR-1 목록(`…, 'orders', 'list', …]` — 상태 탭 `counts`)·GF-1(`…, 'refunds']`)·GI-1·GI-2(`…, 'issued-tickets']`)·GD-1(`…, 'dashboard']`)을 무효화한다. 승인·거절·승인 후 취소는 티켓 판매 수치가 바뀌므로 T-1·관객 GP-5도 정확히 무효화한다(`guest-cache.ts` `ticketAvailabilityChanged`). 거절도 넣은 것은 서버가 GP-5 `remaining`·`isSoldOut`·`isPurchasable`과 T-1 `pendingApproveCount`·잠금에서 승인 대기 수량을 빼기 때문이다(`V2PublicTicketItemMapper`·`V2ReadTicketItemsUseCase` @fe423ed4 — 계약 대조 2026-10-31). 환불 완료(PF-2)는 이미 취소된 주문이라 넣지 않는다. 모두 GE-3 아래 키라 마스터 양도 뒤 술어 무효화에 걸린다(역할이 바뀌면 가림·계좌 노출도 바뀐다). 처리에 실패해 "다시 읽기"가 필요한 코드는 GR-2를 `exact`로 + 목록, 공연 상태가 원인이면 GE-3도.
- 엑셀 저장은 `src/utils/download.ts` `saveBlob`(파일 이름은 `Content-Disposition`, 없으면 `orders-{id}.xlsx`·`issued-tickets-{id}.xlsx`).

## 24. 화면별 에러 처리

백엔드 통합 기획서 각 장의 "에러와 예외 처리" 표에서 화면이 따로 처리해야 하는 코드만 모았다. 코드 전체는 [`error-codes.md`](./error-codes.md), 공통 규칙(403·404·"이미 처리됨")은 §11. **문구는 따로 적지 않았으면 모두 서버 `reason` 토스트다**(2026-12-27, §11) — 표는 뒤따르는 동작과 칸 오류를 적는다. 여기 없는 400도 `reason`을 토스트로 보여 준다(검증 실패 400 `BAD_REQUEST`만 고정 문구 — `src/api/error-toast.ts` `errorMessageOf`).

**어떻게 옮기나**(2026-10-31): 변경(mutation)의 "처리" 열은 호출 쪽 `handleError(r.error, { 코드: 처리 })`의 표가 된다(§4-5). "전역 토스트"라고 적힌 것은 `handleError`의 기본 공용 토스트(표에 없는 코드), "안내"도 같은 토스트이고(화면 안에 따로 그리지 않는다), "전역 토스트 없음"은 표에 넣거나 `otherwise`로 화면이 맡는 것이다. 조회의 "처리" 열은 화면 상태(`model/` 훅의 `{status, retry}`) 또는 에러 경계(§4-3) — 403·404는 라우트 경계의 공용 화면, 그 밖은 지역 fallback의 [다시 시도].

| Phase | 화면 | 코드 | 처리 |
|---|---|---|---|
| P4b | 로그인 콜백 | `USER_403_1` | 정지 계정. "이용이 제한된 계정이에요" 안내(재발급에서 오면 세션 상실, §5-1). 탈퇴한 사람은 이 코드가 아니라 가입 흐름(`canRegister=true`)으로 간다 |
| P4b | 로그인 콜백 | `AUTH_400_1` | OAuth `state` 불일치. 로그인을 처음부터 다시 시작. 값 누락·쿠키 만료(10분)는 백엔드가 지금 통과시키고 #776(state 필수)부터 이 코드가 된다. 콜백 주소에 `state`가 없으면 프론트가 교환하지 않고 로그인 화면으로 보낸다(보안 L6, 2026-12-24) |
| P4b | 가입 폼 | `USER_400_2` | 서버가 전화번호를 무효로 거절(#896 / 2.5.2 — 한국 번호는 유효 번호만, 빈 값은 null 저장). 서버 문구("두둥 관리자에게 문의주세요")를 쓰지 않고 **코드로 구분해 전화번호 칸 오류** `phoneInvalid` "전화번호를 확인해 주세요"(문구 잠정 — `PHONE_INVALID_MESSAGE`). 제출 실패(`error`)가 아니고, 거절된 번호를 고치거나 지울 때까지 제출을 막는다(`useRegisterForm`, `useKakaoCallback.test`). 프론트의 `010-1234-1234` 모양 검사(`phoneFormat`)는 그대로 먼저 돈다 |
| P4b | 가입 폼 | `USER_400_9` | 카카오 id_token에 이메일이 없음(Backend #991 — 서버는 id_token 이메일만 저장, 본문 `email` 무시). 같은 토큰으로 다시 내도 같아 **제출 실패가 아니라 이메일 동의 상태** `emailConsentRequired`: 읽기 전용 이메일 칸 아래 "카카오 계정 이메일 제공에 동의해야 가입할 수 있어요."(`KAKAO_EMAIL_REQUIRED_MESSAGE`) + [카카오에서 이메일 동의하기](1 링크에 `scope=openid,account_email` — `kakao-email-consent.ts`), 가입 버튼 막힘. 카카오 프로필 이메일이 비면 보내기 전에 같은 상태(배포 전 서버의 빈 이메일 400 `BAD_REQUEST`도 피한다). 문구 · 버튼은 🤖 Q311 · Q313(`useKakaoCallback.test`, QA LOGIN-5) |
| P4b | 가입 폼 | `USER_400_10` | 닉네임이 2~7자가 아니거나 공백뿐(Backend #1070 — 서버 설정을 켰을 때만). 제출 실패가 아니라 **이름 칸 오류** `nameInvalid` "이름은 2~7자로 입력해 주세요"(`NAME_LENGTH_MESSAGE`, 🤖 문구). 거절된 이름을 고칠 때까지 제출을 막는다. 프론트의 같은 검사(`nameLength` — 마이페이지와 같은 `nicknameIssue`)가 먼저 돌고, 미리 채운 카카오 닉네임이 어긋나면 칸을 건드리지 않아도 처음부터 보인다(`useKakaoCallback.test`, QA LOGIN-12) |
| 공통 | 변경 요청 | `AUTH_403_3` | 허용되지 않은 출처. 백엔드가 enforce를 켜야 나고, 같은 출처 fetch는 Origin을 보내므로 정상 흐름에서는 생기지 않는다. 오면 일반 403 화면 |
| P5a | 공연 리스트 | `Event_400_23` | 없는 태그. GE-11을 다시 받아 필터 초기화(§13) |
| P7 | 체크아웃 | `Event_400_5` · `Event_400_6` | 오픈 전·시작 후. 구매 버튼 비활성 + 상세로 돌려보냄 |
| P7 | 체크아웃 | `Order_400_15` | 승인형 1인 제한(승인 대기 포함). 토스트 + GP-5 · O-0 다시 읽기(상한이 줄면 수량도 줄이고 토스트 한 번) |
| P7 | 체크아웃 | `Order_400_31` | 금액이 바뀜. O-0을 다 읽을 때까지 잠근 채 두고, 확인 창을 닫으며 새 금액 + 토스트(다시 읽지 못했으면 `AMOUNT_REREAD_FAILED`). 입력은 그대로, 다시 주문하는 것은 사용자 |
| P7 | 체크아웃 | `Ticket_Item_400_6` | 1인 제한(발급 기준). 토스트 + GP-5 · O-0 다시 읽기 |
| P7 | 체크아웃 | `Ticket_Item_400_1` | 재고 부족(승인 대기 포함). GP-5를 다시 읽어 잔여·상한 갱신 |
| P7 | 체크아웃 | `Ticket_Item_400_10` · 404 `Ticket_Item_404_1` · `Event_404_1` | 판매 중이 아님 · 다른 공연·판매 중이 아닌 티켓 · 지운·없는 공연. O-0은 비공개(준비중) 공연도 `Event_404_1`(`V2EventBrowseDomainService.validatePublic`), O-1의 비공개 공연은 `Event_400_5`(계약 대조 2026-10-31). 티켓 선택으로 돌려보냄 |
| P7 | 체크아웃 | `Order_400_22` | 입금자명 오류. 동작 없음 — 토스트. 보내기 전에 닉네임이 비었으면 우리 문구 토스트(`DEPOSITOR_NAME_MISSING`) |
| P7 | 체크아웃 | `Order_400_23` | 옵션 답변 오류. 동작 없음 — 토스트 |
| P7 | 체크아웃 | 401(로그인이 풀림, #783) | 만료 화면에 주문 상태를 더한다(`model/expired-notice.ts` — 주소에는 정해진 코드 `?notice=`만). 첫 시도면 `order-not-placed` "아직 접수되지 않았어요" → 같은 주문서로, 결과를 모르던 중이면 `order-unknown` "이미 접수됐을 수 있어요" → 주문내역으로. 두둥은 확인 창(계좌)을 열기 전에 GM-1로 로그인을 먼저 본다 — 네트워크 오류 · 5xx · 3초 넘게 답 없음은 막지 않는다 |
| P7 | 체크아웃 | `Order_400_26` · `Redisson_500_1` · 결과를 모르는 실패 | 이동하지 않는다. 칸을 잠그고 토스트만(Q98 — 상자 · [다시 시도] · [주문내역 확인] 없앰, 2026-12-27). 서버 답이 없으면 `ORDER_UNCERTAIN` "주문 결과를 확인하지 못했어요. 다시 눌러도 주문이 중복되지 않아요." **원래 [결제하기] · [신청하기]를 다시 누르면 확인 창 없이 같은 키 · 같은 내용으로 보낸다**(`useCheckout` `submit`) |
| P8 | 티켓 상세 | `IssuedTicket_404_1` | 선물로 넘어갔거나 uuid가 바뀜. 티켓탭 목록 다시 읽기(§17) |
| P8b | 선물 보내기 | `Gift_400_1` | `canGift`로 버튼을 미리 숨긴다. 오면 G11/T-2 다시 읽기 |
| P8b | 선물 보내기 | `Gift_400_2` | 이미 선물 중. 기존 링크 화면(§18) |
| P8b | 선물 랜딩 | `Gift_400_4` · `Gift_400_5` | 각각 `OWN_LINK` · `EXPIRED` 화면으로. GG-3을 다시 읽는다 |
| P8b | 선물 랜딩 | `Gift_400_6` | 원 주문·티켓이 정상 아님(방어용). GG-3을 먼저 다시 읽고, 그래도 대기면 `CANCELED`와 같은 화면 |
| P8b | 수락·거절·회수·메모 | `Gift_400_3` | 이미 처리된 선물(동시 수락, 보낸 사람 회수와 경합). 받는 쪽은 GG-3, 보낸 쪽은 G11/T-2를 다시 읽어 상태 화면으로 |
| P8b | 메모 | `Gift_400_9` | 메모 50자 초과(앞뒤 공백 제외). 칸 오류 |
| P8b | 선물 랜딩 | 404 `Gift_404_1` | "선물을 찾을 수 없어요" |
| P8b | 회수 · 메모 · 선물 완료 상세(GG-7a) | 404 `Gift_404_1` | 내 선물이 아니거나 선물 완료가 아님. 티켓탭 다시 읽기 |
| P8b | 선물 보내기 · 반환 | 404 `IssuedTicket_404_1` | 남의 티켓·바뀐 uuid. 티켓탭 다시 읽기 |
| P8b | 선물 반환 | `Gift_400_8` | 선물받은 티켓이 아님 — 서버 `returnBlocker`가 가장 먼저 보는 사유(선물 상태가 바뀜). 티켓탭 목록 다시 읽기 + 상세 닫기(`gone`) |
| P8b | 선물 반환 | `Gift_400_7` | 반환할 수 없는 티켓. G11/T-2 다시 읽기 |
| P8c | 셀프 체크인 | `Event_400_26` | 잘못된 체크인 QR |
| P8c | 셀프 체크인 | `Event_400_5` | 공연이 OPEN이 아님 — 끝난 공연(정산중·지난 공연)뿐 아니라 준비중 공연도 이 코드다(`validateNotOpenStatus`). 실패 응답에 공연 상태가 없어 끝났다고 단정하지 않는다: "지금은 입장할 수 없는 공연이에요. 준비 중이거나 이미 끝난 공연이에요."(GUI `2488:7391`, §19) |
| P8c | 셀프 체크인 | `IssuedTicket_400_1` | 같은 공연의 남의 티켓. "내 티켓이 아니에요" + [티켓 다시 고르기](GUI `2498:7449`) — 미리보기(PQ-5b)부터 다시 읽는다 |
| P9 | 주문 취소 | `Order_400_5` | 이미 취소·거절됨. G11/O-3 다시 읽기 |
| P9 | 주문 취소 | `Order_400_24` | 입장 완료·다른 사람 소유·선물 대기 티켓이 있음. G11/O-3 다시 읽기. 다시 읽은 주문이 §20의 `giftBlocksCancel` 조건에 맞을 때만 "선물을 먼저 취소하거나 돌려받아 주세요". 정상 흐름에서는 `canCancel`로 미리 숨고 같은 조건으로 버튼 자리에 안내한다 |
| P9 | 주문 취소 | `Event_400_5` | 공연이 OPEN이 아님. `canCancel`로 미리 숨는다. 오면 G11/O-3 다시 읽기 |
| P9 | 주문 취소 | `Order_400_9` | 공연 시작 후. [주문취소]는 `canCancel`로 이미 숨는다 |
| P9 | 주문 취소 | `Order_400_25` | 유료 취소에 환불 계좌 없음. 계좌 시트를 연다 |
| P9 | 환불 계좌 | `Order_400_27` · `Order_400_28` | 입력할 수 없는 주문 · 이미 환불 완료. G11/O-3 다시 읽기 |
| P9 | 프로필 | `USER_400_4` · 400 `BAD_REQUEST` | 닉네임 공백만. 칸 오류. 백엔드 #884부터 공백만인 값은 `@Pattern`(`\p{javaWhitespace}`)에서 먼저 400 `BAD_REQUEST`이고, `USER_400_4`는 줄바꿈 금지 공백(U+00A0 등)만인 값에만 온다 — 닉네임만 보내므로 둘 다 칸 오류(`useProfileEdit`). 화면은 `trim()` + 서버와 같은 판정(`NOT_BLANK`)으로 미리 막는다(계약 대조 2026-10-31) |
| P9 | 프로필 | `USER_400_5` | 본인이 올린 이미지가 아님. PM-3 발급부터 다시 |
| P9 · P10b · P11 | 이미지 저장(PM-2 · PH-4 · PE-4) | `FILE_400_2` · `3` · `4` | 서버가 올린 파일을 S3에서 확인하고 거절(못 찾음 · 10MB 초과 · JPG/PNG 아님 — 백엔드 #1014, api-contract §1). 올린 key를 버리고(서버가 지웠다 — 다시 보내지 않는다) 그 자리 오류: 호스트는 `HOST_400_17`처럼 이번에 새로 올려 보낸 자리 모두(`HOST_IMAGE_SAVE_ERROR`), 포스터는 `Event_400_22`처럼 포스터 칸, 프로필은 이미지 경고(`SAVED_IMAGE_ERROR_MESSAGE`). `2`는 같은 파일로 다시 올려도 되고, `3`·`4`는 [다시 시도] · [다시 올리기]를 감춰 다시 고르게(`canRetrySameFile`, 🤖 Q315 · Q316). 다른 칸 변경은 남긴다 |
| P9 | 탈퇴 | `USER_400_6` | 마스터인 호스트가 있음. 동작 없음 — 토스트, 창은 열린 채 |
| P10a | 호스트 만들기 | `HOST_400_16` | 연락처 형식. 유형별 형식은 보내기 전에 칸마다 본다(`contactFormatError`, #864). 서버가 어느 줄인지 알려 주지 않아 연락처 영역 전체 오류("연락처 형식을 확인해 주세요"), 연락처를 고치면 지운다(`useCreateHost`). 검증 실패(400 `BAD_REQUEST`)는 폼이 길이·빈 값을 먼저 막으므로 오면 전역 토스트(고정 문구) |
| P10b | 호스트 설정 | `HOST_400_16` | 연락처 칸 오류. 서버가 줄을 알려 주지 않아 연락처 영역 전체 오류(P10a와 같은 문구), 연락처를 고치면 지운다(`useHostSettings`) |
| P10b | 호스트 설정 | `HOST_400_17` | 이 호스트에 올린 이미지가 아님. 어느 자리인지 서버가 말하지 않아 이번에 새로 올려 보낸 자리(프로필·커버)를 모두 버리고 그 자리에 "이미지를 다시 올려 주세요" — 업로드 처음부터(`retry()`는 발급부터). 다른 칸 변경은 남긴다 |
| P10b | 호스트 이미지 | `UPLOAD_INVALID_EXTENSION` · `UPLOAD_TOO_LARGE` · `UPLOAD_PUT_FAILED` | 그 자리 오류(GUI `1525:13546` 문구). `UPLOAD_TOO_LARGE`는 브라우저에서 줄인 뒤 10MB 초과(#465 — 발급 전). 발급의 429·네트워크는 전역 토스트 |
| P10b | 멤버 초대(H-16) | `HOST_400_15` · `HOST_400_21` | 이미 멤버 · 발급 한도. 줄마다 차례로 H-16을 보내고(`useInviteMembers`) 실패한 줄 아래 사유(`INVITE_ERROR_MESSAGE`). `15`는 다음 줄을 계속 보내고 `21`과 그 밖(공용 토스트)은 멈춘다. 그 줄을 고치면 지운다. 옛 즉시 추가 PH-7(`HOST_400_13` · `14`)과 [초대 링크 만들기]는 없다 |
| P10b | 초대 대기(H-17 · H-18) | 404(코드가 `HOST_`가 아님) · 5xx · `HOST_404_3` | 목록 404 = 서버에 API 없음(운영 2.5.3) → 목록 숨김, 5xx → 그 자리 `InlineError`(멤버 화면은 그대로). 취소가 `HOST_404_3`이면 이미 없는 초대 — 토스트 + 목록 다시 읽기(`useHostInvitations`) |
| 초대 수락 | `/host-invitations` | `HOST_400_19` · `HOST_400_20` · `HOST_404_3` | 만료 · 이미 사용 · 없음(취소 · 옛 링크) → 안내 화면 + [홈으로]. 그 밖 H-19 실패는 [다시 시도], H-20 실패는 공용 토스트(`useHostInvitation`, 2026-11-04) |
| P10b | 멤버 관리 | `HOST_404_2` | 이미 없는 멤버(역할 변경·삭제·양도). 토스트 + GH-6 다시 읽기 |
| P10b | 멤버 관리 | `HOST_400_5` · `10` · `12` · 403 `HOST_400_11` | 마스터 대상 변경 · MASTER 지정 · 마스터 삭제 · 매니저가 매니저를 다룸. 버튼을 미리 숨긴다(`memberActionsOf`). 403은 모두 그새 내 역할이 바뀐 것 — 토스트 + GH-6 · GH-3 viewer 다시 읽고 창을 닫는다(#809). 나머지는 오면 전역 토스트 |
| P10b | 호스트 삭제 | 404 `Host_404_1` · 403 | 먼저 지워짐 → 토스트 + 공연준비 홈으로. 그새 마스터가 아님 → 토스트 + 다시 읽기. 둘 다 창을 닫는다(#809) |
| P11 | 간편 만들기 · 기본 정보 | `Event_400_2` | 시작 ≥ 종료. 일정 칸 오류(FE는 "종료 ≤ 시작이면 다음 날"로 계산하므로 날짜 계산 버그를 의심) |
| P11 | 기본 정보 | `Event_400_17` | 정산중·지난 공연 수정. 수정 화면을 읽기 전용으로 |
| P11 | 기본 정보 | `Event_400_18` | 등록 후 티켓 여부 변경. 등록 후에는 토글을 잠근다 |
| P11 | 기본 정보 | `Event_400_20` · `Event_400_23` | 문의처 형식 · 없는 태그. 해당 칸 오류. 백엔드 #884부터 문의처 빈 값·공백만·200자 초과·11개 이상은 본문 검증(`@NotBlank`·`@Size`)이 먼저라 400 `BAD_REQUEST`(전역 토스트 — 폼이 먼저 막는다)이고, `Event_400_20`은 `null` 원소(FE는 보내지 않는다)와 줄바꿈 금지 공백만인 값에만 온다(계약 대조 2026-10-31) |
| P11 | 기본 정보 | `Event_400_22` | 이 공연에 발급한 포스터 key가 아님. 업로드를 처음부터 |
| P11 | 공연 삭제 | `Event_400_19` | 준비중이 아닌 공연. 등록 후 카드에는 ⋮ 삭제를 두지 않는다. 오면 목록 다시 읽기 |
| P11 | 공연 삭제 | 404 `Event_404_1` · 403 | 먼저 지워짐 → 토스트 + 목록에서 뺌. 그새 역할이 바뀜 → 토스트 + 목록 다시 읽기. 둘 다 창을 닫는다(#809) |
| P11 | 기본 정보 | `Event_400_24` | "등록된 공연은 지금 이후로만 바꿀 수 있어요" |
| P11 | 상세 정보 | `Event_400_21` | 섹션 형식(1~10개, 제목 20자, 본문 20,000자) |
| P11 | 상세 정보 | `Event_400_32` | 돌려보낸 v1 본문이 서버와 다름(그새 다른 사람이 바꿈). 토스트 + GE-5를 다시 읽어 그 본문만 최신으로, 쓰던 내용은 남긴다 |
| P11 | 공연 등록 | `Event_400_7` | 조건 미충족. GE-7을 다시 읽어 빠진 항목 표시 |
| P11 | 공연 등록 | `Event_400_8` | 이미 오픈됨. GE-3 다시 읽기 |
| P11 | 공연 등록 | `Event_400_15` | 체크리스트는 찼지만 시작 시각이 지남(`Event.validateStartAt` — 2026-10-26 P11-L 소스 확인으로 추가). 토스트 + GE-7·GE-3 다시 읽기. `canOpen`이 시작 전을 보므로 정상 흐름에서는 버튼이 막혀 있다. `Event.open()`은 시작 시각을 "이미 오픈"(`Event_400_8`)보다 먼저 보므로 다른 멤버가 이미 등록했고 시작도 지난 공연이면 이 코드가 온다 — 다시 읽은 GE-3이 등록 후 화면으로 바꾼다 |
| P11 | 공연 삭제 | `Event_400_13` | 발급 티켓이 있음(v1 규칙 `EventService.deleteEventSoft`). 준비중 공연에는 정상 흐름에서 나지 않는다 — 전역 토스트 |
| P11 | 기본 정보 | `Event_400_25` | 유효 티켓이 있는데 "티켓 없음"으로 바꾸려 함. 토글 칸 오류 |
| P12 | 티켓 폼 | `Ticket_Item_400_3` | 가격(두둥 1원 이상, 무료 0원) |
| P12 | 티켓 폼 | `Ticket_Item_400_12` | 티켓 없음 공연. 추가 버튼을 미리 숨긴다 |
| P12 | 티켓 폼 | `Ticket_Item_400_15` | 입력 오류 — 무제한 + 재고 공개, 같은 필드에 값과 `clear` 동시, `clear` 대상에 명시적 `null`, 그리고 빈 이름·**바뀐** 이름 12자 초과·**바뀐** 설명 30자 초과(`V2TicketItemDomainService` @fe423ed4 — 바뀌지 않은 기존 값은 검사하지 않는다, 계약 대조 2026-10-31). 폼에서 미리 막고 비우기는 `clear`로만(§23) |
| P12 | 티켓 폼 | `Ticket_Item_400_14` | 잠긴 티켓의 잠긴 필드 변경·수량 감소. 해당 칸을 비활성으로 그린다 |
| P12 | 티켓 폼 | `Ticket_Item_400_8` · `Ticket_Item_400_13` | 두둥 티켓인데 계좌 없음 · 판매 기간 오류. 해당 칸 오류 |
| P12 | 티켓 폼 | `Ticket_Item_400_17` | 계좌번호 형식. 계좌번호 칸 오류 — 폼이 먼저 막는다(저장된 값 그대로면 통과) |
| P12 | 티켓 삭제 | `Ticket_Item_400_7` | 잠긴 티켓. ⋮ 메뉴에서 삭제 대신 판매 중단을 보인다 |
| P12 | 티켓 삭제 | `Ticket_Item_400_16` | 등록된 공연의 마지막 티켓(Api 2.5.15). 토스트 + 목록 다시 읽기(`'reread'`). ⋮ 메뉴는 그 티켓에서 삭제 대신 판매 중단(`isLastTicketOfRegistered`) |
| P12 | 옵션 폼 | `Option_Group_400_6` | 설명 50자 초과(바뀐 때만 검증). 글자 수 표시 |
| P12 | 옵션 수정·삭제 | `Option_Group_400_5` · `Option_Group_400_2` | 잠긴 티켓에 붙은 옵션. 이름·설명 밖 수정과 삭제를 막고 잠금 표시 |
| P12 | 옵션 추가 | `Item_Option_Group_400_5` | 티켓당 10개 초과(그새 다른 멤버가 추가). 안내 + 티켓 목록 다시 읽기 |
| P12 | 티켓·옵션 | 404 `Ticket_Item_404_1` · `Option_Group_404_1` | 없거나 다른 공연. 목록 새로고침 |
| P12 | 옵션 추가 | `Item_Option_Group_400_2` | 잠긴 티켓. ⊗를 미리 숨긴다 |
| P12 | 옵션 추가 · 수정 | `Item_Option_Group_400_4` | 무료 티켓에 유료 옵션. 추가금 칸에서 미리 막는다 |
| P12 | 티켓 폼 | `Ticket_Item_400_2` | 수량·1인 매수 제한 범위(1~999,999 — `TicketItemQuantityException`, 2026-10-30 P12-L 소스 확인으로 추가). 폼이 먼저 막는다. 오면 수량 칸 오류 |
| P12 | 티켓 수정 | `Ticket_Item_400_11` | 기존 PG 티켓(`payType=PRICE`)은 v2에서 고칠 수 없다. ⋮ 메뉴에 [수정]을 두지 않는다. 오면 토스트 |
| P12 | 티켓 수정 | `Item_Option_Group_400_4` | 유료 옵션이 붙은 티켓을 무료로 바꿈(`applyUpdate.hasPaidOption`). 결제 방식 칸에서 미리 막고, 오면 토스트 |
| P12 | 티켓·옵션 | `Event_400_17` | 정산중·지난 공연(`validateEditable` — 모든 티켓·옵션 변경). 화면은 공연 스코프가 읽기 전용으로 그린다. 오면 토스트 + GE-3 다시 읽기 |
| P12 | 옵션 폼 | `Option_Group_400_3` | 추가금 오류(주관식에 0이 아닌 값 등). 추가금 칸 오류 |
| P13a | 주문 상세 | `Order_400_3` | 이미 처리된 주문. GR-2 다시 읽기 |
| P13a | 주문·티켓 상세 모달 | 404 `Order_404_1` · `IssuedTicket_404_1` | 다른 공연의 주문·티켓. 공용 404 화면으로 보내지 않는다 — 모달을 닫고(`order` 파라미터 제거) 목록 다시 읽기 |
| P13a | 승인 | `Event_400_5` · `Event_400_6` | 공연이 OPEN이 아님 · 시작 후. 버튼 비활성, 오면 GR-2 다시 읽기 |
| P13a | 승인 | `Order_400_14` | 탈퇴한 주문자. 동작 없음 — 토스트 |
| P13a | 승인 | `Ticket_Item_400_1` | 재고 부족. 동작 없음 — 토스트. 주문은 승인 대기로 남는다 |
| P13a | 승인 | `Ticket_Item_400_6` | 1인 제한. 동작 없음 — 토스트. 주문은 승인 대기로 남는다 |
| P13a | 거절 · 승인 후 취소 | `Order_400_5` · `Order_400_9` | 거절·취소할 수 없는 상태 · 공연 시작 후. 시작 후에는 거절·취소 버튼 비활성. 오면 GR-2 다시 읽기(승인의 시작 후 코드는 `Event_400_6`) |
| P13a | 거절 | `Order_400_18` | 사유 오류(`ETC`는 문구 필수, 20자). 시트에서 미리 검증 |
| P13a | 환불 완료 | `Order_400_17` | 환불 요청 상태가 아님. [환불 완료]는 `refundStatus=REQUESTED`일 때만 |
| P13a | 엑셀 | `Order_400_19` · `IssuedTicket_400_7` | 1만 행 초과. 동작 없음 — 토스트 |
| P13a | 엑셀 | 403 `HOST_400_1` | 일반 멤버(#846 — 엑셀은 매니저 이상). 버튼을 `myRole`로 숨기므로 정상 흐름에선 안 온다. 오면 일반 403 처리 + `myRole` 쿼리 다시 읽기 |
| P13a | 승인 | `Order_400_3` · `Event_400_5` · `Event_400_6` | 이미 처리됨(운영자 대리 처리 #828 포함) · OPEN 아님 · 시작 후. 안내 + GR-2 다시 읽기(공연 쪽 코드는 GE-3도). 검사 순서는 PG 주문 `Order_400_7` → 상태 `Order_400_3` → OPEN `Event_400_5` → 시작 `Event_400_6` → 재고 `Ticket_Item_400_1` → 1인 제한 `Ticket_Item_400_6` → 옵션 변경 `Order_400_13` → 탈퇴 `Order_400_14`(`OrderValidator.validCanApproveOrder`, 2026-10-31 P13a-L 소스 확인). `Order_400_7`(PG 주문)·`Order_400_13`(옵션 변경)은 화면이 따로 처리하지 않는다 — 전역 토스트(mock은 내지 않는다) |
| P13a | 거절 | `Order_400_18` · 404 | 거절 사유 검사가 주문 조회보다 먼저다(`V2OrderDomainService.refuse` — 없는 주문에도 `Order_400_18`). 그다음 404 → 시작 후 `Order_400_9` → 상태 `Order_400_5` → OPEN `Event_400_5`. 본문 `reasonType` 없음은 400 `BAD_REQUEST`(전역, 시트가 먼저 막는다) |
| P13a | 승인 후 취소 | `Order_400_9` → `Order_400_5` → `Event_400_5` | 시작 후 검사가 상태보다 먼저(`OrderValidator.validCanCancel`). 사유는 선택(본문 없이 보낼 수 있다), 100자 초과는 400 `BAD_REQUEST` — 칸에서 막는다 |
| P13a | 환불 완료 | 200(이미 완료) | 이미 완료된 주문은 그대로 200(멱등). 화면은 응답으로 갱신한다 |
| P13a | 주문·티켓 상세 처리 | 404 `Order_404_1` | 조회뿐 아니라 처리(승인·거절·취소·환불 완료)의 404도 같은 길 — 닫고 목록 다시 읽기 |
| P4b · P7 · P12 | 가입 · 주문 · 두둥티켓 생성(+ 무료 → 두둥 수정, #873) | `Agreement_400_1` | 백엔드가 동의 강제를 켰는데 필수 동의가 빠짐(#840). 2026-11-01 칸 4개를 붙여(#101) 체크 전 제출을 막으므로 정상 흐름에선 안 온다 — 오면(옛 문구 화면·서버 규칙 변경 등) **토스트로 알리고 체크해 둔 동의를 풀어 지금 보이는 문구에 다시 동의받는다**. 주문은 풀린 첫 동의 칸으로 포커스, 티켓 폼은 환불 의무 체크 해제(`useKakaoCallback.test`·`useCheckout.test`·`useTicketForm.test`, e2e `auth`·`checkout`·`hosting-ticket`) |
| P13b | 호스트 스캔 | `Event_400_27` | OPEN·정산중이 아닌 공연. GE-3 `status`로 미리 막는다(`hostScanBlockOf` — 준비중·지난 공연은 요청하지 않음). 스캔 사이에 상태가 바뀌어 오면 "준비중이거나 지난 공연은 입장 처리를 할 수 없어요" + GE-3 다시 읽기(`useHostScan`, P13b-L) |
| P13b | 호스트 스캔 | 네트워크 · 타임아웃 · 5xx | 실패 상태 + [다시 시도](같은 값, 쿨다운 무시). 토스트 없음(`handleError`의 `otherwise`). 통계(GQ-1) 다시 읽기 실패는 지난 값 유지 + `refreshFailed`(`meta.silent`) (P13b-L) |
| P13b | 호스트 스캔 | 400 `BAD_REQUEST` | 64자 넘는 값 — 화면이 요청 전에 "티켓 QR이 아니에요"로 막는다(`normalizeScanValue`). 오면 같은 안내 (P13b-L) |
| P13b | 호스트 스캔 | 403 · 404 `Event_404_1` | 권한을 잃었거나 공연이 지워짐. 실패 상태(다시 시도 없음). 정상 흐름에선 공연 스코프가 먼저 공용 403·404로 보낸다 (P13b-L) |
| P9c | 공지 상세 | 404 `Notice_404_1` | 숨김·없는 공지. 관객 `/notices/[id]`는 서버 조회라 `notFound()`(상태 코드 404), 호스팅 `/hosting/notices/[id]`는 공용 404 "공지를 찾을 수 없어요" + [공지 목록](클라이언트 판정, 200). 숫자가 아닌 id는 부르지 않고 같은 404 (P9c-L) |
| P9c | 공지 목록 · 배너 | 5xx · 네트워크 | 목록 첫 페이지는 경계의 [다시 시도], 다음 페이지는 기존 행을 지우지 않고 하단 재시도(§12). 배너(GA-3)는 배너 없이 두고 전역 토스트 없음(`meta.silent`) (P9c-L) |
| P9c | 공지 목록 · 배너 | 400 `BAD_REQUEST` | 모르는 `audience`·`size` 51 이상. FE는 `USER`·`HOST`와 기본 크기만 보내 정상 흐름에서 오지 않는다 — 전역 처리 (P9c-L) |

표의 코드는 모두 `error-codes.md`에 있는 것을 확인했다(2026-10-14, 2회차 추가분 2026-10-15). 문구는 서버 `reason`이다(2026-12-27 전에는 기획서의 "프론트 처리" 문구). 화면에서 직접 처리하는 코드는 호출 쪽 `handleError(r.error, {...})`의 표로 적는다(§4-5, 2026-10-31 전에는 `handleCodes`). 3회차(2026-10-15)에 백엔드 코드로 승인의 시작 후 코드(`OrderValidator.validCanApproveOrder` → `validTicketingTime` = `Event_400_6`)와 로그인·콜백의 401(JWT 필터)을 확인했다. 셀프 체크인의 `Event_400_5`는 백엔드 `V2CheckInDomainService.selfCheckIn` → `Event.validateNotOpenStatus()` → `EventNotOpenException`(`EVENT_NOT_OPEN`)에서 확인했다.

