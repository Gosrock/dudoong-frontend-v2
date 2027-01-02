# DuDoong-Front v2 문서

2026-10-15 기준(2026-10-25 Figma·백엔드 `432cce4`·v1 약관 문구 반영 — 개정 이력).

## 한 줄 요약

**Next 16 앱 하나(App Router, vanilla-extract)** 로 관객 화면과 호스팅 센터를 같이 만든다. 공개·공유 화면은 서버에서 조회해 렌더하고(캐시 없음), 로그인 뒤 조작 화면은 클라이언트에서 조회한다. 조회 정의(`queryOptions`)는 한 벌을 양쪽이 같이 쓴다. 백엔드 `/api/v2` 86개(처음 82개 + 은행 목록·공지 3개)는 이미 구현돼 있다.

## 문서

| 문서 | 내용 |
|---|---|
| [`progress.md`](./progress.md) | **진행 현황판** — 지금 진행 중인 작업(브랜치·PR), Phase별 L/V 상태와 디자인 근거(GUI / 작업 중 / 와이어 / 없음), 외부 조건 대기. 작업 시작·PR·머지 때마다 고친다(2026-10-31) |
| [`tech-decisions.md`](./tech-decisions.md) | 기술 결정(§0~§20), 검증·조사 기록(§21~§23·§26), 도구 세팅(§24), 배포 인프라(§25), 검토 기록(§27~§29), GUI 반영(§30 — 2026-10-15, 2026-10-25 갱신), P0 결과(§31), 테스트 환경 세팅(§32) |
| [`api-contract.md`](./api-contract.md) | 백엔드 `/api/v2` 규약·권한·상태·API 색인(86개), v1 인증 API, 알림 문구. 코드 대조 기준 `432cce4`(2026-10-25) |
| [`error-codes.md`](./error-codes.md) | 백엔드 에러 코드 203개(`24aa595` 자동 추출 200개 + 2026-10-25 `432cce4` 대조로 손으로 더한 `AUTH_401_2`·`Agreement_400_1`·`Notice_404_1`) |
| [`plan.md`](./plan.md) | 26개 Phase(2026-10-31 P9c 서비스 공지 추가, 남은 Phase는 로직 L / 뷰 V로 나눔 — §0), 선행 관계, API 배정. **진행 현황**은 개요 끝(2026-10-31: L은 전부 끝남 — P4s-L이 마지막, V는 전부 디자인 대기) |
| [`v1-additions.md`](./v1-additions.md) | 2026-10 v1 프론트 PR(서버 개발자 — 약관 개정·동의 기록·연락처 가림)에서 **요건만** 뽑아 v2 기준으로 정리 — 요건별 v2 위치·상태, 가져오지 않는 v1 구현, 출시 전에 닫을 것. 약관 전문은 [`legal/terms-2026-10-25.md`](./legal/terms-2026-10-25.md)·[`legal/privacy-2026-10-25.md`](./legal/privacy-2026-10-25.md) |
| [`legal-copy.md`](./legal-copy.md) | 약관 근거 화면 문구(2026-10-25 시행 약관 + 2026-11-07 시행 일부 개정) — v1 운영 원문, 조항, v2 Phase·위치, "약관 표시 의무 — v2 계획에 위치 없음(위험)" 표시, 승인 전 취소 안내 "B18 확정 문구"(백엔드 #897, 2026-11-07 시행 전에는 뺀다). 문구가 바뀌면 `agreementVersion`을 올린다 |
| [`gui-screens.md`](./gui-screens.md) | Figma "GUI 화면" 파일 — **화면별 구현 상태(§0, 2026-10-31 기준 Ready for dev 23개)**, 관객·호스팅 화면 목록과 라우트·Phase 대응, 데스크탑 대시보드, GUI와 서버가 다른 것의 요약(원본은 design-requests §3) |
| [`design-workflow.md`](./design-workflow.md) | **디자인 반영 규칙(디자인 → 코드)** — 근거 판정(Ready for dev → GUI / 아니면 와이어), `Design Sync` 이슈 처리 순서·닫는 규칙(`Closes #n`만), 커스텀 지양과 판단 표, `FIGMA-CUSTOM:` 주석·Figma 코멘트 형식, 완료 기준(QA 캡처 ↔ Figma 스크린샷), 상태표(2026-10-31) |
| [`design-system.md`](./design-system.md) | 디자인 시스템(토큰·그리드·폰트·아이콘)과 컴포넌트 구현 결정(Radix + vanilla-extract, 컴포넌트별 출처·props) |
| [`code-only-components.md`](./code-only-components.md) | 코드에만 있는 공용 컴포넌트(Figma 디자인 시스템에 없음) 목록 · Figma 디자인 시스템에 있는 것과 나눔 · 정정한 Figma 코멘트(2026-11-07). "DS 우선"의 DS는 Figma 디자인 시스템만 |
| [`ds-upload-2026-11-08.md`](./ds-upload-2026-11-08.md) | 2단계 — 코드 전용 컴포넌트 7개 + 제안 변형을 디자인 시스템 Figma 새 페이지로 올린 기록(페이지 · 세트 id · 변형 · 변수 · 남은 일, Pretendard 없음 제약) |
| [`design-requests.md`](./design-requests.md) | 디자인·기획 요청 — 화면이 없는 것, 기획 질문(41건), **프론트가 정한 것(핸드오프 원본, 30건)**, 해결된 것 |
| [`backend-questions.md`](./backend-questions.md) | 백엔드 질문(남은 것 B16 동의 강제 날짜 · B23~B27 — 2026-11-01 #905 답으로 B18 닫힘)과 지켜보는 변경 |
| [`deploy-plan.md`](./deploy-plan.md) | 프론트 이미지 빌드와 배포 흐름, Deploy 저장소 변경 목록 |
| [`cutover-runbook.md`](./cutover-runbook.md) | **컷오버 · 롤백 런북**(P15, 2026-11-01) — 스테이징 → 운영 순서, 프리즈 윈도우 조건, go/no-go, Deploy 저장소에 붙일 diff(파일별), 롤백 단계 · 기준 · 시간, 리허설 체크리스트, 버전 태그 올리는 법, 컷오버 뒤 검색 등록 · 실측. 단계는 전부 사람이 한다 |
| [`backend-handoff-2026-11-01.md`](./backend-handoff-2026-11-01.md) | **서버(백엔드 · 운영) 전달 문서**(2026-11-01) — 출시를 막는 것(동의 강제 시점 · 스테이징 D2 · 컷오버/롤백), 출시 전 답(B18 문구 · 티켓탭 공지 바 서버 값 · 쿠키 · Void 본문), nginx · 인프라 설정, 작은 서버 이슈 · 제안. 원본은 backend-questions · cutover-runbook |
| [`claude-decisions-2026-11-01.md`](./claude-decisions-2026-11-01.md) | 관제탑 자율 진행(2026-10-31 ~ 11-01) 동안 Claude가 정한 것 모음 — 운영 순서 · DS · Phase별 V · P14/P15, 확인을 권하는 것(⚠) |
| [`staging-deploy-plan.md`](./staging-deploy-plan.md) | 로컬에서 명령 하나로 스테이징에 배포하는 계획(미구현) — Deploy 저장소 변경, `pnpm deploy:staging` 스크립트, 준비물 |
| [`analytics-events.md`](./analytics-events.md) | **GA4 이벤트 · 전환**(2027-01-01, 이슈 #840) — 이벤트 표(언제 · 매개변수 · 보내는 곳 · 전환), 깔때기, 보내지 않는 것, 더하는 법, GA 관리 화면에 부탁할 설정 |
| [`directory-structure.md`](./directory-structure.md) | 폴더, 라우트, 계층 규칙 |
| [`storyboard.md`](./storyboard.md) | 화면 흐름 + 호출 API + Phase |
| [`patterns.md`](./patterns.md) | 구현 패턴(§1~§10 공통, §11~§23 화면, §24 화면별 에러 처리) |
| [`pattern-audit-2026-11-02.md`](./pattern-audit-2026-11-02.md) | 코드 패턴 점검(2026-11-02) — **채택 결정**(확인 창 계약 · es-toolkit · 폼 방식) · ①② 결과(만든 공용 부품) · 리포트 원문(제안 A1~A46 · 문서 D1~D12 · 하지 않을 것 · 묶음 ①~⑥). 묶음 ③~⑥ 세션의 근거 |
| [`ready-audit-2026-12-06-a.md`](./ready-audit-2026-12-06-a.md) | **Ready for dev 전수조사 A**(2026-12-06, GUI 판 `2429848633220510407`) — 관객 · 호스트 홈 · 기본/상세 정보 · 대시보드 Ready 210장을 앱 화면과 같은 폭으로 대조한 판정 표(같음 84 · 작음 90 · 큼 19 · 의도 16 · 서버 1), 여러 화면에 걸친 원인(PC 간격 토큰 · DS 12-06 round Primary 보라 · PC 상단 바 벨 · #415), **작업 목록 18줄**(관제탑이 구현 세션을 띄우는 표), Q271~Q280 · B77 · B78 |
| [`staging-audit-2026-12-11-a.md`](./staging-audit-2026-12-11-a.md) | **스테이징 전수조사 A**(2026-12-11, main `50013c2` · GUI 판 `2431579444368655582`, **비로그인**) — 관객 · 호스트 홈 · 공연준비 홈 · 기본/상세 정보 · 대시보드 Ready 221장 중 공개 화면 31장을 스테이징 실화면과 같은 폭으로 대조(같음 18 · 작음 6 · 실데이터+작음 1 · 의도 3 · 판단 불가 5), 로그인 필요 188장은 "로그인 없음 — 다시 조사". mock과 다름(섹션 본문 16 · 호스트 공연 정렬/공연종료 · 태그), **작업 목록 4줄**(`stg-fix-*` 3 + `stg-audit-a-rerun`), Q291~Q294 · B85~B88 |
| [`ready-audit-2026-12-12-a.md`](./ready-audit-2026-12-12-a.md) | **Ready 전수조사 다시 A**(2026-12-12, main `617f21c` · GUI 판 `2431579444368655582`, dev:mock) — 관객 · 호스트 홈 · 공연준비 홈 · 기본/상세 정보 · 대시보드 Ready 221장을 같은 폭 · 같은 상태로 다시 대조(같음 149 · 작음 7 · 의도 64 · 서버 1 / 고침 확인 96 · 아직 다름 7 · 새로 다름 10), **작업 목록 4줄**(`rf2-*`), Q295 · Q296 |
| [`ready-audit-2026-12-06-b.md`](./ready-audit-2026-12-06-b.md) | **Ready for dev 전수조사 B**(2026-12-06, GUI 판 `2429848633220510407`) — 티켓관리 63 · 예매자관리 44 · QR체크인 104 = 211 프레임 전부 실제 화면 대조(같음 83 · 작음 109 · 의도 17 · 서버 2, 큼 · 미구현 0) · **작업 목록 6줄**(`ready-fix-*`) · 디자이너 확인 Q281~Q290 |
| [`ready-audit-2026-12-12-b.md`](./ready-audit-2026-12-12-b.md) | **Ready 전수조사 다시 B**(2026-12-12, GUI 판 `2431579444368655582`) — 티켓관리 63 · 예매자관리 44 · QR체크인 104 = 211 프레임을 지금 main 코드(dev:mock)와 다시 대조(같음 142 · 작음 17 · 의도 48 · 서버 2 · 판단 불가 2, 12-06 대비 고침 확인 89 · 아직 2 · 새로 17) · 작업 1줄 · Q301 · Q302 |
| [`staging-audit-2026-12-11-b.md`](./staging-audit-2026-12-11-b.md) | **스테이징 전수조사 B**(2026-12-11, staging `50013c2` · GUI 판 `2431579444368655582`) — 티켓관리 63 · 예매자관리 44 · QR체크인 104 = 211. **스테이징 로그인이 없어 전부 판단 불가**(로그인 없음 110 · 스테이징에서 못 만듦 101, 12-06 mock 판정 옮김) · 작업 `stg-audit-b-rerun` 1줄 · 새 Q · B 없음 |
| [`code-audit-2026-12-24.md`](./code-audit-2026-12-24.md) | **코드 전수 리뷰**(2026-12-24, main `65c69c5`) — 8개 영역 지적 77 · 신뢰도 70 이상 59(높음 5 · 중간 25 · 낮음 29), 재현 · 고치는 방향, 반복 패턴 6, 고치기 묶음 4. 코드 안 고침 |
| [`security-audit-2026-12-24.md`](./security-audit-2026-12-24.md) | **보안 전수 검토**(2026-12-24, main `65c69c5`) — 심각도별 표(높음 0 · 중간 1 · 낮음 14 · 정보 16), 12-23 점검 · Backend #1068과 겹침, CSP 강제 전환 준비도, 프론트 고치기 묶음 8, 백엔드 · 인프라 이슈 초안. 코드 안 고침 |
| [`heatmap.md`](./heatmap.md) | **히트맵(PostHog)**(2027-01-02, Backend 이슈 #1200) — 코드는 있고 꺼져 있다. 시험 결과, 보내는 값 전부, 백엔드에 알릴 내용 초안, 켜는 순서 |
| [`heatmap-clarity.md`](./heatmap-clarity.md) | 히트맵 조사 기록(2027-01-01) — Microsoft Clarity를 쓰지 않는 이유, 다른 도구 비교 |
| [`figma-audit-2026-11-07-hosting.md`](./figma-audit-2026-11-07-hosting.md) | **Figma 전수조사 ② 호스팅**(2026-11-07, GUI 판 2026-11-03) — 맡은 8페이지 최상위 노드 전부의 판정 표(Ready 111 · 근거 아님), 고친 것 ⑩ · 작업 줄 후보 ⑧(DS 6) · 디자이너 확인 Q140~Q147 |
| [`figma-deviations-2026-11-07.md`](./figma-deviations-2026-11-07.md) | **Figma와 다르게 만든 곳 전수 정리**(2026-11-07, 사용자 지시 ① — GUI 판 `2419089267708529753` · Ready 139) — 코멘트 149 · `FIGMA-CUSTOM` 49 · `src/ui` 55를 한 줄 = 한 차이로 판정(맞춤 53 · 유지 29 · 디자인 없음 18 · 확인 필요 18 · 진행 중 11), R1(DS 대체 7줄 — 사용자 결정 화면대로), 작업 줄 `fm-*` 4개, 2단계(디자인 시스템 올리기) 후보 · DS 파일 규칙 |
| [`figma-structure.md`](./figma-structure.md) | Figma 관측 캐시 |
| [`figma-audit-2026-11-07-audience.md`](./figma-audit-2026-11-07-audience.md) | Figma 전수조사 ① 관객 · 디자인 시스템(2026-11-07, GUI 판 `2417503630213468518`) — 맡은 9페이지 프레임별 판정(같음 · 고침 · 의도된 차이 · 참고), DS 파일 변수 · 컴포넌트 대조, 고친 것 · 작업 줄 후보 · Q130~Q132 · B50 |
| [`implementation-log.md`](./implementation-log.md) | Phase별 구현 기록 |

**디자인 변경 트래킹**: [`../../tools/figma-plugin/README.md`](../../tools/figma-plugin/README.md) — 디자이너가 Figma 플러그인으로 프레임별 변경을 GitHub 이슈(`Design Sync` 라벨, 본문에 `node-id` 링크·노드 번호)로 남긴다. Figma를 전수조사하기 전에 열린 `Design Sync` 이슈부터 본다(2026-10-31).

**스킬**: [`../skills/qa-scenario/SKILL.md`](../skills/qa-scenario/SKILL.md) — 피처의 QA 시나리오를 이 문서들(plan 완료 기준, storyboard, gui-screens, api-contract, patterns §24)로 쓰고 `pnpm qa <feature>`로 실행해 단계별 캡처 HTML 리포트를 만든다(tech-decisions §10).

**스킬**: [`../skills/staging-scenario/SKILL.md`](../skills/staging-scenario/SKILL.md) — **스테이징 실제 백엔드** 전체 사이클(사용자 요청 2026-12-21): 어드민 세션(`pnpm staging:login`) → "이 회원으로 로그인"으로 테스트 회원(85~144번만) A · B · C · D를 바꿔 가며 화면 조작 → `qa/reports/staging/<이름>/latest/index.html`. ego-browser 회원 세션 `pnpm staging:ego`.

**스킬**: [`../skills/main-phase/SKILL.md`](../skills/main-phase/SKILL.md) — main 관제탑 루프: `progress.md` "다음 순서"·열린 `Design Sync` 이슈로 다음 작업 고르기(이슈 먼저) → 프롬프트 틀(`prompt-v.md`·`prompt-issue.md`) → `task-kickoff`로 Orca 오프로드 → PR 검토·머지(매번 확인) → 그룹 끝 전체 회귀(2026-11-01).

**스킬**: [`../skills/gui-implement/SKILL.md`](../skills/gui-implement/SKILL.md) — 화면(V) 구현·디자인 이슈 반영 절차: 열린 `Design Sync` 이슈 → 근거 판정(`figma_nodes.py ready`) → 노드 → DS 매핑 표(`figma_nodes.py map`, DS 파일 컴포넌트 key 대조) · 디자인 시스템 변경(`ds_diff.py` 버전 비교 → `design-system.md` §8) → 구현 → 주석·코멘트 → QA 캡처와 Figma 비교(`figma_nodes.py shot`) → `gui-screens.md` §0 갱신·`Closes #n`([`design-workflow.md`](./design-workflow.md)). 반대 방향(개발이 정한 것 → 디자이너)은 [`../skills/figma-dev-sync/SKILL.md`](../skills/figma-dev-sync/SKILL.md).

**스킬**: [`../skills/design-context/SKILL.md`](../skills/design-context/SKILL.md) — **디자이너용 Q&A**(읽기 전용, 2026-11-07): 디자이너가 Claude Code에서 묻는 것에 디스코드 #프론트 스레드(`discord_read.py`) · Figma 코멘트 · 개발 싱크 카드 · Ready(`figma_read.py`) · 이 문서들 · 프론트/백엔드 코드를 찾아 출처와 확정/잠정 표시를 붙여 답한다. 답이 없거나 결정이 필요하면 확인 뒤 질문 이슈(프론트 `Design: 질문` · 백엔드 `design` 라벨). 디자이너 준비는 [`README.md`](../skills/design-context/README.md).

## 충돌할 때 우선순위

1. **Swagger** — 필드 이름·타입
2. **백엔드 통합 기획서(2026-10-10)** → `api-contract.md` — 규칙·상태·권한
3. `tech-decisions.md` · `plan.md` — FE 결정
4. `figma-structure.md` — 화면 관측. 해석이 백엔드와 다르면 백엔드가 맞다

Next 동작은 설치된 버전의 문서(`node_modules/next/dist/docs/`)로 확인한다. 백엔드 API 안내서(2026-10-09)는 #755 이름 변경 이전 문서라 경로·필드명에 쓰지 않는다.

## 개정 이력

| 날짜 | 내용 |
|---|---|
| 2026-08~09 | FE 설계 원본(모노레포, Next 앱 2개, Pages Router, emotion) |
| 2026-10-11 | 백엔드 v2 문서 반영 — 계약 확정, PG·쿠폰·Q&A 등 범위 제외, 관심 호스트·아카이빙·셀프 체크인 추가 |
| 2026-10-12 | 구조 변경 — 단일 Next 앱, App Router(Cache Components 켬, 서버 캐시 없음), vanilla-extract, `/` = 공연홈, 호스팅 센터는 `/hosting`, 호스트 홈은 관객 쪽 화면 하나. 조회 정의 공유(`queryOptions` + `<Prefetch>`), `api` 객체. 스파이크·백엔드 코드·배포 저장소로 미확정 항목 대부분 해소 |
| 2026-10-14 | 검토 1회차 반영 — 요구사항 대조(기획서 F1~F11·API 82개), Figma 이미지·정책·백엔드 코드 대조, 아키텍처 검토. 장소 좌표 입력, 401 처리 규칙, 사용자별 값 쿼리 분리, 주문 완료 라우트, Phase 선행·완료 기준 보강 |
| 2026-10-15 | 검토 2회차 반영 — 세션 상실 규칙(재발급 401·403만, 위치별 이동, `dd:hadSession` 플래그), `authApi` 401 가로채기 없음, 환경변수 검증 단순화, 에러 표 보강, 공연 등록 뒤 처리, 옵션 형식 읽기 전용, `?order=` 열기·닫기, Phase 선행·검증 소유 정리, `SameSite` 확인을 P4b 로컬 재현 + P15 리허설로 |
| 2026-10-15 | 검토 3회차 반영 — 인증 상태 정리(세션 플래그를 로그인마다 새 값인 `dd:session` 하나로, 플래그 없으면 모든 401에 재발급 안 함, GM-1 결과 셋과 게이트 오류 화면, 낡은 액세스 쿠키로 재발급이 401일 때 한 번 더, 탭 사이 `storage` 감시, `SessionLostError`), HTML 502 처리, `handleCodes` 헬퍼, `<Prefetch infiniteQueries>` 제거, `?order=` 열기·닫기 모두 `replace`, 선물 때문에 막힌 취소 안내 조건 축소, 호스팅 센터 게이트, 스테이징 첫 배포를 P4b로, 완료 기준 보강(토스 실기기, 환불 계좌 입력, 승인 후 취소, 프로필 이미지 등) |
| 2026-10-15 | GUI 화면 파일 반영 — 관객·호스팅 화면 목록(`gui-screens.md`), 호스팅 데스크탑 대시보드(사이드바 3단), GUI와 서버가 다른 것의 프론트 보정 목록 |
| 2026-10-17 | 테스트 환경 — Vitest 유닛·컴포넌트 통합(`renderWithProviders`), 스토리 테스트, Playwright e2e·QA 시나리오(빌드한 앱 + 가짜 nginx/백엔드, PR 게이트 밖), `qa-scenario` 스킬, agent-browser는 실제 환경 확인용(tech-decisions §10·§32) |
| 2026-10-21 | P4s(레이아웃 셸) 신설 — 관객·호스팅 셸을 P5a·P10a에서 빼서 P4a 뒤·P4b 앞에 둔다(화면 작업 전에 레이아웃을 먼저 잡는다). 오버레이는 뒤로가기로 닫는다(P2) |
| 2026-10-21 | 로직 먼저 — 디자인이 끝나지 않아 남은 18개 Phase(P4s, P4b, P5a~P13b)를 L(로직: API·도메인 규칙·화면 상태 훅·라우트 로직)과 V(뷰)로 나누고 L만 먼저 진행한다. 훅·규칙은 `features/<track>/<feature>/model/`, 테스트 방식과 L/V 선행은 plan §0·§2·§5 |
| 2026-10-25 | Figma 갱신 반영 — GUI "Ready for dev" 판의 호스팅 PC 셸(전역 상단 바 `Top bar_Host` + 공연 스코프 사이드바 268 + 등록 후 대시보드만 우측 일정 패널)과 반응형 스펙(호스팅 1133 / 1280 / 1440, 1133~1279도 3단)을 채택. 관객은 1024 유지(관객도 1133인지 Q38). 와이어프레임만 근거인 동작 변경([주문취소] = 호스트 연락처 시트, 예매자 관리 6탭, 판매 중단 딤드 등)은 계획을 바꾸지 않고 design-requests Q31~Q40·backend-questions B10·B11 후보로. 화면 문구 "호스팅 센터" → "공연준비"(라우트 `/hosting` 그대로) |
| 2026-10-25 | 백엔드 변경 반영(`24aa595` → `432cce4`, PR 32개 + 열린 #839) — 인증(#792 낡은 쿠키 익명 통과, #793 로그아웃 항상 200, #807 기기별 세션, #808 `AUTH_401_2`), 공개 연락처·GUEST 구매자 마스킹(#846 — 연락처 대응 A안 구현), 동의 기록 필드(#840·#850), `bankCode`·은행 목록(#804·#813), `openedAt`(#802), 알림 17종(#810), 공지 API(#832 — Phase 미정), 선물 `cancelReason=ADMIN`(#826). 백엔드 Develop 기획서(2026-10-25)와 v1 프론트 운영 문구(약관 개정)를 반영해 [`legal-copy.md`](./legal-copy.md)를 새로 두었다. **v1 운영과 v2 계획이 다르면 v2 계획이 정본**(사용자 결정). B1·B3·B4·B6 해결, B12~B19 추가 |
| 2026-10-31 | 사용자 결정 반영 — **관객·호스팅 모두 1024px부터 PC**(Q38 닫힘. 호스팅 GUI 스펙의 1133 경계 대신 1024, 1024~1132는 GUI가 1133에서 그린 레이아웃. 코드 `breakpoints.ts` `desktop: 1024` 그대로), 예매자 관리 주문 상태 5탭 + 환불 탭은 계획대로이고 "전체"(`status=ALL`)에 결제 실패 주문 포함(Q32 닫힘), 은행은 서버 목록 선택으로 확정(디자이너에게 수정 요청 전달), plan·storyboard 본문의 옛 호스팅 GUI 노드 id를 새 id로(gui-screens §2 대응표) |
| 2026-10-31 | v1 신규 요건 정리 — [`v1-additions.md`](./v1-additions.md)(요건만, v1 화면·구현은 가져오지 않음)와 약관 전문 `legal/`. 10-25 조사 뒤 v1에 들어온 #379(약관 제19조② 승인 전 취소 제외)·#382(처리방침 GA 14개월)·#378(nginx `/_next/image` 차단) 반영. v2 `public/term.html`·`privacy.html`은 #379·#382가 빠진 상태(교체 할 일) |
| 2026-10-31 | 백엔드 답변 반영(백엔드 2.5.1 `78b1b6e7` — #887·#888, 운영·스테이징 배포) — 토큰 수명 6일(B2, Safari 영향 없음), 운영 값(B7), GM-1·PM-2 `marketingAgree` 값 지정(B17 — v1 반전 API 안 씀, L 훅 준비), T-2·GG-7a 읽음 처리 동기화(B9), GR-1·GR-2 `orderMethod`로 두둥 판정(B19), 승인 전 취소 호스트 메일 문구(B13), KOE010 코드(B8), Swagger·README(B16), ECR(B15). 남은 질문 B8 콘솔·B16·B18·B21·B22 |
| 2026-10-31 | 백엔드 최종 답변 반영(백엔드 2.5.2 `cb53bfaa` — #894·#895·#896, 운영·스테이징 배포) — GP-5 판매 중단 티켓 포함 `isSuspended`(Q33·B11 — 딤드로 결정, L 상태 `SUSPENDED`), 가입 전화번호 서버 검사 `USER_400_2` → 칸 오류 "전화번호를 확인해 주세요"(B22), 재발급·로그아웃 인증 전용 IP 버킷 분당 600(B21 — 코드 변경 없음), 카카오 콘솔 동의 항목·콜백(B8 — 이름은 카카오에서 안 와 서버가 닉네임으로 채움, 가입 폼에서 받는 방식 유지). 남은 백엔드 질문 B16·B18 |
| 2026-10-31 | 이용약관 일부 개정 반영(v1 Front #385 — **머지 전 PR**, head `706b561`, 백엔드 이슈 #897) — 제27조③ 두둥 승인 전 앱 취소 허용, 제29조③1호·제19조② 괄호에 승인 전 취소, 부칙 제1조② **2026-11-07 시행**. v2 `public/term.html`을 그 파일로(PR 이전 본 `eee59f1`과 v2 파일이 바이트 단위로 같음을 확인), `legal/terms-2026-10-25.md` "시행 뒤 고친 것"에 행, e2e가 부칙 시행일 문장도 본다. `agreementVersion` `'2026-10'` → `'2026-11'`(사용자 결정). B18은 "약관 해결 / v2 안내 문구 확정 대기"로 좁힘(사용자 결정) — v1 PR이 화면 문구를 고치지 않아 legal-copy에 "B18 잠정안"(확정 아님) |
| 2026-10-31 | 디자인 반영 규칙 — [`design-workflow.md`](./design-workflow.md) 신설(사용자·디자이너 합의 프로세스 + 사용자 승인 보완안 6개 + 구현 원칙): Ready for dev 노드만 GUI 근거, 나머지는 와이어 수준(부채로 상태표에 남김), `Design Sync` 이슈는 시작·PR 직전 확인하고 `Design: 디자인 시스템` 먼저, 반영 PR의 `Closes #n`으로만 닫음, **커스텀 지양**(Figma가 커스텀이지만 DS로 되면 DS + `FIGMA-CUSTOM:` 주석 + Figma 코멘트), GUI 화면 완료는 QA 캡처 ↔ Figma 스크린샷 비교. 스킬 `gui-implement`(+ 읽기 전용 `figma_nodes.py`). `gui-screens.md` §0 baseline — Ready for dev 23개(GUI 2026-10-31T13:11Z 판), 열린 Design Sync 이슈 0, 모든 화면 미구현 |
| 2026-10-31 | 디자인 시스템 최신화 — DS 파일 지금 판(`2416497620013456256`)을 10-25T09:12Z 판과 비교해 [`design-system.md`](./design-system.md) 갱신(새 §8 변경 반영 기록 + 코드 반영 거리): `interaction/disabled` Neutral 200, 새 변수 `Background/normal 3`·`dimmed`(85%), 새 범용 칩 `tag_v2`, 칩 모서리 8, dropdown item 36h, Tabs 데스크탑 48 통일, Top app bar 슬롯 40·패딩 8, 아이콘 11변형 + `lightbulb`. 머리에 **동기화 기준 버전**을 두고, 디자인 시스템 변경은 `Design: 디자인 시스템` 이슈 + 버전 비교(`ds_diff.py`)로 계속 반영한다. 스킬 `gui-implement` 검토 반영(선행 확인, DS 변경 절차, DS override 분류, `ready --contains`, PR 직전 재비교, 코멘트는 사용자 확인 뒤, `test:stories`) |
| 2026-11-01 | **P4s-V 레이아웃 셸** — V 레인 첫 번째, 스킬 `gui-implement` 첫 적용. 호스팅 PC `Top bar_Host`(GUI Ready) · 3단 틀, 관객·호스팅 모바일 헤더 + 햄버거 드로어 · 관객 PC 상단 바(와이어), 셸 안 404·에러. 새 `src/ui` `TopBar`·`AccountMenu`(DS `My`)·`Drawer`. 빌드에서만 보호 화면이 게이트에서 멈추던 문제(셸이 GM-1을 먼저 받아 게이트 하이드레이션이 어긋남)를 `LoginGate` 하이드레이션 중 스켈레톤으로 고침(implementation-log P4s-V). 스킬 `gui-implement`에 "단계마다 — ego-browser로 실제 화면 ↔ Figma, 추론 점검"과 "디자인 없음 Figma 코멘트"(사용자 지시). Q17 닫힘, Q54 추가 |
| 2026-11-01 | 백엔드 #905 답 반영(백엔드 2.5.3 운영 · 2.5.4 스테이징만) — B18 확정 문구(legal-copy, 11-07 시행 전에는 ⑤ 숨김), B16 동의 강제(환경별 · v2만 기록 모드 없음), T-3 `refusedOrderUuids` · 티켓탭 공지 바 거절 · 공연 중(Q55), `Void` 래퍼, 섹션 기본 제목 '공연소개', 런북 "정해진 것"(스테이징 v2 끝 · `/hosting` 해외 차단 · ruleset · 보안 헤더 · S3 호스트), handoff "답 받음" |

## 원본 위치

저장소에 넣지 않은 원본이다. 필드 단위 명세가 필요하면 여기서 찾는다.

- 백엔드 통합 기획서: `~/Downloads/두둥-v2-통합-기획서/index.html` (+ `figma/*.jpg` 와이어프레임 62장), 인쇄본 `~/Downloads/두둥 v2 통합 기획서.pdf`
- 백엔드 API 안내서: `~/Downloads/두둥-v2-API-안내서.html`
- FE 설계 원본 7종: `~/Downloads/dudoong-v2-docs/`
- Figma: "GUI 화면" fileKey `1Cn4WOu6TDaSajbFIuH6fO`([`gui-screens.md`](./gui-screens.md)), 와이어프레임 V0.9 최신 fileKey `FUQb8ldGBp3uYUuXPV5FDC`(옛 `YQzHNU46AMT4iXlKuM4LnH`와 노드 번호가 같다 — [`figma-structure.md`](./figma-structure.md))
- v1 코드: `~/Desktop/repos/DuDoong-Front` (읽기 전용 참고)
- 배포 인프라: `https://github.com/Gosrock/DuDoong-Deploy` (docker-compose, nginx 설정)
- 백엔드 코드: `https://github.com/Gosrock/DuDoong-Backend` `dev` 브랜치. v2는 `DuDoong-Api/src/main/kotlin/band/gosrock/api/v2/`, 규약 원문은 그 폴더의 `README.md`

## 범위

**제외** — 백엔드 v2에 API가 없다: PG 결제, 쿠폰, 공연 Q&A, 관객 공연 상세의 지도 위젯, 슬랙 웹훅, 제휴, 호스트 삭제, 멤버 초대 수락 대기, 푸시·알림톡. (공연 D-1·1시간 전 알림은 2026-10-25 백엔드 #810으로 **앱 내 알림이 생겨** 제외에서 뺐다 — P9b.)

**서비스 공지 게시판·상단 배너**(백엔드 #832, 우선순위 높음으로 전달됨)는 2026-10-31 사용자 결정으로 **P9c**(공통 — 관객·호스팅)가 됐다(plan P9c, design-requests Q44). **미정** — 마이페이지 마케팅 수신 토글(v1 운영에 있음): 화면에 넣을지 사용자 결정 대기(plan P9). API는 2026-10-31 백엔드 #888로 생겼고(GM-1·PM-2 `marketingAgree`, B17) L 훅 `useMarketingSetting`은 준비해 두었다.

호스팅 기본 정보의 **주소 검색 → 좌표 변환은 범위 안이다**. 서버가 위도·경도를 필수로 받아 이것 없이는 공연을 등록할 수 없다(P11, Daum 우편번호 + 카카오 Geocoder).

**Google Analytics는 넣었다**(사용자 결정 2027-01-01, 이슈 #840 — tech-decisions §13 "GA4"). **개발이 끝난 뒤 넣는다**(2026-10-31 사용자 결정 — 사용자가 직접): 카카오 애드핏 광고. 처리방침 5장(국외 이전 — GA)·9장(쿠키·행태정보 — GA·애드핏)이 이미 적고 있어 그대로 맞춘다(plan P14, [`v1-additions.md`](./v1-additions.md) L-3). 그 전까지 Phase에는 넣지 않는다.

**이전 계획에 없다가 추가된 것**: 호스트 홈·관심 호스트(P5c, P9), 관람 공연 아카이빙(P9), 관객 셀프 체크인(P8c), 환불 계좌 입력·수정과 환불 완료(P9, P13a), 프로필 편집(P9), 판매 중단·재개(P12), 선물 반환과 "선물 완료" 상세(P8b).

## 미확정

2026-10-15 기준(검토 3회차 반영). 스파이크, 백엔드 코드, 배포 저장소로 풀 수 있는 것은 풀었다. 풀린 내용은 [`tech-decisions.md`](./tech-decisions.md) §22(조사)·§23(백엔드 코드)·§25(배포 인프라)에 있다.

### 물어야 하는 것

- **백엔드 질문 — 답 못 받은 것만(B16 동의 강제 날짜 — #898, B23~B27 스테이징 QA 제안)과 지켜보는 항목** — 2026-11-01 #905 답으로 B18(확정 문구)과 B16 참고 항목이 닫혔다 — — 2026-10-31 백엔드 2.5.1 답변으로 B2·B7·B9·B13·B15·B17·B19, 2.5.2 최종 답변으로 B8·B11·B21·B22가 닫혔다 → [`backend-questions.md`](./backend-questions.md)
- **기획 질문 — 답 못 받은 것만 41건 + 문구 정정 요청** → [`design-requests.md`](./design-requests.md) §2
- **약관 표시 의무 — v2 계획에 위치 없음(위험)** 목록 → [`legal-copy.md`](./legal-copy.md) (공연 상세 중개자 고지·판매정보 굵은 문단, 첫 화면 중개자 고지, 체크아웃 호스트 제공 동의·중개자 문장·두둥 입금 전 고지, 가입 만 14세, 두둥티켓 개설 환불 의무 동의)

### 실제 환경에서 확인할 것

| 항목 | 필요한 것 | Phase |
|---|---|---|
| 외부 링크로 보호 화면에 들어올 때의 쿠키 동작(`SameSite=Strict`)과 카카오 로그인 복귀 | 로컬에서 응답 쿠키를 `Strict`로 바꿔 재현(스테이징은 `Lax`라 대신하지 못한다). 운영은 컷오버 리허설에서 | P4b, P15 |
| 카카오 스크랩 서버의 현재 UA와 미리보기 | 카카오 공유 디버거 + 공개 URL(P4b의 스테이징 첫 배포 뒤) | P5b |
| 토스 송금 링크(`supertoss://send?…`)가 버튼 · 주문 직후 자동으로 열리는지, 은행 · 계좌 · 금액이 채워지는지(추정 은행 6개 — tech-decisions §22), PC QR이 기본 카메라로 열리는지, 카카오톡 인앱 · 토스 없는 기기에서 막히지 않는지 | 토스 앱이 깔린 iPhone · 안드로이드 | P7(QA CHK-7) |
| 카카오톡 인앱 브라우저(iOS WKWebView · Android WebView)에서 Web Locks 동작과 `localStorage` 유지(세션 플래그) | 실기기. Web Locks가 없으면 대체 경로로 동작하는지 | P4b |
| v1 본문 실데이터가 `marked`로 제대로 렌더되는지 | 백엔드 데이터 샘플 | P5b |
| 실제로 들어오는 v1 경로 | nginx 접근 로그(CloudWatch) | P15 |
| 배포 관련 11건(0~10번 — 이미지 크기·메모리, 카카오 JS 키가 환경별로 같은지, 레지스트리 — 2026-10-29 ECR로 결정, Deploy 권한 B15는 2026-10-31 처리 — 저장소 `dudoong-front`, 역할 `dudoong-github-ecr-front-v2`(main·`v*`만) 등) | [`deploy-plan.md`](./deploy-plan.md) §9 | P0, P4b |

### 디자인 대기

화면이 없는 것과 Figma·서버 차이를 [`design-requests.md`](./design-requests.md)로 옮겼다.

### 지켜볼 것

백엔드 변경(#758 남은 L-1·L-3, #763, #776, 열린 PR #839, 동의 강제 전환, 기본안)은 [`backend-questions.md`](./backend-questions.md)에 있다. 프론트 쪽:

- vanilla-extract의 Turbopack 연결이 `unstable_` 옵션이다
- 카카오 크롤러 인식이 User-Agent 문자열에 의존한다

### 구현하면서 정할 것

라우트 경로는 [`tech-decisions.md`](./tech-decisions.md) §3과 [`directory-structure.md`](./directory-structure.md)에 정리돼 있다(2026-10-12 검토). 주문 완료 화면은 `/orders/[orderUuid]?created=1`로 정했다(P7). 쿼리 기본 옵션은 tech-decisions §4에 정했다. 날짜·토스트·파일 선택·캐러셀을 라이브러리로 할지, `commitlint` 도입 여부는 해당 Phase에서 정한다.
