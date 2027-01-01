---
name: staging-scenario
description: 스테이징(staging.dudoong.com)에서 테스트 회원(85~144번)을 돌려 가며 실제 백엔드로 전체 사이클(호스트 · 공연 · 티켓 만들기 → 등록 → 매니저 초대 → 무료 승인 · 체크인 → 두둥티켓 입금 확인 · 취소 · 환불 → 선물 · 반환 · 회수 → 알림 → 정리)을 화면 조작으로 돌리고 단계별 스크린샷 HTML 리포트를 만든다. ego-browser로 콘솔이 못 보는 것(카메라 QR · PC/모바일 모양 · 토스트 · 시트 · 카카오 공유)을 확인해 같은 리포트에 합친다. "스테이징 시나리오", "스테이징 전체 사이클", "실서버로 돌려 봐", "staging scenario", "회원 바꿔 가며 테스트", 스테이징 배포 뒤 회귀 확인에 쓴다.
---

# 스테이징 시나리오

가짜 백엔드(`pnpm qa` · `pnpm test:e2e`)가 아니라 **스테이징 실제 백엔드**에서, 어드민의 "이 회원으로 로그인"으로 테스트 회원을 바꿔 가며 사람처럼 화면을 누른다.
결과는 `qa/reports/staging/<시나리오>/latest/index.html`(qa 리포트 틀 그대로 — 단계 · 회원 · 결과 · 스크린샷 · 메모).

## 언제

- 스테이징 배포 뒤 "실서버에서 처음부터 끝까지 되나" 확인할 때(관제탑 · 세션 모두).
- 서버 응답 · 알림 · 다른 회원 화면에 반영되는 것처럼 가짜 백엔드가 흉내만 내는 흐름을 볼 때.
- 화면 하나만 볼 때는 쓰지 않는다 — `pnpm dev:mock` + ego-browser가 빠르다.

## 안전 규칙(어기지 않는다)

- **회원 번호는 85~144번만**(백엔드가 만든 가짜 회원). 그 밖은 실제 회원일 수 있다. `assertTestMember`(`staging/guard.ts`)가 막고, `asMember` · `--member` · `staging:ego` 모두 거친다.
- 대상은 `https://staging.dudoong.com`뿐(`assertStagingOrigin`). 운영 주소로 돌지 않는다.
- 비밀번호 · 토큰 · 쿠키 값을 로그 · 리포트 · 커밋 · 디스코드에 남기지 않는다. 리포트 스크린샷은 계좌번호 · 입금자명 · 예금주 · 10자리 넘는 숫자 줄 · 연락처를 가린다(`markSensitive` — 분홍 상자).
- `.auth/staging-admin.json`(어드민 세션)은 gitignore — **커밋 금지**. 어드민 비밀번호는 사람만 안다. Claude가 묻거나 저장하지 않는다.
- 어드민 세션 파일로는 **어드민 화면만** 연다. 메인 사이트를 그 세션으로 열면 토큰을 재발급하며 리프레시 토큰이 바뀐다(파일이 쓸모없어진다). 회원 세션은 매번 새 컨텍스트에서 "이 회원으로 로그인"으로 만든다 — 그 컨텍스트가 회원 쿠키로 바뀌고, 저장 파일은 그대로다.
- Backend · Deploy 저장소에 쓰지 않는다. 스테이징 켜기 · 배포는 관제탑 몫(`staging-deploy` 스킬).
- 만든 데이터 이름에는 `[E2E]` + 시각을 붙이고, 끝 단계에서 지울 수 있는 것은 지운다. 못 지운 것은 리포트 "남은 데이터"에 적힌다.

## 준비

1. **스테이징이 켜져 있어야 한다.** 매일 02:00 KST에 꺼진다. 꺼져 있으면 러너가 `스테이징 꺼짐 — /healthz 실패…` 한 줄을 남기고 멈춘다(종료 코드 4). 켜는 것은 관제탑(`staging-deploy`).
2. **어드민 세션(한 번, 6일쯤 간다)**

   ```bash
   pnpm staging:login           # 창이 뜬다 → 사람이 어드민 계정으로 카카오 로그인 → 자동 저장 · 사용자 목록 확인
   pnpm staging:login --check   # 저장된 세션만 확인(한 줄 성공/실패)
   ```

   - 어드민(`/internal-admin`)에는 자기 로그인 폼이 없다. 메인 사이트 쿠키(`accessToken` · `refreshToken`)를 쓴다 — 그래서 저장하는 것도 그 두 쿠키뿐(dudoong.com 도메인, 파일 0600).
   - 세션이 없으면 러너가 `로그인 필요 — \`pnpm staging:login\` 창에서 어드민 로그인해 주세요`를 찍고 멈춘다(종료 코드 3). 사람에게 이 한 줄을 그대로 전한다.
   - 403이면 어드민이 아니거나 어드민 IP 허용 목록에 막힌 것 — 그대로 보고한다(우회하지 않는다).
   - `--from-cdp <endpoint>`: 이미 로그인한 크롬(원격 디버깅 켬)에서 쿠키를 가져오는 길. 코드는 있지만 ego-browser는 쿠키 읽기를 막아(`Reading cookies is not allowed`) **ego로는 안 된다** — 창 로그인을 쓴다.

## 돌리기

```bash
pnpm staging:scenario                         # = full-cycle
pnpm staging:scenario full-cycle --open       # 끝나면 리포트 열기
pnpm staging:scenario full-cycle --member C=92,D=93   # 역할 회원 바꾸기(85~144, 서로 겹치면 안 됨)
pnpm staging:scenario full-cycle --headed     # 창을 보며
pnpm staging:scenario smoke                   # A 로그인 → 마이페이지 이름(1분)
pnpm staging:scenario all
pnpm staging:scenario full-cycle --keep       # 정리 단계를 미룸 — 살아 있는 데이터로 ego 확인할 때
pnpm staging:scenario cleanup                 # --keep이 남긴 공연을 A가 화면으로 취소(latest/run-data.json)
pnpm staging:scenario full-cycle --ego        # ego-browser 확인 결과(ego.json)만 지난 리포트에 합치기(아래)
```

- 역할 기본값은 `staging/members.ts`: **A=85(호스트 · 데스크톱 1280) · B=86(매니저 · 데스크톱) · C=90(관객 · 모바일 390) · D=91(관객 · 모바일)**.
- full-cycle 한 번에 5분쯤. 스테이징에 공연 1(취소됨) · 호스트 1 · B 매니저 멤버십 · C/D 주문 · 티켓 · 알림이 남는다(공연 취소는 되지만 등록 · 발급한 공연과 그 호스트는 지울 수 없다 — `HOST_400_22`).
- PR CI(`pr-gate`) · `pnpm test:e2e`(testDir `./e2e`) · `pnpm qa`는 이 시나리오를 집지 않는다(`staging/playwright.config.ts`만 `staging/scenarios/*.staging.ts`를 본다). `pnpm test`는 순수 함수 검사 `staging/guard.test.ts`만 돈다.

## 리포트 읽기

`qa/reports/staging/<이름>/latest/index.html` — 단계마다 **[역할·번호] 제목 · 통과/실패/건너뜀 · 스크린샷**.

- **건너뜀** = 앞 단계가 남겨야 할 값(`needs`)이 없어 못 한 단계. 원인은 그 앞의 실패 단계에 있다.
- **실패** 단계 오류 끝에 "이 단계의 API 실패 · 페이지 오류" 목록이 붙는다 — `→ 4xx/5xx`는 서버 응답, `실패(net::ERR_ABORTED)`는 **프론트 10초 타임아웃**(`REQUEST_TIMEOUT_MS`)에 끊긴 요청이다.
- 메모: 만든 데이터 번호 · 승인 걸린 시간 · 알림 종류 · "불러오지 못했어요"로 열려 [다시 시도]를 누른 화면 · 15초 뒤 다시 한 단계 · **5초 넘은 API 응답** · **화면이 부른 API 수(경로별)** · **남은 데이터(스테이징)**.
- `run-data.json`: 회원 번호와 만든 데이터 id만(토큰 없음).

## ego-browser 확인(콘솔이 판정 못 하는 것)

full-cycle 리포트 끝 `STG-1E` 체크리스트: ① C 티켓 QR 모바일 390 ② A QR 체크인 카메라 PC 1440 ③ A 예매자 관리 1440 · 390 ④ D 선물 받기 · 주문상세 시트 · 토스트 모바일 ⑤ C 카카오 공유.

**회원 세션 넣기(해 보고 된 방법)** — ego는 CDP 쿠키 **읽기는 막고 쓰기(`Network.setCookie`)는 허용**한다.

```bash
pnpm staging:ego C /tickets      # 헤드리스로 "이 회원으로 로그인" → 회원 쿠키를 ego에 넣고 그 화면을 연다(taskSpace "staging 회원 세션")
pnpm staging:ego 91 /orders      # 번호로도(85~144만)
pnpm staging:ego --logout        # 끝나면 반드시 — 서버 로그아웃 + 쿠키 · dd:session 지움
```

- 쿠키 값은 0600 임시 파일로만 넘기고 ego 스크립트가 읽자마자 지운다. 출력에 값이 나오지 않는다.
- **ego 프로필의 스테이징 로그인은 덮어써진다**(같은 쿠키 이름). 끝나고 `--logout`하면 ego는 스테이징에서 로그아웃된 상태다.
- `dd:session`(로그인 표시)은 프론트가 `/me` 성공 뒤 스스로 만든다 — 따로 넣지 않는다.
- 카메라는 ego가 권한을 묻는다 — 브라우저 권한 창은 사람이 누른다(`task.handOff()`).

순서: `full-cycle --keep` → `pnpm staging:ego …`로 항목 확인 → `pnpm staging:ego --logout` → `pnpm staging:scenario cleanup` → `ego.json` → `--ego`로 합치기.

- 화면 폭은 스크립트마다 `page.cdp("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true })` — **ego 스크립트가 끝나면 풀린다**(다음 스크립트 첫 줄에서 다시).
- 계좌 · 입금자명이 보이는 화면은 찍기 전에 `page.evaluate`로 값 칸에 `[data-ego-mask]`를 달고 `color: transparent; background: #ff00ff`(안쪽 요소까지 `*`)로 가린다 — 겉 요소만 칠하면 글자가 비친다.
- 카메라 권한 창이 뜨면 ego가 공간을 사람에게 넘긴다(`EGO_…permission prompt`) — 그 항목은 "사람 확인 필요"로 두고, 창을 닫아 줄 때까지 `--logout`도 막힌다.

확인한 결과는 지난 리포트 폴더에 `ego.json`으로 적고 합친다:

```json
[{ "title": "① …", "status": "passed", "note": "무엇을 봤는지", "image": "/절대경로/shot.png" }]
```

```bash
pnpm staging:scenario full-cycle --ego   # latest/ego.json을 읽어 STG-1E만 다시 쓰고 나머지 단계는 그대로 둔다(QA_MERGE_FROM)
```

`status`는 `passed` · `failed` · `skipped`. 결과가 없는 항목은 "아직 안 봄 — 확인하는 법"으로 건너뜀.

## 시나리오 쓰기

`staging/scenarios/<이름>.staging.ts` — `stagingScenario(id, 제목, { summary, basis }, async ({ member, step, note, leftover, data }) => …)`.

- `member('C')`: 처음 부를 때 로그인한 세션(`page` · `api(method, path, body)` · `no` · `name` · `email`). 실행 중 401로 끊겼으면 메모를 남기고 다시 로그인한다.
- `step('[C] 제목', { needs, shot, fullPage, retry }, body)`: 실패해도 다음으로 간다. `[C]`는 리포트에서 `[C·90]`이 된다.
  - `retry: true`는 **다시 해도 같은 단계**(화면 열기 · 확인 · 같은 값 저장)에만 — 요청이 끊겨(`ERR_ABORTED`) 실패하면 15초 뒤 한 번 더. 만들기 · 보내기에는 켜지 않는다(서버엔 이미 반영됐을 수 있다).
- **조작은 화면으로**(사용자 요청 2026-12-21): 버튼 · 시트 · 확인 창을 사람처럼 거친다. 파일은 `setInputFiles`, 주소는 카카오 우편번호 iframe(`postcode.map.kakao.com` 프레임의 `#region_name` → Enter → `.list_post .link_post`). `api()`는 확인용 읽기(알림 · 내 티켓 · 공연 상태)에만. 화면으로 못 하는 것(서버 · 어드민만)이 생기면 그 단계 제목에 이유를 적고 API로 둔다.
- 셀렉터는 `qa/scenarios/*.qa.ts`가 이미 찾아 둔 것을 먼저 본다(같은 화면이다).

## 함정

- **스테이징이 몇 분마다 10~30초 멈춘다**(2026-12-21 — 바깥 curl `GET /api/v2/events`로도 7~20초, 시나리오 없이도). 그 사이 프론트 요청은 10초에 끊겨 "불러오지 못했어요" · 변경 실패가 된다. `open()`이 [다시 시도]를 한 번 누르고, 조회 단계는 `retry`, 승인은 상세를 다시 읽는다. 그래도 실패하면 리포트의 "5초 넘은 API" · `ERR_ABORTED`를 보고 다시 돌린다.
- **변경이 끊겨도 서버엔 반영될 수 있다** — 초대 수락(HI-3) · 선물받기 · 호스트 만들기에서 봤다. 그 단계는 실패로 남기되 서버 상태를 읽어 뒤 단계를 잇는다. 다시 누르는 시나리오를 짜지 않는다(중복 생성).
- 하이드레이션 전에 입력하면 값이 React 상태에 안 들어간다 — `open()`(goto + networkidle) 뒤에 입력한다.
- 준비중 공연 저장은 **토스트** "저장했어요", 등록된 공연은 **확인 창**(`SavedNotice`).
- 입장 QR 층은 마지막으로 본 칸으로 다시 열린다 — `(n/m)`을 보고 넘긴다.
- 전체 페이지 캡처(`fullPage`)는 고정 헤더 · 시트가 밀려 가림 상자가 어긋난다. 시트가 있는 단계는 화면 크기로 찍고, 시트가 닫힌 뒤 찍는다.
- 회원으로 바꾸는 데 실패하면 시험 회원(85~144번)으로 바뀐 것이 확인될 때만 로그아웃한다(`closeMemberContext`, #824 — 전에는 어드민 세션이 지워졌다).
- 회원 세션은 사용자당 10개 상한 — 시나리오는 끝에 모두 로그아웃한다. 도중에 죽인 실행은 세션이 남는다.
- 02:00에 꺼지면 도는 중이던 실행은 모두 실패한다 — 리포트를 버리고 켜진 뒤 다시.
