# 히트맵 — Microsoft Clarity 조사와 설계

> **쓰지 않는다(2027-01-02, Backend 이슈 #1200).** 주소 경로를 가리지 못해 PostHog로 정했다. 지금 설계와 켜는 순서는 [`heatmap.md`](./heatmap.md). 아래는 그때의 조사 기록이다.

2027-01-01 · 사용자 요청("MS Clarity 같은 히트맵도 달아보고 싶어"). 근거는 Microsoft 공식 문서와 공개 소스이고, 동작은 **지금 배포 중인 스크립트(clarity-js 0.8.78)를 로컬에서 돌려** 확인했다(외부로 나가는 요청은 모두 가로챘다). 법률 판단은 하지 않는다 — 정할 것만 적는다.

## 1. 결론

- **그냥 붙이면 안 된다.** 공개 화면에서 선물 · 주문 화면으로 옮기는 순간 토큰 · 주문 uuid가 든 주소가 Microsoft로 나간다. 마스킹을 가장 세게 해도 주소는 가려지지 않는다(§3).
- **공개 관객 화면에서만, 막은 화면으로 옮기기 전에 멈추고, 그 문서에서는 다시 켜지 않으면** 나가지 않는다. 같은 스크립트로 5가지 이동을 돌려 누출 0건이었다(§4).
- **켜기 전에 사용자가 정할 것이 있다**(§6). 가장 큰 것: Clarity 약관에서 Microsoft는 수탁자가 아니라 독립된 개인정보처리자이고, 받은 개인정보를 광고용 프로필에도 쓸 수 있다.
- 추천: 위 조건을 받아들일 수 있으면 Clarity, 광고 활용이 걸리면 PostHog(§5).

## 2. 무엇을 수집하나

| 항목 | 내용 | 출처 |
|---|---|---|
| 화면 | DOM 전체와 그 변화 · 클릭 · 스크롤 · 마우스 이동 · 입력 · 글자 선택 | [clarity-data](https://learn.microsoft.com/en-us/clarity/setup-and-installation/clarity-data) |
| 주소 | 지금 주소(쿼리 · `#` 포함), `document.referrer`, 누른 링크의 주소 | [FAQ](https://learn.microsoft.com/en-us/clarity/faq) · 소스 `data/metadata.ts` · `data/envelope.ts` · `interaction/click.ts` |
| 기기 | UA · 언어 · 시간대 · 화면 크기 · 기종. 위치는 IP로 추정 | 같은 소스 · FAQ |
| 입력값 | 입력 칸 · 드롭다운은 어느 단계에서도 가려지고 풀 수 없다 | [masking](https://learn.microsoft.com/en-us/clarity/setup-and-installation/clarity-masking) |
| 쿠키 | 1st party `_clck`(사용자 구분) · `_clsk`(세션 묶기), 3rd party `CLID` · `MUID` · `MR` · `SM` · `ANONCHK`. `MUID`는 광고에도 쓴다고 적혀 있다 | [cookie-list](https://learn.microsoft.com/en-us/clarity/setup-and-installation/cookie-list) |
| 보관 | 녹화 30일, 히트맵 · 클릭 9개월(표시해 둔 녹화도 9개월) | [data-retention](https://learn.microsoft.com/en-us/clarity/setup-and-installation/data-retention) |
| 저장 국가 | **공식 문서에서 찾지 못했다** — "Microsoft Azure"라고만 적혀 있다 | FAQ |
| 한 사람 것만 지우기 | 안 된다. 프로젝트를 통째로 지워야 한다 | FAQ |

**마스킹 단계** — 관리 화면 Settings → Masking에서 고른다. 기본은 Balanced.

- Strict: 모든 글자 · Balanced: 숫자와 이메일 · Relaxed: 입력 칸만.
- 코드의 `data-clarity-mask="true"` / `data-clarity-unmask="true"`가 관리 화면 설정을 이긴다. 가린 내용은 브라우저에서 나가지 않는다.
- 관리 화면에서 바꾼 것은 최대 1시간 뒤, 새 녹화부터 적용된다.
- 소스로 더 확인한 것: `data-clarity-mask` 아래에서는 `<img src>` · `<a href>` 속성도 비운다. `alt` · `title` · `aria-label`은 어느 단계에서도 모으지 않는다. **`<title>`과 누른 링크의 주소는 가려지지 않는다.**

**동의 API** — `clarity('consentv2', { ad_Storage, analytics_Storage })`. 둘 다 `denied`면 쿠키 없이 화면마다 새 id로 수집한다. 수집이 꺼지는 것은 아니다. 관리 화면의 쿠키 스위치를 끄면 처음부터 쿠키를 만들지 않는다([consent-v2](https://learn.microsoft.com/en-us/clarity/setup-and-installation/clarity-consent-api-v2) · [consent-mode](https://learn.microsoft.com/en-us/clarity/setup-and-installation/consent-mode)).

**CSP** — 공식 안내는 `https://*.clarity.ms`와 `https://c.bing.com`([clarity-csp](https://learn.microsoft.com/en-us/clarity/setup-and-installation/clarity-csp)).

**용량** — 본체 74KB(gzip 약 26KB), 비동기. 화면이 뜬 뒤 부른다.

## 3. 주소 문제

공식 문서에 있는 것은 **쿼리 값 가리기뿐**이고 "URL 경로는 가리지 않는다"고 적혀 있다. referrer와 누른 링크에는 그것도 적용되지 않는다. 특정 화면을 빼는 방법도 "그 주소에 코드를 넣지 말라"뿐이다.

SPA에서는 그것으로 부족하다. 소스에서 본 동작:

1. `history.pushState`를 감싸 주소가 **바뀐 뒤** 멈춘다. 멈추면서 마지막 묶음을 보내는데, 그 머리에 **그 순간의 `location.href`** 를 적는다 → 새 화면의 주소가 나간다.
2. 250ms 뒤 새 주소로 **스스로 다시 시작**한다. 밖에서 `stop`을 불러도 이 예약은 취소되지 않는다.
3. 링크를 누르면 그 주소를 원문 그대로 적는다.
4. Next는 지나온 화면을 숨긴 채 DOM에 남긴다(Activity). 공개 화면으로 돌아와 다시 켜면 숨어 있는 막은 화면까지 읽는다.

배포 스크립트로 재현한 결과(막은 주소가 실린 횟수):

| 이동 | 그냥 붙임 | 아래 설계 |
|---|---|---|
| 공개 → 막은 화면(`pushState`) | 나감 | 0 |
| 공개 화면에서 막은 화면 링크 누름 | 나감 | 0 |
| 공개 → 공개 → 250ms 안에 막은 화면 | 나감 | 0 |
| 공개 화면 새로고침 뒤 뒤로가기로 막은 화면 | 나감 | 0 |
| 막은 화면 → 공개 화면 복귀 | — | 0(다시 켜지지 않음) |

## 4. 설계

**켜는 조건 — 모두 맞을 때만 스크립트를 부른다**

- `NEXT_PUBLIC_CLARITY_ID`가 있고 운영 도메인이다.
- 지금 화면이 허용 목록에 있다: 공연홈 `/` · 공연 목록 `/events` · 공연 상세 `/events/{숫자}`(티켓 선택이 이 안에 있다) · 호스트 홈 `/hosts/{숫자}`.
- 쿼리가 안전한 것뿐이다. 검색어(`keyword`)처럼 사람이 친 값이 있으면 막은 화면으로 본다.
- 이 문서에서 막은 화면을 연 적이 없고, 앞 화면(`document.referrer`)이 우리 사이트의 막은 화면이 아니다.
- 브라우저에 Navigation API가 있다. 없으면 옮기기 전에 멈출 수 없어 켜지 않는다.

**멈추는 방법 — 한 번 멈추면 그 문서에서는 끝**

- `navigation`의 `navigate` 이벤트는 주소가 바뀌기 **전에** 온다. 목적지가 허용 목록 밖이면 그때 `clarity('stop')`.
- 허용 목록 밖 링크를 누르면 Clarity가 적기 전에(window 캡처 단계) 멈춘다.
- 예약된 재시작은 `navigator.globalPrivacyControl`을 켜서 막는다. Clarity는 시작할 때마다 이 값을 보고, 켜져 있으면 시작하지 않는다. [공식 지원](https://learn.microsoft.com/en-us/clarity/faq)이다. 사용자가 켜 둔 GPC는 그대로 존중한다.

**가리기** — `<body>`에 `data-clarity-mask`. 관리 화면 설정이 바뀌어도 코드가 이긴다. 공개 정보만 푼다.

| 푸는 것 | 가린 채 두는 것 |
|---|---|
| 공연홈 히어로 · 공연 카드(포스터 · 공연명 · 날짜) | 셸의 프로필 이름 · 사진 · 알림 · 내 호스트 |
| 공연 상세 포스터 · 제목 · 일시 · 티켓 목록 · [티켓 구매하기] | 호스트 이름 · 소개 · 멤버 · 연락처 |
| 호스트 홈의 공개된 공연 카드 | 준비 중 공연 카드(멤버에게만 보인다) |
| | 공연 상세 섹션 본문 · 취소 사유(호스트가 쓴 글이라 계좌 · 전화번호가 있을 수 있다) |
| | 팝업 · 시트 · 토스트 전부, 입력 칸 |

**그 밖** — `identify` · `set` · `event`는 쓰지 않는다. 동의는 둘 다 `denied`로 시작한다(쿠키 없음). 스크립트를 못 받아도 화면은 그대로다.

**잃는 것**

- 로그인 · 결제 · 마이페이지에 다녀온 사람은 새로고침 전까지 기록되지 않는다. **"결제 화면 어디서 막히나"는 볼 수 없다.** "티켓을 고르고 구매 버튼까지 오나"까지만 본다.
- 공연 목록에서 검색어를 치면 거기서 멈춘다.
- 쿠키가 없어 여러 화면이 한 사람의 흐름으로 이어지지 않는다. 히트맵에는 영향이 없다.
- Navigation API가 없는 옛 브라우저는 빠진다.

**남는 위험** — Clarity 본체는 Microsoft가 언제든 바꾼다. e2e는 지금 판(0.8.78)으로 확인한 것이다. 새 판이 GPC나 `stop`을 다르게 다루면 §3의 누출이 되살아날 수 있다 → 켠 뒤 분기마다, 그리고 이상하면 바로 다시 확인한다. 이 위험이 싫으면 켜지 않는 것이 맞다.

**호스팅 센터로 넓힐 조건** — 지금은 켜지 않는다. 예매자 이름 · 연락처 · 계좌 · 입금자명이 화면 대부분이다. 넓히려면 ① 화면별 가리기 목록과 그것을 지키는 테스트 ② 주소의 `order` · `keyword` 제거 ③ 처리방침 반영 ④ 호스트에게 알림이 먼저다. Clarity 약관은 금융 정보처럼 민감한 이용자 자료가 있는 콘텐츠에 쓰지 말라고도 한다.

## 5. 다른 도구와 비교

| | 비용 | 개인정보 | 붙이는 일 |
|---|---|---|---|
| **Clarity** | 무료, 한도 없음([pricing](https://clarity.microsoft.com/pricing)) | Microsoft가 독립 처리자 · 광고 활용 가능. 주소 경로를 못 가림 | 스크립트 하나 + §4 차단 |
| **PostHog Cloud** | 히트맵 수집 무료, 보려면 종량제 가입(기본료 0) · 무료는 3화면까지([heatmaps](https://posthog.com/docs/toolbar/heatmaps) · [pricing](https://posthog.com/pricing)) | 미국 · EU 중 고름. 보내기 전에 주소를 고치거나 버리는 공식 훅(`before_send`), 쿠키 없는 방식 있음([js](https://posthog.com/docs/libraries/js/features) · [data-collection](https://posthog.com/docs/privacy/data-collection)) | 스크립트 + 훅. 따로 검증해야 한다 |
| **Matomo 직접 운영** | 히트맵 플러그인 연 269달러부터([plugin](https://plugins.matomo.org/HeatmapSessionRecording)) + 서버 | 우리 서버에만 남는다 | 서버 · DB · 백업을 새로 운영 |
| **Hotjar(Contentsquare)** | 무료 요금제 있음, 유료 월 39달러부터([pricing](https://contentsquare.com/pricing/)) | 외부 업체. 주소 처리는 조사하지 않음 | 스크립트 |
| **GA4만** | 무료(#840에서 넣음) | 처리방침에 이미 있다 | 없음. 단 히트맵이 아니다 — 스크롤은 90%에 닿았는지, 클릭은 나가는 링크만([향상된 측정](https://support.google.com/analytics/answer/9216061)) |

**추천: Clarity를 공개 화면에서만.** 비용이 없고, 나가면 안 되는 것이 나가지 않음을 테스트로 지킬 수 있다. Microsoft의 광고 활용을 받아들이기 어렵다면 **PostHog EU**가 다음이다 — 주소를 가리는 공식 방법이 있어 §4의 우회가 필요 없다.

## 6. 켜기 전에 사용자가 정할 것

1. **Microsoft의 이용 범위를 받아들일지.** [약관](https://clarity.microsoft.com/terms) 4.4: 두 회사는 독립된 controller이고, Microsoft는 수집한 개인정보를 제품 개선과 **광고를 포함한 프로필 생성**에 쓸 수 있다. 처리방침에 Microsoft의 수집을 밝히고 [Microsoft 개인정보처리방침](https://privacy.microsoft.com/en-us/privacystatement) 링크를 두라고 한다.
2. **처리방침을 고칠지, 어느 장에 넣을지.** 지금 처리방침(2026-10-25 시행)에 Clarity는 **없다** — 5장 국외 이전은 AWS · Google, 9장 행태정보는 GA · 카카오 애드핏만 적는다. Microsoft가 수탁자가 아니라고 하므로 3장(제3자 제공)에도 들어가야 하는지는 법률 확인이 필요하다. 저장 국가는 공식 문서에 없어 Microsoft에 물어야 한다.
3. **동의를 먼저 받을지.**
   - 가. 처리방침에 적고 바로 켠다 — 할 일이 가장 적다. 이것으로 충분한지 확인이 필요하다.
   - 나. 배너로 동의한 사람만 켠다 — 안전한 쪽. 배너 디자인과 거부 · 철회 화면이 새로 필요하고 표본이 준다.
   - 다. 거부 버튼만 둔다 — 가운데. 처리방침에 끄는 방법을 적을 수 있다. 쿠키를 쓰지 않으므로 "쿠키 차단으로 거부"는 Clarity에는 맞지 않는 안내다.
4. **나이.** Clarity 문서는 18세 미만을 **대상으로 하는** 사이트에 쓰지 말라고 한다([setup](https://learn.microsoft.com/en-us/clarity/setup-and-installation/clarity-setup)). 두둥은 만 14세부터 가입한다. 미성년자 대상 서비스는 아니지만 확인하고 켠다.

**처리방침 문구 초안** — 확정 문구가 아니다. 코드와 `public/*.html`에는 넣지 않았다. `[ ]`는 확인해서 채운다.

> **5장 표에 한 줄**
> | Microsoft Corporation (Microsoft Clarity, [연락처]) | [국가] | 방문한 공개 페이지 주소, 클릭·스크롤 등 이용 기록, 기기·브라우저 정보, IP 주소로 추정한 지역 | 화면 이용 분석(히트맵) | 녹화 30일, 히트맵 9개월 |
>
> **9장 ②에 이어서**
> 회사는 공연 목록·공연 상세·호스트 홈 등 공개 화면의 이용 방식을 분석하기 위하여 Microsoft Clarity를 이용합니다. 이 과정에서 클릭·스크롤 등 행태정보가 Microsoft에 수집되며, Microsoft는 이를 자신의 개인정보처리방침(https://privacy.microsoft.com/privacystatement)에 따라 제품 개선과 광고 등에 이용할 수 있습니다. 로그인·예매·결제·마이페이지·티켓·선물 화면에서는 수집하지 않으며, 입력한 내용은 수집하지 않습니다. 이용자는 [거부 방법]으로 수집을 거부할 수 있습니다.

"로그인 상태를 쓰지 않는다"와 "개인정보를 수집하지 않는다"는 다르다 — 약관은 Clarity가 붙이는 사용자 id와 연결된 정보를 개인정보로 본다. 후자로 적지 않는다.

## 7. 켜는 순서(사용자)

§6을 정하고 처리방침을 시행한 **뒤에** 한다. 변수를 넣고 이미지를 새로 만들어 운영에 올리는 순간부터 수집이 시작된다.

1. [clarity.microsoft.com](https://clarity.microsoft.com)에서 가입 → New project → 이름 "두둥", 주소 `https://dudoong.com`.
2. **Settings → Masking → Strict**.
3. **Settings → Setup → Advanced settings → Cookies 끄기.**
4. Google Analytics 연결은 하지 않는다.
5. Settings → Setup → Get tracking code에서 `clarity.ms/tag/` 뒤의 글자(프로젝트 ID)를 복사한다.
6. GitHub 저장소 → Settings → Secrets and variables → Actions → **Variables** → `NEXT_PUBLIC_CLARITY_ID`에 넣는다. 공개돼도 되는 값이다.
7. `main` 이미지를 새로 만들고 평소대로 운영에 올린다. 스테이징은 같은 이미지여도 켜지지 않는다.
8. 운영에서 개발자 도구 Network를 열고 `clarity.ms`로 거른다: 공연 상세에서는 `collect`가 나가고, 로그인 · 마이페이지로 옮긴 뒤에는 더 나가지 않아야 한다.

**끄기** — 변수를 지우고 이미지를 새로 만든다. 급하면 Clarity 프로젝트를 지운다(모인 것도 함께 지워진다).
