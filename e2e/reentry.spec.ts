import type { Page } from '@playwright/test';

import { saveStoredEvent, storedEvent } from '@/api/__mocks__/event-store';
import { CHECKOUT_TICKET } from '@/api/__mocks__/fixtures/order';
import { resetHostMockState } from '@/api/__mocks__/host.handlers';
import { resetHostingStore } from '@/api/__mocks__/hosting.handlers';
import { checkoutHref } from '@/features/audience/checkout/model/checkout-params';

import { setMockSession } from './support/auth';
import { goEventMenu, pickOption, routeEventSdks } from './support/event-scope';
import { expect, test } from './support/fixtures';

/**
 * 다시 들어온 폼 화면(코드 전수 리뷰 2026-12-24 — 3-1 · 5-1/7-1 · 5-2/7-6). Cache Components는 떠난 페이지를 `<Activity>`로 숨겨
 * state를 남긴다 — 링크 · 버튼으로 다시 들어오면 새 폼이어야 한다(patterns §6 "폼 화면은 `bfcacheId` key"). 뒤로 · 앞으로 가기는 복원한다.
 */
const resetStores = () => {
  resetHostMockState();
  resetHostingStore();
};
test.beforeEach(resetStores);
test.afterEach(resetStores);

/** 문서를 새로 읽지 않는 이동(`next/link`와 같은 길) — 화면에 그 주소의 링크가 없을 때 */
async function clientPush(page: Page, href: string) {
  await page.evaluate((to) => {
    const next = (window as unknown as { next: { router: { push: (href: string) => void } } }).next;
    next.router.push(to);
  }, href);
}

test.describe('체크아웃(3-1)', () => {
  const amount = (page: Page) => page.getByTestId('checkout-amount').locator('visible=true');
  const one = checkoutHref(101, { ticketItemId: CHECKOUT_TICKET.paidNoOptions, quantity: 1 });
  const two = checkoutHref(101, { ticketItemId: CHECKOUT_TICKET.paidNoOptions, quantity: 2 });

  test('1매로 들어갔다가 뒤로 → 2매로 다시 들어오면 2매 금액이다', async ({ page }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto('/events/101');
    await clientPush(page, one);
    await expect(page).toHaveURL(/quantity=1/);
    const single = Number((await amount(page).textContent())!.replace(/\D/g, ''));
    expect(single).toBeGreaterThan(0);
    await page.goBack();
    await expect(page).toHaveURL(/\/events\/101$/);
    await clientPush(page, two);
    await expect(page).toHaveURL(/quantity=2/);
    await expect(amount(page)).toHaveText(`${(single * 2).toLocaleString('ko-KR')} 원`);
  });

  test('주문한 뒤 같은 티켓을 다시 사면 빈 폼이고 [결제하기]를 누를 수 있다', async ({ page }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto('/events/101');
    const order = async () => {
      await page.getByRole('radio', { name: '계좌이체' }).click();
      await page.getByRole('checkbox', { name: /환불\/취소 규정/ }).click();
      await page.getByRole('checkbox', { name: '(필수) 호스트에게 개인정보 제공 동의' }).click();
      await page.getByRole('button', { name: '결제하기' }).click();
      const dialog = page.getByRole('alertdialog', { name: '주문 완료하기' });
      await dialog
        .getByRole('checkbox', { name: '(필수) 위 내용을 확인했으며 이에 동의합니다' })
        .click();
      await dialog.getByRole('button', { name: '입금완료' }).click();
      await expect(page).toHaveURL(/\/orders\/mock-order-[^/?]+\?created=1$/);
    };
    await clientPush(page, one);
    await order();
    const first = page.url();
    // 서버는 같은 본문을 10초 안에 다시 받으면 앞 주문을 돌려준다(`findDuplicate`) — 새 주문인지 보려고 수량을 바꾼다
    await clientPush(page, two);
    await expect(page).toHaveURL(/\/checkout\?/);
    await expect(page.getByRole('radio', { name: '계좌이체' })).not.toBeChecked();
    await order();
    expect(page.url()).not.toBe(first);
  });
});

test.describe('연속으로 만들기(5-1 · 7-1)', () => {
  test('공연을 만든 뒤 다시 만들기로 들어오면 빈 폼 — 둘째도 만들어진다', async ({
    page,
    mockApi,
  }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting');
    const create = async (name: string) => {
      await page.getByRole('link', { name: '새 공연 만들기' }).locator('visible=true').click();
      await expect(page.getByTestId('wizard-step')).toHaveAttribute('data-step', '1');
      await page.getByRole('button', { name: /고스락/ }).click();
      await expect(page.getByTestId('wizard-step')).toHaveAttribute('data-step', '2');
      await expect(page.getByLabel('공연 이름')).toHaveValue('');
      await page.getByLabel('공연 이름').fill(name);
      await page.getByLabel('날짜').fill('2030-05-01');
      await page.getByLabel('시작 시각').fill('19:00');
      await page.getByLabel('종료 시각').fill('21:00');
      await page.getByRole('radio', { name: '티켓 없음' }).click();
      await page.getByRole('button', { name: '완료' }).click();
      await expect(page).toHaveURL(/\/hosting\/events\/\d+\/dashboard$/);
    };
    await create('첫 공연');
    await goEventMenu(page, '내 공연');
    await expect(page).toHaveURL('/hosting');
    await create('둘째 공연');
    expect(
      mockApi.calls().filter((c) => c.method === 'POST' && c.path === '/api/v2/events'),
    ).toHaveLength(2);
  });

  test('호스트를 만든 뒤 다시 만들기로 들어오면 빈 폼 — 둘째도 만들어진다', async ({
    page,
    mockApi,
  }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting?tab=hosts');
    const create = async (name: string) => {
      await page.getByRole('link', { name: '새 호스트 만들기' }).locator('visible=true').click();
      await expect(page).toHaveURL('/hosting/new/hosts');
      await expect(page.getByLabel('호스트 이름')).toHaveValue('');
      await page.getByLabel('호스트 이름').fill(name);
      await pickOption(page, '연락처 유형 1', '유튜브');
      await page.getByLabel('연락처 1').fill('https://youtube.com/@band');
      await page.getByRole('button', { name: '완료', exact: true }).click();
      await expect(page).toHaveURL('/hosting?tab=hosts');
    };
    await create('첫 밴드');
    await create('둘째 밴드');
    expect(
      mockApi.calls().filter((c) => c.method === 'POST' && c.path === '/api/v2/hosts'),
    ).toHaveLength(2);
  });
});

test.describe('편집 폼(5-2 · 7-6)', () => {
  const leave = async (page: Page) => {
    const confirm = page.getByRole('alertdialog', { name: '저장하지 않고 이동할까요?' });
    await confirm.getByRole('button', { name: '이동하기' }).click();
    await expect(confirm).toHaveCount(0);
  };
  /** PC 사이드바 · 모바일 드로어로 나간다 — 저장하지 않은 변경이 있어 확인 창이 뜬다 */
  const leaveTo = async (page: Page, label: string) => {
    const sidebar = page.getByTestId('event-sidebar');
    if (!(await sidebar.isVisible())) {
      await page.getByRole('button', { name: '공연 메뉴 열기' }).click();
      await page.getByRole('dialog').getByRole('link', { name: label }).click();
    } else {
      await sidebar.getByRole('link', { name: label }).click();
    }
    await leave(page);
  };

  test('기본 정보 — 버리고 나간 이름이 다시 들어왔을 때 남아 있지 않다', async ({ page }) => {
    await routeEventSdks(page);
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting/events/140/info');
    const name = page.getByLabel('공연 이름');
    const saved = await name.inputValue();
    await name.fill('버릴 이름');
    await leaveTo(page, '상세 정보');
    await expect(page).toHaveURL('/hosting/events/140/detail');
    await goEventMenu(page, '기본 정보');
    await expect(page).toHaveURL('/hosting/events/140/info');
    await expect(name).toHaveValue(saved);
  });

  test('상세 정보 — 버린 본문은 없고, 그사이 다른 매니저가 저장한 내용으로 시작한다', async ({
    page,
  }) => {
    await routeEventSdks(page);
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting/events/140/detail');
    const editor = page.getByRole('textbox', { name: /본문$/ });
    await editor.click();
    await page.keyboard.type('버릴 본문');
    await leaveTo(page, '기본 정보');
    await expect(page).toHaveURL('/hosting/events/140/info');
    saveStoredEvent({
      ...storedEvent(140)!,
      sections: [
        {
          sectionId: 9001,
          title: '공연소개',
          content: '<p>다른 매니저가 쓴 소개</p>',
          contentFormat: 'HTML',
          sortOrder: 0,
        },
      ],
    });
    // Suspense 조회는 TanStack이 최소 1초를 신선하게 본다 — 그 안에 돌아오면 다시 읽지 않는다
    await page.waitForTimeout(1100);
    await goEventMenu(page, '상세 정보');
    await expect(page).toHaveURL('/hosting/events/140/detail');
    await expect(editor).toHaveText('다른 매니저가 쓴 소개');
    await expect(page.getByTestId('section')).toHaveCount(1);
  });

  test('호스트 설정 — 버리고 나간 이름이 다시 들어왔을 때 남아 있지 않다', async ({ page }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting/hosts/11/settings');
    const name = page.getByLabel('호스트 이름');
    const saved = await name.inputValue();
    await name.fill('버릴 이름');
    await page
      .getByRole('link', { name: '뒤로 가기' })
      .or(page.locator('a[href="/hosts/11"]'))
      .locator('visible=true')
      .first()
      .click();
    await leave(page);
    await expect(page).toHaveURL('/hosts/11');
    await clientPush(page, '/hosting/hosts/11/settings');
    await expect(page).toHaveURL('/hosting/hosts/11/settings');
    await expect(name).toHaveValue(saved);
  });
});

test('마이페이지 — 저장하지 않은 닉네임이 다시 들어왔을 때 남아 있지 않다(5-2와 같은 꼴)', async ({
  page,
}) => {
  await setMockSession(page, 'loggedIn');
  await page.goto('/mypage');
  const name = page.getByRole('textbox', { name: '닉네임' });
  const saved = await name.inputValue();
  await name.fill('버릴이름');
  await page.getByRole('main').getByRole('link', { name: '주문내역' }).click();
  await expect(page).toHaveURL('/orders');
  await clientPush(page, '/mypage');
  await expect(page).toHaveURL('/mypage');
  await expect(name).toHaveValue(saved);
});
