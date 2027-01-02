# 히트맵 — PostHog

2027-01-02. 백엔드 답(Backend 이슈 #1200)으로 정했다: 선물 주소 · 호스트 초대 주소 · 주문번호는 모두 가린다, Clarity는 경로를 못 가리니 PostHog를 먼저 시험한다, **처리방침을 시행하기 전에는 켜지 않는다.** Clarity 조사와 다른 도구 비교는 [`heatmap-clarity.md`](./heatmap-clarity.md).

## 1. 지금 상태

- **코드는 들어갔고 꺼져 있다.** `NEXT_PUBLIC_POSTHOG_KEY`가 없으면 아무것도 부르지 않는다. 넣어도 `dudoong.com`에서만 켜진다.
- 진짜 posthog-js 1.469.0으로 시험했다. 세 값(선물 토큰 · 호스트 초대 토큰 · 주문 UUID)은 **하나도 나가지 않았다**(§2).
- 남은 일: 백엔드에 §5를 알리기 → 처리방침 시행 → 계정과 키(§6). 모두 사용자 몫이다.

## 2. 시험 결과

로컬에 가짜 수집 서버를 띄우고 진짜 스크립트를 붙였다. 나가는 요청의 주소와 본문을 모두 풀어(안쪽에 한 번 더 압축된 녹화 자료까지) 세 값과 화면의 글자(이름 · 전화 · 계좌 · 입금자명 · 이메일 · 입력값)를 찾았다. Chromium만 봤다.

이동 여섯 가지: 화면 이동 · 링크 누름 · 공개 화면을 거쳐 50ms 만에 막은 화면 · 새로고침 뒤 뒤로가기 · 막은 화면에서 시작해 공개 화면 · 막은 화면에서 새 문서로 공개 화면(referrer).

| 설정 | 세 값 | 글자 | 샌 곳 |
|---|---|---|---|
| 그냥 켬(히트맵 · 자동 수집 · 녹화 모두) | 여섯 가지 모두 나감 | 나감 | 이벤트 `/e/` · 녹화 `/s/` · `/flags` |
| 위 + 보내기 전 훅(`before_send`)과 녹화 가리기로 주소만 가림 | **두 가지에서 나감** | 나감 | `/flags`의 `$initial_current_url` · `$initial_pathname` |
| 위 + `/flags` 끔, 글자 가리기 켬 | 0 | 0 | — |
| **코드에 넣은 설정**(히트맵만, 공개 화면만) | **0** | **0** | — |

- **`before_send`만으로는 부족하다.** 기능 플래그 요청(`/flags`)은 이 훅을 거치지 않고 처음 연 주소를 그대로 보낸다. 선물 링크로 처음 들어온 사람의 토큰이 여기로 나간다. 그래서 `advanced_disable_flags`로 끈다.
- 이것을 끄면 관리 화면의 원격 설정도 받지 않는다. 누가 관리 화면에서 녹화나 자동 수집을 켜도 우리 사이트는 따르지 않는다.

## 3. 설계

코드는 `src/utils/analytics/heatmap.ts`(설정 · 가리기)와 `src/app/Heatmap.tsx`(스크립트) 둘이다.

**켜는 화면** — 공연홈 `/` · 공연 목록 `/events` · 공연 상세 `/events/{숫자}`(티켓 선택 포함) · 호스트 홈 `/hosts/{숫자}`. 그 밖의 화면을 먼저 열면 스크립트도 부르지 않는다. 공개 화면에서 옮겨 간 뒤에는 그 화면의 점과 주소를 버리고, 공개 화면으로 돌아오면 다시 모은다. Clarity 설계와 달리 한 번 멈추면 끝이 아니다.

**나가는 것 전부** — 이벤트는 `$$heatmap` · `$pageview` · `$pageleave` 셋뿐이고, 값은 허용 목록으로 다시 만든다.

- 점: 누른 자리 · 마우스가 멈춘 자리의 좌표와 종류(`click` · `rageclick` · `mousemove`), 고정된 요소인지
- 가린 주소: 경로는 GA와 같은 목록(`routes.ts`)을 지나고 쿼리는 모두 뗀다
- 앞 화면의 스크롤 깊이(앞 화면도 공개 화면일 때만), 창 크기
- 문서를 열 때마다 새로 만드는 임의 번호(`distinct_id` · `$session_id`), 시각, 스크립트 판

화면의 글자 · 버튼 이름 · 링크 주소 · 제목 · referrer · 입력값 · 검색어는 보내지 않는다.

**그 밖**

- 쿠키 · localStorage · sessionStorage를 쓰지 않는다(`persistence: 'memory'`). 새로고침하면 다른 사람으로 센다.
- 브라우저의 추적 거부(DNT · GPC)를 켠 사람은 모으지 않는다.
- 스크립트는 공식 주소에서 **판을 못 박고 해시로 확인해** 부른다. PostHog가 새 판을 내도 우리가 시험한 것만 돈다. 녹화 · 설문 · 툴바를 더 받아 오지 못하는 판(`no-external`)이다. gzip 약 129KB이고, 화면이 뜬 뒤 부른다.
- CSP는 `eu-assets.i.posthog.com`(스크립트) · `eu.i.posthog.com`(수집) 둘만 연다.

**지키는 테스트** — `heatmap.test.ts`(허용 목록), `e2e/heatmap.spec.ts`(운영 빌드 + 진짜 스크립트. 선물 · 초대 · 주문 상세 · 예매자 관리를 오가며 토큰과 한글 글자가 본문에 없는지, 공개 화면에서 PostHog가 저장소에 남긴 것이 없는지 본다. 바깥 주소는 모두 막아 진짜 서버로 나가지 않는다).

**판 올리기** — `heatmap.ts`의 주소와 해시, `e2e/support/posthog-<판>.js.gz`를 함께 바꾸고 위 e2e를 돌린다. 해시가 다르면 브라우저가 스크립트를 막아 e2e가 실패한다.

**잃는 것**

- 주문서 · 로그인 · 마이페이지 · 호스팅 센터는 볼 수 없다.
- 공개 화면에서 막은 화면으로 옮길 때 그 공개 화면의 스크롤 깊이는 빠진다(점은 남는다).
- 어느 버튼을 눌렀는지는 이름이 아니라 좌표로만 안다. 공연마다 본문 길이가 달라 아래쪽은 공연별로 봐야 한다.

## 4. 🤖 Claude 판단

- **자동 수집(autocapture)은 끈다.** 버튼 글자와 링크 주소를 읽는 기능이라 나갈 것이 많고, 좌표 히트맵에는 필요 없다. 대신 요소별 클릭 수(클릭맵)는 못 본다.
- **npm 패키지가 아니라 공식 스크립트 주소로 부른다.** 새 패키지를 넣지 않는 조건이 있었고, 판과 해시를 못 박을 수 있어 안전성은 같다.
- **`cookieless_mode` 대신 `persistence: 'memory'`.** 전자는 PostHog 서버가 사람을 세려고 해시를 만들고, 프로젝트 설정을 켜지 않으면 이벤트가 버려진다.

## 5. 백엔드에 알릴 내용(초안)

Backend 저장소에는 아직 쓰지 않았다. 문구와 동의가 필요한지는 백엔드가 정한다.

| 항목 | 내용 | 근거 |
|---|---|---|
| 업체 | PostHog Inc., 2261 Market Street #4008, San Francisco, CA 94114, 미국 · privacy@posthog.com | [privacy](https://posthog.com/privacy) |
| 관계 | 우리가 controller, PostHog가 processor(수탁자). 계약서(DPA)는 계정을 만든 뒤 관리 화면에서 만들어 서명한다 | [dpa](https://posthog.com/dpa) · [gdpr](https://posthog.com/docs/privacy/gdpr-compliance) |
| 서버 위치 | 독일 프랑크푸르트(AWS `eu-central-1`) | [eu](https://posthog.com/eu) |
| 독일 밖 처리 | **있다.** 전송은 Cloudflare 전 세계 망을 지나고, 지원할 때 PostHog 직원이 EU 밖에서 볼 수 있다. DPA 10.2는 미국을 포함한 지역 밖 처리를 동의 사항으로 둔다 | [eu](https://posthog.com/eu) · [dpa](https://posthog.com/dpa) |
| 재수탁자(EU) | AWS · Modal Labs(독일), Cloudflare(전 세계, 전송 중), Wiz(독일 · 프랑스), 자회사 Hiberly Ltd.(영국) · PostHog GmbH(독일) | [subprocessors](https://posthog.com/subprocessors) |
| 모으는 정보 | 방문한 공개 페이지 주소(쿼리 없음), 클릭 · 마우스 위치, 스크롤 깊이, 창 크기, 방문 시각, 문서마다 새로 만드는 임의 번호 | §3 |
| 전송 때 함께 닿는 것 | IP 주소와 브라우저 정보(요청 헤더). EU의 새 프로젝트는 IP를 저장하지 않는 것이 기본값이다. 위치 추정은 코드에서 끈다 | [gdpr](https://posthog.com/docs/privacy/gdpr-compliance) |
| 모으지 않는 것 | 이름 · 연락처 · 계좌 · 입금자명 · 입력값 · 화면의 글자, 회원 번호, 선물 · 초대 · 주문 주소 | §2 |
| 보관 기간 | 히트맵 90일. 방문 기록은 무료 요금제 1년, 종량제 2년. 지난 것은 달마다 지운다 | [data-storage](https://posthog.com/docs/privacy/data-storage) · [events-retention](https://posthog.com/docs/data/events-retention) |
| 한 사람 것만 지우기 | 히트맵은 안 된다(90일 뒤 사라진다). 우리도 누구 것인지 모른다 | [data-storage](https://posthog.com/docs/privacy/data-storage) |
| 쿠키와 저장소 | 쓰지 않는다 | §3, e2e |
| 거부 방법 | 브라우저의 추적 거부(DNT · GPC) | §3, e2e |
| 광고 · 판매 | 개인정보를 팔거나 공유하지 않는다(DPA 2.2.4). 우리가 모은 내용을 광고에 쓰지 않는다 | [dpa](https://posthog.com/dpa) · [privacy](https://posthog.com/privacy) |
| PostHog의 AI 학습 | 약관 5.1은 **거부하지 않으면** 비식별해 제품 · 모델 개발에 쓸 수 있다고 한다. EU는 기본이 꺼짐이라고 안내한다 → §6에서 꺼졌는지 확인 | [terms](https://posthog.com/terms) · [eu](https://posthog.com/eu) |

**백엔드에 물을 것**

1. 처리방침 4장(위탁) · 5장(국외 이전) · 9장(행태정보) 중 어디에 넣을지. 지금 9장과 5장은 거부 방법을 "쿠키 차단"으로 적는데, 이 도구는 쿠키를 쓰지 않아 맞지 않는다.
2. 동의를 먼저 받아야 하는지. 필요하면 동의 화면을 새로 만들어야 한다.

**공식 문서에서 찾지 못한 것** — 계약이 끝난 뒤 며칠 안에 지우는지, 최종 이용자의 나이 제한, 한국어 연락처.

## 6. 켜는 순서(사용자)

**처리방침을 시행한 뒤에 한다.** 키를 넣고 새 이미지를 운영에 올리는 순간부터 모인다.

1. [eu.posthog.com](https://eu.posthog.com)에서 가입한다. **지역은 EU** — 미국 계정의 키는 이 코드에서 동작하지 않는다.
2. 조직 설정에서 AI 학습과 AI 데이터 처리가 꺼져 있는지 본다. DPA에 서명한다.
3. 프로젝트 설정에서 "Discard client IP data"가 켜져 있는지 본다. 녹화와 자동 수집은 꺼 둔다.
4. Heatmaps 설정에서 수집을 켜고 볼 주소를 적는다. 무료 요금제는 **3개 주소까지**다([heatmaps](https://posthog.com/docs/toolbar/heatmaps)). 더 보려면 종량제가 필요하다.
5. 프로젝트 키(`phc_…`)를 복사해 GitHub 저장소 → Settings → Secrets and variables → Actions → **Variables** → `NEXT_PUBLIC_POSTHOG_KEY`에 넣는다. 공개돼도 되는 값이다. `phx_`로 시작하는 것은 비밀 키이니 넣지 않는다(넣으면 빌드가 멈춘다).
6. `main` 이미지를 새로 만들어 평소대로 운영에 올린다.
7. 운영에서 개발자 도구 Network를 `posthog`로 거른다. 공연 상세에서는 `eu.i.posthog.com` 요청이 나가고, 마이페이지를 새로 열면 하나도 없어야 한다.

**보는 법** — 관리 화면의 Heatmaps에서 주소를 고른다. 우리 사이트는 iframe 안에 열리지 않게 막아 두었으니 화면 캡처 방식으로 본다. 사이트 위에 겹쳐 보는 툴바는 이 설정에서 열리지 않는다. 실제 계정이 없어 이 화면과 무료 요금제의 주소 제한이 어떻게 걸리는지는 확인하지 못했다.

**끄기** — 변수를 지우고 이미지를 새로 만든다. 급하면 PostHog 프로젝트를 지운다.
