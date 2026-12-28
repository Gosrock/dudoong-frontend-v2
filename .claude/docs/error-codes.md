# 백엔드 에러 코드

> `Gosrock/DuDoong-Backend` `dev`(`24aa595`, 2026-10-10)의 `*ErrorCode` enum에서 자동 추출했다. 13개 도메인, 200개 코드.
> **2026-10-25 `432cce4` 대조로 손으로 고친 곳**: `AUTH_401_2` 추가·`AUTH_403_2` 의미 변경(#808), `AgreementErrorCode`(#840)·`NoticeErrorCode`(#832) 절 추가. 다시 자동 추출하면 이 표시가 사라지니 그때 이 줄도 고친다.
> **제외 규칙**: 운영 어드민(`/internal-api`) 전용 코드는 v2 화면이 받지 않아 옮기지 않는다 — `ADMIN_400_3`(#803)·`ADMIN_400_4`(#824), `AdminTagErrorCode`(`ADMIN_TAG_*`, #826), `AlimTalkErrorCode`(`ALIMTALK_*`, #842·#854), `Order_400_29`(0원이 아닌 주문의 환불 요청 해제, #828 — 부르는 곳이 운영 어드민뿐), `Notice_400_1`·`Notice_400_2`(공지 작성, #832), `Order_409_1`·`Ticket_Item_409_1`·`USER_409_1`(암호화 변환 배치 — `AdminEncrypt*UseCase`가 `requireSuperAdmin` 뒤에만 던짐, 2026-12-28 소스 확인). 근거는 각 PR의 변경 파일이 `DuDoong-Admin/` 아래이거나 던지는 곳이 운영 어드민 경로뿐인 것.
> v1·v2가 같은 enum을 쓴다. `reason`은 서버가 내려 주는 문장이고, 변경 실패는 이 문장을 그대로 토스트로 보인다(2026-12-27). reason 열은 Backend #1130(2026-12-28 dev 머지)의 새 해요체 문구다. `code`는 동작을 나누는 데 쓴다([`api-contract.md`](./api-contract.md) §1).
> HTTP 열은 enum에 적힌 값이다. **v2에서 호스트 권한 실패 코드는 enum이 400이어도 실제 응답은 403이다**(아래 표시).
> **토큰 없음(쿠키 만료 포함)·정지·탈퇴 계정은 HTTP 401 `AUTH_401_2`**(본문 `status`도 401, #808 — 그 전엔 `AUTH_403_2`에 본문 403). `AUTH_403_2`는 역할 부족(HTTP 403)만이다. `AUTH_403_1`(재발급 실패)은 쿠키를 지우지 않는다. 분기는 HTTP 상태로 한다([`api-contract.md`](./api-contract.md) §1).
> **주문 생성 `Idempotency-Key`(#923 — 2.5.6 스테이징만, 2026-11-02)**: 헤더 형식이 틀리면 400 `BAD_REQUEST`(새 코드 없음). 같은 키 재시도 중 앞 요청이 락을 10초 안에 놓지 않으면 500 `Redisson_500_1`(주문은 생기지 않음), 무료 선착순 확정 중이면 `Order_400_26` — **둘 다 같은 키로 다시**(체크아웃 [결제하기] · [신청하기]를 다시 누르면, `checkout-errors.ts` `retrySameKey`). 티켓 번호 체크인 PQ-2b(#926)는 PQ-2와 같은 코드(`Event_400_27`, 본문 `@NotBlank @Size(max = 20)` 400 `BAD_REQUEST`).
> **#758 L-3(남은 항목)**: `IssuedTicket_400_1`(PQ-5 같은 공연 남의 티켓) 400은 나중에 404로 바뀔 수 있다(백엔드 Develop 기획서 2026-10-25). 바뀌면 이 표와 patterns §24를 고친다.

## AdminErrorCode

| code | HTTP | reason | enum |
|---|---|---|---|
| `ADMIN_403_1` | 403 | 어드민 권한이 필요해요. ADMIN 이상의 역할이 있어야 해요. | `ADMIN_FORBIDDEN` |
| `ADMIN_403_2` | 403 | SUPER_ADMIN 권한이 필요해요. | `ADMIN_SUPER_ADMIN_REQUIRED` |
| `ADMIN_400_2` | 400 | 자기 계정의 상태는 바꿀 수 없어요. | `ADMIN_CANNOT_CHANGE_OWN_STATUS` |
| `ADMIN_400_1` | 400 | 스테이징 서버 설정이 없어요. | `STAGING_SERVER_NOT_CONFIGURED` |
| `ADMIN_409_1` | CONFLICT | 스테이징 서버 상태가 바뀌는 중이에요. 잠시 후 다시 시도해 주세요. | `STAGING_SERVER_STATE_CONFLICT` |
| `ADMIN_503_1` | SERVICE_UNAVAILABLE | 스테이징 서버를 제어하지 못했어요. 권한·네트워크 설정을 확인해 주세요. | `STAGING_SERVER_UNAVAILABLE` |

## GlobalErrorCode

| code | HTTP | reason | enum |
|---|---|---|---|
| `EXAMPLE_404_1` | 404 | 예시를 찾을 수 없어요. | `EXAMPLE_NOT_FOUND` |
| `GLOBAL_400_1` | 400 | 입력한 내용을 다시 확인해 주세요. | `ARGUMENT_NOT_VALID_ERROR` — **정의만 있고 던지는 곳이 없다(소스 확인 @432cce4, 2026-10-26).** 실제 검증 실패(`@Valid`·파라미터·경로 타입)는 400 `code: "BAD_REQUEST"`로 온다. 본문 검증이면 `reason`이 필드→메시지 JSON 문자열(`{"email":"…"}`), 경로 타입 오류면 "요청을 처리할 수 없어요. 입력한 내용을 다시 확인해 주세요."다(Backend #1130 전에는 "Bad Request")(`GlobalExceptionHandler`). 화면에 `reason`을 그대로 보이지 않는다 |
| `AUTH_401_1` | 401 | 로그인 시간이 지났어요. 다시 로그인해 주세요. | `TOKEN_EXPIRED` |
| `AUTH_403_1` | 403 | 로그인 시간이 지났어요. 다시 로그인해 주세요. | `REFRESH_TOKEN_EXPIRED` |
| `AUTH_401_2` | 401 | 로그인이 필요해요. | `ACCESS_TOKEN_NOT_EXIST` (#808, 예전 `AUTH_403_2`) |
| `AUTH_403_2` | 403 | 접근 권한이 없어요. | `ACCESS_DENIED` (#808, 역할 부족만) |
| `AUTH_403_3` | 403 | 허용되지 않은 곳에서 보낸 요청이에요. | `ORIGIN_NOT_ALLOWED` |
| `AUTH_400_1` | 400 | 로그인 요청이 만료됐거나 올바르지 않아요. 다시 로그인해 주세요. | `OAUTH_STATE_MISMATCH` |
| `GLOBAL_401_1` | 401 | 로그인 정보가 올바르지 않아요. 다시 로그인해 주세요. | `INVALID_TOKEN` |
| `GLOBAL_500_1` | 500 | 일시적인 오류가 발생했어요. 문제가 계속되면 고객센터로 문의해 주세요. | `INTERNAL_SERVER_ERROR` |
| `FEIGN_400_1` | 400 | 일시적인 오류가 발생했어요. 잠시 후 다시 시도해 주세요. | `OTHER_SERVER_BAD_REQUEST` |
| `FEIGN_400_2` | 400 | 카카오 로그인을 확인하지 못했어요. 다시 로그인해 주세요. | `OTHER_SERVER_UNAUTHORIZED` |
| `FEIGN_400_3` | 400 | 일시적인 오류가 발생했어요. 잠시 후 다시 시도해 주세요. | `OTHER_SERVER_FORBIDDEN` |
| `FEIGN_400_4` | 400 | 일시적인 오류가 발생했어요. 잠시 후 다시 시도해 주세요. | `OTHER_SERVER_EXPIRED_TOKEN` |
| `FEIGN_400_5` | 400 | 일시적인 오류가 발생했어요. 잠시 후 다시 시도해 주세요. | `OTHER_SERVER_NOT_FOUND` |
| `FEIGN_400_6` | 400 | 일시적인 오류가 발생했어요. 잠시 후 다시 시도해 주세요. | `OTHER_SERVER_INTERNAL_SERVER_ERROR` |
| `Redisson_500_1` | 500 | 요청이 몰려 처리하지 못했어요. 잠시 후 다시 시도해 주세요. | `NOT_AVAILABLE_REDISSON_LOCK` |
| `GLOBAL_500_2` | 500 | 일시적인 오류가 발생했어요. 잠시 후 다시 시도해 주세요. | `SECURITY_CONTEXT_NOT_FOUND` |
| `PAYMENTS_INTERNAL_SERVER` | 500 | 요청을 처리하는 중 오류가 발생했어요. 고객센터로 문의해 주세요. | `TOSS_PAYMENTS_UNHANDLED` |
| `AOP_500_1` | 500 | 일시적인 오류가 발생했어요. 잠시 후 다시 시도해 주세요. | `BAD_LOCK_IDENTIFIER` |
| `FILE_400_1` | 400 | 올릴 수 없는 파일 형식이에요. | `BAD_FILE_EXTENSION` |
| `FILE_400_2` | 400 | 업로드한 이미지를 찾을 수 없어요. 다시 올려 주세요. (이미지 저장 — 백엔드 #1014, 2026-12-12) | `UPLOADED_IMAGE_NOT_FOUND` |
| `FILE_400_3` | 400 | 10MB 이하의 이미지만 올릴 수 있어요. (이미지 저장 — #1014) | `UPLOADED_IMAGE_TOO_LARGE` |
| `FILE_400_4` | 400 | JPG, JPEG, PNG 이미지만 올릴 수 있어요. (이미지 저장 — #1014) | `UPLOADED_FILE_NOT_IMAGE` |
| `INFRA_500_1` | 500 | 일시적인 오류가 발생했어요. 문제가 계속되면 고객센터로 문의해 주세요. | `TOSS_PAYMENTS_ENUM_NOT_MATCH` |
| `GLOBAL_429_1` | 429 | 요청이 너무 많아요. 잠시 후 다시 시도해 주세요. | `TOO_MANY_REQUEST` |

## CartErrorCode

| code | HTTP | reason | enum |
|---|---|---|---|
| `Cart_404_1` | 404 | 장바구니를 찾을 수 없어요. | `CART_NOT_FOUND` |
| `Cart_400_1` | 400 | 장바구니에는 한 종류의 티켓만 담을 수 있어요. | `CART_INVALID_ITEM_KIND_POLICY` |
| `Cart_400_2` | 400 | 옵션 답변을 다시 확인해 주세요. | `CART_INVALID_OPTION_ANSWER` |
| `Cart_400_3` | 400 | 장바구니에서 티켓을 찾을 수 없어요. | `CART_LINE_NOT_FOUND` |
| `Cart_400_4` | 400 | 티켓 옵션에 모두 답해 주세요. | `CART_NOT_ALL_ANSWER` |

## CommentErrorCode

| code | HTTP | reason | enum |
|---|---|---|---|
| `Comment_404_1` | 404 | 응원글을 찾을 수 없어요. | `COMMENT_NOT_FOUND` |
| `Comment_400_1` | 400 | 이 공연의 응원글이 아니에요. | `COMMENT_NOT_MATCH_EVENT` |
| `Comment_400_2` | 400 | 이미 삭제된 응원글이에요. | `COMMENT_ALREADY_DELETE` |
| `Comment_404_2` | 404 | 보여 줄 응원글이 없어요. | `RETRIEVE_RANDOM_COMMENT_NOT_FOUND` |

## CouponErrorCode

| code | HTTP | reason | enum |
|---|---|---|---|
| `Coupon_400_1` | 400 | 이미 있는 쿠폰 코드예요. | `DUPLICATE_COUPON_CODE` |
| `Coupon_400_2` | 400 | 할인율은 100% 이하로 입력해 주세요. | `WRONG_DISCOUNT_AMOUNT` |
| `Coupon_404_1` | 404 | 쿠폰을 찾을 수 없어요. | `NOT_FOUND_COUPON_CAMPAIGN` |
| `Coupon_400_4` | 400 | 이미 발급받은 쿠폰이에요. | `ALREADY_ISSUED_COUPON` |
| `Coupon_400_5` | 400 | 쿠폰이 모두 소진됐어요. | `NO_COUPON_STOCK_LEFT` |
| `Coupon_400_6` | 400 | 지금은 쿠폰을 발급받을 수 없어요. 발급 기간을 확인해 주세요. | `NOT_COUPON_ISSUING_PERIOD` |
| `Coupon_404_2` | 404 | 쿠폰을 찾을 수 없어요. | `NOT_FOUND_COUPON` |
| `Coupon_400_7` | 400 | 내 쿠폰이 아니에요. | `NOT_MY_COUPON` |
| `Coupon_400_8` | 400 | 이미 사용한 쿠폰이에요. | `ALREADY_USED_COUPON` |
| `Coupon_400_9` | 400 | 결제 금액이 할인 금액보다 적어 쿠폰을 쓸 수 없어요. | `SUPPLY_LESS_THEN_DISCOUNT` |
| `Coupon_400_10` | 400 | 최소 결제 금액보다 적어 쿠폰을 쓸 수 없어요. | `SUPPLY_LESS_THEN_MINIMUM` |
| `Coupon_400_11` | 400 | 이미 복구한 쿠폰이에요. | `ALREADY_RECOVERED_COUPON` |

## EventErrorCode

| code | HTTP | reason | enum |
|---|---|---|---|
| `Event_404_1` | 404 | 공연을 찾을 수 없어요. | `EVENT_NOT_FOUND` |
| `Event_400_1` | 400 | 이 공연을 관리할 권한이 없어요. | `HOST_NOT_AUTH_EVENT` |
| `Event_400_2` | 400 | 종료 시각은 시작 시각보다 늦어야 해요. | `EVENT_CANNOT_END_BEFORE_START` |
| `Event_400_3` | 400 | 이미 사용 중인 공연 주소예요. | `EVENT_URL_NAME_ALREADY_EXIST` |
| `Event_400_4` | 400 | 등록된 공연 정보는 수정할 수 없어요. | `CANNOT_MODIFY_OPEN_EVENT` |
| `Event_400_5` | 400 | 지금은 이용할 수 없는 공연이에요. | `EVENT_NOT_OPEN` |
| `Event_400_6` | 400 | 공연 시작 시각이 지나 처리할 수 없어요. | `EVENT_TICKETING_TIME_IS_PASSED` |
| `Event_400_7` | 400 | 아직 채우지 않은 항목이 있어 등록할 수 없어요. | `CANNOT_OPEN_EVENT` |
| `Event_400_8` | 400 | 이미 등록된 공연이에요. | `ALREADY_OPEN_STATUS` |
| `Event_400_9` | 400 | 이미 정산 중인 공연이에요. | `ALREADY_CALCULATING_STATUS` |
| `Event_400_10` | 400 | 이미 종료된 공연이에요. | `ALREADY_CLOSE_STATUS` |
| `Event_400_11` | 400 | 이미 준비 중인 공연이에요. | `ALREADY_PREPARING_STATUS` |
| `Event_400_12` | 400 | 이미 삭제된 공연이에요. | `ALREADY_DELETED_STATUS` |
| `Event_400_13` | 400 | 발급된 티켓이 있는 공연은 삭제할 수 없어요. | `CANNOT_DELETE_BY_ISSUED_TICKET` |
| `Event_400_14` | 400 | 준비 중인 공연만 삭제할 수 있어요. | `CANNOT_DELETE_BY_OPEN_EVENT` |
| `Event_400_15` | 400 | 공연 시작 시각이 지나 등록할 수 없어요. 일정을 바꿔 주세요. | `OPEN_TIME_EXPIRED` |
| `Event_400_16` | 400 | 지금은 공연 상태를 바꿀 수 없어요. | `INVALID_EVENT_STATUS_TRANSITION` |
| `Event_400_17` | 400 | 종료되거나 취소된 공연은 수정할 수 없어요. | `CANNOT_MODIFY_ENDED_EVENT` |
| `Event_400_18` | 400 | 등록된 공연은 티켓 여부를 바꿀 수 없어요. | `CANNOT_CHANGE_HAS_TICKET` |
| `Event_400_19` | 400 | 준비 중인 공연만 삭제할 수 있어요. | `CANNOT_DELETE_NOT_PREPARING_EVENT` |
| `Event_400_20` | 400 | 문의처 형식을 다시 확인해 주세요. | `INVALID_EVENT_CONTACT` |
| `Event_400_21` | 400 | 상세 정보 형식을 다시 확인해 주세요. | `INVALID_EVENT_SECTION` |
| `Event_400_22` | 400 | 이미지를 다시 올려 주세요. | `INVALID_EVENT_IMAGE_KEY` |
| `Event_400_23` | 400 | 태그를 다시 골라 주세요. | `INVALID_EVENT_TAG` |
| `Event_400_24` | 400 | 등록된 공연의 시작 시각은 지금 이후로만 바꿀 수 있어요. | `CANNOT_MOVE_OPEN_EVENT_START_TO_PAST` |
| `Event_400_25` | 400 | 티켓이 있는 공연은 티켓 없음으로 바꿀 수 없어요. | `CANNOT_DISABLE_TICKET_WITH_TICKETS` |
| `Event_400_26` | 400 | 사용할 수 없는 체크인 QR이에요. | `INVALID_CHECK_IN_TOKEN` |
| `Event_400_27` | 400 | 지금은 입장 처리를 할 수 없는 공연이에요. | `CANNOT_CHECK_IN_EVENT_STATUS` |
| `Event_400_28` | 400 | 준비 중인 공연은 취소 대신 삭제해 주세요. | `CANNOT_CANCEL_PREPARING_EVENT` — E-11(Api 2.5.8, #932) |
| `Event_400_29` | 400 | 이미 시작했거나 끝났거나 정산된 공연은 취소 처리할 수 없어요. | `CANNOT_CANCEL_STARTED_EVENT` — E-11 |
| `Event_400_30` | 400 | 취소된 공연이에요. | `EVENT_CANCELED` — 취소된 공연에 주문 · 장바구니 · 승인 · 결제 확정 · 선물(v1 · v2 공통). 체크아웃 `CHECKOUT_ERROR_ACTIONS` |
| `Event_400_31` | 400 | 취소 사유는 1~100자로 입력해 주세요. | `INVALID_EVENT_CANCEL_REASON` — E-11 |
| `Event_400_32` | 400 | 이전 형식의 본문은 그대로 두거나 새 편집기로 다시 써 주세요. | `CANNOT_WRITE_MARKDOWN_SECTION` — PE-6에 `MARKDOWN`으로 보낸 본문이 지금 있는 v1 본문과 다름(Backend #1125) |
| `Event_400_8` | 400 | 여기에서 바꿀 수 없는 공연 상태예요. | `USE_OTHER_API` |

## TicketGiftErrorCode

| code | HTTP | reason | enum |
|---|---|---|---|
| `Gift_404_1` | 404 | 선물을 찾을 수 없어요. | `GIFT_NOT_FOUND` |
| `Gift_400_1` | 400 | 선물할 수 없는 티켓이에요. | `GIFT_NOT_GIFTABLE` |
| `Gift_400_2` | 400 | 이미 선물 중인 티켓이에요. | `GIFT_ALREADY_PENDING` |
| `Gift_400_3` | 400 | 이미 처리된 선물이에요. | `GIFT_NOT_PENDING` |
| `Gift_400_4` | 400 | 내가 보낸 선물은 받을 수 없어요. | `GIFT_OWN_LINK` |
| `Gift_400_5` | 400 | 선물을 받을 수 없는 공연이에요. | `GIFT_EXPIRED` |
| `Gift_400_6` | 400 | 받을 수 없는 선물이에요. | `GIFT_ORDER_INVALID` |
| `Gift_400_7` | 400 | 반환할 수 없는 티켓이에요. | `GIFT_CANNOT_RETURN` |
| `Gift_400_8` | 400 | 선물받은 티켓이 아니에요. | `GIFT_NOT_RECEIVED_TICKET` |
| `Gift_400_9` | 400 | 메모는 50자까지 입력할 수 있어요. | `GIFT_INVALID_MEMO` |

## HostErrorCode

| code | HTTP | reason | enum |
|---|---|---|---|
| `HOST_400_1` | 400 → **v2는 403** | 매니저 이상만 할 수 있어요. | `NOT_MANAGER_HOST` |
| `HOST_400_2` | 400 → **v2는 403** | 이 호스트에 접근할 권한이 없어요. | `FORBIDDEN_HOST` |
| `HOST_400_3` | 400 | 이미 이 호스트의 멤버예요. | `ALREADY_JOINED_HOST` |
| `HOST_400_4` | 400 → **v2는 403** | 마스터만 할 수 있어요. | `NOT_MASTER_HOST` |
| `HOST_400_5` | 400 | 마스터의 권한은 바꿀 수 없어요. | `CANNOT_MODIFY_MASTER_HOST_ROLE` |
| `HOST_400_6` | 400 → **v2는 403** | 아직 초대를 수락하지 않은 멤버예요. | `NOT_ACCEPTED_HOST` |
| `HOST_400_7` | 400 → **v2는 403** | 파트너 호스트만 쓸 수 있는 기능이에요. 제휴를 신청해 주세요. | `NOT_PARTNER_HOST` |
| `HOST_400_8` | 400 | 이미 등록된 슬랙 주소예요. | `DUPLICATED_SLACK_URL` |
| `HOST_400_9` | 400 | 이미 등록됐거나 사용할 수 없는 슬랙 주소예요. 다시 확인해 주세요. | `INVALID_SLACK_URL` |
| `HOST_400_10` | 400 | 마스터로는 지정할 수 없어요. 마스터 양도를 이용해 주세요. | `CANNOT_ASSIGN_MASTER_ROLE` |
| `HOST_400_11` | 400 → **v2는 403** | 매니저는 일반 멤버만 추가하거나 삭제할 수 있어요. | `MANAGER_CAN_MANAGE_GUEST_ONLY` |
| `HOST_400_12` | 400 | 마스터는 삭제할 수 없어요. | `CANNOT_REMOVE_MASTER` |
| `HOST_400_13` | 400 | 가입되지 않은 이메일이에요. | `MEMBER_EMAIL_NOT_FOUND` |
| `HOST_400_14` | 400 | 같은 이메일이 두 번 들어 있어요. | `DUPLICATED_MEMBER_EMAIL` |
| `HOST_400_15` | 400 | 이미 멤버이거나 초대받은 이메일이에요. | `ALREADY_HOST_MEMBER_EMAIL` |
| `HOST_400_16` | 400 | 연락처 형식을 다시 확인해 주세요. | `INVALID_HOST_CONTACT` |
| `HOST_400_17` | 400 | 이미지를 다시 올려 주세요. | `INVALID_HOST_IMAGE_KEY` |
| `HOST_400_18` | 400 | 같은 이메일로 가입된 계정이 여러 개예요. (서버가 돌려주지 않는다 — #581 3번, 화면에 연결하지 않음) | `AMBIGUOUS_MEMBER_EMAIL` |
| `HOST_400_19` | 400 | 만료된 초대 링크예요. | `HOST_INVITATION_EXPIRED` — H-19 · H-20(Api 2.5.7, 백엔드 #933 · 2026-11-04 손으로 더함) |
| `HOST_400_20` | 400 | 이미 사용된 초대 링크예요. | `HOST_INVITATION_ALREADY_USED` — H-19 · H-20(2.5.7) |
| `HOST_400_21` | 400 | 초대할 수 있는 횟수를 넘었어요. 나중에 다시 시도해 주세요. | `HOST_INVITATION_LIMIT_EXCEEDED` — H-16(2.5.7, 호스트 24시간 20건 · 초대한 사람 24시간 50건) |
| `Host_404_1` | 404 | 호스트를 찾을 수 없어요. | `HOST_NOT_FOUND` |
| `HOST_404_2` | 404 | 이 호스트의 멤버가 아니에요. | `HOST_USER_NOT_FOUND` |
| `HOST_404_3` | 404 | 초대 링크를 찾을 수 없어요. | `HOST_INVITATION_NOT_FOUND` — H-18 · H-19 · H-20(없음 · 취소 · 다시 초대해 무효가 된 옛 링크, 2.5.7) |
| `HOST_409_1` | 409 | 더 이상 쓸 수 없는 초대예요. 호스트에게 다시 요청해 주세요. | `HOST_INVITE_NO_LONGER_VALID` — v1 초대 수락(`POST /v1/hosts/{hostId}/join`)만. 초대한 사람이 탈퇴 · 정지 · 강등됨(Backend #1112). v2는 이 API를 부르지 않는다(H-20) |

## IssuedTicketErrorCode

| code | HTTP | reason | enum |
|---|---|---|---|
| `IssuedTicket_404_1` | 404 | 티켓을 찾을 수 없어요. | `ISSUED_TICKET_NOT_FOUND` |
| `IssuedTicket_400_1` | 400 | 내 티켓이 아니에요. | `ISSUED_TICKET_NOT_MATCHED_USER` |
| `IssuedTicket_400_2` | 400 | 취소할 수 없는 티켓이에요. | `CAN_NOT_CANCEL` |
| `IssuedTicket_400_3` | 400 | 입장을 취소할 수 없는 티켓이에요. | `CAN_NOT_CANCEL_ENTRANCE` |
| `IssuedTicket_400_4` | 400 | 취소된 티켓이라 입장할 수 없어요. | `CAN_NOT_ENTRANCE` |
| `IssuedTicket_400_5` | 400 | 이미 입장한 티켓이에요. | `ISSUED_TICKET_ALREADY_ENTRANCE` |
| `IssuedTicket_400_6` | 400 | 이 공연의 티켓이 아니에요. | `ISSUED_TICKET_NOT_MATCHED_EVENT` |
| `IssuedTicket_400_7` | 400 | 엑셀로 내려받을 티켓이 너무 많아요. 필터로 줄여 주세요. | `EXPORT_TOO_MANY_ISSUED_TICKETS` |
| `IssuedTicket_400_8` | 400 | 선물 중인 티켓이에요. | `ISSUED_TICKET_GIFT_PENDING` |
| `IssuedTicket_400_9` | 400 | 아직 입장하지 않은 티켓이에요. | `ISSUED_TICKET_NOT_ENTERED` — Q-3 입장 취소를 입장 전 티켓에(#929, 2.5.7). FE: "입장 전 티켓이에요. 최신 상태를 불러왔어요" + 다시 읽기 |

## OrderErrorCode

| code | HTTP | reason | enum |
|---|---|---|---|
| `Order_400_1` | 400 | 내 주문이 아니에요. | `ORDER_NOT_MINE` |
| `Order_400_2` | 400 | 주문을 처리하지 못했어요. 주문내역을 확인해 주세요. | `ORDER_NOT_VALID` |
| `Order_400_3` | 400 | 이미 처리됐거나 지금 처리할 수 없는 주문이에요. | `ORDER_NOT_PENDING` |
| `Order_400_4` | 400 | 지원하지 않는 결제 방식이에요. | `ORDER_NOT_SUPPORTED_METHOD` |
| `Order_400_5` | 400 | 이미 처리됐거나 취소할 수 없는 주문이에요. | `ORDER_CANNOT_CANCEL` |
| `Order_400_6` | 400 | 이미 취소·환불됐거나 환불할 수 없는 주문이에요. | `ORDER_CANNOT_REFUND` |
| `Order_400_7` | 400 | 승인이 필요한 주문이 아니에요. | `ORDER_NOT_APPROVAL` |
| `Order_400_8` | 400 | 결제 주문이 아니에요. | `ORDER_NOT_PAYMENT` |
| `Order_400_9` | 400 | 취소하거나 환불할 수 있는 기한이 지났어요. | `ORDER_NOT_REFUND_DATE` |
| `Order_404_1` | 404 | 주문을 찾을 수 없어요. | `ORDER_NOT_FOUND` |
| `Order_404_2` | 404 | 주문한 티켓 정보를 찾을 수 없어요. | `ORDER_LINE_NOT_FOUND` |
| `Order_400_10` | 400 | 무료 주문이 아니에요. | `ORDER_NOT_FREE` |
| `Order_400_11` | 400 | 결제 금액은 1,000원 이상이어야 해요. | `ORDER_LESS_THAN_MINIMUM` |
| `Order_400_12` | 400 | 한 번에 한 종류의 티켓만 주문할 수 있어요. | `ORDER_INVALID_ITEM_KIND_POLICY` |
| `Order_400_13` | 400 | 그사이 티켓 옵션이 바뀌어 주문을 처리할 수 없어요. | `ORDER_OPTION_CHANGED` |
| `Order_400_14` | 400 | 탈퇴한 회원의 주문이라 승인할 수 없어요. | `CAN_NOT_DELETED_USER_APPROVE` |
| `Order_400_15` | 400 | 승인을 기다리는 주문까지 더하면 1인 구매 수량을 넘어요. | `APPROVE_WAITING_PURCHASE_LIMIT` |
| `Order_400_16` | 400 | 거절할 수 없는 주문이에요. | `ORDER_CANNOT_REFUSE` |
| `Order_400_17` | 400 | 환불을 요청한 주문이 아니에요. | `ORDER_REFUND_NOT_REQUESTED` |
| `Order_400_18` | 400 | 거절 사유를 다시 확인해 주세요. | `INVALID_REFUSE_REASON` |
| `Order_400_19` | 400 | 엑셀로 내려받을 주문이 너무 많아요. 필터로 줄여 주세요. | `EXPORT_TOO_MANY_ORDERS` |
| `Order_400_20` | 400 | 여기에서 주문할 수 없는 티켓이에요. | `V2_UNSUPPORTED_ORDER_TICKET` |
| `Order_400_21` | 400 | 이 티켓에 쓸 수 없는 결제 방식이에요. | `V2_INVALID_PAYMENT_METHOD` |
| `Order_400_22` | 400 | 입금자명은 1~20자로 입력해 주세요. | `V2_INVALID_DEPOSITOR_NAME` |
| `Order_400_23` | 400 | 옵션 답변을 다시 확인해 주세요. | `V2_INVALID_OPTION_ANSWERS` |
| `Order_400_24` | 400 | 취소할 수 없는 주문이에요. | `V2_ORDER_CANNOT_CANCEL_BY_USER` |
| `Order_400_25` | 400 | 환불받을 계좌를 입력해 주세요. | `V2_REFUND_ACCOUNT_REQUIRED` |
| `Order_400_26` | 400 | 같은 주문을 처리하고 있어요. 잠시 후 주문내역을 확인해 주세요. | `V2_DUPLICATE_ORDER_IN_PROGRESS` |
| `Order_400_27` | 400 | 환불 계좌를 입력할 수 없는 주문이에요. | `V2_REFUND_ACCOUNT_NOT_ALLOWED` |
| `Order_400_28` | 400 | 이미 환불이 끝난 주문이에요. | `V2_REFUND_ALREADY_COMPLETED` |
| `Order_400_30` | 400 | 입장했거나 선물한 티켓이 있어 취소할 수 없어요. | `V2_ORDER_CANNOT_CANCEL_BY_HOST` — PR-5(#929, 2.5.7). FE: 안내 + GR-2 다시 읽기 |
| `Order_400_31` | 400 | 티켓 금액이 바뀌었어요. 바뀐 금액을 확인하고 다시 주문해 주세요. | P11/O-1 `expectedTotalAmount`가 서버 계산과 다름(2.5.30, #1069 2번 · PR #1073 — 주문 · 재고 · 동의 기록 · 요청 키 모두 남지 않음). FE: 확인 창을 닫고 O-0을 다 읽은 뒤 새 금액과 함께 안내, 자동으로 다시 주문하지 않음 |
| `ORDER_BULK_NOT_PROCESSED` | — | 시간이 오래 걸려 처리하지 못했어요. 다시 시도해 주세요. | 에러 응답이 아니라 R-7 · R-8 `results[].errorCode`(#929, 2.5.7 — 20초 상한). FE: 그 주문만 다시 보낸다 |

## AgreementErrorCode (#840, 432cce4)

| code | HTTP | reason | enum |
|---|---|---|---|
| `Agreement_400_1` | 400 | 필수 항목을 확인하고 동의해 주세요. | `AGREEMENT_REQUIRED` — `agreement.enforce=true`일 때만 난다(지금 기본 false). 가입(`ageOver14Confirmed`·`termsAgreed`), 주문(`hostProvisionAgreed`, 두둥티켓이면 `dudoongTicketNoticeConfirmed`), 두둥티켓 생성(`refundObligationAgreed`) |

## NoticeErrorCode (#832, 432cce4)

| code | HTTP | reason | enum |
|---|---|---|---|
| `Notice_404_1` | 404 | 공지사항을 찾을 수 없어요. | `NOTICE_NOT_FOUND` — GA-2 숨김·없는 공지 |

## TicketItemErrorCode

| code | HTTP | reason | enum |
|---|---|---|---|
| `Ticket_Item_404_1` | 404 | 티켓을 찾을 수 없어요. | `TICKET_ITEM_NOT_FOUND` |
| `Option_404_1` | 404 | 옵션을 찾을 수 없어요. | `OPTION_NOT_FOUND` |
| `Ticket_Item_400_1` | 400 | 지금 예매할 수 있는 티켓이 부족해요. | `TICKET_ITEM_QUANTITY_LACK` |
| `Ticket_Item_400_2` | 400 | 티켓 수량을 다시 확인해 주세요. | `TICKET_ITEM_QUANTITY_LESS_THAN_ZERO` |
| `Ticket_Item_400_3` | 400 | 설정할 수 없는 티켓 가격이에요. | `INVALID_TICKET_PRICE` |
| `Ticket_Item_400_4` | 400 | 티켓 수량이 맞지 않아 처리하지 못했어요. 문제가 계속되면 고객센터로 문의해 주세요. | `TICKET_ITEM_QUANTITY_LARGER_THAN_SUPPLY_COUNT` |
| `Option_Group_404_1` | 404 | 옵션을 찾을 수 없어요. | `OPTION_GROUP_NOT_FOUND` |
| `Option_Group_400_1` | 400 | 이 공연의 옵션이 아니에요. | `INVALID_OPTION_GROUP` |
| `Ticket_Item_400_5` | 400 | 이 공연에 해당하는 티켓이 없어요. | `INVALID_TICKET_ITEM` |
| `Item_Option_Group_400_1` | 400 | 이미 적용된 옵션이에요. | `DUPLICATED_ITEM_OPTION_GROUP` |
| `Option_400_1` | 400 | 옵션 답변을 다시 확인해 주세요. | `OPTION_ANSWER_NOT_CORRECT` |
| `Ticket_Item_400_6` | 400 | 1인 구매 수량을 넘었어요. | `TICKET_ITEM_PURCHASE_LIMIT` |
| `Item_Option_Group_400_2` | 400 | 지금은 옵션을 바꿀 수 없어요. | `FORBIDDEN_OPTION_CHANGE` |
| `Ticket_Item_400_7` | 400 | 삭제할 수 없는 티켓이에요. | `FORBIDDEN_TICKET_ITEM_DELETE` |
| `Option_Group_400_2` | 400 | 삭제할 수 없는 옵션이에요. | `FORBIDDEN_OPTION_GROUP_DELETE` |
| `Ticket_Item_400_8` | 400 | 입금받을 계좌를 입력해 주세요. | `EMPTY_ACCOUNT_INFO` |
| `Ticket_Item_400_9` | 400 | 이 티켓에 쓸 수 없는 승인 방식이에요. | `INVALID_TICKET_TYPE` |
| `Ticket_Item_400_3` | 400 | 제휴된 호스트만 유료 티켓을 만들 수 있어요. | `INVALID_PARTNER` |
| `Item_Option_Group_400_3` | 400 | 적용되지 않은 옵션이에요. | `NOT_APPLIED_ITEM_OPTION_GROUP` |
| `Item_Option_Group_400_4` | 400 | 무료 티켓에는 유료 옵션을 붙일 수 없어요. | `FORBIDDEN_OPTION_PRICE` |
| `Item_Option_Group_400_5` | 400 | 옵션은 티켓마다 10개까지 추가할 수 있어요. | — |
| `Option_Group_400_3` | 400 | 설정할 수 없는 추가 가격이에요. | `INVALID_OPTION_PRICE` |
| `Ticket_Item_400_10` | 400 | 지금은 판매 중인 티켓이 아니에요. | `TICKET_ITEM_NOT_ON_SALE` |
| `Ticket_Item_400_11` | 400 | 두둥티켓과 무료티켓만 만들거나 수정할 수 있어요. | `UNSUPPORTED_V2_TICKET_PAY_TYPE` |
| `Ticket_Item_400_12` | 400 | 티켓 없는 공연에는 티켓을 만들 수 없어요. | `TICKET_DISABLED_EVENT` |
| `Ticket_Item_400_13` | 400 | 판매 기간을 다시 확인해 주세요. | `INVALID_TICKET_SALE_PERIOD` |
| `Ticket_Item_400_14` | 400 | 주문이 들어온 티켓은 설명, 판매 기간, 재고 공개, 1인 구매 수량만 바꾸거나 수량을 늘릴 수 있어요. | `FORBIDDEN_SOLD_TICKET_ITEM_CHANGE` |
| `Ticket_Item_400_15` | 400 | 티켓 입력값을 다시 확인해 주세요. | `INVALID_TICKET_ITEM_FIELD` |
| `Ticket_Item_400_15` | 400 | 티켓 입력값을 다시 확인해 주세요. | `TICKET_ITEM_NULL_FIELD` |
| `Ticket_Item_400_16` | 400 | 공개된 공연에는 티켓이 최소 1개 있어야 해요. 판매를 멈추려면 판매 중단을 이용해 주세요. | (Api 2.5.15, 백엔드 #956 · PR #960 — 등록된 티켓 있음 공연의 마지막 티켓 삭제. 판매 중단 티켓도 셈. 화면은 메시지 그대로 + 목록 다시 읽기, 마지막 티켓 ⋮ 메뉴는 삭제 대신 판매 중단 — 이슈 #274 §1-2) |
| `Ticket_Item_400_17` | 400 | 계좌번호는 숫자와 하이픈만 입력해 주세요. | 티켓 입금 계좌번호 형식(2.5.30, #1069 8번 · PR #1074). 저장된 값과 같으면 검사하지 않고, 잠긴 티켓에서 틀린 형식으로 바꾸면 `Ticket_Item_400_14`보다 먼저. FE: 계좌번호 칸 에러 |
| `Option_Group_400_4` | 400 | 주관식과 네/아니오 옵션만 만들 수 있어요. | `UNSUPPORTED_V2_OPTION_TYPE` |
| `Option_Group_400_5` | 400 | 주문이 들어온 티켓에 붙은 옵션은 이름과 설명만 수정할 수 있어요. | `FORBIDDEN_LOCKED_OPTION_CHANGE` |
| `Option_Group_400_6` | 400 | 옵션 설명은 50자까지 입력할 수 있어요. | `INVALID_OPTION_DESCRIPTION` |

## UserErrorCode

| code | HTTP | reason | enum |
|---|---|---|---|
| `USER_400_1` | 400 | 이미 가입한 회원이에요. | `USER_ALREADY_SIGNUP` |
| `USER_403_1` | 403 | 이용이 제한된 계정이에요. | `USER_FORBIDDEN` |
| `USER_403_2` | 403 | 이미 탈퇴한 회원이에요. | `USER_ALREADY_DELETED` |
| `USER_404_1` | 404 | 회원 정보를 찾을 수 없어요. | `USER_NOT_FOUND` |
| `USER_400_2` | 400 | 휴대전화 번호가 올바르지 않아요. 고객센터로 문의해 주세요. | `USER_PHONE_INVALID` |
| `USER_400_3` | 400 | 휴대전화 번호가 없어 알림톡을 보낼 수 없어요. | `USER_PHONE_EMPTY` |
| `USER_400_4` | 400 | 닉네임은 공백만으로 지을 수 없어요. | `USER_NAME_INVALID` |
| `USER_400_5` | 400 | 이미지를 다시 올려 주세요. | `USER_PROFILE_IMAGE_KEY_INVALID` |
| `USER_400_6` | 400 | 마스터인 호스트가 있어 탈퇴할 수 없어요. 마스터를 양도한 뒤 탈퇴해 주세요. | `USER_HOST_MASTER_CANNOT_WITHDRAW` |
| `USER_400_7` | 400 | 탈퇴한 계정은 바꿀 수 없어요. | `USER_DELETED_STATE_IMMUTABLE` — 운영 어드민의 역할 · 상태 · 이름 변경만, v2 화면에서는 나지 않는다 |
| `USER_400_8` | 400 | 같은 이메일로 가입된 계정이 여러 개라 이메일로 찾을 수 없어요. 고객센터로 문의해 주세요. | `USER_DUPLICATED_EMAIL` |
| `USER_400_9` | 400 | 카카오 계정 이메일 제공에 동의해야 가입할 수 있어요. | `USER_KAKAO_EMAIL_REQUIRED` — 가입 id_token에 이메일 없음(Backend #991 `214dad9`, Frontend #444) |
| `USER_400_10` | 400 | 닉네임은 2~7자로 입력해 주세요. | `USER_REGISTER_NAME_LENGTH` — 가입 닉네임 길이 · 공백뿐, 서버 설정을 켰을 때만(Backend #1071, Frontend #274) |
| `USER_400_11` | 400 | 마지막 최고 관리자는 탈퇴할 수 없어요. 다른 최고 관리자를 지정한 뒤 탈퇴해 주세요. | `USER_LAST_SUPER_ADMIN_CANNOT_WITHDRAW` — 회원 탈퇴. 마지막 SUPER_ADMIN 계정만(Backend #1081). 서버 문구 토스트 |

## KakaoKauthErrorCode

| code | HTTP | reason | enum |
|---|---|---|---|
| `KAKAO_KOE101` | 400 | 카카오 로그인을 마치지 못했어요. 처음부터 다시 로그인해 주세요. | `KOE101` |
| `KAKAO_KOE009` | 400 | 카카오 로그인을 마치지 못했어요. 처음부터 다시 로그인해 주세요. | `KOE009` |
| `KAKAO_KOE010` | 400 | 카카오 로그인을 마치지 못했어요. 처음부터 다시 로그인해 주세요. | `KOE010` (2026-10-31 백엔드 #887 @c80a3b73 — 전에는 `KAKAO_KOE101`로 중복) |
| `KAKAO_KOE303` | 400 | 카카오 로그인을 마치지 못했어요. 처음부터 다시 로그인해 주세요. | `KOE303` |
| `KAKAO_KOE319` | 400 | 카카오 로그인을 마치지 못했어요. 처음부터 다시 로그인해 주세요. | `KOE319` |
| `KAKAO_KOE320` | 400 | 카카오 로그인을 마치지 못했어요. 처음부터 다시 로그인해 주세요. | `KOE320` |
| `KAKAO_KOE322` | 400 | 카카오 로그인을 마치지 못했어요. 처음부터 다시 로그인해 주세요. | `KOE322` |
| `KAKAO_KOE_INVALID_REQUEST` | 400 | 카카오 로그인을 마치지 못했어요. 처음부터 다시 로그인해 주세요. | `KOE_INVALID_REQUEST` |
| `KAKAO_KOE400` | 400 | 카카오 로그인을 마치지 못했어요. 처음부터 다시 로그인해 주세요. | `KOE400` |
| `KAKAO_KOE401` | 400 | 카카오 로그인을 마치지 못했어요. 처음부터 다시 로그인해 주세요. | `KOE401` |
| `KAKAO_KOE402` | 400 | 카카오 로그인을 마치지 못했어요. 처음부터 다시 로그인해 주세요. | `KOE402` |
| `KAKAO_KOE403` | 400 | 카카오 로그인을 마치지 못했어요. 처음부터 다시 로그인해 주세요. | `KOE403` |
