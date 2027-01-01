import type { Page } from '@playwright/test';

import { setMockSession } from '../../e2e/support/auth';
import { events } from '../../src/api/__mocks__/fixtures/event';
import {
  CHECKOUT_TICKET,
  findCheckoutTicket,
  toCheckout,
} from '../../src/api/__mocks__/fixtures/order';
import {
  ORDER_ERROR_REASONS,
  orderHandlers,
  resetOrderStore,
} from '../../src/api/__mocks__/order.handlers';
import { formatKstDotDateWeekday } from '../../src/api/shared/date';
import { checkoutHref } from '../../src/features/audience/checkout/model/checkout-params';
import { DUDOONG_NOTICE_ITEMS } from '../../src/features/audience/checkout/model/refund-policy';
import { eventSchedule } from '../../src/features/audience/event/model/event-schedule';
import { MOBILE_SCREEN_CENTER_OFFSET, TOP_BAR_HEIGHT } from '../../src/ui/theme/bars';
import { envelope, expect, http, HttpResponse, scenario } from '../scenario';

/**
 * 체크아웃 · 입금 확인 · 주문 완료(plan P7 완료 기준 V). 근거는 GUI Ready — 체크아웃 `564:4156`·`567:9316`·`567:9159`·
 * `567:10452`·`567:8532`, 입금 확인 `567:9468`(DS `다이얼로그 - 결제 요약`으로), 주문 완료 `939:27829`(gui-screens §0).
 * 서버 기준으로 바꾼 것(plan P7 ①~⑤): 예매번호·티켓번호 줄 없음, 결제정보에 은행 줄, CTA 결제하기·신청하기, 무료는 결제 블록 없이,
 * 완료는 두 버튼만.
 *
 * 공연 101의 체크아웃 티켓(fixtures `CHECKOUT_TICKET`): 501 두둥 15,000원 · 옵션 2개(뒤풀이 참석 네/아니오 +10,000원,
 * 응원하는 멤버 주관식) · 인당 4매 / 504 두둥 · 옵션 없음 / 505 무료 승인형 · 주관식 1개 / 503 무료 선착순.
 * 계좌는 신한은행(`bankCode` 088) 110-123-456789 · 고스락.
 *
 * 범주 검토
 * - 빈 상태: 해당 없음 — 체크아웃은 고른 티켓이 있어야 열린다. 고를 수 없는 주소·판매 중이 아닌 티켓은 상세로 돌려보낸다(e2e `checkout.spec`)
 * - 권한: 비로그인 → 로그인(돌아올 주소 유지)은 e2e `checkout.spec`. 남의 주문 주소는 CHK-10
 * - 크롤러: 해당 없음 — 보호 화면(`(protected)`), 서버 조회 없음
 */

const href = (ticketItemId: number, quantity = 1) => checkoutHref(101, { ticketItemId, quantity });

const confirmDialog = (page: Page) => page.getByRole('alertdialog', { name: '주문 완료하기' });

/** 토스트가 보이고, 하단 고정 버튼과 겹치지 않는다(모바일) */
async function expectToastAboveCta(page: Page, message: string, cta: string) {
  const toast = page.locator('[data-sonner-toast]').filter({ hasText: message });
  await expect(toast).toBeVisible();
  const bottomOf = async () => {
    const box = await toast.boundingBox();
    return box ? box.y + box.height : Infinity;
  };
  const button = await page.getByRole('button', { name: cta }).boundingBox();
  // 아래에서 올라오는 동안을 지나서
  await expect.poll(bottomOf).toBeLessThanOrEqual(button!.y);
}

const HOST_CHECK = '(필수) 호스트에게 개인정보 제공 동의';

/** 주문 확인 다이얼로그 → [입금완료](B23 — 입금은 주문 뒤). 체크 없음 — 고지는 판매정보 동의에서(#682) */
async function confirmDeposit(page: Page) {
  await confirmDialog(page).getByRole('button', { name: '입금완료' }).click();
}

/** 첫 티켓(또는 모든 티켓 동일)의 옵션 — 개별 옵션이면 티켓이 모두 펼쳐져 있어(GUI 567:8532) 첫 칸을 고른다 */
async function fillPaidOptions(page: Page, answer: '예' | '아니요' = '예') {
  await page
    .getByRole('radiogroup', { name: /뒤풀이 참석/ })
    .first()
    .getByRole('radio', { name: answer })
    .click();
  await page.getByRole('textbox', { name: '응원하는 멤버' }).first().fill('보컬');
}

/**
 * 결제방식(두둥 — 처음엔 아무것도 안 고름, GUI 564:4156 2026-12-06)을 아직 안 골랐으면 [계좌이체]를 고르고, 환불/취소 규정 · 호스트 제공 동의를 체크한다.
 * 환불/취소 규정 동의 글자는 모바일 · PC 모두 확정 문구 "주문내용과 환불/취소 규정을 확인하였으며…"(GUI 글자와 의도된 차이 — 운영 승인 없이 바꾸지 않는다)
 */
async function agree(page: Page) {
  const refund = page.getByRole('checkbox', { name: /환불\/취소 규정/ });
  // 화면이 그려진 뒤에 본다(count는 기다리지 않는다)
  await expect(refund).toBeVisible();
  const bank = page.getByRole('radio', { name: '계좌이체' });
  const toss = page.getByRole('radio', { name: '토스간편송금' });
  const chosen = async (r: typeof bank) => (await r.count()) > 0 && (await r.isChecked());
  if ((await bank.count()) > 0 && !(await chosen(bank)) && !(await chosen(toss))) {
    await bank.click();
  }
  await refund.click();
  await page.getByRole('checkbox', { name: HOST_CHECK }).click();
}

scenario(
  'CHK-1',
  '공연 상세에서 티켓 2매를 고르고 체크아웃에서 옵션·동의 뒤 [결제하기] → [주문 완료하기] → 주문 완료 화면(입금 안내 없음 — Q252)',
  {
    kind: '정상',
    summary:
      '상세(P6)의 [티켓 구매하기]가 체크아웃으로. 모든 티켓 동일 옵션(기본 켜짐)이라 1번 티켓 아코디언에만 옵션 칸. 결제정보에 입금자명(닉네임)·입금은행·결제계좌(복사)·예금주, 예매번호·티켓번호 없음. 확인 다이얼로그 요약 금액 = 화면 총액. 주문은 입금 전에 만든다(B23 — 사용자 결정 2026-11-02). 완료 화면에는 입금 안내가 없다 — GUI대로(Q252 사용자 결정 2026-11-22), 계좌 · 금액은 주문상세. 완료 뒤 뒤로가기는 체크아웃이 아니다.',
    basis: [
      'plan P7 완료 기준 V(흐름 · 예매번호·티켓번호 없음 · 은행명)',
      'GUI 564:4156 · 567:9159 · 567:9468 · 939:27829(Design Sync #349~#354)',
      'tech-decisions §18·§19',
    ],
  },
  async ({ page, mockApi, step, testInfo }) => {
    const desktop = testInfo.project.name === 'desktop';
    await setMockSession(page, 'loggedIn');
    await page.goto('/events/101');
    await step(
      '상세에서 일반 예매 2매를 고르고 [티켓 구매하기]를 누르면 체크아웃이다',
      async () => {
        if (desktop) {
          const area = page.getByRole('complementary', { name: '예매' });
          await area
            .getByRole('listitem')
            .getByRole('button', { name: /일반 예매/ })
            .click();
          await area.getByRole('button', { name: '일반 예매 수량 늘리기' }).click();
          await area.getByRole('button', { name: '티켓 구매하기' }).click();
        } else {
          // 모바일(#343 · #345 · #347 · #386): 시트에서 고르면 바로 닫힘 → 아래 고른 티켓 줄에서 수량 → 하단 [티켓 구매하기]
          await page.getByRole('button', { name: '티켓 구매하기' }).locator('visible=true').click();
          const sheet = page.getByRole('dialog', { name: '티켓 종류' });
          await sheet
            .getByRole('listitem')
            .getByRole('button', { name: /일반 예매/ })
            .click();
          await expect(sheet).toBeHidden();
          await page
            .getByRole('group', { name: '고른 티켓' })
            .getByRole('button', { name: '일반 예매 수량 늘리기' })
            .click();
          await page.getByRole('button', { name: '티켓 구매하기' }).locator('visible=true').click();
        }
        await expect(page).toHaveURL(/\/events\/101\/checkout\?ticketItemId=501&quantity=2/);
        await expect(page.getByRole('button', { name: '결제하기' })).toBeVisible();
        // 소제목 "주문/결제" + 공연 요약(포스터 · 이름 · 호스트 · 일자 · 시간 · 장소 — Design Sync #349)
        await expect(page.getByRole('heading', { level: 1, name: '주문/결제' })).toBeAttached();
        const summary = page.getByRole('region', { name: '공연 정보' });
        await expect(summary.getByText('고스락 제37회 정기공연')).toBeVisible();
        // 일자 — 모바일 "토요일"(GUI `2301:45951`) · PC "(토)"(GUI `1999:2832`)
        const event = events.find((e) => e.eventId === 101)!;
        await expect(
          summary
            .getByText(
              desktop ? eventSchedule(event)!.date : formatKstDotDateWeekday(event.startAt!),
              { exact: true },
            )
            .locator('visible=true'),
        ).toBeVisible();
        await expect(summary.getByText('19:00 ~ 21:00 (120분)')).toBeVisible();
        await expect(summary.getByText('홍대 롤링홀')).toBeVisible();
        // 예매 안내 문구(중개자 고지, legal-copy A-1) — PC만(GUI `2657:21622`, 코멘트 `2059269688`)
        await expect(summary.getByText(/두둥은 통신판매중개자로서/)).toBeVisible({
          visible: desktop,
        });
        if (desktop) {
          // PC 두 열(#363) — 오른쪽 최종 결제정보 패널에 총액과 [결제하기], 판매정보 패널에 두 동의
          await page.setViewportSize({ width: 1440, height: 1024 });
          const final = page.getByRole('region', { name: '최종 결제정보' });
          await expect(final.getByTestId('checkout-amount')).toHaveText('30,000 원');
          await expect(final.getByRole('button', { name: '결제하기' })).toBeVisible();
          const sale = page.getByRole('region', { name: '판매정보' });
          await expect(sale.getByRole('checkbox', { name: HOST_CHECK })).toBeVisible();
          await expect(
            sale.getByRole('checkbox', { name: /주문내용과 환불\/취소 규정/ }),
          ).toBeVisible();
          // 태그는 공연 상세와 같은 표기(낱말 안 공백 없음)
          await expect(summary.getByText('#정기공연 #락밴드 #서울 #대학동아리')).toBeVisible();
        }
      },
    );
    await step(
      '예매자명 · 승인방식은 티켓 위에 한 번만, 티켓은 2장(1/2 펼침 · 2/2는 펼칠 것이 없어 ⌄ 없음)이고 예매번호·티켓번호 줄이 없다',
      async () => {
        await expect(page.getByRole('button', { name: /일반 예매.*\(1\/2\)/ })).toHaveAttribute(
          'aria-expanded',
          'true',
        );
        await expect(page.getByText('(2/2)', { exact: true })).toBeVisible();
        await expect(page.getByRole('button', { name: /\(2\/2\)/ })).toHaveCount(0);
        // 예매자명 · 승인방식 — 제목 아래 한 번만, 티켓 목록보다 위(Design Sync #694 · #695 · #696)
        await expect(page.getByText('예매자명', { exact: true })).toHaveCount(1);
        await expect(page.getByText('승인방식', { exact: true })).toHaveCount(1);
        const approvalBox = await page.getByText('승인방식', { exact: true }).boundingBox();
        const ticketBox = await page.getByRole('button', { name: /\(1\/2\)/ }).boundingBox();
        expect(approvalBox!.y).toBeLessThan(ticketBox!.y);
        await expect(
          page.getByRole('checkbox', { name: '모든 티켓에 동일 옵션 적용' }),
        ).toBeChecked();
        await expect(page.getByText('예매번호')).toHaveCount(0);
        await expect(page.getByText('티켓번호')).toHaveCount(0);
        await expect(page.getByText('호스트 승인 후 확정', { exact: true })).toBeVisible();
      },
    );
    await step('결제정보에 입금자명·입금은행·결제계좌·예금주가 나온다', async () => {
      const info = page.getByRole('region', { name: '결제정보' });
      await expect(info.getByText('아래 입금자명으로 입금해주세요')).toBeVisible();
      await expect(info.getByText('입금은행')).toBeVisible();
      await expect(info.getByText('신한은행')).toBeVisible();
      await expect(info.getByText('110-123-456789')).toBeVisible();
      await expect(info.getByText('고스락')).toBeVisible();
      // DS list third 라벨은 `Label/md` 500(GUI `1999:2832` · `564:4156`, Design Sync #559 2026-12-20 — 전에는 700)
      await expect(info.getByText('입금자명', { exact: true })).toHaveCSS('font-weight', '500');
      await expect(page.getByText('예매자명', { exact: true })).toHaveCSS('font-weight', '500');
      await expect(page.getByTestId('checkout-amount')).toHaveText('30,000 원');
    });
    await step(
      '옵션 "예"(+10,000원 × 2)와 주관식을 채우면 총 결제금액이 50,000 원이다',
      async () => {
        await fillPaidOptions(page);
        await expect(page.getByTestId('checkout-amount')).toHaveText('50,000 원');
        // 티켓 줄의 추가금 칩 — 부호와 숫자를 붙여 쓴다(디자이너 답 2026-12-26)
        await expect(page.getByText('+10,000원', { exact: true }).first()).toBeVisible();
        await agree(page);
      },
    );
    await step(
      '[결제하기]를 누르면 주문 확인 다이얼로그에 결제 요약(은행·계좌·금액)이 나온다',
      async () => {
        await page.getByRole('button', { name: '결제하기' }).click();
        const dialog = confirmDialog(page);
        await expect(dialog).toBeVisible();
        await expect(
          dialog.getByText(/아래 버튼을 누르면 즉시 호스트에게 주문이 전달됩니다/),
        ).toBeVisible();
        await expect(dialog.getByText('입금은행')).toBeVisible();
        await expect(dialog.getByText('신한은행')).toBeVisible();
        await expect(dialog.getByText('110-123-456789')).toBeVisible();
        await expect(dialog.getByText('50,000 원')).toBeVisible();
        // 판은 Ready 567:9468대로 흰 판 · 위아래 안쪽 24(Ready 전수조사 2026-12-06 — 옛 회색 판 16)
        const board = await dialog.evaluate((el) => {
          const cs = getComputedStyle(el);
          return { bg: cs.backgroundColor, top: cs.paddingTop };
        });
        expect(board).toEqual({ bg: 'rgb(255, 255, 255)', top: '24px' });
      },
    );
    await step(
      '[입금완료]를 누르면 주문 완료 화면(일러스트 · 주문 접수 완료! · 두 버튼 — 입금 안내 없음, Q252)이다',
      async () => {
        // 고지 · 체크 없이 바로 누를 수 있다(#682)
        await expect(confirmDialog(page).getByRole('checkbox')).toHaveCount(0);
        await expect(confirmDialog(page).getByRole('button', { name: '입금완료' })).toBeEnabled();
        await confirmDeposit(page);
        await expect(page).toHaveURL(/\/orders\/mock-order-[^/?]+\?created=1$/);
        await expect(page.getByRole('heading', { name: '주문 접수 완료!' })).toBeVisible();
        await expect(
          page.getByText('티켓 승인 여부는 티켓 페이지에서 확인 가능합니다!'),
        ).toBeVisible();
        // Q252(사용자 결정 2026-11-22 "디자인대로") — 완료 화면에 입금 안내(계좌 · 금액 · 토스)는 없다. 계좌 · 금액은 주문상세(CHK-6)
        await expect(page.getByTestId('deposit-guide')).toHaveCount(0);
        await expect(page.getByRole('link', { name: '주문내역' }).last()).toHaveAttribute(
          'href',
          '/orders',
        );
        await expect(page.getByRole('link', { name: '티켓 페이지로' })).toHaveAttribute(
          'href',
          '/tickets',
        );
        // 예매번호는 완료 화면에 없다(plan P7 ⑤)
        await expect(page.getByText('예매번호').locator('visible=true')).toHaveCount(0);
        expect(
          mockApi.calls().filter((c) => c.method === 'POST' && c.path === '/api/v2/me/orders'),
        ).toHaveLength(1);
      },
    );
    await step('뒤로가기를 누르면 체크아웃이 아니라 공연 상세다', async () => {
      await page.goBack();
      await expect(page).not.toHaveURL(/\/checkout/);
    });
  },
);

scenario(
  'CHK-2',
  '"모든 티켓에 동일 옵션 적용"을 끄면 티켓마다 옵션 칸이 생기고, 빈 칸으로 [결제하기]를 누르면 첫 오류 티켓이 펼쳐진다',
  {
    kind: '정상',
    summary:
      '개별 옵션(GUI 567:8532). 끄면 지금 공통 답을 티켓마다 복사하고 티켓을 모두 편다(Ready 전수조사 2026-12-06). 검증 실패면 확인 다이얼로그를 열지 않고 첫 오류 티켓 아코디언을 펼쳐 칸 아래 오류를 보인다. 다시 켤 때 답이 다르면 1번 티켓 답으로 맞출지 묻는다(디자인 없음 — Figma 코멘트).',
    basis: [
      'GUI 567:8532',
      'tech-decisions §18 옵션 폼(첫 오류 티켓 열기)',
      'Figma 코멘트 567:1245',
    ],
  },
  async ({ page, step }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto(href(CHECKOUT_TICKET.paidWithOptions, 2));
    await step(
      '동일 옵션 적용을 끄면 체크가 풀리고 티켓이 모두 펼쳐진다(GUI 567:8532)',
      async () => {
        await page.getByRole('checkbox', { name: '모든 티켓에 동일 옵션 적용' }).click();
        await expect(
          page.getByRole('checkbox', { name: '모든 티켓에 동일 옵션 적용' }),
        ).not.toBeChecked();
        for (const n of ['1/2', '2/2']) {
          await expect(
            page.getByRole('button', { name: new RegExp(`\\(${n}\\)`) }),
          ).toHaveAttribute('aria-expanded', 'true');
        }
      },
    );
    await step(
      '1번 티켓만 채우고 [결제하기]를 누르면 2번 티켓이 펼쳐지고 칸 아래 오류가 나온다',
      async () => {
        await fillPaidOptions(page);
        await agree(page);
        await page.getByRole('button', { name: '결제하기' }).click();
        await expect(confirmDialog(page)).toBeHidden();
        await expect(page.getByRole('button', { name: /\(2\/2\)/ })).toHaveAttribute(
          'aria-expanded',
          'true',
        );
        await expect(page.getByText('답변을 선택해 주세요')).toBeVisible();
        await expect(page.getByText('답변을 입력해 주세요')).toBeVisible();
      },
    );
    await step('2번 티켓을 "아니요"로 채우면 총액이 40,000 원이다', async () => {
      await page
        .getByRole('radiogroup', { name: /뒤풀이 참석/ })
        .nth(1)
        .getByRole('radio', { name: '아니요' })
        .click();
      await page.getByRole('textbox', { name: '응원하는 멤버' }).nth(1).fill('드럼');
      await expect(page.getByTestId('checkout-amount')).toHaveText('40,000 원');
    });
    await step(
      '동일 옵션 적용을 다시 켜면 1번 티켓 답으로 맞출지 묻고, [적용]이면 50,000 원이다',
      async () => {
        await page.getByRole('checkbox', { name: '모든 티켓에 동일 옵션 적용' }).click();
        const ask = page.getByRole('alertdialog', { name: '모든 티켓에 같은 옵션을 적용할까요?' });
        await expect(ask).toBeVisible();
        await ask.getByRole('button', { name: '적용' }).click();
        await expect(
          page.getByRole('checkbox', { name: '모든 티켓에 동일 옵션 적용' }),
        ).toBeChecked();
        await expect(page.getByTestId('checkout-amount')).toHaveText('50,000 원');
      },
    );
  },
);

scenario(
  'CHK-3',
  '동의하지 않고 [결제하기]를 누르면 동의 칸 아래 오류가 나오고 다이얼로그가 열리지 않는다',
  {
    kind: '에러',
    summary:
      '옵션 없는 두둥 티켓(GUI 567:9159 — 옵션 적용 줄 없음). 환불 규정 동의는 필수(L 스키마).',
    basis: ['GUI 567:9159', 'plan P7 V 범위(환불 규정 동의)'],
  },
  async ({ page, step }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto(href(CHECKOUT_TICKET.paidNoOptions));
    await step('옵션 적용 줄이 없고, 동의 없이 누르면 "환불 규정에 동의해 주세요"', async () => {
      await expect(page.getByRole('button', { name: '결제하기' })).toBeVisible();
      await expect(page.getByText('옵션 적용', { exact: true })).toHaveCount(0);
      // 펼칠 것이 없는 티켓 줄은 이름과 번호만(⌄ 없음 — Design Sync #694)
      await expect(page.getByText('(1/1)', { exact: true })).toBeVisible();
      await expect(page.getByRole('button', { name: /\(1\/1\)/ })).toHaveCount(0);
      await expect(page.getByText('예매자명', { exact: true })).toBeVisible();
      await page.getByRole('button', { name: '결제하기' }).click();
      await expect(page.getByText('환불 규정에 동의해 주세요')).toBeVisible();
      await expect(confirmDialog(page)).toBeHidden();
    });
  },
);

scenario(
  'CHK-4',
  '입금 확인 다이얼로그는 뒤로가기·✕로 닫히고 주문을 보내지 않는다',
  {
    kind: '정상',
    summary: '오버레이는 뒤로가기가 닫는다(patterns §6). 닫아도 체크아웃 주소 그대로.',
    basis: ['patterns §6', 'GUI 567:9468', 'GUI 567:9756(✕ — R1e)'],
  },
  async ({ page, mockApi, step }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto(href(CHECKOUT_TICKET.paidNoOptions));
    await agree(page);
    await step('[결제하기] → 뒤로가기면 다이얼로그만 닫힌다', async () => {
      await page.getByRole('button', { name: '결제하기' }).click();
      await expect(confirmDialog(page)).toBeVisible();
      await page.goBack();
      await expect(confirmDialog(page)).toBeHidden();
      await expect(page).toHaveURL(/\/checkout\?/);
    });
    await step('다시 열고 ✕를 눌러도 닫히고 주문 요청은 없다', async () => {
      await page.getByRole('button', { name: '결제하기' }).click();
      await confirmDialog(page).getByRole('button', { name: '닫기' }).click();
      await expect(confirmDialog(page)).toBeHidden();
      expect(mockApi.calls().filter((c) => c.method === 'POST')).toEqual([]);
    });
  },
);

scenario(
  'CHK-5',
  '결제계좌 [복사]를 누르면 "계좌번호를 복사했어요" 토스트',
  {
    kind: '정상',
    summary:
      '복사는 클립보드 유틸(`copyText`, patterns §9). 체크아웃과 입금 확인 다이얼로그 둘 다에 있다.',
    basis: ['plan P7 V 범위(계좌 복사)', 'patterns §9'],
  },
  async ({ page, step }) => {
    await page
      .context()
      .grantPermissions(['clipboard-read', 'clipboard-write'])
      .catch(() => undefined);
    await setMockSession(page, 'loggedIn');
    await page.goto(href(CHECKOUT_TICKET.paidNoOptions));
    await step('결제정보의 [복사]를 누르면 토스트가 뜬다', async () => {
      await page
        .getByRole('region', { name: '결제정보' })
        .getByRole('button', { name: '계좌번호 복사' })
        .click();
      await expect(page.getByText('계좌번호를 복사했어요')).toBeVisible();
    });
  },
);

scenario(
  'CHK-6',
  '[토스간편송금]을 고르고 주문하면 완료 화면에서 바로 송금한다 — 휴대폰은 토스 버튼, PC는 QR(금액 = 총액)',
  {
    kind: '정상',
    summary:
      '주문을 먼저 만들고 송금한다(B23). 확인 창 버튼은 [주문하고 토스로 송금하기], 완료 화면에 토스 버튼(휴대폰) · QR(PC)과 입금정보(계좌 복사 · 입금할 금액)가 있다(사용자 결정 2026-12-29 — 토스 주문만 Q252를 바꿈, 계좌이체 · 무료는 그대로). 입금했는지는 말하지 않는다. 승인 대기 주문상세에도 같은 버튼 · QR. 디자인 없음(Q341 — Figma 시안).',
    basis: [
      'plan P7 L 범위(토스 송금 링크)',
      'tech-decisions §19·§22',
      'Backend #914 답 2(B23)',
      'design-requests Q341',
    ],
  },
  async ({ page, step, testInfo }) => {
    const phone = testInfo.project.name !== 'desktop';
    await setMockSession(page, 'loggedIn');
    await page.goto(href(CHECKOUT_TICKET.paidNoOptions, 2));
    let amount = '';
    const expectTransfer = async () => {
      const shown = page.getByTestId(phone ? 'toss-link' : 'toss-qr');
      await expect(shown).toBeVisible();
      await expect(shown).toHaveAttribute(
        phone ? 'href' : 'data-value',
        new RegExp(`^supertoss://send\\?.*amount=${amount}$`),
      );
      await expect(page.getByTestId(phone ? 'toss-qr' : 'toss-link')).toHaveCount(0);
    };
    await step('[토스간편송금]을 골라도 체크아웃에는 송금 버튼 · QR이 없다(주문 전)', async () => {
      await page.getByRole('radio', { name: '토스간편송금' }).click();
      await expect(page.getByTestId('toss-link')).toHaveCount(0);
      await expect(page.getByTestId('toss-qr')).toHaveCount(0);
      amount = (await page.getByTestId('checkout-amount').textContent())!.replace(/\D/g, '');
    });
    await step('확인 창의 버튼은 [주문하고 토스로 송금하기]다', async () => {
      await agree(page);
      await page.getByRole('button', { name: '결제하기' }).click();
      await expect(
        confirmDialog(page).getByRole('button', { name: '주문하고 토스로 송금하기' }),
      ).toBeVisible();
    });
    await step('누르면 주문이 만들어지고 완료 화면에 토스 송금과 입금정보가 있다', async () => {
      await confirmDialog(page).getByRole('button', { name: '주문하고 토스로 송금하기' }).click();
      await expect(page.getByRole('heading', { name: '주문 접수 완료!' })).toBeVisible();
      await expectTransfer();
      await expect(page.getByTestId('deposit-amount')).toBeVisible();
    });
    await step('주문상세(같은 주문)에서도 다시 송금할 수 있다', async () => {
      await page.goto(new URL(page.url()).pathname);
      await expect(page.getByRole('region', { name: '결제정보', exact: true })).toBeVisible();
      await expectTransfer();
      await page.getByTestId(phone ? 'toss-link' : 'toss-qr').scrollIntoViewIfNeeded();
    });
  },
);

scenario.manual('CHK-7', '실기기에서 토스 송금 화면이 열리고 은행 · 계좌 · 금액이 채워진다', {
  kind: '정상',
  basis: ['plan P7 완료 기준 V(토스 실기기)', 'backend-questions B3', 'design-requests Q341'],
  how: 'iPhone · 안드로이드에서 두둥 티켓 체크아웃 → [토스간편송금] → 주문. ① 토스가 저절로(또는 버튼으로) 열리는지 ② 은행 · 계좌 · 금액이 채워지는지 ③ PC 완료 화면의 QR이 기본 카메라로 열리는지 ④ 카카오톡 안에서 연 화면에서도 되는지 ⑤ 토스가 없는 기기에서 화면이 막히지 않는지. 은행이 비면 `toss-transfer.ts`의 은행 표를 고친다.',
});

scenario(
  'CHK-8',
  '무료 승인형은 결제 블록 없이 [신청하기] → 다이얼로그 없이 주문 완료',
  {
    kind: '정상',
    summary:
      '무료는 같은 레이아웃에서 결제정보 · 결제방식을 뺀다(plan P7 ④). 모바일은 결제금액도 없고, PC 최종 결제정보 패널은 티켓금액 0 원 · 총 결제금액 "무료"(GUI `2301:45615`, Design Sync #464). CTA는 [신청하기](GUI `2301:45615` — Design Sync #561).',
    basis: [
      'plan P7 GUI ③④',
      'tech-decisions §19 3분기',
      'GUI 2301:45615 [WEB] 공연결제 - 무료티켓',
    ],
  },
  async ({ page, step }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto(href(CHECKOUT_TICKET.freeApproval));
    const desktop = (page.viewportSize()?.width ?? 0) >= 1024;
    await step('결제정보 · 결제방식이 없고 CTA가 [신청하기]다(PC는 금액 "무료")', async () => {
      await expect(page.getByRole('button', { name: '신청하기' })).toBeVisible();
      // 본문 결제정보 블록(PC 오른쪽 "최종 결제정보" 패널과 이름이 겹쳐 exact)
      await expect(page.getByRole('region', { name: '결제정보', exact: true })).toHaveCount(0);
      await expect(page.getByText('결제방식')).toHaveCount(0);
      if (desktop) {
        const amount = page.getByRole('region', { name: '결제금액' });
        await expect(amount.getByText('0 원')).toBeVisible();
        await expect(page.getByTestId('checkout-amount')).toHaveText('무료');
        await expect(amount.getByText('옵션금액')).toHaveCount(0);
      } else {
        await expect(page.getByText('결제금액')).toHaveCount(0);
      }
      await expect(page.getByText('호스트 승인 후 확정', { exact: true })).toBeVisible();
    });
    await step('답을 채우고 동의 뒤 [신청하기]를 누르면 바로 주문 완료다', async () => {
      await page.getByRole('textbox', { name: '응원하는 멤버' }).fill('보컬');
      await agree(page);
      await page.getByRole('button', { name: '신청하기' }).click();
      await expect(page.getByRole('heading', { name: '주문 접수 완료!' })).toBeVisible();
      await expect(
        page.getByText('티켓 승인 여부는 티켓 페이지에서 확인 가능합니다!'),
      ).toBeVisible();
    });
  },
);

scenario(
  'CHK-9',
  '무료 선착순은 "신청 즉시 확정"이고, 신청하면 "티켓이 발급됐어요"',
  {
    kind: '정상',
    summary: '즉시 발급 문구는 GUI에 없어 정했다(Figma 코멘트 939:28045).',
    basis: ['tech-decisions §19 3분기', 'Figma 코멘트 939:28045'],
  },
  async ({ page, step }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto(href(CHECKOUT_TICKET.freeFcfs));
    await step('승인방식이 "신청 즉시 확정"이고, 신청하면 발급 안내다', async () => {
      await expect(page.getByText('신청 즉시 확정')).toBeVisible();
      await agree(page);
      await page.getByRole('button', { name: '신청하기' }).click();
      await expect(page.getByRole('heading', { name: '주문 완료!' })).toBeVisible();
      await expect(
        page.getByText('티켓이 발급됐어요. 티켓 페이지에서 확인해 주세요!'),
      ).toBeVisible();
    });
  },
);

scenario(
  'CHK-10',
  '주문 완료 주소를 새로고침해도 같은 화면이고, 없는(남의) 주문 주소는 찾을 수 없음',
  {
    kind: '에러',
    summary: '완료 화면은 G11/O-3을 다시 읽는다(tech-decisions §3). 없는 주문은 공용 404 안내.',
    basis: ['plan P7 완료 기준 L(새로고침)', 'patterns §11 404'],
  },
  async ({ page, step }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto(href(CHECKOUT_TICKET.freeFcfs));
    await agree(page);
    await page.getByRole('button', { name: '신청하기' }).click();
    await expect(page.getByRole('heading', { name: '주문 완료!' })).toBeVisible();
    await step('새로고침해도 주문 완료!', async () => {
      await page.reload();
      await expect(page.getByRole('heading', { name: '주문 완료!' })).toBeVisible();
    });
    await step('없는 주문 주소는 "주문을 찾을 수 없어요"', async () => {
      await page.goto('/orders/mock-order-missing?created=1');
      await expect(page.getByText('주문을 찾을 수 없어요')).toBeVisible();
    });
  },
);

// ─── 주문 생성 에러(patterns §24 P7 행) ────────────────────────

const formErrors = [
  ['CHK-11', 'Ticket_Item_400_1', '재고 부족', ORDER_ERROR_REASONS.Ticket_Item_400_1[1]],
  ['CHK-12', 'Ticket_Item_400_6', '1인 제한(발급 기준)', ORDER_ERROR_REASONS.Ticket_Item_400_6[1]],
  ['CHK-13', 'Order_400_15', '승인형 1인 제한', ORDER_ERROR_REASONS.Order_400_15[1]],
  ['CHK-14', 'Order_400_22', '입금자명 오류', ORDER_ERROR_REASONS.Order_400_22[1]],
  ['CHK-15', 'Order_400_23', '옵션 답변 오류', ORDER_ERROR_REASONS.Order_400_23[1]],
] as const;

for (const [id, code, what, message] of formErrors) {
  scenario(
    id,
    `[주문 완료하기] 뒤 ${code}(${what})면 다이얼로그가 닫히고 서버 문구가 토스트로 뜬다`,
    {
      kind: '에러',
      summary:
        '서버 문구 그대로 토스트(사용자 결정 2026-12-27, Q98 — 폼 위 상자 없음). 재고 계열은 GP-5·O-0을 다시 읽는다. 모바일 토스트는 하단 버튼을 가리지 않는다.',
      basis: ['patterns §24 P7', 'checkout-errors.ts', 'design-requests Q98'],
      mocks: orderHandlers.createFails(code),
      viewports: ['mobile'],
    },
    async ({ page, step }) => {
      await setMockSession(page, 'loggedIn');
      await page.goto(href(CHECKOUT_TICKET.paidNoOptions));
      await agree(page);
      await step(`[결제하기] → [주문 완료하기]를 누르면 토스트 "${message}"`, async () => {
        await page.getByRole('button', { name: '결제하기' }).click();
        await confirmDeposit(page);
        await expect(confirmDialog(page)).toBeHidden();
        await expectToastAboveCta(page, message, '결제하기');
        await expect(page).toHaveURL(/\/checkout\?/);
      });
    },
  );
}

scenario(
  'CHK-16',
  '같은 주문 처리 중(Order_400_26)이면 토스트만 — [신청하기]를 다시 누르면 같은 키로 주문 완료',
  {
    kind: '에러',
    summary:
      'Backend #914 답 1(#923) — 무료 선착순 확정 중이면 `Order_400_26`, 잠시 뒤 같은 `Idempotency-Key`로 다시. 서버 문구 토스트만 띄우고 [신청하기]를 다시 누를 수 있다(Q98 — 상자 · [다시 시도] 없앰). 같은 키라 중복 주문이 생기지 않는다.',
    basis: ['patterns §24 P7 Order_400_26', 'Backend #914 답 1', 'design-requests Q98'],
    viewports: ['mobile'],
  },
  async ({ page, step, mockApi }) => {
    mockApi.use(...orderHandlers.createFailsOnce('Order_400_26'));
    await setMockSession(page, 'loggedIn');
    await page.goto(href(CHECKOUT_TICKET.freeFcfs));
    await agree(page);
    await step('[신청하기]를 누르면 체크아웃에 남고 서버 문구 토스트', async () => {
      await page.getByRole('button', { name: '신청하기' }).click();
      await expectToastAboveCta(page, ORDER_ERROR_REASONS.Order_400_26[1], '신청하기');
      await expect(page.getByRole('checkbox', { name: HOST_CHECK })).toBeDisabled();
      await expect(page).toHaveURL(/\/checkout\?/);
    });
    await step('처리가 끝난 뒤 [신청하기]를 다시 누르면 주문 완료', async () => {
      await page.getByRole('button', { name: '신청하기' }).click();
      await expect(page.getByRole('heading', { name: '주문 완료!' })).toBeVisible();
    });
  },
);

scenario(
  'CHK-16b',
  '주문 응답이 끊겨도(서버는 만듦) [결제하기]를 다시 누르면 확인 창 없이 같은 주문을 받아 중복되지 않는다',
  {
    kind: '에러',
    summary:
      '이슈 #92-4 · Backend #923 — 응답을 받지 못하면 "주문 결과를 확인하지 못했어요. 다시 눌러도 주문이 중복되지 않아요." 토스트. 칸은 잠긴 채 [결제하기]만 살아 있고, 다시 보낼 때 같은 `Idempotency-Key`라 서버가 앞 주문을 돌려준다 — 주문 생성 요청은 2번, 주문은 1개.',
    basis: ['이슈 #92-4', 'Backend #914 답 1(#923)', 'checkout-errors.ts ORDER_UNCERTAIN'],
    viewports: ['mobile'],
  },
  async ({ page, step, mockApi }) => {
    // 첫 주문 요청은 서버까지 보내 주문을 만들게 하고(route.fetch) 브라우저에는 응답을 끊는다 — 그 뒤는 그대로
    const sent: { key?: string; body: string | null }[] = [];
    await page.route('**/api/v2/me/orders', async (route) => {
      const request = route.request();
      if (request.method() !== 'POST') return route.continue();
      sent.push({ key: request.headers()['idempotency-key'], body: request.postData() });
      if (sent.length > 1) return route.continue();
      await route.fetch();
      await route.abort('internetdisconnected');
    });
    await setMockSession(page, 'loggedIn');
    await page.goto(href(CHECKOUT_TICKET.paidNoOptions));
    await agree(page);
    await step('[결제하기] → [주문 완료하기] — 응답이 끊기면 토스트', async () => {
      await page.getByRole('button', { name: '결제하기' }).click();
      await confirmDeposit(page);
      await expect(confirmDialog(page)).toBeHidden();
      await expectToastAboveCta(
        page,
        '주문 결과를 확인하지 못했어요. 다시 눌러도 주문이 중복되지 않아요.',
        '결제하기',
      );
    });
    await step('결과를 알 때까지 결제방식 · 동의가 잠기고 [결제하기]만 누를 수 있다', async () => {
      await expect(page.getByRole('radio', { name: '계좌이체' })).toBeChecked();
      await expect(page.getByRole('radio', { name: '토스간편송금' })).toBeDisabled();
      await expect(page.getByRole('checkbox', { name: HOST_CHECK })).toBeDisabled();
      await expect(page.getByRole('button', { name: '결제하기' })).toBeEnabled();
    });
    await step(
      '[결제하기] → 확인 창 없이 같은 주문으로 완료 화면(같은 키 · 같은 본문)',
      async () => {
        await page.getByRole('button', { name: '결제하기' }).click();
        await expect(page.getByRole('heading', { name: '주문 접수 완료!' })).toBeVisible();
        const posts = mockApi
          .calls()
          .filter((c) => c.method === 'POST' && c.path === '/api/v2/me/orders');
        expect(posts).toHaveLength(2);
        expect(sent[1]).toEqual(sent[0]);
      },
    );
  },
);

let stalePrice = true;
scenario(
  'CHK-16c',
  '주문하는 사이 금액이 바뀌면(Order_400_31) 주문하지 않고 새 금액을 보여 준다 — 입력은 그대로',
  {
    kind: '에러',
    summary:
      '화면이 보여 준 총액(`expectedTotalAmount`)이 서버 계산과 다르면 주문이 만들어지지 않는다. 확인 창을 닫고 O-0을 다시 읽어 새 총 결제금액을 그린 뒤 서버 문구 토스트. 자동으로 다시 주문하지 않는다.',
    basis: ['백엔드 #1069 2번(PR #1073)', '보안 검토 L3', 'patterns §24 P7 Order_400_31'],
    mocks: [
      http.get('*/api/v2/events/:eventId/ticket-items/:ticketItemId/checkout', () => {
        if (!stalePrice) return undefined;
        const { ticket } = findCheckoutTicket(101, CHECKOUT_TICKET.paidNoOptions);
        return HttpResponse.json(envelope.ok(toCheckout({ ...ticket!, price: 1000 })));
      }),
    ],
  },
  async ({ page, step, mockApi }) => {
    // 10초 안의 같은 주문은 중복으로 보아 금액을 대조하지 않는다
    resetOrderStore();
    stalePrice = true;
    await setMockSession(page, 'loggedIn');
    await page.goto(href(CHECKOUT_TICKET.paidNoOptions));
    await agree(page);
    await step('확인 창에 옛 금액(1,000원)', async () => {
      await page.getByRole('button', { name: '결제하기' }).click();
      await expect(confirmDialog(page)).toContainText('총 결제금액1,000 원');
    });
    await step('[입금완료] → 창이 닫히고 토스트와 새 금액, 동의는 그대로', async () => {
      stalePrice = false;
      await confirmDeposit(page);
      await expect(confirmDialog(page)).toBeHidden();
      await expect(page.getByText(ORDER_ERROR_REASONS.Order_400_31[1])).toBeVisible();
      await expect(page.getByText('1,000 원', { exact: true })).toHaveCount(0);
      await expect(page.getByRole('checkbox', { name: HOST_CHECK })).toBeChecked();
      expect(
        mockApi.calls().filter((c) => c.method === 'POST' && c.path === '/api/v2/me/orders'),
      ).toHaveLength(1);
    });
  },
);

scenario(
  'CHK-17',
  '공연이 시작돼 예매할 수 없으면(Event_400_6) 공연 상세로 돌아가고 토스트가 남는다',
  {
    kind: '에러',
    summary: '오픈 전·시작 후는 상세로 돌려보낸다(patterns §24 P7 Event_400_5·6).',
    basis: ['patterns §24 P7 Event_400_5 · Event_400_6'],
    mocks: orderHandlers.createFails('Event_400_6'),
    viewports: ['mobile'],
  },
  async ({ page, step }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto(href(CHECKOUT_TICKET.paidNoOptions));
    await agree(page);
    await step('[결제완료]를 누르면 상세로 가고 서버 문구 토스트', async () => {
      await page.getByRole('button', { name: '결제하기' }).click();
      await confirmDeposit(page);
      await expect(page).toHaveURL(/\/events\/101$/);
      await expect(page.getByText(ORDER_ERROR_REASONS.Event_400_6[1])).toBeVisible();
    });
  },
);

scenario(
  'CHK-18',
  '무료 선착순 확정 실패면 토스트가 뜨고 다시 신청할 수 있다',
  {
    kind: '에러',
    summary:
      '확정 실패는 주문이 아니라 에러로 온다(FAILED 주문은 사용자에게 보이지 않음). 재고 코드라 재고 문구가 나온다.',
    basis: ['plan P7 L(무료 선착순 확정 실패)', 'checkout-errors.ts'],
    mocks: orderHandlers.freeFcfsConfirmFails,
    viewports: ['mobile'],
  },
  async ({ page, step }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto(href(CHECKOUT_TICKET.freeFcfs));
    await agree(page);
    await step('[신청하기]를 누르면 토스트가 뜨고 버튼은 다시 눌린다', async () => {
      await page.getByRole('button', { name: '신청하기' }).click();
      await expectToastAboveCta(page, ORDER_ERROR_REASONS.Ticket_Item_400_1[1], '신청하기');
      await expect(page.getByRole('button', { name: '신청하기' })).toBeEnabled();
    });
  },
);

let orderRejected = false;
scenario(
  'CHK-19',
  '백엔드가 주문 동의를 거절(Agreement_400_1)하면 동의가 풀리고 다시 체크해 주문한다',
  {
    kind: '에러',
    summary:
      '동의 강제 켠 백엔드에서 첫 주문이 400 Agreement_400_1(옛 문구 화면 등) → 다이얼로그가 닫히고 서버 문구 토스트 + 동의 두 칸이 풀리고 첫 동의 칸으로 간다. 다시 체크하면 강제 백엔드를 통과한다.',
    basis: ['백엔드 #905 1-1', 'design-requests Q42 ②·③', 'patterns §24 Agreement_400_1'],
    mocks: [
      http.post('*/api/v2/me/orders', () => {
        if (orderRejected) return undefined;
        orderRejected = true;
        return HttpResponse.json(
          envelope.error(400, 'Agreement_400_1', ORDER_ERROR_REASONS.Agreement_400_1[1]),
          { status: 400 },
        );
      }),
      ...orderHandlers.agreementEnforced,
    ],
  },
  async ({ page, step }) => {
    orderRejected = false;
    await setMockSession(page, 'loggedIn');
    await page.goto(href(CHECKOUT_TICKET.paidNoOptions));
    await agree(page);
    await step('[결제완료] → 거절되면 토스트가 뜨고 동의 칸이 풀린다', async () => {
      await page.getByRole('button', { name: '결제하기' }).click();
      await confirmDeposit(page);
      await expect(confirmDialog(page)).toBeHidden();
      await expect(page.getByText(ORDER_ERROR_REASONS.Agreement_400_1[1])).toBeVisible();
      await expect(page.getByRole('checkbox', { name: HOST_CHECK })).not.toBeChecked();
      await expect(page.getByRole('checkbox', { name: /환불\/취소 규정/ })).not.toBeChecked();
      await expect(page.getByRole('checkbox', { name: HOST_CHECK })).toBeFocused();
      await expect(page).toHaveURL(/\/checkout\?/);
    });
    await step('다시 체크하고 내면 주문 완료', async () => {
      await page.getByRole('checkbox', { name: HOST_CHECK }).click();
      await page.getByRole('checkbox', { name: /환불\/취소 규정/ }).click();
      await page.getByRole('button', { name: '결제하기' }).click();
      await confirmDeposit(page);
      await expect(page).toHaveURL(/\/orders\/mock-order-[^/?]+\?created=1$/);
    });
  },
);

scenario(
  'CHK-20',
  '주문 동의 칸 — 호스트 제공 동의는 판매정보 안(체크 전 막힘 · 모바일은 처음 닫힘), 두둥티켓 고지 세 가지는 판매정보에 늘 보이고 입금 확인 다이얼로그에는 체크가 없다',
  {
    kind: '정상',
    summary:
      'GUI 판매정보(`564:4156` — Design Sync #415): ② 호스트 제공 동의(legal-copy B-1 원문, 두둥은 ", 입금자명·환불 계좌") — 모바일은 줄 왼쪽 체크 + ⌄로 펴는 회색 상자(처음 닫힘), PC는 늘 펼침. 미체크로 누르면 줄 아래 오류. 결제방식은 처음에 안 고름. ③ 두둥티켓 고지 세 가지(판매정보 동의 문구 · 2026-12)는 접힌 채로도 보이고 환불/취소 규정 동의로 기록한다(#682 · #584 3번). 무료에는 없다.',
    basis: [
      '백엔드 #905 1-1',
      'design-requests Q42 ②·③',
      'legal-copy B-1 · 판매정보 동의 문구 2026-12',
      'Design Sync #349 · #415 · #682',
      '이슈 #584 3번',
    ],
  },
  async ({ page, step, testInfo }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto(href(CHECKOUT_TICKET.paidNoOptions));
    await step(
      '결제방식을 안 고르고 환불 규정만 체크하고 누르면 결제방식 · 호스트 제공 동의 오류',
      async () => {
        await page.getByRole('checkbox', { name: /환불\/취소 규정/ }).click();
        await page.getByRole('button', { name: '결제하기' }).click();
        await expect(page.getByText('결제방식을 선택해 주세요')).toBeVisible();
        // 첫 오류 칸(결제방식)의 첫 버튼으로 포커스가 간다(묶음 div는 포커스를 못 받는다 — tap-review)
        await expect(
          page.getByRole('radiogroup', { name: '결제방식' }).getByRole('radio').first(),
        ).toBeFocused();
        await expect(page.getByText('개인정보 제공에 동의해 주세요')).toBeVisible();
        await expect(page.getByRole('checkbox', { name: HOST_CHECK })).toHaveAccessibleDescription(
          '개인정보 제공에 동의해 주세요',
        );
        await expect(confirmDialog(page)).toBeHidden();
      },
    );
    await step(
      '판매정보에 제공받는 자 · 항목(두둥은 입금자명·환불 계좌) · 보유기간 — 모바일은 처음 닫힘이라 ⌄로 편다(#415), PC는 늘 보인다',
      async () => {
        const saleInfo = page.getByRole('region', { name: '판매정보' });
        if (testInfo.project.name !== 'desktop') {
          await expect(saleInfo.getByText(/^제공받는 자:/)).toHaveCount(0);
          await page.getByRole('button', { name: '호스트에게 개인정보 제공 동의 내용' }).click();
        }
        await expect(
          saleInfo.getByText(/^제공받는 자: 고스락 제37회 정기공연의 호스트$/),
        ).toBeVisible();
        await expect(page.getByText(/^항목: .*입금자명·환불 계좌$/)).toBeVisible();
        await expect(
          page.getByText('보유기간: 공연 종료 후 6개월 (두둥티켓 입금·환불 내역은 3년)'),
        ).toBeVisible();
      },
    );
    await step('두둥티켓 고지 세 가지가 판매정보에 늘 보인다', async () => {
      const saleInfo = page.getByRole('region', { name: '판매정보' });
      for (const item of DUDOONG_NOTICE_ITEMS) {
        await expect(saleInfo.getByText(item)).toBeVisible();
      }
      await saleInfo.getByText(DUDOONG_NOTICE_ITEMS[0]).scrollIntoViewIfNeeded();
    });
    await step('체크하면 입금 확인 다이얼로그 — 고지 · 체크 없이 [입금완료]', async () => {
      await page.getByRole('radio', { name: '계좌이체' }).click();
      await page.getByRole('checkbox', { name: HOST_CHECK }).click();
      await page.getByRole('button', { name: '결제하기' }).click();
      await expect(confirmDialog(page)).toBeVisible();
      await expect(confirmDialog(page).getByRole('checkbox')).toHaveCount(0);
      await expect(confirmDialog(page).getByRole('button', { name: '입금완료' })).toBeEnabled();
    });
    await step('무료 티켓에는 고지가 없다', async () => {
      await page.goto(href(CHECKOUT_TICKET.freeFcfs));
      await expect(page.getByRole('button', { name: '신청하기' })).toBeVisible();
      for (const item of DUDOONG_NOTICE_ITEMS) await expect(page.getByText(item)).toHaveCount(0);
    });
  },
);

scenario(
  'CHK-21',
  '판매정보 — 중개자 문장 · 호스트 환불 기준 · 이용약관은 늘 보이고, 취소·환불 규정은 모바일에서 ⌄로 편다(#415)',
  {
    kind: '정상',
    summary:
      '약관 제24조① · 제3조③ 예매 확인 화면 중개자 지위. GUI 규정 목록 아래(옛 하단 바 — Q151). 모바일 판매정보는 처음 닫힘(#415) — 중개자 문장은 약관상 늘 보여야 해 접히는 영역 밖. 취소 기한은 모바일만 한 줄 "{공연 시작 일시} 이전까지"(운영 답 B76-1), PC는 목록 1번뿐.',
    basis: ['legal-copy A-5 · A-7', 'v1-additions C-3', 'Design Sync #349 · #415'],
  },
  async ({ page, step, testInfo }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto(
      checkoutHref(101, { ticketItemId: CHECKOUT_TICKET.paidNoOptions, quantity: 1 }),
    );
    await step('규정 상자에 "두둥은 통신판매중개자로서 … 호스트에게 있습니다."', async () => {
      // 모바일은 판매정보 안 환불/취소 규정 동의 줄의 ⌄(#415 — 처음 닫힘), PC는 오른쪽 판매정보 패널 머리(#363 — 처음 펼침)
      const desktop = testInfo.project.name === 'desktop';
      const saleInfo = page.getByRole('region', { name: '판매정보' });
      if (desktop) {
        await expect(page.getByRole('button', { name: '판매정보' })).toHaveAttribute(
          'aria-expanded',
          'true',
        );
      } else {
        const policy = page.getByRole('button', {
          name: 'DUDOONG 구매 및 환불/취소 규정 내용',
        });
        await expect(policy).toHaveAttribute('aria-expanded', 'false');
        // 닫혀 있어도 중개자 문장은 보인다(A-5)
        await expect(
          saleInfo.getByText(
            '두둥은 통신판매중개자로서 공연의 당사자가 아니며, 공연에 관한 의무와 책임은 호스트에게 있습니다.',
          ),
        ).toBeVisible();
        await expect(saleInfo.getByText(/이전까지$/)).toHaveCount(0);
        await policy.click();
        await expect(policy).toHaveAttribute('aria-expanded', 'true');
        await expect(
          saleInfo.getByText(/^\d{4}\.\d{2}\.\d{2} \(.\) \d{2}:\d{2} 이전까지$/),
        ).toBeVisible();
      }
      if (desktop) await expect(saleInfo.getByText('취소 기한', { exact: true })).toHaveCount(0);
      await expect(saleInfo.getByText(/^취소 기한: 공연 시작 전까지/)).toBeVisible();
      await expect(saleInfo.getByRole('link', { name: '호스트 환불 기준' })).toHaveAttribute(
        'href',
        '/events/101',
      );
      await expect(saleInfo.getByRole('link', { name: '이용약관' })).toHaveAttribute(
        'href',
        '/meta/term',
      );
      await expect(
        saleInfo.getByText(
          '두둥은 통신판매중개자로서 공연의 당사자가 아니며, 공연에 관한 의무와 책임은 호스트에게 있습니다.',
        ),
      ).toBeVisible();
      await expect(
        page.getByRole('checkbox', {
          name: /주문내용과 환불\/취소 규정/,
        }),
      ).toBeVisible();
    });
  },
);

scenario(
  'CHK-22',
  '판매정보 동의(모바일 #415) — 전체 동의 · 호스트 제공 동의 · 환불/취소 규정 동의 세 줄, 체크 왼쪽 · 처음 닫힘, 전체 동의가 둘을 같이 켠다',
  {
    kind: '정상',
    summary:
      'GUI `564:4156`(Design Sync #415): ○ 전체 동의* · ○ 호스트에게 개인정보 제공 동의* · ○ 환불/취소 규정 동의*(글자는 확정 문구 "주문내용과 …" — GUI "DUDOONG 구매 및 환불/취소 규정 동의"와 의도된 차이), 아래 두 줄은 각 ⌄로 내용을 편다(처음 닫힘). 결제하기 위(하단 바) 동의 줄은 없다. 전체 동의는 화면 편의 칸(서버에 보내지 않음) — 켜면 두 동의가 켜지고, 하나를 끄면 전체 동의도 꺼진다. 전체 동의 줄은 체크만 — ⌄ 없음(디자이너 Figma 코멘트 2036079117). PC 패널은 Q273 답 전이라 지금 판.',
    basis: [
      'GUI 564:4156 · 567:9316 · 567:9159 · 567:8532',
      'Design Sync #415',
      'Figma 코멘트 2036079117(전체 동의 ⌄ 없앰)',
      'design-requests Q273',
    ],
    viewports: ['mobile'],
  },
  async ({ page, step }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto(href(CHECKOUT_TICKET.paidWithOptions, 3));
    const saleInfo = page.getByRole('region', { name: '판매정보' });
    const all = saleInfo.getByRole('checkbox', { name: '전체 동의' });
    const host = saleInfo.getByRole('checkbox', { name: HOST_CHECK });
    const refund = saleInfo.getByRole('checkbox', { name: /주문내용과 환불\/취소 규정/ });
    await step(
      '처음엔 세 줄 모두 꺼져 있고 닫혀 있다 · 결제방식도 안 골랐다 · 하단 바에 동의 줄이 없다',
      async () => {
        await saleInfo.scrollIntoViewIfNeeded();
        for (const box of [all, host, refund]) await expect(box).not.toBeChecked();
        // 전체 동의 줄은 체크만 — ⌄ 없음(디자이너 코멘트 2036079117)
        await expect(saleInfo.getByRole('button', { name: '전체 동의 내용' })).toHaveCount(0);
        for (const name of [
          '호스트에게 개인정보 제공 동의 내용',
          'DUDOONG 구매 및 환불/취소 규정 내용',
        ]) {
          await expect(saleInfo.getByRole('button', { name })).toHaveAttribute(
            'aria-expanded',
            'false',
          );
        }
        await expect(
          page.getByRole('radio', { checked: true }).filter({ hasText: /계좌이체|토스간편송금/ }),
        ).toHaveCount(0);
        // 환불/취소 규정 동의는 판매정보 안 한 칸뿐 — 하단 바에 따로 없다
        await expect(page.getByRole('checkbox', { name: /주문내용과/ })).toHaveCount(1);
        await expect(refund).toHaveCount(1);
      },
    );
    await step('전체 동의를 켜면 두 동의가 켜지고, 하나를 끄면 전체 동의도 꺼진다', async () => {
      await all.click();
      await expect(host).toBeChecked();
      await expect(refund).toBeChecked();
      await host.click();
      await expect(all).not.toBeChecked();
      await host.click();
      await expect(all).toBeChecked();
    });
    await step('아래 두 줄의 ⌄는 각자 내용을 편다', async () => {
      await saleInfo.getByRole('button', { name: '호스트에게 개인정보 제공 동의 내용' }).click();
      await expect(saleInfo.getByText(/^제공받는 자:/)).toBeVisible();
      await expect(saleInfo.getByText(/이전까지$/)).toHaveCount(0);
      await saleInfo.getByRole('button', { name: 'DUDOONG 구매 및 환불/취소 규정 내용' }).click();
      await expect(saleInfo.getByText(/이전까지$/)).toBeVisible();
    });
  },
);

scenario(
  'CHK-EXPIRED',
  '주문하는 사이 로그인이 풀리면 계좌를 보이지 않거나, 주문이 접수됐는지 알려 준다',
  {
    kind: '에러',
    summary:
      '[결제하기]에서 로그인을 먼저 확인한다. 확인 창을 연 뒤 풀렸으면 만료 화면이 "아직 접수되지 않았어요"를, 결과를 모르던 주문을 다시 보내다 풀렸으면 "접수됐을 수 있어요"를 더한다. 두 번 주문 · 두 번 입금하지 않게 둘을 나눈다.',
    basis: ['이슈 #783', 'patterns §24 P7'],
  },
  async ({ page, step }) => {
    const open = async () => {
      await setMockSession(page, 'loggedIn');
      await page.goto(href(CHECKOUT_TICKET.paidNoOptions, 2));
      await agree(page);
    };
    const cta = page.getByRole('button', { name: '결제하기' });
    const login = async () => {
      await page.getByRole('button', { name: '카카오 로그인' }).click();
      await page.getByRole('link', { name: '기존 사용자로 로그인', exact: true }).click();
    };

    await step('[결제하기] 전에 풀렸으면 확인 창 없이 만료 화면 — 주문 안내 없음', async () => {
      await open();
      await page.context().clearCookies();
      await cta.click();
      await expect(page).toHaveURL(/\/login\/expired\?redirect=[^&]+$/);
      await expect(page.getByText('로그인이 만료됐어요. 다시 로그인해 주세요.')).toBeVisible();
      await expect(page.getByText(/^주문이/)).toHaveCount(0);
    });
    await step('확인 창에서 풀렸으면 "주문이 아직 접수되지 않았어요"', async () => {
      await open();
      await cta.click();
      await expect(confirmDialog(page)).toBeVisible();
      await page.context().clearCookies();
      await confirmDeposit(page);
      await expect(page.getByText(/^주문이 아직 접수되지 않았어요/)).toBeVisible();
    });
    await step('다시 로그인하면 같은 티켓 · 수량의 주문서', async () => {
      await login();
      await expect(page.getByText('(2/2)', { exact: true })).toBeVisible();
      await expect(page).toHaveURL(href(CHECKOUT_TICKET.paidNoOptions, 2));
    });
    await step('응답이 끊긴 주문을 다시 보내다 풀리면 "이미 접수됐을 수 있어요"', async () => {
      await open();
      let posts = 0;
      await page.route('**/api/v2/me/orders', async (route) => {
        if (route.request().method() !== 'POST' || ++posts > 1) return route.fallback();
        await route.fetch();
        await route.abort('connectionreset');
      });
      await cta.click();
      await confirmDeposit(page);
      await expect(page.getByText(/^주문 결과를 확인하지 못했어요/)).toBeVisible();
      await expect(confirmDialog(page)).toHaveCount(0);
      await page.context().clearCookies();
      await cta.click();
      await expect(page.getByText(/^주문이 이미 접수됐을 수 있어요/)).toBeVisible();
    });
    await step('로그인하면 주문내역으로 간다', async () => {
      await login();
      await expect(page).toHaveURL(/\/orders$/);
      await expect(page.getByRole('heading', { name: '주문내역' }).first()).toBeVisible();
    });
  },
);

scenario(
  'CHK-DONE-LAYOUT',
  '주문 완료 묶음은 머리 아래 세로 가운데, PC 그림 200 · 버튼 180 두 개 사이 24',
  {
    kind: '반응형',
    summary:
      'Ready `939:27829`(390) · `1989:32727`(1440) — 그림 · 문구 · 버튼 묶음이 화면 세로 가운데. PC는 그림 200(`img_예매완료`), 버튼 180 × 2 · 사이 24, 모바일은 사이 12(작업 #8).',
    basis: ['GUI 939:27829 · 1989:32727', 'ready-audit-2026-12-06-a 작업 #8'],
  },
  async ({ page, step, testInfo }) => {
    const desktop = testInfo.project.name === 'desktop';
    if (desktop) await page.setViewportSize({ width: 1440, height: 1024 });
    await setMockSession(page, 'loggedIn');
    await page.goto('/orders/mock-order-tickets-a?created=1');
    await step(
      '묶음이 화면 전체의 세로 가운데에 있다(머리 몫만큼 본문 가운데보다 위)',
      async () => {
        const main = page.getByRole('main');
        const list = page.getByRole('link', { name: '주문내역' });
        await expect(list).toBeVisible();
        const m = (await main.boundingBox())!;
        const img = (await main.locator('img').first().boundingBox())!;
        const btn = (await list.boundingBox())!;
        const groupCenter = (img.y + btn.y + btn.height) / 2;
        const offset = desktop ? TOP_BAR_HEIGHT : MOBILE_SCREEN_CENTER_OFFSET;
        expect(Math.abs(groupCenter - (m.y + (m.height - offset) / 2))).toBeLessThanOrEqual(2);
        if (desktop) expect(Math.round(img.width)).toBe(200);
      },
    );
    await step('두 버튼 사이 간격', async () => {
      const a = (await page.getByRole('link', { name: '주문내역' }).boundingBox())!;
      const b = (await page.getByRole('link', { name: '티켓 페이지로' }).boundingBox())!;
      expect(Math.round(b.x - (a.x + a.width))).toBe(desktop ? 24 : 12);
      if (desktop) expect(Math.round(a.width)).toBe(180);
    });
  },
);
