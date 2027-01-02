# DuDoong v2 — 디자인 시스템과 컴포넌트 구현

> 2026-10-15 작성. Figma "디자인 시스템" 파일(`0QD9tGSt8ZciDqe7ol2gYH`)의 🎨Foundation 6페이지와 🧩Components 16페이지(+ 빈 "Page 22", 표지 "Thumbnail")를 `figma-console` MCP로 읽고 썼다. 같은 날 검증 루프 3회로 Figma를 다시 읽어 고쳤다(§7 검증 기록).
> **디자이너가 작업 중인 파일이다.** 값과 이름은 바뀔 수 있다. P1·P2를 시작할 때 다시 읽고 이 문서를 갱신한다. "Sample GUI" 페이지(프레임 96개)는 사용 컴포넌트 목록만 봤다(§6).
> 2026-10-25 갱신: 같은 파일의 2026-10-25T09:12Z 판을 2026-10-14T17:51Z 판(버전 `2410274134017083703`, 이 문서를 쓰기 직전)과 비교해 반영했다 — 새 페이지 "┗ Menu"(`538:1497`), 호스팅 PC 컴포넌트(§3 "호스팅 PC·대시보드 컴포넌트"), Button 상태 변형, Tabs·Concert state chip 변경, 아이콘 추가, 호스팅 그리드(§2). 텍스트 스타일·Typography 페이지는 바뀌지 않았다. 코드에 미치는 것은 [`implementation-log.md`](./implementation-log.md) "2026-10-25 디자인 시스템 변경으로 생긴 코드 수정 거리"(§7 검증 기록).
>
> **2026-10-31 갱신**: 같은 파일의 지금 판(버전 `2416497620013456256`, 2026-10-31T13:25Z)을 2026-10-25T09:12Z 판(`2414196346463123931`)과 비교했다(`ds_diff.py`) — 변수는 Desktop Bridge로 이름·값을 모두 읽었다. 무엇이 바뀌었나와 코드 반영 거리는 §8. 페이지 "┗ Tag"가 "┗ Chip"이 됐고 새 칩 `tag_v2`가 생겼다.
>
> **2026-11-01 갱신**: 지금 판(버전 `2416533563521197729`, 2026-10-31T16:15Z)을 10-31T13:25Z 판과 비교했다 — `Design: 디자인 시스템` 이슈 5개(#23 Box · #25·#26 Radio · #27 Toggle · #28 다이얼로그, 첫 플러그인 이슈)와 이슈 없는 변경(Button 아이콘 슬롯·primary 2 글자만 변형, ic_v2 세트 공개·gift filled, 모서리 17 → 16, Top app bar 공연 전환형 오른쪽 패딩). 변수·텍스트·이펙트 스타일은 바뀌지 않았다(Desktop Bridge로 다시 읽음). §8.
>
> **2026-11-01 갱신(2)**: 지금 판(버전 `2416531042358919300`, 2026-10-31T16:22Z)을 16:15Z 판과 비교했다 — `Design: 디자인 시스템` 이슈 #36(Top app bar spacing 토큰). Top app bar 7변형의 패딩·간격이 변수 `Space/4`(16)·`Space/5`(24)에 묶였고 숫자는 그대로다. 앞 갱신이 놓친 아이콘 쪽 패딩 8 → 16(전 변형)을 같이 바로잡았다. §8.
>
> **2026-11-01 갱신(3)**: 지금 판(버전 `2416566330909386505`, 2026-10-31T18:56Z)을 16:22Z 판과 비교했다(P7-V) — Checkbox 미선택 테두리 `interaction/inactive`, 새 다이얼로그 4종(버튼하나·로딩·결제 요약·Spinner — 모두 `Popup`으로 됨). §8.
>
> **2026-11-01 갱신(4)**: 지금 판(버전 `2416576694112599706`, 2026-10-31T19:15Z)을 18:56Z 판과 비교했다 — `Design: 디자인 시스템` 이슈 #61(Filter Chip `number` 변형 2개, 예매자 관리용)과 Tabs 견본 `tab`의 탭 항목 2 → 4개. 변수·텍스트 스타일은 그대로(Desktop Bridge로 다시 읽음). 쓰는 `GUI 구현됨` 화면이 없어 코드는 그대로 — **반영 대기**. §8.
>
> **2026-11-03 갱신(`p13a-gui-guests`)**: 지금 판(버전 `2416898429564738752`, 2026-11-01T15:47Z)을 19:15Z 판과 비교했다 — 컴포넌트 변화는 `ic_favorite` filled 24 하나(쓰는 화면 없음 — 반영 대기). 이슈 #61 Filter Chip 개수형(예매자 관리 GUI가 Ready가 되어 **반영함** — `CountFilterChip`) · #109 Search Field placeholder 띄어쓰기 "검색어를 입력해 주세요"(글자만 — `ds_diff`가 잡지 않아 노드 글자로 확인, **반영함** — `SearchField` 기본 placeholder). 표는 GUI 예매자 관리 표(직접 그린 상자)로 `DataTable` 모양을 맞췄다. §8.
>
> **2026-11-07 갱신(`ds-sync-1107`)**: 지금 판(버전 `2419085329203428681`, 2026-11-07T13:35Z)을 11-01T15:47Z 판과 비교했다 — 이슈 없음. 컴포넌트 변화는 아이콘뿐: ic_v2 새 세트 `ic_gift_waiting` · `ic_gift_done` filled 24(예매자 관리 GUI가 씀 — **반영함**, Q174 닫음) · `ic_add host` · `ic_add concert` outline 24(새로 Ready가 된 GUI 햄버거 드로어만 씀 — 반영 대기 → **반영함(#169)**), `ic_gift` filled 채움이 변수에 묶임(그림 같음). 텍스트 스타일은 REST로 값까지 같음, 변수는 Desktop Bridge가 없어 **확인 못 함**. §8.
>
> 같은 PR에서 그 뒤 판(`2419099227210134517`, 14:23Z — 공개 14:23:00Z)도 비교했다: `tag_v2` 72변형의 패딩이 변수에 묶였고 small 좌우 10 → 8(`Space/2`) — 코드는 이미 8이라 주석만(§7 TODO 닫음). §8.
>
> **2026-11-08 밤 갱신(`design-198-205`)**: 지금 판(`2419464913593223537`, 13:32Z)을 09:28Z 판과 비교 — 새 `ic_github` filled 24 · `ic_instagram` `type=gray` 24(공연홈 푸터 #205 — 코드 반영), Button 변형 축 이름 `type` → `size`(값 같음, 코드 영향 없음), 새 `ic_camera` · `ic_camera_disable` outline 24(반영 대기), `img_login` 크기 0.4px 차이(무시). **#198 새 의미 색 `status/warning 2`**(`VariableID:862:612` — Light Yellow/300 `#F9CD3C` · Dark Yellow/200, `55:410` Status 줄 `862:615`) → 토큰 `status.warning2`(Light만). 처음 읽었을 때(22:30 KST)는 없었고 그 뒤 디자이너가 넣었다 — 코멘트 `55:410`에 정정 답글. §8.
>
> **2026-11-08 갱신(`ds-sync-1108`)**: 지금 판(버전 `2419385361681489603`, 2026-11-08T09:28Z)을 11-07T14:23Z 판과 비교했다 — `Design: 디자인 시스템` 이슈 #185(Button `Color=Warning` 28변형) · #186(Button 글자 있는 변형 min width) · #187(새 세트 `다이얼로그_데스크탑` `843:449`) · #188 · #189(ic_v2 `ic_list` · `ic_image` · `ic_trash` · `ic_edit_2`). 이슈 밖: Button medium 글자만 모든 색 45h · Primary small 아이콘형 Hover/Pressed 아이콘 18 → 16 · `img_검색 결과 없음` 선 2개 `#000` → `#141413`(코드 반영) · 새 `ic_expand`(반영 대기) · 개발이 올린 2단계 페이지 8개(`ds-upload-2026-11-08.md`). 변수는 Desktop Bridge로 읽음(Warning 채움 `brand/accent` · `accent-hover` · `accent-pressed`, 글자 `text/on-brand fixed` — 코드 토큰에 이미 있음). §8.
>
> **2026-11-29 저녁 갱신(`design-408-410`)**: 지금 판(`2427182119958720537`, 11-29T09:02Z)을 07:17Z 판(`2427128887610058487`)과 비교 — `Design: 디자인 시스템` #409(Button primary 2 색), 이슈 밖 `사이드바 메뉴` 글자 18 → 16 · `ic_대시보드` 36 → 28 · `입장 현황` 변형 `default` · `tablet` · 새 `대시보드 _ 티켓` · `티켓 판매 정보` `판매 전` 글자 · `필수 체크리스트` 미완료 글자 700 · Primary/Warning Large Disabled 글자 700. 기준 버전은 그대로(11-28 Bottom sheet 반영 대기). §8.
> **2026-11-29 갱신(`design-398-405`)**: 지금 판(`2427128887610058487`, 11-29T07:17Z)을 11-28T13:20Z 판과 비교 — `Design: 디자인 시스템` 이슈 #400(Box `type=no fill`) · #405(Title · Title_number 24), 이슈 밖 Button primary 2 small 8변형 · `입장 현황` 데스크탑 패딩(GUI #403과 같은 값) · 표 머리 · 행 글자 폭(크기만) · `공연 리스트_Desktop` 칩 `tag_v2`로 바꿈. 기준 버전은 그대로(11-28 절의 Bottom sheet가 아직 반영 대기). §8.
>
> **2026-12-06 갱신(`ready-fix-ds-1206`)**: 지금 판(`2429860361715908560`, 12-06T13:47Z — 마지막 공개 `2429839032906034019` 12:15Z)을 11-29T09:02Z 판과 비교 — 이슈 없음(Ready 전수조사 A §0-2가 찾음). Button `round Primary` 검정 → 보라 `brand/Primary`(`Fab` 기본 — **반영함**), list `202:2034` `state` 축 · `second-radio` drop down/up 4변형(쓰는 Ready는 체크아웃 #415뿐 — 반영 대기, RA-A1), `List` `274:1669` 변형 이름만, `example poster` 모서리 반올림, Bottom sheet 버튼 글자 폭. 11-28 절의 Bottom sheet `raised`도 같이 반영해 **기준 버전을 올린다**. §8.
>
> **2026-12-06 갱신(2)(`ready-fix-confirm-dialog`)**: 지금 판(`2429868389529950096`, 12-06T13:57Z)을 13:47Z 판과 비교 — `Design: 디자인 시스템` #421(`dropdown` `284:1737` 화살표). 아이콘 `ic_up-down` `741:1222` 모양이 위아래 화살표 → 두 꺾쇠(10×5.83 둘), dropdown 안 색 Neutral/400 #8e8d89(`VariableID:36:90`). **반영함** — 기준 버전을 올린다. §8.
>
> **2027-01-03 갱신(`icon-concept-split`, 사용자 결정)**: ic_v2의 `concept*` 변형은 일반 아이콘과 **다른 아이콘**이다. 코드 키도 나눈다(`calendar` / `calendar-concept`). 어느 쪽인지는 자리마다 시안이 정하고, 시안이 없으면 일반. 아래 2027-01-02의 "같은 이름에 덮어쓰기"를 대신한다. 자리 표는 `src/ui/icons/README.md`.
> **2027-01-02 갱신(`icon-swap`)**: DS Icons 페이지(2027-01-01T19:56Z 판)의 손그림 아이콘을 반영했다 — 바뀐 기본 변형과 `concept` 변형. 짝 표와 넣지 않은 것은 `src/ui/icons/README.md`.
>
> **2026-12-26 갱신(`parity-parts`)**: DS 판은 그대로, Ready 화면과 다르던 코드 값을 고쳤다. ① 1px 테두리가 있는 상자의 여백은 테두리를 포함한다(`src/ui/theme/inset.ts` `insideBorder`) ② Button Secondary 아이콘만 = `text/primary`, `compact` 30h ③ Chip `wide`(좌우 10 — 옛 Concert state chip small 자리) ④ TagButton 최소 폭 78 ⑤ Radio 글자 사이 10(사유 목록 8) ⑥ SelectButton 읽기 전용은 고른 것 selected · 나머지 Default, `gap` 8 / 16 ⑦ SearchField 돋보기 20 전용 그림 · #AAAAAA ⑧ Checkbox ✓ 20 전용 그림 ⑨ `Fab tone="dark"` #0A0A09 ⑩ Badge 보라 숫자 #FFFFFF ⑪ Dropdown은 열려도 테두리 그대로 ⑫ Avatar 4색을 DS 원본으로(얼굴 #F7F7F6).
>
> **동기화 기준 버전: `2429868389529950096`(2026-12-06T13:57Z).** 다음 갱신은 이 버전과 비교한다. 디자인 시스템이 바뀌면 디자이너가 `Design: 디자인 시스템` 이슈(Figma 플러그인)를 남기고, 개발은 그 이슈를 화면 이슈보다 먼저 반영한다 — 이 문서 + 토큰·`src/ui` 컴포넌트·스토리를 고치고 PR `Closes #n`, 기준 버전을 올린다([`design-workflow.md`](./design-workflow.md) §4). 이슈 없이 바뀐 것도 잡도록 화면 작업을 시작할 때 버전 목록을 본다(스킬 `gui-implement` "디자인 시스템 변경").
>
> 관련 문서: 스타일링 방식 [`tech-decisions.md`](./tech-decisions.md) §6, 반응형·텍스트·레이아웃 패턴 [`patterns.md`](./patterns.md) §1~§3, Phase [`plan.md`](./plan.md) P1·P2, 와이어프레임 관측 [`figma-structure.md`](./figma-structure.md).

## 결정 요약

| 항목 | 결정 |
|---|---|
| 동작 | **Radix 프리미티브(헤드리스)** 에 맡긴다. 키보드 조작, 포커스, 스크린리더 속성, 폼 연동을 직접 만들지 않는다 |
| 모양 | vanilla-extract로 디자인 시스템 토큰에 맞춰 입힌다. 컴포넌트마다 `.css.ts` 하나 |
| shadcn/ui | 코드를 가져오지 않는다. Tailwind 기반이라 스타일 체계가 둘이 되고, 디자인 시스템 컴포넌트는 모양이 shadcn과 다르다. Radix 조합과 접근성 속성을 볼 참고서로만 쓴다(shadcn도 Radix 위에 Tailwind 클래스를 얹은 것이다) |
| 토스트 | `sonner`의 unstyled 모드 + vanilla-extract |
| 바텀시트 | `vaul`(이미 채택, Radix Dialog 기반) |
| 아이콘 | `ic` 세트는 대부분 lucide(0.4대)에서 가져와 일부를 고친 세트다(아래). 코드는 **Figma에서 SVG를 뽑는 한 경로**로 만든다. `lucide-react`는 쓰지 않는다 — 버전마다 모양이 바뀌고(지금 Figma는 0.460과 그 이전이 섞여 있다), filled 12종·고친 6종·자체 5종은 어차피 Figma에서 뽑아야 하며, 이름도 다르다(`info` = lucide `file-pen` 등). lucide 라이선스(ISC, feather 유래는 MIT) 고지를 넣는다 |
| 접근성 검사 | 스토리 테스트(`pnpm test:stories`)는 렌더 스모크 + `play`만 돌린다. **a11y 자동 검사(`@storybook/addon-a11y`·axe)는 없다**(2026-10-25 확인 — `.storybook/main.ts` addon은 `addon-vitest`뿐). 대비 요청(§5)은 계산값을 사람이 검토하는 것으로만 확인한다 |
| 토큰 | Figma 변수를 vanilla-extract 테마 변수(`createGlobalTheme(':root', …)` 한 벌 — 라이트만, 다크 모드 미지원(사용자 결정 2026-10-25))로 옮긴다. 이름은 Figma를 따르되 정리 요청(§5)이 반영되면 맞춘다 |

**shadcn과의 관계(검증 결과).** 컴포넌트의 모양과 속성 체계는 자체다. 속성 이름(`Color`/`type`/`Interaction`, `State`, `selected`)이 shadcn 키트 방식(`Variant`/`Size`/`State`)과 다르고, 크기·모서리(Button 32/45/56·r8/10/12, Input 44h)도 shadcn과 다르다. 그래서 "shadcn 컴포넌트를 가져와 커스텀했다"고 할 컴포넌트는 없다. 다만 shadcn 키트와 외부 아이콘 세트를 **작업 바탕으로 쓴 흔적**은 여러 곳에 있다.

| 흔적 | 위치 |
|---|---|
| 아이콘 세트 `ic`의 선 굵기 2px가 shadcn 키트 원격 변수 `tw/stroke-width/stroke-2`(44개 변형)·`mode/stroke-width`(40개 레이어)에 묶여 있다. 선 끝·꺾임이 둥근 2px — lucide 그리기 방식 | Icons 페이지 `36:178` |
| `ic/favorite`의 선 색이 shadcn 원격 `mode/foreground` | 같은 세트 |
| Toast 테두리 굵기가 shadcn 원격 `mode/border-width` | `303:2665` |
| Search Field 안 검색 아이콘이 외부 `icon/*` 세트(§6)의 원격 인스턴스 `icon/search`. 세트의 `ic/search`도 이 20px 그림을 24 틀에 넣은 것이다 | `73:19` |
| 대시보드 예시 안 Alert에 숨김 처리된 shadcn Button(lucide `square-dashed`, Geist 폰트) | `197:2968` > `197:2975` |
| "Sample GUI"가 shadcn·macOS·iOS 키트와 디자인 시스템 컴포넌트를 섞어 시안을 잡았다 | §6 |

**아이콘 세트는 대부분 lucide에서 가져왔다(3회차에 SVG 좌표를 lucide 원본과 비교해 확인).**

| 구분 | 개수 | 아이콘 |
|---|---|---|
| 24 outline — lucide(또는 그 원조 feather)와 좌표가 같다 | 26 | 이름이 같은 것: calendar, clock, check, chevron-left/right/up/down, Settings. 이름만 다른 것: Ticket(`ticket`), qr(`qr-code`), backward/forward(`arrow-left/right`), more(`ellipsis-vertical`), add(`plus`), up down(`chevrons-up-down`), circle-check, circle-request(`circle-alert`), panel-open(`panel-left`), dashboard(`layout-panel-left`), people(`users-round`), detail(`file-type-2`), order detail(`clipboard-list`), **info(`file-pen`, 문서와 연필)**, favorite(0.460의 `heart`). 옛 버전 모양: image_add(`image-plus`), menu(feather) |
| 24 outline — lucide를 고쳤다 | 6 | search(20px 그림을 24 틀에), close(plus를 45° 돌린 모양), circle-reject(안쪽 x가 작음), home(feather home에 둥근 모서리), preview(`scan-eye` 변형), Ticket-alert(ticket + 배지) |
| 24 outline — lucide가 아니다 | 5 | blank, notification, notificatio_onn, chat, instagram |
| filled | 12 | lucide에 filled가 없다. 8개는 lucide 외곽선을 채운 모양, mail·phone·open chat·etc는 자체 |
| 12px · 16px | 9 | chevron-down/up, add, minus, more, close 12와 information 16은 lucide를 작게 줄인 것(선 1·1.333). check 12는 선 1.5, gift 12는 자체 |

lucide 원본 비교본은 unpkg `lucide-static@0.460.0`과 최신(v1.57)이다. 최신에서는 heart·menu·search·image-plus 모양이 바뀌었다.

3절 표의 "참고할 shadcn" 열은 출처가 아니라 **동작 구조가 같은 shadcn 컴포넌트**를 적은 것이다. 원격 변수 연결은 코드에 영향이 없다 — SVG에는 선 굵기 2가 값으로 남는다.

**Radix인 이유.**
- `vaul`이 Radix Dialog 위에 만들어져 있어 포커스 처리와 겹침 순서가 충돌하지 않는다.
- 같은 동작을 Radix로 짠 shadcn 코드를 구조 참고서로 쓸 수 있다.
- 필요한 프리미티브(Select, Checkbox, RadioGroup, Switch, Tabs, Collapsible, Dialog, Popover)가 다 있다.

대안은 Base UI와 React Aria다. P0에서 Radix의 React 19 호환과 최근 유지보수 상태를 확인하고, 문제가 있으면 Base UI로 바꾼다. 바뀌는 범위는 `src/ui/components/*` 파일 안쪽뿐이다.

---

## 1. 토큰

### 색

| 컬렉션 | 내용 | 옮기는 방식 |
|---|---|---|
| `Atomic` | 10개 색 계열 × 50~900 + `Common/0`(검정)·`Common/100`(흰색), 모드 1개, 102개 | `vars.palette.violet[400]` 같은 원시 값 |
| `Sementic` | 38개(2026-10-25 52개 — 코드 토큰과 1:1 대조 완료, 아래. **2026-10-31 54개** — `Background/normal 3`·`Background/dimmed`가 생겼고 `interaction/disabled` 값이 바뀌었다, §8), Light/Dark 모드(코드는 Light만 옮긴다 — 다크 모드 미지원(사용자 결정 2026-10-25)). `Color/brand`(10) · `text`(11) · `status`(5) · `interaction`(5) · `surface`(4) · `Background`(3). 하나를 빼고 모두 Atomic을 가리킨다(예외: `surface/default-label` Dark가 `#FFFFFF` 직접 값) | `vars.color.*` |

주요 의미 색(Light):

| 토큰 | 값 |
|---|---|
| `brand/primary` · `-hover` · `-pressed` · `-subtle` | Violet 400 · 500 · 600 · 50 |
| `brand/accent` 계열 | Coral-red 400 · 500 · 600 · 50 |
| `brand/Primary container` · `on Primary container` | Violet 100 · Violet 400(2026-10-25 300 → 400) |
| `text/primary` · `secondary` · `tertiary` · `inverse` · `on-brand` | Neutral 800 · 500 · 300 · 50 · 50 |
| `status/success` · `warning` · `error` | Green 400 · Coral-red 400 · Coral-red 400 |
| `status/warning 2`(2026-11-08 밤, #198 — `VariableID:862:612`) | Yellow 300 `#F9CD3C`(Dark 별칭 Yellow 200 — 다크 미지원이라 코드는 Light만). 코드 `vars.color.status.warning2` · `colors.statusWarning2`. 아직 쓰는 컴포넌트 · 화면 없음 |
| `surface/default-border` · `strong-border` · `container` | Neutral 200 · 400 · 50 |
| `Background/normal` · `grey` · `dark` | 흰색 · Neutral 100 · Neutral 900 |
| `interaction/inactive` · `disabled-bg` | Neutral 300 · Neutral 100 |
| `interaction/disabled` | **Neutral 200**(2026-10-31, 옛 Neutral 300) — Checkbox·Input disabled 테두리·채움, `일정`·`필수 체크리스트`의 빈 체크 |
| `Background/normal 3`(2026-10-31 새로) · `Background/dimmed`(새로) | 흰색 — Button Secondary 배경(옛 `Background/normal`) · Neutral 900 **85%**(별칭 + 불투명도 — 딤 전용) |

브랜드 색은 Violet `#633EE7`, 강조는 Coral-red `#E84230`이다.

**원시 색을 컴포넌트가 직접 쓰는 곳이 있다.** 원칙은 "컴포넌트와 화면은 의미 색만 쓴다"이지만, 지금 디자인은 아래가 원시 색에 묶여 있다.

| 컴포넌트 | 원시 색 |
|---|---|
| Avatar | Teal/300, Orange/300, Violet/200 |
| role chip(마스터·매니저) | Purple/50·400, Teal/50·400 |
| Ticket state chip 선물대기 | 배경 Coral-red/50(글자는 `brand/accent`) |
| concert menu 선 | Neutral/900 |
| Toggle 손잡이 | Common/100 |
| `ic/chat`의 점 3개 | Common/100 |

2026-10-25에 원시 색에서 벗어난 것:
- Concert state chip D-day(옛 배경 Coral-red/50·글자 Coral-red/200) → small은 배경 `brand/accent-subtle`·글자 `brand/accent`, large는 `status/warning-subtle`·`status/warning`(Light 값은 같다). 지난 공연(옛 배경 Neutral/50) → 배경 `interaction/disabled-bg`(Neutral 100). **코드도 의미 색으로 바꿨다(2026-10-25)** — 전용 토큰 `chip.ddayBg`·`chip.ddayText`·`chip.pastBg`를 지우고 Chip `tone.dday` = `brand.accentSubtle`/`brand.accent`, `tone.past` = `interaction.disabledBg`(글자는 그대로 `surface.strongBorder`), 새 `tone.ing` = `brand.accent`/`brand.accentSubtle`.
- 포스터 준비중(옛 Neutral/100 배경·Neutral/600 그림) → 배경은 새 변수 `622:2202`(값 #EEEEED), 그림은 `text/tertiary`(#B8B7B3, 선 없음). 코드는 2026-10-25에 Figma SVG(`poster-placeholder.svg`)로 바꿨다(§4-1).
- Avatar 그림의 직접 값 #131313(채움 144개 중 108개, 선 34개 전부) → 새 변수 `605:1952`(값 #0A0A09 = Neutral 900), #FFFFFF(27개 전부) → 새 변수 `606:1920`(값 #F7F7F6 = Neutral 50). 채움 36개는 아직 #131313, #D9D9D9 18개는 그대로다.

**화면이 직접 값을 쓰는 곳(2026-11-08, Figma 동일화 M-3).** Ready 화면이 변수 없이 직접 칠한 색은 토큰으로 반올림하지 않고 그 값 그대로 쓴다(figma-deviations-2026-11-07 U3 · U14 — 판정 "값 그대로"). 토큰은 더하지 않았고, 화면 css 파일 안 상수 + `FIGMA-CUSTOM:` 주석으로 둔다. 2단계(§5)에서 디자인 시스템 변수로 올릴지 정한다.

| 화면 | Figma 노드 | 값 | 가까운 토큰(쓰지 않음) | 코드 |
|---|---|---|---|---|
| 공연홈 히어로 뒤 바탕(600 이상 양옆도) | `759:22587` | #5B85FF | Blue 300 #5B8FF5 | `HomeView.css.ts` `HERO_BG` |
| 티켓탭 공지 바 | `939:29784` 외 13 | #202020 | Neutral 700 #232220(`surface.inverseHover`) | `TicketTab.css.ts` `NOTICE_BG` |

티켓탭 이웃 카드 #DDDCDA(`908:11562`)는 Figma도 변수에 묶여 있어 `interaction.disabled`(Neutral 200) 그대로다.

**새로 쓰인 변수(2026-10-25).** 옛 판에서 어느 노드에도 묶이지 않았던 로컬 변수 ID 12개가 묶였다. 이름은 확인하지 못했다(REST 변수 API는 403, Desktop Bridge 플러그인은 다른 파일에 연결돼 있었다) — 그래서 새로 만든 변수인지, 있던 변수가 처음 쓰인 것인지도 모른다. 옛 판에도 쓰이던 변수는 노드에 묶인 값으로 비교하면 **값이 바뀐 것이 없다**(색·모서리·간격 모두).

| 변수 ID | 값 | 쓰는 곳 |
|---|---|---|
| `606:1920` | #F7F7F6 (Neutral 50) | Primary 버튼 Normal 글자(옛 `text/on-brand`), primary 2 Pressed 글자, 사이드바 메뉴 글자, Avatar 흰 부분 |
| `605:1952` | #0A0A09 (Neutral 900) | Avatar 그림 선·채움 |
| `606:1921` | #FFFFFF | `Top bar_Host` 배경 |
| `622:2202` | #EEEEED (Neutral 100) | 포스터 준비중 배경 |
| `640:1888` | #D5C9FF (Violet 100) | primary 2 Normal 배경(옛 `brand/Primary container` `166:1233` — 아이콘만 있는 `422:630`은 아직 옛 변수). **2026-11-29 판부터 primary 2 버튼은 `671:760`(#F2EEFF Violet 50) · Hover `671:762`(#D5C9FF) · Pressed `671:761`(#B49FFD)** — 새 변수 이름은 못 읽음(라이브러리 조회 시간 초과), 값은 코드 `brand.secondary` 계열과 같다(#409) |
| `649:1159` · `649:1161` | #B49FFD (Violet 200) · #633EE7 (Violet 400) | primary 2 Hover 배경 · 글자 |
| `649:1160` | #8162F1 (Violet 300) | primary 2 Pressed 배경 |
| `649:1162` · `649:1163` | #232220 (Neutral 700) · #0A0A09 (Neutral 900) | round Primary Hover · Pressed 배경 |
| `161:3481` | 20 | 모서리 20(`My`·`승인 메뉴_desktop`·`티켓 판매 정보`) — 값이 `Radius/6`과 같다 |
| `35:176` | 2.09(인스턴스 축소 값) | `example poster` 준비중 mobile 모서리 |

**2026-10-31 이름 확인**(Desktop Bridge로 `Sementic`·`Component` 컬렉션을 읽음): `606:1920` `text/on-brand fixed` · `605:1952` `Background/dark-fixed` · `606:1921` `Background/normal 2` · `622:2202` `surface/image bg` · `640:1888` `brand/Primary container fixed` · `649:1159`·`649:1161` `brand/Primary container-hover`·`brand/on Primary container-hover` · `649:1160` `brand/Primary container-pressed` · `649:1162`·`649:1163` `surface/inverse-hover`·`surface/inverse-pressed` · `161:3481` `Radius/6` · `35:176` `Radius/1`. 코드 토큰에는 모두 같은 이름으로 들어가 있다(2026-10-25 대조).

Light 값이 같은 의미 색이 있는 것도 있다(Coral-red/50 = `brand/accent-subtle`, Neutral/50 = `surface/container`, Neutral/100 = `Background/grey`, Common/100 = `Background/normal`, Neutral/900 = `Background/dark`). 하지만 Dark 값은 다르므로 기계적으로 바꾸지 않는다. 코드에서는 이 색들을 컴포넌트 전용 의미 토큰으로 묶는다(`vars.color.avatar.teal`, `vars.color.role.master` 등). 전용 토큰은 `avatar`·`chip`이다(2026-10-31: 옛 `role`·`chip.giftPendingBg`를 지우고 `tag_v2`의 원시 색 `chip.cyan`·`cyanSubtle`(Teal 400·50)·`chip.purple`·`purpleSubtle`(Purple 400·50)로 — 옛 role chip 색과 같은 값). 디자이너가 의미 색을 추가하면 그 이름으로 바꾼다(§5). 2026-10-25에 잠시 두었던 `button` 전용 토큰은 Figma 의미 변수 이름(플러그인으로 `Sementic` 컬렉션을 읽음)을 알게 되어 지웠다 — 아래 "버튼 상태 색 의미 변수".


**버튼 상태 색 의미 변수(2026-10-25, 플러그인으로 `Sementic` 컬렉션 읽음).** 위 표의 `649:*`·`640:1888`·`606:1920`(primary 2 Pressed 글자)이 쓰는 이름이다. 코드 토큰은 `vars.color.<그룹>.<camelCase>`로 옮겼다(값은 옛 `button.*`와 같다).

| 쓰는 곳 | Figma 변수 | 원시 | 코드 |
|---|---|---|---|
| Secondary Hover 배경 | `surface/container` | Neutral 50 | `surface.container`(있던 것) |
| primary 2 Normal 배경 · 글자 | `brand/Primary container fixed` · `brand/on Primary container` | Violet 100 · Violet 400 | `brand.primaryContainerFixed` · `brand.onPrimaryContainer` — **2026-11-29(#409) 버튼 배경은 `671:760` Violet 50 → 코드 `brand.secondary`**(글자 그대로) |
| primary 2 Hover 배경 · 글자 | `brand/Primary container-hover`(2026-11-29 버튼은 `671:762` Violet 100 → `brand.secondaryHover`) · `brand/on Primary container-hover` | Violet 200 · Violet 400 | `brand.primaryContainerHover` · `brand.onPrimaryContainerHover`(새로, 옛 글자는 `text.brandLabel` — 값 같음) |
| primary 2 Pressed 배경 · 글자 | `brand/Primary container-pressed`(2026-11-29 버튼은 `671:761` Violet 200 → `brand.secondaryPressed`) · `text/on-brand fixed` | Violet 300 · Neutral 50 | `brand.primaryContainerPressed` · `text.onBrandFixed`(새로, 옛 글자는 `text.onBrand` — 값 같음) |
| round Primary(Fab) Hover · Pressed 배경 | `surface/inverse-hover` · `surface/inverse-pressed` | Neutral 700 · Neutral 900 | `surface.inverseHover` · `surface.inversePressed`(새로) |

**쓰이지 않는 의미 색.** 컴포넌트 어디에도 묶이지 않았다: `text/tertiary-label`, `text/disabled-label`, `text/danger-label`, `brand/accent-pressed`, `brand/accent-hover`, `status/warning`, `status/warning-subtle`, `status/error`, `Background/dark`. 토큰으로는 옮기되, 정리 요청(§5) 결과에 따라 지운다. 2026-10-25: `status/warning`·`warning-subtle`은 Concert state chip D-day large가, `text/tertiary-label`은 `Top bar_Host`의 비활성 메뉴·`날짜` 요일 글자가 쓰기 시작했다.

**Sementic ↔ 코드 토큰 대조(2026-10-25, 플러그인으로 Light 모드 52개 전부).** 43개는 이름·값이 같았다. 다른 것 1개 — `brand/on Primary container`가 Violet 300 → 400으로 바뀌어 코드를 맞췄다(이 색을 배경으로 쓰는 money option chip도 같이 진해진다 — 위 글자 `text/inverse` 대비 약 5.8:1). 코드에 없던 8개를 같은 이름으로 추가했다: `brand.secondary`·`secondaryHover`·`secondaryPressed`(Violet 50·100·200), `brand.primaryContainerFixed`, `background.darkFixed`·`normal2`, `surface.container2`·`imageBg`. `fixed`·`2`는 다크 모드가 없어 원본과 값이 같다. 코드에만 있는 `avatar`·`role`·`chip`은 Figma가 원시 색을 직접 쓰는 곳이다(위). 안내 프레임 `55:410`(Color - Semantic 페이지)은 컬렉션보다 적게 보여 주므로 정본은 변수 컬렉션이다.

**다크 모드: 지원하지 않는다(사용자 결정 2026-10-25).** 2026-10-17에는 토큰을 라이트·다크 두 벌(`createThemeContract`, `<html data-theme="dark">`일 때만 다크)로 두었으나 걷어냈다. 색 토큰은 라이트 한 벌을 `createGlobalTheme(':root', …)`로 둔다(`src/ui/theme/tokens.css.ts`). 쓰는 방식(`vars.color.*`, `colors.*`)은 그대로다. Figma `Sementic`의 Dark 모드 값은 옮기지 않는다.

### 간격과 모서리 — 화면 크기에 따라 바뀐다

`Component` 컬렉션에 Mobile/Desktop 모드가 있다. 용도는 디자이너가 변수 설명에 적은 것이다.

| 토큰 | Mobile | Desktop | 용도 |
|---|---|---|---|
| `Space/1` | 4 | 4 | 아이콘-텍스트 사이, 뱃지 내부 |
| `Space/2` | 8 | 8 | 컴포넌트 내부 작은 간격 |
| `Space/3` | 12 | 12 | |
| `Space/4` | 16 | 16 | 컴포넌트 내부 기본 패딩 |
| `Space/5` | 24 | 24 | 컴포넌트 간 간격 |
| `Space/6` | 32 | 32 | |
| `Space/7` | 40 | 48 | 섹션 간 간격 |
| `Space/8` | 48 | 64 | |
| `Space/9` | 64 | 80 | 페이지 레벨 간격 |
| `Space/10` | 80 | 96 | |
| `Radius/1~7` | 4 · 8 · 10 · 12 · 16 · 20 · 24 | 같음 | |

옮기는 방식:
- `vars.space[1..10]`, `vars.radius[1..7]`을 CSS 변수로 두고, 데스크탑 미디어 쿼리에서 `space[7..10]`만 바꾼다.
- `sprinkles`의 간격 값은 이 변수를 가리킨다.
- 결과적으로 `<Spacing size={8} />` 하나가 화면 크기에 따라 48 또는 64가 된다(patterns §1의 조건부 값과 별개로 동작).
- 원형은 토큰이 없다. 코드에서 `9999px`로 둔다.

### 타이포그래피

텍스트 스타일 21개. `Txt` 컴포넌트의 `typography` 프리셋 이름으로 쓴다(patterns §2). 표의 이름은 정리해서 적었다. Figma 원래 이름은 `Heading/md - emphasized`(공백-하이픈-공백)와 `Heading/lg-emphasized`(붙임)가 섞여 있다.

| 그룹 | 스타일 (크기/행간) |
|---|---|
| Title | `Title` Kartrider Kor ExtraBold 28/130%, `Title_number` Saira Condensed Bold 28/130%. **2026-11-29(#405)**: 24 크기가 생김 — `Title`(`1043:844`) Kartrider 24/120% · `Title_number`(`400:655`, 옛 28 스타일 자리가 24로 바뀌고 28은 새 `1043:848`) Saira 24/120%, 자간 -1%. Figma 이름이 28과 같아 코드는 `title24` · `titleNumber24`(숫자는 Pretendard, Q14). 쓰는 GUI Ready 노드 없음 — 토큰만. **2026-12-27(#714)**: `Title(sm)` Kartrider 18/120% · -1% → `titleSm`(모바일 주문상세 공연 이름) |
| Heading | `2xl` 32 SemiBold · `xl` 28 ExtraBold · `lg` 24 SemiBold · `lg-emphasized` 24 Bold · `md` 20 Regular · `md-emphasized` 20 Bold · `md2` 18 Regular · `md2-emphasized` 18 Bold · `sm` 16 Medium · `sm-emphasized` 16 Bold (모두 130%) |
| Body | `lg` 16 · `md` 14 · `sm` 13, Regular, 140% |
| Label | `lg-emphasized` 16 Bold 140%. 나머지 5개는 120% — `lg` 16 Regular · `md` 14 Medium · `md-emphasized` 14 Bold · `sm` 12 Medium · `xs` 11 Regular |

- 자간은 -1%, Heading/sm 두 개만 -4%다.
- 2026-10-31 확인(Desktop Bridge): 21개 이름·글꼴·크기·행간·자간이 그대로이고 `typography.css.ts`와 같다. 이펙트 스타일 2개(`drop shadow`·`drop shadow2`)도 그대로다.
- 텍스트 스타일은 변수에 묶여 있지 않다.
- 코드 이름 예: `Heading/md - emphasized` → `headingMdEmphasized`.

**텍스트 스타일 없이 쓰인 글자가 있다.**
- ConcertCard 제목은 Kartrider Kor ExtraBold **18**이다. Title 스타일은 28 하나뿐이라 맞는 프리셋이 없다. 프리셋 `titleSm`(18) 추가를 요청한다(§5). → 2026-12-27 `Title(sm)` 18/120%가 생겨 `titleSm`으로 넣음(ConcertCard는 130% 그대로).
- Badge 숫자(흰색 12), list의 "복사" 버튼(SemiBold 10)도 스타일이 연결돼 있지 않다(Dropdown 글자는 2027-01-01 판부터 `Heading/sm`에 연결). 코드에서는 가장 가까운 프리셋(`labelMd`, `labelSm`)을 쓴다. 입력칸(Input · Search Field · 날짜 · 시간 · 여러 줄)은 **2026-12-31 판부터 `Label/lg` 16/400**에 연결됐다(**2027-01-03 확인: 쓴 글자(`State=Filled`)는 `Label/lg/medium` 16/500, 안내 글자는 400** — 코드도 같다) — 16보다 작으면 iOS가 누를 때 화면을 확대하므로 줄이지 않는다(`e2e/input-font.spec.ts`).

**폰트.**

| 폰트 | 쓰는 곳 | 라이선스·로딩 |
|---|---|---|
| Pretendard | 본문 전부 | OFL. npm `pretendard`의 가변 폰트 **동적 서브셋 CSS**를 루트 레이아웃에서 불러온다(화면에 나온 글자 조각만 받는다) |
| Kartrider Kor ExtraBold | `Title` — 공연 제목과 강조 문구(디자이너 설명), ConcertCard 제목 | 넥슨 카트 고딕(NEXON Kart Gothic). **라이선스 확인됨 — 사용자 2026-11-09, 눈누 1284**(넥슨 브랜드 가이드 FAQ: 무료 · 상업 사용 · 저작권 안내를 포함한 임베디드 폰트 허용, 파일 수정 · 편집 재배포와 유료 판매 금지 — `src/ui/fonts/kartrider/LICENSE.md`). 공식 zip의 `OTF/Kor` ExtraBold 한 파일(1.4MB, 변환 · 서브셋 없음)을 `next/font/local`(`src/ui/theme/fonts.ts`)로 직접 호스팅 — `display: swap`, `preload: false`(이 글꼴로 그릴 글자가 있는 화면만 받는다 — 공연 카드가 첫 화면에 있는 `/` · `/events` · `/hosts/[hostId]`만 page의 `KartriderPreload`로 미리 받는다, 2026-11-09 `fix-kartrider-preload`), `<html>`의 `--font-kartrider`를 `font.display`가 읽는다. 받기 전 · 변수가 없는 곳은 Pretendard |
| Saira Condensed Bold | `Title_number` — Kartrider와 함께 쓰는 숫자 | **쓰지 않는다**(Q14 — 숫자도 Pretendard). 불러오지 않음(`next/font` 없음, P14 성능 2026-11-01 확인) |

GUI 화면 파일에서 본 것(2026-10-15):
- 숫자 폰트는 **Saira Condensed Bold**다. GUI 화면 대시보드의 공연명 숫자·통계 숫자(`329:7470`, `525:3580`, `525:4095` 등)에 실제로 쓰였고 메모 `295:1070`도 "Saira condensed"다. 메모 `315:2209` 한 곳만 "saira extra condensed"라고 적어 디자이너 확인만 남긴다(design-requests Q14 — 해결: 숫자도 Pretendard, 2026-10-25 디자이너 답). **2026-10-25 갱신**: 위 노드는 지워진 옛 대시보드 프레임 안에 있었다. 새 대시보드(`669:2787`·`712:1646` 등)는 숫자를 Pretendard 700으로 그렸고, Saira Condensed는 옛 제목형 판 `336:13781`에만 남았다(Q14 참고).
- **2026-10-25 디자인 시스템 확인**: `Title_number`는 Saira Condensed 700 28/36.4 그대로다(텍스트 스타일 변경 없음). 디자인 시스템 파일 안에서 Saira Condensed가 쓰인 곳은 Typography 페이지 견본 두 줄(`400:653`·`400:654`)뿐이다. 새 대시보드 컴포넌트의 숫자도 이 스타일이 아니다 — `티켓 판매 정보`의 "54"·"170,000"과 `입장 현황`의 "100/238"은 `Heading/lg-emphasized`(Pretendard 700 24), `승인 메뉴_desktop`의 "0건"은 `Heading/md - emphasized`(20), `승인 메뉴_mobile`은 `Heading/md2 - emphasized`(18). **사용자 결정(2026-10-25): 디자인 시스템 정의(`Title_number`)가 정본이다.** 대시보드 숫자를 Pretendard로 그린 것이 의도인지는 디자이너에게 묻는다(Q14). **→ 디자이너 답(2026-10-25): 숫자도 Pretendard로 쓴다(Q14 해결). `Title_number`·Saira Condensed는 쓰지 않는다 — 폰트 로딩(`next/font`)에서 빼는 것은 P4s·P13a-V 때.**
- "폰트고민" 페이지가 제목 후보 6종(학교안심 곧은제목, Cafe24 PRO Slim, 넥슨 카트 고딕, 신라고딕, 서평원 꺾깎체, 뉴트로닉)을 비교했고 결론은 "카트라이더 + 숫자"다.
- Inter·Geist는 흑백 섹션 `331:11009`의 주문상세·목록 7개 프레임(`331:11010`~`331:11519`, 원격 컴포넌트 안팎), 작업용 `338:14624`, 회색 와이어 `338:15509`(Geist "미리보기"·"저장하기"), 숨긴 Outline Button "Label"(`329:7498` 등), 삭제예정 체크아웃, 메모 레이어에 있다(목록은 `gui-screens.md` §6). 구현은 Pretendard로 통일한다.

### 그림자와 스타일

- 이펙트 스타일 `drop shadow` 하나: y 4, blur 4, 검정 10%. Toast가 쓴다(테두리 `surface/strong-border` 1px도 있다).
- 2026-10-25에 이펙트 스타일 `drop shadow2`(`538:5174`)가 생겼다: y 0, blur 9.2, 검정 10%. PC 아바타 ▾ 메뉴 `My`가 쓴다.
- 페인트 스타일은 0개다. 색은 변수로만 정의돼 있다.

---

## 2. 레이아웃 그리드와 브레이크포인트

| 프레임 | 폭 | 칼럼 | 간격 | 좌우 여백 |
|---|---|---|---|---|
| Mobile `35:162` | 390 | 4 | 16 | 24 |
| Tablet `35:172`(프레임 이름 "Tablet-QR만") | 1133 | 12 | 24 | 40 |
| Desktop-sm `35:169` | 1280 | 12 | 24 | 40 |
| Desktop-lg `35:164` | 1440 | 12 | 24 | 80 |
| Tablet host `569:5224`(프레임 이름도 "Tablet-QR만") | 1133 | 12 | 16 | 24 |
| Desktop-sm-host `565:5221` | 1280 | 12 | 16 | 24 |
| Desktop-lg-host `565:5219` | 1440 | 12 | 16 | 24 |

- **2026-10-25 변경**: Tablet `35:172`가 8칼럼·간격 20·여백 32에서 12칼럼·24·40(Desktop-sm과 같은 값)으로 바뀌었다. 호스팅용 프레임 3개(`-host`, 12칼럼·간격 16·여백 24)가 생겼다. 그리드 스타일이 2개에서 7개가 됐다: `mobile grid`, `tablet grid`, `desktop-sm grid`, `desktop-lg grid`, `tablet-host grid`, `desktop-sm grid-host`, `desktop-lg grid-host`. 모든 프레임이 스타일에 묶였다. 행·베이스라인 그리드는 없다.
- 위 표는 디자인 시스템 파일의 그리드 프레임이다. **실제 화면의 반응형은 GUI 화면 파일의 스펙을 따른다**(아래). Tablet 1133은 디자인 시스템 파일에서는 "QR 전용"이지만 GUI 스펙에서는 데스크탑 레이아웃의 최소 폭이다 — 같은 것인지는 [`design-requests.md`](./design-requests.md) Q39(gui-screens §3 "스펙에서 비는 것" 10번). 2026-10-25 판에서 1133 프레임은 칼럼이 데스크탑과 같은 12칼럼이 됐고 호스팅용 판도 생겼지만, **두 프레임 이름은 여전히 "Tablet-QR만"이다** — 이름과 GUI 스펙이 맞지 않는 것은 그대로라 Q39에 근거로 더했다.
- **GUI 프레임과 대조(2026-10-25 GUI 판)**: 공연준비 홈 PC `741:30197`(1133)·`741:30179`(1280)·`741:30215`(1440)는 `tablet grid`·`desktop-sm grid`·`desktop-lg grid`(12칼럼·간격 24·여백 40/40/80)에 묶여 있다 — GUI 반응형 스펙의 공연 밖 화면 좌우 여백 40·40·80(아래)과 같다. 기본 정보 PC `748:34006`(1440)은 `desktop-lg grid-host`(12칼럼·16·24)에 묶여 있다 — 여백 24가 본문 좌우 24(gui-screens §3)와 `Top bar_Host` 좌우 패딩 24와 같다. 대시보드 PC 프레임(`680:672`·`669:2972`·`712:1646`·`669:2350`·`727:23210`)에는 그리드가 없다.
- **호스팅 PC 레이아웃(GUI 2026-10-25 "Ready for dev", [`gui-screens.md`](./gui-screens.md) §3).** 옛 `Desktop - 27`(`14:1304`, 사이드바 255 + 본문 793 + 우측 392)은 지워지고 아래로 바뀌었다(design-requests Q9 해결).
  - 반응형 스펙(페이지 `669:2109`): **1133 미만 모바일**(기준 390), Tablet 1133~1279(기준 1133), Desktop s 1280~1439(기준 1280), Desktop L 1440~(기준 1440). 1133 이상은 모두 데스크탑 레이아웃이다. **우리 경계는 1133이 아니라 1024다**(아래 브레이크포인트, 사용자 결정 2026-10-31).
  - 공연 안의 화면: 상단 바 58(`Top bar_Host`) + 공연 사이드바 268 고정 + 가운데 fill(최소 572 ~ 최대 1261) + 우측 일정 패널 286 / 335 / 388(구간별 고정, **등록 후 대시보드만**). **1133~1279도 3단 그대로**다(우리 규칙으로는 1024~1279) — 우측 패널을 본문 아래로 내리지 않는다.
  - 공연 밖 화면(공연준비 홈 PC `741:30197`~`741:30233`): 상단 바만 있고 사이드바가 없다. 좌우 여백·본문 폭 40·1053(1133), 40·1200(1280), 80·1280(1440), 1920은 본문 1280. 여백 40·80은 위 표의 Desktop-sm/lg 여백과 같다.
  - 대시보드 프레임에는 칼럼 그리드가 붙어 있지 않다. 사이드바·3단은 12칼럼을 따르지 않는다(1440 host 그리드의 칼럼 101.3 + 간격 16으로는 268이 칼럼 경계에 맞지 않는다). 공연 밖·폼 화면의 그리드는 위 "GUI 프레임과 대조".
  - 스펙 숫자와 프레임 값이 조금 다른 곳, 대시보드 외 화면의 우측 패널, 기본 정보 2열 접힘 등 빈 곳은 design-requests Q39.
- **관객 PC**: 관객 화면(GUI)은 모두 390폭이다. PC 구조는 와이어프레임 WEB 섹션(`FUQb8ldGBp3uYUuXPV5FDC` `640:19274`, 1440폭, 본문 1200)에만 있다 — plan P4s. **관객 데스크탑 기준은 1024**(사용자 결정, plan P4s)다. 호스팅도 같은 1024다(아래).
- **브레이크포인트 — 관객·호스팅 모두 1024부터 PC(사용자 결정 2026-10-31, design-requests Q38 닫힘).**
  - 지금 코드(P1): desktop ≥ 1024px, wide ≥ 1280px(`src/ui/theme/breakpoints.ts`). 이것은 옛 `Desktop - 27` 기준(1024~1279에서 우측 패널을 본문 아래로)으로 정한 값이다.
  - 호스팅: 1024 미만 모바일, 1024 이상 데스크탑. GUI 스펙의 1133 경계 대신 1024를 쓰고, 1024~1132는 GUI가 1133에서 그린 레이아웃을 쓴다. 1280 · 1440에서 우측 패널 폭이 바뀐다(GUI 확정).
  - 관객: 1024 미만 모바일(태블릿 포함), 이상 PC.
  - 경계가 하나라 토큰을 나누지 않는다 — `desktop: 1024` 그대로(코드 변경 없음).
  - 모바일에서는 사이드바 대신 헤더다. 공연 안 모바일 메뉴가 햄버거 드로어인지 제목 ▾ 바텀시트인지는 design-requests Q37.
- 간격 토큰의 Mobile/Desktop 전환도 같은 브레이크포인트를 쓴다.

---

## 3. 컴포넌트 목록

모든 컴포넌트는 **자체 디자인**이다(결정 요약의 "shadcn과의 관계"). "참고할 shadcn" 열은 같은 동작을 Radix로 짠 shadcn 컴포넌트다. 구조와 접근성 속성을 참고할 때 연다.

**Phase**: P2는 `src/ui/components`, 도메인 컴포넌트는 처음 쓰는 화면의 Phase가 `features`에 만든다.

| Figma | 동작 | 참고할 shadcn | 코드 props(제안)·메모 | Phase |
|---|---|---|---|---|
| **Button** — `Color` Primary/Secondary/primary 2 × `type` small 32 · medium 48(2027-01-01 Design Sync #826 · 옛 45~47, 아이콘만은 46) · Large 56 · round × `Icon` × `Text` × `Interaction` Normal/Hover/Pressed/Disabled/Selected, 텍스트 속성 `Label` | `<button>` | Button | `variant: 'primary' \| 'secondary' \| 'tonal'`(primary 2 = 배경 `brand/Primary container`, 글자 `text/brand-label`. 토큰 `brand/primary-subtle`과 다른 색이라 `subtle`로 부르지 않는다), `size: 'sm' \| 'md' \| 'lg'`, `icon?`, 아이콘만 있는 버튼은 `iconOnly`. 글자 옆 아이콘은 sm 16 · md 18 · Large 20(**2026-12-26 `parity-host`** — 전에는 24 틀 그대로). 모서리 8/10/12. **변형이 듬성듬성했다**(2026-10-15 240개 조합 중 27개 → **2026-10-25 68개**, 아래 "Button 상태 색"). Selected는 여전히 Secondary medium에만 있다. 코드는 빈 조합을 같은 규칙으로 채운다. Secondary 글자색이 크기마다 다르다(small `text/primary`, medium·Large `text/secondary-label`, Large 아이콘형 `text/secondary`) — 코드는 하나로 통일했다가 2026-12-06에 small만 `text/primary`로 되돌림(Ready 전수조사 B). medium은 2026-10-25에 **모두 46h**다(옛 판은 아이콘형만 46h, 아이콘 없는 것은 45h). Selected는 배경 #EEEEED(변수 `197:4875`) + 글자 `text/primary-label` + 테두리 `strong-border`. Hover·Pressed·Disabled는 CSS 상태, Selected만 prop **2026-10-31**: Secondary 아이콘만(`Text=false`) small 32×32(아이콘 16, `text/primary`)·medium 46×46(아이콘 18, `text/secondary-label`) × Normal/Hover/Pressed/Disabled 8개가 생겨 76변형. Secondary Normal 배경 변수가 `Background/normal 3`(값 흰색 그대로). primary 2 **Large 아이콘만**은 배경이 `brand/secondary` 계열(Normal Violet 50 · Hover Violet 100 · Pressed Violet 200)로 바뀌어 글자 있는 primary 2(Violet 100·200·300)와 달라졌다(§8) **2026-11-01**: primary 2 **글자만**(`Icon=False`) medium·Large × Normal/Hover/Pressed/Disabled 8개가 생겨 84변형(색은 아이콘형 글자 있는 primary 2와 같다 — 글자 `brand/on Primary container` Violet 400. medium 글자만은 45h — 코드도 45(2026-11-08 M-2, 아이콘 있는 판은 46 · 아이콘 + 글자 간격 5). **2026-11-08 M-2 코드 변형**: `round`(원형 34 · 아이콘 24, R1a) → **2026-12-27(#754)** DS `Secondary small-round`(원형 32 · 아이콘 16)로 바꿈). 아이콘 있는 변형의 아이콘 자리가 `ic` 인스턴스에서 스왑용 `ic_blank`로 바뀌었다 — 코드는 `icon` prop이라 영향 없음 **2026-11-08(#185 · #186)**: `Color=Warning` small · medium · Large(글자만 · 아이콘 + 글자) · round × Normal/Hover/Pressed/Disabled 28변형 → 112변형 — 채움 `brand/accent`(Coral-red 400) · Hover `accent-hover`(500) · Pressed `accent-pressed`(600), 글자 `text/on-brand fixed`, Disabled는 공통. 코드 `variant="warning"`. 글자 있는 변형마다 **min width** — 글자만 small 55 · medium 69 · Large 82, 아이콘 + 글자 75 · 92 · 108(아이콘만 · round는 없음) → `Button.css.ts` `minWidth`(아이콘 + 글자는 `iconText` compound). medium 글자만이 **모든 색 45h**(옛 판은 primary 2만) — 코드 medium 기본 45, 아이콘이 있으면 46. Primary · Warning medium 글자만 **Disabled만 37h**(안쪽 12/10)는 실수로 보고 45로 둠(Figma 코멘트 `844:1272`) **2026-11-29(#409)**: primary 2 글자 있는 변형 배경이 한 단계씩 밝아짐 — Normal Violet 50 · Hover 100 · Pressed 200(아이콘만 판과 같은 색). 글자는 그대로(Normal 대비 5.47:1 — Q270 닫음). 코드 `tonal` 배경 → `brand.secondary` 계열, 아이콘만 compound는 같은 색이라 지움. Primary · Warning Large Disabled 글자 400 → 700(코드는 원래 700) **2027-01-01(#813)**: 글자가 한 단계씩 커지고 모두 500 — small `Label/md` 14 · medium `Label/lg/medium` 16 · Large `Heading/md2 - medium` 18(옛 12/500 · 14/700 · 16/700). medium은 글자만 · 아이콘 + 글자 모두 **48h** — Figma는 47(글자 줄 19 + 위아래 14)이지만 화면이 직접 48로 둔 버튼과 섞여 48로 통일(사용자 결정 2027-01-01). 아이콘만 46, Large 56은 그대로. 코드 타이포 `labelLgMedium` · `headingMd2Medium`을 더함. 카카오 로그인 버튼은 따로 그린 컴포넌트라 14/700 그대로 | P2 |
| Button `round` | `<button>` | — | 56 원형 아이콘 버튼(FAB). Primary 배경이 `text/primary`(검정). `variant`가 아니라 별도 `Fab` 컴포넌트로 둔다. 2026-10-25: Primary에 Hover·Pressed·Disabled가, 흰 판 `Color=Secondary`(Normal·Hover·Pressed)가 생겼다(아래 표) **2026-12-06**: Primary 채움이 보라 `brand/Primary` #633ee7(`33:103`) · Hover #4b36c4(`33:104`) · Pressed #301891(`36:145`) — `Fab` 기본(`tone="brand"`). 호스트 홈 · 호스트 공연 리스트 · 멤버 Ready의 [+](`1452:40792` · `1423:2693` · `1418:39654`)는 채움을 검정(#0a0a09)으로 덮어써 `tone="dark"`(FIGMA-CUSTOM) | P2 |
| **numbering** — minus/plus × default/pressed, 20×20 | `<button>` | — | 수량 스테퍼(P6)의 부품 | P2 |
| **Input** 3종 — input field · text input(단위 접미사 "원") · icon input, `State` Default/Focus/Filled/disabled | `<input>` | Input | **2027-01-01(#825)**: `input field 2`(`1253:1993`) · `input Field 3`(`1253:2048`) 밑줄 칸 → `look="line"` · `look="lineCompact"`(**#841부터 모든 폭**). 호스트 설정도 2027-01-03(#890)부터 모든 폭이 밑줄 칸이라, 모바일만 밑줄이던 `lineMobile` · `lineCompactMobile`(#867)은 지웠다. Dropdown `dropdown2`(`1253:2028`)도 `look="lineCompact"`. **2027-01-01(#834)**: `input Field 3` 글자 16 → 20, 두 칸 높이 42. `leading?`(아이콘), `trailing?`(단위). 44h, 모서리 8, 포커스는 보라 테두리. Focus·Filled는 CSS 상태. **2026-12-31**: 글자 14/500 → `Label/lg` 16/400(단위 "원" · Search Field · 글자수 포함 input도, 높이 44 그대로). Dropdown `284:1737`은 다음 날 16/500(아래) **2026-10-31**: icon input의 앞 아이콘이 20×20 틀(패딩 2) 안 16px로 바뀌었다(옛 24). disabled 테두리는 `interaction/disabled` 값이 바뀌어 Neutral 200 | P2 |
| **Search Field** — Default/Focus/Filled(disabled 없음) | `<input type="search">` | Input | 검색 아이콘이 외부 `icon/search`다. 코드는 `ic/search`를 쓴다. **2026-11-03(#109)**: placeholder "검색어를 입력해 주세요"(띄어쓰기) — 기본값 `SEARCH_FIELD_PLACEHOLDER`, 화면이 주면 그 글자 | P2 |
| **Dropdown** — 트리거(상태 1개) + dropdown item(selected) | Radix `Select` | Select / Combobox | **2027-01-03(#894 · #904)**: 네모 칸 변형 `mobileChevron` — 1024 아래에서만 ⇅ 대신 ⌄ 24(`748:33513`), 누르면 쓰는 쪽이 바텀시트를 연다. DS에는 없는 변형(올릴 후보). 트리거 아이콘이 위아래 화살표(`ic/up down`)라 shadcn Combobox 모양에 가깝다. **2026-12-06(#421)**: 아이콘 `ic_up-down`이 두 꺾쇠(⌃⌄)로 바뀌고 트리거 안 색이 회색 Neutral/400 #8e8d89(원시 변수 `36:90`) — 코드 아이콘 SVG 교체 · `Dropdown` 아이콘 색 `surface/strong-border`(같은 값의 의미 색 🤖) · 비활성이면 `interaction/disabled-text`. 열린 목록은 컴포넌트가 아닌 예시 프레임(`284:1755`)이다. placeholder·disabled·에러 상태 없음. placeholder 스타일은 Radix의 `[data-placeholder]`로 받는다 **2027-01-01(#806)**: 트리거 · 항목(Default · larger) 글자 14/500 → `Heading/sm` 16/500 · 130%. `Dropdown`과 `DropdownMenu`(⋮ 메뉴 · 정렬 메뉴) 둘 다 **2026-10-31**: dropdown item 높이 28 → **36** **2026-11-07(I-h3)**: 고른 항목(`selected=true`)은 정렬 SPACE_BETWEEN — ✓가 항목 오른쪽 끝(GUI 예매자 검색 기준 `1029:6014` · `1007:4083`도 같음). 코드는 ✓ 글자 바로 뒤였다 → `itemIndicator` `margin-left: auto` | P2 |
| **SortButton**(페이지 이름 Sort Dropdown) — 라벨이 변형(공연임박순/최신등록순) | — | — | 정렬이 하나뿐인 화면(티켓탭)은 **고정 라벨**(patterns §13) — 누를 수 없다. chevron-down 12는 **2026-11-08 밤부터 Figma대로 그린다**(공연 리스트 `759:8031`, 사용자 지정 근거 — 옛: chevron 없음). **2026-12-19(`ds-mypage-1217`, GUI `2369:1149` #534)**: 메뉴가 있는 화면은 `src/ui/components/SortButton` — 라벨 + chevron 12(열리면 위) · 누르면 DS `dropdown`(고른 항목 ✓ · 버튼 아래 8 · 오른쪽 끝), 서버에 없는 정렬은 `disabled`. 쓰는 곳: 관심 호스트 · 주문내역 · 알림함 · 공연 리스트(**2026-12-27 #672** — `size="sm"` 라벨 12. 메뉴 글자는 2027-01-01부터 16 — #806) | P5a, P8 |
| **Checkbox**(`Box`) — `checked` × `Status` default/disabled × `type` round/square(2026-11-01) | Radix `Checkbox` | Checkbox | 20px. 채움 색이 `text/primary-label`(검정)이다 — 브랜드색이 아니다 **2026-10-31**: disabled 채움·테두리가 Neutral 200(`interaction/disabled` 값 변경) **2026-11-01**(#23): `type=square`(모서리 4 `Space/1`)가 생겨 8변형. round 모서리 17 → 16(`Space/4`에 묶임 — 20의 원형 그대로). 코드 `<Checkbox shape="round" \| "square">`(기본 round — Figma `type`은 버튼 `type` 속성과 겹쳐 `shape`) **2026-11-01(3)**: 미선택 테두리 `text/primary-label` → `interaction/inactive`(#B8B7B3, §8) **2026-11-29**(#400): `type=no fill`(`1041:759` 꺼짐 · `1041:838` 켜짐 — 둘 다 `Status=disabled`뿐): 테두리 · 채움 없이 ✓ 12(선 2)만, 꺼짐 ✓ `text/disabled-label` · 켜짐 ✓ `text/primary-label`. 코드 `shape="none"`(Radix Indicator를 늘 그림) + 입력이 아닌 표시 `CheckboxMark`(행 전체가 링크인 `필수 체크리스트`가 씀, #401) | P2 |
| **Radio** — `selected` × `disabled?`(2026-11-01) | Radix `RadioGroup` | Radio Group | 20px, 점 10 검정. **2026-11-01**(#25·#26): 테두리 1.25가 바깥 → **가운데** 정렬(바깥 지름 21.25 → 20), 미선택 테두리 `surface/default-border` → **`surface/strong-border`**(선택과 같음), `disabled?=true`가 생김 — 테두리·점 `interaction/disabled`(Neutral 200), 채움 없음 **2026-11-07(I-h4)**: DS Radio는 원만 있고 글자는 화면이 붙인다 — 코드 `<Radio size>` `md`(기본, Body/lg 16) · `sm`(Body/md 14 — GUI 예매자 거절 · 취소 사유 `1029:7095` · `1029:7509` · `1029:6920`, 줄 사이 12는 묶음 간격). **2027-01-01(#832)**: 테두리 1.25 → **1.5** | P2 |
| **Toggle** — `State` Off/On × `disabled?`(2026-11-01) × `Size` 18/24(2026-11-28) | Radix `Switch` | Switch | 45×24. **2027-01-03**(#910): 손잡이 둘레 3 — `24` 손잡이 18(켜짐 x 24) · `18` 손잡이 12(켜짐 x 19). **2026-11-28**(#390 · #391): `Size=18` — 트랙 34×18, 코드 `size={18}` · 화면별 `size={{ mobile: 18, desktop: 24 }}`(기본 24 — 다른 화면 그대로). **2026-11-01**(#27): `disabled?=true`가 생김 — 꺼짐 트랙 `interaction/disabled`(Neutral 200) · 켜짐 `brand/Primary container`(Violet 100), 손잡이 흰색 | P2 |
| **Tabs** — `tab`(공연/호스트 2개 고정) + tab item(`selected` × `type` 모바일/데스크탑) | Radix `Tabs` | Tabs | 밑줄형. **2027-01-01(사용자 요청)**: 탭을 바꾸면 밑줄이 이전 탭에서 새 탭으로 미끄러진다(200ms, `useTabLineMotion` — 밑줄은 고른 탭의 `::after`), 글자 색도 같이 바뀐다. 움직임 줄이기 설정이면 바로 바뀐다. Figma에는 움직임 정의가 없다. **2026-10-25 변경**: 선택 = 글자 `Label/lg-emphasized` + 아래 2px 모두 `text/primary-label`(검정, 옛 `brand/primary` 보라), 미선택 = `Label/lg`(16 Regular) `interaction/inactive`(회색, 옛 16 Bold `text/primary`). 모바일은 선택·미선택 모두 44h(옛 42h 차이 해소). `type=데스크탑`이 새로 생겼다 — 20px(`Heading/md` / `Heading/md - emphasized`), 선택 48h·미선택 44h. **코드(2026-10-25)**: `TabList`의 `size` — `md`(기본, `type=모바일` 16, 44h) · `lg`(`type=데스크탑` 20, **48h 하나로 통일** — Figma 선택 48·미선택 44와 다르다. 한 줄에서 밑줄 높이가 달라지지 않게). disabled 글자는 `interaction/disabled-text`(Neutral 300)라 미선택과 같은 색이다(§5 확인 요청). 탭 개수는 코드에서 자유롭게. 값은 URL과 묶을 수 있게 제어형(`?tab=`, tech-decisions §3) **2026-10-31**: 데스크탑 미선택 44 → **48** — 선택·미선택 모두 48이 됐다(개발 싱크 요청 `tabs-lg-48`이 반영됨, 코드는 이미 48) **2026-11-01(19:01Z 판)**: 견본 컴포넌트 `tab`(`271:1234`)에 미선택 "공연" tab item 2개가 더해져 4개(간격 24 그대로) — tab item 모양은 그대로라 코드 영향 없음(코드는 원래 탭 개수 자유) **2026-11-14(P13b-GUI)**: QR 체크인 GUI(`1360:13500`)가 `tab` 인스턴스의 채움 · 테두리를 덮어써 **밑줄 없음** — 화면대로(R1) `TabList` 새 prop `underline={false}`(기본 true 그대로, 스토리 `NoUnderline`). DS 후보(2단계 — 밑줄 없는 변형) **2026-12-26(`parity-shell`)**: PC(`lg` · `responsive`) 48 → **44**(GUI `1989:28341`), 상세 정보 탭만 45(메뉴 열린 탭 48). 포커스 테두리는 안쪽으로 그리고 마우스 · 터치로 누르면 숨긴다(키보드는 보임) | P2 |
| **Toast popup** — 1종 | `sonner` unstyled | Sonner | 358×54, 모서리 12, Body/lg 16 가운데 정렬, 아이콘·액션 없음. 성공·에러 구분 없음. 명령형 `toast()`(tech-decisions §13) **2026-11-07(I-h2) 자리**: GUI 호스팅 화면 기준 — 모바일은 FAB가 있으면 FAB 위 16(`958:20841` — 아래 24 + 56 + 16 = 96), 없으면 아래 16. PC 공연 화면은 본문 영역(사이드바 268 뺀 곳) 가운데 · 아래 48(`975:8897` · `1029:5720`). 코드: `toastPosition` CSS 변수(`Toast.css.ts`) — FAB(`data-fab`, `Fab`이 단다)가 보이면 DS가, 사이드바는 `EventScopeFrame`이 값을 준다. 숨은 Activity 화면 · 숨겨 둔 FAB(`data-fab-hidden`)는 빼고 본다. 관객 PC는 화면 가운데 · 아래 24 그대로. **2026-12-06 폭**: DS는 358 그대로, 호스트 홈 · 멤버 Ready(`1422:1164` · `1496:12051` · `1522:35609` 등 7장)만 342(모바일 좌우 24)로 덮어씀 — 그 화면이 `ToastNarrowArea`를 둔다(FIGMA-CUSTOM). 대시보드 · 상세 정보 · 티켓 · 예매자 Ready는 358. **2026-12-20**(Design Sync #568): 멤버 화면은 358로(`1422:1164` · `1422:1419`) — `ToastNarrowArea`는 호스트 홈(`1522:35609`)에만. **2026-12-26(`parity-shell`)**: 높이 54, PC는 관객 화면도 아래 48(🤖 — 근거는 호스팅 프레임뿐), 화면이 정한 모바일 자리는 `ToastBottomArea`(50 · 97 · 106). 링크 복사는 위 자리에 기본 모양(`908:21508`) — 연두 `success` 변형은 없앴다 | P2 |
| **다이얼로그**(2026-11-01 새로, `758:1714`, 페이지 ┗Dialogue) — 단일 컴포넌트, 텍스트 속성 `타이틀`·`본문` | Radix `Dialog`(alertdialog) | Alert Dialog | 310폭(높이 내용), 모서리 16(`Radius/5`), 안쪽 24 · 간격 24(`Space/5`), 배경 `Background/normal`. 제목 `Heading/sm - emphasized` `text/primary-label` + 본문 `Label/sm` `text/secondary-label`(간격 8) / [취소 Button Secondary medium][확인 Primary medium] 같은 폭(간격 8). 설명: "삭제·판매 중단 등 되돌리기 어려운 작업 전 확인 창". **코드: 새 컴포넌트를 만들지 않고 기존 `Popup`(= `Modal layout="popup"`, `openConfirm`의 `variant: 'popup'`)을 이 모양으로 바꿨다**(#28) — 옛 근거 GUI `567:9468`(342폭 · Large 버튼 · 회색 배경)에서. **2026-11-08(R1e · R1f, #172) 변형**: `size` — PC(1024~) 폭 sm 310 · md 480(입장 취소 확인 `1030:9318`) · lg 520(티켓 관리 확인 `975:8593` 등), 모바일은 늘 310. `variant="summary"` — 입금 확인 창(`567:9756`): 342 · 회색 판 `surface/container` · 안쪽 16 · 간격 8 · ✕ · 확인 하나 Large(§5 2단계 후보) **2026-11-08(#187) 새 세트 `다이얼로그_데스크탑`**(`843:449`, `Property 1` 삭제 `843:375` · 기본 `843:440`): 420(높이 내용) · 모서리 16 · 안쪽 24 · 간격 8(`Space/2`), 제목 `Heading/md2 - emphasized`(18/700, `#141413` 변수 없음) → 본문 `Body/md`(14/400, `#73726E` 변수 없음) → 빈 틀 10 → 버튼 줄(Secondary medium + 삭제 `Color=Warning` / 기본 Primary medium, 글자 폭 min 69 · 간격 8 · **오른쪽 정렬**). 2단계 제안 "다이얼로그 - 520"(`835:3387` — Ready `975:8593` 520 · 같은 폭 버튼)과 같은 자리(PC 확인 창)의 답으로 보고 **DS대로**: 코드 `Popup` 데스크탑(1024~) = 이 세트(폭 420 · 제목 18 · 본문 Body/md · 버튼 글자 폭 오른쪽 정렬, CSS만), `size`(310/480/520) · `popupSize`는 없앰. 새 prop `intent: 'default' \| 'delete'`(`openConfirm`도) — `delete`면 [확인] Warning, 모바일 `다이얼로그`에도 같은 색(🤖, 코멘트 `843:449`). 본문 색은 모바일과 같은 `text/secondary-label`(🤖). `summary`(342)는 그대로. 제목 · 설명 칸을 flex로 바꿔 h2 · p 기본 글자가 줄 높이를 키우던 것을 없앰 — 모바일 172 → 160 · 데스크탑 170(Figma와 같음) **2026-12-28(#770)**: 다섯 다이얼로그(`758:1714` · `769:2008` · `772:1180` · `772:1195` · `843:449`)의 본문이 모두 `Label/md`(14/500 · 줄 16.8 · `#5F5E5A`)로 바뀜 — 앞의 `Label/sm` 12 · PC `Body/md`는 옛 값. 제목 아래 8 · 안쪽 24 · 버튼까지 24는 그대로. 코드는 `theme/overlay-text`의 `popup` 기본값 하나(모바일 · PC 같음) | P2 |
| **Badge** — large(숫자 20×20)/small(점 8) | — | — | 알림 배지. large는 고정 20×20이라 두 자리 숫자를 못 담는다. 코드는 최소 폭 20 + 좌우 패딩으로 늘린다 | P2 |
| **Avatar**(`91:1057`) — 24 · 32 · 40 · 60, 그림 하나(2027-01-01 #844 — 옛 4색 삭제) | — | Avatar | 캐릭터 일러스트(회색 바탕 #D1D0CE, `illustrations/avatar.svg`). 호스트 행은 60. 사진이 없을 때 호스트 프로필은 GUI 로컬 "프로필 이미지 기본"(`1452:40909`, 두둥 글자 — **2026-12-27 검정 원 + 흰 글자로 바꿈**, 디자이너 답 `2059160587` · **2027-01-02 원본 값대로 `#0A0A09` · `#F7F7F6`**, Design Sync #868) — 코드 `Avatar fallback="host"`(`illustrations/host-profile-default.svg`, `p5c-gui-host-home`). 커버 기본 `1452:40910`은 `illustrations/host-cover-default.svg`(호스트 홈만). 사진 변형이 없다 — 프로필 이미지(PM-3)를 어디에 보여 줄지는 디자인 확인 | P2 |
| **Filter Chip** — selected/open 4상태 + number 2(2026-11-01) | Radix `Popover`(펼칠 때) | — | 선택 여부는 숫자 Badge가 붙는 것뿐이다. 공연 리스트(P5a)가 쓰고, 예매자 관리(P13a) 필터에도 쓸 것으로 본다(추정 — P13a 필터 디자인은 아직 없다). "태그" 문구가 고정이라 텍스트 속성이 필요하다 **2026-11-01(#61, 19:01Z 판)**: `state` `selected/number`(`776:2019`)·`deselected/number`(`776:2030`)가 생김 — "예매자 관리페이지에서 쓰일 필터칩". 32h · 패딩 6·12 · 간격 4 · 모서리 8(`Radius/2`) · 흰 배경(`Background/normal`), 글자 + 개수(둘 다 `Label/sm` `text/primary-label`), **chevron·Badge 없음**. 선택은 테두리 `text/primary-label`(검정), 미선택은 `surface/default-border`. 펼침 없이 누르면 그 값으로 거르는 단일 선택 필터로 보인다(GUI `↳예매자관리` `724:5256`의 "필터_전체" 등 — 상태별 개수). **2026-11-03 반영함**(§8, `p13a-gui-guests`) — 개수형은 `CountFilterChip`(`label` · `count` · `selected`, 0·null이면 숫자 없음, `aria-pressed`). 예매자 관리 주문 · 발급된 티켓 · 환불 상태 필터 | P2 · P13a |
| **Tag** 5종 — Ticket state chip(승인완료·선물대기·선물완료·승인대기), tag(공연 태그·티켓 수, 텍스트 속성), role chip(마스터·매니저), Concert state chip(D-day·준비중·지난 공연), money option chip(`amount`) | — | Badge | 상태 값은 서버 enum과 매핑하고, 모르는 값은 기본 모양(tech-decisions §4). **Ticket state chip은 서버 티켓 상태 11가지 중 4가지만 있다**(아래 "없는 상태"). **Concert state chip**(2026-10-25 변경): `Property 1` ready/d-day/past에 **`ing`(공연중 — 배경 `brand/accent`, 글자 `brand/accent-subtle`)** 이 더해졌고, `size` 축이 생겼다 — small 22h·좌우 10·모서리 6(직접 값)·`Label/sm`, large 25h·좌우 12·모서리 8(변수 `35:177`)·`Label/md`. 색은 §1 "원시 색에서 벗어난 것". 공연준비 홈 PC 목록(`공연 리스트_Desktop`)이 large를 쓴다. 코드(2026-10-25): Chip `tone` `ing` 추가(small 모양), large는 쓰는 화면(P10a-V)에서. role chip에 GUEST가 없다(호스트 행의 `Role tag=false`가 그 경우로 보인다). 다른 enum(사용자 주문 상태 × `refundStatus`, 호스트 주문 상태, `entrance`, `giftState`)의 칩 매핑은 쓰는 Phase에서 정한다. Concert state chip "D-7"은 텍스트 속성이 없다 **2026-10-31**: 페이지 이름이 "┗ Chip"이 됐다. Ticket state chip·Concert state chip small·money option chip 모서리 6 → **8**(코드는 이미 8), Ticket state chip은 고정 72 → 내용 폭(좌우 12, 66), tag 좌우 패딩 12(`Space/3`에 묶임, 공연 태그 72 → 내용 폭 45). 새 칩 세트 `tag_v2`·`Ticket state chip_host`는 아래 줄 | P2(공용 칩), 매핑은 사용 Phase |
| **tag_v2**(2026-10-31 새로, `693:668`, 페이지 ┗ Chip) — `size` small 22h(좌우 10 → **8**(2026-11-07 14:23Z 판, `Space/2`), `Label/sm` 12) · large 25h(좌우 12(`Space/3` 변수로 묶음, 2026-11-07), `Label/md` 14) × `variant` square(모서리 8) · round(999 — 알약) × `color` violet · red · green · grey · cyan · purple × `theme` weak(옅은 배경 + 진한 글자) · fill(진한 배경 + 옅은 글자) · border(배경 없음 + 진한 테두리·글자), 텍스트 속성 `label` — 72변형 | — | Badge | **새 범용 칩.** 색: violet `brand/primary`·`primary-subtle`, red `brand/accent`·`accent-subtle`, green `status/success`·`success-subtle`, grey `surface/strong-border`·`interaction/disabled-bg`, **cyan Teal 400·50, purple Purple 400·50(원시 색 직접)**. GUI에서 63곳(Ready 프레임 안 12 — 티켓 관리의 판매 상태·옵션 칩: green/round/border, grey/square/weak, grey/round/border). **코드(2026-10-31, 사용자 결정): 옛 Tag 5종을 없애고 `Chip` 하나를 `tag_v2`로 바꿨다** — `<Chip size shape color theme>`(Figma `variant` → `shape`), 기본 sm·square·grey·weak. 옛 칩 대응은 아래 "옛 Tag → tag_v2". small 좌우는 처음부터 `space[2]` 8 — 2026-11-07 Figma도 8이 되어 같아졌다. **2026-11-29 ✕ 붙은 칩**(`design-394-396`): GUI 공연 리스트 고른 태그(`2168:5599`)가 `tag_v2`를 떼어 `ic_close` 12를 붙임(왼 8 · 오 4 · 간격 1) → 코드 `RemovableChip`(칩 전체가 버튼). DS에 ✕ 변형이 없어 2단계 디자인 시스템 후보. **2026-12-27 `size="responsive"`**(`design-722`, Design Sync #722~#724): 모바일 small · PC(1024~) large — DS 두 크기를 폭에 따라 CSS로 고른다(새 모양 아님). 주문내역 · 주문상세 · 관심호스트 상태 칩 | P2(2026-10-31 코드) |
| **Ticket state chip_host**(2026-10-31 새로, `678:2237`) — `state` 승인완료("판매중" 보라 옅은 배경) · state2("판매 예정" 흰 배경 + `interaction/inactive-bg` 테두리 + `text/secondary`) · state3("판매 종료" Coral-red 50 배경 + `brand/accent`), 21h, 모서리 4, `Label/xs` 11 | — | — | **GUI에서 쓰는 곳이 없다**(티켓 관리 Ready 프레임은 `tag_v2`를 쓴다). 변형 이름이 정리되지 않았다(§5). 구현하지 않는다 | — |
| **list** — 10개 변형(`Hierarchy` First/second-closed/second-open/second-radio/third × `value type` text/badge/none/account/text+money 중 일부), 텍스트 속성 `label`·`value text` | 펼침형은 Radix `Collapsible` | Collapsible | 정보 행. `second-radio`는 이름과 달리 체크박스(`Box`)를 쓴다. `account`에 컴포넌트가 아닌 "복사" 버튼이 들어 있다 **2026-12-06**: `state` 축(Default · checked)이 생겨 14변형 — 옛 10변형은 `state=Default`(값 그대로), 새 `second-radio` × `value type` drop down/up × Default/checked 4변형(체크 원 왼쪽 + 회색 라벨 + 오른쪽 ⌄/⌃ — 체크아웃 판매정보 동의 #415 `564:4156`이 씀). 코드는 `InfoRow`(옛 변형) — 새 4변형은 체크아웃 동의 작업(RA-A1)이 반영. **2026-12-20**: `third` 라벨 `Label/md-emphasized` 700 → `Label/md` 500(GUI 인스턴스 `1999:2832` · `564:4156` — 덮어쓰기 없음, Design Sync #559) → `InfoRow` third 라벨 `labelMd` | P2 |
| **List**(호스트 행) — Role tag × Default/add(2026-12-06 이름: `Type` tag · no tag · new host — 값 그대로) | — | — | 도메인. 아바타 60px | P10a |
| **concert menu** — selected/unselected | — | — | 공연 어드민 사이드메뉴 항목. 도메인 | P11 |
| **Card list**, **example poster**(1~4, 준비중 × `size` mobile 94×133 / desktop 145×205 — size 축은 2026-10-25) | — | Card | 도메인. **호스팅 센터 공연준비 홈의 카드**다(인스턴스는 예시 `303:2082` 하나). 2026-10-25: 정보 줄이 호스트명 · 날짜 · **시각("19:30~21:30", 새 줄)** · 장소 4줄이 됐고 "호스트: "·"날짜: "·"장소: " 접두어가 빠졌다. Card list 안에 ⋮(`ic/more` 24를 20×20으로 줄여 씀)와 Concert state chip. ⋮는 지난 공연 카드에도 그려져 있지만 계획(P11)대로 **준비중 공연 + 매니저 이상**일 때만 보인다(§5 확인 요청). 호스트·날짜·장소는 각 1줄 말줄임, 제목은 디자이너 메모로 최대 2줄(컴포넌트 설정은 줄 제한 없음) | P10a |
| **ConcertCard** — 포스터 + 날짜 + 제목, 텍스트 속성 `Title`·`date` | `<Link>` + 인라인 진행 표시(tech-decisions §3) | Card | 도메인. 제목 Kartrider 18(§1), **제목 2줄 말줄임**(컴포넌트 설정), 날짜는 말줄임 없음 · `Body/sm` 13, 제목과 붙음(2027-01-02 Design Sync #869 — 14 · 간격 4에서). 2026-10-25: 포스터 모서리 8이 변수 `35:152`(값 8 — 같은 변수가 간격·패딩에도 묶여 있다, §5 모서리 변수 요청과 같은 문제)에 묶였다 | P5a 코드: `src/ui/components/ConcertCard`(P5a-V #66). 무한 목록 끝 감지 `src/ui/components/LoadMoreSentinel`도 같은 PR에서 `src/ui`로. |
| **Top app bar** — `Property 1` Default/only title/no title/Title+Backward × `leading icon` × `profile`(Default/true/false), Slot 2개 | — | — | 관객·호스팅 헤더. 모두 390폭(데스크탑 헤더 없음). `Default, leading icon=true, profile=false` 변형은 제목 옆에 ▾(`ic/chevron-down` 12)가 붙고 아랫줄에 공연 이름이 있는 **공연 전환형**이다(전환 메뉴는 없음). 제목은 텍스트 속성이 아니다. 긴 제목: `Title+Backward` 변형은 1줄 말줄임, 사본 `495:457`은 2줄 말줄임(이 사본은 2026-10-25에 지워졌다), 나머지 변형은 말줄임 없음 — 하나로 통일 요청(§5). 컴포넌트 세트 자체는 2026-10-25에 바뀌지 않았다. 모든 변형의 Slot·Slot2(24×24)가 비어 있다(`Title+Backward`에도 뒤로가기 아이콘이 없다). profile 아바타는 Avatar 32 grey. 관객과 호스팅이 같이 쓰므로 `src/ui/components/Header`(directory-structure)로 둔다 **2026-10-31**: 아이콘 자리(Slot) 24 → **40×40**(누르는 영역). 왼쪽 아이콘이 있는 변형은 왼쪽 패딩 24 → **8**, 오른쪽 패딩은 오른쪽 슬롯이 아이콘이면 8 · 프로필(`profile=true`)이거나 오른쪽 슬롯이 없으면 24(위아래 16 그대로). `Top bar_Host`의 아이콘도 40×40 틀 안으로 **2026-11-01**: 공연 전환형만 오른쪽 패딩 16(오른쪽 아이콘이 화면 끝에서 16) **2026-11-01(#36)**: 패딩·간격이 변수에 묶임 — 위아래·간격 `Space/4` 16, 좌우는 아이콘 슬롯 쪽 `Space/4` 16 · 제목·프로필 쪽 `Space/5` 24. 아이콘 쪽 8 → 16은 **전 변형**(10-31T16:15Z 판에서 이미 바뀌어 있었는데 앞 갱신은 공연 전환형만 적었다). 40 틀이 화면 끝에서 16, 제목 시작 72 | P2 |
| **ic** — 아이콘 **44종(변형 58개)**. 기본 24 outline, 둥근 선 2px(lucide 방식). filled는 12종(Ticket·dashboard·home·clock·circle-request/check/reject·Settings는 둘 다, mail·phone·open chat·etc는 filled만), 12px는 8종(more·check·chevron-down/up·gift·add·minus·close, gift·minus는 12px만), 16px는 `information` 1종 | — | — | `<Icon name size variant />`. 빌드 때 SVG를 컴포넌트로. 색은 `currentColor`로 바꾼다 — 예외(다색): `instagram`(그라데이션), 알림 점이 있는 `notificatio_onn`·`Ticket-alert`(빨간 점, `brand/accent`), `Settings` filled(회색 원 배경), `chat`(검정 말풍선 + 흰 점 3개), `gift` 12(검정 채움 + 밝은 리본 선). (`chat` 점·`gift` 12 리본의 다크 모드 소실 문제는 다크 모드 미지원(사용자 결정 2026-10-25)으로 닫음.) **SVG 추출이 깨지는 것**: `home` outline(`120:972`)은 `SVG_STRING`으로 뽑으면 외곽선이 빠지고 문만 나온다(둥근 모서리 처리 문제로 보임), `Ticket-alert`(`213:34`)는 배지가 틀 밖으로 나가 28×28로 뽑힌다. 출처는 결정 요약 아래 표. **2026-10-25**: 세트가 **53종·변형 68개**가 됐다 — 새 이름 9개 `edit`(`538:2529`)·`up`(`651:356`)·`diagonal`(`538:2534`, ↗)·`pop out`(`538:2766`)·`archiving`(`538:4837`)·`location`(`662:746`)·`music`(`662:749`)·`log out`(`538:5095`)·`update`(`538:5100`), 새 크기 `chevron-left`·`chevron-right` **20**(`622:2133`·`622:1841`). `Ticket` → `ticket`(소문자). `Ticket` filled는 세트에서 빠져 낱개 컴포넌트 `ic/ticket/filled/24`(`183:1130`)가 됐다. 세트 밖 낱개 프레임 `ic`(`662:722`·`662:726`, 같은 그림 둘)·`icon/music-4`(`662:730`)가 더 생겼다. `favorite` 선 색은 shadcn 원격 `mode/foreground`에서 로컬 `text/primary-label`로 바뀌었다(선 굵기는 여전히 원격 변수). 대시보드 상태 아이콘 세트 `ic_대시보드`는 아래 "호스팅 PC·대시보드 컴포넌트" **2026-10-31**: `ic` 세트 78변형 — 새 크기 calendar·clock 16, chevron-left·right 12·16, more 16·20, 새 그림 gift outline 24·gift cancle 24·gift return 24, **gift 12가 빠졌다**(코드 `gift-outline-12`는 남아 있음). 세트 밖 낱개 컴포넌트 `lightbulb` 24(`714:1841` — GUI 티켓 관리 "티켓 옵션이란?"이 씀)·`icon_v2`(`716:1165`, 쓰는 곳 없음). 섹션 "ic_v2 (인스턴스 스왑용)"(`740:1168`)에 아이콘마다 세트 `ic_<이름>` 56개가 새로 생겼지만 **라이브러리에 공개되지 않았고 GUI에서도 안 쓴다** — 코드는 계속 `ic` 세트 기준(§8) **2026-11-01**: "ic_v2" 세트 56개 + `ic_blank`·`ic_link`가 **라이브러리에 공개됐다**(Button 아이콘 자리가 `ic_blank` 스왑). 새 그림은 ic_v2에만 있다 — `ic_gift`·`ic_gift-return` filled 24(새로), `ic_gift-cancle` filled 24(전부터 ic_v2에만), `ic_link` 24, 세트 밖 낱개 `important` 24(`751:1654`, 확성기 다색)·`icon/link`(`760:2841`, 내보내기 안 됨 — `ic_link`와 같은 그림으로 보임). 나머지 ic_v2 세트는 벡터를 하나의 `Shape`로 합친 것뿐(그림 같음). 코드는 `ic` 세트 이름 체계를 유지하고 새 그림 5개만 더했다(85개, §8) **2026-11-07**: ic_v2에 새 세트 `ic_gift_waiting`(`811:20` — 회색 `Neutral 300`, 그림 안 점 셋) · `ic_gift_done`(`811:60` — `#141413`, 그림 안 체크. 초록 `Normal` 레이어는 숨김) filled 24, `ic_add host`(`805:1167`) · `ic_add concert`(`805:1182`) outline 24(본문 + 오른쪽 위 ＋, 잉크가 `#141413`과 `black` 두 값). `ic_gift` filled 채움 `#000000` → `text/primary-label` 변수. 코드는 `gift-waiting` · `gift-done` filled 24를 더했다(87개 60종, 단색) — `ic_add *`는 반영 대기(§8) **2026-11-08 밤(#205)**: 새 세트 `ic_github`(`863:48`, filled 24 하나 — 단색 `#5F5E5A`) · `ic_instagram`에 `type=gray`(`863:10`, 그라데이션 없는 단색 `#5F5E5A`) — 공연홈 푸터가 씀. 코드 `github` filled · `instagram` **`gray`** 24(변형 이름 `gray`를 생성기에 더함, 단색이라 `currentColor`) → 95개 67종. 새 `ic_camera` · `ic_camera_disable` outline 24(`860:579` · `860:599`)는 이슈 없음 · 쓰는 GUI 구현 화면 없음 — 반영 대기 **2026-11-08(#188 · #189)**: ic_v2 새 세트 `ic_list`(`850:509`) · `ic_image`(`850:526`) · `ic_trash`(`850:545`, 선 `brand/accent` 빨강) · `ic_edit_2`(`850:554`) — 모두 `size=24, type=filled` 하나인데 **틀이 18×18 · 선 1.5**(24의 0.75배). 코드 `list` · `image` · `trash` · `edit-2` filled 24(24 틀로 키워 선 2, 단색 `currentColor`) → 93개 66종. 새 `ic_expand`(`857:566`, outline 24 · 틀 24×28)는 이슈 없음 · 쓰는 GUI 구현 화면 없음 — 반영 대기 **2026-11-15(#251)**: `ic_link` 24의 안쪽 그림이 21.9 → 18로 줄어 가운데(틀 24 그대로) — 코드 `link` outline 24 다시 뽑음(§8) | P1 |
| 일러스트 6종 — `img_포스터 준비중` 180×254, `img_티켓 없음`·`img_예매완료`·`img_선물`·`img_검색 결과 없음` 170×170, `img_login` 285×273 | — | — | 모두 벡터라 SVG로 뽑는다. 빈 화면용. **2026-10-25 벡터가 가벼워졌다** — REST SVG 내보내기 크기(옛 판 → 지금): 포스터 준비중 932KB → 40KB, 티켓 없음 52 → 8KB, 예매완료 52 → 26KB, 선물 454 → 75KB, 검색 결과 없음 271 → 9KB, login 970 → 60KB. 티켓 없음·예매완료·login은 채움과 같은 색의 외곽선이 빠졌고, 포스터 준비중은 색이 바뀌었다(§1). 노드 수는 같다. **2026-11-08 `img_지도 못불러옴`**(`834:369`, 91×70, 7.5KB, 단색 Neutral 300 #B8B7B3) — 공연 기본 정보 지도 칸 실패(GUI `1269:29502` · `1277:29907`, Design Sync #181), 코드 `map-unavailable` | P2 · 2026-11-08 지도 |

### 옛 Tag → tag_v2 (2026-10-31)

사용자 결정으로 옛 Tag 5종(Figma에는 아직 남아 있다 — Ready 대시보드가 Concert state chip을 쓴다)을 코드에서 없애고 `Chip`(`tag_v2`) 하나로 쓴다. 서버 상태 → 색 매핑은 쓰는 Phase가 정하고, 옛 칩 자리는 아래로 옮긴다(스토리 `Components/Chip` `OldTagMapping`).

| 옛 칩 | `Chip` | 옛 모양과 다른 점 |
|---|---|---|
| Ticket state chip 승인완료 · 선물대기 · 선물완료 | `color` violet · red · green(weak, sm, square) | 높이 24 → 22. 선물대기 배경은 옛 전용 토큰과 같은 값(Coral-red 50) |
| Ticket state chip 승인대기 | grey weak | 글자 Neutral 300 → 400(`surface/strong-border`, 조금 진해짐) |
| (임시) 환불·입장 등 중립 · 거절·취소 | grey border · red border | 옛 임시 모양과 같은 생각(테두리형). 색 요청(§5)은 그대로 |
| tag 공연 태그 · 티켓 수 | grey weak round · grey border round | 공연 태그 글자 Neutral 500 → 400. 티켓 수의 흰 배경 → 테두리형. 높이 24 → 22 |
| role chip 마스터 · 매니저 | ~~purple~~ violet(2026-12-25 — GUI 공연준비 홈 줄이 `#633EE7` · `#F2EEFF`) · cyan weak, lg, round | 높이 24 → 25 |
| Concert state chip 준비중 · D-day · 공연중 · 지난 공연 | violet weak · violet weak(당일 fill) · violet fill · grey weak(sm) | 옛 초록 · 빨강은 쓰지 않는다(디자이너 답 2026-12-12 · 2027-01-01). 좌우 8 그대로 |
| money option chip | violet fill | 배경 Violet 400 그대로, 글자 `text/inverse` → `brand/primary-subtle`(거의 같은 흰색). 최소 폭 72 없음 |

Ready 화면이 Figma에서 옛 Concert state chip을 쓰는 곳(대시보드 9곳)은 `tag_v2` 같은 색으로 구현하고, 디자이너에게는 옛 칩을 `tag_v2`로 바꿔 달라고 요청한다(§5 "칩 체계").


### Button 상태 색(2026-10-25)

68개 변형에서 읽은 값이다. 모서리·크기·패딩은 위 표와 같다. Disabled는 모든 색에서 배경 `interaction/disabled-bg`(#EEEEED) + 글자 `interaction/disabled-text`(#B8B7B3)이고 **테두리가 없다**(Secondary도).

| Color | Normal | Hover | Pressed | 있는 크기 |
|---|---|---|---|---|
| Primary | `brand/primary` #633EE7, 글자 #F7F7F6(새 변수 `606:1920`) | #4B36C4(Violet 500) | #301891(Violet 600) | small·medium·Large(글자/아이콘 조합 대부분). Hover·Pressed 글자는 `text/on-brand` |
| Secondary | `Background/normal` + 테두리 `surface/default-border` | 배경 #F7F7F6(변수 `120:982`) + 같은 테두리 | 배경 #EEEEED(변수 `197:4875`) + 같은 테두리 | small·medium·Large. 글자색은 위 표(크기마다 다름) |
| primary 2 | **2026-11-29(#409) 배경 #F2EEFF(Violet 50) · Hover #D5C9FF · Pressed #B49FFD.** 옛 값: 배경 #D5C9FF(Violet 100) + 글자·아이콘 **#8162F1(Violet 300, `424:686` — money option chip 배경과 같은 변수)**. 옛 판 글자는 `text/brand-label` #633EE7 | 배경 #B49FFD(Violet 200) + 글자 #633EE7 | 배경 #8162F1(Violet 300) + 글자 #F7F7F6 | medium 아이콘형(새로 생김)·Large(텍스트형·아이콘만) |
| round Primary | ~~`text/primary` #141413~~ → **`brand/Primary` #633EE7**(2026-12-06) | ~~#232220~~ → #4B36C4 | ~~#0A0A09~~ → #301891 | 56 원형 |
| round Secondary(새로 생김) | `text/inverse` #F7F7F6 | #EEEEED(변수 `119:736`) | `surface/default-border` #DDDCDA | 56 원형, Disabled 없음 |

- Button 페이지에 상태 라벨 글자(Normal·Hover·Pressed·Disabled·Selected·Primary·Secondary·Primary2 — `645:1513`~`645:1519`, `650:1323`~`650:1330`)가 생겼다. 컴포넌트가 아닌 견본 표의 머리글이다.
- 대비(계산): primary 2 Normal 2.75:1(옛 4.04:1 — 2026-10-25 저녁 Figma가 글자를 Violet 400으로 되돌려 다시 4.04:1), Hover 2.76:1, Pressed 3.96:1. §5 대비 요청에 더한다.
- 코드 반영(2026-10-25): 위 표대로 Button `secondary`·`tonal`, `Fab`(Primary Hover·Pressed — 투명도 대신 색) 상태 색과 medium 46h를 넣었다. round Secondary는 쓰는 화면이 생기면(V). 색은 Figma 의미 변수 이름의 토큰(`brand.primaryContainerHover`·`brand.onPrimaryContainerHover`·`brand.primaryContainerPressed`·`text.onBrandFixed`·`surface.inverseHover`·`surface.inversePressed`, §1 "버튼 상태 색 의미 변수")을 쓴다 — 옛 전용 토큰 `button.*`는 지웠다.

### 호스팅 PC·대시보드 컴포넌트(2026-10-25)

2026-10-25에 새 페이지 "┗ Menu"(`538:1497`)와 Top bar 페이지에 생긴 컴포넌트다. GUI 화면 파일이 원격으로 쓰는 같은 이름의 컴포넌트(gui-screens §6)는 **이 파일의 컴포넌트다** — GUI 파일 `components`의 원격 키가 이 파일 컴포넌트 키와 같다(2026-10-25 대조). 그래서 아래 "없는 컴포넌트 — GUI에 그려진 것"에 있던 해당 행을 이 표로 옮겼다. 화면 안에서의 배치·폭은 [`gui-screens.md`](./gui-screens.md) §3.

| Figma(이 파일 노드 · GUI 원격 노드) | 구성 · 크기 · 토큰 | 코드 | Phase |
|---|---|---|---|
| **`Top bar_Host`** `538:4262` · GUI `727:23925` | 1440×58, 배경 #FFFFFF(새 변수 `606:1921`), 아래 선 1px #F7F7F6(`120:982`), 좌우 패딩 24. 왼쪽 로고(dudoong, "host" 글자 없음) + 글자 메뉴 "공연 둘러보기"(`text/tertiary-label`)·"공연 준비하기"(`text/primary-label`), 둘 다 `Heading/sm - emphasized` 16 Bold, 메뉴 칸 높이 58. 오른쪽 `ic/notification` 24 + 간격 20 + Avatar 32 grey + 닉네임 `Label/md` + `ic/chevron-down` 12. 옛 `Top app bar` 사본 `495:457`은 지워졌다 | 호스팅 셸 전역 상단 바(plan P4s). **코드 `TopBar`**(`src/ui/components/TopBar`, 2026-10-31 P4s-V) — 관객 PC 상단 바도 같은 컴포넌트(2026-12-07 #430 — GUI Ready대로 "공연 둘러보기"가 지금 섹션 + 🔔, 공연홈만 `plainNav`처럼 둘 다 검정 · Q272 기본안). 오른쪽 간격 20 · 아바타–이름 10은 Figma 값 그대로(2026-11-08 M-2 — 전에는 16 · 8 · 8로 토큰 반올림). 이름–▾는 DS 이름 칸 50 고정 → 글자 끝–▾ 14(#430, 전에는 0). 아바타 메뉴(`My`)는 바 아래 12 · 화면 오른쪽 21(Ready `1960:2475`), ▾는 바 오른쪽 끝에서 24. hover·안 읽은 벨(`notification-on`)은 Figma에 없어 정함 — Figma 코멘트 2026-10-31 | P4s ✓ |
| **`host title`** `619:2116` · GUI `727:23982` | 390×64, 좌우 패딩 24. 왼쪽 `ic/menu` 24 + 로고("dudoong" + "host" 판). 벨 없음. GUI 로컬 `467:3169`가 이 파일로 옮겨졌다 | `Header` `logo="host"`(P2에 있음) | P2 · P10a |
| **`사이드바 메뉴`** `91:913`(`true` `91:912` / `false` `91:766` / **`alert` `538:2786`** 새로 생김) · GUI `727:25256`~`727:25258` | 옛 Sample GUI 로컬 `Component 1`이 이름을 바꿔 Menu 페이지로 왔다. 행 249×47, 패딩 12, 아이콘 20 + 간격 16, 글자 #F7F7F6(`606:1920`) 18(`Heading/md2`, 선택은 `- emphasized`). 선택 배경은 #F7F7F6 10%(변수 없음, 모서리 12 `36:50`) — 옛 판은 `brand/primary`. `alert`는 오른쪽에 Badge large(빨강, 숫자) | 공연 사이드바 `SidebarMenu`·`SidebarMenuItem`(`src/ui/components/SidebarMenu`). **2026-11-29**: 글자 `Heading/sm`(16/500) · 선택 `Heading/sm - emphasized`(700), 행 45h(#408 대시보드 PC 프레임과 같이 — 코드 반영) | P4s |
| **`공연 리스트_Desktop`** `585:753` · GUI `741:28246` | 1196×205. `example poster` desktop 145×205 + 간격 24 + Concert state chip large + 공연명 `Heading/md - emphasized` 20 + 호스트·날짜·시각·장소 4줄 `Body/lg` `text/secondary-label`(각 1줄 말줄임) | 공연준비 홈 PC 목록 행 | P10a |
| **`My`** `585:752` | 263×494, 배경 `Background/normal`, 모서리 20(`161:3481`), 패딩 20, 그림자 `drop shadow2`. 프로필(Avatar 45 + 닉네임 `Label/lg-emphasized` + 이메일 `Label/sm` + 검정 원 안 `ic/edit`) / 티켓·주문내역·관심 호스트·지난 공연 아카이빙(아이콘 20 `ticket`·`order detail`·`favorite`·`archiving` + `Label/md-emphasized`) / "내 호스트" + 호스트 줄(Avatar 24) + 새 호스트 만들기 / 서비스 업데이트 노트(`update`) · 로그아웃(`log out`). 구획 사이 `surface/default-border` 선. GUI 파일은 아직 이 컴포넌트를 쓰지 않는다. 항목은 와이어 관객 PC 상단 바 드롭다운(figma-structure 2026-10-25 절)과 같다 | PC 아바타 ▾ 메뉴(Radix `DropdownMenu`). **코드 `AccountMenu`·`AccountMenuTrigger`**(`src/ui/components/AccountMenu`, 2026-10-31 P4s-V). 업데이트 노트 항목은 P9c-V에서 넣었다(Q4 — 글자 `SHELL_NOTICES_LABEL`, 디자이너 답대로 지금은 "공지사항" — `shell-login-gui`). 패딩 20 · 프로필 간격 22 · 아이콘–글자 14는 Figma 값 그대로(2026-11-08 M-2 — 전에는 16 · 24 · 12로 토큰 반올림), 아이콘 20은 24를 CSS로 줄임(코드에 20 크기 없음), 그림자 새 토큰 `shadow.drop2`. 항목 선택 상태·호스트 0개/10개 초과는 Figma에 없어 정함 — Figma 코멘트 2026-10-31 | P4s ✓ |
| **`승인 메뉴_desktop`** `538:2562` · GUI `727:23999` | 112×123, 배경 #F7F7F6(`120:982`), 모서리 20(`161:3481`), 패딩 12·16. `ic_대시보드` 36 + 라벨 `Label/md` `text/secondary-label` + "0건" `Heading/md - emphasized` + 오른쪽 위 `ic/diagonal` 24 | 대시보드 통계 카드(↗ 링크형) | P13a(V) 코드: `src/ui/components/StatCard`(P13a-V #58 — 데스크탑·모바일 한 컴포넌트). **2026-11-29**: GUI PC 인스턴스가 새 DS `대시보드 _ 티켓`(`1044:911`) `tablet`으로 바뀜 — 패딩 16 · 숫자 `Heading/md2 - emphasized`(18) · `ic_대시보드` 28. 코드 PC 같은 값(#408) |
| **`승인 메뉴_mobile`** `605:1665` | 155×61, 같은 배경, 모서리 20(직접 값), 패딩 12, `ic_대시보드` 36 + 라벨 `Label/sm` + "0건" `Heading/md2 - emphasized` | 모바일 통계 카드 | P13a(V) 코드: `src/ui/components/StatCard`(P13a-V #58). **2026-11-22(Design Sync #335)**: 모바일은 GUI 로컬 `대시보드 모바일 버튼`(`1845:21576`)으로 — 오른쪽 위 ↗ 18이 생김. `StatCard` `loading`(수치 스켈레톤 48×22) · 호버 #000 5%(`cardHover`) |
| **`ic_대시보드`** `538:2072`(승인대기·승인완료·승인거절·환불요청, 36×36) · GUI `727:14604`~`727:14607` | GUI 로컬 `illust_dashboard`(`14:1529`, 지워짐)를 대체. 칠한 색 구성(#1C7CE9·#27AF59·#FA5E6C·#FD5432·#FCBC2C·#FD8708)이 옛 것과 같다 — 코드 `dashboard-*.svg`와 같은 색이다(모양은 비교하지 않았다) | `<Illustration name="dashboard-*" />`(P2에 있음). **2026-11-29**: 세트 36 → 28. GUI 인스턴스는 PC 28 · 모바일 `669:2787` 32 — 코드 `StatCard`가 CSS로 그 크기 | P2 |
| **`티켓 판매 정보`** `627:1864`(`판매 후` `605:1666` / `판매 전` `627:1863`) · GUI `748:33213`·`748:33214` | 260×238 / 260×166, 배경 #F7F7F6(`120:982`), 모서리 20(`161:3481`). 제목 `Heading/md2 - emphasized`. 판매 후: 도넛 104 + 범례(티켓 이름 `Label/sm` 1줄 말줄임 — 견본 문구 "티켓이름길면말줄임표하세요"·"색상은 고정하려고") + 판매 장수·총액(`Label/md` + `Heading/lg-emphasized`). 판매 전: "아직 판매된 티켓이 없어요!" `Body/md` `text/tertiary-label` | 대시보드 판매 카드 | P13a(V) 코드: `src/ui/components/SalesCard`(P13a-V #58). **2026-11-22(Design Sync #331 · #335)**: GUI 로컬 `티켓 판매 정보_v2`(`1905:3535` — 가로/세로)로 — 도넛 120 가운데 총 매수 · 범례 N장 · "판매 장수" 줄 없음 · 총액만, 색 · 범례 규칙 `1904:2952`(`chart` 4~6 값 바뀜 · `other` 더함). `SalesCard` `items[].tone` · **2027-01-02(Design Sync #892)**: 도넛 · 범례 색은 팔레트 200 — 하늘 `#93b4f9` · 민트 `#85db8e` · 살구 `#fbe27e` · 보라 `#b49ffd` · 분홍 `#f089b2` · 청록 `#95e1e4` · 기타 `#dddcda`(`1904:2952`). 판매 전 문구는 모바일도 `Label/md` |
| **`입장 현황`** `652:1902`(`type=데스크탑` `606:1922`만) · GUI `748:35312` | 260×166, 배경 #F7F7F6, 모서리 20(직접 값). 제목 + "100/238" `Heading/lg-emphasized` + 막대 + "QR 체크인 열기" `Label/lg-emphasized` `brand/primary` + `ic/forward` 16. 모바일 변형은 없다 | 대시보드 입장 카드 | P13a(V) 코드: `src/ui/components/EntranceCard`(P13a-V #58). **2026-11-22(#321 · #327)**: 숫자 오른쪽 정렬 · 패딩 16 · 24 · 4. **2026-11-29**: 변형 `type=default` · `tablet`(옛 `데스크탑` 지움). PC 인스턴스는 `tablet`(제목 16 · 숫자 18 · 링크 14) — 코드 PC만, 모바일은 `default` 그대로(#408) |
| **`필수 체크리스트`** `627:1799`(`unchecked` `622:2201` / `checked` `627:1785`) · GUI `748:35374`·`748:35375` | 318×287, 배경 #F7F7F6, 모서리 20(직접 값), 패딩 24·20. 제목 `Heading/md2 - emphasized` + 안내 `Body/md` + 체크 줄 3개(기본 정보 입력·상세 정보 입력·하나 이상의 티켓 생성) + Button Large [공연 등록하기](unchecked는 Disabled `206:4961`, checked는 Normal `36:77`) | 등록 전 대시보드 | P13a(V) |
| **`일정 패널`** `605:1951` · GUI `741:28401` | 293×686, 배경 `Background/normal`, 선 #EEEEED(`119:736`), 패딩 28·24, 간격 19. `날짜` + `일정` 4개 | 대시보드 우측 패널 | P13a(V) 코드: `src/ui/components/Schedule`(P13a-V #58 — `WeekStrip`·`ScheduleStep`). **2026-11-22(Design Sync #335)**: GUI 로컬 `일정 패널_v2`(`1868:2240`)로 바뀜 — 주간 줄(`날짜`) · 단계 카드(`일정`) 대신 "공연 일정 / 오늘 · M월 D일" + 세로 타임라인. 코드 `SchedulePanel`(옛 `WeekStrip` · `ScheduleStep` 지움) · **2027-01-02(Design Sync #893)**: 제목 18 · 오늘 14 · 단계 16 / 날짜 14 · "진행 중" 칩 large · 오른쪽 여백 40(1440부터 64), 선이 다음 점 가까이까지 |
| **`날짜`** `605:1875` · GUI `727:16823` | 245×79. "26년 10월" `Label/lg-emphasized` + 요일(SUN~SAT `Label/sm`)·날짜(`Label/md`) 7칸, 글자 `text/tertiary-label` | 주간 줄 | P13a(V) 코드: `Schedule`의 `WeekStrip`(P13a-V #58). |
| **`일정`** `605:1848`(`지난 일정` `605:1782` / `현재 일정` `605:1783` / `미래 일정` `605:1784` / `미래일정_공연완료` `605:1785`) · GUI `741:28379`~`741:28382` | 245폭, 모서리 12(`36:50`), 패딩 12, 체크박스 `Box` + 제목 `Label/lg-emphasized` + 날짜 `Label/md`. 지난 = 배경 #F7F7F6 + 회색 체크(`Box` checked·disabled). 현재 = 배경 `brand/primary-subtle` + 보라 체크·보라 글자 + 기간 2줄 + `img_예매완료` 90. 미래 = 흰 배경 + 테두리 `surface/default-border` + 빈 체크. 공연완료 = 날짜 없음 | 단계 타임라인 항목 | P13a(V) 코드: `Schedule`의 `ScheduleStep`(P13a-V #58). |

- 모서리 20은 같은 값이 변수(`161:3481` — `My`·`승인 메뉴_desktop`·`티켓 판매 정보`)와 직접 값(`승인 메뉴_mobile`·`입장 현황`·`필수 체크리스트`)으로 섞여 있다. 카드 배경 #F7F7F6은 변수 `120:982`(dropdown item 선택 배경과 같은 변수)다.
- 이 컴포넌트들의 숫자는 Pretendard다(§1 폰트, Q14).

### 디자이너가 남긴 사용 메모

예시 텍스트에 적혀 있던 규칙이다.

| 위치 | 메모 | 코드 |
|---|---|---|
| 대시보드 예시 `194:1126`(같은 내용의 사본 `197:3463`) | "티켓이름길면말줄임표하세요" | 티켓 이름 한 줄 말줄임 |
| 같은 화면 | "색상은 고정하려고" | 차트 색 고정 |
| 호스팅 센터 예시 `303:2082` 안 Card list 인스턴스 `303:2546` | "고스락 정기공연 최대 두줄까지 가능합니다" / "장소: 얘네는 한줄만 가능함" | 제목 2줄, 장소 1줄 말줄임 |
| Top app bar 사본 `495:457`(2026-10-25 지워짐) | 긴 제목 시험 — 2줄 뒤 말줄임 | 컴포넌트 변형(1줄)과 다르다. 통일 요청(§5) |
| `티켓 판매 정보` 범례 견본(2026-10-25 컴포넌트) | 위 대시보드 예시의 두 메모가 범례 티켓 이름 견본으로 들어갔다. 범례 이름은 1줄 말줄임으로 설정됐다 | 같음 |

### 없는 컴포넌트

계획에는 필요한데 디자인 시스템에 아직 없다. GUI 화면 파일(`1Cn4WOu6TDaSajbFIuH6fO`)에 화면 안 패턴으로 그려진 것과 여전히 없는 것을 나눴다. 디자인 시스템에 컴포넌트로 들어오기 전까지는 GUI의 모양을 따라 Radix 기반으로 만든다.

**GUI에 그려진 것** (디자인 시스템 컴포넌트는 아니다). 2026-10-25에 이 표에 있던 데스크탑 사이드바 메뉴·PC 상단 바·PC 일정 패널·대시보드 통계 카드·판매 정보(도넛)·입장 현황·체크리스트는 디자인 시스템 컴포넌트가 돼 위 "호스팅 PC·대시보드 컴포넌트"로 옮겼다(옛 원격 `Component 1`·`Frame 1707480333`~`336`을 대체).

| 컴포넌트 | GUI 노드 | 메모 |
|---|---|---|
| 바텀시트 | `759:21725`, `759:22015`(옛 `331:5853`, `324:4503`) | 티켓 선택. `vaul` |
| 모달 | `567:9468` | "주문 완료하기 / 입금 하셨나요?" 하나뿐. 거절 사유 입력처럼 본문이 있는 모달은 없다. **확인 팝업은 2026-11-01 디자인 시스템 `다이얼로그`(`758:1714`)가 됐다**(§3) |
| 햄버거 드로어 | `2834:10476`(로그인, 2027-01-03) · `2386:24102`(비로그인), 옛 `331:11622`, `331:11679` | 로그인·미로그인. 하단 내비게이션·Footer는 없다. **코드 `Drawer`**(`src/ui/components/Drawer`, 2026-10-31 P4s-V — 전체 화면, vaul `direction=left`, 머리 줄 ✕ + 오른쪽 슬롯). GUI가 Ready가 아니라 와이어 `128:2875`·`128:2931` 구조로 — **DS 후보**(관객·호스팅 두 화면에서 쓴다) |
| 수량 스테퍼 완성형(plan의 `Counter`) | `759:22015`(옛 `324:4503`) | numbering ± + 숫자 + 금액 + × 줄 |
| 태그 다중선택 패널·칩(plan의 `TagButton`) | `759:11869`(옛 `324:3237`), `748:33451`(옛 `329:7170`) | **2027-01-03(#894 · #895): 칩 33 · 모서리 8.** 4분류 패널 + 선택 수 + 초기화. 호스팅 기본 정보는 4열 버튼, 선택은 검정 채움. 컴포넌트로는 잡히지 않는다 |
| `SelectButton` | 로컬 `Check Button` `567:7982`(Default/selected) | 예/아니오, 결제방식 선택 |
| 툴팁 말풍선 | `331:11622` | "두둥에서 공연을 시작해보세요!" |
| 빈 화면 배치 | `37:758`, `579:2210`, `567:9821` | 일러스트 + 문구 + 검정 버튼. 403·404는 없다 |
| 유의사항 안내(Alert) | `727:23088`, `669:2787` | |
| 단계 표시 | `41:1996`, `55:3164` | 간편 공연 만들기 2단 진행 막대(로컬 사각형) |
| 이미지 업로드 칸 | `748:33351`, PC `748:34006` | 포스터 영역 + 가운데 Secondary "이미지 업로드" |
| 날짜·시간 입력 트리거 | `55:3164`, `748:33351` | icon input Field(달력·시계). **피커(달력 팝업)는 없다** |
| 연락처 드롭다운 열린 목록 | `748:33557` | dropdown item 5개 |
| 입장 결과 목록 | `2497:7323` | 회색 r12 안 티켓 이름 · 번호 ↔ 상태 아이콘 20 + 글자 줄(줄 사이 16). 관객 셀프 체크인 여러 장 결과 — 코드 `SelfCheckIn.css.ts` `batchList`(2026-12-25) |
| 셀프 체크인 포스터 120 | `2490:17089` | `example poster`를 120×169.8로 키운 것(DS 크기는 94×133 · 145×205). 관객 셀프 체크인 입장 확인 — 코드 `SelfCheckIn.css.ts` `poster`(2026-12-26, #667) |
| 티켓 정보 판 | `2488:7100` | 회색 r12 안 이름 · 티켓 · 티켓 번호 줄(라벨 폭 80). 관객 셀프 체크인과 호스팅 QR 결과 카드가 같은 모양 — 코드 `CheckInTicketInfo`(2026-12-25, #606) |
| 공연 전환 헤더 ▾ | 대시보드 헤더 | 헤더만 있고 전환 메뉴는 없다 |

**여전히 없는 것**
- 표(DataTable) — 예매자 관리(2026-11-03: DS 컴포넌트는 여전히 없고, GUI 예매자 관리 표 `1026:4526`(직접 그린 상자 — 머리글 44 · 행 56 · `Label/sm` 머리 · 칸 사이 16, 모바일 40 · 8)를 `DataTable` 모양으로 삼았다. 페이지 줄 지금 페이지는 배경 없이 진한 글자, `footerEnd`(엑셀) 슬롯 · 폭별 칸 `display` · PC에서만 `width` · 고른 행 배경. DS 후보 — 디자이너에게 표 컴포넌트 요청 Q104. **2026-11-07(I-h5)**: 모바일 칸 폭 `mobileWidth` — GUI 모바일 표 행(`1003:3142` · `1009:4318`)은 주문자 칸이 남은 폭(FILL), 나머지는 고정이라 고정 칸에만 준다. 값은 칸 사이 간격을 더한 폭. 표는 자동 배치라 내용이 더 길면(선물 칩 Q110 등) 칸이 늘어난다) **2026-12-26(`parity-shell`)**: 아래 줄은 번호를 가운데 칸에 두고 엑셀 버튼과 나눔, PC 번호 간격 20 · 화살표 16 · `Body/md`
- 텍스트 영역 — GUI의 소개글·티켓 설명은 한 줄 Input + 글자 수 카운터다
- 날짜·시간 피커(달력 팝업)
- 스켈레톤·로더·스피너 — Button 로딩, 화면 로딩
- 페이지네이션 또는 더 보기
- 403·404 안내 배치 — 코드는 EmptyState 배치로 `NotFoundView`·`ForbiddenView`(`ForbiddenView`는 호스팅 `HostingAccessRejected` 한 곳). 라우트 에러 경계(`error.tsx`·`global-error.tsx`)는 `RouteErrorView`(2026-11-02 패턴 점검 A5)
- "불러오지 못했어요 + 다시 시도" 줄 — 코드 `InlineError`(`src/ui`, column · row, 2026-11-02 A7 — 글자 `text/secondary-label` `Body/md` + secondary sm 버튼, 지역 fallback `DefaultErrorFallback`과 같은 문구 규칙)
- 서버 이미지 실패 자리표시 — 코드 `UploadedImage`의 `fallback`(포스터는 `<Illustration name="poster-placeholder">`). 호출 쪽에서 실패 상태를 또 두지 않는다(A6)
- 관객 데스크탑 헤더 — Top app bar는 모두 390폭. 호스팅 PC 상단 바는 `Top bar_Host`(위 "호스팅 PC·대시보드 컴포넌트")로 생겼고, 아바타 ▾ 드롭다운은 `My`로 생겼다. 관객 PC 상단 바(로고 + 글자 메뉴 + 검색 + 로그인/아바타 ▾)는 와이어프레임에만 있다(`626:19888`·`640:17991`) — 구성이 `Top bar_Host`와 같다(검색만 더함, gui-screens §3). GUI 요청 Q23
- **노란 안내 상자**(`NoticeBox`, `src/features/hosting/shared/ui`) — 티켓 옵션(`793:11743`) · 예매자 관리 · 상세 정보 · QR 체크인에서 쓴다. 읽기 전용 안내(일반 멤버 · 끝난 공연, `ReadOnlyNotice`)로 기본 정보 · 상세 정보 · 대시보드 · 티켓 목록 · 티켓 폼 · 예매자 관리 · QR에도(2026-12-31). 패딩 12 · 간격 8 · 모서리 8 · Yellow/50 + 아이콘 24 + `Label/md`(2027-01-03 #896 등). 변형: 누르는 상자(회색 바탕 + 꺾쇠 20) · 닫기(`1269:27557`) · 버튼(`2696:7746` 모바일 글 아래 8 · `2696:8144` PC 오른쪽 끝, 2026-12-29 #769). **DS 후보**(`FIGMA-CUSTOM`)
- ⋮ 메뉴(DropdownMenu) — 공연 카드(P11), 티켓(수정·삭제·판매 중단·재개, P12). **2026-11-08 `variant="card"`** — 상세 정보 탭 메뉴(GUI `1318:385`, #191 — 화면이 직접 그린 200 · 모서리 12 · 그림자 · 항목 37h `Label/lg` · 구분선). DS `dropdown`과 달라 2단계 후보(`FIGMA-CUSTOM`)
- 공연 전환 메뉴
- 공지 바 — 티켓탭 승인 알림(T-3)
- 카드 페이저(N/M) — 티켓탭 캐러셀
- 하단 내비게이션, Footer, 모바일 공연 어드민 메뉴(드로어 또는 바텀시트 — Q37)
- QR — 스캐너 프레임, 카메라 권한 거부 화면, QR 전체화면 — QR 그림은 코드 `src/ui/components/QrCode`(`qr-code-styling`, P13b-V #62 — 티켓탭 P8-V도 씀). 스캐너·권한 화면은 `features/hosting/qr`(DS 없음, 와이어 근거)
- 툴팁(ⓘ 아이콘은 있음, 내용 팝업은 없음)
- "NEW" 글자 배지 — 승인 대기 표시(GD-1). Badge는 숫자와 점뿐이다
- 거절 사유 시트 — 사유 4종 선택
- `ListHeader` — plan P2에 있고 Figma에 없다 (2026-12-24 지움 — 쓰는 곳이 없었다, 코드 전수 리뷰 2-8)
- 링크 이동 표시(`LinkProgress`) — tech-decisions §3
- 에디터 툴바 — 상세 정보(`525:4137`)는 탭 틀만 있다(Tiptap, P11)

**GUI에서 새로 나온 패턴** (계획·디자인 시스템 모두에 없었다)

| 패턴 | GUI 노드 | 쓰는 곳 |
|---|---|---|
| 인라인 경고 배너(빨간 배경) | `759:22129`(옛 `331:7397`) | "티켓은 한 주문당 한 종류만" — P6 |
| 알림 리스트 아이템(카테고리 아이콘 · 안 읽음 점 · 상대 시간) | `331:11574` | P9b |
| 주문 카드(포스터 위 D-day 오버레이 + 상태 칩) | `331:11519` | 주문내역 P9 |
| 거절 사유 박스 + 문의 아이콘 버튼 | `331:11330` 등 | 거절 주문상세 P9 |
| 프로필 아바타 + 편집 배지 | `331:11622` | 햄버거 P5a |
| 히어로 일러스트 블록 | `759:22391`(옛 `91:4925`) | 공연홈 P5a |
| 주간 달력 + 공연 단계 타임라인 | `712:1646` 우측 `일정 패널` | PC 대시보드 P13a |
| ↗ 링크가 달린 통계 카드 | `712:1646` | PC 대시보드 |
| 연락처 행 ✕ 삭제 + 유형별 placeholder | `329:7170`, `318:5764`~`318:5785` | P10a·P10b·P11 |
| 폼 하단 고정 2버튼 바([미리보기] + [저장하기]) | `748:33351`, `525:4137`, PC `748:34006`(오른쪽 정렬) | P11 |
| Input 글자 수 카운터("0/12", "0/30") | `584:4775` | P12 — Input "없는 상태"에 추가 |

**로컬 헤더 2종.** Top app bar와 별도로 GUI 화면 파일에만 있다: `basic title`(`567:9967`, search/no search — 관객 로고 헤더), `host title`(`467:3169`, 메인은 `37:758` 안, 호스팅 홈 로고 헤더 "dudoong host", 벨 없음 — 벨은 햄버거 드로어 안에 둔다. 제목형 대안은 design-requests Q17). 코드는 `Header` 하나에 로고형 변형을 둔다. 2026-10-25: `host title`은 디자인 시스템 컴포넌트 `619:2116`이 됐다(위 "호스팅 PC·대시보드 컴포넌트"). `basic title`은 여전히 GUI 로컬이다.

**`illust_dashboard`**(`14:1529`, 로컬)는 헤더가 아니라 통계 카드용 상태 아이콘 36×36 4종(승인대기·승인완료·승인 거절·환불 요청)이다. 2026-10-25에 GUI에서 지워지고 디자인 시스템 `ic_대시보드`(`538:2072`)로 대체됐다. 옛 PC 대시보드 타임라인 일러스트는 컴포넌트가 아닌 벡터 그룹(`14:1462`)이었다 — 새 `일정` `현재 일정`은 `img_예매완료`를 쓴다.

### 없는 상태

컴포넌트는 있는데 제품에 필요한 상태가 없다.

| 컴포넌트 | 없는 상태 | 디자인 전까지 코드 |
|---|---|---|
| Input | 라벨, 도움말, 에러 상태·문구, 지우기 버튼, 글자 수 카운터(GUI `584:4775`에만 그려짐) | 에러는 테두리 `status/error` + 아래 문구 Body/sm. 카운터는 `maxLength`가 있는 칸의 아래 오른쪽 "0/12"(GUI `584:4775`, 간격 4, 12 Medium, text/tertiary) |
| Button | 로딩 | 라벨 자리에 스피너, 폭 유지 |
| Dropdown | placeholder, disabled, 에러, 열린 목록 컴포넌트 | Input과 같은 규칙 |
| Toast | 성공·에러 구분, 액션 | 문구만 |
| Badge | 두 자리 이상 숫자 | 폭 늘림, 99+ |
| Ticket state chip | 서버 상태 11가지(`PENDING_APPROVE` · `REFUSED` · `APPROVED` · `GIFT_PENDING` · `GIFT_EXPIRED` · `GIFT_SENT` · `RECEIVED` · `ENTERED` · `CANCELED` · `REFUND_REQUESTED` · `REFUNDED`) 중 승인대기·승인완료·선물대기·선물완료 4가지만 있다 | **디자이너에게 에러·중립 칩 색을 요청한다**(§5). 기존 색으로 바로 만들 수 없는 이유: `status/error` = `brand/accent`라 거절 칩이 선물대기 칩과 똑같아지고, 회색(`interaction/disabled-*`)은 이미 승인대기가 쓰고 있으며 용도가 다른 토큰이다. 그때까지 코드는 컴포넌트 전용 토큰 `chip/neutral`·`chip/danger`를 두고 — 거절·취소는 `chip/danger`(글자 Coral + 테두리만, 배경 없음), 환불 요청·환불 완료·입장 완료는 `chip/neutral`, 선물 만료(`GIFT_EXPIRED`, 회수 안내가 필요한 상태)는 선물대기 모양, 받은 선물(`RECEIVED`)은 승인완료 모양 |
| Concert state chip | D-0 표기. 공연 중(`ONGOING`)은 2026-10-25에 `ing`("공연중")으로 생겼다 | `ONGOING`은 `ing` 모양("공연중"), `dDay` 0은 **"D-DAY"**(디자이너 답 2026-12-27, Figma 코멘트 `2059063143` — 모든 화면 같게). **글자는 `src/api/shared/dday.ts` 한 곳**(2026-11-02 패턴 점검 A4 — `formatDday`·`eventTimingLabel`): 사이드바 · 마이페이지 · 호스팅 모두 이것을 쓴다. 🤖 칩 밖 글자의 공연 중·종료는 띄어 쓴다("공연 중"·"공연 종료" — `EVENT_ONGOING_LABEL`·`EVENT_ENDED_LABEL`) |
| Checkbox | indeterminate | 지금 계획에는 쓰는 곳이 없다. 필요해지면 가운데 가로선 |
| Search Field | 지우기 버튼, disabled | Input과 같게 |
| dropdown item | disabled, hover | disabled는 `interaction/disabled-text`. hover는 선택 배경과 구별되는 옅은 배경(디자이너 확인) |
| list `second-radio` | 체크 안 된 상태(지금은 회색 체크 하나뿐) | Checkbox 컴포넌트 그대로 |

---

## 4. 구현 규칙

- **화면에 반영할 때**: 근거 판정(Ready for dev), 커스텀 지양과 판단 표(Figma가 DS 인스턴스 / 커스텀인데 DS로 가능 / 커스텀이고 DS로 불가), `FIGMA-CUSTOM:` 주석·Figma 코멘트 형식, 완료 기준은 [`design-workflow.md`](./design-workflow.md)가 정본이다(2026-10-31). DS로 불가해 커스텀으로 만든 것이 반복되면 §3 "없는 컴포넌트"에 올린다.
- **파일**: `src/ui/components/<Name>/{<Name>.tsx, <Name>.css.ts, <Name>.stories.tsx}`. 도메인 컴포넌트는 `features/*`.
- **변형**: `recipe()`로 정의하고 `RecipeVariants`로 props 타입을 만든다. Figma에 듬성듬성 있는 변형(Button)은 축마다 규칙을 정해 빈 조합을 채운다.
- **Radix 상태**: `data-state`·`data-disabled`를 `.css.ts`의 `selectors`로 받는다. 예: `'&[data-state="checked"]'`.
- **Figma 상태 → 코드**: Hover·Pressed·Focus·Filled·Disabled는 prop이 아니라 CSS 상태(`:hover`, `:active`, `:focus-visible`, `:placeholder-shown`, `:disabled`)다. prop으로 두는 것은 Selected처럼 앱이 정하는 상태뿐이다.
- **토큰만 쓴다**: 색·간격·모서리에 리터럴을 쓰지 않는다. Figma에 토큰 없이 들어간 값은 가장 가까운 토큰으로 옮긴다.

  | Figma 하드코딩 | 코드 |
  |---|---|
  | ~~모서리 6 (Ticket·Concert state chip, money option chip)~~ | 2026-10-31 Figma가 모두 8로 바꿨다 → `radius[2]`(코드는 2026-10-25부터 8) |
  | 모서리 8 (Filter Chip, ConcertCard 이미지 — 2026-10-25에 ConcertCard 이미지는 변수 `35:152`에 묶였다) | `radius[2]` |
  | 모서리 20 (2026-10-25 `승인 메뉴_mobile`·`입장 현황`·`필수 체크리스트` — 같은 값의 형제 카드는 변수 `161:3481`) | `radius[6]` |
  | 사이드바 메뉴 선택 배경 #F7F7F6 10%(변수 없음) | 컴포넌트 전용 토큰(검정 사이드바 위 흰 10%) |
  | 모서리 10 (Button medium Disabled `438:1797` — 다른 medium은 `Radius/3`에 묶임) | `radius[3]` |
  | 모서리 12 (아이콘 버튼 `422:630`, 56×56) | `radius[4]` |
  | 모서리 12 (tag 72×24, Toggle 트랙 45×24) · 10 (Badge 20×20, numbering 20×20) · ~~17 (Checkbox 20×20)~~ 2026-11-01 16(`Space/4`) · 28 (round Button 56×56) — 높이의 절반 이상, 즉 알약·원형. role chip(57×24)도 `Radius/7`(24)로 알약을 만든다 | 원형 `9999px` |
  | 모서리 3 (tab item) · 4.79 (포스터) | `radius[1]` |
  | 모서리를 `Space` 변수에 묶은 곳(Toast `Space/3`, dropdown item `Space/1`, Card list `Space/4`, Top bar 아이콘 `Space/10`) | 같은 값의 `radius` 토큰 — 번호가 다르다(Space/3 12 → `radius[4]`, Space/1 4 → `radius[1]`, Space/4 16 → `radius[5]`, Space/10 80 → 원형) |

  토큰에 없는 값은 디자이너에게 확인한다(§5). 칩 모서리 6은 2026-10-31에 8로 해소됐다.
- **원시 색 예외**: §1 표의 컴포넌트는 컴포넌트 전용 의미 토큰으로 묶는다. 화면 코드에서 원시 색을 쓰지 않는다.
- **아이콘(P1 구현, 2026-10-25 갱신)**: `src/ui/icons/` — Figma에서 뽑은 원본 SVG **69개(53종)**(2026-10-31 80개, **2026-11-01 85개(58종)** — ic_v2의 gift·gift-return·gift-cancel filled 24, `link` 24, 낱개 `important` 24 다색, **2026-11-07 87개(60종)** — ic_v2의 `gift-waiting`·`gift-done` filled 24)(`svg/<key>-<variant>-<size>.svg`, 크기 12·16·**20**·24 — 20은 `chevron-left`·`chevron-right`). 2026-10-25에 새 변형 11개(`edit`·`up`·`diagonal`·`pop-out`·`archiving`·`location`·`music`·`log-out`·`update` 24 outline, chevron 20 두 개)를 더했다. `ticket` filled는 세트 밖 낱개 `ic/ticket/filled/24`(`183:1130`)에서 따로 뽑는다(세트 68개 + 낱개 1 = 69, 절차는 `src/ui/icons/README.md`) → `generate.mjs`가 정리·`registry.ts` 생성 → `<Icon name variant size title? />`(인라인 SVG, 훅 없음). `IconSpec`은 Figma에 있는 조합만 타입으로 허용한다. 단색 52개는 `currentColor`. 다색 6개(`chat`, `gift` 12, `instagram`, `notification-on`, `settings` filled, `ticket-alert`)도 본문 잉크색(#141413)은 `currentColor`로 바꾸고 강조색(빨간 점, 흰 점, 리본, 회색 원, 그라데이션)만 원래 값으로 남겼다. 손으로 고친 것: `home` outline은 filled와 같은 중심선을 선 2px로 그려 만들었고(PNG 비교 일치), `Ticket-alert`는 24 viewBox로 되돌리고 배지는 Figma처럼 틀 밖으로 나가게 두어 `overflow="visible"`로 그린다(계획의 "코드에서 겹침" 대신 — 배지를 따로 빼려면 rect 한 줄 삭제). 이 두 파일은 재추출 때 덮어쓰지 않는다(`src/ui/icons/README.md`). Figma 이름 → 키 대응(`notificatio_onn` → `notification-on` 등)은 `generate.mjs`의 `FIGMA_NAME_MAP`, 그 밖은 소문자·공백 → `-`(`pop out` → `pop-out`). 라이선스 고지는 루트 `THIRD_PARTY_NOTICES.md`(lucide ISC, feather MIT). 남은 것: 한 페이지에 `instagram`을 여러 번 그리면 그라데이션 id가 겹침(내용이 같아 보통 무해).
- **shadcn 참고**: 같은 동작의 shadcn 소스에서 Radix 조합과 접근성 속성을 참고하고, Tailwind 클래스는 가져오지 않는다.
- **Storybook**: 각 컴포넌트의 Figma 변형 전부를 스토리로 둔다. 디자이너가 Figma와 나란히 비교할 수 있게 한다.

### 4-1. 에셋 관리

종류마다 출처와 바뀌는 빈도가 달라서 위치와 쓰는 방식을 나눈다.

| 종류 | 출처 | 위치 | 쓰는 방식 | Phase |
|---|---|---|---|---|
| 아이콘(`ic` 53종, 변형 69개 — 크기 12·16·20·24) | Figma Icons 페이지(세트 `36:178` + 낱개 `ticket` filled `183:1130`) | `src/ui/icons/svg/` → `registry.ts`(생성) | `<Icon />` 인라인 SVG, `currentColor` | P1 완료 · 2026-10-25 11개 추가 |
| 일러스트(빈 화면 6종, 로그인, 포스터 준비중) | Figma image 페이지(벡터) | `src/ui/illustrations/*.svg` | Figma SVG 원본 그대로. 다시 뽑는 노드 ID와 넣기 전 검사(`<script>`·`<foreignObject>`·외부 참조 없음)는 `Illustration.tsx` 주석. `<Illustration name />`이 정적 import + `<img>`로 그린다(Storybook에서 `next/image`가 안 돌아서). 빌드 해시로 장기 캐시. P2에서는 Figma 벡터가 0.3~6.5MB(포스터 준비중은 8MB 넘어 SVG 추출 자체가 막힘)라 PNG로 래스터화했다가, 2026-10-25 판에서 벡터가 가벼워져(REST SVG 8~75KB, §3 일러스트 행) SVG로 바꿨다 | P2 완료 · 2026-10-25 SVG 전환 |
| `illust_dashboard` 4종(36×36) | Figma | `src/ui/illustrations/dashboard-*.svg` | `<Illustration />` | P2 완료 |
| 아바타 캐릭터(하나 — 2027-01-01 #844) | Figma Avatar 60 변형(`1274:2874`) | `src/ui/illustrations/avatar.svg` | `Avatar` 컴포넌트가 사진이 없을 때 그린다 |
| 로고(관객·호스팅) | GUI `logo` 페이지 | `src/ui/brand/Logo.tsx` | 인라인 SVG, `currentColor`(호스팅 "host" 글자는 evenodd로 뚫음) | P2 완료 |
| 폰트 | npm `pretendard`(Saira Condensed는 Q14로 뺌 — 불러오지 않음) · Kartrider는 넥슨 공식 zip | Pretendard는 저장소에 파일 없음 · Kartrider `src/ui/fonts/kartrider/`(원본 그대로 + 저작권 안내) | 루트 레이아웃에서 적재. Kartrider는 `next/font/local`(`preload: false`, 2026-11-09 `fix-kartrider-font`) + 카드 라우트만 `KartriderPreload`(`fix-kartrider-preload`) | P1 완료 |
| 사용자 업로드(포스터·프로필·호스트 이미지) | 백엔드 S3(presigned 업로드) | 저장소 밖 | `next/image` + `images.remotePatterns`에 업로드 도메인 | P5a |
| 고정 주소가 필요한 파일 | — | `src/app/`(favicon, robots, 기본 OG 이미지), `public/`(약관 HTML) | 파일 규칙 그대로 | P0 완료 · P5b(OG) |

- **아이콘과 일러스트를 나누는 이유**: 아이콘은 작고 한 화면에 많으며 상태에 따라 색이 바뀐다 → 인라인 + `currentColor`. 일러스트는 크고 여러 색이며 색이 바뀌지 않는다 → 인라인으로 넣으면 JS 번들만 커지므로 정적 파일.
- **Figma가 바뀌면**: 아이콘은 `src/ui/icons/README.md` 절차(내보내기 → `node src/ui/icons/generate.mjs`). 일러스트·로고는 해당 SVG만 다시 내보내 교체한다. 원본 SVG를 저장소에 두므로 무엇이 바뀌었는지 git diff로 보인다.
- **SVG 정리**: 내보낸 SVG의 `id`가 페이지 안에서 겹치지 않게 파일 이름 접두사를 붙인다(그라데이션·clipPath). 일러스트는 `<img>`로 그리므로 겹쳐도 무해하고, 인라인으로 그리는 아이콘·로고만 해당한다.
- **라이선스**: 외부에서 온 에셋은 루트 `THIRD_PARTY_NOTICES.md`에 고지한다.

### 4-2. P2 구현 기록 (2026-10-17)

**결정**

| 항목 | 결정 | 이유 |
|---|---|---|
| 날짜·시간 입력 | 네이티브 `<input type="date"/"time">`을 icon input 모양으로 감쌈. 값은 `'yyyy-MM-dd'`·`'HH:mm'` 문자열, 칸 어디를 눌러도 `showPicker()` | 피커 디자인이 없고, 모바일 네이티브 피커가 가장 쓰기 좋으며 의존성이 없다 |
| 뒤로가기 | 열린 시트·모달·팝업을 닫는다(사용자 결정, patterns §6) | — |
| 오버레이 토큰 | `color.overlay.dim`(라이트 Neutral 900 70%)·`overlay.shadow`, `zIndex.popover`(1150 — 모달 위, 토스트 아래) 추가. 드롭다운 목록·팝오버·툴팁·메뉴가 popover | 딤 전용 토큰을 둔다(다크 모드 미지원이라 `background.dark`와 겹쳐도 되지만 이름으로 용도를 나눈다). Figma 딤은 모달 검정 80%·시트 Neutral 900 70%로 달라 70%로 통일 |
| Button | `variant="dark"`(검정 채움 — 빈 화면·주문 완료 버튼), `loading`(라벨 폭 유지 + 스피너, `aria-busy`, 변형 색 유지) 추가 | GUI가 Primary 채움을 검정으로 덮어써 쓴다 |
| 칩 neutral·danger | `Chip.css.ts` 안에서 기존 의미 토큰을 조합(neutral = surface.container 배경 + defaultBorder + text.secondary, danger = 배경 없음 + dangerLabel) | 디자이너 색이 오기 전 임시(§3 "없는 상태") |
| Footer · NavBar | 만들지 않음(보류) | plan·storyboard·GUI·v1 어디에도 쓰는 곳이 없다. GUI는 햄버거 드로어 |
| Tooltip (2026-12-24 지움 — 쓰는 곳이 없었다, 코드 전수 리뷰 2-8) | 터치로 열리지 않으므로 모바일 ⓘ 설명은 Popover | Radix Tooltip 동작 |
| DropdownMenu | `modal={false}` | 메뉴 항목에서 확인 팝업을 열 때 body `pointer-events`가 남는 문제 회피 |

**react-hook-form 연결**

| 컴포넌트 | 연결 | 이유 |
|---|---|---|
| Input · SearchField · TextArea · DatePicker · TimePicker | `register` | 네이티브 요소에 ref·onChange·onBlur·name이 그대로 간다 |
| Dropdown · Checkbox · Toggle · Radio · SelectButton | `Controller` | Radix(button 기반), 값은 콜백으로만 나온다. `field.ref`는 트리거에 붙어 검증 포커스가 간다 |
| Counter | `Controller` | 값이 number, 입력 칸이 없다. `field.ref`는 줄이기 버튼(min에서 비활성이면 포커스 못 받음) |
| TagButtonGroup | `Controller` | 값이 string[]. `field.ref`는 첫 칩 |
| DropZone (2026-12-24 지움 — 쓰는 곳이 없었다, 코드 전수 리뷰 2-8) | 폼 밖 | `onFile` 콜백뿐. 업로드 결과 키를 `setValue`로 넣는다(P3 upload.ts, P11) |

예제: `src/ui/stories/FormWithRHF.stories.tsx`(zod + 제출 play).

**Figma와 다르게 한 것**(2026-10-17 기록 — 2026-11-08 M-2에서 다시 봄): 아래는 **지금 Figma와 값이 같다** — SearchField 아이콘 오른쪽(지우기 버튼은 그 왼쪽, 아이콘 크기 20도 2026-11-08에 맞춤), Tabs 44(모바일 `md`) · 48(데스크탑 `lg`)(Figma도 2026-10-25부터 같은 값), 칩 모서리 8 · 내용 폭(Figma `tag_v2`도 8 · 내용 폭), dropdown item 36h(Figma 2026-10-31 판부터 36h — §8), Header 아이콘 영역 40(Figma 슬롯 40×40), Toggle 손잡이 색(원시 색 Common/100 대신 `background.normal` — 값 같음). "토큰에 없는 간격 10 → 8"은 TagButton 칸 · 줄 사이를 Figma대로 10으로 되돌렸다(2026-11-08, 분류표 O23). 남은 차이: Header 제목 1줄 말줄임(분류표 A3 — 확인 필요). 바텀시트 · Modal 모양은 2026-11-08 M-1 `fm-ds-overlays`(#172)가 Ready 화면대로 맞췄다(§8 그 절).

**디자이너 확인**: 일러스트 벡터 단순화(가능하면 SVG로 — 2026-10-25 해결, SVG 전환), 칩 모서리 6과 neutral·danger 색, 딤 색·투명도 통일과 시트 모서리 0, dropdown item hover 색, Toggle·Radio·SelectButton·TagButton disabled 모양, 간격 10, Tabs 높이, 날짜·시간 placeholder 문구, 403·404 문구·일러스트, Avatar 사진 변형, Header 제목 줄 수.

**미확인(실기기)**: iOS Safari 바텀시트 스크롤 잠금·키보드 회피(`useSheetKeyboard` — 2026-12-31 아이폰에서 깨진 것을 고침, 다시 확인 대기 · BottomSheet 스토리 `WithInput`·`LongContent`로 확인), 안드로이드 하드웨어 백·iOS 스와이프 백으로 오버레이 닫힘, DatePicker의 iOS placeholder·`showPicker`.


### 4-3. Figma 동일화 M-2 — 디자인 시스템 컴포넌트 기본값(2026-11-08, `fm-ds-components`)

분류표 [`figma-deviations-2026-11-07.md`](./figma-deviations-2026-11-07.md) §3-2 · §3-3의 **맞춤** 줄. 고치기 전에 DS 메인 값과 **Ready 화면 인스턴스 값**(REST)을 같이 쟀다 — 둘이 다르면(GUI 파일이 라이브러리 새 판을 아직 안 받았거나 인스턴스가 덮어씀) Ready가 이긴다(R1 · 목표 "Ready 화면과 100% 동일"). 토큰에 없는 값은 분류표 판정대로 **값 그대로**(원시 px · 색) 넣었다 — 새 토큰은 없다. 이 값들("20 묶음" — 20 · 22 · 14 · 19 · 9 · 3 · 47 · 56)을 DS 쪽에서 `Space` 변수로 고칠지는 2단계(분류표 §5-2 "올리기 전에 정할 것").

| # | 컴포넌트 | 전 | 지금(Figma대로) | DS 노드 |
|---|---|---|---|---|
| A1 | `Chip`(tag_v2) `theme=border` 테두리 | 진한 색 100% | **그대로 100%** — DS 메인은 40%지만 Ready 인스턴스(`767:50048` · `975:10756` · `1182:10899` · `1029:7706`)가 모두 100%라 화면대로(🤖 Claude 판단 — 디자이너 확인) | `693:761` 등 stroke opacity 0.4 |
| A4 | `Header` 공연 전환 ▾ 원 | 16 | 12(아이콘 12와 같은 틀) | `510:1994` |
| A5 | `Toggle` 손잡이 | 20 · 안쪽 2 | 19.5 · 안쪽 2.25 | `77:4` |
| A7 | `Button` primary 2(`tonal`) medium 글자만 | 46h | 45h(아이콘 있는 판 46 그대로) | `754:2529` |
| A9 | `Button` medium 아이콘 + 글자 간격 | 6 | 5 | `36:68` |
| A10 | `SearchField` 검색 아이콘 | 16(icon input 규칙) | 20 | `73:6` |
| A11 | `SalesCard` 판매 전 여백 | `space[8]`(PC 64 · 모바일 48) | 위 47 · 아래 56 | `627:1860` |
| A12 | `Schedule` 현재 일정 아래 | `space[9]`(PC 80) | 64 | `605:1783` |
| A13 | `Schedule` 체크 ↔ 글자 | 위 정렬 | 세로 가운데 | `605:1848` |
| A14 | `Schedule` 주간 줄 위아래 · 제목–날짜 · 패널 주간 줄 아래 | 8 · 4 · 16 | 9 · 3 · 19 | `605:1852` · `605:1761` · `605:1951` |
| A15 | `StatCard` PC 아이콘 – 글자 | 24 | 20 | `538:1581` |
| A16 | `SalesCard` 도넛 줄 위 | 24 | 20 | `605:1388` |
| A17 | `TopBar` 오른쪽 간격 · 아바타 ▾(`AccountMenuTrigger`) | 16 · 아바타–이름 8 · 이름–▾ 8 | 20 · 10 · 0, ▾는 바 끝에서 24 | `538:4220` · `538:4222` |
| A18 | `AccountMenu`(My) | 패딩 16 · 프로필 24 · 항목 12 | 20 · 22 · 14 | `585:752` |
| A22 | `Loader`(Spinner) 바탕 원 | 투명도 0.25 | 0.3 | `772:1178` |
| A23 | `Radio` 바탕 | 흰색 | 채움 없음(transparent) | `295:1851` |
| A24 | `Badge` 숫자 색 | `text.onBrand` #F7F7F6 | **그대로 #F7F7F6** — DS 메인은 #FFFFFF지만 Ready 인스턴스(`669:2350` · `712:1646`)가 #F7F7F6이라 화면대로(🤖 Claude 판단 — 디자이너 확인) | `198:1638` |
| A27 | `ConcertCard` 포스터 비율 | 163/231 | 163/230 | `121:1008` |
| O23 | `TagButtonGroup` 열 배치 칸 · 줄 사이 | 8 | 10 | GUI `748:33526` · `748:33535` |
| H23 | `SalesCard` · `EntranceCard` 안쪽 좌우(입장 현황은 위도) — M-5 2026-11-08 | 24(`space[5]`) | 20(값 그대로 — DS 메인 · 대시보드 PC · 모바일 인스턴스 모두 20) | `605:1666` · `627:1863` · `606:1922`, GUI `767:37494` · `767:37454` · `727:17789` · `727:17817` |

**더한 변형(R1 — 사용자 결정 2026-11-07 "화면대로", `FIGMA-CUSTOM:` 주석, 2단계 후보 — 분류표 §5-1)**
- `Button round` — 원형 32 · 패딩 0 · 아이콘 16, `variant="secondary"`와 쓴다(DS `size=small-round` `1201:167` · 비활성 `1201:359`). 2026-12-27 #754에서 바꿨다 — 전에는 대시보드 머리가 직접 그린 원 34(R1a `727:23261`)였는데 쓰는 화면이 없어졌다. `iconOnly`와 같이 쓰지 않는다(컴포넌트가 막는다).
- `Fab tone="brand"`(R1b) — 배경 `brand.primary` · 아이콘 `text.onBrand`, Hover · Pressed는 Button Primary 상태 색. GUI `793:2469`(티켓 목록)가 round Primary 채움을 `brand/Primary`로 덮어쓴 것. 기본은 `tone="dark"`(검정). **2026-12-06**: DS round Primary가 보라가 되어 `brand`가 기본(덮어쓰기 아님), 검정 `tone="dark"`가 호스트 홈 · 멤버 [+] 덮어쓰기(FIGMA-CUSTOM)로 바뀜.

---

## 5. 디자이너에게 전할 정리 요청

미완성 파일이라 당연한 것들이다. 코드로 옮기기 전에 정리되면 토큰 이름을 한 번만 정하면 된다.

**색**

2026-10-25 판에서 달라진 것: Concert state chip D-day·지난 공연이 의미 색으로 바뀌었다(원시 색 요청 일부 해결). 대비는 D-day 3.53:1(옛 2.15:1), 지난 공연 2.86:1(옛 3.10:1), 새 공연중 3.53:1. primary 2 버튼 글자가 Violet 300으로 바뀌어 대비가 2.75:1(옛 4.04:1)로 낮아졌다. Tabs 미선택(`interaction/inactive` on 흰색)·`Top bar_Host` 비활성 메뉴(`text/tertiary-label`)는 2.01:1. `favorite` 선 색은 로컬 변수가 됐다. Tabs 높이 차는 모바일에서 없어졌다(데스크탑 변형은 48·44). 새로 쓰인 변수 12개의 이름 확인이 필요하다(§1).

| 대상 | 지금 | 요청 |
|---|---|---|
| 의미 색 이름 중복 | `text/primary`·`tertiary`·`secondary`는 `-label` 짝과 Light 값이 같다(Dark 차이는 다크 모드 미지원(사용자 결정 2026-10-25)으로 무관) | 한 벌로 합치기 |
| 경고와 에러 | `status/warning` = `status/error` = Coral-red 400 | 경고를 다른 색으로 할지. 지금은 둘 다 컴포넌트에서 안 쓴다 |
| `on Primary container` | 이름과 달리 money option chip **배경**으로 쓰인다(그 위 글자 `text/inverse`, 대비 3.96:1) | 이름·용도 정리, 대비 4.5:1 이상 |
| `Primary container` 위 `text/brand-label`(primary 2 버튼) | 대비 4.04:1 | 대비 4.5:1 이상(Dark 값 조정 요청은 다크 모드 미지원(사용자 결정 2026-10-25)으로 닫음) |
| Concert state chip D-day | 글자 Coral-red/200 on 배경 Coral-red/50, 대비 2.15:1 | 대비 확보 |
| 상태 칩 대비 | Concert D-day 2.15:1, Ticket 승인대기 1.73:1, Ticket 선물완료·Concert 준비중 2.90:1, Concert 지난 공연 3.10:1, Ticket 선물대기 3.53:1 | 글자 대비 4.5:1 이상 |
| 칩 색 체계 | 에러 계열 칩 색이 없다(`status/error` = `brand/accent`라 선물대기와 같아진다), 중립 칩 색이 없다 | 에러·중립 칩 색 추가 |
| 대시보드 상태 아이콘 색 | 예시 `194:1126`에서 덮어쓴 색 — 승인 `status/success`, 거절 `brand/accent`, 대기는 노랑 직접 값(#FFDC4F·#FFB32F, 토큰 없음). 칩 체계(보라·회색)와 다르다 | 대기 의미 색 추가, 아이콘과 칩 색 체계 맞추기 |
| `surface/default-label` | 이름은 label인데 surface 그룹(Dark가 `#FFFFFF` 직접 값인 문제는 다크 모드 미지원(사용자 결정 2026-10-25)으로 무관) | 용도와 그룹 확인 |
| 원시 색 직접 사용 | §1 표(Avatar, role chip, 상태 칩, concert menu, Toggle, 포스터) | 의미 색 추가(예: `avatar/*`, `role/*`, `chip/*`) |
| 의미가 다른 토큰 | round Button 배경 `text/primary`, Checkbox 채움·Radio 점 `text/primary-label`, 지난 공연 칩 글자 `surface/strong-border`, numbering 배경 `surface/default-label`, `ic/Settings` filled의 회색 원 `surface/strong-border`, Avatar grey 배경 `surface/default-border`(Avatar 그림 자체는 #131313·#FFFFFF·#D9D9D9 직접 값) | 배경·채움용 의미 색으로 |
| Atomic 컬렉션 공개 | 라이브러리 공개 대상이고 모든 용도에 쓸 수 있다 | 공개에서 숨기기 |
| Semantic 견본 페이지 | 38개 중 31개만 보이고, "disabled" 견본이 `text/tertiary-label`에 묶여 있다. 라벨 `border-default`·`border-strong` ↔ 변수 `default-border`·`strong-border` | 견본 갱신(코드는 변수 기준) |

**간격·모서리·글자**

| 대상 | 지금 | 요청 |
|---|---|---|
| 모서리 변수 | Toast(`Space/3`), dropdown item(`Space/1`), Card list(`Space/4`), Top bar 아이콘(`Space/10`)의 모서리가 Space 변수에 묶임. Component 변수 17개가 모든 용도로 열려 있어서 생긴다 | `Radius` 변수로. 변수 용도를 Space는 간격·패딩, Radius는 모서리로 제한 |
| 원격 변수 연결 | 아이콘 세트의 선 굵기와 `favorite` 선 색, Toast 테두리 굵기가 shadcn 키트 변수에 묶여 있다(2026-10-25: `favorite` 선 색은 로컬 `text/primary-label`로 바뀜) | 연결 끊고 값 또는 자체 변수로 |
| 하드코딩 모서리 | ~~칩 6~~(2026-10-31 8로 해소), Badge 10, numbering 10, tag 12, Toggle 트랙 12, Checkbox 17, tab item 3, 포스터 4.79, Button medium Disabled 10(형제는 변수) | Radius 토큰으로, 알약·원형은 원형 값으로. 칩 6은 토큰에 없는 값 |
| 텍스트 스타일 미연결 | ConcertCard 제목(Kartrider 18), Dropdown 글자, Badge 숫자, 복사 버튼 | 스타일 연결. Kartrider 18용 `Title` 작은 크기 추가 |
| 이름 규칙 | 컬렉션 `Sementic`, `Background`만 대문자, `on Primary container` 공백, emphasized 표기 혼재(` - emphasized` 대 `-emphasized`), 견본 라벨 `md1` ↔ 스타일 `md`, "Katrider" 오타 | 정리 |

**컴포넌트**

| 대상 | 지금 | 요청 |
|---|---|---|
| Input 플레이스홀더 | "stakeholder" | "placeholder" 또는 실제 예시 문구 |
| Search Field 아이콘 | 외부 라이브러리 `icon/search` | 자체 `ic/search`로 |
| Avatar | 크기는 24 · 32 · 40 · 60으로 정리됨(2027-01-01 #844, 40은 실제 40) | 사진 표시 여부 |
| Tabs | 2개 고정, 선택 44h·미선택 42h(2026-10-25 모바일은 44 통일, 데스크탑 변형은 48·44 → **2026-10-31 데스크탑도 48 통일, 해소**) | 탭 개수 자유 |
| ~~새로 쓰인 변수 12개(2026-10-25, §1)~~ | 2026-10-31 Desktop Bridge로 이름 확인(§1) — 요청 닫음. 같은 값 의미 색 합치기는 "의미 색 이름 중복"으로. 옛 메모: 이름을 REST로 읽을 수 없다. 대부분 기존 의미 색과 같은 값이다(#F7F7F6·#FFFFFF·#EEEEED·#0A0A09 등) | 이름 알려 주기. 기존 의미 색과 같은 값이면 하나로 |
| primary 2 상태 색(2026-10-25) | 글자가 Violet 300으로 바뀌어 대비 2.75:1 → 같은 날 Violet 400으로 되돌아가 Normal 4.04:1. Hover 2.76:1은 그대로. **2026-11-29(#409) 배경이 Violet 50 · 100 · 200으로 — Normal 5.47:1 · Hover 4.04:1(해결, Q270 닫음)** | 대비 4.5:1 이상 |
| Tabs 미선택·상단 바 비활성 메뉴 | 회색 #B8B7B3 on 흰색 2.01:1 | 대비 확인 |
| Tabs disabled(2026-10-25) | Figma에 disabled 탭이 없다. 코드는 `interaction/disabled-text`(Neutral 300)를 쓰는데 미선택 `interaction/inactive`도 Neutral 300이라 둘이 구분되지 않는다(커서만 다름) | disabled 탭 색 정하기(또는 disabled 탭을 쓰지 않기) |
| "Tablet-QR만" 프레임 이름 | 1133 프레임 2개(`35:172`·`569:5224`)가 12칼럼 데스크탑 그리드가 됐는데 이름은 "QR만"이다 | 이름 정리(Q39) |
| list | `second-radio`가 체크박스를 씀, "복사" 버튼이 컴포넌트가 아님 | 이름 또는 부품 정리 |
| Top app bar | `profile` 값 Default/true/false 중 Default가 하나뿐, 제목이 텍스트 속성 아님, 긴 제목 말줄임이 1줄(`Title+Backward`)·2줄(사본 — 2026-10-25 지워짐)·없음(나머지)으로 제각각 | 축 정리, 말줄임 1줄·2줄 중 하나로 통일, Slot에 뒤로가기·액션 아이콘 예시 |
| Button Secondary | 글자색이 크기마다 다름(`text/primary`·`secondary-label`·`secondary`) | 하나로 |
| Card list ⋮ | 지난 공연 카드에도 ⋮가 그려져 있다 | 준비중 + 매니저 이상일 때만 보이는지 확인 |
| 칩 체계(2026-10-31) | 새 범용 칩 `tag_v2`(6색 × 3테마 × 2크기 × 2모양)와 옛 Tag 5종(Ticket state chip·tag·role chip·Concert state chip·money option chip)이 같이 있다. cyan·purple은 원시 색(Teal·Purple) 직접. `Ticket state chip_host`는 변형 이름이 `state2`·`state3`이고 GUI에서 안 쓴다 | 코드는 2026-10-31 `tag_v2`로 바꿨다(§3) — Figma 화면의 옛 칩(Ready 대시보드의 Concert state chip 등)을 `tag_v2`로 바꿔 주기, cyan·purple 의미 색, ~~small 좌우 10을 토큰 값(8 또는 12)으로~~(2026-11-07 8로 됨), `Ticket state chip_host` 정리·삭제 |
| 아이콘 세트 두 벌(2026-10-31, 2026-11-01 갱신) | `ic` 세트와 섹션 "ic_v2 (인스턴스 스왑용)"의 `ic_<이름>` 세트 56개가 같이 있다. 2026-11-01 ic_v2도 공개됐고 새 그림(gift filled 등)은 ic_v2에만 들어간다 | 어느 쪽이 정본이 되는지, `ic` 세트를 지울 때 알려 주기(코드 아이콘 이름이 달라진다). 코드는 이름만 `ic` 체계로 두고 그림은 둘 다에서 가져온다 |
| 없는 상태 | §3 "없는 상태" 표 | 우선순위: Input 에러, Button 로딩, Ticket 거절·환불 칩 |
| 없는 컴포넌트 | §3 "없는 컴포넌트" 목록 | 우선순위: 모달·바텀시트·날짜 입력 |

**아이콘·정리**

| 대상 | 지금 | 요청 |
|---|---|---|
| 아이콘 이름 | `notificatio_onn` 오타, 대소문자 섞임(`Ticket`, `Settings`), 공백(`up down`, `order detail`, `open chat`), 밑줄(`image_add`). `info`(24)는 이름과 달리 문서 편집 그림(lucide `file-pen`) — 느낌표는 `circle-request`, `information`(16)은 i | 이름 정리 |
| 세트 밖 낱개 아이콘 | 선물 filled 12(`439:1836`), 선물 outline 낱개 벡터 5개(약 13px, `439:1843~1847`, 선 색은 원격 변수), 컬러 말풍선 30(`422:652`), 검색 20(`321:1558`), `icon/chevron-down` 12·24 낱개 프레임, `image 1 [Vectorized]`(`473:1599`), 외부 `icon/clipboard-list`(`344:370`) | 세트에 넣거나 지우기 |
| 아이콘 색 | 58개 변형 중 54개는 변수(53개는 `text/primary-label` 등 로컬, `favorite`는 shadcn 원격 `mode/foreground`), 4개는 변수 없음(`phone` #292929, `open chat`·`etc` #292828, `instagram` 그라데이션) | 단색은 같은 의미 색으로 |
| 아이콘 벡터 | `home` outline이 SVG로 뽑으면 외곽선이 빠진다, `Ticket-alert` 배지가 24 틀 밖으로 나간다 | 벡터 정리(외곽선 평탄화), 배지는 틀 안으로 |
| Alert 예시 | 대시보드 예시 안 Alert에 숨김 처리된 shadcn Button(`197:2975`) | 지우기 |
| 숨긴 이미지 | Top bar 3개(`197:4241`·`197:4639`·`197:4848`), Icons 2개(`473:1566`·`473:1587`), image 3개(일러스트 원본 `499:1440`·`503:1161`·`506:1636`) | 지우기 |
| 대시보드 예시 | 같은 내용이 두 벌(`194:1126`, `197:3463`) | 하나로 |
| 삭제된 컴포넌트를 가리키는 인스턴스 | Sample GUI의 `icon/settings`(`62:3992`)·`icon/log-out`(`62:3988`), 옛 `list/third/badge/선물대기`(`202:2073`)·`…/승인대기`(`202:2206`) | 현재 컴포넌트로 바꾸기 |
| 빈 페이지 | "Page 22" | 지우기 |

---

## 6. Sample GUI 페이지

사용 컴포넌트 목록만 확인했다. 화면 자체는 읽지 않았다. 외부 키트와 디자인 시스템 컴포넌트를 섞은 시안이다.
- **원격 shadcn 키트**: Input, Date Picker Input, Radio Group·Radio, Switch, Pagination, `Decoration`, `Icon / *` 아이콘(`Icon / circle-dashed`, `Icon / calendar`, `Icon / plus` 등), `lucide/loader`, `header`·`header 2`
- **세 번째 아이콘 세트 `icon/*`(원격)**: search, chevron-up/down/left, arrow-up-right, link, view, image-plus, plus, user, clipboard-list
- **원격 macOS 키트**: Segmented Control, Push/Pulldown/Pop-Up Button, Text Field, Search Field, 표용 List Item·Column Header, 사이드바 `Item`·`Section Header`·`_Disclosure - Header`, `Window`, `Liquid Glass - Medium`
- **원격 iOS 키트**: `Status bar - iPhone`, `Home Indicator`, `StatusBar`
- **디자인 시스템 컴포넌트**: ConcertCard, Filter Chip, Toggle, SortButton, Badge, Ticket state chip, Checkbox(`Box`), Avatar, tag, `ic` 다수
- **로컬 전용**: `Component 1`(`91:913`, 데스크탑 사이드바 메뉴) — 2026-10-25에 `사이드바 메뉴`로 이름이 바뀌어 "┗ Menu" 페이지로 옮겨졌다(§3). Sample GUI 안 인스턴스 21개도 같은 이름이 됐다. 나머지 Sample GUI 변경은 컴포넌트 변경이 인스턴스에 따라온 것(Avatar 색, 사이드바 메뉴 색)이다
- **삭제된 컴포넌트를 가리키는 인스턴스**: `icon/settings`·`icon/log-out`(햄버거 안), 옛 `list/third/badge/선물대기`·`…/승인대기`

디자인 시스템 기준으로 보지 않고, 날짜 입력·페이지네이션·데스크탑 사이드바가 필요하다는 신호로 쓴다(§3 "없는 컴포넌트").

---

## 7. 확인할 것

| 항목 | 언제 |
|---|---|
| Radix의 React 19 호환과 유지보수 상태 | P0 |
| Kartrider Kor 웹 임베드 라이선스 | P1 전 |
| ~~다크 모드 출시 범위~~ | 닫음 — 다크 모드 미지원(사용자 결정 2026-10-25) |
| 브레이크포인트 확정 | P1(2026-10-25 GUI 스펙으로 다시 — 호스팅 1133, 관객 1024는 Q38. → 2026-10-31 사용자 결정: 관객·호스팅 모두 1024, 토큰 나누기 없음) |
| 실제 화면 디자인 페이지(디자인 시스템 파일 밖) | 받는 대로 |
| ~~새로 쓰인 변수 12개의 이름(§1)~~ | 2026-10-31 확인 — 닫음 |
| ~~TODO: `tag_v2` small 좌우 여백~~ — **닫음(2026-11-07 `ds-sync-1107`)**: 디자인 시스템 14:23Z 판에서 small 좌우가 `Space/2` 8로 묶여 코드 `space[2]` 8과 같아졌다 | 끝 |
| TODO: Ready 대시보드 9장의 옛 Concert state chip → `tag_v2` 교체(디자이너 쪽). 코드는 이미 `tag_v2` 같은 색이라 바뀌어도 고칠 것 없음 — 색이 달라지면 쓰는 화면의 color·theme만(Figma 코멘트 2026-10-31, `300:1067`) | 디자이너 답 |
| 스토리 테스트에 a11y 자동 검사가 없다(결정 요약) — 대비·라벨은 사람 검토로만 본다. `@storybook/addon-a11y`를 넣을지 | 정하지 않음 |

### 검증 기록

| 회차 | 고친 것 |
|---|---|
| 1회차(2026-10-15) | Button을 "shadcn 변형"으로 본 판단 철회(아이콘 자리는 자체 `ic/name=blank`). Input·Dropdown·Toast도 출처 단정 철회. 아이콘 58종 → 44종(변형 58). Avatar 변형 9개·40=45px. 원시 색 직접 사용, 없는 상태, 사용 메모, Sample GUI 원격 키트, 모서리 변수 오용 범위, 하드코딩 값 표 추가 |
| 2회차(2026-10-15) | shadcn 흔적 재정리 — 아이콘 세트 선 굵기·Toast 테두리가 shadcn 키트 원격 변수에 묶여 있고 아이콘이 lucide 방식(둥근 선 2px)이라 lucide 바탕일 가능성. "원격 인스턴스 없음" 철회. `on Primary container` 용도(배경)와 대비 수치 정정, 아이콘 색 "직접 값" 정정(54/58은 변수). 다색 아이콘 `chat`·`gift` 12, 원시 색 표·모서리 표 보강(알약·원형 정리), Top app bar 말줄임과 공연 전환형, Ticket state chip 11가지 중 4가지, 없는 컴포넌트 15개·없는 상태 4개 추가, Button `variant` `subtle` → `tonal`, Filter Chip P2로 |
| 3회차(2026-10-15) | 아이콘 출처 확정 — SVG 좌표 비교로 24 outline 37개 중 26개가 lucide와 같고 6개는 고친 것, 5개는 자체, filled 12는 lucide에 없음. `lucide-react`는 쓰지 않고 Figma SVG 한 경로 + 라이선스 고지. `info` 그림 정정(file-pen), SVG 추출이 깨지는 `home`·`Ticket-alert`, 다색 아이콘의 다크 모드 문제. Card list·example poster Phase P5a → P10a(호스팅 센터 카드), Top app bar P2 `Header`로. Ticket 칩 임시안 정정(`status/error` = `brand/accent`라 거절이 선물대기와 같아짐 → 칩 전용 토큰), Concert chip ONGOING, 상태 칩 대비 6건, 대시보드 상태 아이콘 색, plan P2와 대응 안 된 컴포넌트 6개 추가 |
| GUI 반영(2026-10-15) | GUI 화면 파일 반영 — PC 대시보드 3단 레이아웃과 1024~1279 중간 배치 필요(§2), 없는 컴포넌트를 "GUI에 그려진 것"(18개)과 "여전히 없는 것"으로 나눔, GUI 새 패턴 11개, 로컬 헤더 3종, 숫자 폰트 이름 불일치(saira extra condensed), Inter·Geist는 잔재, Input 글자 수 카운터 |
| GUI 검증 1회차(2026-10-16) | 숫자 폰트 정정 — GUI에 Saira Condensed가 실제로 쓰였다("쓰인 곳이 없다" 철회). `illust_dashboard`는 헤더가 아니라 미사용 상태 아이콘 4종(로컬 헤더 3종 → 2종). Inter·Geist 범위를 숨김·삭제예정·메모 레이어까지로 |
| GUI 검증 2회차(2026-10-16) | `host title` 메인 컴포넌트가 `37:758` 안에 있다는 점 정정, 로고형 헤더는 벨이 없어 벨을 햄버거 드로어 안에 둔다(Q17), Inter·Geist 범위 정정, 이 검증 기록 표의 끊김 수정 |
| GUI 검증 3회차(2026-10-16) | Inter 범위를 주문상세·목록 7개 프레임으로 좁힘. PC 호스팅 셸에는 실제 벨이 없어(사이드바 아이콘은 자리표시) 사이드바 하단 사용자 줄에 둔다 |
| GUI 반영(2026-10-25) | GUI "Ready for dev" 판 — §2 호스팅 반응형 스펙(1133/1280/1440, 1133~1279도 3단, 사이드바 268, 우측 패널 286/335/388, 상단 바 58)으로 `Desktop - 27` 문단 대체, 브레이크포인트를 호스팅 1133 / 관객 1024(Q38)로 나눠 적음(→ 2026-10-31 둘 다 1024로 합침, Q38 닫힘). PC 벨은 상단 바(사이드바 하단 사용자 줄 철회). `Component 1` → `사이드바 메뉴`, 통계 카드 → `승인 메뉴_desktop`, 지워진 GUI 노드 id 갱신 |
| 디자인 시스템 반영(2026-10-25) | 디자인 시스템 파일 2026-10-25T09:12Z 판을 10-14T17:51Z 판과 비교(REST 파일 JSON의 노드·변수 바인딩·스타일 + 렌더·SVG 내보내기). 새 페이지 "┗ Menu"와 호스팅 PC 컴포넌트 14개를 §3 새 표로 — GUI 원격 컴포넌트가 이 파일 것임을 키로 확인하고 "없는 컴포넌트"의 해당 6행을 옮김. Button 27 → 68변형·상태 색 표·medium 46h, round Secondary. Tabs 검정 선택·회색 미선택·데스크탑 변형. Concert state chip `ing`·`size`·의미 색. 아이콘 53종·68변형(9종 + 20 크기), `Ticket` filled 분리. 그리드: Tablet 12칼럼, host 그리드 3개, 그리드 스타일 7개 — GUI 프레임과 여백 대조(§2). `drop shadow2`. 새로 쓰인 변수 12개(이름 미확인), 옛 변수 값 변화 없음. 일러스트 SVG 크기 감소. 숫자 폰트: 디자인 시스템 `Title_number` 그대로, 대시보드 컴포넌트 숫자는 Pretendard(Q14). 코드 수정 거리는 implementation-log |
| 코드 반영(2026-10-25, 커밋 `456e5f2`) | implementation-log "디자인 시스템 변경으로 생긴 코드 수정 거리" #1~#9 처리를 반영 — §1 전용 토큰 `button`·Concert 칩 의미 색, §3 Tabs `size` md/lg(lg 48 통일), §4 아이콘 53종 69개·크기 20·`ticket` filled 낱개, §4-1 일러스트 SVG 전환(PNG 예외 문장 삭제), §4-2 "Tabs 높이 44 통일"은 모바일만, §5 Tabs disabled 색 요청, 결정 요약·§7 a11y 자동 검사 없음 |
| 다크 모드 미지원(2026-10-25) | 사용자 결정으로 다크 모드를 지원하지 않는다. 토큰 다크 세트·`data-theme="dark"` 셀렉터·`withDarkTheme` 데코레이터와 다크 스토리 4개를 걷어내고 색 토큰을 `createGlobalTheme(':root')` 한 벌로 바꿈. §1 다크 모드 문단, §5 다크 값 요청, §7 "다크 모드 출시 범위" 정리 |
| 버튼 상태 색 토큰 이름(2026-10-25) | 플러그인으로 읽은 Figma 의미 변수 이름으로 전용 토큰 `button.*`(`tonalHoverBg`·`tonalPressedBg`·`fabHoverBg`·`fabPressedBg`)를 바꿈 — §1 "버튼 상태 색 의미 변수" 표, §3 Button 상태 색 코드 반영. 값 변화 없음 |
| 디자인 시스템 반영(2026-10-31) | 지금 판 `2416497620013456256`을 10-25T09:12Z 판 `2414196346463123931`과 비교(`ds_diff.py` — REST 파일 JSON 두 판) + 변수·텍스트·이펙트 스타일은 Desktop Bridge로 지금 값을 읽어 코드 토큰과 대조. §1(`interaction/disabled` Neutral 200, 새 변수 2개, 변수 12개 이름), §3(Button·Input·Dropdown·Checkbox·Tabs·Tag·Top app bar·ic 줄, 새 `tag_v2`·`Ticket state chip_host`), §4 칩 모서리 6 해소, §5 요청 정리, §8 변경 목록·코드 반영 거리. 기준 버전을 머리에 적고, 갱신은 `Design: 디자인 시스템` 이슈 + 버전 비교로 하기로 함 |

---

## 8. 디자인 시스템 변경 반영 기록

디자인 시스템 파일이 바뀔 때마다 절 하나를 위에 더한다. 받는 길은 둘이다 — 디자이너의 `Design: 디자인 시스템` 이슈, 그리고 화면 작업 시작 때 버전 목록 확인(이슈 없이 바뀐 것). 비교는 `python3 -I .claude/skills/gui-implement/ds_diff.py diff <기준 버전> --out <scratchpad>`, 변수 값은 Desktop Bridge(스킬 `gui-implement` "디자인 시스템 변경"). 끝나면 머리의 "동기화 기준 버전"을 올린다.

### 2027-01-02 — Bottom sheet 제목 20 · ConcertCard 날짜 13 · #873 · #869

| 컴포넌트 | 바뀐 것 | 코드 |
|---|---|---|
| Bottom sheet `835:2811` | 제목 `title size=sm` 18 → `Heading/md - emphasized` 20 | **반영함** — `sheetTitleTypography.sm`. GUI가 18로 그린 주문 상세 `994:1158` · 티켓 상세 `1029:6892`는 `titleSize="md2"` 그대로. 멤버 초대는 기본 20, 권한 안내(GUI 18)는 `titleSize="md2"`(#874 · #872, PR #881) |
| ConcertCard `137:706` | 날짜 `Label/md` 14 → `Body/sm` 13(줄 높이 140%) · 날짜 ↔ 제목 간격 4 → 0 | **반영함** |

🤖 시트 변형 하나(`835:2755`)만 제목 ↔ 설명이 4 · 아래 여백이 34이고 나머지는 8 · 32다. 8 · 지금 여백을 그대로 둔다.

### 2027-01-02 — Empty state 설명 16 · #857

| 컴포넌트 | 바뀐 것 | 코드 |
|---|---|---|
| Empty state `835:2975` | `small` · `medium` 설명 `Body/md` 14 → `Body/lg` 16(large는 이미 16) | **반영함** — `EmptyState` 설명을 모든 크기 `bodyLg`로. 공연 리스트 "검색 결과 없음"(GUI `1184:33829` Ready)은 아직 14라 화면대로 둔다 |

### 2027-01-02 — Bottom sheet 글자 · 버튼 · #859

| 컴포넌트 | 바뀐 것 | 코드 |
|---|---|---|
| Bottom sheet `835:2811` | 제목 `title size=sm` 16 → 18 · 설명 모두 `Body/lg` 16(옛 flat 14 · raised `Label/md` 14) · 설명 간격 sm · raised 8 · md2 4 · 버튼 높이 56 | **반영함** — 시트 제목 `sheetTitleTypography`, 설명 크기는 시트가 하나로 정하고 색 · 간격만 `descriptionStyle`. 버튼은 이미 56(`lg`) |

시트가 나오는 Ready 화면(멤버 초대 `1422:1911` · 옵션 추가 `931:1291` · 주문 상세 `1060:20299` · 선물 `2316:1871` 등)은 아직 옛 글자(제목 16 · 설명 12~14)다. PC 모달(#842)과 같이 더 새로운 DS를 따른다. 연락처 유형 시트 제목 20(`2783:110000`)은 DS에 없는 크기라 화면대로 둔다.

### 2027-01-02 — 다이얼로그 버튼 48 (#853)

바뀐 값은 다이얼로그 다섯(`758:1714` · `769:2008` · `772:1180` · `772:1195` · `843:449`) 안의 버튼 높이 47 → 48뿐이다. 코드 변경 없음 — `Popup`의 버튼은 Button medium이고 medium은 #822에서 이미 48이다. 쓰는 화면(GUI `1496:10812` · `1422:1395` · `1549:15221` · `1551:104649`)의 확인 창 버튼도 48로 같다. 로딩(`772:1180`)은 버튼 자리 48 안의 [확인]만 아직 47이지만 같은 medium이라 48로 둔다. 결제 요약(`772:1195`)은 DS가 medium 둘이지만 화면 시안(Ready `567:9468`의 `2251:13549`)은 Large 하나라 화면대로 Large를 유지한다(사용자 결정 2026-11-07).

### 2027-01-01 — Modal 글자 · `design-842`

받은 이슈: #842(Nemin, "폰트 크기 및 간격 수정", 세트 `835:2889`). 11:39Z 판 → 지금 판 비교: 두 변형 모두 제목 18 · 16 → **`Heading/md - emphasized` 20/700**, 설명 14/400 · 12/500 → **`Body/lg` 16/400**, 제목 ↔ 설명 4 · 8 → **4**. 폭 · 안쪽 · 묶음 사이는 그대로.

**반영함** — `Modal` `md` · `lg`(PC 모달 전부). `titleSize` · `descriptionStyle`은 모바일 시트에만 듣고, PC에서는 설명 색만 따른다. 🤖 GUI 화면의 PC 모달(`1029:6888` 18 · `956:3388` 16 등)은 아직 옛 크기로 직접 그려져 있지만 이슈가 더 새 결정이라 DS를 따랐다. 연락처 창(`size="sm"` 310) · 확인 팝업 · 입금 확인 창은 다른 컴포넌트라 그대로.

**2027-01-03 `design-889`(#890)**: 멤버 권한 · 멤버 초대 · 연락처 · 이미지 위치 조정 네 창은 새 시안(`1496:10001` · `1496:11298` · `1495:9257` · `1556:15687`)이 제목 18 · 설명 14라 `Modal` `headSize="sm"`(`ResponsiveOverlay` `modalHeadSize`)을 더했다. 기본은 20 · 16 그대로. 2단계에서 DS `Modal` 변형으로 올릴 후보.

### 2026-12-28 — 다이얼로그 본문 14 · `design-770`

받은 이슈: #770. 이슈의 다섯 노드만 다시 쟀다. 판 비교는 하지 않았고 **"동기화 기준 버전"은 그대로** 둔다.

| 영역 | 바뀐 것 | 코드 |
|---|---|---|
| `다이얼로그` · `-버튼하나` · `- 로딩` · `다이얼로그_데스크탑` | 본문 12(PC는 `Body/md` 14/400) → `Label/md` 14/500 `#5F5E5A`. 간격 · 여백 · 버튼은 그대로 | **반영함** — `overlay-text.ts` `popup` 기본값. `Popup` · `openConfirm`(popup) 전부 |
| `다이얼로그 - 결제 요약` | 같은 변경 | 반영 안 함 — 이 모양은 주문 확인 창만 쓰고, 그 Ready 화면(`567:9468` · `1989:32426`)은 아직 `Label/sm` 12다. 화면이 이긴다(design-workflow §5) |

### 2026-12-26 — "맨 위로가기" · `design-673`

받은 이슈: 없음(공연 상세 #673~#676 프레임이 쓴다). 디자이너가 관객 프레임의 ↑를 모두 컴포넌트 "맨 위로가기" 인스턴스로 바꿨다. 판 비교는 하지 않았고 **"동기화 기준 버전"은 그대로** 둔다.

| 영역 | 바뀐 것 | 코드 |
|---|---|---|
| 맨 위로가기 40(모바일 `2571:3936` · PC `2571:3996`) | 보라 + `drop shadow` → 바탕 #141413 · 아이콘 #f7f7f6 · 그림자 없음 | **반영함** — 공용 `ScrollTopButton`(쓰는 화면 전부). Hover · Pressed는 그려지지 않아 `Fab` `dark`와 같게 🤖 |

### 2026-12-26 — 새 아이콘 `ic_lock` · `design-622-625`

받은 이슈: 없음(GUI #622 화면이 쓴다). `ds_diff.py diff 2436580731409736315`(12-24T15:56Z → 지금 `2436939250022142026`, 12-25T16:31Z) — 바뀐 것은 새 세트 하나뿐. **"동기화 기준 버전"은 그대로** 둔다(12-25 절의 나머지가 아직 반영 대기다).

| 영역 | 바뀐 것 | 코드 |
|---|---|---|
| `ic_lock` filled 24(`1164:21`) | 새 세트 `1164:20`(단색) | **반영함** — `lock-filled-24.svg` · `registry.ts`. 쓰는 곳: 상세 정보 고정 "판매정보" 탭(16으로 줄여서) |
| `ic_lock` outline 24(`1164:38`) | 같은 세트 | 반영 대기 — 쓰는 화면 없음 |

### 2026-12-25 — 상태 아이콘 3종(filled) · `design-604`

받은 이슈: 없음(GUI #604 화면이 새 그림을 쓴다). `ds_diff.py diff 2429868389529950096`(12-06T13:57Z → 지금 `2436580731409736315`, 12-24T15:56Z). 이 세션은 아이콘 셋만 반영했고 **"동기화 기준 버전"은 그대로** 둔다 — 나머지가 아직 반영 대기다.

| 영역 | 바뀐 것 | 코드 |
|---|---|---|
| `ic_circle-check` · `ic_circle-reject` · `ic_circle-request` filled 24(`740:1220` · `740:1226` · `740:1233`) | 반듯한 원 → 손으로 그린 모양 | **반영함** — svg 셋 · `registry.ts`. 쓰는 곳: 셀프 체크인 · 호스팅 QR 결과 카드 · 티켓 번호 결과 |
| 같은 셋의 outline 24 · `ic_clock`(16 · 24) · `ic_settings` filled | 다시 그림 | 반영 대기 — 대시보드 안내 · 멤버 권한 시트 · 공연 취소 등 다른 화면 |
| Button medium Disabled(Primary · Warning) 위아래 안쪽 10 → 14(높이 37 → 45) · Secondary Large 아이콘만 4변형 | | 반영 대기(코드와 대조 필요) |
| Filter Chip 고른 개수 배지 빨강 → 보라 `33:103` · Badge red/violet 변형 · Bottom sheet raised 본문 모서리 8 → 12 · List new host 테두리 보라 | | 반영 대기(코드와 대조 필요) |
| 새 것: `tag_v2 - removable` · `Bottom sheet - profile` · list `second-radio` none · ~~Title(sm)~~(2026-12-27 `titleSm`) · ~~`ic_chat` filled(헤드셋)~~(2026-12-27) · 여러 아이콘 filled | | 반영 대기(코드에 이미 있는 것은 대조만) |

### 2026-12-06(2) — #421 dropdown 화살표(`ic_up-down`) · `ready-fix-confirm-dialog`

받은 이슈: #421(`dropdown` `284:1737` "화살표 아이콘 수정함"). `ds_diff.py diff 2429860361715908560`(12-06T13:47Z → 지금 `2429868389529950096`, 13:57Z). 변수는 Desktop Bridge가 연결돼 있지 않아 REST 바인딩 id만 읽음.

| 영역 | 바뀐 것 | 코드 |
|---|---|---|
| `ic_up-down` `741:1222`(`size=24, type=outline` `740:1371`) | 위아래 화살표 한 획(12×18) → 꺾쇠 둘(⌃ · ⌄, 각 10×5.83, 채움 #141413) | **반영함** — `src/ui/icons/svg/up-down-outline-24.svg`를 Figma SVG 내보내기로 바꾸고 `generate.mjs`로 registry 갱신(쓰는 곳은 `Dropdown`뿐) |
| `dropdown` `284:1737` | 안의 `ic` 인스턴스 → `ic_up-down` 인스턴스, 아이콘 채움 #8e8d89(`VariableID:36:90` — 원시 색 Neutral/400으로 보임) | **반영함** — `Dropdown` 아이콘 색 `surface/strong-border`(Neutral 400, 같은 값의 의미 색 🤖 — 변수 이름은 Desktop Bridge로 확인 못 함), 비활성 `interaction/disabled-text`. 쓰는 화면: 호스트 설정 · 기본 정보 연락처 유형 · 예매자 검색 기준 · 새 티켓 은행 · 멤버 권한 변경 |

### 2026-12-06 — round Primary 보라 · list state · Bottom sheet raised · `ready-fix-ds-1206`

받은 이슈: 없음(Ready 전수조사 A 2026-12-06 §0-2 · 작업 #4). `ds_diff.py diff 2427182119958720537`(11-29T09:02Z → 지금 `2429860361715908560`, 12-06T13:47Z). 변수는 REST 바인딩 id로 대조(`33:103` · `33:104` · `36:145` = Button Primary 채움 · Hover · Pressed와 같은 변수). 11-28 절의 Bottom sheet 대기분을 같이 반영해 **"동기화 기준 버전"을 올렸다**.

| 영역 | 바뀐 것 | 코드 |
|---|---|---|
| Button `36:24` `Color=Primary, size=round` | 채움 Normal #141413(`33:114`) → **#633ee7**(`33:103` `brand/Primary`) · Hover #232220 → #4b36c4(`33:104`) · Pressed #0a0a09 → #301891(`36:145`) | **반영함** — `Fab` 기본 `tone="brand"`(Button Primary 상태 토큰). GUI Ready 대조: 관객 ↑(`1383:7765` · `759:12838` · `1948:25134`) · 티켓 [+](`793:2469`)는 보라, 호스트 홈 · 호스트 공연 리스트 · 멤버 [+](`1452:40792` · `1423:2693` · `1418:39654` · `1418:39658`)는 채움을 #0a0a09로 덮어씀 → `tone="dark"`(FIGMA-CUSTOM, R1). 옛 R1b `brand` 덮어쓰기(티켓 목록)는 DS 기본이 되어 FIGMA-CUSTOM을 지움 |
| list `202:2034` | `state` 축(Default · checked) — 옛 10변형은 이름에 `state=Default`만 붙음(값 그대로). 새 `second-radio` × drop down/up × Default/checked 4변형: 체크 원 왼쪽 · 라벨 · ⌄/⌃ | 옛 변형 쓰는 곳(`InfoRow`) 영향 없음. 새 4변형을 쓰는 Ready는 체크아웃 판매정보 동의(`564:4156` — #415, `2251:12608` 등)뿐 → **반영 대기**(RA-A1 `ready-fix-checkout-agree`가 화면과 같이) 🤖 |
| `List` `274:1669`(호스트 행) | 변형 이름 `Role tag` × `Type` Default/add → tag · no tag · new host | 없음(값 그대로) |
| `example poster` `303:2573` · `Card list` `303:2517` · `img_포스터 준비중` | 포스터 모서리 7.39 → 8 · 4.79 → 4(반올림), Card list 칩 `Concert state chip` → `tag_v2` | 없음(코드는 이미 토큰 4 · 8, 칩은 화면별) |
| Bottom sheet `835:2811` | 2단 버튼 글자 칸 폭만(126 → 128, 124 → 126) | 없음 |
| Bottom sheet `835:2811`(11-28 대기분) | raised: 테두리 · 그림자 없음 · 위 두 모서리 16 · 안쪽 위 12 · 아래 32 · 묶음 안쪽 없음 · 간격 24 · 버튼 사이 8. flat: 아래 32(sm) · 34(md2) | **반영함** — `BottomSheet` `raised`(선물 확인 시트 — Ready 프레임 밖이라 DS가 근거): 모서리 16 · 테두리/그림자 뺌 · 막대 위 16 → 12 · 버튼 줄 위 20 → 24 · 버튼 사이 12 → 8. 아래는 flat과 같이 16 + 안전 영역(O12). `default` · `rounded`는 옛 GUI 근거라 그대로 |

함께 고친 것(DS 변경은 아님): Button **Secondary small 글자** `text.secondaryLabel` → `text.primary`(DS small 원래 값 — Ready 전수조사 B 작업 #1, §5 정리 요청의 "코드는 하나로 통일"을 되돌림) · **Toast 폭**은 DS 358 그대로, 호스트 홈 · 멤버만 342(§3 Toast popup 줄).

### 2026-11-29 저녁 — Button primary 2 색 · 사이드바 메뉴 16 · ic_대시보드 28 · `design-408-410`

받은 이슈: `Design: 디자인 시스템` #409(Button primary 2 색), GUI #408(대시보드 PC 글자) · #410(기본 정보 [+ 문의처 추가]). `ds_diff.py diff 2427128887610058487`(07:17Z → 지금 `2427182119958720537`, 09:02Z). 새 변수 `671:760`~`671:762` 이름은 라이브러리 조회가 시간 초과라 못 읽음(값만). **"동기화 기준 버전"은 그대로** — 11-28 절 Bottom sheet가 아직 반영 대기다.

| 영역 | 바뀐 것 | 코드 |
|---|---|---|
| Button `36:24` | primary 2 글자 있는 변형(small · medium · Large × 아이콘 유무) 배경 Normal #D5C9FF → #F2EEFF(`671:760`) · Hover #B49FFD → #D5C9FF(`671:762`) · Pressed #8162F1 → #B49FFD(`671:761`). 글자 · 아이콘 그대로. Primary · Warning Large Disabled 글자 400 → 700 | **반영함** — `tonal` 배경 `brand.secondary` 계열(아이콘만 compound 지움). 대비 5.47:1 — Q270 닫고 `CONTRAST_PENDING_DESIGN` 색 쌍 지움. Pressed 글자 Neutral 50 on Violet 200은 2.1:1(정적 검사 밖 — 상태 색, 요청 없음). Disabled 글자는 코드가 이미 700 |
| `사이드바 메뉴` `91:913` | 글자 `Heading/md2`(18/400, 선택 700) → `Heading/sm`(16/500, 선택 `Heading/sm - emphasized` 700), 행 47 → 45h | **반영함** — `SidebarMenuItem`(공연 사이드바 · 모바일 공연 메뉴 드로어 같이) |
| `ic_대시보드` `538:2072` | 36 → 28 | **반영함** — `StatCard` 아이콘 칸 PC 28 · 모바일 32(GUI 인스턴스 값) |
| `입장 현황` `652:1902` | `type=데스크탑` → `default`(제목 18 · 숫자 24 · 링크 16 — 모바일과 같은 값) · `tablet`(제목 16 · 숫자 18 · 링크 14, 260×159). GUI PC 인스턴스(`727:17817` 등)는 `tablet`(크기만 override), 모바일은 `default` | **반영함** — `EntranceCard` 모바일 = `default`, PC(1024~) = `tablet`(`desktopText`) |
| `대시보드 _ 티켓` `1044:911`(새로 — PC 통계 카드) | `default`(112×119, 패딩 16, 간격 12/16, `ic_대시보드` 28, 라벨 14/500, 숫자 20/700) · `tablet`(112×116, 숫자 `Heading/md2 - emphasized` 18/700). GUI PC 인스턴스(`712:1701` 등, 1133~1920 모두)는 `tablet`(크기 · 위 패딩만 override) — 옛 `승인 메뉴_desktop` 자리 | **반영함** — `StatCard` PC = `tablet` 값(패딩 16 · 아이콘 28 · 숫자 18 · ↗ 위 16). 모바일은 GUI 로컬 `대시보드 모바일 버튼`(아이콘 32, FIGMA-CUSTOM 그대로) |
| `티켓 판매 정보` `627:1864` `판매 전` | 제목 18 → 16 · 문구 `Body/md` → `Label/md` · 패딩 위 16 → 24 · 간격 4 | GUI는 로컬 `티켓 판매 정보_v2` — 같은 글자 값을 `SalesCard` PC에 반영(#408) |
| `필수 체크리스트` `627:1799` | 미완료 줄 글자 400 → 700 | GUI Ready(`727:23088` · `1929:*`) 인스턴스는 `Label/md` 500 그대로 — 코드 그대로(범위 밖) |

### 2026-11-29 — Box no fill · Title 24 · `design-398-405`

받은 이슈: `Design: 디자인 시스템` #400 · #405, GUI #398 · #399 · #401~#404. `ds_diff.py diff 2426882288305669800`(11-28T13:20Z → 지금 `2427128887610058487`, 11-29T07:17Z). 텍스트 스타일 값은 REST 노드로 읽음. Box ✓ 색 변수는 Desktop Bridge(GUI 파일)로 이름을 읽음(`text/disabled-label` · `text/primary-label`). **"동기화 기준 버전"은 그대로** — 11-28 절 Bottom sheet가 아직 반영 대기다.

| 영역 | 바뀐 것 | 코드 |
|---|---|---|
| Checkbox `Box` `120:1249` | `type=no fill` 2변형(`checked=false/true, Status=disabled`) — 테두리 · 채움 없이 ✓만(꺼짐 회색 · 켜짐 검정) | **반영함** — `Checkbox` `shape="none"` + `CheckboxMark`. DS `필수 체크리스트`(꺼짐 · 켜짐)가 이 변형으로 바뀌어 대시보드 등록 전 모바일 · PC 모두(#401) |
| 텍스트 스타일 | `Title` 24(`1043:844`) · `Title_number` 24(`400:655` — 28 스타일 자리가 24로, 28은 새 `1043:848`) | **토큰만**(`title24` · `titleNumber24`). GUI 파일 전체에서 Ready 노드 중 24 스타일을 쓰는 곳 없음 — 반영 대기 아님 |
| Button `36:24` | primary 2 small 8변형(글자만 / 아이콘 + 글자 × 4상태): 32h · 모서리 8 · 좌우 12 · 간격 4 · 아이콘 16, 색은 다른 크기 primary 2와 같음 | 코드 `tonal` `sm`이 이미 같은 값 — 기본 정보 [+ 문의처 추가](#398 · #399)가 씀. 글자 대비 4.03:1(Q270) |
| `입장 현황` `652:1902` 데스크탑 | 패딩 (위 16 · 아래 4) → (위 24 · 아래 8) | **반영함** — `EntranceCard`(GUI #403과 같은 값, 모바일 · PC 한 컴포넌트) |
| `table header` · `table row` | 주문 번호 · 주문자 · 티켓 수 글자 칸 폭만(47 → 44, 73 → 69) | 없음(글자 폭) |
| `공연 리스트_Desktop` `585:753` | 상태 칩 `Concert state chip` → `tag_v2` | 반영 대기(이번 범위 밖 — 공연준비 홈 PC는 이슈 없음) |

PR 직전(11-29T08:03Z 판 `2427145964370909329`)에 이슈 없이 더 바뀐 것 — **반영 대기**(디자이너 작업 중으로 보임, 이슈가 오면 반영): `입장 현황` 변형 `type=데스크탑` → `default`(위와 같은 값) · `tablet`(제목 16, 높이 159) · `사이드바 메뉴` 글자 18 → 16(`Label/lg`류, 높이 47 → 45) · 새 세트 `Component 1`(`1044:911` default/tablet) · `티켓 판매 정보`(옛 v1) `판매 전` 위 패딩 16 → 24 · 단독 `승인 메뉴_desktop` 삭제.

### 2026-11-28 — Toggle `Size` 축 · `design-390-391`

받은 이슈: GUI 화면 이슈 #390 · #391(공연 리스트 "토글 사이즈 수정" — 디자인 시스템 이슈는 없음). `ds_diff.py diff 2424640696525999945`(11-22T10:46Z → 지금 `2426882288305669800`, 11-28T13:20Z). 이 세션은 Toggle만 반영했고 **"동기화 기준 버전"은 그대로** 둔다 — 같은 비교의 Bottom sheet 변경이 아직 반영되지 않았다(#251 절과 같은 처리).

| 영역 | 바뀐 것 | 코드 |
|---|---|---|
| Toggle `77:8` | `Size` 축이 생김 — `24`(옛 4변형 그대로, 45×24 · 손잡이 19.5) · `18`(새 4변형 `1033:143` · `1033:161` · `1033:156` · `1033:169`: 트랙 34×18 · 모서리 12 · 손잡이 14 · 안쪽 2 · 켜짐 x 18, 색 변수는 24와 같음) | **반영함** — `Toggle` `size?: Responsive<18 \| 24>`(기본 24). 공연 리스트 "지난공연보기"만 모바일 18 · PC 24(GUI `759:8030` · `939:34052` · `759:11882` = 18, PC `1970:2069` · `1979:2269` = 24). 호스팅 티켓 · 체크아웃 · 마이페이지 마케팅 수신은 24 그대로 |
| Bottom sheet `835:2811` | flat 아래 패딩 34 → 32(변수 `35:156`) · raised 테두리 없앰 · 패딩 (24, 24, 12, 32) · 간격 8 → 24 · 묶음 패딩 없앰 · 버튼 간격 12 → 8 | **반영함(2026-12-06 `ready-fix-ds-1206`)** — `raised`만(§8 2026-12-06 절). flat 아래는 코드 16 + 안전 영역 그대로(O12) |

### 2026-11-15 — #239 `img_초대장` 반영 · Empty state medium · `p10b-gui-members`

받은 이슈: #239(아래 11-14 절 — 반영 대기였다). 판 목록(`ds_diff versions`)은 #251 절과 같은 `2422010394129100162`(11-15T11:01Z)가 마지막 — 새 판 없음, "동기화 기준 버전"은 그대로. 호스트 멤버 · 초대 수락 화면이 GUI가 되며(Design Sync #263~#268) 쓰는 것만 반영했다.

| 영역 | 바뀐 것 | 코드 |
|---|---|---|
| image(#239) | `img_초대장`(`886:285`) · `img_초대장_error`(`886:477`) 170×170 | **반영함** — REST SVG 그대로 `invitation` · `invitation-error`(`Illustration`). 초대 수락 결과 화면이 150으로 줄여 씀. `img_초대장_decline`(`943:1334`)은 거절 화면이 서버 없음이라 **반영 대기** |
| Empty state | `size=medium, button=true`(#251 절 "범위 밖"에 있던 변형) — 위아래 40 · 묶음 사이 12 · 그림 150 · 제목 `Heading/md2 - emphasized` · 문구 사이 4 · 설명 `Body/md` · 버튼 자리 안쪽 10 · [Primary Large] | **반영함** — `EmptyState` `size="md"`(새 prop, 기본 `lg` 그대로). 쓰는 곳: 초대 수락 결과 6종 |
| Input | 테두리만 에러(GUI 초대 시트 `1427:4143` — 사유 글자는 이메일 + 역할 줄 아래) | `Input` `invalid`(새 prop) — DS 변형이 아니라 쓰는 방식 |

범위 밖(반영 대기 그대로): Avatar 60 · 아바타 모서리 정리(멤버 행이 60을 쓰지만 지금 `Avatar size={60}` — 병렬 세션 `p5c-gui-host-home`이 "프로필 이미지 기본"(#269 `1452:40909`)과 함께 반영) · `ic_youtube`.

### 2026-11-15 — #251 `ic_link` 아이콘 크기 · `design-251`

받은 이슈: #251(Nemin, "ic_link — 아이콘 크기 수정함", 세트 `760:2837`, 섹션 ic_v2). `ds_diff.py diff 2419464913593223537`(기준 → 지금 `2422010394129100162`, 11-15T11:01Z). 이 세션은 `ic_link`만 반영했고 **"동기화 기준 버전"은 그대로** 둔다 — 같은 비교에 나온 나머지 변경(아래 "범위 밖")이 아직 반영되지 않았다.

| 영역 | 바뀐 것 | 코드 |
|---|---|---|
| ic_link(#251) | `size=24, type=outline`(`760:2838`) — 틀 24×24 그대로, 안쪽 그림(`Vector` `760:2850`)이 **21.89×21.87 → 18.00×17.98**, 자리 (1.06, 1.07) → (3.00, 3.01)로 가운데. 선은 같이 줄어듦(벡터 strokeWeight 2 → 1.64 — 채운 윤곽이라 그림 비율 그대로) | **반영함** — REST SVG 내보내기(`/v1/images?ids=760:2838&format=svg`)를 `svg/link-outline-24.svg`에 넣고 `generate.mjs`로 `registry.ts` 재생성(바뀐 키 `link/outline/24` 하나). 틀이 그대로라 쓰는 곳의 줄 높이 · 버튼 크기는 바뀌지 않는다. GUI 선물링크 완료 `908:13105` · `908:21508` [링크복사]의 `ic_link` 인스턴스는 18×18 틀 · 안쪽 13.5 — 코드(`shareIcon` 18)도 안쪽 13.5로 같아짐(ego-browser 390 · 1440 측정) |

범위 밖(같은 비교에 나옴 — 반영 대기, 이 PR은 손대지 않음): 새 세트 `ic_youtube` filled 24(`946:1464` — 연락처 목록 `ContactList`의 YOUTUBE가 지금 `link`를 대신 씀) · Avatar 새 크기 60(4색)(**2026-11-15 `p5c-gui-host-home`에서 둘 다 반영함** — `ic_youtube` → `svg/youtube-filled-24.svg`(다색, 빨강 고정) · 호스트 홈 연락처 아이콘(GUI `1478:7210`)이 씀, 공연 상세 `ContactList`(와이어)는 아직 `link`. Avatar 60은 크기 숫자라 코드 변화 없음 — 호스트 홈 멤버 줄이 60으로 씀. 사용자 허락: 이슈 없이 바뀐 판이 이 화면에 쓰이면 화면대로) · Avatar · List · Top app bar · Top bar_Host · My 메뉴의 아바타 모서리 값 정리(원 → 24/32, 그림 같음) · Empty state `size=medium, button=true` 변형 · image 새 `img_초대장_decline`(`943:1334`, #239 계열).

### 2026-11-14 — #239 `img_초대장` · `img_초대장_error`(반영 대기) · `design-235-238`

받은 이슈: #239(Nemin, "초대장 이미지 추가", 페이지 ┗ image). 판 비교(`ds_diff`)는 하지 않았다 — 이 세션은 티켓 관리 이슈 몫이라 이 절은 이슈 한 줄만, "동기화 기준 버전"은 그대로.

| 영역 | 바뀐 것 | 코드 |
|---|---|---|
| image(새) | `img_초대장`(`886:285`) · `img_초대장_error`(`886:477`) COMPONENT, 170×170 | **반영함 2026-11-15(`p10b-gui-members`, `Closes #239`)** — `src/ui/illustrations/invitation.svg` · `invitation-error.svg`(초대 수락 GUI 결과 화면). 옛 판단: 쓸 화면이 `와이어로 구현됨`: 호스트 멤버 초대 링크 팝업(design-requests Q119) · 초대 수락 화면 `/host-invitations/{token}`(Q121 — 정상은 `img_초대장`, 만료 · 사용됨 · 없음은 `_error`로 보임). 그 화면이 GUI로 올 때 `src/ui/illustrations`에 더한다. `Refs #239`(gui-screens §0 호스트 멤버 줄) |

### 2026-11-08 밤 — `2419385361681489603`(11-08T09:28Z) → `2419464913593223537`(11-08T13:32Z) · `design-198-205`

받은 이슈: #198(Nemin, "Frame 6 — warning 2 시멘틱 컬러 추가", `55:410` ┗ Color - Semantic). 화면 이슈 #205(공연홈 푸터)가 새 아이콘을 쓴다. `ds_diff.py`(REST) + Desktop Bridge(DS 파일 변수 · `55:410` 노드).

| 영역 | 바뀐 것 | 코드 |
|---|---|---|
| 색(#198) | 새 의미 색 **`Color/status/warning 2`**(`VariableID:862:612`, `Sementic`) — Light → Yellow/300(`#F9CD3C`) · Dark → Yellow/200(별칭). `55:410` Status 줄에 `warning 2` 견본(`862:615`). 처음 확인(22:30 KST)에는 없었고 그 뒤 생김 | **반영함** — `vars.color.status.warning2` = `palette.yellow[300]`, `colors.statusWarning2`(Light만 — 다크 미지원). 쓰는 곳은 아직 없음 |
| ic_github(새) | `863:48` `size=24, type=filled` 하나, 단색 `#5F5E5A` | **반영함** — `github` filled 24(`currentColor`) |
| ic_instagram | `type=gray` 변형 추가(`863:10`) — 그라데이션 없는 단색 `#5F5E5A` | **반영함** — `instagram` `gray` 24. 생성기(`generate.mjs`) 파일 이름 규칙에 `gray`를 더함(`IconVariant`) |
| Button | 변형 축 이름 `type` → `size`(값 small · medium · Large · round 그대로, 112변형 그대로) | 없음 — 코드는 `size` prop이 원래 이 축 |
| ic_camera · ic_camera_disable(새) | outline 24 각 1변형(`860:579` · `860:599`) | **반영함(2026-11-14 P13b-GUI — QR 체크인 카메라 상태 · 막힘)** — `camera` · `camera-disable` outline 24 |
| img_login | Group 크기 0.4px 줄어듦 | 없음(내보낸 그림 차이 없음으로 봄) |

### 2026-11-08 — `2419099227210134517`(11-07T14:23Z) → `2419385361681489603`(11-08T09:28Z) · `ds-sync-1108`

받은 이슈 5개(Nemin, 플러그인): #185 Button Warning 세트 · #186 Button min width · #187 다이얼로그_데스크탑 · #188 `ic_list` · `ic_image` · #189 `ic_trash` · `ic_edit_2`. 그사이 판 13개(11-07 16:40Z ~ 11-08 09:28Z, 공개 9번). `ds_diff.py`(REST — DS 파일은 읽힘, GUI 파일은 `figma_nodes.py` 토큰이 403이라 같은 토큰으로 이미지만 받음) + Desktop Bridge(DS 파일, 변수 이름 · 값). 텍스트 · 이펙트 스타일 이름 변화 없음.

| 영역 | 바뀐 것 | 코드 |
|---|---|---|
| Button(#185) | `Color=Warning` 28변형 — `brand/accent` · `accent-hover` · `accent-pressed`, 글자 `text/on-brand fixed`, Disabled 공통 | **반영함** — `variant="warning"`(토큰은 이미 있음). 스토리 `Warning` · `Matrix` |
| Button(#186) | 글자 있는 변형 min width — 글자만 55 · 69 · 82, 아이콘 + 글자 75 · 92 · 108 | **반영함** — 크기 변형 `minWidth` + `iconText` compound, 아이콘만 · round는 0. 스토리 `MinWidth`. 회귀: QA hosting-ticket · hosting-guests · checkout · hosting-home · mypage, e2e 8 spec 통과 |
| Button | medium 글자만 모든 색 46 → **45h**(primary 2만 45였다). Primary · Warning medium 글자만 Disabled 37h(안쪽 12/10) | **반영함** — medium 기본 45, 아이콘 있으면 46(옛 `textOnly` → `iconText`). Disabled 37은 45로(코멘트 `844:1272`) |
| Button | Primary small 아이콘 + 글자 Hover · Pressed 아이콘 18 → 16(Normal · Disabled와 같아짐) · 폭 77 → 75 | 없음 — 아이콘 크기는 쓰는 곳이 준다 |
| 다이얼로그_데스크탑(#187) | 새 세트 `843:449` — 420 · 제목 md2 · 본문 Body/md · 버튼 글자 폭 오른쪽 정렬, 변형 삭제(Warning) · 기본(Primary) | **반영함** — `Popup` 데스크탑 모양(CSS), `size` · `popupSize`(R1f 480/520) 없앰, `intent="delete"`. 쓰는 곳: 티켓 삭제 · 옵션 삭제(둘) · 공연 삭제 · 멤버 삭제 · 초대 취소 · 입장 취소 · 무료 주문 취소 · 탈퇴 = `delete`. 판매 중단(되돌릴 수 있음) · 저장 안 하고 나가기 · 선물 거절/취소(Ready 시트) 등은 기본 |
| 다이얼로그 · 버튼하나 · 로딩 · 결제 요약 | 버튼 46 → 45(Button 따라), 판 161 → 160 | 버튼은 위 Button으로. 판 높이는 제목 · 설명 칸 flex로 160(옛 코드 172) |
| ic_v2(#188 · #189) | 새 세트 4개(18 틀 · 선 1.5) | **반영함** — `list` · `image` · `trash` · `edit-2` filled 24(`src/ui/icons/README.md`) |
| ic_v2 | 새 `ic_expand` outline 24(`857:566`, 24×28 틀) | **반영함(2026-11-14 P13b-GUI — QR 체크인 [전체화면 전환])** — `expand` outline 24. 24×28 틀의 그림(18×18, 위아래 5)을 24 틀 가운데로 옮김(`translate(0 -2)`) |
| `img_검색 결과 없음` | 선 2개 `#000000` → `#141413`(`33:114`) | **반영함** — `no-search-result.svg` |
| `img_지도 못불러옴` | 새(`834:369`) | 이미 반영(#184) |
| 필수 체크리스트 | 글자 칸 폭(FILL) | 없음 |
| 페이지 | 개발이 올린 2단계 페이지 8개(Bottom sheet · Counter · Empty state · Modal · Select button · Table · Tag button · 개발 제안 변형) | 없음 — `ds-upload-2026-11-08.md` |

코드는 이 문서와 같은 PR(`9yujin/ds-sync-1108`) — implementation-log "Design Sync #185~#189".

### 2026-11-08 — 판 그대로 · Figma 동일화 M-1 공용 오버레이 `fm-ds-overlays`(#172)

DS 파일 변경이 아니라 Ready 화면(GUI)에 맞춘 공용 부품 기본값 · 변형이다(분류표 `figma-deviations-2026-11-07.md` §3-1 · §3-3). **2단계 후보**(디자인 시스템 Figma로 올릴 것 — 분류표 §5)는 ★.

| 부품 | 바뀐 기본값 · 새 변형 | 근거 |
|---|---|---|
| `BottomSheet` ★ | `variant` `flat`(**기본** — 시안이 없는 시트도 이 모양. 옛 모양 `default`(⌄ 손잡이 · 모서리 0)는 2027-01-01에 지움, 사용자 결정. ✕는 입력이 있는 시트에만 — 보기만 하는 시트(공유 · 호스트 문의 · 호스트 홈 연락처 전체 보기 · 포스터 · 미리보기 2)는 `sheetShowClose={false}`, 시안에 ✕가 있으면 시안대로. 위 모서리 16 · 막대 40×4 `surface/default-border` · 머리 오른쪽 ✕ · 테두리/그림자 없음 · 위 12 · 좌우 24 · 손잡이 · 머리 · 본문 · 버튼 사이 24 · 버튼 위 구분선 없음) · `raised`(막대 · 머리 가운데 · 위 테두리 + 그림자 · 위 16 · 손잡이 → 제목 24 · 글자 → 버튼 20 · 버튼 사이 12 · 구분선 없음). `titleSize` · `descriptionStyle` · `showClose` · `headerStart`(머리 앞 슬롯). 막대 시트에 ✕가 없으면 화면 읽기용 숨은 [닫기]. 아래 여백은 `bottomSpace` 28 · 32(기본) · 34(2026-12-26, 안전 영역은 더하지 않고 둘 중 큰 값), 손잡이 → 머리 12는 `headGap="narrow"` | `994:1154` · `931:1314` · `1023:4560` · `943:2221` / `908:12096` · `908:21340` · `939:26914` |
| `Modal` ★ | **`md` 기본값 = 흰 판 · 안쪽 24 · 묶음(머리 · 본문 · 버튼) 사이 24 · 최대 480**(옛 회색 판 · 16 · 8). `lg` 520은 그대로. `titleSize`(sm 16 · md2 18 · lg 24 · label `Label/lg-emphasized`) · `descriptionStyle`(default · body · caption · label · labelPrimary — `theme/overlay-text`) · `headerStart`. 제목 행은 세로 가운데. **2026-12-26**: 아래 여백 `bottomSpace` 24(기본) · 32 · 34, 기본 설명은 보조색 · 제목 아래 4(`2322:89973`) | `1029:6888` · `956:5913` |
| `Popup` · `openConfirm` ★ | `size` · `popupSize`(PC 310/480/520 — **11-08 #187로 없앰**, PC는 DS `다이얼로그_데스크탑` 420), `variant="summary"`, responsive 확인 창 시트 기본 `raised`(`sheetVariant`) | `975:8593` · `1030:9318` · `567:9756` · `939:26914` |
| `DropdownMenu` · `Dropdown` | 열린 면 = DS `dropdown`(새 `theme/surface.css` `dropdownSurface`: 흰 · 테두리 `surface/default-border` · 모서리 8 · **그림자 없음** · 안쪽 12/8 · 항목 사이 4). 메뉴 항목 28h(안쪽 4) · 최소 폭 116 — 28은 WCAG 2.5.8(24) 이상. Select 항목은 DS `dropdown item` 36h 그대로. `Popover`(`floatingSurface` — 태그 패널)는 O21 사용자 결정(11-08, Ready 밖이어도 Figma대로)으로 같은 테두리 · 모서리(`surface/default-border` · 8)에 그림자 drop은 유지(`759:12049`도 drop shadow) | `958:20518` · `1029:6014` |
| `Toast` ★ | `position: 'top'`(`tone: 'success'`는 2026-12-26에 없앰) | `908:21601` |
| `InfoRow` ★ | `valueEmphasized`(값 `Label/md-emphasized`, 색은 hierarchy) · `total`(라벨 · 값 `Label/lg-emphasized`, 값 보라) | `564:4156` · `567:7913` |
| `EmptyState` | `actionGap` `md` 24(기본) · `sm` 18(값 그대로) | `793:20840` |

### 2026-11-07 — `2416898429564738752`(11-01T15:47Z) → `2419085329203428681`(11-07T13:35Z) · `ds-sync-1107`

받은 이슈는 없다(`Design: 디자인 시스템` 이슈 0건 — 관제탑이 판 비교로 찾음). 그사이 판은 11-07 12:13Z~13:35Z(공개 4번). `ds_diff.py`로 컴포넌트 · 변형 · 스타일 · 페이지를 비교했고, 쓰는 곳은 GUI 파일 지금 판(`2419089267708529753`, 11-07T14:18Z)을 REST로 받아 인스턴스를 훑었다. 텍스트 스타일 29개는 REST 노드(`style`)로 두 판 값을 대조 — **바뀐 것 없음**. 변수는 REST가 403이고 Desktop Bridge가 연결돼 있지 않아 **확인 못 함**(컴포넌트가 묶은 변수 id는 diff에 나오고, 새로 묶인 것은 `ic_gift`의 `36:173` 하나).

| 영역 | 바뀐 것 | 쓰는 GUI 화면 | 분기 · 코드 |
|---|---|---|---|
| `ic_gift_waiting`(`811:20`) · `ic_gift_done`(`811:60`) | ic_v2 새 세트, filled 24 하나씩(`811:32` · `811:68`). 대기 = 선물 상자 + 점 셋(채움 `Neutral 300` #B8B7B3) · 받음 = 선물 상자 + 체크(#141413, 숨긴 초록 레이어) | 예매자 관리(**GUI 구현됨**) — 선물 티켓 `1182:9618` · `1182:9802`, 티켓 상세 `1182:10057` · `1182:10514` · `1182:10284` · `1182:10899`의 8곳(모두 16으로 줄인 인스턴스) | **반영함** — `src/ui/icons/svg/gift-waiting-filled-24.svg` · `gift-done-filled-24.svg`(단색 → `currentColor`, 87개 60종). `GiftIcon`이 상태별로 두 아이콘을 쓴다(16으로 그림, 색은 그대로 text tertiary · text primary). Q174 닫음. 스토리 `Icon/AddedIn20261107` |
| `ic_add host`(`805:1167`) · `ic_add concert`(`805:1182`) | 새 세트, outline 24 하나씩(사람 · 음표 + 오른쪽 위 ＋) | GUI 햄버거바 `1047:19428`(로그인) · `1174:15071`(미로그인) — 이번 판에서 Ready, 드로어 GUI 구현됨(#169) | **반영함(#169)** — `src/ui/icons/svg/add-{host,concert}-outline-24.svg`(잉크 `black`을 `#141413`으로 맞춰 단색 → currentColor), 드로어 새 호스트 · 새 공연 만들기가 씀 |
| `ic_gift` filled 24(`739:1928`) | 채움 `#000000` → `text/primary-label`(#141413, 변수) | 티켓페이지 선물 · 알림함 | 없음 — 코드는 이미 `currentColor` |
| 페이지 ┗ Icons | 최상위 노드 23 → 19 — 컴포넌트 아닌 프레임 `Frame 1707480211`(`422:652`) · `Icon`(`321:1558`) · `icon/chevron-down` 둘(`198:1511` · `198:1536`) 삭제 | — | 없음 |

같은 PR에서 PR 직전 다시 본 판 — `2419085329203428681`(13:35Z) → `2419099227210134517`(14:23Z, 공개 14:23:00Z). 바뀐 것은 `tag_v2` 하나:

| 영역 | 바뀐 것 | 쓰는 GUI 화면 | 분기 · 코드 |
|---|---|---|---|
| `tag_v2`(`693:668`) small 36변형 | 좌우 패딩 10 → **8**(`Space/2` `35:152`), 위아래 4(`35:150`) 변수로. 폭 51 → 47 | GUI 구현됨 화면 다수(티켓 관리 · 예매자 관리 · 공연 리스트 등 — `Chip` 기본 크기) | **반영함 — 코드는 처음부터 `space[2]` 8**(2026-10-31 토큰 반올림, §7 TODO). `Chip.css.ts` 주석 · TODO만 지움, 모양 그대로 |
| `tag_v2` large 36변형 | 패딩 12 · 4가 변수(`Space/3` `35:153` · `35:150`)로 묶임, 숫자 그대로 | 같음 | 없음 |

### 2026-11-07 — 판 그대로(`2416898429564738752`) · Figma 전수조사 호스팅 후속 `ds-audit-hosting`(I-h1~I-h5)

DS 파일 판은 바뀌지 않았다(`ds_diff.py versions` — 기준 판이 최신). 전수조사 ② 호스팅(`figma-audit-2026-11-07-hosting.md` 작업 줄 후보 ①~⑤)에서 GUI Ready 화면과 코드가 달랐던 DS 쪽 다섯 가지를 고쳤다. 근거는 GUI Ready 노드(REST로 크기 · 간격을 읽음)와 DS `dropdown item`(`284:1777`).

| 바뀐 것 | 근거 | 코드 |
|---|---|---|
| Modal 큰 판 | GUI 호스팅 PC 티켓 옵션 모달 13장(`956:3157` 가이드 · `956:3281`~`956:3525` 추가 · `956:3753` · `956:3908` 새 옵션 · `956:5804` · `956:5957` 상세 · `956:6109` · `956:6264` 수정 등) — 520 · 안쪽 24 · 묶음 사이 24 · 흰 판, 제목 → 설명 8 | `Modal` `size: 'md' \| 'lg'`(기본 md — 최대 480 · 안쪽 16 · 회색 판 그대로), `ResponsiveOverlay` `modalSize`(모바일 시트는 그대로). 티켓 옵션 가이드 · 추가 · 상세/수정에 `lg`. 예매자 주문 상세(Figma 390)는 Q100대로 md, PC 확인 창(Popup 310)은 Q145 답 대기라 그대로 |
| Toast 자리 | 모바일 `958:20841` · `958:20680` · `940:12677`(FAB 위 16), PC `975:8897` · `975:9788` · `956:3647` · `1029:5720`(가운데 x 854 = 268 + 1172/2, 아래 48) | §3 Toast popup 줄. `Fab`이 `'use client'`가 됐다(`useActivityMarker`) |
| Dropdown ✓ | DS `284:1777` `selected=true` SPACE_BETWEEN · GUI `1029:6014` · `1030:8703` · `1007:4083` | ✓ 오른쪽 끝(안쪽 4) |
| Radio 글자 14 | GUI `1029:7095` · `1029:7509` · `1029:6920` 사유 목록 — 글자 14/19.6 · 줄 20 · 사이 12 | `Radio` `size: 'md' \| 'sm'`, 예매자 거절 · 취소 사유(`ReasonFields`)가 `sm` |
| DataTable 모바일 칸 폭 | GUI `1003:3142`(주문자 FILL · 티켓 88 · 체크인 92 · 상세 20) · `1009:4318`(주문자 FILL · 환불 금액 80 · 상태 88 · 상세 20) | 칸 `mobileWidth`. 발급된 티켓 96 · 100 · 32, 환불 88 · 96 · 32(칸 사이 8 · 끝 8 포함). 주문 탭은 전수조사에서 같다고 봐 그대로 |

### 2026-11-03 — `2416576694112599706`(10-31T19:15Z) → `2416898429564738752`(11-01T15:47Z) · `p13a-gui-guests`

받은 이슈 2개: **#61** Filter Chip 개수형(2026-11-01 반영 대기로 열어 둔 것) · **#109** Search Field(Nemin, "입력해 주세요 — 문구 띄어쓰기 변경"). 그사이 판 6개(11-01 07:27Z · 11:15Z · 12:18Z · 13:10Z 공개 · 13:15Z · 15:44Z 공개 · 15:47Z). `ds_diff.py`로 컴포넌트·스타일·페이지는 `ic_favorite` 세트에 `size=24, type=filled` 변형이 더해진 것뿐. 글자 바꿈(#109)은 `ds_diff`가 보지 않아 REST 노드 글자로 확인(`73:19` 세 상태 모두 "검색어를 입력해 주세요"). 변수 · 텍스트 스타일은 Desktop Bridge를 열지 않아 다시 읽지 않았다(스타일 이름 변화 없음 — `ds_diff`).

| 바뀐 것 | Figma | 코드 |
|---|---|---|
| Filter Chip(#61) | `selected/number`(`776:2019`) · `deselected/number`(`776:2030`) — 32h · 패딩 6·12 · 간격 4 · 모서리 8 · 흰 배경 · 글자 + 개수(`Label/sm`), 고른 칩 테두리 `text/primary-label` | **반영함** — `CountFilterChip`(같은 파일, 기존 `FilterChip` props 그대로). 개수가 0 · null이면 숫자를 그리지 않는다(GUI 예매자 관리 "승인 대기" 칩). `aria-pressed`. 스토리 `CountVariants` |
| Search Field(#109) | placeholder "검색어를 입력해주세요" → "검색어를 입력해 주세요" | **반영함** — `SearchField` 기본 placeholder `SEARCH_FIELD_PLACEHOLDER`. placeholder를 직접 주는 화면(공연 리스트 "공연명, 호스트, 공연장으로 검색" · 공연준비 홈 "내 공연 검색")은 그대로 — 그 화면 GUI 글자 |
| `ic_favorite` | filled 24 변형 추가 | 반영 대기 — 쓰는 GUI 구현 화면 없음 |

### 2026-11-01(4) — `2416566330909386505`(10-31T18:56Z) → `2416576694112599706`(10-31T19:15Z)

받은 이슈 1개: **#61** Filter Chip `121:1420`(Nemin, "예매자 관리페이지에서 쓰일 필터칩 추가함"). 18:59Z·19:01Z 공개 + 19:15Z 저장. `ds_diff.py`로 나머지 컴포넌트·스타일·페이지는 바뀐 것 없음. 변수(Sementic·Component — Atomic 102개)·텍스트 스타일 21개는 Desktop Bridge로 다시 읽어 `tokens.css.ts`·`typography.css.ts`와 대조 — **바뀐 것 없음**.

**분기**(사용자 결정 2026-11-01): 바뀐 컴포넌트를 `GUI 구현됨` 화면(`gui-screens.md` §0)이 쓰면 바로 반영, 아니면 반영 대기. 쓰는 곳은 GUI 파일 전체를 REST로 받아 인스턴스를 훑어 찾았다.

| 영역 | 바뀐 것 | 쓰는 GUI 화면 | 분기 · 코드 |
|---|---|---|---|
| Filter Chip(#61) | `state` `selected/number`·`deselected/number` 2변형(§3 줄) | GUI `↳예매자관리`(`724:5256` — 2026-10-31에 프레임 7개가 생김: `980:24267` 데스크탑1440 · `980:24474` 모바일 · `987:500` 검색 안내 · `987:596` 검색 결과 없음 · `987:790` 불러오기 실패 · `989:693` 여러 개 선택 · `989:916` 승인 완료, **모두 Ready 아님**)의 25곳. 예매자 관리는 "와이어로 구현됨". 기존 변형(closed·selected/open)을 쓰는 공연 리스트(`759:7895`·`759:11869`)는 미구현이고 바뀐 것도 없음 | **반영 대기 → 예매자 관리 GUI**(Ready가 되면 그 화면 PR이 `FilterChip` 개수형을 더하고 `Closes #61`). 이 PR은 `Refs #61` |
| Tabs 견본 `tab`(`271:1234`) | 미선택 tab item 2개 추가(2 → 4개, 레이어 `3/tab item`·`4/tab item`) | — | 없음 — 견본이고 tab item 모양은 그대로 |
| `Spinner`(`772:1176`) · `다이얼로그 - 로딩`(`772:1180`) — 앞 절(3)에서 남은 것 | 스피너 20 틀(원 16 · 선 2.5 `text/on-brand`). 코드 `Popup` 로딩은 16이었다 | `Popup`(= `openConfirm` `variant: 'popup'`) — P11·P12·P7 확인 창 | **바로 반영**(관제탑 검토) — `Spinner`·`LoadingLabel` `size`에 `'base'`(20)를 더하고(기존 `sm`·`md` 그대로) `Popup` 로딩이 씀. 스토리 `Loader/Sizes`·`Popup/Loading`(계산 폭 20 확인) |

코드는 이 문서와 같은 PR(`9yujin/ds-sync-1101b`) — implementation-log "디자인 시스템 11-01 b 판 반영".

### 2026-11-01(3) — `2416531042358919300`(10-31T16:22Z) → `2416566330909386505`(10-31T18:56Z)

P7-V 시작 때 버전 목록으로 찾았고, PR 직전에 같은 변경의 이슈 **#60**(Box — "active 상태이고 선택되지 않았을 때 색이 너무 진해서 토큰값 수정", 18:56Z)이 들어왔다 — P7-V PR `Closes #60`. 그 뒤 판(18:59Z·19:01Z 공개 — #61 Filter Chip `number` 변형 2개, Tabs `tab`에 3·4개 탭 항목)은 이 절에 넣지 않았다(체크아웃이 안 씀 — 기준 버전은 18:56Z로 둔다). `ds_diff.py` 결과는 아래 둘뿐이고 변수·텍스트·이펙트 스타일 이름은 그대로. 바뀐 테두리 변수는 Desktop Bridge로 이름을 읽음(`33:121` = `Color/interaction/inactive`, `36:173` = `Color/text/primary-label`).

| 영역 | 바뀐 것 | 코드 |
|---|---|---|
| Checkbox(`Box`, #60) | `checked=false` · default 두 모양(round·square)의 테두리 `text/primary-label`(#141413) → **`interaction/inactive`**(#B8B7B3) | **반영함**(P7-V) — `Checkbox.css.ts` 미선택 테두리 `interaction.inactive`. 선택·disabled는 그대로 |
| 다이얼로그(┗ Dialogue 페이지 이름 `┗Dialogue` → `┗ Dialogue`) | 새 단독 컴포넌트 넷 — `다이얼로그-버튼하나` `769:2008`(310 · [확인] Primary 하나 꽉), `다이얼로그 - 로딩` `772:1180`([취소] disabled + 확인 자리 스피너, 확인은 보라 그대로), `Spinner` `772:1176`(20), `다이얼로그 - 결제 요약` `772:1195`(310 · 제목·본문 아래 회색 판 모서리 12 · 패딩 16 — 티켓금액·옵션금액 / 선 / 총 결제금액 보라 · [텍스트][결제하기]) | **새 컴포넌트 없이 기존 `Popup`으로 된다** — 버튼하나 = `cancelLabel={null}`, 로딩 = `loading`(확인 버튼 `aria-busy`라 보라 유지 + `LoadingLabel` 스피너, 취소 disabled), Spinner = `Spinner`(**크기는 2026-11-01(4)에서 16 → 20으로 맞춤** — `size="base"`), 결제 요약 = `children`(회색 판은 P7-V 체크아웃 `DepositSummary` — 쓰는 곳 하나라 `src/ui`로 올리지 않음) |

### 2026-11-01(2) — `2416533563521197729`(10-31T16:15Z) → `2416531042358919300`(10-31T16:22Z)

받은 이슈 1개: #36 Top app bar `37:44`(Nemin, 16:19Z, "spacing 토큰값 먹이고 좀 수정함"). `ds_diff.py`로 나머지 컴포넌트·스타일·페이지는 바뀐 것 없음. 변수 값은 Desktop Bridge로 읽음 — `35:154` = `Component/Space/4` 16 · `35:155` = `Component/Space/5` 24(Mobile·Desktop 같음, 코드 `space[4]`·`space[5]`).

| 영역 | 바뀐 것 | 코드 |
|---|---|---|
| Top app bar(#36) | 7변형의 `paddingTop/Bottom`·`itemSpacing`이 `Space/4`, `paddingLeft/Right`는 아이콘 슬롯 쪽 `Space/4` · 제목·프로필 쪽 `Space/5`에 묶임(`no title`은 간격 바인딩 없음 — 간격이 남는 공간). 숫자는 16:15Z 판과 같다 | 간격은 이미 토큰(`space[4]`·`space[5]`) |
| Top app bar(바로잡음) | 13:25Z → 16:15Z 사이에 **아이콘 쪽 패딩 8 → 16이 전 변형**에서 바뀌었다(`Default·leading icon=true·profile=true`·`only title·leading icon=true` 왼쪽, `Title+Backward`·`no title` 양쪽, 공연 전환형 양쪽). 앞 절은 공연 전환형 오른쪽만 적었다 | **반영함** — 바깥 끝 아이콘 버튼을 더 내보내던 규칙(-16, 공연 전환형 -8)을 지우고 기본 바깥 여백 -8만 둔다: 40 틀이 화면 끝에서 16, 아이콘 24, 제목 시작 16 + 40 + 16 = 72. 로고 헤더(GUI `basic title` `567:9967` · DS `host title` `619:2116`)의 메뉴·티켓 아이콘도 화면 끝에서 16 → **24**가 되어 Figma(패딩 24)와 맞게 됐다 |

코드는 이 문서와 같은 PR(`9yujin/design-36`) — implementation-log "디자인 시스템 #36 Top app bar spacing".

### 2026-11-01 — `2416497620013456256`(10-31T13:25Z) → `2416533563521197729`(10-31T16:15Z)

받은 이슈 5개(Figma 플러그인 첫 `Design: 디자인 시스템` 이슈, 작성자 Nemin): #23 Box · #25 Radio stroke · #26 Radio disabled·미선택 색 · #27 Toggle disabled · #28 다이얼로그. 같은 시간대(14:00~16:15Z, 공개 14번)에 이슈 없이 들어온 것도 버전 비교로 잡았다. 변수(Sementic·Atomic·Component Mobile/Desktop)·텍스트 스타일·이펙트 스타일은 Desktop Bridge로 다시 읽어 `tokens.css.ts`·`typography.css.ts`와 대조 — **바뀐 것 없음**.

| 영역 | 바뀐 것 | 코드 |
|---|---|---|
| Checkbox `Box`(#23) | `type` round/square 축(8변형), square 모서리 4(`Space/1`), round 모서리 17 → 16(`Space/4`) | **반영함** — `Checkbox` `shape?: 'round' \| 'square'`(기본 round, `radius.full` 그대로 · square `radius[1]`). 스토리 `Matrix`(2줄)·`Square` |
| list `second-radio` · 일정 · 일정 패널 · 필수 체크리스트 | 안의 `Box` 모서리 17 → 16(같은 원형) | 없음 |
| Radio(#25·#26) | 테두리 바깥 → 가운데 정렬(지름 20), 미선택 테두리 `surface/strong-border`, `disabled?` 축 — 테두리·점 `interaction/disabled`, 채움 없음 | **반영함** — 코드는 원래 `box-sizing` 테두리라 지름 20(가운데 정렬과 같음). 미선택 테두리 strong-border, disabled 배경(`interaction/disabled-bg`) 삭제 |
| Toggle(#27) | `disabled?` 축 — 꺼짐 `interaction/disabled`(N200) · 켜짐 `brand/Primary container`(V100) | **반영함** — 꺼짐 disabled `interaction.disabledBg`(N100) → `interaction.disabled`(N200). 켜짐은 이미 같았다(옛 GUI 근거) |
| 다이얼로그(#28) | 새 단일 컴포넌트 `758:1714`(310 · r16 · 패딩 24 · 흰 배경 · `Heading/sm - emphasized` + `Label/sm` 회색 · Secondary/Primary medium) | **반영함 — 새 컴포넌트 없이 `Popup`**(`Modal compact`) 모양을 바꿈: 폭 342 → 310, 안쪽 16 → 24, 배경 `surface.container` → `background.normal`, 설명 `labelMd` 검정 → `labelSm` `textSecondaryLabel`, 글자 묶음↔버튼 24, 버튼 lg → md. `openConfirm({ variant: 'popup' })`이 같이 바뀐다(`'sheet'`·모달은 그대로) |
| Button | primary 2 글자만(`Icon=False`) medium·Large × 4상태 8개 → 84변형. 아이콘 자리 `ic` → `ic_blank`(인스턴스 스왑) | 색 규칙이 같아 코드 그대로(주석만). medium 글자만 45h는 46으로 통일 유지 |
| ic_v2 | 세트 56개 + `ic_blank`·`ic_link` 라이브러리 공개. 새 변형 `ic_gift` filled · `ic_gift-return` filled, 새 세트 `ic_link`. 다른 세트는 벡터 합치기(그림 같음) | **반영함** — `gift`·`gift-return`·`gift-cancel` filled 24, `link` 24 추가(단색). 이름은 `ic` 체계 그대로(§5 "아이콘 세트 두 벌") |
| ic 낱개 | 새 `important` 24(`751:1654`, 다색 확성기)·`icon/link`(`760:2841`, REST 내보내기가 빈 값) | `important` 추가(다색). `icon/link`는 `ic_link`와 같은 그림으로 보고 뽑지 않음 → 85개(58종) |
| Top app bar | 공연 전환형 `Default, leading icon=true, profile=false`(`510:1947`) 오른쪽 패딩 8 → 16(16:15Z, Tomato) — 다른 아이콘 변형은 8 그대로 | **반영함** — `Header` `switcher`가 있으면 끝 아이콘 버튼을 8만 내보낸다(화면 끝에서 16) |
| 페이지 | 새 "┗Dialogue"(`758:1687`). Icons 페이지 최상위 노드 29 → 23(세트 밖 견본 인스턴스 정리) | 없음 |

코드는 이 문서와 같은 PR(`9yujin/ds-sync-1101`) — implementation-log "디자인 시스템 11-01 판 코드 반영".

### 2026-10-31 — `2414196346463123931`(10-25T09:12Z) → `2416497620013456256`(10-31T13:25Z)

받은 이슈는 없다(플러그인은 10-31에 생겼고 `Design: 디자인 시스템` 이슈는 아직 0건 — 버전 비교로 찾았다). 10-25 오후의 공개(Components published) 18번과 10-31 Tomato·9yu. oo 편집이 들어 있다. 일부(on Primary container Violet 400, Tabs 모바일 44, 칩 모서리 8 결정)는 10-25에 이미 이 문서·코드에 반영돼 있었다.

| 영역 | 바뀐 것 | 코드 |
|---|---|---|
| 변수 | `interaction/disabled` Neutral 300 → **200** | **반영함**(2026-10-31 `feat/ds-sync-2026-10-31`) — `interaction.disabled` Neutral 200 |
| 변수 | 새 `Background/normal 3`(흰색, Button Secondary 배경) | 값이 같다. 1:1 이름 대조를 위해 `background.normal3`을 더할지는 쓰는 곳이 생길 때 |
| 변수 | 새 `Background/dimmed`(Neutral 900 85%) | **반영함** — `overlay.dim` 85%(Modal·BottomSheet) |
| Button | Secondary 아이콘만 small·medium 8변형, primary 2 Large 아이콘만 색 `brand/secondary` 계열 | Secondary 아이콘만은 이미 규칙으로 채워져 있다(아이콘 크기 small 16·medium 18 확인 필요). **반영함** — `tonal` + 아이콘만이면 배경 `brand.secondary`·`secondaryHover`·`secondaryPressed`(Figma는 Large만, 다른 크기도 같은 규칙) |
| Input | icon input 앞 아이콘 16(20 틀) | **반영함** — `leading` 아이콘 16 + 바깥 2(20 자리) |
| Dropdown | dropdown item 36h | **반영함** — item `minHeight: 36` |
| Checkbox·일정·체크리스트 | disabled 색(변수 값 변경) | 토큰만 바꾸면 따라간다 |
| Tabs | 데스크탑 미선택 48 | 이미 48(`Tabs` `size="lg"`) |
| Chip(옛 Tag) | 모서리 8, Ticket state chip 내용 폭, tag 패딩 12 | 이미 반영 — `Chip.css.ts`는 모서리 8, 모든 칩 좌우 12 내용 폭(`tag`에 고정 폭 없음. 주석의 "72×24"만 낡았다) |
| Chip | 새 `tag_v2` 72변형 | **반영함 — 옛 Tag 5종을 없애고 `Chip`을 `tag_v2`로 교체**(사용자 결정, §3 "옛 Tag → tag_v2"). 전용 토큰 `chip.cyan*`·`chip.purple*`, 옛 `role.*`·`chip.giftPendingBg` 삭제 |
| Chip | 새 `Ticket state chip_host` | 만들지 않는다(GUI에서 안 씀, §5) |
| Top app bar | 슬롯 40×40, 왼쪽 패딩 8 | **반영함** — 패딩 24는 두고 바깥 끝 아이콘 버튼만 16 더 내보낸다(아이콘이 화면 끝에서 16, 제목 위치는 그대로, 로고·아바타 슬롯은 24) |
| Top bar_Host | 아이콘 40×40 틀 | **반영함**(2026-10-31 P4s-V — `TopBarIconButton`·`TopBarIconLink` 40×40) |
| ic | 새 변형 11개(calendar·clock 16, chevron-left·right 12·16, more 16·20, gift·gift cancle·gift return 24), gift 12 삭제, 낱개 `lightbulb` | **반영함** — 11개 + `lightbulb`(다색) 추가, 쓰는 곳 없는 `gift-outline-12` 삭제 → 56종 80개 |
| ic | 섹션 "ic_v2 (인스턴스 스왑용)" 세트 56개 | 미공개라 따라가지 않는다(§5) |
| 페이지 | "┗ Tag" → "┗ Chip", Typography 페이지에 떠 있는 컴포넌트 `Property 1=ready, size=small`(`693:566`, Concert state chip 복사본으로 보임), image 페이지에서 사각형·원 2개 삭제 | 없음 |
| 텍스트·이펙트 스타일 | 변화 없음 | 없음 |

코드는 2026-10-31 별도 PR(`feat/ds-sync-2026-10-31`)로 반영했다 — implementation-log "디자인 시스템 10-31 판 코드 반영". 남은 것: Secondary 아이콘만 버튼의 아이콘 크기(small 16·medium 18)와 크기별 아이콘 색 확인. `Top bar_Host`는 P4s-V에서 반영했다.
