# DuDoong-Front v2 — 프론트 배포 계획

> 2026-10-12 작성. `Gosrock/DuDoong-Deploy`(`eee6e93`)와 v1 프론트 `Gosrock/DuDoong-Front`(`54767db`)의 Dockerfile·워크플로를 읽고 썼다.
> 2026-10-25: 그 뒤 백엔드·v1 프론트·Deploy 저장소가 운영 이미지를 비공개 ECR로 옮겼다.
> **2026-10-29: v2도 ECR로 간다(사용자 결정).** GHCR 계획을 ECR 기준으로 고쳤다. 근거: Deploy `b5d4d20`의 `infra/ecr.yml`·`docker-compose.*.yml`·`scripts/ecr-login.sh`, v1 프론트 `ticket-deploy.yml`. Deploy 쪽 권한 요청은 [`backend-questions.md`](./backend-questions.md) B15.
> **2026-10-31: B15 처리됨(Deploy #85, `deploy-latest` `e8e5bcf`의 `infra/ecr.yml`).** 저장소 `dudoong-front`, 푸시 역할 `dudoong-github-ecr-front-v2`(신뢰 조건 `refs/heads/main`·`refs/tags/v*`만 — 다른 브랜치 수동 실행은 열지 않았다), 서버 받기 권한, 저장소 secret `AWS_ACCOUNT_ID`. `image.yml`·`release.yml`을 ECR로 다시 썼다(§5).
> 서버 구성과 nginx 경로 분기는 [`tech-decisions.md`](./tech-decisions.md) §25에 있다. 이 문서는 **프론트 이미지를 어떻게 만들고 어떻게 올리는가**만 다룬다.

## 결론

**EC2 + Docker는 유지한다. 바꾸는 것은 이미지를 만드는 방식과 그 주변이다.**

| | v1 | v2 |
|---|---|---|
| 이미지 내용 | 저장소 전체 + 모든 `node_modules` + yarn | `output: 'standalone'` 산출물만 |
| 실행 | `yarn ticket:start`(`next start`) | `node server.js` |
| 이미지 크기(압축) | 494MB(Docker Hub 실측, `1.3.1` arm64) | 100MB 안팎 예상 — P0에서 잰다 |
| 이미지 개수 | 2개(ticket, admin) | 1개 |
| 스테이징과 운영 | 서로 다른 빌드(`dev` 브랜치 / 태그) | 같은 이미지를 승격 |
| 레지스트리 | 개인 Docker Hub 계정(`david0218`) → **2026-10-25부터 비공개 ECR** | **비공개 ECR**(사용자 결정 2026-10-29) — `dudoong-front`, 푸시 역할 `dudoong-github-ecr-front-v2`(Deploy #85, 2026-10-31) |
| front 헬스체크 | 없음(배포 스크립트가 백엔드만 본다) | `/healthz` |
| 배포 뒤 옛 탭 | 대책 없음 | `deploymentId`로 새로고침 유도 |

## 1. 지금 방식에서 확인한 것

### 2026-10-25 바뀐 사실 — 운영 이미지 비공개 ECR 전환 → v2도 ECR(2026-10-29 결정)

Deploy `b5d4d20`(2026-10-26) 기준 사실:

- 운영·스테이징 compose의 이미지 5개(`dudoong-api`·`dudoong-ticket`·`dudoong-admin`·`dudoong-internal-admin`·`dudoong-nginx`)가 모두 `${ECR_REGISTRY:?}/dudoong-*`다(Deploy #60·#61). Docker Hub는 지웠다(#63).
- **받기**: 서버가 EC2 인스턴스 역할로 ECR에 로그인한다(`scripts/ecr-login.sh`, 배포 때마다, 12시간 유효). 서버에 둘 비밀 값이 없다.
- **올리기**: 이미지를 만드는 저장소의 GitHub Actions만 OIDC로, 저장소·ref별로 자기 ECR 저장소에만 올린다(`infra/ecr.yml`). v1 프론트는 `Ticket-v*`·`Admin-v*` 태그와 `dev` 브랜치(`dudoong-github-ecr-front`). **v2 저장소(`Gosrock/dudoong-frontend-v2`)는 없다** → 2026-10-31 Deploy #85로 생겼다(`dudoong-github-ecr-front-v2`, `refs/heads/main`·`refs/tags/v*`만). 워크플로는 저장소 secret `AWS_ACCOUNT_ID`로 역할 ARN을 만든다.
- **태그**: 버전 태그는 덮어쓸 수 없다(`IMMUTABLE`). 프론트 저장소는 `dev`만 예외(`IMMUTABLE_WITH_EXCLUSION`) — 스테이징이 `:dev`를 쓴다.
- **수명 정책**: 저장소마다 **태그 달린 이미지는 최근 10개만** 남기고, 태그가 없어진 이미지는 7일 뒤 지운다.
- 스테이징은 평소 꺼져 있다. Swagger는 staging·prod에서 꺼져 있다.

이 사실이 v2 계획에 준 변경(아래 §5·§6·§8에 반영):

1. 서버가 로그인 없이 받는 공개 패키지(GHCR) 전제를 버린다. 서버 쪽은 compose 이미지 이름만 바꾸면 된다.
2. **커밋마다 `sha-*` 태그를 올리지 않는다.** 수명 정책이 태그 이미지를 10개만 남기므로, 커밋마다 올리면 운영 버전 이미지가 밀려 지워지고 롤백할 수 없다.
3. 스테이징용 이동 태그는 `:main`이 아니라 덮어쓰기가 허용된 `:dev`다(v1과 같다).
4. Deploy 저장소 변경이 먼저다 — v2용 ECR 저장소와 푸시 역할(B15). 그 전까지 이 저장소의 이미지 워크플로(`image.yml`·`release.yml`, 아직 GHCR)는 바꾸지 않는다. → 2026-10-31 Deploy #85 뒤 ECR로 다시 썼다(§5).

아래 표는 2026-10-12 기준이다.

| 사실 | 근거 | 문제 |
|---|---|---|
| ticket 이미지는 단일 스테이지다. `COPY . ./` → `yarn install` → 빌드 → 그대로 `yarn ticket:start` | `Dockerfile.ticket` | 소스, devDependencies, yarn 캐시가 전부 운영 이미지에 들어간다. 494MB |
| 서버는 메모리 1~2GB에 컨테이너 6개 + JVM, 스왑 2GB | `docker-install.sh` 주석 | 큰 이미지를 받고 푸는 동안 디스크·메모리를 같이 쓴다. Node 프로세스는 가벼울수록 좋다 |
| 배포 스크립트의 헬스체크는 `/api/v1/examples/health` 하나 | `scripts/remote-deploy.sh` | front가 뜨지 않아도 배포가 성공으로 끝난다 |
| 환경변수는 `secrets.ENV_VARS_TICKET`을 `.env` 파일로 써서 이미지에 넣는다 | `ticket-deploy.yml` | 이미지가 공개 저장소에 있었다(2026-10-25부터 비공개 ECR). 공개돼도 되는 값만 들어가야 하는데 형식(secret)이 그걸 보장하지 않았다 |
| 스테이징은 `:dev`(브랜치 빌드), 운영은 `Ticket-vX.Y.Z` 태그 빌드 | `ticket-staging.yml`, `ticket-deploy.yml` | 스테이징에서 본 이미지와 운영에 나가는 이미지가 다른 빌드다 |
| `:dev` 이미지를 새로 올려도 스테이징은 다시 받지 않는다. Deploy 저장소 `main` 머지나 서버를 켤 때 배포가 돈다 | `deploy.yml`, `staging-deploy.yml`(`workflow_call`만) | 스테이징만 다시 배포하려면 머지하거나 서버를 껐다 켜야 한다([`staging-deploy-plan.md`](./staging-deploy-plan.md) §1) |
| nginx가 `proxy_pass http://localhost:3000` | `nginx/site.conf` | v2는 3000을 루프백에만 연다(§25). `localhost`가 `::1`로도 풀리면 그쪽 시도는 실패한다 — 아래 §5 |
| front 컨테이너를 교체하는 동안 502 | compose `up -d` | 수 초. v1과 같다 |
| 액션 버전이 오래됐다(`checkout@v2`, `build-push-action@v2`) | 워크플로 | 새로 쓰면서 올린다 |

잘 돼 있어서 그대로 쓰는 것: ARM 러너(`ubuntu-24.04-arm`)에서 네이티브 빌드, Deploy 저장소의 태그 PR → 스테이징 → 운영(승인) 흐름, SSM 배포, stdout → CloudWatch.

## 2. 다른 방식과 비교

| 방식 | 판단 | 이유 |
|---|---|---|
| **EC2 + Docker, standalone 이미지** | **채택** | 지금 인프라와 배포 흐름을 그대로 쓴다. API가 같은 출처·같은 호스트라는 전제(§25)가 유지된다 |
| Vercel | 채택하지 않음 | 아래 |
| 정적 export + nginx/S3 | 불가 | 공연 상세·호스트 홈·선물 랜딩은 요청마다 서버에서 렌더해야 한다(카카오 미리보기, §2) |
| Lambda(OpenNext), Amplify | 채택하지 않음 | 서버 1대로 충분한 트래픽에 운영할 것이 늘어난다 |
| Docker 없이 systemd·pm2 + tar | 채택하지 않음(2026-10-12 검토) | standalone은 `node server.js`만으로 돌아 가능은 하다. 그런데 Node 설치, CloudWatch 로그 수집, 재시작, 릴리스 폴더·롤백을 서버에 새로 만들어야 하고, 나머지 5개는 계속 compose라 배포 경로가 둘이 된다. v1의 문제는 Docker가 아니라 이미지를 통째로 만 것이다 |

**Vercel을 쓰지 않는 이유.** Next를 올리기에 가장 편하고, PR마다 미리보기 주소가 생기고, 무중단 배포가 기본이다. 그런데 이 서비스는 설계가 "프론트와 API가 같은 출처"에 기대고 있다.

- `dudoong.com`을 Vercel로 돌리면 `/api`를 Vercel `rewrites`로 EC2에 넘겨야 한다. 요청이 한 번 더 돌아가고, 백엔드가 보는 클라이언트 IP가 Vercel이 된다(nginx는 `X-Forwarded-For`를 믿지 않도록 설정돼 있다).
- 서버 조회가 `localhost:8080` 대신 공개 인터넷을 탄다.
- 쿠키(`SameSite=Strict`, 백엔드가 `Set-Cookie`)와 카카오 리다이렉트(`{origin}/kakao/callback`, Referer로 분기)가 지금 도메인 구성에 맞춰져 있다. 백엔드·인프라 쪽 작업이 따라온다.
- Hobby 플랜은 상업적 사용을 허용하지 않는다. 티켓을 파는 서비스라 Pro가 필요하다.

얻는 것(미리보기, 무중단)보다 바꿔야 할 것이 크다.

## 3. 이미지

```dockerfile
# syntax=docker/dockerfile:1
# 실제 파일은 저장소 루트의 Dockerfile(P0에서 만듦). 원본 대비 --ignore-scripts, HEALTHCHECK, runner의 NEXT_TELEMETRY_DISABLED를 더했다(tech-decisions §31).
FROM node:22-alpine AS base
RUN corepack enable

FROM base AS deps
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN --mount=type=cache,id=pnpm,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile --ignore-scripts

FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# 공개 값만 빌드 인자로 받는다(이미지가 공개된다). 서버 값(API_INTERNAL_URL)은 런타임에 읽는다.
ARG NEXT_PUBLIC_KAKAO_JS_KEY
ARG NEXT_PUBLIC_GA_ID=
ARG GIT_SHA
ENV NEXT_PUBLIC_KAKAO_JS_KEY=$NEXT_PUBLIC_KAKAO_JS_KEY \
    NEXT_PUBLIC_GA_ID=$NEXT_PUBLIC_GA_ID \
    GIT_SHA=$GIT_SHA \
    NEXT_TELEMETRY_DISABLED=1
RUN --mount=type=cache,target=/app/.next/cache pnpm build

FROM node:22-alpine AS runner
WORKDIR /app
# 3000을 루프백에만 연다. nginx가 127.0.0.1:3000으로 넘긴다(deploy-plan §6).
ENV NODE_ENV=production HOSTNAME=127.0.0.1 PORT=3000 NEXT_TELEMETRY_DISABLED=1
COPY --from=builder --chown=node:node /app/public ./public
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s \
  CMD wget -qO- http://127.0.0.1:3000/healthz || exit 1
CMD ["node", "server.js"]
```

- `standalone`은 서버가 실제로 import하는 파일만 추려 낸다. `public`과 `.next/static`은 들어가지 않으므로 직접 복사한다.
- 실행 이미지에 pnpm, 소스, devDependencies가 없다. root가 아닌 `node` 사용자로 돈다.
- `.dockerignore`: `.git`, `node_modules`, `.next`, `.claude`, `.env*`, 스토리·테스트 산출물, `e2e`·`qa`·`staging`·`.auth`(어드민 세션)·`scripts`·`tools`·`vitest.*`(2026-12-23 보안 점검). `e2e`·`qa`를 import하는 새 최상위 폴더를 만들면 여기도 더한다 — PR gate의 `image` job이 같은 Dockerfile로 확인한다(2026-12-23).
- `next.config.ts`: `output: 'standalone'`, `deploymentId: process.env.GIT_SHA`.
- 이미지 어디에도 `API_INTERNAL_URL`을 넣지 않는다. `src/api/http.ts`가 호출할 때 `process.env.API_INTERNAL_URL || 'http://localhost:8080/api/v2'`를 읽고(빈 문자열도 기본값), 그 기본값이 운영·스테이징 값과 같다. 값은 `/api/v2`로 끝나야 하고, 아니면 요청할 때 에러를 던진다. 바꿔야 하면 compose의 `environment:`로 준다. 빌드 때 검증하는 것은 `NEXT_PUBLIC_KAKAO_JS_KEY` 하나다(tech-decisions §12).

**`deploymentId`.** 배포하면 옛 JS 청크가 서버에서 사라진다. 배포 전에 열어 둔 탭이 화면을 이동하다 없는 청크를 요청하면 깨진다. `deploymentId`를 주면 Next가 버전이 달라진 것을 알아채고 전체 새로고침으로 넘어간다. 체크아웃 도중 배포가 나가는 경우가 여기 해당한다.

**응답 헤더 크기(2026-11-14).** `deploymentId`가 있으면 정적 파일 주소마다 `?dpl=<GIT_SHA>`(45자)가 붙는다. React가 CSS preload를 응답 `Link` 헤더에 싣는데(기본 6000자까지) 공연 상세는 CSS 청크가 31개라 스테이징에서 헤더가 4.4KB → nginx 기본 `proxy_buffer_size`(4k)를 넘어 502였다. `reactMaxHeadersLength: 800`으로 앱 헤더를 2KB 아래에 둔다(e2e `response-headers`). nginx 버퍼를 늘리는 것은 Deploy 저장소 몫(implementation-log "응답 헤더 크기(2026-11-14)").

한계도 있다. 전체 새로고침이라 `useState` 같은 컴포넌트 상태와 입력 중인 폼 값은 사라진다(Next 문서 self-hosting #version-skew). 그래서 주문 완료 화면은 메모리의 응답이 아니라 주소(`/orders/[orderUuid]?created=1`)로 다시 그릴 수 있게 했다(tech-decisions §3). 또 화면 이동 없이 불러오는 지연 청크(`next/dynamic`)의 404는 이 기능이 막지 못한다 — 옛 청크를 서버에 남겨 두는 기능이 아니다. 에디터·QR 스캐너를 여는 순간 배포가 겹치면 그 부분만 깨질 수 있고, 경계(`AsyncBoundary`)의 재시도로 새로고침을 안내한다.

**이미지 최적화(`next/image`).** 포스터는 호스트가 올린 원본이라 그대로 내려보내기엔 크다. `next/image`를 쓰되 변환 결과가 컨테이너 안(`.next/cache/images`)에 쌓여 배포마다 사라지는 점, 변환이 CPU·메모리를 쓰는 점을 D2(스테이징 첫 배포)에서 스테이징 서버 사양으로 본다. 부담이 크면 `deviceSizes`를 v1처럼 두세 개로 줄이고, 그래도 크면 캐시 폴더를 볼륨으로 뺀다.

**nginx의 `/_next/image` 차단(Deploy #73).** 운영·스테이징 nginx가 `location = /_next/image { return 404; }`로 이 경로를 막는다. v1 티켓(Next 13.0.7)의 이미지 최적화 원격 코드 실행 취약점 때문이다(v1 #378, v1-additions G-1). **이 취약점은 Next 16에도 있었다** — GHSA-2xp9-vwfh-vxw4(AVIF, 16.3.3에서 고침)·GHSA-2464-fhr4-w9xw(SVG, **16.4.1에서 고침**), 둘 다 critical. v2는 `next` `16.4.1`(정확히 고친 버전, 2026-10-31 GitHub advisory 확인 — 16.4.1에 남은 공지 없음)이라 지금은 안전하다. 그래서 차단을 풀려면 지켜야 할 것: ① `next`를 16.4.1 아래로 내리지 않는다(`package.json` 정확한 버전 고정 유지) ② 이미지 최적화 공지를 지켜보다가 나오면 바로 올린다 — 이 저장소엔 의존성 자동 알림(Dependabot 등)이 없다 ③ 최적화 대상을 업로드 도메인 하나로(`images.remotePatterns`), `dangerouslyAllowSVG`는 켜지 않는다(기본값 false). sharp는 `0.35.5`(v1 #378의 libwebp CVE-2023-4863은 0.32.6에서 고침). Next 16의 이미지 처리는 `/_next/image` 한 경로에서만 돈다 — `images.path`는 브라우저가 부를 주소만 바꾸므로 nginx를 고치지 않고 피하는 방법은 없다. v2는 최적화를 켠 채 간다 — 2026-11-01 P15에서 포스터 · 커버를 `next/image`로 바꿨다(`src/ui/components/UploadedImage`, 업로드 출처만 최적화하고 그 밖 주소만 `unoptimized`). 차단은 "그 뒤에 v1 티켓이 있는 호스트"에만 남긴다: 스테이징은 D2부터 `/`가 v2라 풀고(§6 8번), 운영은 컷오버 때 지운다(§6 9번). nginx 이미지 하나를 두 환경이 같이 쓰므로 호스트로 가른다(`nginx.conf`의 기존 `$admin_host` map과 같은 방식). 스테이징의 v1 어드민은 `/admin/_next/image`라 이 정확 일치 차단에 원래 걸리지 않는다(지금과 같다).

## 4. 환경변수 — 이미지 하나를 스테이징과 운영이 같이 쓴다

**환경마다 다른 값을 이미지에 넣지 않는다.** 값 목록과 검증 시점은 tech-decisions §12가 원본이다.

| 값 | 어디서 | 환경별 차이 |
|---|---|---|
| 브라우저용 API 주소 | 같은 출처 `${location.origin}/api/v2` | 없음 |
| 서버용 API 주소 `API_INTERNAL_URL` | 코드의 기본값(`http://localhost:8080/api/v2`). 호출할 때 읽으므로 compose `environment:`로 덮어쓸 수 있다 | 없음(두 서버 모두 같은 호스트) |
| 카카오 JS 키 | 빌드 인자 → `NEXT_PUBLIC_*` | 없음(v1도 같은 값으로 두 환경을 빌드한다) — 확인 필요 |
| 사이트 origin | 브라우저는 `location.origin`, 서버는 요청의 `Host` 헤더(nginx가 그대로 넘긴다) | 값을 두지 않는다 |

- 빌드 인자는 GitHub **variables**에 둔다(secret이 아님). `NEXT_PUBLIC_*`은 브라우저 번들에 들어가 어차피 공개되므로(이미지는 비공개 ECR이어도) "공개돼도 되는 값만"이 형식으로도 드러나야 한다. 비밀 값은 이미지에 넣지 않는다 — 지금 설계에는 프론트가 가진 비밀 값이 없다.
- 나중에 환경별 값이 생기면 다시 빌드하지 않고 compose의 `environment:`로 준다. 서버에서 런타임에 읽는 값만 이렇게 줄 수 있다(`NEXT_PUBLIC_*`은 빌드 때 고정된다).

## 5. 빌드와 배포 흐름

```
PR ──▶ CI 게이트(typecheck · lint · test)                         [프론트 저장소]
main 머지 ──▶ 이미지 빌드 ──▶ <ECR>/dudoong-front:dev (덮어씀)
태그 v2.x.y ──▶ :dev가 그 커밋 이미지면 다시 빌드하지 않고 :2.x.y 태그를 추가, 아니면 그 커밋으로 빌드
                                                                   [Deploy 저장소]
compose의 front 태그를 올리는 PR ──▶ main 머지 ──▶ 스테이징(켜져 있으면) ──▶ 운영(승인)
```

| 단계 | 내용 |
|---|---|
| 이미지 빌드 | `ubuntu-24.04-arm`, `linux/arm64`만. buildx의 GitHub Actions 캐시(`type=gha`)를 쓴다. OIDC로 푸시 역할을 받아 ECR에 올린다(`aws-actions/configure-aws-credentials` → `amazon-ecr-login`, v1 `ticket-deploy.yml`과 같은 방식). 저장소 secret은 `AWS_ACCOUNT_ID`만, 빌드 인자는 저장소 variable `NEXT_PUBLIC_KAKAO_JS_KEY`(없으면 첫 단계에서 멈춘다). **`image.yml`(2026-10-31)**: `main` 푸시와 수동 실행 → `:dev`만(sha 태그 없음). 수동 실행도 `main`에서만 된다 — 역할 신뢰 조건이 `refs/heads/main`·`refs/tags/v*`뿐이라 다른 브랜치는 역할을 받지 못한다(첫 단계에서 멈춘다). `concurrency` 한 줄(진행 중인 실행은 끝까지, 대기는 최신 하나) → 마지막에 끝나는 실행이 main 최신이다. 중간 커밋은 `:dev`가 된 적 없을 수 있다 |
| 버전 태그 | `:dev` 이미지의 OCI 라벨 `org.opencontainers.image.revision`이 태그 커밋과 같으면 `docker buildx imagetools create`로 태그만 붙인다(스테이징에서 본 이미지를 그대로 승격). 다르면 태그 커밋으로 빌드한다. 버전 태그는 덮어쓸 수 없다. **`release.yml`(2026-10-31)**: `v*.*.*` 태그 → `:2.x.y`. `:dev`를 digest로 고정해 라벨을 읽고(도중에 덮어써져도 같은 이미지), 같은 버전 태그가 이미 있으면 같은 커밋일 때만 성공(재실행). 승격하려면 그 커밋의 `image.yml`이 끝난 뒤 태그를 푸시한다. **`v*` 태그는 저장소 태그 ruleset으로 관리자만 만든다** — 푸시 역할이 `refs/tags/v*`를 믿으므로 태그를 만들 수 있으면 아무 커밋이나 ECR에 버전으로 올릴 수 있다(Deploy `infra/ecr.yml` 주석·백엔드 권고) |
| 스테이징 | compose가 `:dev`를 가리킨다(v1 ticket과 같다). 서버를 켤 때(Staging Power) 최신을 받는다 |
| 운영 | compose가 `:2.x.y`를 가리킨다. 지금처럼 Deploy 저장소 PR로 올린다 |
| 롤백 | Deploy 저장소의 태그 PR을 되돌린다. 이전 버전 이미지는 최근 10개까지 남는다(수명 정책). 급하면 `Deployment-live`(스테이징 생략) |

Deploy 저장소 PR은 손으로 올린다. 프론트 저장소에서 자동으로 PR을 열 수도 있지만 저장소 간 토큰이 필요하고, 운영 배포 시점을 사람이 고르는 지금 방식이 이 서비스에 맞다(티켓 오픈 시간대를 피해야 한다).

**ECR로 가는 이유**(2026-10-29 사용자 결정). 다른 이미지가 모두 비공개 ECR에 있고, 서버는 인스턴스 역할로 이미 ECR에서 받는다. GHCR을 쓰면 비공개 패키지를 받으려고 서버에 GHCR 토큰을 새로 둬야 하고 v2만 배포 경로가 달라진다. (2026-10-12에는 개인 Docker Hub 계정 의존을 없애려고 GHCR을 골랐다 — 그 문제는 ECR 이전으로 이미 풀렸다.)

## 6. Deploy 저장소에서 바꿀 것

| # | 파일 | 변경 | 시점 |
|---|---|---|---|
| 1 | `scripts/remote-deploy.sh` | 백엔드 헬스체크 뒤에 `curl http://127.0.0.1:3000/healthz`가 200인지 본다 | 아무 때나(v2 이미지가 올라간 뒤) |
| 2 | `.github/workflows/staging-deploy.yml` | `workflow_dispatch` 추가 — 스테이징만 다시 배포 | 아무 때나 |
| 3 | `nginx/site.conf` | `location /`의 `proxy_pass`를 `http://127.0.0.1:3000`으로 | v2를 스테이징에 처음 올릴 때 |
| 4 | `docker-compose.staging.yml` | `front` 이미지를 `${ECR_REGISTRY:?}/dudoong-front:dev`로, `init: true`, `healthcheck` | v2를 스테이징에 처음 올릴 때 |
| 5 | `docker-compose.prod.yml` | `front` 이미지를 `${ECR_REGISTRY:?}/dudoong-front:2.x.y`로, `admin` 서비스와 nginx `depends_on`의 `admin` 삭제 | 컷오버(P15) |
| 6 | `nginx/site.conf` | `location /admin/` 삭제 | 컷오버(P15) |
| 8 | `nginx/nginx.conf`·`nginx/site.conf` | `/_next/image` 차단을 호스트별로: `nginx.conf` http 블록에 `map $host $next_image_blocked { default 1; staging.dudoong.com 0; }`, `site.conf`는 `location = /_next/image { if ($next_image_blocked) { return 404; } include /etc/nginx/proxy_headers.conf; proxy_pass http://127.0.0.1:3000; }`(`if` 안에는 `return`만 — nginx에서 안전한 형태) | v2를 스테이징에 처음 올릴 때(3번과 같이) |
| 9 | `nginx/nginx.conf`·`nginx/site.conf` | 8번의 map과 `location = /_next/image` 블록 삭제(`location /`로 간다) | 컷오버(P15, 6번과 같이) |
| 7 | `infra/ecr.yml` | v2용 ECR 저장소(`dev`만 덮어쓰기 허용, 수명 정책은 다른 저장소와 같게)와 v2 저장소 푸시 역할(OIDC — `refs/heads/main`, `refs/tags/v*`), 서버 인스턴스 역할의 받기 권한에 그 저장소 추가. 조직 관리자가 스택을 갱신한다. v2 저장소에 secret `AWS_ACCOUNT_ID` 등록 | **완료(Deploy #85, 2026-10-31)** — 다른 브랜치 수동 실행은 열지 않았다(staging-deploy-plan §6 1번) |

- **3번.** Next를 `HOSTNAME=127.0.0.1`로 띄우면 IPv4 루프백에서만 듣는다. nginx는 `localhost`를 `127.0.0.1`과 `::1` 둘 다로 풀 수 있고, 그러면 `::1` 쪽 연결은 거절된다. 주소를 숫자로 적으면 이 문제가 없다. v1에도 영향이 없는 변경이다.
- **4번.** nginx 이미지는 스테이징과 운영이 같이 쓰므로 `/admin/` 블록은 컷오버 전까지 남는다. 그동안 스테이징에서는 v2 front와 v1 admin이 같이 돈다. v2의 `/hosting`은 영향을 받지 않고, `/admin/*` 리다이렉트만 컷오버 뒤에 확인할 수 있다.
- `healthcheck`: `wget -qO- http://127.0.0.1:3000/healthz`. `init: true`는 종료 신호를 Node에 제대로 전달하려고 넣는다.

`/healthz`는 `app/healthz/route.ts`에 두고 백엔드를 부르지 않는다(프로세스가 요청을 받는지만 본다). nginx가 `/api`를 백엔드로 보내므로 `/api` 아래에는 둘 수 없다.

> 스테이징만 따로, 로컬에서 바로 배포하는 경로(Deploy 저장소 `staging-deploy.yml`에 수동 실행과 이미지 태그 입력 추가, `pnpm deploy:staging`)는 [`staging-deploy-plan.md`](./staging-deploy-plan.md)에 계획했다. 위 표의 1·2번이 그 계획의 일부다. 2026-10-31: 푸시 역할이 다른 브랜치 수동 실행을 열지 않아 **브랜치 빌드 경로는 없다** — 스테이징 `:dev`는 main 머지로만 바뀌고, `pnpm deploy:staging`은 이미 있는 태그(`dev`·버전)를 스테이징에 다시 배포하는 일만 한다.

## 7. 지금 하지 않는 것

| 항목 | 이유 | 필요해지면 |
|---|---|---|
| 무중단 배포(blue/green) | front가 다시 뜨는 데 수 초다. 같은 서버의 백엔드(JVM)는 재기동이 훨씬 길고 그동안 API가 안 된다. front만 무중단으로 만들어도 사용자가 겪는 것은 거의 같다 | front를 3000·3001 두 개로 띄우고 nginx `upstream`에 둘 다 넣은 뒤 하나씩 교체한다. 메모리가 Node 하나만큼 더 든다 |
| CDN, nginx 정적 캐시 | `_next/static`은 Next가 `immutable`로 내려보내고 압축도 Next가 한다. 서버 1대로 충분한 트래픽이다 | P14에서 티켓 오픈 부하를 보고 판단 |
| PR 미리보기 환경 | 스테이징도 평소에 꺼 둔다. 로컬에서 `rewrites`로 dev API에 붙여 확인한다 | — |
| Deploy 저장소 PR 자동 생성 | §5 | 저장소 간 토큰을 발급하고 릴리스 워크플로에 한 단계 추가 |
| Storybook 배포 | v1은 GitHub Pages에 올렸다. 지금은 로컬에서 본다 | Pages 워크플로 하나 |

## 8. 순서

| 단계 | 내용 | Phase |
|---|---|---|
| D1 | Dockerfile, `.dockerignore`, `/healthz`, `deploymentId`, 이미지 빌드 워크플로(P0에서 GHCR로 썼다 — **ECR로 다시 쓴다**: Deploy §6 7번이 된 뒤 `image.yml`은 main → `:dev`, `release.yml`은 `:dev` 승격 또는 빌드 → **2026-10-31 다시 썼다**, 첫 main 머지에서 처음 돈다). 이미지 크기와 유휴 메모리를 잰다 | P0(ECR 전환 2026-10-31) |
| D2 | Deploy 저장소 1~4번. 스테이징에 v2를 올리고 확인 항목을 본다 | P4b(스테이징이 처음 필요한 시점). `plan.md` P4b의 포함·완료 기준에 들어 있다. 공개 URL이 필요한 확인(카카오 공유 디버거 P5b, QR 실기기 P13b)은 D2 뒤에 한다 |
| D3 | 버전 태그 워크플로, 롤백 리허설 | P14 → **워크플로 점검 끝(2026-11-01 P15 — `release.yml`·`image.yml`이 §5와 맞음, 고친 것 없음). 버전 올리는 법은 [`cutover-runbook.md`](./cutover-runbook.md) §6. 남은 것: 태그 ruleset(없음 — 사용자 대기), 첫 `v2.0.0` 실행(§9 17번), 롤백 리허설(런북 §4 마지막)** |
| D4 | Deploy 저장소 5·6번, 컷오버 | P15 → **적용할 diff · 순서 · 롤백을 [`cutover-runbook.md`](./cutover-runbook.md) §3 · §5 · §7에 준비(2026-11-01, Deploy `d37e9ae` 대조). D2(1~4 · 8번)가 아직 안 들어가 있어 런북은 PR ①(스테이징 v2 — D2) → PR ②(운영 — 5 · 6 · 9번) 두 단계. 적용 · 배포는 사람** |

D2는 백엔드 마이그레이션이 스테이징에 실행돼 있어야 의미가 있다([`backend-questions.md`](./backend-questions.md) B5). 2026-10-25: V001~V011은 Deploy #52, V012는 #57, V016·V019는 #68 체크리스트로 스테이징·운영에 실행하게 돼 있다(V013~V015·V017은 #66이 "이미 적용"). V018은 열린 PR #839 몫. 스테이징은 평소 꺼져 있다(§1 첫 절).

## 9. 확인할 것

이 문서는 저장소의 설정 파일을 읽고 쓴 것이다. 아래는 돌려 봐야 안다.

| # | 확인 | 언제 |
|---|---|---|
| 0 | (2026-11-01 Deploy `d37e9ae` `nginx/proxy_headers.conf`에 `Host $host` · `X-Forwarded-Proto $forwarded_proto`가 있다 — 설정상 맞음, 값은 리허설에서) nginx가 `proxy_set_header Host $host`(와 `X-Forwarded-Proto`)를 넘기는지 — 안 넘기면 공연 상세 `og:url`·canonical이 `127.0.0.1:3000`이 된다(P5b-L `requestOrigin()`). `curl -s -A 'kakaotalk-scrap/1.0' <스테이징>/events/<id> \| grep og:url` | D2 |
| 1 | standalone 이미지의 실제 크기, 유휴 상태와 공연 상세를 연속으로 열 때의 메모리 | D1 |
| 2 | vanilla-extract + Cache Components 구성에서 `standalone` 산출물에 빠지는 파일이 없는지(컨테이너로 띄워 주요 라우트를 연다) | D1 |
| 3 | `deploymentId`를 바꿔 배포했을 때 옛 탭이 새로고침으로 넘어가는지 | D2 |
| 4 | 스테이징 서버에서 `localhost`가 `::1`로도 풀리는지(§6의 3번이 실제로 필요한지) | D2 |
| 5 | `next/image` 변환이 스테이징 서버 사양에서 감당되는지 | D2 |
| 6 | 카카오 JS 키가 스테이징과 운영에서 같은지 — 다르면 §4의 "이미지 하나"가 깨지므로 키를 서버에서 내려주는 방식으로 바꾼다 | D1 전 |
| 7 | ~~조직이 GHCR 공개 패키지를 허용하는지~~ → **결정됨(2026-10-29)**: ECR. 남은 확인은 Deploy §6 7번이 들어간 뒤 `image.yml`이 OIDC로 올리고 서버가 받는지 → 7번 완료·워크플로 전환(2026-10-31). 남은 것: 첫 main 머지 뒤 `image.yml` 실행이 역할을 받아 `:dev`를 올리는지, ECR 콘솔에서 `:dev`의 라벨 `org.opencontainers.image.revision`이 그 커밋인지, 서버(D2)가 받는지 | D1·D2 |
| 8 | 배포 중 front가 꺼져 있는 시간(초) | D2 |
| 9 | `isomorphic-dompurify`가 띄우는 jsdom의 메모리 — 섹션 10개짜리 공연 상세를 연속으로 열 때의 RSS, jsdom이 standalone 산출물에 빠지지 않고 기동되는지. 부담이 크면 `sanitize-html`로 바꾼다(tech-decisions §17) | D1 |
| 10 | nginx 버퍼링 — 호스팅 센터의 정적 셸이 먼저 흘러 나가는지. Next 문서는 nginx 뒤에서 스트리밍하려면 `X-Accel-Buffering: no`가 필요하다고 한다(self-hosting #streaming-and-suspense). 필요하면 `next.config.ts`의 `headers()`로 `/hosting/:path*`에 붙인다. 공개 화면은 어차피 블로킹이라 영향이 없다 | D2 |
| 11 | ~~`next typegen`(CI)과 `next build`가 카카오 키를 요구하는지~~ — **확인됨(P0)**: 둘 다 요구한다. PR 게이트는 자리 값(`ci-placeholder`), 이미지 빌드는 GitHub variable을 넘긴다 | D1 |
| 12 | **확인(2026-11-07 스테이징 Api 2.5.8)**: 로그아웃 `POST /api/v1/auth/logout`은 쿠키 없이 · 낡은(가짜) 쿠키로 모두 **200 + `{"status":200,"data":null,"success":true,"timeStamp":…}`** 래퍼 + 두 쿠키 삭제 `Set-Cookie`(실측). 탈퇴 `DELETE /api/v1/auth/me`는 **추론** — 부르지 않았다(익명 401 `AUTH_401_2`만 봄). 같은 `ResponseEntity.ok().headers(deleteCookies()).body(null)` + `SuccessResponseAdvice`(2xx면 `SuccessResponse(status, body)`)라 로그아웃과 같은 래퍼(`AuthController.withDrawUser` · dev `ed8a23ca`). FE `unwrap`은 빈 본문을 `NON_JSON`으로 보지만 래퍼라 문제없다 — 바꿀 것 없음. (계약 대조 2026-10-31) 본문이 `Void`인 응답 — 탈퇴(`DELETE /api/v1/auth/me`)·로그아웃(`POST /api/v1/auth/logout`)이 빈 본문인지 `{success, data: null}` 래퍼인지. 소스(`ResponseEntity<Void>` + 응답 래퍼 어드바이스)만으로는 실제 바이트를 확정할 수 없다 — FE 파서가 둘 다 받는지 실제 응답으로 본다 | D2 |
| 13 | **일부 확인(2026-11-07)**: 공개 응답의 `isFree` · `isSoldOut` · `isPurchasable` · `isSuspended` · `isFollowing`(GH-3 익명 — 키 있음) · `dDay`(공개 공연 응답 · GH-14)는 스테이징 `check:contract`가 그 이름으로 파싱(실측). 로그인 전용(GM-1 `marketingAgree` · 아카이브 `dDay` · 알림 `isRead` · 내 티켓 `isReceived` · `isMyOrder` · `isGiftExpired`)은 **추론 — 이름 그대로**: 백엔드 컨트롤러 테스트가 직렬화된 JSON에서 `/isRead`(`V2NotificationControllerTest`) · `/dDay`(`V2MyPageControllerTest`)를 읽는다(dev `ed8a23ca`, #884 뒤). 실측은 **스테이징 로그인 세션 없음 — 사용자 대기**(progress 사용자 대기). (계약 대조 2026-10-31) 로그인해야만 오는 필드 이름 — `is*` 불리언(`isFollowing` 등)과 `dDay`가 백엔드 #884(Jackson 3) 뒤에도 그 이름으로 오는지. `pnpm check:contract`는 운영 공개 GET만 봐서 이 필드를 못 본다 — 로그인한 스테이징 응답으로 본다 | D2 |
| 14 | **추론(2026-11-07)**: 일반 멤버 계정이 없어 소스로 — `export`에 `@HostRolesAllowed(MANAGER)` → `NOT_MANAGER_HOST`(`HOST_400_1`) → `GlobalExceptionHandler`가 `V2ErrorPolicy`로 v2 핸들러면 **403** + JSON 에러 래퍼(`{code:"HOST_400_1", reason, status:403, success:false, …}`). 같은 경로의 익명 401은 `Accept: …spreadsheetml.sheet`로 불러도 `application/json` 래퍼(실측). FE `requestFile`은 `!res.ok`면 텍스트로 읽어 `ApiError(403, 'HOST_400_1')` — 바꿀 것 없음. 일반 멤버 실측은 사용자 대기. (계약 대조 2026-10-31) 엑셀(GR-6·GI-3) 일반 멤버 거부의 실제 상태·본문 — 403 + JSON 에러인지(blob으로 받는 요청이라 FE가 에러 본문을 읽는지) | D2 |
| 15 | **일부 확인(2026-11-07)**: 로그아웃 삭제 쿠키 `accessToken` · `refreshToken`(접두사 없음) — **`Domain` 없음(host-only) · `Path=/` · `Secure` · `SameSite=Lax` · HttpOnly 없음**, 낡은 쿠키에도 200 + 삭제(#793, 실측). 발급 쿠키는 같은 `CookieHelper.buildCookie`라 같은 속성(추론 — 운영은 `.dudoong.com` · `Strict`). 재발급은 쿠키 없이 403 `AUTH_403_1` · `Set-Cookie` 없음(실측). 로그인 → 만료 → 재발급 실측은 **로그인 세션 없음 — 사용자 대기**. (계약 대조 2026-10-31) 쿠키 흐름 — 로그인 → 만료 → 재발급 → 로그아웃에서 `Set-Cookie`의 `Domain`·`Path`·`SameSite`, 로그아웃이 낡은 쿠키에도 200 + 쿠키 삭제인지(#793) | D2 |
| 16 | **확인(2026-11-07 Api 2.5.8)**: `pnpm check:contract https://staging.dudoong.com/api/v2` — 통과 11 · 실패 0 · 건너뜀 1(GG-3 토큰 없음), 운영(2.5.3)과 차이는 GA-2(운영엔 공지 없음)뿐. 스키마 밖 필드는 둘 다 GP-2 `hostId` · `updatedAt`, GH-3 `members`(모두 api-contract에 있고 화면이 아직 안 쓴다). 스크립트에 주소 인자와 "스키마에 없는 필드" 보고를 더했다. (계약 대조 2026-10-31) `pnpm check:contract`를 스테이징 주소에 대고 돌린다(지금은 운영 공개 GET 기준) | D2 |
| 17 | (ECR 전환 2026-10-31) 첫 `v*` 태그에서 `release.yml`의 승격 경로 — `imagetools inspect --format '{{json .Image}}'`로 `:dev` 라벨을 읽어 태그 커밋(`GITHUB_SHA`)과 맞는지, 주석 달린(annotated) 태그에서도 `GITHUB_SHA`가 커밋인지. 실행 로그의 "태그만 붙인다"/"새로 빌드한다" 줄로 본다. 어긋나면 빌드 경로로 가므로 이미지는 나오지만 스테이징에서 본 이미지가 아니게 된다 | D3 |
