# 코드 전수 리뷰 — 버그 · 규칙 위반 (2026-12-24)

> 워크트리 `audit-code-1224`. 보안은 [보안 전수 검토](./security-audit-2026-12-24.md)(#593)가 맡았다. 겹치는 것은 셋이다: 1-1 · 8-11 = L5, 8-5 ↔ L10, 1-3 = I9. 두 보고서에서 따로 고치지 않도록 한쪽 묶음에만 넣는다.

## 1. 요약

main `65c69c5`의 `src/`(테스트 · 스토리 · mock 제외 729개 파일)를 8개 영역으로 나눠 읽었다. 코드는 고치지 않았다.

- 지적 77건(같은 원인 5쌍은 합침) 중 **신뢰도 70 이상 59건** — 심각도 높음 5 · 중간 25 · 낮음 29. 50~69는 14건, 50 미만으로 뺀 것 4건.
- 70 이상 중 22건은 운영 빌드 + 실제 Chromium(가짜 백엔드)에서, 26건은 임시 테스트 · 스크립트에서 재현했다. 11건은 코드로만 확인했다.
- 높음 5건: 체크아웃 재진입 때 옛 수량 · 잠긴 버튼, 공연 · 호스트를 연달아 만들 수 없음, 무한 목록이 멈춤, 입장 QR의 [다시 시도]가 듣지 않음, 같은 QR을 다시 비춰도 읽히지 않음. 마지막 것은 라이브러리 코드로 재현했고 **실기기 카메라로는 확인하지 않았다**.
- 스테이징 · 실제 백엔드로는 확인하지 않았다.

| 영역 | 지적 | 70 이상 | 높음 · 중간 · 낮음 |
|---|---|---|---|
| 1. API · 라우트 | 6 | 3 | 0 · 1 · 2 |
| 2. 공용 UI | 8 | 5 | 1 · 2 · 2 |
| 3. 관객 — 공연 · 체크아웃 | 10 | 8 | 1 · 4 · 3 |
| 4. 관객 — 티켓 · 선물 · 마이페이지 | 9 | 7 | 1 · 3 · 3 |
| 5. 호스팅 — 공연 | 11 | 10 | 1 · 6 · 3 |
| 6. 호스팅 — 예매자 · QR | 15 | 13 | 1 · 7 · 5 |
| 7. 호스팅 — 티켓 · 호스트 | 7 | 7 | 0 · 1 · 6 |
| 8. 공유(로그인 · 셸 · 알림) | 11 | 6 | 0 · 1 · 5 |
| 합계 | 77 | 59 | 5 · 25 · 29 |

## 2. 읽는 법

- 파일 경로는 `src/` 기준이다(`.claude/`로 시작하는 것은 저장소 기준). 줄은 `65c69c5`의 것이다.
- **#**: 영역 번호-순번. `·`로 묶인 것은 다른 영역에서 찾은 같은 원인이고, 앞 영역에 한 번만 셌다. `F1`은 재현하다 따로 찾은 것이다.
- **신뢰도**: 지적이 맞을 가능성(0~100). 실제로 재현했거나 코드로 끝까지 따라간 것만 70 이상이다. 리뷰와 별도의 검증이 반증을 시도해 점수를 다시 매겼다.
- **확인**: `브라우저` = 운영 빌드 + 실제 Chromium + 가짜 백엔드 / `테스트` = 임시 vitest · 스크립트(저장소에는 넣지 않음) / `코드` = 읽어서 확인. 한 줄에 여러 화면이 있으면 그중 하나 이상을 그 방법으로 확인했다.
- **심각도**: 높음 = 돈 · 주문 · 입장에 닿거나 새로고침 없이는 벗어나지 못함 / 중간 = 틀리지만 우회할 수 있음 / 낮음 = 드물거나 표시 · 정리 문제.
- **크기**: S = 한두 파일 / M = 여러 파일이나 공용 훅 / L = 여러 화면.

## 3. 신뢰도 70 이상 (59)

### 높음 (5)

| # | 신뢰도 | 확인 | 파일:줄 | 문제 | 재현 | 영향 | 고치는 방향 | 크기 |
|---|---|---|---|---|---|---|---|---|
| 3-1 | 95 | 브라우저 | `features/audience/checkout/CheckoutView.tsx:112` · `features/audience/checkout/model/useCheckout.ts:144` · `features/audience/checkout/model/useCheckout.ts:340` | 체크아웃에 다시 들어오면 앞 방문의 폼이 남는다 | ① 1매로 체크아웃 → 뒤로 → 2매로 다시 [구매]: 주소는 `quantity=2`인데 금액은 1매 그대로 ② 주문 성공 → 같은 티켓을 다시 구매: 옛 답이 차 있고 [결제하기]가 눌리지 않음 | 고른 것과 다른 수량으로 주문하거나, 새로고침 전에는 다시 살 수 없다 | `CheckoutForm`에 `key={useRouter().bfcacheId}`(이미 `TicketFormView.tsx`가 쓰는 방법). 위 두 순서를 e2e로 | S → 고침(#596) |
| 5-1 · 7-1 | 95 | 브라우저 | `features/hosting/event/model/useNewEventWizard.ts:106` · `features/hosting/shared/model/useCreateHost.ts:86` · `features/hosting/event/NewEventView.tsx:41` · `features/hosting/host/CreateHostView.tsx:21` | 공연 · 호스트를 만든 뒤 다시 만들기로 들어오면 이전 값이 남고 [완료]가 계속 로딩이다 | 공연(또는 호스트) 만들기 → 내 공연(호스트 탭) → 다시 만들기: 이전 이름이 차 있고 [완료]가 `aria-busy` · `disabled` | 새로고침 전에는 둘째를 만들 수 없다 | 두 화면 본문에 `bfcacheId` key. 연속 두 번 만들기 e2e | S → 고침(#596) |
| 2-1 | 95 | 브라우저 | `api/shared/page.ts:102` · `ui/components/LoadMoreSentinel/LoadMoreSentinel.tsx:24` | 무한 목록이 캐시로 돌아온 뒤 다음 페이지를 읽지 않는다 | 공연 리스트에서 태그를 켰다 끔 → 아래로 스크롤: 다음 페이지 요청 0건(태그를 건드리지 않으면 정상) | 공통 부품이라 이 묶음을 쓰는 목록이 모두 걸릴 수 있고, 뒤쪽 항목을 볼 수 없는데 안내도 없다. 화면이 다시 그려지면 풀린다 | `infiniteListControls`가 `isFetching`을 누를 때가 아니라 렌더 중에 읽게 한다 | S → 고침(#599) |
| 4-1 | 95 | 브라우저 | `features/audience/ticket/ui/TicketQrLayer.tsx:52` · `features/audience/ticket/model/useTicketDetail.ts:62` | 입장 QR 층의 [다시 시도]가 층을 닫고, 다시 열어도 재조회하지 않는다 | 티켓 상세가 5xx → 서버 회복 → [다시 시도]: 층이 닫힘 → 카드를 다시 열어도 요청 0건, 같은 오류 | 입장하는 자리에서 새로고침 전에는 QR을 볼 수 없다 | 에러 화면을 `data-keep-open`으로 감싸고, 층을 열 때 오류 상태의 조회를 초기화 | S → 고침(#599) |
| 6-1 | 90 | 테스트 | `features/hosting/qr/ui/CameraScanner.tsx:99` · `features/hosting/qr/model/useHostScan.ts:172` | 같은 QR을 몇 초 뒤 다시 비춰도 읽히지 않는다 | A로 입장 완료 → QR이 화면에서 사라짐 → 다음 사람이 같은 A 캡처를 비춤: 요청 없음, 앞사람의 "입장 완료"가 그대로 | 스태프가 둘째 사람도 통과한 것으로 볼 수 있다(중복 입장) | 라이브러리 중복 제거를 끄고(`allowMultiple`) 우리 쿨다운이 거르게 한다. 쿨다운은 "마지막으로 보인 시각" 기준으로 — 그대로 켜면 계속 비추는 티켓이 3초 뒤 "이미 입장"이 된다 | M → 고침(#595) |

### 중간 (25)

| # | 신뢰도 | 확인 | 파일:줄 | 문제 | 재현 | 영향 | 고치는 방향 | 크기 |
|---|---|---|---|---|---|---|---|---|
| 1-1 · 8-11 | 95 | 브라우저 | `api/session-flag.ts:86` · `features/shared/auth/model/session-sync.ts:50` · `features/shared/auth/LoginGate.tsx:75` | 이 탭이 스스로 세션을 지운 뒤 뒤로가기로 복원되면 새로고침하지 않는다 | ① 세션 만료 안내 → 뒤로: `/mypage`가 "확인 중"에 멈춤 ② `/events`에서 로그아웃 → 뒤로: 로그인한 "내 메뉴"가 그대로 보임 | ① 새로고침해야 풀린다 ② 같은 기기의 다음 사람에게 앞사람 화면이 보인다 | 페이지를 읽을 때의 세션 값을 `known`과 따로 두고 복원 때 비교한다. 두 순서를 bfcache e2e로. 보안 L5와 같은 자리 | S → 고침(#596) |
| 2-2 · 4-5 | 95 | 브라우저 | `ui/hooks/useCloseOnBack.ts:48` · `features/audience/ticket/ui/TicketQrLayer.tsx:50` · `features/audience/ticket/ui/TicketGiftDone.tsx:20` · `features/hosting/event/ui/EventCancelSection.tsx:143` | 열린 채 떼어지는 오버레이가 뒤로가기 기록을 남긴다 | 입장 QR을 열고 바깥을 눌러 닫기 → 뒤로가기가 헛돈다(연 횟수만큼) | 뒤로가기가 여러 번 먹지 않는다 | 층 · 결과 화면을 `open` prop으로 닫거나 떼기 전에 `release()`. 훅의 정리에서 무조건 `back()`은 피한다 | M → 고침(#596) |
| 2-3 | 95 | 브라우저 | `ui/hooks/useCloseOnBack.ts:63` · `ui/components/Modal/Modal.tsx:139` · `ui/components/BottomSheet/ResponsiveOverlay.tsx:55` | 닫기를 거절한 뒤의 뒤로가기는 확인 없이 화면을 떠난다 | 옵션 수정 시트에서 입력 → 뒤로 → [계속 수정하기] → 다시 뒤로 | 쓰던 내용을 잃거나, 요청 결과를 못 보고 나간다 | 닫기를 거절하면 기록을 다시 넣고, `dismissible={false}`를 `hold`로 넘긴다. 확인 창 기록과의 순서를 정한다 | M → 고침(#596) |
| 3-2 | 90 | 브라우저 | `features/audience/checkout/model/useCheckout.ts:259` | 결과를 모르는 실패 뒤 답을 바꿔 다시 내면 바꾼 답이 버려진다 | 답 "드럼"으로 신청 → 응답 끊김(서버에는 생김) → "베이스"로 고쳐 [다시 시도]: 같은 멱등 키라 앞 주문이 돌아오고 답은 "드럼" | 완료로 보이지만 주문 내용이 다르다 | 결과를 확인할 때까지 옵션 · 결제방식을 잠근다(새 키는 중복 주문이 될 수 있어 피한다) | S~M → 고침(#598) |
| 3-3 | 90 | 브라우저 | `features/audience/checkout/model/useCheckout.ts:72` · `features/audience/checkout/model/useCheckout.ts:88` | 결과를 모르는 실패 뒤 창에 돌아오면 폼과 [다시 시도]가 사라진다 | 마지막 재고 주문 → 응답 끊김 → 다른 앱에 갔다 옴: 매진으로 읽고 공연 상세로 이동 | 주문이 생겼는데 살 수 없다는 안내를 본다 | 결과를 모르는 동안에는 `unavailable`로 넘기지 않는다 | S → 고침(#598) |
| 3-4 | 95 | 브라우저 | `features/audience/checkout/model/useCheckout.ts:337` | 빈 제출 뒤 칸을 채워도 오류가 사라지지 않는다 | 빈 채로 [결제하기] → 오류 5개 → 다섯 칸을 채움: `aria-invalid` 5개 그대로 | 다 채웠는데 틀린 것으로 보인다. 다시 누르면 넘어간다 | 한 번 실패한 뒤에는 값이 바뀐 칸을 다시 `trigger` | S → 고침(#598) |
| F1 | 95 | 브라우저 | `features/audience/event/model/useTicketSelection.ts:100` · `features/audience/event/EventDetail/TicketOptionList.tsx:38` | 공연 상세의 티켓 목록이 배경 재조회 실패로 사라진다 | 목록이 보이는 상태 → 창 복귀 재조회 5xx: 티켓 0개 + "티켓 정보를 불러오지 못했어요" | 고르던 티켓이 사라진다 | 데이터가 없을 때만 오류(`useEventList.ts`가 이미 그렇게 한다) | S → 고침(#599) |
| 4-2 | 95 | 브라우저 | `features/audience/gift/model/useGiftLanding.ts:90` | 선물 랜딩이 재조회 실패 뒤 스켈레톤에 갇힌다 | [선물받기]가 보인 뒤 창 복귀 재조회 5xx: 스켈레톤, [다시 시도] 없음 | 창 복귀 재조회가 성공할 때까지 받을 수 없다 | `isSuccess` 대신 `viewer.data` 유무로 판단 | S → 고침(#599) |
| 4-3 | 95 | 브라우저 | `features/audience/mypage/FollowingHostsView.tsx:76` · `features/audience/mypage/ArchiveView.tsx:68` | 관심 호스트 · 아카이빙의 다음 페이지 실패가 목록 위에 뜨고 하단 재시도가 없다 | 20개 넘는 목록 끝까지 내림 → 2페이지 5xx | 맨 아래에 있는 사람은 아무 안내도 못 본다 | 오류 화면은 데이터가 없을 때만, `LoadMoreSentinel`은 데이터가 있으면 그린다 | S → 고침(#599) |
| 4-9 | 85 | 브라우저 | `features/audience/ticket/TicketTabView.tsx:128` · `features/audience/ticket/ui/TicketGiftDone.tsx:54` | 선물 결과 화면이 티켓탭에 다시 나온다 | 선물 반환 → [다른 공연 둘러보기] → 티켓 메뉴: 목록 대신 "선물 반송 완료" | 티켓 목록 대신 옛 결과를 본다 | 이동할 때 `giftDone`을 비운다 | S → 고침(#596) |
| 5-2 · 7-6 | 95 | 브라우저 | `features/hosting/event/EventInfoView.tsx:35` · `features/hosting/event/EventDetailView.tsx:62` · `features/hosting/host/HostSettingsView.tsx:44` | "변경 사항은 사라져요"로 나가도 고친 값이 남고, 다시 들어와도 옛 서버 값이 기준이다 | 기본 정보에서 이름을 고침 → 다른 메뉴 → [이동하기] → 기본 정보: 버린 이름이 그대로 | 버린 값을 저장하거나, 상세 정보 · 연락처처럼 통째로 보내는 칸은 다른 매니저의 수정을 덮는다 | 세 폼에 `bfcacheId` key. 상세 정보는 다시 들어올 때 최신 값으로 채우는지까지 본다 | S~M → 고침(#596) |
| 5-3 | 95 | 브라우저 | `features/hosting/event/model/useEventBasicInfo.ts:328` · `features/hosting/event/model/useEventSections.ts:159` | 칸 오류가 있으면 [저장하기]가 꺼져 이유를 볼 수 없다 | 기본 정보에서 이름을 지움: 버튼은 꺼지고 오류 문구 0개 | 왜 저장되지 않는지 알 수 없다 | 버튼은 `!blocked && dirty`만 보고, 오류는 누를 때 보인다(호스트 설정이 이미 그렇다) | S → 고침(#600) |
| 5-4 | 95 | 브라우저 | `features/hosting/event/model/basic-info-form.ts:204` · `features/hosting/event/model/useEventBasicInfo.ts:110` | 이름만 고쳐도 옛 문의처를 함께 보낸다 | A가 기본 정보를 열어 둠 → B가 문의처를 바꿈 → A의 창이 다시 읽음 → A가 이름만 고쳐 저장: 본문에 옛 `contacts` | B의 수정이 말없이 되돌아간다 | 미리 채웠는지를 폼을 채운 시점의 값으로 판단 | S → 고침(#600) |
| 5-5 · 7-3 | 90 | 테스트 | `features/hosting/event/model/useEventSections.ts:128` · `features/hosting/event/model/useEventBasicInfo.ts:320` · `features/hosting/host/model/useHostSettings.ts:190` | 저장 요청 중에 고친 내용이 저장 성공과 함께 버려진다 | 저장 → 응답 전에 이어서 입력 → "저장했어요": 기본 정보 · 호스트 설정은 값이 되돌아가고, 상세 정보는 새 글이 보이는데 저장 버튼이 꺼짐 | 쓴 내용을 잃고 이탈 경고도 없다. 응답이 느릴수록 잘 생긴다 | 저장 중에는 칸을 잠그거나, 보낸 값과 다른 칸은 남긴다 | M → 고침(#600) |
| 5-6 | 85 | 테스트 | `features/hosting/event/ui/SectionEditor.tsx:57` | v1 본문의 링크 · 글자색 · 표가 한 글자만 고쳐도 사라진다 | 링크가 있는 v1 공연의 상세 정보에서 오타 하나를 고쳐 저장 | 관객 화면에서 예매 링크 등이 글자로만 남는다. 해당하는 운영 공연 수는 모른다 | 최소한 링크 확장을 켜서 보존하고, 표 · 색은 보존할지 알릴지 정한다 | S~M → 일부 고침(`section-format` — 고치지 않은 v1 섹션은 원문 그대로 저장, Backend #1111). 그 섹션을 **고칠 때** 잃는 서식은 남음 |
| 5-9 | 92 | 테스트 | `features/hosting/event/ui/EventCancelSection.tsx:144` · `features/hosting/event/model/useEventCancel.ts:246` | 공연 취소 창이 요청 중에도 닫혀 실패 안내를 놓치고, 재시도가 빈 사유를 보낸다 | [취소하기] → 응답 전 [돌아가기] → 응답 끊김 · 확인 실패 → 대시보드 [주문 처리하기]: 본문이 `{"reason":""}` | 서버가 거절하는데 안내는 닫힌 창 안에만 있어, 취소된 것처럼 보인다 | 요청 중에는 닫기를 막고(`dismissible={!pending}` · 뒤로가기 포함) 닫을 때 지난 오류를 지운다 | S → 고침(#600) |
| 6-2 | 85 | 테스트 | `features/hosting/qr/ui/CameraScanner.tsx:101` | QR 두 개가 한 화면에 잡히면 하나는 끝까지 읽히지 않는다 | A와 B를 함께 비춤 → B만 다시 비춤: 요청 없음 | 둘째 티켓을 카메라로 처리할 수 없다(번호 입력으로 우회) | `codes[0]` 대신 아직 처리하지 않은 값을 고른다. 6-1과 함께 | S → 고침(#595) |
| 6-3 | 85 | 테스트 | `features/hosting/qr/model/useHostScan.ts:89` | 연속 스캔에서 앞 티켓의 결과가 한 번도 그려지지 않는다 | 응답이 느릴 때 취소된 티켓 A → 바로 B: B "입장 완료"만 보임 | 취소된 티켓을 통과시킬 수 있다 | 앞 결과가 성공이 아니면 남기거나 함께 보인다(어느 쪽인지 디자인 결정) | S~M → 고침(#595) |
| 6-4 | 95 | 브라우저 | `features/hosting/guest/OrdersTab.tsx:75` · `features/hosting/guest/IssuedTicketsTab.tsx:151` · `features/hosting/guest/RefundsTab.tsx:89` | 예매자 관리의 표가 배경 재조회 실패로 사라진다 | 표를 보다가 창 복귀 재조회 5xx: 행이 모두 사라짐 | 공연 당일 연결이 나쁠 때 보던 명단을 잃는다 | 지금 조건의 데이터가 있으면 표를 유지. 세 탭이 판정 하나를 같이 쓴다 | S → 고침(#599) |
| 6-5 | 97 | 브라우저 | `features/hosting/guest/ui/IssuedTicketDetailOverlay.tsx:75` | 발급 티켓 상세 조회가 실패하면 빈 창이 뜬다 | 상세가 500인 상태에서 행을 누름: 제목 "티켓 상세"뿐 | 안내도 다시 시도도 없다 | `InlineError` + 다시 시도(주문 상세와 같게) | S → 고침(#599) |
| 6-6 | 85 | 테스트 | `features/hosting/guest/model/useOrderDetail.ts:75` · `features/hosting/guest/model/useOrderDetail.ts:128` | 닫은 주문의 늦은 실패가 다른 주문 상세에 뜬다 | A [승인] → 응답 전에 닫고 B를 엶 → A가 재고 부족: B에 "거절로 정리해 주세요" | 멀쩡한 주문을 잘못 처리하게 안내한다 | 시작할 때의 주문과 지금 주문이 다르면 토스트로 알린다 | S~M → 고침(#600) |
| 6-7 | 88 | 테스트 | `features/hosting/guest/model/useIssuedTicketList.ts:105` · `features/hosting/shared/model/qr-cache.ts:14` | 수동 입장이 "이미 입장"으로 끝나면 표가 옛 상태로 남는다 | 표를 연 뒤 다른 기기가 입장시킴 → [입장 처리]: 토스트는 "이미 입장", 행은 "입장 전" | 안내와 표가 서로 다르다. 창에 돌아오면 풀린다 | 수동 입장은 결과와 상관없이 발급 티켓 목록을 무효화 | S → 고침(#599) |
| 6-8 | 95 | 브라우저 | `ui/components/DataTable/DataTable.tsx:183` · `features/hosting/guest/OrdersTab.tsx:79` | 표를 조작할 때마다 칸이 새로 마운트돼 키보드 포커스가 사라진다 | 주문 체크박스에서 Space: 포커스가 `body`로 감 | 키보드로 여러 주문을 고를 수 없다시피 하다 | `cell` · `header`를 컴포넌트 타입이 아니라 함수 호출로 그린다(칸 안에서 훅을 쓰는지 먼저 확인) | S → 고침(#599) |
| 7-2 | 92 | 테스트 | `features/hosting/host/model/useHostSettings.ts:103` · `features/hosting/host/ui/HostImageField.tsx:58` | 이미지 하나를 올리는 동안 고른 다른 이미지가 말없이 버려진다 | 프로필 업로드 중 → 커버를 고르고 자르기 → 프로필이 끝난 뒤 [적용]: 커버 그대로, 오류 없음 | 고른 이미지가 저장되지 않은 것을 모른다 | 칸마다 업로드를 따로 두거나, 한 칸이 올리는 동안 다른 칸도 잠근다 | S~M → 고침(#600) |
| 8-1 | 90 | 브라우저 | `features/shared/shell/ShellDrawer.tsx:291` | 주소의 쿼리만 바뀌는 메뉴를 누르면 드로어가 열린 채 남는다 | 모바일 `/hosting?tab=hosts` → 메뉴 → "공연 준비": 주소는 바뀌고 드로어는 그대로 | 아무 일도 없는 것처럼 보인다 | 경로가 같으면 쿼리와 상관없이 드로어를 닫고 이동 | S → 고침(#596) |

### 낮음 (29)

| # | 신뢰도 | 확인 | 파일:줄 | 문제 | 재현 | 영향 | 고치는 방향 | 크기 |
|---|---|---|---|---|---|---|---|---|
| 1-2 | 80 | 테스트 | `api/client.ts:115` | 본문 읽기가 시간을 넘기면 처리되지 않은 거절이 나고 다운로드가 끊기지 않는다 | 헤더만 빨리 오고 본문이 늦는 응답 | 오류 로그가 섞이고 연결이 남는다. 화면은 정상 | 요청마다 `AbortController`로 끊는다 | S → 고침(#595) |
| 1-3 | 75 | 코드 | `app/(audience)/(app)/(protected)/gate-check/page.tsx:3` | 임시 라우트 `/gate-check`가 운영 빌드에 남아 있다 | 로그인 뒤 주소를 침 | QA용 화면이 열린다 | e2e · QA의 51줄을 실제 보호 화면으로 옮긴 뒤 지운다. 보안 I9와 같음 | M → 고침(#595) |
| 2-7 | 80 | 브라우저 | `ui/components/DatePicker/DateTimeField.tsx:74` | 날짜 칸의 연도가 6자리까지 쳐진다 | 데스크탑에서 `20261017`을 이어 침: 값이 빈 문자열 | 손으로 치면 저장이 막힌다(피커로 우회) | 기본 `max`를 `9999-12-31`로 | S → 고침(#595) |
| 2-8 | 75 | 코드 | `ui/components/DropZone/DropZone.tsx:77` · `ui/components/ListHeader/ListHeader.tsx:1` · `ui/components/Tooltip/Tooltip.tsx:1` | 제품에서 쓰지 않는 컴포넌트 셋 | 해당 없음 | 문서는 `DropZone`을 쓰는 것으로 적는다 | 지우거나 문서에 미사용으로 적는다 | S → 고침(#595) |
| 3-5 | 75 | 테스트 | `features/audience/checkout/model/useCheckout.ts:218` · `features/audience/checkout/CheckoutView.tsx:91` | 주문하는 순간 매진이면 안내가 잠깐 보이고 이동한다 | 재고 부족 응답 + 다시 읽은 재고가 매진 | 왜 돌아왔는지 놓치기 쉽다 | 토스트를 남기고 이동(3-3과 함께) | S → 고침(#598) |
| 3-6 | 80 | 테스트 | `features/audience/checkout/model/option-form.ts:136` | 개별 옵션 뒤 수량이 1로 줄면 예/아니오가 옛 공통 답으로 돌아간다 | 2매 개별로 1번 "예" → 잔여 1로 다시 읽음: "아니오"로 전송, 추가금도 빠짐 | 고른 답과 다르게 주문된다. 바뀐 답은 화면에 보인다 | 수량 1이면 첫 티켓의 답을 쓴다 | S → 고침(#598) |
| 3-7 | 75 | 테스트 | `features/audience/checkout/model/useCheckout.ts:145` | 개별 옵션에서 잔여가 다시 늘면 오류 표시 없이 제출이 막힌다 | 주소 3매 · 잔여 2에서 개별 전환 → 잔여 3 → 모두 채우고 [결제하기] | 눌러도 반응이 없다. 매우 드물다 | 수량이 바뀌면 티켓 묶음 수를 맞춘다 | S → 고침(#598) |
| 4-4 | 80 | 테스트 | `features/audience/ticket/model/useTicketDetail.ts:76` | 캐시가 있으면 티켓 상세가 404여도 옛 티켓을 보인다 | 선물중 티켓을 열었다 닫음 → 상대가 받음 → 다시 엶 | 넘어간 티켓이 내 것처럼 보인다. 목록을 다시 읽으면 풀린다 | 404면 데이터가 있어도 없는 것으로 보고 목록을 무효화 | S → 고침(#599) |
| 4-6 | 85 | 테스트 | `features/audience/ticket/ui/TicketGiftButton.tsx:157` | 선물 반환이 `Gift_400_7`로 실패하면 안내 없이 시트가 사라진다 | 반환 시트를 연 동안 입장 처리됨 → [선물 돌려주기] | 실패한 줄 모른다 | 대상을 state로 잡아 둔다(보내기 · 취소 시트와 같게) | S → 고침(#596) |
| 4-7 | 90 | 테스트 | `features/audience/mypage/model/useArchive.ts:19` | 아카이빙에서 연도 조회가 실패하면 연도 탭이 사라진다 | 연도 탭을 누름 → 5xx | 다른 연도로 돌아갈 수 없다. [다시 시도]가 성공하면 돌아온다 | 마지막으로 받은 연도 목록을 따로 둔다 | S → 고침(#599) |
| 5-7 | 92 | 테스트 | `features/hosting/event/model/useEventDashboard.ts:113` · `features/hosting/event/EventDashboardView.tsx:253` | 공연 등록이 `Event_400_7` · `8` · `15`로 실패해도 확인 창이 열린 채다 | 두 매니저 중 한 명이 먼저 등록 → 다른 쪽이 [등록하기] | 창이 이유를 가리고 같은 요청을 되풀이한다 | 세 코드는 창을 닫고 다시 읽은 화면을 보인다 | S → 고침(#600) |
| 5-8 | 80 | 테스트 | `features/hosting/event/ui/SectionEditor.tsx:44` | 본문 이미지를 올리는 중 탭을 바꾸면 이미지가 들어가지 않는다 | 큰 이미지를 고르고 바로 다른 탭 | 안내 없이 이미지가 빠진다 | 업로드 중 탭 전환을 막거나 실패를 알린다 | S → 고침(#600) |
| 5-10 | 80 | 코드 | `features/hosting/event/model/useNewEventWizard.ts:153` | 공연 만들기 Step1의 [더 보기]가 실패 · 로딩을 보이지 않는다 | 호스트가 한 페이지를 넘는 회원 → [더 보기] 5xx | 눌러도 반응이 없어 보인다 | 공용 `infiniteListControls`로 바꾼다 | S → 고침(#599) |
| 6-9 | 80 | 테스트 | `features/hosting/guest/OrdersTab.tsx:64` | 행 하나를 승인 · 거절하면 골라 둔 다른 주문이 모두 풀린다 | 3건 선택 → 넷째 행 [승인] | 다시 골라야 한다 | 이번 요청의 주문만 선택에서 뺀다 | S → 고침(#599) |
| 6-10 | 85 | 테스트 | `features/hosting/guest/model/useBulkOrderActions.ts:255` | 공연 상태 때문에 실패해도 공연을 다시 읽지 않는다 | 표를 연 채 공연이 시작됨 → 행 [승인] | 버튼이 열린 채 같은 실패를 되풀이한다 | 공연 쪽 코드면 공연을 무효화(주문 상세와 같게) | S → 고침(#599) |
| 6-11 | 90 | 테스트 | `features/hosting/qr/model/useCheckInStats.ts:16` · `features/hosting/qr/QrCheckInView.tsx:116` | 입장 통계 재조회가 실패하면 서로 다른 안내 둘이 함께 뜬다 | 숫자가 보이는 채 재조회 5xx | 어느 말이 맞는지 헷갈린다 | "불러오지 못했어요"는 숫자가 없을 때만 | S → 고침(#599) |
| 6-12 | 75 | 코드 | `features/hosting/guest/ui/OrderDetailOverlay.tsx:46` · `features/hosting/guest/model/useOrderDetail.ts:207` | 사유 단계에서 실패하면 눌러도 반응 없는 [거절]이 남는다(**#592 남은 것** — `Order_400_5` · `9` · `30` · `Event_400_5` 뒤에도 생김) | 사유 입력 중 다른 매니저가 먼저 처리 → [거절] | 버튼이 말없이 끝난다. [돌아가기]로 벗어난다 | 허용되지 않게 되면 사유 단계를 닫는다 | S → 고침(#600) |
| 6-13 | 90 | 코드 | `features/hosting/guest/model/useRefundList.ts:61` · `features/hosting/guest/RefundsTab.tsx:123` · `features/hosting/guest/ui/guest-labels.ts:60` | 쓰지 않는 환불 완료 로직과 라벨이 남아 있다 | 해당 없음 | 환불 규칙을 두 곳에서 고치게 된다 | 테스트와 함께 지운다 | S → 고침(#595) |
| 7-4 | 80 | 테스트 | `features/hosting/ticket/model/ticket-form.ts:386` · `features/hosting/ticket/model/useTicketForm.ts:139` | 고치는 사이 티켓이 잠기면 되돌릴 수도 저장할 수도 없다 | 이름을 바꿈 → 그 사이 첫 주문 → 설명도 바꿔 [저장]: 계속 `Ticket_Item_400_14` | 허용되는 변경까지 막힌다. 나갔다 오면 풀린다 | 잠긴 칸은 처음 값으로 되돌리고 본문에서 뺀다 | S~M → 고침(#600) |
| 7-5 | 88 | 테스트 | `features/hosting/ticket/ui/option-sheet-parts.ts:8` | 옵션 닫기 확인 창에서 Esc · 뒤로가기를 누르면 입력이 버려진다 | 새 옵션 입력 → Esc → 확인 창에서 다시 Esc | 옵션 입력을 잃는다 | [닫기]를 눌렀을 때만 버린다 | S~M → 고침(#600) |
| 7-7 | 92 | 테스트 | `features/hosting/ticket/ui/TicketCard.tsx:223` | 옵션을 추가하는 중 티켓이 잠기면 시트가 말없이 사라지고, 풀리면 저절로 열린다 | 추가 시트를 연 사이 주문 → [추가하기] | 실패 이유를 모른다 | 열려 있는 동안 시트를 떼지 않는다 | S → 고침(#600) |
| 7-8 | 92 | 테스트 | `features/hosting/host/HostMembersView.tsx:525` · `features/hosting/ticket/TicketListView.tsx:125` | 초대 대기 목록이 배경 재조회 실패로 사라지고, 티켓 목록은 새 티켓 버튼이 숨는다 | 창 복귀 재조회 502 | 보던 목록을 잃는다. [다시 시도]로 돌아온다 | 데이터가 없을 때만 오류 | S → 고침(#599) |
| 7-9 | 75 | 코드 | `features/hosting/host/ui/ImageCropSheet.tsx:263` | 이미지 자르기에서 키보드로 위치를 옮길 수 없다 | 키보드만으로 자르기 | 가운데로만 자른다 | 영역에 포커스를 주고 화살표 키로 옮긴다 | S → 고침(#595) |
| 7-10 | 75 | 코드 | `features/hosting/host/model/invitation-rules.ts:19` | 쓰지 않는 초대 링크 함수와 옛 문서 행(`patterns.md:766`) | 해당 없음 | 문서가 없는 동작을 현재처럼 적는다 | 지우고 문서를 지금 흐름으로 | S → 고침(#595) |
| 8-2 | 80 | 코드 | `features/shared/auth/KakaoCallbackView.tsx:75` | 가입 창을 ✕ · Esc로 닫으면 콜백 주소가 기록에 남는다 | 신규 회원 카카오 로그인 → Esc → 뒤로가기 | 쓴 인가 코드가 든 주소로 돌아간다 | 오버레이 기록을 먼저 소비한 뒤 `replace` | S → 고침(#596) |
| 8-4 | 80 | 코드 | `features/shared/shell/ShellDrawer.tsx:45` · `features/shared/shell/ShellParts.tsx:33` | 드로어의 알림 벨만 `push`로 이동해 뒤로가기가 한 번 헛돈다 | 모바일 메뉴 → 벨 → 뒤로가기 두 번 | 뒤로가기가 한 번 먹지 않는다 | 드로어에서만 `replace` | S → 고침(#596) |
| 8-5 | 75 | 테스트 | `features/shared/contact/model/contact-link.ts:48` | 기타 · 오픈채팅에 이메일을 적으면 엉뚱한 사이트 링크가 된다 | 기타에 `hello@band.com`: `https://hello@band.com/` | 잘못된 곳으로 간다 | 사용자 정보가 든 주소는 링크로 만들지 않는다. 보안 L10과 같은 함수 | S → 고침(#595) |
| 8-8 | 75 | 코드 | `features/shared/host-home/model/useHostHome.ts:74` | 호스트 홈에서 역할을 잃은 뒤에도 멤버 줄이 남는다 | 보는 중에 내보내짐 → 창 복귀 | 이미 본 멤버가 계속 보인다(새 노출은 없음) | `myRole`이 없으면 `members`를 비운다 | S → 고침(#595) |
| 8-9 | 95 | 코드 | `.claude/docs/api-contract.md:138` | 권한 표의 "호스트 삭제 없음(405)"이 같은 문서 229줄 · 코드와 어긋난다 | 해당 없음 | 문서만 틀렸다. 코드가 맞다 | 표를 고치고 입장 취소 · 공연 취소 행을 더한다 | S → 고침(#595) |

## 4. 신뢰도 50~69 (14)

고치기 전에 재현부터 한다.

| # | 신뢰도 | 파일:줄 | 문제 |
|---|---|---|---|
| 8-3 | 65 | `features/shared/notification/model/useReadNotifications.ts:107` | [모두 읽음] 요청 중에 불러온 다음 페이지가 안 읽음으로 남는다 |
| 4-8 | 65 | `features/audience/mypage/model/useOrderDetail.ts:45` | 거절된 주문을 열어도 벨의 빨간 점이 바로 꺼지지 않는다 |
| 4-10 | 65 | `features/audience/gift/model/useGiftActions.ts:219` | 선물 메모 저장 중에 다시 고친 내용이 저장되지 않는다(칸을 다시 떠나면 저장) |
| 8-7 | 65 | `features/shared/shell/ShellMenuButton.tsx:19` | 메뉴를 처음 여는 동안 두 번 누르면 드로어가 둘 열리고, 로드 실패 안내가 없다 |
| 2-4 | 60 | `ui/components/QrCode/QrCode.tsx:37` | QR 그림 코드를 못 받으면 빈 칸만 남는다(번들러가 한 번 재시도, 닫았다 열면 다시 받음) |
| 8-6 | 60 | `features/shared/notification/model/useReadNotifications.ts:101` | 한 건 읽음 직후 [모두 읽음]이 실패하면 안 읽은 수가 옛 값으로 돌아간다 |
| 2-5 | 55 | `ui/components/BottomSheet/ResponsiveOverlay.tsx:51` | 열린 채 폭이 1024를 넘은 뒤 닫으면 닫힘 전환과 `onExited`가 없다 |
| 2-6 | 55 | `ui/components/ErrorBoundary/ErrorBoundary.tsx:79` | 부모가 다시 그려지면 에러 화면이 새로 마운트돼 포커스를 잃는다 |
| 5-11 | 55 | `features/hosting/event/model/kakao-geocoder.ts:92` | 카카오 주소 변환의 서비스 오류도 "주소를 못 찾음"으로 안내한다(카카오 상태값 미확인) |
| 6-14 | 55 | `features/hosting/qr/ui/useStageFullscreen.ts:22` | 전체화면을 켜자마자 닫으면 브라우저 전체화면이 남을 수 있다 |
| 6-15 | 55 | `features/hosting/qr/ui/CameraScanner.tsx:99` | 카메라 시작이 시간을 넘기면 받은 스트림이 꺼지지 않을 수 있다(실기기 확인 필요) |
| 8-10 | 55 | `features/shared/auth/model/useKakaoLogin.ts:43` | 로그인 링크를 받는 중 다른 화면으로 가도 카카오로 이동한다 |
| 1-5 | 50 | `api/auth-handlers.ts:96` | `dd:refreshedAt`이 미래 시각이면 재발급을 건너뛴다 |
| 3-9 | 50 | `features/audience/home/model/useEventList.ts:77` | 검색어를 치고 바로 카드를 누르면 이동이 취소될 수 있다(재현 안 함) |

**50 미만으로 뺀 것**: 502 · 504를 끊긴 변경으로 보지 않음(patterns의 정의가 TIMEOUT · NETWORK뿐이라 의도대로), 초대 수락 뒤 `['me']` 무효화 범위(추가 요청 정도), 태그 50개 상한(태그가 22종이라 닿지 않음), 카카오 SDK 로드 시간 제한 없음(재현 근거 부족).

## 5. 반복되는 패턴

1. **떠난 화면의 state가 남는다** — Next가 떠난 화면을 `<Activity>`로 숨겨 보존하는데, `bfcacheId` key는 티켓 폼에만 있다. 3-1 · 5-1 · 5-2 · 4-9가 같은 원인이고, 새로 만드는 폼 화면도 같은 문제를 갖게 된다.
2. **`status === 'error'`를 "데이터 없음"으로 읽는다** — TanStack Query v5는 데이터가 있어도 재조회가 실패하면 `error`다. F1 · 4-2 · 4-3 · 6-4 · 6-11 · 7-8. `useEventList.ts`는 이미 맞게 한다.
3. **뒤로가기 기록이 어긋난다** — `useCloseOnBack`은 `open`이 false로 그려질 때만 기록을 정리한다. 2-2 · 2-3 · 4-6.
4. **폼이 열려 있거나 저장하는 동안 바뀐 값을 놓친다** — 서버 값이 바뀐 경우 3-3 · 3-6 · 3-7 · 5-4 · 7-4, 사용자가 이어서 고친 경우 5-5 · 7-3.
5. **한 화면에서 고친 규칙이 옆 화면에 없다** — 5-3은 호스트 설정에서, 5-7은 기본 정보 저장에서, 6-10은 주문 상세에서 이미 해결된 문제다. 고칠 때 같은 꼴을 `src` 전체에서 찾는 단계가 필요하다.
6. **테스트가 놓친 자리** — QR 테스트는 판독 값을 주입해 라이브러리를 거치지 않는다(6-1 · 6-2). e2e에는 "한 번 끝낸 뒤 다시 들어가기"와 "보이는 채로 재조회 실패"가 거의 없다.

## 6. 좋았던 점

- 계층 규칙(`app → features → ui → api → utils`, audience ↔ hosting 분리)과 권한 판정 한 곳(`can`)이 지켜지고 있다.
- 검증 · 변환 · 통계가 순수 함수로 나뉘어 있어 바로 재현하고 확인할 수 있었다.
- 응답이 끊긴 변경을 조회로 확인하는 처리와 멱등 키, 그 근거를 적은 주석이 꼼꼼하다. 남은 문제는 대개 그 바깥 순서에서 나왔다.
- 일정의 자정 넘김 · KST 변환, 통계의 0 나누기처럼 흔히 틀리는 자리는 막혀 있다.

## 7. 고치기 묶음 제안

네 묶음으로 나눈다. 먼저 **A와 D**를 나란히, A가 머지되면 **B와 C**를 나란히 한다. A와 B는 `TicketQrLayer`, A와 C는 폼 화면 · `EventCancelSection`이 겹친다.

| 묶음 | 내용 | 항목 | 예상 범위 |
|---|---|---|---|
| **A. 다시 들어온 화면 · 뒤로가기** | 폼 화면에 `bfcacheId` key, 로그아웃 · 세션 만료 뒤 복원, `useCloseOnBack` 기록 처리, 드로어 | 3-1 · 5-1/7-1 · 1-1/8-11 · 2-2/4-5 · 2-3 · 4-9 · 5-2/7-6 · 8-1 · 4-6 · 8-2 · 8-4 | M — 체크아웃 · 만들기 2 · 설정 3 화면, `useCloseOnBack`과 Modal · 시트, 셸. 오버레이 전체에 닿으므로 뒤로가기 e2e를 넓게 돌린다. patterns §6에 "폼 화면은 `bfcacheId` key" 규칙 추가 |
| **B. 조회 실패 · 목록** | "데이터가 있으면 유지, 없을 때만 오류" 판정 하나로 통일, 무한 목록 멈춤, 표 다시 그리기 · 다시 읽기 | 2-1 · 4-1 · F1 · 4-2 · 4-3 · 6-4 · 6-5 · 6-7 · 6-8 · 4-4 · 4-7 · 5-10 · 6-9 · 6-10 · 6-11 · 7-8 | M — 대부분 한두 줄이지만 화면이 많다. 공용 판정 함수와 `DataTable`, `page.ts`부터 |
| **C. 폼 저장 · 끊긴 요청** | 체크아웃의 결과 모름 처리, 저장 중 입력, 열어 둔 사이 바뀐 서버 값, 확인 창 | 3-2 · 3-3 · 3-4 · 5-3 · 5-4 · 5-5/7-3 · 5-6 · 5-9 · 6-6 · 7-2 · 3-5 · 3-6 · 3-7 · 5-7 · 5-8 · 6-12 · 7-4 · 7-5 · 7-7 | L — 화면마다 규칙이 달라 둘로 나눠도 된다(체크아웃 `3-*` / 호스팅 나머지) |
| **D. QR 스캔 · 정리** | 카메라 중복 제거와 연속 스캔(실기기 확인 필요), 그 밖의 작은 고침 · 죽은 코드 · 문서 | 6-1 · 6-2 · 6-3 · 1-2 · 1-3 · 2-7 · 2-8 · 6-13 · 7-9 · 7-10 · 8-5 · 8-8 · 8-9 | M — QR 셋(6-1 · 6-2 · 6-3)이 먼저. 나머지는 S지만 `/gate-check` 제거는 e2e 51줄을 옮겨야 한다 |

결정이 필요한 것: 6-3(앞 결과를 남길지 함께 보일지 — 디자인), 5-6(v1 본문의 표 · 색을 보존할지).
