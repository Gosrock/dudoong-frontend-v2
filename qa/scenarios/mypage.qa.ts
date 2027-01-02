import type { Page } from '@playwright/test';

import { setMockSession } from '../../e2e/support/auth';
import { MISSING_ORDER_UUID, P9_ORDER } from '../../src/api/__mocks__/fixtures/order';
import { resetMeStore } from '../../src/api/__mocks__/me.handlers';
import { orderHandlers, resetOrderStore } from '../../src/api/__mocks__/order.handlers';
import { MOCK_S3_ORIGIN } from '../../src/api/__mocks__/upload-handlers';
import { userHandlers } from '../../src/api/__mocks__/user.handlers';
import { envelope, expect, http, HttpResponse, scenario } from '../scenario';

/**
 * 마이페이지 · 주문내역 · 주문상세 · 환불 계좌 · 취소 · 호스트 문의 · 관심 호스트 · 아카이빙 · 탈퇴(plan P9 완료 기준 V).
 * 근거는 모두 와이어(GUI `331:*` Ready 아님) — 와이어 수준(DS 토큰·컴포넌트만). 모바일 프로필 설정만 GUI `3002:3529`(#912). 탈퇴 · 취소 시트 · 환불 계좌는 디자인 없음.
 *
 * 범주 검토
 * - 크롤러: 해당 없음 — 모두 보호 화면(브라우저 조회). 비로그인 → 로그인 이동은 e2e `mypage.spec`가 본다
 * - 권한: 화면 안 역할 분기 없음. 남의 주문은 공용 404(MY-16)
 * - 반응형: 기본 두 뷰포트. PC는 가운데 열 + 보이는 제목(와이어 PC `668:5085`·`668:5805`), 시트는 PC에서 가운데 창
 */

const reset = () => {
  resetOrderStore();
  resetMeStore();
};

const detail = (uuid: string) => `/orders/${uuid}`;

const S3_CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'PUT',
  'access-control-allow-headers': 'content-type',
};
const PNG = {
  name: 'me.png',
  mimeType: 'image/png',
  buffer: Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
    'base64',
  ),
};

/** 가짜 S3 PUT과 올린 이미지 GET을 브라우저에서 받는다 */
async function routeImages(page: Page) {
  await page.route(
    (url) =>
      url.href.startsWith(MOCK_S3_ORIGIN) || url.href.startsWith('https://image.mock.dudoong.test'),
    (route) =>
      route.request().method() === 'GET'
        ? route.fulfill({ status: 200, contentType: 'image/png', body: PNG.buffer })
        : route.fulfill({ status: 200, headers: S3_CORS, body: '' }),
  );
}

const dialog = (page: Page) => page.getByRole('dialog').or(page.getByRole('alertdialog'));

/** 열린 시트의 은행 · 예금주 · 계좌번호를 채운다 */
async function fillAccount(page: Page) {
  const d = dialog(page);
  await d.getByRole('combobox', { name: /은행/ }).click();
  await page.getByRole('option', { name: 'KB국민은행' }).click();
  await d.getByRole('textbox', { name: /예금주/ }).fill('두둥이');
  await d.getByRole('textbox', { name: /계좌번호/ }).fill('123-456-7890');
}

// ─── 마이페이지 ───

scenario(
  'MY-1',
  '프로필 사진을 바꾸면 상단 바 아바타도 바뀐다',
  {
    kind: '정상',
    summary: 'PM-3 발급 → S3 PUT → PM-2 → 세션 키 갱신. 상단 바(PC) · 햄버거가 같은 키를 읽는다.',
    basis: ['plan P9 완료 기준 V "프로필 이미지 변경이 헤더·햄버거에 반영"', 'P9-L useProfileEdit'],
    viewports: ['desktop'],
  },
  async ({ page, mockApi, step }) => {
    reset();
    await routeImages(page);
    await setMockSession(page, 'loggedIn');
    await step(
      '마이페이지를 열면 프로필 · 닉네임 칸 · 메뉴 · 로그아웃 · 회원 탈퇴가 보인다',
      async () => {
        await page.goto('/mypage');
        await expect(page.getByTestId('profile-name')).toHaveText('두둥이');
        await expect(page.getByRole('link', { name: '주문내역' }).last()).toBeVisible();
        await expect(page.getByRole('button', { name: '회원 탈퇴' })).toBeVisible();
      },
    );
    await step('연필(사진 고르기)로 PNG를 고르면 프로필과 상단 바 아바타가 새 사진', async () => {
      await page.locator('input[type=file]').setInputFiles(PNG);
      await expect(page.getByRole('img', { name: '프로필 이미지' })).toHaveAttribute(
        'src',
        /image\.mock\.dudoong\.test/,
      );
      const menu = page.getByRole('button', { name: '내 메뉴' });
      await expect(menu.locator('img')).toHaveAttribute('src', /image\.mock\.dudoong\.test/);
      expect(mockApi.calls().some((c) => c.method === 'PATCH' && c.path === '/api/v2/me')).toBe(
        true,
      );
    });
    await step('[기본 이미지로]를 누르면 다시 기본 캐릭터', async () => {
      await page.getByRole('button', { name: '기본 이미지로' }).click();
      await expect(page.getByRole('img', { name: '프로필 이미지' })).not.toHaveAttribute(
        'src',
        /image\.mock/,
      );
    });
  },
);

scenario(
  'MY-2',
  '닉네임을 2~7자로 바꾸고, 짧으면 칸 오류',
  {
    kind: '정상',
    summary: '1자는 요청 없이 칸 오류, 2~7자는 PM-2 후 프로필 이름이 바뀐다.',
    basis: ['plan P9 L 범위 PM-2 닉네임 2~7자', 'P9-L profile.nicknameError'],
  },
  async ({ page, step }) => {
    reset();
    await setMockSession(page, 'loggedIn');
    await page.goto('/mypage');
    const input = page.getByRole('textbox', { name: '닉네임' });
    await step('한 글자로 저장하면 칸 아래 오류', async () => {
      await input.fill('두');
      await page.getByRole('button', { name: '저장' }).click();
      await expect(page.getByText('닉네임은 2~7자로 입력해 주세요')).toBeVisible();
      await expect(page.getByText('1/7')).toBeVisible();
    });
    await step('"새두둥"으로 저장하면 프로필 이름이 바뀐다', async () => {
      await input.fill('새두둥');
      await page.getByRole('button', { name: '저장' }).click();
      await expect(page.getByTestId('profile-name')).toHaveText('새두둥');
      await expect(page.getByText('저장했어요')).toBeVisible();
    });
  },
);

scenario(
  'MY-1M',
  '모바일 프로필 설정 — 카메라로 사진을 바꾸고 [기본 이미지로] 되돌린다, 알림 설정 · 탈퇴가 있다',
  {
    kind: '정상',
    summary:
      '시안은 아바타 · 카메라 · 닉네임 · 아래 [저장]. 바로가기 · 로그아웃은 햄버거에 있어 숨기고, 여기밖에 길이 없는 것만 남긴다.',
    basis: ['GUI 3002:3529 마이페이지_프로필 설정(Design Sync #912)'],
    viewports: ['mobile'],
  },
  async ({ page, step }) => {
    reset();
    await routeImages(page);
    await setMockSession(page, 'loggedIn');
    const photo = page.getByRole('img', { name: '프로필 이미지' });
    await step('[저장]은 화면 아래에 있고 바로가기 · 로그아웃은 없다', async () => {
      await page.goto('/mypage');
      await expect(page.getByRole('button', { name: '저장' })).toBeInViewport();
      await expect(page.getByRole('button', { name: '로그아웃' })).toBeHidden();
      await expect(page.getByRole('navigation', { name: '마이페이지 메뉴' })).toBeHidden();
      await expect(page.getByRole('button', { name: '기본 이미지로' })).toHaveCount(0);
      await expect(page.getByRole('switch', { name: '이벤트·혜택 정보 받기' })).toBeVisible();
      await expect(page.getByRole('button', { name: '회원 탈퇴' })).toBeVisible();
    });
    await step(
      '낮은 화면에서 탭으로 옮겨도 알림 설정 · 탈퇴가 [저장] 뒤에 숨지 않는다',
      async () => {
        const size = page.viewportSize()!;
        await page.setViewportSize({ width: size.width, height: 480 });
        const save = page.getByRole('button', { name: '저장' });
        for (const target of [
          page.getByRole('switch', { name: '이벤트·혜택 정보 받기' }),
          page.getByRole('button', { name: '회원 탈퇴' }),
        ]) {
          await page.evaluate(() => scrollTo(0, 0));
          await target.focus();
          await expect
            .poll(async () => {
              const [t, b] = [(await target.boundingBox())!, (await save.boundingBox())!];
              return t.y + t.height <= b.y;
            })
            .toBe(true);
        }
        await page.setViewportSize(size);
      },
    );
    await step('사진을 고르면 새 사진과 [기본 이미지로]가 보인다', async () => {
      await page.locator('input[type=file]').setInputFiles(PNG);
      await expect(photo).toHaveAttribute('src', /image\.mock\.dudoong\.test/);
      await expect(page.getByRole('button', { name: '기본 이미지로' })).toBeVisible();
    });
    await step('[기본 이미지로]를 누르면 다시 기본 캐릭터', async () => {
      await page.getByRole('button', { name: '기본 이미지로' }).click();
      await expect(photo).not.toHaveAttribute('src', /image\.mock/);
    });
  },
);

scenario(
  'MY-3',
  '탈퇴 확인 팝업 — 마스터 양도가 필요하면 안내가 팝업에 남는다',
  {
    kind: '에러',
    summary:
      '탈퇴 문구에 "보낸 선물 중 아직 받지 않은 선물은 취소돼요". USER_400_6이면 이동 없이 서버 문구 토스트.',
    basis: ['plan P9 V 범위 탈퇴 확인', 'plan P9 완료 기준 L 탈퇴 USER_400_6', 'patterns §24 P9'],
    mocks: userHandlers.masterBlocked,
  },
  async ({ page, step }) => {
    reset();
    await setMockSession(page, 'loggedIn');
    await page.goto('/mypage');
    await step('[회원 탈퇴]를 누르면 확인 팝업 — 보낸 선물 취소 안내', async () => {
      await page.getByRole('button', { name: '회원 탈퇴' }).click();
      await expect(page.getByRole('alertdialog', { name: '두둥을 탈퇴할까요?' })).toContainText(
        '보낸 선물 중 아직 받지 않은 선물은 취소돼요',
      );
    });
    await step('[탈퇴하기]가 USER_400_6이면 서버 문구 토스트', async () => {
      await page.getByRole('button', { name: '탈퇴하기' }).click();
      await expect(page.getByText(/마스터를 양도한 뒤 탈퇴해 주세요/)).toBeVisible();
      await expect(page).toHaveURL(/\/mypage$/);
    });
  },
);

// ─── 주문내역 ───

scenario(
  'MY-4',
  '주문내역 카드 — 상태 칩 · 날짜 · 포스터 · 호스트 · 일자 · 장소 · 티켓 · 금액 표, 정렬, 누르면 주문상세',
  {
    kind: '정상',
    summary:
      'GUI `1047:32381` 2026-12-17 판(#532): 정렬 "최신순 ⌄" → 메뉴 최신순 · 오래된순(O-2 sort=OLDEST — #578). 카드 머리 [상태 칩] 날짜 … 상세내역 ›, 본문 포스터 + 공연 이름 + 호스트 · 일자 · 장소 · 티켓(이름 / n매) · 금액 표(#575). 상태 칩은 tag_v2 round로 승인대기 · 승인완료 · 승인거절 3개만 — 취소 · 환불 주문 카드는 칩 없음, "환불 대기" / "환불 완료" 보조 칩 없음(#381).',
    basis: [
      'plan P9 V 범위 주문내역',
      'GUI 1047:32381 주문내역(Design Sync #532, 2026-12-17)',
      'Frontend #575 주문 공연 정보 · #578 주문내역 정렬(Api 2.5.28)',
      'P9-L order-status',
      'Frontend #381 주문 카드 칩 3개',
    ],
  },
  async ({ page, step }) => {
    reset();
    await setMockSession(page, 'loggedIn');
    await step('주문내역을 열면 "최신순 ⌄"과 주문 카드가 보인다', async () => {
      await page.goto('/orders');
      await expect(page.getByRole('button', { name: '정렬: 최신순' })).toBeVisible();
      await expect(page.getByTestId('order-row').first()).toBeVisible();
    });
    await step(
      '정렬 메뉴에서 오래된순을 고르면 첫 주문이 바뀌고, 최신순으로 되돌린다',
      async () => {
        const first = page.getByTestId('order-row').first().getByRole('link');
        const latest = (await first.getAttribute('href'))!;
        await page.getByRole('button', { name: '정렬: 최신순' }).click();
        const menu = page.getByRole('menu');
        await expect(menu.getByRole('menuitem', { name: '최신순' })).toHaveAttribute(
          'data-selected',
          'true',
        );
        const listed = page.waitForRequest((r) => r.url().includes('sort=OLDEST'));
        await menu.getByRole('menuitem', { name: '오래된순' }).click();
        await listed;
        await expect(first).not.toHaveAttribute('href', latest);
        await page.getByRole('button', { name: '정렬: 오래된순' }).click();
        await page.getByRole('menuitem', { name: '최신순' }).click();
        await expect(first).toHaveAttribute('href', latest);
      },
    );
    const card = (uuid: string) =>
      page.getByTestId('order-row').filter({ has: page.locator(`a[href="/orders/${uuid}"]`) });
    await step(
      '거절된 유료 주문(환불 요청) 카드는 "승인거절" 칩 하나 — "환불대기" 보조 칩 없음',
      async () => {
        const row = card(P9_ORDER.refusedAmount);
        await row.scrollIntoViewIfNeeded();
        await expect(row.getByTestId('order-status')).toHaveText('승인거절');
        await expect(row).not.toContainText('환불대기');
      },
    );
    await step(
      '호스트 취소 · 사용자 취소(환불 요청 · 환불 완료) · 무료 취소 카드는 칩이 없다',
      async () => {
        for (const uuid of [
          P9_ORDER.hostCanceled,
          P9_ORDER.refundRequested,
          P9_ORDER.refundCompleted,
          P9_ORDER.canceledFree,
        ]) {
          const row = card(uuid);
          await expect(row).toBeVisible();
          await expect(row.getByTestId('order-status')).toHaveCount(0);
          await expect(row).not.toContainText(/환불대기|환불요청|환불완료|주문취소완료/);
        }
        await card(P9_ORDER.refundCompleted).scrollIntoViewIfNeeded();
      },
    );
    await step(
      '카드 표 — 호스트 · 일자(공연 시작 · 요일) · 장소 · 티켓(이름 / n매) · 금액, 칩은 날짜 앞',
      async () => {
        const row = card(P9_ORDER.approvedPaid);
        await row.scrollIntoViewIfNeeded();
        await expect(row.getByTestId('order-status')).toHaveText('승인완료');
        // PC(1024~)는 "금액"을 "결제금액"으로 쓴다(`2390:32994` — #552). 숨긴 칸은 빼고 보이는 글자로 비교
        const amountLabel = page.viewportSize()!.width >= 1024 ? '결제금액' : '금액';
        await expect(row.locator('dt')).toHaveText(
          ['호스트', '일자', '장소', '티켓', amountLabel],
          { useInnerText: true },
        );
        await expect(row.locator('dd').first()).toHaveText('고스락');
        await expect(row.locator('dd').nth(2)).toHaveText('홍대 롤링홀');
        await expect(row.locator('dd').nth(1)).toHaveText(/^\d{4}\.\d{2}\.\d{2} .요일$/);
        await expect(row.locator('dd').nth(3)).toHaveText(/ \/ 2매$/);
      },
    );
    await step('승인완료 카드를 누르면 그 주문상세', async () => {
      await page.locator(`a[href="/orders/${P9_ORDER.approvedPaid}"]`).click();
      await expect(page).toHaveURL(detail(P9_ORDER.approvedPaid));
      await expect(page.getByTestId('order-no')).toHaveText('R9000001');
    });
  },
);

scenario(
  'MY-5',
  '주문이 없으면 빈 화면 + [공연 둘러보기]',
  {
    kind: '빈 상태',
    summary: '빈 상태는 와이어에 없다(Tomato 10-24 미해결) — DS EmptyState(Figma 코멘트).',
    basis: ['figma-structure 128:2772 빈 상태 요청', 'design-workflow §7 디자인 없음'],
    mocks: [
      http.get('*/api/v2/me/orders', () =>
        HttpResponse.json(
          envelope.ok({
            content: [],
            page: 0,
            size: 20,
            totalElements: 0,
            totalPages: 0,
            hasNext: false,
          }),
        ),
      ),
    ],
  },
  async ({ page, step }) => {
    await setMockSession(page, 'loggedIn');
    await step('주문내역을 열면 "아직 주문한 공연이 없어요"', async () => {
      await page.goto('/orders');
      await expect(page.getByText('아직 주문한 공연이 없어요')).toBeVisible();
      await expect(page.getByRole('link', { name: '공연 둘러보기' }).last()).toBeVisible();
    });
  },
);

// ─── 주문상세 ───

scenario(
  'MY-6',
  '승인 대기 주문상세 — 티켓번호 미발급, 결제정보 · 금액 · 취소 안내(B18 잠정안)',
  {
    kind: '정상',
    summary:
      '발급 티켓이 없어 티켓번호 "미발급" · 티켓상태 "승인대기"(#713 규칙 🤖)와 옵션 답(lines). 금액은 티켓 · 옵션 · 총액(Q12). 결제방식 한 줄.',
    basis: [
      'GUI 2360:20804 승인거절(#713) — 승인 대기도 같은 규칙',
      'legal-copy A-8 · B18 잠정안',
      'GUI 1175:19046 주문내역 - 상세내역(2026-11-07 Ready)',
    ],
  },
  async ({ page, step }) => {
    reset();
    await setMockSession(page, 'loggedIn');
    await page.goto('/orders');
    const href = await page
      .getByTestId('order-row')
      .filter({ hasText: '50,000원' })
      .filter({ hasText: '승인대기' })
      .first()
      .getByRole('link')
      .getAttribute('href');
    await step(
      '승인 대기 주문을 열면 [주문취소] · 옵션 답 · 결제정보가 보이고 티켓번호는 "미발급"',
      async () => {
        await page.goto(href!);
        await expect(page.getByRole('button', { name: '주문취소' })).toBeVisible();
        const info = page.getByRole('region', { name: '예매정보' });
        await expect(info).toContainText('티켓번호미발급');
        await expect(info).toContainText('티켓상태승인대기');
        await expect(page.getByRole('region', { name: '결제정보', exact: true })).toContainText(
          '계좌이체',
        );
        await expect(page.getByTestId('order-amount')).toHaveText('50,000원');
      },
    );
    await step(
      '옵션 답 — 주관식은 읽기 전용 칸, 예/아니요는 [예][아니요] 버튼(고른 것만 살아 있음 — GUI 1175:19046, #348 B67, 글자는 서버 값 #378)',
      async () => {
        const answer = page.getByRole('textbox', { name: /답$/ }).first();
        await expect(answer).toHaveAttribute('readonly', '');
        // 주관식 답은 연회색 `text/tertiary-label`(디자이너 답 2026-12-26)
        await expect(answer).toHaveCSS('color', 'rgb(184, 183, 179)');
        const yesNo = page.getByRole('radiogroup', { name: '뒤풀이 참석 답' });
        await expect(yesNo).toHaveAttribute('aria-readonly', 'true');
        await expect(yesNo.getByRole('radio', { name: '예' })).toBeChecked();
        // 버튼 글자는 서버 선택지 그대로 "아니요"(#378 — 디자인의 "아니오"로 바꾸지 않는다)
        await expect(yesNo.getByRole('radio', { name: '아니요' })).toBeDisabled();
        await expect(yesNo.getByRole('radio', { name: '아니오' })).toHaveCount(0);
        await expect(page.getByText('옵션 적용', { exact: true })).toBeVisible();
      },
    );
    // 승인 전 취소 안내(⑤-b, 백엔드 #897 확정 문구) — 개정 약관 제27조③ 2026-11-07 시행
    await step('아래 예매취소 안내에 승인 전 취소 문구(⑤-b)가 있다', async () => {
      const notice = page.getByRole('region', { name: '예매취소 안내' });
      await notice.scrollIntoViewIfNeeded();
      await expect(notice).toContainText('두둥티켓(계좌이체): 대금은 호스트 계좌로 직접 입금되며');
      await expect(notice.getByText('아직 호스트가 승인하기 전이에요')).toBeVisible();
    });
    await step(
      '화면 아래 고정 바 — [문의](호스트 문의, 아이콘만) + [주문취소 요청하기](GUI 2360:8752, #529)',
      async () => {
        const cancel = page.getByRole('button', { name: '주문취소 요청하기' });
        const inquiry = page.getByRole('button', { name: '호스트 문의', exact: true });
        await expect(cancel).toBeInViewport();
        await expect(inquiry).toBeInViewport();
        await expect(inquiry).toHaveText('');
        // 모바일: 고정 바 — 맨 위로 올라가도 화면 아래에 그대로.
        // PC(1024~): 바 대신 오른쪽 최종 결제정보 패널 안(GUI `2390:33233`, #553) — 맨 위로 올라가도 화면 안(붙는 열)
        await page.evaluate(() => window.scrollTo(0, 0));
        await expect(cancel).toBeInViewport();
        const viewport = page.viewportSize()!;
        if (viewport.width >= 1024) {
          const panel = page.getByRole('region', { name: '최종 결제정보' });
          await expect(panel.getByRole('button', { name: '주문취소 요청하기' })).toBeVisible();
          await expect(
            panel.getByRole('button', { name: '호스트 문의', exact: true }),
          ).toBeVisible();
        } else {
          const box = await cancel.boundingBox();
          expect(box!.y + box!.height).toBeGreaterThan(viewport.height - 40);
        }
      },
    );
  },
);

scenario(
  'MY-7',
  '유료 취소 — 계좌 칸이 비면 오류, 채우면 환불 요청 + 토스트',
  {
    kind: '정상',
    summary:
      '[주문취소] → A-9 안내 + 환불 계좌 칸 시트. 성공하면 환불요청 상태, 환불 계좌(마스킹)가 생기고 A-11 토스트.',
    basis: ['plan P9 완료 기준 L 유료 취소', 'legal-copy A-9 · A-11', 'patterns §20'],
  },
  async ({ page, step }) => {
    reset();
    await setMockSession(page, 'loggedIn');
    await page.goto(detail(P9_ORDER.approvedPaid));
    await step('[주문취소]를 누르면 "취소하면 입력한 계좌로 호스트가 환불해요" 시트', async () => {
      await page.getByRole('button', { name: '주문취소' }).click();
      await expect(
        dialog(page).getByRole('heading', { name: '취소하면 입력한 계좌로 호스트가 환불해요' }),
      ).toBeVisible();
    });
    await step('칸을 비운 채 [주문 취소하기]를 누르면 칸마다 오류', async () => {
      await page.getByRole('button', { name: '주문 취소하기' }).click();
      await expect(dialog(page).getByText('은행을 골라 주세요')).toBeVisible();
    });
    await step('[호스트 연락처 확인하기]를 누르면 시트 안에 연락처', async () => {
      await page.getByRole('button', { name: '호스트 연락처 확인하기' }).click();
      const icons = dialog(page).getByRole('list', { name: '연락처' });
      await expect(icons.getByRole('button', { name: '연락처 보기 — 전화' })).toBeVisible();
      // 적던 계좌를 잃지 않게 호스트 홈으로 나가는 아이콘은 없다
      await expect(icons.getByRole('link', { name: '호스트 홈' })).toHaveCount(0);
    });
    await step('계좌를 채우고 취소하면 환불요청 · 마스킹 계좌 · 토스트', async () => {
      await fillAccount(page);
      await page.getByRole('button', { name: '주문 취소하기' }).click();
      await expect(
        page.getByText(
          '예매가 취소되었어요. 취소할 때 입력한 환불 계좌로 호스트가 환불합니다. 환불이 늦어지면 호스트에게 연락해 주세요.',
        ),
      ).toBeVisible();
      await expect(page.getByTestId('order-status').first()).toHaveText('환불요청');
      await expect(page.getByTestId('refund-account')).toContainText('7890');
      await expect(page.getByTestId('refund-waiting')).toContainText('아직 환불 전이에요');
      await expect(page.getByRole('button', { name: '주문취소 요청하기' })).toBeDisabled();
    });
  },
);

scenario(
  'MY-8',
  '무료 취소 — 확인 팝업 후 바로 취소',
  {
    kind: '정상',
    summary:
      '무료 주문은 A-10 팝업("예매를 취소할까요?")으로 확인하고 본문 없이 O-4 → 주문취소완료.',
    basis: ['plan P9 완료 기준 L 무료 즉시 취소', 'legal-copy A-10 · A-11'],
  },
  async ({ page, step }) => {
    reset();
    await setMockSession(page, 'loggedIn');
    await page.goto('/orders');
    const href = await page
      .getByTestId('order-row')
      .filter({ hasText: '무료 승인' })
      .filter({ hasText: '승인대기' })
      .first()
      .getByRole('link')
      .getAttribute('href');
    await page.goto(href!);
    await step('[주문취소]를 누르면 "예매를 취소할까요?" 팝업', async () => {
      await page.getByRole('button', { name: '주문취소' }).click();
      await expect(page.getByRole('alertdialog', { name: '예매를 취소할까요?' })).toBeVisible();
    });
    await step('[주문 취소하기]를 누르면 주문취소완료 + 토스트', async () => {
      await page.getByRole('button', { name: '주문 취소하기' }).click();
      await expect(page.getByText('티켓이 정상적으로 취소되었습니다.')).toBeVisible();
      await expect(page.getByTestId('order-status').first()).toHaveText('주문취소완료');
    });
  },
);

scenario(
  'MY-9',
  '거절된 유료 주문 — 계좌 입력 유도 → 입력하면 마스킹 계좌, 유도가 꺼진다',
  {
    kind: '정상',
    summary:
      '`refundAccountRequired`면 유도 문구, [계좌 입력] 시트 → O-5(bankCode) → maskedAccountNumber.',
    basis: [
      'plan P9 완료 기준 L 환불 계좌 유도 · maskedAccountNumber 갱신',
      'P9-L useRefundAccount',
    ],
  },
  async ({ page, step }) => {
    reset();
    await setMockSession(page, 'loggedIn');
    await page.goto(detail(P9_ORDER.refusedAmount));
    await step(
      '거절 사유 박스("결제 금액 오류")와 "환불받을 계좌를 입력해 주세요"가 보인다',
      async () => {
        await expect(page.getByTestId('refuse-reason')).toHaveText('결제 금액 오류');
        await expect(page.getByText('환불받을 계좌를 입력해 주세요')).toBeVisible();
      },
    );
    await step(
      '거절된 주문도 아래 고정 바는 [문의] + 비활성 [주문취소 요청하기](디자이너 답 2053855567), 예매취소 안내는 없음',
      async () => {
        await expect(page.getByRole('button', { name: '주문취소 요청하기' })).toBeDisabled();
        await expect(page.getByRole('button', { name: '호스트 문의', exact: true })).toHaveText('');
        await expect(page.getByRole('region', { name: '예매취소 안내' })).toHaveCount(0);
      },
    );
    await step('[계좌 입력] 시트에서 저장하면 마스킹 계좌가 보이고 유도가 사라진다', async () => {
      await page.getByRole('button', { name: '계좌 입력' }).click();
      await fillAccount(page);
      await dialog(page).getByRole('button', { name: '저장' }).click();
      await expect(page.getByText('환불 계좌를 저장했어요')).toBeVisible();
      await expect(page.getByTestId('refund-account')).toContainText('7890');
      await expect(page.getByText('환불받을 계좌를 입력해 주세요')).toHaveCount(0);
      await expect(page.getByRole('button', { name: '계좌 수정' })).toBeVisible();
    });
  },
);

scenario(
  'MY-10',
  '거절 사유 박스 — 입금 미확인은 유도 없음(되돌린 주문은 유도), 기타는 호스트 사유',
  {
    kind: '정상',
    summary:
      '와이어 거절 3종의 사유 + 설명. 입금 미확인은 입구만 있고 유도가 없다. ETC는 호스트가 쓴 사유만.',
    basis: [
      '와이어 128:2583 · 128:2646 · 128:2709',
      'plan P9 완료 기준 L "입금 미확인 거절은 유도 없음"',
    ],
  },
  async ({ page, mockApi, step }) => {
    reset();
    await setMockSession(page, 'loggedIn');
    await step(
      '입금 미확인 거절 — 사유 설명이 있고, [계좌 입력]은 있지만 유도 문구 대신 "입금하셨다면" 안내(#106 §5)',
      async () => {
        await page.goto(detail(P9_ORDER.refusedDeposit));
        await expect(page.getByTestId('refuse-reason')).toHaveText('입금 미확인');
        await expect(page.getByText('입금 내역을 찾을 수 없습니다.')).toBeVisible();
        await expect(page.getByRole('button', { name: '계좌 입력' })).toBeVisible();
        await expect(page.getByText('환불받을 계좌를 입력해 주세요', { exact: true })).toHaveCount(
          0,
        );
        await expect(page.getByTestId('refund-account-optional')).toContainText(
          '입금하지 않으셨다면 입력하지 않아도 돼요',
        );
      },
    );
    await step(
      '입금이 확인돼 환불 대상으로 되돌린 주문(#789) — "입금 내역을 찾을 수 없습니다" 없이 계좌 입력 유도만',
      async () => {
        mockApi.use(
          ...orderHandlers.detailWith({
            refundStatusChangedAt: '2026.10.20 09:00',
            refundAccountRequired: true,
          }),
        );
        await page.goto(detail(P9_ORDER.refusedDeposit));
        await expect(page.getByTestId('refuse-reason')).toHaveText('입금 미확인');
        await expect(
          page.getByText('환불받을 계좌를 입력해 주세요', { exact: true }),
        ).toBeVisible();
        await expect(page.getByText('입금 내역을 찾을 수 없습니다.')).toHaveCount(0);
        await expect(page.getByTestId('refund-account-optional')).toHaveCount(0);
      },
    );
    await step('기타 거절 — 호스트가 쓴 사유("공연 일정 변경")가 보인다', async () => {
      await page.goto(detail(P9_ORDER.refusedEtc));
      await expect(page.getByTestId('refuse-reason')).toHaveText('공연 일정 변경');
    });
  },
);

scenario(
  'MY-11',
  '선물 대기 티켓이 있는 주문 — [주문취소] 대신 선물 안내, 티켓상태 "선물중" · "선물메모" 줄',
  {
    kind: '정상',
    summary:
      'patterns §20 조건에 맞는 주문만 [주문취소] 자리에 "선물을 먼저 취소하거나 돌려받아 주세요". 선물한 티켓(선물중 · 선물완료)에는 "선물메모" 줄 — 메모가 없으면 "-"(O-3 giftMemo — #348 B67, GUI 2360:20625 · Design Sync #530).',
    basis: [
      'plan P9 완료 기준 L 선물 안내 조건',
      '와이어 498:703',
      'GUI 1175:19358',
      'Frontend #348 B67',
    ],
  },
  async ({ page, step }) => {
    reset();
    await setMockSession(page, 'loggedIn');
    await step('선물 안내가 보이고 [주문취소]는 없다. 티켓상태에 "선물중"', async () => {
      await page.goto(detail(P9_ORDER.giftPending));
      await expect(page.getByTestId('gift-blocks-cancel')).toHaveText(
        '선물을 먼저 취소하거나 돌려받아 주세요',
      );
      await expect(page.getByRole('button', { name: '주문취소', exact: true })).toHaveCount(0);
      await expect(page.getByRole('region', { name: '예매정보' })).toContainText('선물중');
    });
    await step('선물 중인 티켓에 "선물메모" 줄', async () => {
      const info = page.getByRole('region', { name: '예매정보' });
      await expect(info).toContainText('선물메모');
      await expect(info).toContainText('생일 축하해! 같이 보러 가자');
    });
    await step(
      '취소할 수 없어 아래 고정 바는 [문의] + 비활성 [주문취소 요청하기](GUI 2420:5508 — Design Sync #565)',
      async () => {
        const inquiry = page.getByRole('button', { name: '호스트 문의', exact: true });
        await expect(inquiry).toBeInViewport();
        await expect(inquiry).toHaveText('');
        const cancel = page.getByRole('button', { name: '주문취소 요청하기' });
        await expect(cancel).toBeInViewport();
        await expect(cancel).toBeDisabled();
      },
    );
  },
);

scenario(
  'MY-24',
  '예매정보 — 예매번호 · 예매자명 · 승인방식은 한 번만, 티켓은 회색 상자 두 개를 절취선으로',
  {
    kind: '정상',
    summary:
      '주문마다 하나인 세 줄은 제목 바로 아래(#705). 티켓을 펼치면 위 상자(티켓번호 · 티켓상태 · 선물메모)와 아래 상자(옵션)가 점선으로 이어진다. 옵션이 없으면 위 상자만, 발급 티켓이 없는 주문은 티켓번호 "미발급" · 티켓상태 = 주문 상태(#713).',
    basis: [
      'GUI 2360:8336 · 2420:5508 · 2360:20625 · 2360:20804(Design Sync #705)',
      'GUI 2390:33002 · 2404:2427(PC)',
    ],
  },
  async ({ page, mockApi, step }) => {
    reset();
    await setMockSession(page, 'loggedIn');
    const info = page.getByRole('region', { name: '예매정보' });
    const show = async (uuid: string) => {
      await page.goto(detail(uuid));
      await expect(page.getByTestId('order-no')).toBeVisible();
      await info.scrollIntoViewIfNeeded();
    };
    await step('옵션 있는 3장 — 첫 티켓만 펼쳐 있고 상자 둘이 맞닿는다', async () => {
      await show(P9_ORDER.approvedWithOptions);
      const ticketNo = info.getByText('티켓번호', { exact: true });
      await expect(ticketNo).toHaveCount(1);
      await expect(info.getByText('승인완료(선물중)')).toBeVisible();
      await expect(info.getByText('생일 축하해! 같이 보러 가자')).toBeVisible();
    });
    await step(
      '나머지 티켓도 펼치면 같은 구성 — 예매번호 · 예매자명 · 승인방식은 그대로 한 번',
      async () => {
        await info.getByRole('button', { name: /\(2\/3\)/ }).click();
        await info.getByRole('button', { name: /\(3\/3\)/ }).click();
        await expect(info.getByText('티켓번호', { exact: true })).toHaveCount(3);
        for (const label of ['예매번호', '예매자명', '승인방식']) {
          await expect(info.getByText(label, { exact: true })).toHaveCount(1);
        }
      },
    );
    await step('옵션이 없는 티켓은 위 상자 하나만', async () => {
      await show(P9_ORDER.approvedPaid);
      await expect(info.getByText('티켓번호', { exact: true })).toBeVisible();
      await expect(info.getByRole('textbox')).toHaveCount(0);
    });
    await step(
      '승인거절 · 옵션 있음 — 티켓번호 "미발급" · 티켓상태 "승인거절" + 옵션 상자',
      async () => {
        await show(P9_ORDER.refusedWithOptions);
        await expect(info).toContainText('티켓번호미발급');
        await expect(info).toContainText('티켓상태승인거절');
        await expect(info.getByRole('textbox', { name: /답$/ }).first()).toBeVisible();
      },
    );
    await step('승인거절 · 옵션 없음 — 위 상자만', async () => {
      await show(P9_ORDER.refusedDeposit);
      await expect(info.getByRole('button', { name: /\(1매\)/ })).toBeVisible();
      await expect(info).toContainText('티켓번호미발급');
      await expect(info.getByRole('textbox')).toHaveCount(0);
    });
    await step('선물메모를 쓰지 않은 선물은 "-"', async () => {
      mockApi.use(...orderHandlers.giftMemoMissing);
      await show(P9_ORDER.giftPending);
      await expect(info.locator('dl', { hasText: '선물메모' }).locator('dd')).toHaveText('-');
    });
  },
);

scenario(
  'MY-25',
  '주문 요약 — 상태 칩은 모바일 small · PC large, "티켓" 줄은 없음, 긴 공연 이름은 자르지 않는다',
  {
    kind: '반응형',
    summary:
      '모바일은 공연 이름 위에 주문 상태 칩, 표는 호스트 · 일자 · 시간 · 장소. PC도 같고 칩만 large(#722), [목록]은 모바일에만. 공연 이름은 두 줄이 넘어도 전부 보이고 좌우로 넘치지 않는다.',
    basis: [
      'GUI 2360:8336 · 2360:20804 · 2360:20625 · 2420:5508(#713 · #715~#717)',
      'GUI 2615:3193 제목 2줄(#714)',
      'GUI 2390:33002 · 2404:2427(PC — #722 · #727)',
    ],
  },
  async ({ page, mockApi, step }) => {
    reset();
    await setMockSession(page, 'loggedIn');
    const mobile = page.viewportSize()!.width < 1024;
    const summary = page.getByRole('region', { name: '공연', exact: true });
    await step('승인거절 주문 — 칩과 표 줄', async () => {
      await page.goto(detail(P9_ORDER.refusedDeposit));
      await expect(summary.getByText('호스트', { exact: true })).toBeVisible();
      const chip = summary.getByTestId('order-status').locator('> span').first();
      await expect(chip).toHaveCSS('height', mobile ? '22px' : '25px');
      await expect(summary.getByText('티켓', { exact: true })).toHaveCount(0);
      await expect(page.getByRole('main').getByRole('link', { name: '목록' })).toHaveCount(
        mobile ? 1 : 0,
      );
    });
    await step(
      '삭제된 공연 — PC는 빈 표를 그리지 않고, 티켓 이름 · 매수는 예매정보에',
      async () => {
        await page.goto(detail(P9_ORDER.deletedEvent));
        await expect(summary.getByTestId('event-removed')).toBeVisible();
        if (!mobile) await expect(summary.locator('dl')).toHaveCount(0);
        await expect(
          page
            .getByRole('region', { name: '예매정보' })
            .getByRole('button', { name: /스탠딩.*1\/1/ }),
        ).toBeVisible();
      },
    );
    for (const name of [
      '제 29회 고스락 정기공연 제목이 긴 25자의 예시를 보여주마',
      '가나다라마바사아자차카타파하가나다라마바사아자차카',
    ]) {
      await step(`긴 공연 이름 — "${name.slice(0, 8)}…"`, async () => {
        mockApi.use(...orderHandlers.detailWith({}, name));
        await page.goto(detail(P9_ORDER.approvedPaid));
        const title = summary.getByText(name, { exact: true });
        await expect(title).toBeVisible();
        expect(
          await title.evaluate(
            (el) => el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth,
          ),
        ).toBe(true);
      });
    }
  },
);

scenario(
  'MY-12',
  '[호스트 문의]를 누르면 연락처 시트 — GP-3을 쿠키와 함께 한 번',
  {
    kind: '정상',
    summary: '시트를 열 때 브라우저가 GP-3(viewer)을 한 번 읽어 원문 연락처를 보인다.',
    basis: ['plan P9 완료 기준 V "호스트 문의 시트에 연락처가 표시됨"', 'patterns §20'],
  },
  async ({ page, mockApi, step }) => {
    reset();
    await setMockSession(page, 'loggedIn');
    await page.goto(detail(P9_ORDER.approvedPaid));
    await expect(page.getByTestId('order-no')).toBeVisible();
    await step(
      '[호스트 문의]를 누르면 공연 상세와 같은 시트 — 호스트 이름 · 아이콘 줄 · 호스트 홈, 전화는 팝업에 원문',
      async () => {
        await page.getByRole('button', { name: '호스트 문의', exact: true }).click();
        const sheet = page.getByRole('dialog', { name: '호스트 연락처' });
        await expect(sheet.getByText('고스락', { exact: true })).toBeVisible();
        await expect(sheet.getByRole('link', { name: '호스트 홈' })).toBeVisible();
        await sheet.getByRole('button', { name: '연락처 보기 — 전화' }).click();
        await expect(page.getByText('010-1234-5678')).toBeVisible();
        const reads = mockApi
          .calls()
          .filter((c) => c.path.split('?')[0] === '/api/v2/events/101' && c.from === 'browser');
        expect(reads).toHaveLength(1);
      },
    );
  },
);

scenario(
  'MY-13',
  '취소 에러 — 공연이 이미 시작됐으면 시트를 닫고 토스트 + 다시 읽기',
  {
    kind: '에러',
    summary: 'patterns §24 P9 — Order_400_5 등은 O-3을 다시 읽고 시트를 닫은 뒤 서버 문구 토스트.',
    basis: ['patterns §24 P9', 'order-errors.ts CANCEL_STALE_CODES'],
    mocks: orderHandlers.cancelFails('Event_400_5'),
  },
  async ({ page, step }) => {
    reset();
    await setMockSession(page, 'loggedIn');
    await page.goto(detail(P9_ORDER.approvedPaid));
    await step('계좌를 채우고 취소하면 시트가 닫히고 서버 문구 토스트', async () => {
      await page.getByRole('button', { name: '주문취소' }).click();
      await fillAccount(page);
      await page.getByRole('button', { name: '주문 취소하기' }).click();
      await expect(page.getByText('지금은 이용할 수 없는 공연이에요.')).toBeVisible();
      await expect(dialog(page)).toHaveCount(0);
    });
  },
);

scenario(
  'MY-16',
  '남의(없는) 주문 주소면 공용 404',
  {
    kind: '에러',
    summary: 'G11/O-3 404 → "주문을 찾을 수 없어요" + [주문내역].',
    basis: ['plan P9 완료 기준 L 남의 주문 404', 'patterns §11'],
  },
  async ({ page, step }) => {
    reset();
    await setMockSession(page, 'loggedIn');
    await step('없는 주문 주소를 열면 "주문을 찾을 수 없어요"', async () => {
      await page.goto(detail(MISSING_ORDER_UUID));
      await expect(page.getByText('주문을 찾을 수 없어요')).toBeVisible();
    });
  },
);

scenario(
  'MY-17',
  '삭제된 공연의 주문 — 공연 정보 없이, 취소 · 문의 입구 없음',
  {
    kind: '빈 상태',
    summary: '`event: null`이면 "삭제된 공연", [주문취소] · [호스트 문의] 없음.',
    basis: ['plan P9 완료 기준 L 삭제된 공연', 'api-contract §6 #789'],
  },
  async ({ page, step }) => {
    reset();
    await setMockSession(page, 'loggedIn');
    await step('삭제된 공연 주문을 열면 공연 정보 대신 "삭제된 공연"', async () => {
      await page.goto(detail(P9_ORDER.deletedEvent));
      await expect(page.getByTestId('event-removed')).toBeVisible();
      await expect(page.getByRole('button', { name: '주문취소' })).toHaveCount(0);
      await expect(page.getByRole('button', { name: '호스트 문의', exact: true })).toHaveCount(0);
    });
  },
);

// ─── 관심 호스트 · 아카이빙 ───

scenario(
  'MY-14',
  '관심 호스트 — 정렬 메뉴(공연임박순 · 최근저장순 · 이름순) · 배지(D-n · D-DAY · 공연종료), 호스트 영역은 호스트 홈, ♥를 누르면 목록에서 빠진다',
  {
    kind: '정상',
    summary:
      'GUI `1175:20346`(Design Sync #371 · #533) · 펼친 메뉴 `2369:1149`(#534) — 위 오른쪽 [공연임박순 ⌄] → 메뉴(열리면 ⌃) 공연임박순(LATEST_EVENT) · 최근저장순(FOLLOWED) · 이름순(NAME — #581)(와이어 때 상태 필터는 GUI에 없어 뺐다, 디자인 Q180). 공연임박순 — 다가오는 공연의 시작이 가까운 호스트부터, 없는 호스트는 뒤. 배지는 tag_v2 round(예정 violet · 공연종료 grey). 행(아바타 · 이름 · 대표 공연 · 배지)은 호스트 홈 링크 하나, ♥ 해제는 PH-13 DELETE.',
    basis: [
      'GUI 1175:20346 관심호스트(#371 · #533 정렬명)',
      'GUI 2369:1149 관심호스트 - 정렬 메뉴 펼침(#534)',
      'P9-L representativeBadge',
      'Frontend #348 B68',
    ],
  },
  async ({ page, mockApi, step }) => {
    reset();
    await setMockSession(page, 'loggedIn');
    await page.goto('/mypage/following');
    await step('정렬 [공연임박순 ⌄]과 호스트 행이 보이고, 필터는 없다', async () => {
      await expect(page.getByRole('button', { name: '정렬: 공연임박순' })).toBeVisible();
      await expect(page.getByTestId('following-host').first()).toBeVisible();
      await expect(page.getByRole('combobox', { name: '관심 호스트 필터' })).toHaveCount(0);
    });
    // 하위 화면 머리(← 제목)는 모바일에만 있다 — PC는 상단 바
    if (page.viewportSize()!.width < 1024) {
      await step('머리 제목은 붙여 쓴 "관심호스트"(Ready 1175:20346)', async () => {
        await expect(
          page.getByRole('banner').getByText('관심호스트', { exact: true }),
        ).toBeVisible();
      });
    }
    await step(
      '예정 공연은 D-n, 당일은 "D-DAY"(Ready 1175:21309), 지난 공연은 "공연종료" 배지 — 배지는 모두 같은 폭 62(Ready 1175:21264), PC는 large 61(2405:2452 #724)',
      async () => {
        const rows = page.getByTestId('following-host');
        await expect(rows.filter({ hasText: /D-\d+/ }).first()).toBeVisible();
        await expect(rows.getByText('D-DAY', { exact: true })).toBeVisible();
        await expect(rows.filter({ hasText: '공연종료' }).first()).toBeVisible();
        const widths = await rows.evaluateAll((els) =>
          els.map((el) => {
            const badge = [...el.querySelectorAll('a span')].find((s) =>
              /^(D-\d+|D-DAY|공연종료|공연 중)$/.test(s.textContent ?? ''),
            );
            return badge ? Math.round(badge.getBoundingClientRect().width) : null;
          }),
        );
        const badgeWidth = page.viewportSize()!.width < 1024 ? 62 : 61;
        expect(widths.filter((w) => w !== null).every((w) => w === badgeWidth)).toBe(true);
      },
    );
    await step('sort=LATEST_EVENT로 읽고, 가장 가까운 공연부터(D-DAY · D-7)', async () => {
      const call = mockApi.calls().find((c) => c.path.startsWith('/api/v2/me/following-hosts?'));
      expect(new URL(call!.path, 'http://x').searchParams.get('sort')).toBe('LATEST_EVENT');
      await expect(page.getByTestId('following-host').first()).toContainText('D-DAY');
      await expect(page.getByTestId('following-host').nth(1)).toContainText('D-7');
    });
    await step('호스트 행은 링크 하나 — 호스트 홈으로 간다(#371)', async () => {
      const first = page.getByTestId('following-host').first();
      await expect(first.getByRole('link')).toHaveCount(1);
      await expect(first.getByRole('link')).toHaveAttribute('href', /^\/hosts\/\d+$/);
    });
    await step(
      '정렬을 열면 세 줄(공연임박순 ✓ · 최근저장순 · 이름순 — #581), "최근저장순"을 고르면 sort=FOLLOWED로 다시 읽는다',
      async () => {
        await page.getByRole('button', { name: '정렬: 공연임박순' }).click();
        const menu = page.getByRole('menu');
        await expect(menu.getByRole('menuitem')).toHaveText(['공연임박순', '최근저장순', '이름순']);
        await expect(menu.getByRole('menuitem', { name: '공연임박순' })).toHaveAttribute(
          'data-selected',
          'true',
        );
        await menu.getByRole('menuitem', { name: '최근저장순' }).click();
        await expect(page.getByRole('button', { name: '정렬: 최근저장순' })).toBeVisible();
        await expect
          .poll(() =>
            mockApi
              .calls()
              .filter((c) => c.path.startsWith('/api/v2/me/following-hosts?'))
              .map((c) => new URL(c.path, 'http://x').searchParams.get('sort')),
          )
          .toContain(null);
      },
    );
    await step('"이름순"을 고르면 sort=NAME — 한글 이름순', async () => {
      await page.getByRole('button', { name: '정렬: 최근저장순' }).click();
      await page.getByRole('menuitem', { name: '이름순' }).click();
      await expect(page.getByRole('button', { name: '정렬: 이름순' })).toBeVisible();
      await expect(page.getByTestId('following-host').first()).toContainText('밴드 파도');
      await expect(page.getByTestId('following-host').nth(1)).toContainText('새벽세시');
    });
    await step('첫 호스트의 ♥를 누르면 목록에서 빠진다', async () => {
      const first = page.getByTestId('following-host').first();
      const name = (await first.getByRole('link').innerText()).split('\n')[0]!.trim();
      await first.getByRole('button', { name: /관심 해제/ }).click();
      await expect(page.getByTestId('following-host').filter({ hasText: name })).toHaveCount(0);
    });
  },
);

scenario(
  'MY-15',
  '아카이빙 — 연도 탭과 포스터, 선물로만 입장한 공연은 누를 수 없다',
  {
    kind: '정상',
    summary: '전체 + 서버 years 탭. orderUuid가 있으면 주문상세 링크, null이면 링크 없음.',
    basis: ['plan P9 완료 기준 L 아카이빙 orderUuid=null', '와이어 503:16328 · 671:6692'],
  },
  async ({ page, step }) => {
    reset();
    await setMockSession(page, 'loggedIn');
    await page.goto('/mypage/archive');
    await step(
      '전체 탭에 관람한 공연 포스터가 보이고, 선물로만 본 "여름밤 재즈"는 링크가 없다',
      async () => {
        await expect(page.getByRole('tab', { name: '전체' })).toHaveAttribute(
          'aria-selected',
          'true',
        );
        const jazz = page.getByTestId('archive-event').filter({ hasText: '여름밤 재즈' });
        await expect(jazz.getByRole('link')).toHaveCount(0);
      },
    );
    await step('2025년 탭을 누르면 그해 공연만', async () => {
      await page.getByRole('tab', { name: '2025년' }).click();
      await expect(
        page.getByTestId('archive-event').filter({ hasText: '여름밤 재즈' }),
      ).toHaveCount(0);
      await expect(page.getByTestId('archive-event').first()).toContainText('2025.');
    });
  },
);

scenario(
  'MY-20',
  '아카이빙 — 포스터를 누르면 크게 보기 + [이미지 저장]',
  {
    kind: '정상',
    summary:
      '포스터(CD 이미지)를 누르면 공연 이름 제목의 오버레이(모바일 시트 · PC 모달)에 포스터를 크게 보이고 [이미지 저장]으로 내려받는다. 디자인 없음(Q207).',
    basis: [
      '와이어 503:16328 Tomato 10-24 "이미지 크게 보이고 이미지 다운로드"',
      'design-requests Q207',
    ],
  },
  async ({ page, step }) => {
    reset();
    await routeImages(page);
    await setMockSession(page, 'loggedIn');
    await page.goto('/mypage/archive');
    await step('포스터를 누르면 크게 보기가 열린다', async () => {
      await page.getByRole('button', { name: '고스락 제36회 정기공연 포스터 크게 보기' }).click();
      const viewer = dialog(page);
      await expect(
        viewer.getByRole('img', { name: '고스락 제36회 정기공연 포스터' }),
      ).toBeVisible();
      await expect(viewer.getByRole('button', { name: '이미지 저장' })).toBeVisible();
    });
  },
);

// ─── 알림 설정(마케팅 수신 — legal-copy B-6 · B-7, v1-additions E-1, 디자인 없음 Q153) ───

scenario(
  'MY-18',
  '알림 설정 — 켜고 끄면 처리 결과 토스트(전송자 · 일자 · 처리 내용)',
  {
    kind: '정상',
    summary:
      '처리방침 10장① 언제든 철회 · 정보통신망법 제50조⑧ 처리 결과 통지. PM-2 `{marketingAgree}` 값 지정, 성공 응답으로 토글이 바뀐다.',
    basis: [
      'legal-copy B-6 · B-7',
      'v1-additions E-1',
      'plan P9 마케팅 수신 설정',
      'design-requests Q153',
    ],
  },
  async ({ page, step }) => {
    reset();
    await setMockSession(page, 'loggedIn');
    await page.goto('/mypage');
    const toggle = page.getByRole('switch', { name: '이벤트·혜택 정보 받기' });
    await step('"알림 설정" — 꺼진 토글 · 거래 안내는 설정과 무관하다는 줄', async () => {
      await toggle.scrollIntoViewIfNeeded();
      await expect(toggle).not.toBeChecked();
      await expect(
        page.getByText('예매·취소·환불 안내는 설정과 관계없이 보내드려요.'),
      ).toBeVisible();
    });
    await step('켜면 "마케팅 정보 수신에 동의했어요 (YYYY.MM.DD, 두둥)"', async () => {
      await toggle.click();
      await expect(
        page.getByText(/마케팅 정보 수신에 동의했어요 \(\d{4}\.\d{2}\.\d{2}, 두둥\)/),
      ).toBeVisible();
      await expect(toggle).toBeChecked();
    });
    await step('끄면 "마케팅 정보 수신을 거부했어요 (…)"', async () => {
      await toggle.click();
      await expect(
        page.getByText(/마케팅 정보 수신을 거부했어요 \(\d{4}\.\d{2}\.\d{2}, 두둥\)/),
      ).toBeVisible();
      await expect(toggle).not.toBeChecked();
    });
  },
);

scenario(
  'MY-19',
  '알림 설정 — 바꾸지 못하면 실패 문구, 토글은 원래 값',
  {
    kind: '에러',
    summary:
      'PM-2 5xx → "설정을 바꾸지 못했어요. 잠시 후 다시 시도해주세요." 낙관 갱신이 없어 토글은 꺼진 그대로.',
    basis: ['legal-copy B-7', 'v1-additions E-1'],
  },
  async ({ page, mockApi, step }) => {
    reset();
    await setMockSession(page, 'loggedIn');
    mockApi.use(
      http.patch('*/api/v2/me', () =>
        HttpResponse.json(envelope.error(500, 'GLOBAL_500_1', '서버 오류'), { status: 500 }),
      ),
    );
    await page.goto('/mypage');
    const toggle = page.getByRole('switch', { name: '이벤트·혜택 정보 받기' });
    await step('토글을 누르면 실패 문구, 토글은 꺼진 그대로', async () => {
      await toggle.scrollIntoViewIfNeeded();
      await toggle.click();
      await expect(
        page.getByText('설정을 바꾸지 못했어요. 잠시 후 다시 시도해주세요.'),
      ).toBeVisible();
      await expect(toggle).not.toBeChecked();
    });
  },
);

// ─── PC(2026-12-20 Design Sync #552~#555 · #557) ───

/** 카드 두 장의 위치 · 테두리 — 같은 줄에 나란히(2열), 모서리 16 */
async function twoColumns(page: Page, testId: string) {
  const cards = page.getByTestId(testId);
  const a = await cards.nth(0).boundingBox();
  const b = await cards.nth(1).boundingBox();
  expect(a && b).toBeTruthy();
  expect(Math.round(a!.y)).toBe(Math.round(b!.y));
  expect(b!.x).toBeGreaterThan(a!.x + a!.width);
  const radius = await cards.nth(0).evaluate((el) => getComputedStyle(el).borderTopLeftRadius);
  expect(radius).toBe('16px');
  return { a: a!, b: b! };
}

for (const width of [1440, 1024]) {
  scenario(
    `MY-21-${width}`,
    `PC ${width} 주문내역 — 제목 24 · 정렬 오른쪽 · 카드 2열(테두리 · 모서리 16)`,
    {
      kind: '반응형',
      summary:
        '[WEB] 주문내역(#552 1440 · #555 1024): 본문 좌우 40(1024) · 80(1440), 최대 1280. 카드 2열 사이 24, 안쪽 24, 포스터 133 · 표 글자 16(이름 700 · 값 500), "금액" → "결제금액". 맨 위로가 있다.',
      basis: [
        width === 1440
          ? 'GUI 2390:5365 [WEB] 주문내역(#552)'
          : 'GUI 2404:2256 [WEB] 주문내역 (1024)(#555)',
      ],
      viewports: ['desktop'],
    },
    async ({ page, step }) => {
      reset();
      await setMockSession(page, 'loggedIn');
      await page.setViewportSize({ width, height: 900 });
      await step('카드 두 장이 한 줄에 나란히 — 본문 좌우 여백 · 포스터 133', async () => {
        await page.goto('/orders');
        await expect(page.getByRole('heading', { name: '주문내역', level: 1 })).toBeVisible();
        const { a, b } = await twoColumns(page, 'order-row');
        const margin = width >= 1440 ? 80 : 40;
        expect(Math.round(a.x)).toBe(margin);
        expect(Math.round(b.x + b.width)).toBe(width - margin);
        const title = await page
          .getByRole('heading', { name: '주문내역', level: 1 })
          .evaluate((el) => getComputedStyle(el).fontSize);
        expect(title).toBe('24px');
        await expect(page.getByTestId('order-row').nth(1).getByText('결제금액')).toBeVisible();
        // 맨 위로(PC 프레임에만) — 화면 절반을 내린 뒤에만 보이는 공용 버튼이라 있는지만 본다
        await expect(
          page.getByRole('button', { name: '맨 위로', includeHidden: true }),
        ).toHaveCount(1);
      });
    },
  );

  scenario(
    `MY-22-${width}`,
    `PC ${width} 주문상세 — 두 열: 왼쪽 주문 · 예매 · 결제정보 | 오른쪽 최종 결제정보(+ 문의 · 주문취소) · 예매취소 안내`,
    {
      kind: '반응형',
      summary:
        '[WEB] 주문내역 - 상세내역(#553 1440 · #554 1024): 첫 줄 "주문일시", 요약 포스터 193 · 공연 이름 28 · 호스트(호스트홈으로) · 일자 · 시간(끝 · 진행 시간) · 장소(지도보기) 표(#575, "티켓" 줄은 #722에서 빠짐). 오른쪽 최종 결제정보 패널 안에 [문의] [주문취소 요청하기], 아래 회색 예매취소 안내 패널(제목 20 · 두 줄 31.5씩 — #722). 모바일 하단 고정 바는 없다.',
      basis: [
        width === 1440
          ? 'GUI 2390:33002 [WEB] 주문내역 - 상세내역(#553 · #722)'
          : 'GUI 2404:2427 [WEB] 주문내역 - 상세내역 (1024)(#554 · #727)',
      ],
      viewports: ['desktop'],
    },
    async ({ page, step }) => {
      reset();
      await setMockSession(page, 'loggedIn');
      await page.setViewportSize({ width, height: 1200 });
      await step('두 열 — 오른쪽 패널에 금액과 버튼, 그 아래 예매취소 안내', async () => {
        await page.goto(detail(P9_ORDER.approvedPaid));
        await expect(page.getByText('주문일시')).toBeVisible();
        const panel = page.getByRole('region', { name: '최종 결제정보' });
        await expect(panel.getByRole('heading', { name: '최종 결제정보' })).toBeVisible();
        await expect(panel.getByTestId('order-amount')).toBeVisible();
        await expect(panel.getByRole('button', { name: '주문취소 요청하기' })).toBeVisible();
        await expect(panel.getByRole('button', { name: '호스트 문의' })).toBeVisible();
        const notice = page.getByRole('region', { name: '예매취소 안내' });
        await expect(notice).toBeVisible();
        const p = await panel.boundingBox();
        const n = await notice.boundingBox();
        expect(n!.y).toBeGreaterThan(p!.y + p!.height);
        await expect(notice.getByRole('heading', { name: '예매취소 안내' })).toHaveCSS(
          'font-size',
          '20px',
        );
        await expect(notice.locator('dl').first()).toHaveCSS('height', '31.5px');
        const summary = await page.getByRole('region', { name: '공연' }).boundingBox();
        expect(summary!.x + summary!.width).toBeLessThan(p!.x);
        const info = page.getByRole('region', { name: '공연' });
        await expect(info.locator('dt')).toHaveText(['호스트', '일자', '시간', '장소']); // "티켓" 줄은 #722에서 빠짐
        // 일자는 모바일 · PC 모두 "토요일" 꼴(디자이너 답 2026-12-26)
        await expect(info.locator('dd').nth(1)).toHaveText(
          /^\d{4}\.\d\d\.\d\d [일월화수목금토]요일$/,
        );
        await expect(info.locator('dd').nth(2)).toHaveText(/^\d\d:\d\d ~ \d\d:\d\d \(\d+분\)$/);
        await expect(info.getByRole('link', { name: '호스트홈으로' })).toHaveAttribute(
          'href',
          '/hosts/11',
        );
        await expect(info.getByRole('link', { name: '홍대 롤링홀 지도보기' })).toHaveAttribute(
          'href',
          /^https:\/\/map\.kakao\.com\/link\/map\//,
        );
      });
      await step('[주문취소 요청하기]를 누르면 취소 창이 열린다', async () => {
        await page
          .getByRole('region', { name: '최종 결제정보' })
          .getByRole('button', { name: '주문취소 요청하기' })
          .click();
        await expect(dialog(page)).toBeVisible();
      });
    },
  );
}

scenario(
  'MY-23',
  'PC 관심호스트 — 카드 2열, 카드를 누르면 호스트 홈',
  {
    kind: '반응형',
    summary:
      '[WEB] 관심호스트(#557 1440): 제목 "관심호스트" 24 · 정렬 오른쪽 · 카드 2열(안쪽 24 · 테두리 · 모서리 16), 카드 = 호스트 홈 링크, ♥는 관심 해제 그대로.',
    basis: ['GUI 2405:2157 [WEB] 관심호스트(#557 — "카드 선택시 호스트 홈으로 이동")'],
    viewports: ['desktop'],
  },
  async ({ page, step }) => {
    reset();
    await setMockSession(page, 'loggedIn');
    await page.setViewportSize({ width: 1440, height: 900 });
    await step('카드 두 장이 한 줄에 나란히', async () => {
      await page.goto('/mypage/following');
      await expect(page.getByRole('heading', { name: '관심호스트', level: 1 })).toBeVisible();
      await twoColumns(page, 'following-host');
    });
    await step('카드를 누르면 호스트 홈', async () => {
      await page.getByTestId('following-host').first().getByRole('link').click();
      await expect(page).toHaveURL(/\/hosts\//);
    });
  },
);
