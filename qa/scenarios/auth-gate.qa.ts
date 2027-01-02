import { type MockSession, readSessionFlag, setMockSession } from '../../e2e/support/auth';
import type { ApiCall } from '../../e2e/support/mock-backend';
import { expect, http, HttpResponse, scenario } from '../scenario';

/**
 * 세션 · 401 처리 · 로그인 게이트(plan P4a). 보호 화면은 마이페이지(`/mypage`)로 본다.
 * 근거: plan P4a 완료 기준, tech-decisions §4 인증 표, patterns §5-1, api-contract §1·§9.
 *
 * 범주 검토
 * - 빈 상태: 해당 없음(게이트에는 빈 상태가 없다)
 * - 크롤러: 보호 화면은 (protected)라 서버 조회가 없고, 공개 화면 크롤러 동작은 home.qa.ts가 본다
 * - 익명 사용자별 버튼(♡·선물 수락 → 요청 없이 로그인): 그 버튼을 쓰는 화면이 아직 없어(P5c·P8b) Vitest
 *   (`src/features/shared/auth/session.test.tsx`)로만 확인한다
 * - 로그인·만료·콜백 화면: 여기서는 주소·제목만 본다. 카카오 흐름(콜백 성공·실패, redirect 복귀,
 *   SameSite=Strict, bfcache)은 e2e/auth.spec.ts·auth-bfcache.spec.ts가 보고, 화면 캡처는 login.qa.ts(P4b-V)
 */

// GM-1만 — 셸 벨 GN-2(`/api/v2/me/notifications/unread-count`, P4s-V)는 세지 않는다
const meCalls = (calls: ApiCall[]) => calls.filter((c) => c.path.split('?')[0] === '/api/v2/me');
const refreshCalls = (calls: ApiCall[]) =>
  calls.filter((c) => c.path.startsWith('/api/v1/auth/token/refresh'));
const describeCalls = (calls: ApiCall[]) =>
  calls.map((c) => `${c.from} ${c.method} ${c.path} → ${c.status}`).join(', ') || '(없음)';

scenario(
  'AUTH-1',
  '로그인 상태로 보호 화면에 들어가면 게이트를 지나 화면이 보인다',
  {
    kind: '정상',
    summary:
      '게이트가 GM-1로 세션을 확정한 뒤에 children을 그린다. 서버는 GM-1을 부르지 않고(쿠키로 막지 않는다), 브라우저가 한 번 부른다.',
    basis: ['plan P4a 완료 기준 1·3', 'tech-decisions §4 인증 표 "게이트"', 'tech-decisions §25'],
  },
  async ({ page, mockApi, step, note }) => {
    await setMockSession(page, 'loggedIn');
    await step('보호 화면을 열면 로그인한 사용자 이름이 보인다', async () => {
      await page.goto('/mypage');
      // 모바일 제목은 "프로필 설정"(#912)
      await expect(page.getByRole('heading', { name: /^(마이페이지|프로필 설정)$/ })).toBeVisible();
      await expect(page.getByTestId('profile-name')).toHaveText('두둥이');
      await expect(page).toHaveURL(/\/mypage$/);
    });
    await step(
      'GM-1은 브라우저에서 한 번만, 서버에서는 0번 불린다',
      async () => {
        const calls = meCalls(mockApi.calls());
        await note(`GM-1 호출: ${describeCalls(calls)}`);
        expect(calls.map((c) => `${c.from} ${c.status}`)).toEqual(['browser 200']);
      },
      { capture: false },
    );
  },
);

scenario(
  'AUTH-2',
  '비로그인으로 보호 화면에 들어가면 재발급 없이 /login?redirect= 로 간다',
  {
    kind: '권한',
    summary:
      '세션 표시(dd:session)가 없으면 401에도 재발급을 시도하지 않는다. 게이트는 /login/expired가 아니라 항상 /login으로 보낸다. redirect 값은 같은 출처 상대 경로라 검증을 통과한다.',
    basis: ['plan P4a 완료 기준 1·2·3', 'tech-decisions §4 인증 표', 'patterns §5-1'],
  },
  async ({ page, mockApi, step, note }) => {
    await setMockSession(page, 'anonymous');
    await step('보호 화면을 열면 로그인 화면(자리표시)으로 바뀐다', async () => {
      await page.goto('/mypage');
      await expect(page).toHaveURL(/\/login\?redirect=%2Fmypage$/);
      await expect(page.getByRole('heading', { name: '로그인' })).toBeVisible();
    });
    await step(
      '재발급 요청은 0건, GM-1은 401 한 번뿐이다',
      async () => {
        const calls = mockApi.calls();
        await note(`받은 API 호출: ${describeCalls(calls)}`);
        expect(refreshCalls(calls)).toHaveLength(0);
        expect(meCalls(calls).map((c) => `${c.from} ${c.status}`)).toEqual(['browser 401']);
      },
      { capture: false },
    );
  },
);

scenario(
  'AUTH-3',
  '만료 상태(재발급 성공)로 보호 화면에 들어가면 재발급 뒤 화면이 보인다',
  {
    kind: '정상',
    summary: 'GM-1 401 AUTH_401_1 → 재발급 200(새 쿠키) → GM-1 재시도 200.',
    basis: ['plan P4a 완료 기준 4', 'tech-decisions §4 인증 표', 'api-contract §9 재발급'],
  },
  async ({ page, mockApi, step, note }) => {
    await setMockSession(page, 'expired');
    await step('보호 화면을 열면 잠시 뒤 화면이 보인다(이동 없음)', async () => {
      await page.goto('/mypage');
      await expect(page.getByTestId('profile-name')).toHaveText('두둥이');
      await expect(page).toHaveURL(/\/mypage$/);
    });
    await step(
      'GM-1 401 → 재발급 1회 → GM-1 200 순서',
      async () => {
        const all = mockApi.calls();
        // GM-1과 재발급만 — 셸 벨 GN-2(`/api/v2/me/notifications/unread-count`, P4s-V)는 순서에 넣지 않는다
        const calls = all.filter(
          (c) => c.path.split('?')[0] === '/api/v2/me' || c.path.startsWith('/api/v1/auth'),
        );
        await note(`받은 호출: ${describeCalls(all)}`);
        expect(calls.map((c) => `${c.method} ${c.path.split('?')[0]} ${c.status}`)).toEqual([
          'GET /api/v2/me 401',
          'POST /api/v1/auth/token/refresh 200',
          'GET /api/v2/me 200',
        ]);
        // 셸이 부르는 다른 인증 요청도 재발급 뒤에 나가 401이 GM-1 첫 번 하나뿐이다
        expect(all.filter((c) => c.status === 401)).toHaveLength(1);
      },
      { capture: false },
    );
  },
);

scenario(
  'AUTH-4',
  '만료 상태(재발급 실패)로 보호 화면에 들어가면 /login/expired 로 간다',
  {
    kind: '에러',
    summary:
      '재발급 403 AUTH_403_1 = 세션 상실. 캐시를 비우고 dd:session을 지운 뒤 보호 영역이라 /login/expired?redirect=… 로 하드 이동한다. 토스트·에러 화면은 없다.',
    basis: ['plan P4a 완료 기준 5', 'tech-decisions §4 인증 표 "onSessionLost"', 'patterns §5-1'],
  },
  async ({ page, mockApi, step, note }) => {
    await setMockSession(page, 'expiredRefreshFails');
    await step('보호 화면을 열면 만료 안내(자리표시)로 바뀐다', async () => {
      await page.goto('/mypage');
      await expect(page).toHaveURL(/\/login\/expired\?redirect=%2Fmypage$/);
      await expect(page.getByRole('heading', { name: '로그인이 만료됐어요' })).toBeVisible();
    });
    await step(
      '에러 화면·토스트가 없고 세션 표시가 지워졌다',
      async () => {
        // Next 라우트 안내(__next-route-announcer__)도 role=alert라 글자로 거른다
        await expect(page.getByRole('alert').filter({ hasText: /\S/ })).toHaveCount(0);
        await expect(page.getByText('불러오지 못했어요')).toHaveCount(0);
        expect(await readSessionFlag(page)).toBeNull();
        const calls = mockApi.calls();
        await note(`받은 호출: ${describeCalls(calls)}`);
        expect(refreshCalls(calls).map((c) => c.status)).toEqual([403]);
      },
      { capture: false },
    );
  },
);

let meFailures = 0;
scenario(
  'AUTH-5',
  '보호 화면 첫 진입에서 GM-1이 502면 재시도 화면이 뜨고 이동하지 않는다',
  {
    kind: '에러',
    summary:
      'nginx HTML 502(NON_JSON). 5xx는 한 번 재시도한 뒤 게이트가 children 대신 전체 화면 재시도를 그린다. 세션 표시는 그대로이고 주소도 그대로다. [다시 시도]로 복구한다.',
    basis: ['plan P4a 완료 기준 6', 'tech-decisions §4 인증 표 "게이트"', 'patterns §5'],
    mocks: [
      http.get('*/api/v2/me', () => {
        meFailures += 1;
        // 첫 진입의 두 번(쿼리 재시도 포함)만 실패하고 그 뒤로는 기본 핸들러(로그인)로
        if (meFailures <= 2)
          return new HttpResponse('<html>502 Bad Gateway</html>', { status: 502 });
        return undefined;
      }),
    ],
  },
  async ({ page, step }) => {
    meFailures = 0;
    await setMockSession(page, 'loggedIn');
    await step('보호 화면을 열면 "불러오지 못했어요"와 [다시 시도]가 보인다', async () => {
      await page.goto('/mypage');
      await expect(page.getByRole('alert').filter({ hasText: '불러오지 못했어요' })).toBeVisible();
      // 셸 메뉴도 GM-1 실패면 [다시 시도]를 그린다 — 게이트(alert) 안의 것을 본다
      await expect(
        page.getByRole('alert').getByRole('button', { name: '다시 시도' }),
      ).toBeVisible();
      await expect(page).toHaveURL(/\/mypage$/);
      expect(await readSessionFlag(page)).not.toBeNull();
    });
    await step('[다시 시도]를 누르면 화면이 보인다', async () => {
      await page.getByRole('alert').getByRole('button', { name: '다시 시도' }).click();
      await expect(page.getByTestId('profile-name')).toHaveText('두둥이');
    });
  },
);

/**
 * 공개 화면에서 브라우저가 내는 인증 요청은 셸 헤더의 세션 확인(GM-1)과 그 401 처리뿐이다(P4s-V부터 — 셸이 로그인/아바타를
 * 가른다, tech-decisions §4 "세션 쿼리"·인증 표). 화면 본문의 공개 GET은 쿠키 없이 나가 401·재발급을 만들지 않고, 게이트가 없어
 * 어떤 상태든 주소에 머문다. 상태별로 기대하는 GM-1·재발급 순서(이 밖의 GM-1·재발급은 없다):
 * - 로그인: GM-1 200
 * - 비로그인(`dd:session` 없음): GM-1 401 한 번 — 재발급하지 않는다
 * - 만료(재발급 실패): GM-1 401 → 재발급 403 = 세션 상실 → 공개 화면이라 `location.reload()`로 익명 다시 그리기 → GM-1 401
 */
for (const [id, state, label, expected] of [
  ['AUTH-6a', 'loggedIn', '로그인', ['GET /api/v2/me 200']],
  ['AUTH-6b', 'anonymous', '비로그인', ['GET /api/v2/me 401']],
  [
    'AUTH-6c',
    'expiredRefreshFails',
    '만료',
    ['GET /api/v2/me 401', 'POST /api/v1/auth/token/refresh 403', 'GET /api/v2/me 401'],
  ],
] as [string, MockSession, string, string[]][]) {
  scenario(
    id,
    `${label} 상태에서 공개 화면은 그대로 열리고 인증 요청은 셸의 세션 확인뿐이다`,
    {
      kind: '권한',
      summary:
        '공개 화면에는 게이트가 없고 공개 GET은 쿠키 없이 나간다(credentials omit). 인증 요청은 셸 헤더의 GM-1(과 그 401 처리)뿐이고, 만료 상태도 로그인으로 보내지 않고 같은 주소를 익명으로 다시 그린다.',
      basis: [
        'plan P4a 완료 기준 1·9',
        'api-contract §1 인증',
        'tech-decisions §4 인증 표 "공개 GET"·"onSessionLost"',
        'plan P4s 셸(세션 상태로 헤더가 갈림)',
      ],
      viewports: ['mobile'],
    },
    async ({ page, mockApi, step, note }) => {
      await setMockSession(page, state);
      await step('공연홈을 열면 200으로 열리고 그대로 머문다', async () => {
        const res = await page.goto('/');
        expect(res?.status()).toBe(200);
        // 공연홈 본문(P5a-L 최소 마크업 — 서버가 그린 다가오는 공연 목록)
        await expect(
          page.getByRole('main').getByRole('region', { name: '다가오는 공연' }),
        ).toBeVisible();
        // 셸 헤더가 세션 상태를 확정할 때까지(만료면 reload 뒤 익명 확정까지) 기다린다
        await expect
          .poll(() => meCalls(mockApi.calls()).length)
          .toBe(expected.filter((e) => e.startsWith('GET /api/v2/me ')).length);
        await page.waitForTimeout(300);
        await expect(page).toHaveURL(/\/$/);
      });
      await step(
        '인증 요청은 셸의 GM-1(과 그 401 처리)뿐 — 공개 GET은 401을 받지 않는다',
        async () => {
          const calls = mockApi.calls();
          await note(`받은 호출: ${describeCalls(calls)}`);
          const auth = [...meCalls(calls), ...refreshCalls(calls)].sort(
            (a, b) => calls.indexOf(a) - calls.indexOf(b),
          );
          expect(auth.map((c) => `${c.method} ${c.path.split('?')[0]} ${c.status}`)).toEqual(
            expected,
          );
          // GM-1·재발급 말고는 401이 없다(공개 GET은 쿠키 없이 나간다)
          expect(calls.filter((c) => c.status === 401 && !meCalls([c]).length)).toHaveLength(0);
          // 브라우저가 공연홈 데이터를 다시 부르지 않는다(서버 조회만)
          expect(
            calls.filter((c) => c.path.startsWith('/api/v2/events')).map((c) => c.from),
          ).not.toContain('browser');
        },
        { capture: false },
      );
    },
  );
}

scenario(
  'AUTH-7',
  '한 탭에서 로그아웃하면 다른 탭도 캐시를 비우고 로그인으로 간다',
  {
    kind: '정상',
    summary:
      '같은 브라우저의 두 탭(같은 context의 page 둘). 탭 A의 로그아웃이 dd:session을 지우면 탭 B가 storage 이벤트로 캐시를 비우고, 보호 영역이라 /login?redirect=… 로 하드 이동한다.',
    basis: ['plan P4a 완료 기준 7·10', 'tech-decisions §4 인증 표 "다른 탭"', 'patterns §5-1'],
  },
  async ({ page, step, note, testInfo }) => {
    await setMockSession(page, 'loggedIn');
    const other = await page.context().newPage();
    await step('두 탭에서 보호 화면을 연다', async () => {
      await page.goto('/mypage');
      await other.goto('/mypage');
      await expect(page.getByTestId('profile-name')).toHaveText('두둥이');
      await expect(other.getByTestId('profile-name')).toHaveText('두둥이');
    });
    await step('탭 A에서 로그아웃하면 탭 A는 / 로 간다', async () => {
      // 모바일 로그아웃은 햄버거 메뉴에 있다(#911 · #912)
      if (testInfo.project.name === 'mobile') {
        await page.goto('/');
        await page.getByRole('button', { name: '메뉴 열기' }).click();
      }
      await page
        .getByRole(testInfo.project.name === 'mobile' ? 'dialog' : 'main')
        .getByRole('button', { name: '로그아웃' })
        .click();
      await expect(page).toHaveURL(/127\.0\.0\.1:\d+\/$/);
      expect(await readSessionFlag(page)).toBeNull();
    });
    await step('탭 B는 /login?redirect=%2Fmypage 로 바뀌고 이전 사용자 이름이 없다', async () => {
      await expect(other).toHaveURL(/\/login\?redirect=%2Fmypage$/);
      await expect(other.getByText('두둥이')).toHaveCount(0);
      await note(`탭 B 주소: ${other.url()}`);
    });
    await step(
      '탭 B에서 뒤로 가 보호 화면을 다시 열어도 로그인으로 간다(쿠키가 지워졌다)',
      async () => {
        await other.goto('/mypage');
        await expect(other).toHaveURL(/\/login\?redirect=%2Fmypage$/);
      },
    );
    await other.close();
  },
);

scenario.manual('AUTH-8', '카카오톡 인앱 브라우저에서 Web Locks와 dd:session이 유지된다', {
  kind: '반응형',
  basis: ['plan P4b 완료 기준', 'tech-decisions §4 인증 "카카오톡 인앱 브라우저"'],
  how: '스테이징(P4b D2) 배포 뒤 iOS·Android 카카오톡에서 보호 화면을 열고, 원격 디버깅으로 `"locks" in navigator`와 localStorage의 dd:session이 앱 재시작 뒤에도 남는지 본다. Web Locks가 없으면 대체 경로(탭 안 단일 비행)로 동작한다.',
});

scenario.manual('AUTH-9', '두 탭 동시 만료에서 실제 재발급 뒤 로그인이 유지된다', {
  kind: '정상',
  basis: ['plan P4a 완료 기준 4', 'plan P4b 완료 기준', 'backend-questions B1'],
  how: 'P4b에서 스테이징 백엔드로: 액세스 토큰 수명을 짧게 둔 계정으로 두 탭을 열고 만료 뒤 동시에 조작해, 재발급 요청이 1건이고 두 탭 모두 로그인 상태로 남는지 본다. mock 직렬화는 Vitest(src/api/auth-handlers.test.ts)가 본다.',
});
