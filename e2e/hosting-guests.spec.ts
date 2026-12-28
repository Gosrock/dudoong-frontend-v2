import type { Page } from '@playwright/test';

import { resetTicketStore as resetMyTicketStore } from '@/api/__mocks__/fixtures/my-ticket';
import { CHECKOUT_TICKET } from '@/api/__mocks__/fixtures/order';
import { GUEST_ORDER, setBuyerInfoExpiredScenario } from '@/api/__mocks__/guest-store';
import { resetHostMockState } from '@/api/__mocks__/host.handlers';
import { actAsRole } from '@/api/__mocks__/host-store';
import { resetHostingStore } from '@/api/__mocks__/hosting.handlers';
import { resetOrderStore } from '@/api/__mocks__/order.handlers';
import { checkoutHref } from '@/features/audience/checkout/model/checkout-params';

import { setMockSession } from './support/auth';
import { expect, test } from './support/fixtures';

/**
 * P13a-L 라우트 로직 — 예매자 관리(`/hosting/events/[eventId]/guests`)의 `?tab=`·`?order=` 주소 상태(patterns §6)와 뒤로가기,
 * 일반 멤버 화면, 엑셀, 등록 후 대시보드, 그리고 크리티컬 패스(체크아웃 → 주문 → 호스트 승인 → 티켓탭). 호스팅 센터라 조회는
 * 브라우저에서만 한다. P13a-V 마크업(표 행 = 버튼, 상세 = 오버레이)으로 주소·상태 글자·요청을 본다. mock 저장소는 테스트마다 되돌린다.
 */
const resetStores = () => {
  resetHostMockState();
  resetHostingStore();
  resetOrderStore();
  resetMyTicketStore();
};
test.beforeEach(resetStores);
test.afterEach(resetStores);

const GUESTS = '/hosting/events/101/guests';
const detail = (page: Page) =>
  page.getByRole('dialog').filter({ has: page.getByTestId('order-detail') });
const row = (page: Page, orderNoOrName: string) =>
  page.getByTestId('order-row').filter({ hasText: orderNoOrName });

test.describe('?tab= · ?order= 주소 상태', () => {
  test('탭은 주소에 남아 새로고침해도 유지된다(기본 주문 탭은 주소에 없음)', async ({ page }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto(GUESTS);
    await expect(page.getByRole('tab', { name: '주문' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByTestId('order-row')).toHaveCount(10);
    await page.getByRole('tab', { name: '환불' }).click();
    await expect(page).toHaveURL(`${GUESTS}?tab=refunds`);
    await expect(page.getByTestId('refund-row')).toHaveCount(4);
    await page.reload();
    await expect(page.getByRole('tab', { name: '환불' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByTestId('refund-row')).toHaveCount(4);
    await page.getByRole('tab', { name: '발급된 티켓' }).click();
    await expect(page).toHaveURL(`${GUESTS}?tab=tickets`);
    await expect(page.getByTestId('ticket-row')).toHaveCount(3);
  });

  test('?order=로 들어오면(호스트 알림 진입) 주문 상세가 열린 상태 — 닫으면 order만 지우고 뒤로가기는 들어오기 전 화면으로', async ({
    page,
  }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting/events/101/dashboard');
    await page.goto(`${GUESTS}?tab=orders&order=${GUEST_ORDER.pendingTransfer}`);
    await expect(detail(page).getByTestId('detail-status')).toHaveText('승인 대기');
    await detail(page).getByRole('button', { name: '닫기' }).click();
    await expect(page).toHaveURL(`${GUESTS}?tab=orders`);
    await expect(detail(page)).toHaveCount(0);
    await page.goBack();
    await expect(page).toHaveURL('/hosting/events/101/dashboard');
  });

  test('목록에서 열면 뒤로가기는 상세만 닫는다 — 닫기로 닫은 뒤 뒤로가기가 헛돌지 않는다', async ({
    page,
  }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting/events/101/dashboard');
    await page.goto(GUESTS);
    await row(page, '김민수').first().click();
    await expect(page).toHaveURL(new RegExp(`${GUESTS}\\?order=guest-order-101-`));
    await expect(detail(page)).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(GUESTS);
    await expect(detail(page)).toHaveCount(0);
    await expect(page.getByTestId('order-row')).toHaveCount(10);

    await row(page, '김민수').first().click();
    await expect(detail(page)).toBeVisible();
    await detail(page).getByRole('button', { name: '닫기' }).click();
    await expect(page).toHaveURL(GUESTS);
    await page.goBack();
    await expect(page).toHaveURL('/hosting/events/101/dashboard');
  });

  test('없는 주문(?order=)은 공용 404가 아니라 닫고 안내', async ({ page }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto(`${GUESTS}?order=no-such-order`);
    await expect(page.getByText('주문을 찾을 수 없어요. 목록을 다시 불러왔어요')).toBeVisible();
    await expect(page).toHaveURL(GUESTS);
    await expect(page.getByTestId('order-row')).toHaveCount(10);
  });
});

test.describe('주문 처리', () => {
  test('승인하면 상세가 승인 완료로 바뀌고 상태 탭 건수가 갱신된다', async ({ page, mockApi }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto(`${GUESTS}?order=${GUEST_ORDER.pendingTransfer}`);
    await expect(page.getByTestId('status-PENDING_APPROVE')).toHaveText('승인 대기 2');
    await detail(page).getByRole('button', { name: '승인' }).click();
    await expect(detail(page).getByTestId('detail-status')).toHaveText('승인 완료');
    await expect(page.getByTestId('status-PENDING_APPROVE')).toHaveText('승인 대기 1');
    await expect(page.getByTestId('status-APPROVED')).toHaveText('승인 완료 3');
    expect(
      mockApi
        .calls()
        .filter((c) => c.method === 'POST')
        .map((c) => c.path),
    ).toEqual([`/api/v2/events/101/orders/${GUEST_ORDER.pendingTransfer}/approve`]);
  });

  test('두둥 주문 거절: 확인 문구에 직접 환불 안내(C-3), 기타 사유 문구를 보낸다', async ({
    page,
  }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto(`${GUESTS}?order=${GUEST_ORDER.pendingToss}`);
    await detail(page).getByRole('button', { name: '거절', exact: true }).click();
    await expect(detail(page).getByTestId('refuse-dudoong-notice')).toHaveText(
      '이미 입금을 받았다면 구매자에게 직접 환불해야 해요',
    );
    await detail(page).getByRole('radio', { name: '기타 - 직접 입력' }).click();
    await detail(page).getByLabel('기타 사유').fill('중복 주문');
    const post = page.waitForRequest((r) => r.method() === 'POST' && r.url().endsWith('/refuse'));
    await detail(page).getByRole('button', { name: '거절', exact: true }).click();
    expect((await post).postDataJSON()).toEqual({ reasonType: 'ETC', reasonText: '중복 주문' });
    await expect(detail(page).getByTestId('detail-status')).toHaveText('승인 거절');
  });
});

test('모바일 토스트는 화면 아래에서 50(GUI `1060:20297`) — PC는 48 그대로', async ({
  page,
}, testInfo) => {
  await setMockSession(page, 'loggedIn');
  await page.goto(GUESTS);
  await page.getByRole('checkbox', { name: '승인 대기 주문 모두 선택' }).click();
  await page.getByTestId('selection-bar').getByRole('button', { name: '승인' }).click();
  const toast = page.locator('[data-sonner-toast]').first();
  await expect(toast).toBeVisible();
  const below = () =>
    toast.evaluate((el) => Math.round(window.innerHeight - el.getBoundingClientRect().bottom));
  await expect.poll(below).toBe(testInfo.project.name === 'mobile' ? 50 : 48);
});

test.describe('백엔드 #929 반영 — 일괄 API · 입장 취소', () => {
  test('선택 바 [승인]은 일괄 API(R-7) 한 번으로 보내고 결과 건수를 보인다', async ({
    page,
    mockApi,
  }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto(GUESTS);
    await page.getByRole('checkbox', { name: '승인 대기 주문 모두 선택' }).click();
    const post = page.waitForRequest(
      (r) => r.method() === 'POST' && r.url().endsWith('/orders/approve'),
    );
    await page.getByTestId('selection-bar').getByRole('button', { name: '승인' }).click();
    expect((await post).postDataJSON()).toEqual({
      orderUuids: expect.arrayContaining([GUEST_ORDER.pendingTransfer, GUEST_ORDER.pendingToss]),
    });
    await expect(page.getByText('2건을 승인했어요.')).toBeVisible();
    await expect(page.getByTestId('status-APPROVED')).toHaveText('승인 완료 4');
    expect(
      mockApi
        .calls()
        .filter((c) => c.method === 'POST')
        .map((c) => c.path),
    ).toEqual(['/api/v2/events/101/orders/approve']);
  });

  test('선택 바 [승인] 일부 실패 — 토스트 · 표 위 실패 안내(이유별 건수) · 실패한 주문은 선택된 채(GUI #175)', async ({
    page,
  }) => {
    await setMockSession(page, 'loggedIn');
    // 고른 주문 중 pendingToss만 재고 부족으로 — 나머지는 가짜 백엔드가 실제로 승인한다
    await page.route(/\/api\/v2\/events\/101\/orders\/approve$/, async (route) => {
      const { orderUuids } = route.request().postDataJSON() as { orderUuids: string[] };
      const res = await route.fetch({
        postData: JSON.stringify({
          orderUuids: orderUuids.filter((u) => u !== GUEST_ORDER.pendingToss),
        }),
      });
      const body = await res.json();
      body.data.results.push({
        orderUuid: GUEST_ORDER.pendingToss,
        success: false,
        errorCode: 'Ticket_Item_400_1',
        reason: '지금 예매할 수 있는 티켓이 부족해요.',
      });
      body.data.failed += 1;
      await route.fulfill({ response: res, json: body });
    });
    await page.goto(GUESTS);
    await page.getByRole('checkbox', { name: '승인 대기 주문 모두 선택' }).click();
    await page.getByTestId('selection-bar').getByRole('button', { name: '승인' }).click();
    await expect(page.getByText('1건을 승인했어요. 1건은 승인하지 못했어요.')).toBeVisible();
    await expect(page.getByTestId('bulk-failure-notice')).toHaveText(
      '1건을 승인하지 못했어요. 재고 부족 1건. 주문은 승인 대기로 남아 있어요. 거절로 정리해 주세요.',
    );
    await expect(page.getByTestId('selection-bar')).toContainText('1개 선택 됨');
    await expect(page.getByRole('checkbox', { name: /주문 선택$/ })).toBeChecked();
    await page.getByRole('button', { name: '안내 닫기' }).click();
    await expect(page.getByTestId('bulk-failure-notice')).toHaveCount(0);
  });

  test('입장 완료 티켓 상세의 [입장 취소] → 확인 → Q-3, 상세가 닫히고 토스트 · 행은 입장 전으로(GUI #161)', async ({
    page,
    mockApi,
  }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto(`${GUESTS}?tab=tickets`);
    await page.getByTestId('ticket-row').filter({ hasText: 'T2000001' }).click();
    const ticket = page.getByRole('dialog', { name: /T2000001/ });
    await ticket.getByRole('button', { name: '입장 취소' }).click();
    await page
      .getByRole('alertdialog', { name: '입장 처리를 취소할까요?' })
      .getByRole('button', { name: '입장 취소' })
      .click();
    await expect(page.getByText('입장 처리를 취소했어요.')).toBeVisible();
    await expect(ticket).toHaveCount(0);
    await expect(
      page
        .getByTestId('ticket-row')
        .filter({ hasText: 'T2000001' })
        .getByRole('button', { name: '입장 처리' }),
    ).toBeVisible();
    expect(
      mockApi
        .calls()
        .filter((c) => c.method === 'POST')
        .map((c) => c.path),
    ).toEqual([`/api/v2/events/101/issued-tickets/${GUEST_ORDER.approved}-t1/entrance/cancel`]);
  });

  test('일반 멤버에게는 [입장 취소]가 없다', async ({ page }) => {
    actAsRole(11, 'GUEST');
    await setMockSession(page, 'loggedIn');
    await page.goto(`${GUESTS}?tab=tickets`);
    await page.getByTestId('ticket-row').filter({ hasText: 'T2000001' }).click();
    await expect(page.getByTestId('ticket-detail-entrance')).toHaveText('입장 완료');
    await expect(page.getByRole('button', { name: '입장 취소' })).toHaveCount(0);
  });
});

test.describe('권한 · 엑셀', () => {
  test('일반 멤버: 엑셀 버튼 없음, 검색 칸 완전 일치 안내, 상세의 가린 연락처 그대로, 처리 버튼 없음', async ({
    page,
  }) => {
    actAsRole(11, 'GUEST');
    await setMockSession(page, 'loggedIn');
    await page.goto(GUESTS);
    await expect(page.getByTestId('order-row')).toHaveCount(10);
    await expect(page.getByRole('button', { name: '주문 엑셀로 다운로드' })).toHaveCount(0);
    await expect(page.getByTestId('search-hint')).toHaveCount(0);
    await page.getByRole('combobox', { name: '검색 기준' }).click();
    await page.getByRole('option', { name: '연락처' }).click();
    await expect(page.getByTestId('search-hint')).toHaveText(
      '연락처, 입금자명은 전체를 정확히 입력해야 찾을 수 있어요.',
    );
    await expect(page.getByRole('searchbox', { name: '주문 검색어' })).toHaveAttribute(
      'placeholder',
      '휴대전화 전체 번호',
    );
    await page.goto(`${GUESTS}?order=${GUEST_ORDER.pendingTransfer}`);
    await expect(detail(page).getByTestId('detail-status')).toHaveText('승인 대기');
    // 표에서 연락처 칸이 빠졌다(GUI 2026-11-01) — 가린 값은 상세에서
    await expect(detail(page).getByTestId('detail-phone')).toHaveText('010-****-6789');
    await expect(detail(page).getByRole('button', { name: '승인' })).toHaveCount(0);
  });

  test('매니저 이상은 엑셀(래퍼 없는 xlsx)을 내려받는다', async ({ page }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto(GUESTS);
    await expect(page.getByTestId('order-row')).toHaveCount(10);
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: '주문 엑셀로 다운로드' }).click();
    expect((await download).suggestedFilename()).toBe('orders-101.xlsx');
  });
});

test('등록 후 대시보드: 승인 대기 수(= 사이드바 배지 수), 카드 4개, 입장 현황 분모 = 발급 수', async ({
  page,
}) => {
  await setMockSession(page, 'loggedIn');
  await page.goto('/hosting/events/101/dashboard');
  await expect(page.getByTestId('stat-pendingApprove')).toContainText('승인 대기');
  await expect(page.getByTestId('stat-pendingApprove')).toContainText('2건');
  await expect(page.getByTestId('stat-refundRequested')).toContainText('환불 요청');
  await expect(page.getByTestId('stat-refundRequested')).toContainText('3건');
  await expect(page.getByTestId('entrance')).toContainText('1/3');
  await expect(
    page.getByRole('progressbar', { name: '입장 현황 — 발급 3장 중 1장 입장' }),
  ).toBeVisible();
  await page.getByTestId('stat-refundRequested').click();
  await expect(page).toHaveURL(`${GUESTS}?tab=refunds`);
});

test('크리티컬 패스: 체크아웃 → 주문 → 호스트 승인 → 티켓탭에 발급', async ({ page }) => {
  await setMockSession(page, 'loggedIn');
  await page.goto(checkoutHref(101, { ticketItemId: CHECKOUT_TICKET.paidNoOptions, quantity: 1 }));
  await page.getByRole('radio', { name: '계좌이체' }).click();
  await page.getByRole('checkbox', { name: /환불\/취소 규정/ }).click();
  await page.getByRole('checkbox', { name: '(필수) 호스트에게 개인정보 제공 동의' }).click();
  await page.getByRole('button', { name: '결제하기' }).click();
  await page
    .getByRole('alertdialog', { name: '주문 완료하기' })
    .getByRole('button', { name: '입금완료' })
    .click();
  await expect(page).toHaveURL(/\/orders\/mock-order-[^/?]+\?created=1$/);
  const orderUuid = new URL(page.url()).pathname.split('/').at(-1)!;

  await page.goto(`${GUESTS}?order=${orderUuid}`);
  await expect(detail(page).getByTestId('detail-status')).toHaveText('승인 대기');
  await detail(page).getByRole('button', { name: '승인' }).click();
  await expect(detail(page).getByTestId('detail-status')).toHaveText('승인 완료');

  await page.goto('/tickets');
  await expect(page.locator(`#group-${orderUuid}`)).toBeVisible();
  await expect(page.getByRole('status')).toContainText('NEW 티켓 주문이 승인되었습니다!');
});

test.describe('연락처 검색 · 가림 기간이 지난 공연(#485 · #447)', () => {
  test('매니저 이상: 연락처 기준이면 "뒤 4자리 또는 전체 번호" placeholder · 안내, 뒤 4자리로 찾는다', async ({
    page,
  }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto(GUESTS);
    await expect(page.getByTestId('order-row')).toHaveCount(10);
    await expect(page.getByTestId('guests-notice')).toHaveCount(0);
    await page.getByRole('combobox', { name: '검색 기준' }).click();
    await page.getByRole('option', { name: '연락처' }).click();
    const search = page.getByRole('searchbox', { name: '주문 검색어' });
    await expect(search).toHaveAttribute('placeholder', '휴대전화 뒤 4자리 또는 전체');
    await expect(page.getByTestId('search-hint')).toHaveText(
      '휴대전화번호는 뒤 4자리 또는 전체 번호로만 찾을 수 있어요.',
    );
    // 2345 — 오세훈(뒤 4자리)만, 김민수(가운데)는 아님
    await search.fill('2345');
    await search.press('Enter');
    await expect(page.getByTestId('order-row')).toHaveCount(1);
    await expect(page.getByTestId('order-row')).toContainText('오세훈');
  });

  test('가림 기간이 지나면 제목 아래 안내, 가린 계좌는 [복사] 없음, 만료 응답은 바꾼 문구', async ({
    page,
  }) => {
    setBuyerInfoExpiredScenario([101]);
    await setMockSession(page, 'loggedIn');
    await page.goto(GUESTS);
    await expect(page.getByTestId('order-row')).toHaveCount(10);
    await expect(page.getByTestId('guests-notice')).toHaveText(
      '끝난 공연은 수정할 수 없어요. 공연이 끝나고 1주가 지나 구매자 정보를 가려서 보여요.',
    );
    // 기본 기준(이름)도 완전 일치
    await expect(page.getByTestId('search-hint')).toHaveText(
      '이름, 연락처, 입금자명은 전체를 정확히 입력해야 찾을 수 있어요.',
    );
    await page.goto(`${GUESTS}?order=${GUEST_ORDER.refusedEtc}`);
    const d = detail(page);
    await expect(d.getByTestId('detail-phone')).toHaveText('010-****-7890');
    await expect(d.getByTestId('refund-account')).toContainText('********');
    await expect(d.getByRole('button', { name: '계좌번호 복사' })).toHaveCount(0);
    await expect(d.getByText('응답 기간이 지나 가려졌어요').first()).toBeVisible();
    await expect(d.getByText('기간 만료로 가려짐')).toHaveCount(0);
    // 환불 요청 중 유료 주문은 계좌 원본 — [복사] 있음
    await page.goto(`${GUESTS}?order=${GUEST_ORDER.hostCanceled}`);
    await expect(detail(page).getByRole('button', { name: '계좌번호 복사' })).toBeVisible();
  });
});
