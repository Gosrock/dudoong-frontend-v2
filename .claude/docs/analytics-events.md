# GA4 이벤트 · 전환

2027-01-01, 이슈 #840(사용자 결정 "모든 이벤트와 전환 잡을 수 있게"). 바탕(`page_view` · 주소 가리기 · 켜는 조건)은 [`tech-decisions.md`](./tech-decisions.md) §13 "GA4". 이름 · 매개변수의 정본은 코드의 타입 `src/utils/analytics/events.ts`이고, 이 문서는 왜 그렇게 정했는지와 GA에서 어떻게 볼지를 적는다.

## 1. 정한 것 🤖

| 질문 | 답 | 이유 |
|---|---|---|
| "주문 완료"는 언제인가 | **주문이 접수된 때** — `purchase` | 관객이 마지막으로 하는 일이다. 승인은 호스트의 브라우저에서 일어나 관객의 유입 · 깔때기에 이어지지 않는다. 호스트 쪽은 `approve_order`로 따로 센다 |
| `purchase`의 금액은 매출인가 | **아니다. 접수 금액이다** | 거절 · 취소 · 미입금이 들어 있다. 실제 금액은 서버(대시보드)가 정본이다 |
| 무료와 유료 | 이벤트는 하나, `order_kind`로 가른다 — `transfer`(두둥티켓) · `free_approval` · `free_instant` | 깔때기가 같다. 무료는 `value: 0` |
| `transaction_id` | **보내지 않는다** | 주문 식별자라 금지다. 이 값은 GA가 중복을 없애는 데 쓰는데, 우리는 주문 요청이 성공한 때만 보내 새로고침 · 뒤로가기로 겹치지 않는다. 지어낸 번호를 넣으면 중복 제거에 도움이 안 되면서 주문처럼 보인다. 빈 글자도 넣지 않는다 |
| 상품(`items`)은 무엇인가 | **공연**(`item_id` = 공연 번호) | 티켓 종류로 하면 공연 상세(`view_item`)와 주문이 이어지지 않는다 |
| 상품 이름 | 보내지 않는다 | 공연 · 티켓 이름은 호스트가 직접 쓴 글이다. 공연 번호로 찾는다 |
| 환불 | 호스트가 [환불 완료]를 누른 때 `refund` | GA의 뜻("환불이 이뤄짐")에 맞는 때다. 관객의 취소는 `cancel_order` |
| `user_id` · 회원 번호 | 쓰지 않는다 | 금지. 로그인 전후는 같은 쿠키로 이어진다 |

**v1과 이어짐**: v1은 스스로 보낸 이벤트가 없다(`gtag('config')`와 향상된 측정뿐 — 이벤트 함수는 주석 처리). 이름을 맞출 것이 없고, 여기 이벤트는 v2가 열린 날부터 쌓인다.

### 막힌 곳과 이유 (2027-01-02 추가, 사용자 승인 7가지)

| 질문 | 답 | 이유 |
|---|---|---|
| 에러 이름은 | `error_shown`(GA 추천 목록에 맞는 것이 없다) | `exception`은 앱이 터진 것이고, 여기는 서버가 거절해 안내가 뜬 것이다 |
| 에러 코드는 무엇을 보내나 | 모양이 맞는 코드만(`Order_400_9` · `KAKAO_KOE320`) + 정해 둔 코드(`NETWORK` · `BAD_REQUEST` …), 아니면 `UNKNOWN` | 서버가 주는 글자다. 서버 문구(`reason`)는 어디에도 싣지 않는다 |
| 고른 결제 방식도 보내나 | 보낸다(`add_payment_info`) | 처음에 아무것도 골라져 있지 않아 고르는 것이 한 단계다. `purchase`만으로는 "토스를 고르고 그만둔 사람"을 모른다. 방식마다 화면에 한 번 |
| `view_item`에 매진을 넣나 | 아니다. 공연 상태(`event_status`)와 티켓 여부(`ticketing`)만 넣고, 판매 상태는 `view_tickets`로 따로 | 매진은 늦게 오는 티켓 목록이 있어야 안다. 기다리면 그사이 떠난 사람의 `view_item`을 잃는다. 추가 요청은 없다 |
| "판매 예정"은 | `sale_status: no_tickets` | 서버가 판매 기간 밖 티켓을 목록에서 뺀다 — 시작 전인지 끝났는지 구별할 값이 없다 |
| 입장 실패도 `error_shown`인가 | 요청이 실패한 것(4xx · 5xx · 네트워크)은 둘 다, 서버가 답한 결과(이미 입장 등)는 `check_in_fail`만 | 결과는 200 응답이라 에러가 아니다 |

## 2. 이벤트

- **언제**: "성공"은 서버가 성공을 답한 뒤(끊긴 응답을 다시 읽어 성공으로 확인한 것 포함). "화면"은 그 화면의 `page_view` 하나에 한 번.
- **전환** ★ = key event로 표시할 것.
- 모든 이벤트에는 `page_location` · `page_title`이 붙는다(가린 값). **보낸 순간의 화면**이라 응답이 늦으면 옮겨 간 화면이 붙고, 로그인 · 가입 · 탈퇴는 이동한 뒤 화면이 붙는다. 그래서 어느 공연인지는 주소로 가르지 않는다 — 호스트 이벤트는 `event_id`, 관객 이벤트는 `items`의 `item_id`로 본다(둘 다 공연 번호).
- 추천 이름 = GA4가 정해 둔 이름.

### 관객

| 이벤트 | 추천 이름 | 언제 | 매개변수 | 보내는 곳 | 전환 | 답할 질문 |
|---|---|---|---|---|---|---|
| `search` | O | 둘러보기에서 검색어를 적용(화면마다 한 번) | 없음(`search_term` 안 보냄) | `home/model/useEventList` | | 검색을 쓰는가 |
| `view_item` | O | 화면 — 공연 상세 | `items` · `event_status`(`upcoming`·`ongoing`·`past`·`canceled`·`unknown`) · `ticketing`(`yes`·`no`) | `event/model/useEventDetail` | | 어느 공연을, 어떤 상태에서 보는가 |
| `view_tickets` | | 화면 — 티켓 목록이 도착(지난 · 취소된 · 티켓 없는 공연은 안 보냄) | `items` · `sale_status`(`on_sale`·`sold_out`·`not_on_sale`·`no_tickets`) | `event/model/useViewTickets` | | 살 수 없어서 안 사는가 |
| `open_ticket_list` | | 누름 — 모바일 [티켓 구매하기]로 시트를 엶(화면에 한 번). PC는 없다 | `items` | `event/EventDetail/EventDetailView` | | 티켓을 보려고는 하는가 |
| `share` | O | 카카오 창 열림 · 복사 성공 · 기본 공유 성공 · 메시지 누름 | `method`(`kakao`·`copy_link`·`native`·`sms`), `content_type`(`event`·`gift`) | `event/EventDetail/shareEvent`, `gift/GiftActionSections`, `kakao-share/model/kakao-sdk` | | 무엇으로 퍼지는가 |
| `select_item` | O | 누름 — 티켓을 새로 고름 | `items` | `event/model/useTicketSelection` | | 보고 나서 고르는가 |
| `begin_checkout` | O | 화면 — 주문서(살 수 있을 때만) | `currency` · `value` · `items` · `order_kind` | `checkout/model/useCheckout` | | 주문서까지 오는가 |
| `add_payment_info` | O | 누름 — 결제 방식을 고름(방식마다 화면에 한 번 — 골라 둔 채 나갔다 뒤로 돌아오면 새 화면이라 `begin_checkout`과 함께 다시) | `begin_checkout`과 같음 · `payment_type`(`toss_transfer`·`bank_transfer`) | `checkout/model/useCheckout` | | 결제 방식을 고른 뒤 그만두는가 |
| `purchase` | O | 성공 — 주문 접수 | `begin_checkout`과 같음(서버 금액) · `payment_type`(무료는 없음) | `checkout/model/useCheckout` | ★ | 주문하는가, 어디서 온 사람이 |
| `open_toss` | | 토스 앱 열기. 저절로(`auto`) · 누름(`button`), 각각 화면에 한 번. **앱이 열렸는지 · 송금했는지는 모른다** | `method`(`auto`·`button`) | `checkout/ui/TossTransfer` | | 저절로 안 열려 다시 누르는가 |
| `view_toss_qr` | | PC에 송금 QR이 보임(화면에 한 번). 찍었는지는 모른다 | 없음 | 위와 같음 | | PC 주문이 송금까지 가는가 |
| `copy_account` | | 계좌번호 복사 성공(화면에 한 번) | `placement`(`checkout` 결제 화면 · 입금 확인 창, `order` 완료 · 주문상세) | `checkout/ui/PaymentBlocks` | | 어디서 계좌를 가져가는가 |
| `cancel_order` | | 성공 — 내가 취소 | `currency` · `value` · `order_status`(`pending`·`approved`) | `mypage/model/useOrderDetail` | | 승인 전 이탈인가 뒤인가 |
| `login` | O | 성공 — 카카오 로그인 | `method: kakao` | `shared/auth/model/finish-login` | | 로그인 벽에서 이탈하는가 |
| `sign_up_start` | | 가입 창이 뜸 — 새 회원으로 갈린 때. 이 탭에서 로그인 · 가입을 마칠 때까지 한 번(새로고침 · 이메일 동의 왕복 포함) | `method: kakao` | `shared/auth/model/useKakaoCallback` | | 가입 창에서 그만두는가 |
| `sign_up` | O | 성공 — 가입(`login`은 같이 보내지 않는다) | `method: kakao` | 위와 같음 | ★ | 새 회원이 어디서 오는가 |
| `send_gift` | | 성공 — 선물 링크 만듦 | 없음 | `gift/model/useGiftActions` | | 선물을 쓰는가 |
| `accept_gift` · `reject_gift` | | 성공 | 없음 | `gift/model/useGiftLanding` | | 보낸 선물이 받아지는가 |
| `cancel_gift` · `return_gift` | | 성공 | 없음 | `gift/model/useGiftActions` | | 선물이 되돌아오는가 |
| `follow_host` · `unfollow_host` | | 성공 | 없음 | `shared/host-home/model/useHostFollow`, `mypage/model/useFollowingHosts` | | 팔로우가 느는가 |
| `join_group` | O | 성공 — 호스트 초대 수락(이미 멤버면 안 보냄) | `group_id`(호스트 번호) | `host-invitation/model/useHostInvitation` | | 초대가 합류로 이어지는가 |
| `delete_account` | | 성공 — 탈퇴 | 없음 | `mypage/model/useWithdraw` | | 탈퇴가 느는가 |

### 입장(관객 · 호스트)

| 이벤트 | 언제 | 매개변수 | 보내는 곳 | 답할 질문 |
|---|---|---|---|---|
| `check_in` | 성공 — "입장 완료"인 티켓 한 장마다(이미 입장 · 다른 공연은 안 셈) | `method`(`self_qr`·`host_qr`·`ticket_no`·`guest_list`), `event_id`(`self_qr`은 없음) | `checkin/model/useSelfCheckIn`, `qr/model/useHostScan` · `useTicketNoCheckIn`, `guest/model/useIssuedTicketList` | 어느 입장 방법을 쓰는가 |
| `check_in_fail` | 입장하지 못함 — 요청 하나에 한 번. 셀프는 미리보기에서 바로 막힌 것도 센다 | 위와 같음 · `reason`(아래) | 위와 같음(`shared/checkin-result/model/track-check-in`) | 입구에서 왜 막히는가 |

`reason`: 서버 결과 `already_entered` · `other_event` · `canceled` · `gift_pending` · `unknown`, 요청 실패 `invalid_code`(티켓 · 체크인 QR이 아님) · `event_not_open` · `not_my_ticket` · `forbidden` · `not_found` · `network` · `server_error`. 여러 장 중 고르라는 답(`SELECT_TICKET`)은 실패가 아니다. 카메라가 같은 QR을 계속 읽어도 스캔 훅이 요청을 한 번만 보내 쌓이지 않는다. [다시 시도]는 새 요청이라 또 센다.

### 오류(관객 · 호스트)

| 이벤트 | 언제 | 매개변수 | 보내는 곳 | 답할 질문 |
|---|---|---|---|---|
| `error_shown` | 서버 · 네트워크 실패를 알림 — 에러 하나에 한 번(토스트 · 칸 오류 · 결과 화면 모두). 로그인이 풀린 것은 세지 않는다 | `error_code` | `src/api/error-tracking`(`handleError` · `toastError` · 조회 토스트가 부름) | 무엇에 막히는가. 화면은 `page_location`으로 |

**빠지는 것**(2027-01-02 조사):
- 첫 조회 실패("불러오지 못했어요" · 404 · 403 화면)와 `meta.silent` 조회. 결제 화면을 열다 난 실패와 목록의 다음 쪽 실패("더 불러오지 못했어요")도 여기 든다. 이미 본 화면을 다시 읽다 난 실패는 토스트가 떠서 센다.
- 보내기 전 검사(빈 칸 · 동의 안 함 · 입금자명 없음 · 번호 모양 · 토큰이 없거나 깨진 셀프 체크인 주소). 서버에 가지 않아 코드가 없다. 이미지의 형식 · 크기 검사만 코드(`UPLOAD_*`)가 있어 센다.
- 결제 화면을 열 수 없어 공연 상세로 돌아가는 것(매진 · 판매 종료). 공연 상세의 `view_tickets`로 본다.
- 일괄 승인 · 거절의 주문별 실패(표 위 안내), 호스트 초대가 만료 · 취소된 결과 화면.
- 카카오에서 동의를 취소했거나 `state`가 달라 로그인 화면으로 조용히 돌아가는 것.

**주문 · 가입 · 공연 등록의 실패는 빠지지 않는다**: 주문은 결과를 모르는 실패까지, 가입은 칸 오류 · 정지 계정 · 이메일 동의 · 카카오 콜백 실패까지, 공연 만들기 · 등록은 `handleError`로 모두 센다.

### 호스트

| 이벤트 | 추천 이름 | 언제 | 매개변수 | 보내는 곳 | 전환 | 답할 질문 |
|---|---|---|---|---|---|---|
| `create_host` | | 성공 | 없음 | `hosting/shared/model/useCreateHost` | | 호스트가 느는가 |
| `create_event` | | 성공 — 간편 만들기 | `event_id` · `ticketing`(`yes`·`no`) | `event/model/useNewEventWizard` | | 만들기 시작하는가 |
| `save_event_info` | | 성공 — 저장마다 | `event_id` · `section`(`basic`·`detail`) | `event/model/useEventBasicInfo` · `useEventSections` | | 어느 준비에서 멈추는가 |
| `create_ticket` | | 성공 | `event_id` · `order_kind` | `ticket/model/useTicketForm` | | 유료 · 무료 중 무엇을 여는가 |
| `register_event` | | 성공 — 등록(공개) | `event_id` | `event/model/useEventDashboard` | ★ | 공연이 실제로 열리는가 |
| `invite_member` | | 성공 — 한 번 제출에 하나 | `count`(보낸 사람 수) | `host/model/useInviteMembers` | | 함께 운영하는가 |
| `approve_order` · `refuse_order` | | 성공 — 한 번 처리에 하나 | `event_id` · `count` · `method`(`detail`·`list`) | `guest/model/useOrderDetail` · `useBulkOrderActions` | | 승인이 밀리는가, 한꺼번에 하는가 |
| `host_cancel_order` | | 성공 — 승인 뒤 취소 | `event_id` · `currency` · `value` | `guest/model/useOrderDetail` | | |
| `refund` | O | 성공 — [환불 완료] | `event_id` · `currency` · `value` | `guest/model/useOrderDetail` | | 환불이 끝나는가 |
| `cancel_event` | | 성공 — 공연 취소(남은 주문 다시 처리는 안 셈) | `event_id` | `event/model/useEventCancel` | | |

## 3. 깔때기

GA "탐색 > 유입경로 탐색"에서 만든다. 화면 단계는 `page_view`의 페이지 경로로 잡는다.

| 깔때기 | 단계 | 볼 것 |
|---|---|---|
| 주문 | `/events` 또는 `/` → `view_item` → (모바일) `open_ticket_list` → `select_item` → `begin_checkout` → (유료) `add_payment_info` → `purchase` | `order_kind`로 나눠 본다. **PC는 티켓 목록이 늘 보여 `open_ticket_list`가 없다** — 모바일도 본문의 티켓 카드를 바로 누르면 없다. 이 단계는 기기를 모바일로 거른 깔때기에서만 쓴다. 로그인하지 않은 사람은 `select_item`과 `begin_checkout` 사이에 `/login`이 낀다 |
| 송금 | `purchase`(`payment_type`) → `open_toss` 또는 `view_toss_qr` 또는 `copy_account` | 접수만 하고 송금하러 가지 않은 사람. 계좌이체는 주문 **전** 확인 창에서 복사하기도 해 `copy_account`가 먼저 올 수 있다 |
| 가입 | `/login` → `/kakao/callback` → `sign_up_start` → `sign_up` | 가입 창에서 그만두는 사람 = 뒤 두 단계의 차이 |
| 선물 | `send_gift` → `share`(`gift`) | 한 사람 안의 단계만. **받는 사람은 다른 브라우저라** `accept_gift` ÷ `send_gift`는 전체 수로 견준다 |
| 공연 열기 | `/hosting/new/events` → `create_event` → `save_event_info`(`basic`) → `create_ticket` → `register_event` | 티켓 없음 공연은 `create_ticket`이 없다. 며칠에 걸치니 기간을 길게 둔다. 채우는 순서는 자유라 "간접적으로 이어짐"으로 둔다 |

주문 → 승인 → 입장은 사람(브라우저)이 바뀌어 깔때기가 되지 않는다. 수로 견주거나 서버 데이터를 본다.

## 4. 보내지 않는 것

- **금지 값**: 토큰 · `code`/`state` · 주문 UUID와 번호 · 검색어 · 이름 · 이메일 · 전화번호 · 회원 번호 · 계좌 · 입금자명 · 옵션 응답 · 거절 사유 등 직접 쓴 글. 타입이 글자 값을 정해 둔 말과 공개 번호로 묶고, 테스트 도우미(`src/test/analytics.ts`)가 보낸 값마다 모양을 본다.
- **향상된 측정과 겹치는 것**: 스크롤 · 바깥 링크 · 폼 시작은 GA가 스스로 잡는다. 검색은 이름이 다르다 — GA의 `view_search_results`는 검색어가 든 주소로 화면을 **열었을 때**, `search`는 사람이 검색어를 **넣었을 때**다.
- **넣지 않은 것**: 로그아웃, 알림 읽음, 프로필 수정, 티켓 수정 · 삭제, 계좌 입력, 엑셀 저장. 답할 질문이 없거나 서버 데이터로 충분하다. 실패는 처음에 넣지 않았다가 2027-01-02에 `error_shown` · `check_in_fail`로 넣었다(빠지는 것은 §2).
- **`supertoss://` 주소**: 계좌 · 금액이 들어 있다. GA의 바깥 링크 자동 이벤트에 실려도 `redact.ts`가 웹 주소가 아닌 링크(`supertoss:` · `tel:` · `mailto:`)를 통째로 뺀다.

**처리방침과 견줌**: 5장은 GA로 "쿠키 식별자, 방문 페이지 · 이용 기록, 기기 · 브라우저 정보"를 "서비스 이용 분석"에 쓴다고 적고, 9장은 "방문 기록 등 행태정보"라고 적는다. 여기 이벤트는 모두 서비스에서 한 일(이용 기록)이다. 가장 경계에 있는 것은 `purchase` · `cancel_order`의 **금액 · 수량**이다 — 누구의 주문인지 알 수 있는 값이 없고 광고 신호를 껐으므로 이용 기록으로 봤다. 범위를 넘는다고 봐서 뺀 이벤트는 없다.

## 5. 구현 규칙

- 서버 성공 이벤트는 **`useMutation` 옵션의 `onSuccess`에서** `trackEvent`. 요청 하나에 한 번이고 화면을 떠나도 돈다. 나눠 보내는 일괄 처리(승인 · 거절 · 초대)만 다 끝난 뒤 한 번.
- 화면 이벤트는 `trackOncePerScreen` — 다시 그리기 · StrictMode · 쿼리 변경 · 여러 번 누름에 다시 보내지 않는다. 값마다 한 번이면 셋째 인자로 가른다.
- 새로고침 · 바깥 왕복에도 한 번이면 `trackOncePerTab`, 끝나면 `forgetOncePerTab`.
- 실패는 `handleError` · `toastError`를 쓰면 저절로 센다. 화면이 직접 알리면 `trackErrorShown(e)`.
- 곧바로 하드 이동하는 것(로그인 · 가입 · 탈퇴)은 `trackAfterReload` — 탭 저장소에 적어 두고 다음 화면이 보낸다.
- 모두 던지지 않는다. GA가 꺼져 있거나 막혀도 화면은 그대로다.
- 더할 때: `events.ts` 타입 → 부르는 곳 → 테스트(`sentEvents`) → 이 표 → GA에 맞춤 측정기준.

## 6. 운영 쪽에 부탁할 GA 설정

1. **key event 표시**: `purchase` · `sign_up` · `register_event`. `purchase`는 지금 속성에 이미 표시돼 있다(2027-01-01 공개 스크립트로 확인). 나머지는 이벤트가 한 번 들어온 뒤 목록에 나온다.
2. **맞춤 측정기준(이벤트 범위)**: `event_id` · `method` · `content_type` · `order_kind` · `order_status` · `section` · `ticketing`. **2027-01-02에 새로 더한 것**: 아래 표. **맞춤 측정항목**: `count`(표준 단위). 등록한 뒤의 데이터부터 보고서에 나오므로 **v2를 여는 날 전에** 등록한다.

   | 🆕 매개변수 | 뜻 | 이벤트 |
   |---|---|---|
   | `error_code` | 안내가 뜬 실패의 에러 코드 | `error_shown` |
   | `payment_type` | 결제 방식(토스 송금 · 계좌이체) | `add_payment_info` · `purchase` |
   | `placement` | 계좌를 복사한 곳(주문 전 · 후) | `copy_account` |
   | `reason` | 입장하지 못한 이유 | `check_in_fail` |
   | `event_status` | 공연 상세를 열 때 공연 상태 | `view_item` |
   | `sale_status` | 티켓 목록이 왔을 때 판매 상태 | `view_tickets` |

   이미 등록 목록에 있는 `method`(`open_toss`) · `ticketing`(`view_item`)은 값만 늘었다.
3. **향상된 측정**: "브라우저 기록 이벤트에 따른 페이지 변경" 끄기(v2가 열린 뒤 — cutover-runbook §7-1). "사이트 검색" · "양식 상호작용"은 켜 둬도 새지 않지만 쓸모가 적다 — 검색어와 폼 주소를 코드가 지운다. 끄기를 권한다.
4. **"사용자 제공 데이터" 자동 수집 끄기**.
5. 연 뒤 확인: 실시간 보고서에 `purchase`가 한 주문에 한 번 보이는지, 수익 창출 보고서에 금액이 잡히는지. `transaction_id`가 없을 때 그 보고서가 어떻게 되는지는 구글 문서에 없어 실제 데이터로 봐야 한다.
