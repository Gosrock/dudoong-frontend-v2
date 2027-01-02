# 아이콘

Figma 「디자인 시스템」 파일의 `ic` 컴포넌트 세트(`36:178`)와 세트 밖 낱개 `ic/ticket/filled/24`(`183:1130`)에서
뽑은 SVG를 `<Icon />`으로 쓴다(2027-01-03 기준 79종 118개 — 햄버거 메뉴 `menu-*` 5개 더함. 2027-01-02 기준 74종 113개 — 주문상세 문의 버튼의 헤드셋 `chat` filled(gui `I2360:18357;1115:1320`, DS `ic_chat` filled 24) · 호스트 홈 제목 옆 좁은 꺾쇠 `chevron-right-narrow` 20(gui `741:30925`) · 알림함 호스트 창의 `people` filled(`2371:43561`)와 화면이 20 틀에 따로 그린 `search` · `check` 20, 손그림 원 `circle-*-v2` filled 더함. 2026-12-25 판 기준 72종 106개 — `lock` filled 더함. 2026-11-15 판 기준 71종 99개 — `youtube` filled 더함. 2026-11-08 밤 판 기준 67종 95개 — `github` filled · `instagram` gray 더함. 그 전 66종 93개 — 세트 밖 낱개 `lightbulb`·`important` 24, ic_v2의 gift filled 5종·`link` 포함, 새 세트 `ic_add host` · `ic_add concert` outline 24).
`lucide-react`는 쓰지 않는다(`.claude/docs/design-system.md` §4). 라이선스 고지는 루트 `THIRD_PARTY_NOTICES.md`.

```tsx
<Icon name="home" />                              // outline 24 (기본값)
<Icon name="home" variant="filled" />
<Icon name="chevron-down" size={12} />
<Icon name="chevron-left" size={20} />
<Icon name="notification-on" title="새 알림" />   // title이 있으면 role="img", 없으면 aria-hidden
```

- 색은 `currentColor`(부모 `color`)를 따른다. 다색 아이콘 8개(`chat`, `important`, `instagram`, `lightbulb`, `youtube`(빨강 · 흰색 모두 고정),
  `notification-on`, `settings` filled, `ticket-alert`)는 본문만 `currentColor`이고 강조색은 고정이다.
- Figma에 있는 (name, variant, size) 조합만 타입 검사를 통과한다(`registry.ts`의 `IconSpec`).

## 파일

| 파일                                               | 내용                                       |
| -------------------------------------------------- | ------------------------------------------ |
| `svg/<key>-<outline\|filled>-<12\|16\|20\|24>.svg` | 원본(정리된 SVG). 직접 고쳐도 된다         |
| `generate.mjs`                                     | `svg/` → `registry.ts` 생성기(의존성 없음) |
| `registry.ts`                                      | 생성 파일. 직접 고치지 않는다              |
| `Icon.tsx`                                         | 컴포넌트                                   |

## 다시 뽑기

1. Figma에서 `ic` 세트의 변형을 SVG로 내보낸다(내보내기 이름은 기본값 `name=…, type=…, size=…` 그대로 둔다).
   REST로 받을 때는 `GET /v1/images/0QD9tGSt8ZciDqe7ol2gYH?ids=<노드 id,…>&format=svg`가 준 주소를 받아 같은 이름으로 저장한다.
   - **`ticket` filled는 세트 밖이다**(2026-10-25에 세트에서 빠져 낱개 컴포넌트 `ic/ticket/filled/24` `183:1130`이 됐다).
     세트만 내보내면 빠지므로 이 노드를 따로 내보내 `ticket-filled-24.svg`로 저장한다.
   - **`lightbulb` 24도 세트 밖 낱개 컴포넌트다**(지금은 `lightbulb2` `1325:2183`) — 따로 내보내 `lightbulb-outline-24.svg`로 저장한다(다색).
   - 2026-10-31 판에서 `gift` 12가 세트에서 빠졌다(코드에서도 지움). `gift cancle`은 `gift-cancel`로 저장한다.
   - 섹션 "ic_v2 (인스턴스 스왑용)"(`740:1168`)의 `ic_<이름>` 세트는 2026-11-01 판에서 공개됐다. 그림은 `ic` 세트와 같고
     **새 그림만 ic_v2에 있다** — `ic_gift`·`ic_gift-return`·`ic_gift-cancle` filled 24(`739:1928`·`739:1917`·`739:1318`),
     `ic_link` 24(`760:2838`). 이 넷은 ic_v2에서 따로 내보내 `<key>-<type>-24.svg`로 저장한다(이름은 `ic` 체계 그대로).
   - 2026-11-07 판에서 ic_v2에 `ic_gift_waiting`·`ic_gift_done` filled 24(`811:32`·`811:68`, 예매자 관리 선물 상태)가 생겼다 —
     `gift-waiting-filled-24.svg`·`gift-done-filled-24.svg`로 저장한다(받음의 초록 레이어는 숨김이라 단색). 같은 판의
     `ic_add host`·`ic_add concert` outline 24(`805:1168`·`805:1183`)는 쓰는 GUI 구현 화면이 없어 아직 넣지 않았다(design-system §8 반영 대기).
   - 2026-11-08 판에서 ic_v2에 `ic_list`·`ic_image`(#188, 상세정보) · `ic_trash`·`ic_edit_2`(#189) filled 24(`850:510`·`850:527`·`850:546`·`850:555`)가 생겼다 —
     `list-filled-24.svg`·`image-filled-24.svg`·`trash-filled-24.svg`·`edit-2-filled-24.svg`. **변형 틀이 18×18(선 1.5)** 이라
     24 아이콘의 0.75배로 그려진 것으로 보고, scale 2 내보내기(36 좌표, 선 3)를 `<g transform="scale(0.6666667)">`로 24 틀에 넣었다(선 2 — 다른 24 아이콘과 같다).
     `ic_trash`는 Figma가 `brand/accent` 빨강이지만 단색이라 `currentColor` — 쓰는 곳이 색을 준다. 같은 판의 `ic_expand` outline 24(`857:567`, 24×28 틀)는
     이슈가 없고 쓰는 GUI 구현 화면이 없어 넣지 않았다(design-system §8 반영 대기).
   - 2026-11-08 밤 판에서 새 세트 `ic_github`(`863:48`, filled 24)와 `ic_instagram`의 새 변형 `type=gray`(`863:10`, 단색)가 생겼다(공연홈 푸터) —
     `github-filled-24.svg` · `instagram-gray-24.svg`. **변형 이름 `gray`** 는 생성기 파일 규칙에 더했다(`<Icon name="instagram" variant="gray" />`, 단색이라 `currentColor`).
     같은 판의 `ic_camera` · `ic_camera_disable` outline 24는 쓰는 GUI 구현 화면이 없어 넣지 않았다(design-system §8 반영 대기).
   - 2026-11-15 판(#251)에서 `ic_link` 24(`760:2838`)의 안쪽 그림이 21.9 → 18로 줄었다(틀 24 그대로, 가운데) —
     같은 노드를 다시 내보내 `link-outline-24.svg`를 바꿨다.
   - 2026-11-15 판의 새 세트 `ic_youtube` filled 24(`946:1465`, 다색 — 빨강 · 흰색 고정)를 `youtube-filled-24.svg`로 넣었다(호스트 홈 연락처, `p5c-gui-host-home`).
   - 2026-12-19 판(#542 · #543 햄버거바)에서 ic_v2 세트에 filled 24가 생겼다 — `ic_order-detail`(`1119:1167`) · `ic_favorite`(`791:2061`) ·
     `ic_archiving`(`1128:1167`) · `ic_add host`(`1128:1173`) · `ic_add concert`(`1128:1176`) · `ic_update`(`1133:49`)를 `<key>-filled-24.svg`로 넣었다(단색).
     **`settings-filled-24.svg`는 ic_v2 `ic_settings` filled(`740:1356` — 검정 톱니 단색)로 바꿨다** — 옛 ic 세트 `Settings` filled(회색 원 배경, 다색)는
     코드에서 쓰는 곳이 없었고 GUI 햄버거바가 ic_v2 판을 쓴다. 다시 뽑을 때 ic 세트 것으로 덮어쓰지 않는다.
   - 2026-12-25 판의 새 세트 `ic_lock`(`1164:20`)에서 filled 24(`1164:21`, 단색)를 `lock-filled-24.svg`로 넣었다(#622 상세 정보 "판매정보" 탭).
     outline 24(`1164:38`)는 쓰는 화면이 없어 넣지 않았다(design-system §8 반영 대기).
   - **컨셉(손그림) 아이콘은 일반 아이콘과 다른 아이콘이다**(사용자 결정 2027-01-03). ic_v2는 두 그림을 한 세트에 넣고 `type=concept*`로만 나누지만,
     코드에서는 키를 나눈다 — 일반은 `<key>`, 컨셉은 **`<key>-concept`**(`type=concept-filled`·`concept-outline(d)` → `filled`·`outline`, 구분 없는 `concept`은 일반 쪽과 같은 변형).
     **어느 쪽을 쓸지는 그 자리의 시안이 정한다** — Ready 프레임의 인스턴스 변형(`type=`)을 확인한다. 시안이 없는 자리는 일반. 한쪽 그림으로 다른 쪽 파일을 덮어쓰지 않는다.
     2027-01-02(`icon-swap`)에 컨셉으로 일반 파일을 덮어썼다가 2027-01-03에 되돌리고 나눴다. 자리별 표는 아래 "컨셉을 쓰는 자리".
   - `archiving-concept`은 outline · filled가 같은 그림(`1285:3370`). `image-concept` · `trash-concept`은 틀 18을 24로 키웠다.
     `ic_branding_close`(`740:1247` · `740:1249`)는 `branding-close` 24 · 12(햄버거 메뉴 · 선택 칩 · 공연준비 홈 모바일 검색 · PC 공연 상세 고른 티켓). 그 밖의 닫기는 `close` 그대로.
     `circle-*` · `clock` · `favorite` · `edit`는 컨셉 변형 없이 기본 그림 자체가 바뀐 것이라 그대로 둔다.
   - **`menu-*` outline 24(2027-01-03, #911)**: 세트 `햄버거바 아이콘`(`1339:2797`)의 다섯 변형 — `menu-order`(`1339:2792`) · `menu-favorite`(`1339:2793`) ·
     `menu-archiving`(`1339:2794`) · `menu-notice`(`1339:2795`) · `menu-log-out`(`1339:2796`). 로그인 햄버거 메뉴에만 쓴다 — 같은 뜻의 `ic` 아이콘과 그림이 다르다.
     컬러 바로가기 그림 세 개(`햄버거바 아이콘2` `1339:2801`)는 `src/ui/illustrations/menu-*.svg`다.
   - 2027-01-03: `important` · `lightbulb`를 새 그림 `important2`(`1321:2077` 확성기) · `lightbulb2`(`1325:2183`)로 바꿨다. 파일 이름은 그대로, 다시 뽑을 때 옛 노드로 덮지 않는다.
   - 세트 밖 낱개 프레임 `ic`(`662:722`·`662:726`)·`icon/music-4`(`662:730`)는 2026-10-31에 지워졌다.
2. 파일을 `src/ui/icons/svg/`에 넣는다(같은 키의 기존 파일은 지운다).
3. `node src/ui/icons/generate.mjs`
   - Figma 이름 파일을 `<key>-<type>-<size>.svg`로 바꾼다(이름 대응표는 `generate.mjs`의 `FIGMA_NAME_MAP`).
   - width/height 제거, 단색은 `currentColor`, 다색은 본문 잉크색(`#141413`)만 `currentColor`, id에 파일 이름 접두사.
   - viewBox가 `0 0 <size> <size>`가 아니면 경고한다.
4. 스토리북 Icon 스토리의 `Gallery`에서 눈으로 확인한다.

### 컨셉을 쓰는 자리 (2027-01-03 Ready 프레임 552개 전수)

| 자리                                                                          | 키                                                                       |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| 호스팅 사이드바 메뉴 · "공연 페이지 보기"                                     | `dashboard` · `info` · `detail` · `ticket` · `people` · `qr` · `pop-out` |
| QR 체크인 카메라 · 막힘, 모바일 프로필 사진 버튼                              | `camera` · `camera-disable`                                              |
| 기본 정보 · 상세 정보 [미리보기]                                              | `preview`                                                                |
| 호스트 홈 설정 톱니                                                           | `settings`(filled)                                                       |
| 호스트 연락처(전화 · 메일 · 오픈채팅 · 기타 · 호스트 홈)                      | `phone` · `mail` · `open-chat` · `link` · `home`                         |
| 선물 링크 공유 버튼(모바일 시안 기준 — PC 시안은 옛 일반 그림)                | `mail` · `open-chat` · `link`                                            |
| 공연 상세 장소 · 출연(`759:12772` 기준 — 매진 · 연락처 프레임은 옛 일반 그림) | `location` · `music`                                                     |
| 알림함 호스트 창의 주문 알림                                                  | `order-detail`(filled)                                                   |

이 밖의 자리(상단 바 메뉴 · 벨 · 티켓, 뒤로가기, 날짜 칸, 계정 메뉴, 복사 버튼, 에디터 도구 막대의 사진 · 삭제, 푸터 오픈채팅, 관객 알림)는 시안이 일반 그림이다.

### Figma 이름 → 키

| Figma                                              | 키                                                              |
| -------------------------------------------------- | --------------------------------------------------------------- |
| `notificatio_onn`                                  | `notification-on`                                               |
| `Ticket`(2026-10-25부터 `ticket`) / `Ticket-alert` | `ticket` / `ticket-alert`                                       |
| `Settings`                                         | `settings`                                                      |
| `up down`                                          | `up-down`                                                       |
| `order detail`                                     | `order-detail`                                                  |
| `open chat`                                        | `open-chat`                                                     |
| `image_add`                                        | `image-add`                                                     |
| 나머지                                             | 소문자·공백은 `-`(`pop out` → `pop-out`, `log out` → `log-out`) |

### 손으로 고친 파일 — 다시 뽑을 때 덮어쓰지 말 것

Figma 원본이 고쳐지기 전까지는 아래 두 파일을 새 내보내기로 바꾸지 않는다.

- `home-outline-24.svg` (`120:972`): `SVG_STRING` 내보내기에서 바깥 윤곽(windingRule NONE 경로)이 빠지고
  문만 나온다. `home` filled(`120:975`) 경로가 같은 중심선이므로 그 경로를 선 2px로 그려 만들었다
  (Figma PNG와 비교 확인).
- `ticket-alert-outline-24.svg` (`1309:1866`, 옛 `213:34`): 배지가 틀 밖으로 나가 27×31로 뽑힌다(`translate(0.309 -5.025)`로 되돌림). 티켓은 24 틀 좌표로 되돌리고
  배지(지름 8, 중심이 오른쪽 위 모서리)는 `overflow="visible"`로 틀 밖에 그대로 둔다 — Figma 모양과 같다.
