import type { Page } from '@playwright/test';

import { setMockSession } from '../../e2e/support/auth';
import { centerCard, toLayerTicket } from '../../e2e/support/carousel';
import {
  addCanceledTickets,
  CANCELED_ORDER_UUID,
  listMyTickets,
  NEW_APPROVED_ORDER_UUID,
  readMyTicket,
  resetTicketStore,
  SENT_GIFT_ID,
  setUnreadRefused,
  TICKET_UUID,
} from '../../src/api/__mocks__/fixtures/my-ticket';
import { P9_ORDER } from '../../src/api/__mocks__/fixtures/order';
import { myTicketHandlers } from '../../src/api/__mocks__/my-ticket.handlers';
import type { MyTicketDetail, MyTicketGroup, MyTicketState } from '../../src/api/my-ticket/schema';
import { MY_TICKET_STATES } from '../../src/api/my-ticket/schema';
import { envelope, expect, http, HttpResponse, scenario } from '../scenario';

/**
 * 티켓탭 · 입장 QR(plan P8 완료 기준 V). 근거는 GUI 섹션 `908:3276` 티켓페이지 GUI 적용(2026-11-01 Ready, 모바일 390) —
 * 사용가능 3종 이상 `2301:69830` · 한 주문 2장 이상 `2301:69515` · 입장 QR `2301:70415` · 선물중 `2301:72336` · 선물 취소 `2301:72442` ·
 * 입장완료 `2301:72670` · 선물 수신자 `2301:70074` · 반송 `2301:75077` · 승인거절 `2301:70229` · 승인대기 `2301:70290`(#30) · 공연중 `2301:70352` ·
 * 티켓 없음 `2301:69913`. #29(정렬 라벨 · 유료옵션 표시 제거) 반영.
 *
 * 범주 검토
 * - 크롤러: 해당 없음 — 보호 화면(`/tickets`, 브라우저 조회)
 * - 권한: 비로그인 → 로그인 이동은 e2e `tickets.spec`. 화면 안 권한 분기 없음([선물하기]는 T-2 `canGift`만 본다)
 * - 반응형: PC GUI 없음 — 모바일 배치를 가운데에(TIX-9에서 1280 확인)
 */

const TAB = '/tickets';

/** 묶음 카드를 가운데로 넘기고 눌러 입장 QR 층을 연다. 취소된 티켓은 이름이 "입장 QR 보기"가 아니다(`name`) */
async function openQr(page: Page, groupKey: string, name: string | RegExp = '입장 QR 보기') {
  const group = page.locator(`[id="group-${groupKey}"]`);
  await centerCard(group);
  await group.getByRole('button', { name }).click();
  const layer = page.getByRole('dialog', { name: '입장 QR' });
  await expect(layer).toBeVisible();
  return layer;
}

/** 묶음 카드를 가운데로만 */
async function center(page: Page, groupKey: string) {
  const group = page.locator(`[id="group-${groupKey}"]`);
  await centerCard(group);
  return group;
}

// ─── 11값 전부 — 상태마다 묶음 하나 ─────────────────────────────

const ORDER_ONLY: readonly MyTicketState[] = ['PENDING_APPROVE', 'REFUSED'];
/** 실제 mock 저장소에 있는 상태는 그 티켓의 T-2를, 없는 것(취소·환불 완료)은 승인 티켓을 고쳐서 */
const REAL_UUID: Partial<Record<MyTicketState, string>> = {
  APPROVED: TICKET_UUID.approved,
  GIFT_PENDING: TICKET_UUID.giftPending,
  GIFT_EXPIRED: TICKET_UUID.giftExpired,
  RECEIVED: TICKET_UUID.received,
  ENTERED: TICKET_UUID.entered,
  REFUND_REQUESTED: TICKET_UUID.refundRequested,
};
const qaUuid = (state: MyTicketState) => `qa-${state.toLowerCase()}`;

function allStateGroups(): MyTicketGroup[] {
  const template = listMyTickets().groups.find((g) => g.groupKey === NEW_APPROVED_ORDER_UUID)!;
  const base = template.tickets[0]!;
  return MY_TICKET_STATES.map((state, i) => ({
    ...template,
    groupKey: `qa-${state}`,
    orderStatus: template.orderStatus,
    ticketName: `${i + 1}. ${state}`,
    counts: { [state]: ORDER_ONLY.includes(state) ? 2 : 1 },
    tickets: ORDER_ONLY.includes(state)
      ? []
      : [
          state === 'GIFT_SENT'
            ? {
                ...base,
                ticketUuid: null,
                issuedTicketNo: `QA${i + 1}`,
                state,
                giftState: 'SENT' as const,
                giftId: SENT_GIFT_ID,
              }
            : { ...base, ticketUuid: qaUuid(state), issuedTicketNo: `QA${i + 1}`, state },
        ],
  }));
}

function detailOf(uuid: string): MyTicketDetail | null {
  const state = MY_TICKET_STATES.find((s) => qaUuid(s) === uuid);
  if (!state) return null;
  const real = readMyTicket(REAL_UUID[state] ?? TICKET_UUID.approved)!;
  const synth = !REAL_UUID[state];
  return {
    ...real,
    ticketUuid: uuid,
    issuedTicketNo: `QA${MY_TICKET_STATES.indexOf(state) + 1}`,
    state,
    qrValue: synth ? null : real.qrValue && uuid,
    canGift: synth ? false : real.canGift,
  };
}

const allStateMocks = [
  http.get('*/api/v2/me/tickets/new-approved', () =>
    HttpResponse.json(envelope.ok({ hasNew: false, orderUuids: [] })),
  ),
  http.get('*/api/v2/me/tickets/:ticketUuid', ({ params }) => {
    const value = detailOf(String(params.ticketUuid));
    return value
      ? HttpResponse.json(envelope.ok(value))
      : HttpResponse.json(envelope.error(404, 'IssuedTicket_404_1'), { status: 404 });
  }),
  http.get('*/api/v2/me/tickets', () =>
    HttpResponse.json(envelope.ok({ groups: allStateGroups() })),
  ),
];

const CHIP: Record<MyTicketState, string> = {
  // 2매 주문도 칩 하나 · 개수 없음(GUI 2301:69515 — 사용자 결정 2026-11-08)
  PENDING_APPROVE: '승인대기',
  REFUSED: '승인거절',
  APPROVED: '승인완료',
  GIFT_PENDING: '선물 대기중',
  GIFT_EXPIRED: '선물 만료',
  GIFT_SENT: '선물완료',
  RECEIVED: '선물티켓',
  ENTERED: '입장 완료',
  CANCELED: '취소티켓',
  REFUND_REQUESTED: '환불 요청',
  REFUNDED: '환불 완료',
  UNKNOWN: '상태 확인 필요',
};

/** 취소된 티켓 — 어두운 카드 · "탭하여 입장 QR 보기" 없음 · 회색 그림(#697 · #698) */
const CANCELED_STATES: readonly MyTicketState[] = ['CANCELED', 'REFUND_REQUESTED', 'REFUNDED'];

/** 뒷면에 보이는 것 — QR · 선물중 · 입장 완료 · 안내 문구(P8-L) */
const BACK: Partial<Record<MyTicketState, RegExp>> = {
  APPROVED: /입장 QR을 찍어주세요/,
  RECEIVED: /입장 QR을 찍어주세요/,
  GIFT_PENDING: /선물중인 티켓/,
  ENTERED: /입장 완료 티켓/,
  GIFT_EXPIRED: /공연이 끝나 선물을 받을 수 없어요/,
  GIFT_SENT: /GIFT ACCEPTED선물완료 티켓/,
  CANCELED: /주문이 취소된 티켓/,
  REFUND_REQUESTED: /주문이 취소된 티켓/,
  REFUNDED: /주문이 취소된 티켓/,
};

scenario(
  'TIX-1',
  '티켓 state 11값이 카드 칩과 입장 QR 뒷면으로 모두 그려진다',
  {
    kind: '정상',
    summary:
      '상태마다 묶음 하나(T-1 mock). 승인 대기·거절은 티켓 없는 주문이라 칩만(탭해도 QR 없음 · "탭하여 입장 QR 보기" 없음). 나머지 9값은 카드를 눌러 뒷면 — QR(승인완료·선물티켓) · 선물중 · 입장 완료 · 안내 문구.',
    basis: ['plan P8 완료 기준 V "state 11값 렌더"', 'patterns §17', 'GUI 908:3276'],
    viewports: ['mobile'],
    mocks: allStateMocks,
  },
  async ({ page, step }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto(TAB);
    await expect(page.getByTestId('ticket-group')).toHaveCount(MY_TICKET_STATES.length);
    for (const state of MY_TICKET_STATES) {
      const back = BACK[state];
      await step(
        back
          ? `${state} — 칩 "${CHIP[state]}", 누르면 뒷면에 ${back.source}`
          : `${state} — 칩 "${CHIP[state]}", 티켓 없는 주문이라 QR 안내가 없다`,
        async () => {
          const group = await center(page, `qa-${state}`);
          await expect(group.getByTestId('state-chip')).toHaveCount(1);
          await expect(group.getByTestId('state-chip')).toHaveText(CHIP[state]);
          if (!back) {
            await expect(page.getByText('탭하여 입장 QR 보기')).toHaveCount(0);
            return;
          }
          const canceled = CANCELED_STATES.includes(state);
          await expect(page.getByText('탭하여 입장 QR 보기')).toHaveCount(canceled ? 0 : 1);
          const layer = await openQr(page, `qa-${state}`, canceled ? / 티켓/ : undefined);
          await expect(layer.getByTestId('ticket-back')).toContainText(back);
          if (state === 'APPROVED' || state === 'RECEIVED')
            await expect(layer.getByTestId('qr-value')).toBeVisible();
          else await expect(layer.getByTestId('qr-value')).toHaveCount(0);
        },
      );
      if (back) {
        await page.keyboard.press('Escape');
        await expect(page.getByRole('dialog', { name: '입장 QR' })).toHaveCount(0);
      }
    }
  },
);

scenario(
  'TIX-1b',
  '무료 선착순(즉시 발급) 묶음도 칩은 "승인완료"',
  {
    kind: '정상',
    summary:
      'T-1 `groups[].approvalRequired`(백엔드 #924 — 2.5.6)가 false여도 "승인완료"로 통일(디자이너 답 2026-12-26 — "발급 완료" 배지를 없앴다).',
    basis: ['design-requests Q74', 'Figma 코멘트 2059110716'],
    viewports: ['mobile'],
    mocks: [
      http.get('*/api/v2/me/tickets/new-approved', () =>
        HttpResponse.json(envelope.ok({ hasNew: false, orderUuids: [] })),
      ),
      http.get('*/api/v2/me/tickets', () =>
        HttpResponse.json(
          envelope.ok({
            groups: allStateGroups()
              .filter((g) => g.groupKey === 'qa-APPROVED')
              .map((g) => ({ ...g, approvalRequired: false })),
          }),
        ),
      ),
    ],
  },
  async ({ page, step }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto(TAB);
    await step('칩이 "승인완료"다', async () => {
      const group = page.getByTestId('ticket-group').first();
      await expect(group.getByTestId('state-chip')).toHaveText('승인완료');
    });
  },
);

scenario(
  'TIX-2',
  '들어가면 NEW 공지 바 · 첫 카드 · 공연명/일시/티켓 이름 · [주문상세], 정렬 라벨·유료옵션 금액은 없다',
  {
    kind: '정상',
    summary:
      'GUI 2301:69830 · 2301:70290(#30 승인대기 칩). 첫 묶음은 승인 대기 주문(2매 · 티켓 없음)이라 칩 "승인대기" 하나(개수 없음 — GUI 2301:69515, 사용자 결정 2026-11-08). #29 — "공연임박순" 라벨과 유료옵션 금액 표시가 없다.',
    basis: ['GUI 2301:69830 · 2301:70290', 'issue #29 · #30', 'plan P8 V 범위 "공지 바"'],
  },
  async ({ page, step }) => {
    resetTicketStore();
    await setMockSession(page, 'loggedIn');
    await page.goto(TAB);
    await step('NEW 공지 바와 첫 카드(칩 "승인대기" 하나)가 보인다', async () => {
      await expect(page.getByRole('status')).toContainText('NEW 티켓 주문이 승인되었습니다!');
      const first = page.getByTestId('ticket-group').first();
      await expect(first).toHaveAttribute('data-active', 'true');
      await expect(first.getByTestId('state-chip')).toHaveCount(1);
      await expect(first.getByTestId('state-chip')).toHaveText('승인대기');
      await expect(
        page.getByTestId('ticket-info').getByRole('link', { name: '주문상세' }),
      ).toBeVisible();
    });
    await step('정렬 라벨 "공연임박순"과 유료옵션 금액(+ 원)이 없다(#29)', async () => {
      await expect(page.getByText('공연임박순')).toHaveCount(0);
      await expect(page.getByText(/\+ [\d,]+원/)).toHaveCount(0);
    });
  },
);

scenario(
  'TIX-3',
  '[티켓보기 →]를 누르면 새로 승인된 주문 카드로 넘어가고, 한 주문 2장 이상은 겹친 카드 + 칩 하나',
  {
    kind: '정상',
    summary:
      'T-3 orderUuids[0] 묶음으로 캐러셀이 넘어간다. 그 주문은 3장(승인완료 · 선물 대기중 · 선물완료)이라 뒤에 기운 카드가 겹치고, 칩은 하나 · 개수 없이 지금 보는 티켓(1번째 — 승인완료)의 상태(GUI 2301:69515, 사용자 결정 2026-11-08 — 개수 칩 여러 개였던 와이어 대신).',
    basis: ['GUI 2301:69515', '사용자 결정 2026-11-08(디자인 확인 요청 1262:286)'],
  },
  async ({ page, step }) => {
    resetTicketStore();
    await setMockSession(page, 'loggedIn');
    await page.goto(TAB);
    await step('[티켓보기 →]를 누르면 그 주문 카드가 가운데로 온다', async () => {
      await page.getByRole('status').getByRole('link', { name: '티켓보기 →' }).click();
      const group = page.locator(`#group-${NEW_APPROVED_ORDER_UUID}`);
      await expect(group).toHaveAttribute('data-active', 'true');
      await expect(group.getByTestId('state-chip')).toHaveCount(1);
      await expect(group.getByTestId('state-chip')).toHaveText('승인완료');
      await expect(page.getByText('탭하여 입장 QR 보기')).toBeVisible();
    });
  },
);

scenario(
  'TIX-4',
  '카드를 누르면 입장 QR 층(1/3) — 넘기면 (2/3) 선물중 · (3/3) 선물완료, 바깥을 누르면 닫히고 카드 칩은 본 티켓 상태',
  {
    kind: '정상',
    summary:
      'GUI 2301:70415 · 2301:72336. 층을 열 때만 T-2(지금 칸 티켓만), 열면 공지 바가 Notice로 바뀐다(서버가 승인 알림을 읽음 처리). 바깥을 탭하면 닫힌다.',
    basis: [
      'plan P8 V 범위 "카드 스와이프(N/M 페이저) · QR 전체화면"',
      'GUI 2301:70415 · 2301:72336 · 2569:20190',
    ],
  },
  async ({ page, mockApi, step }) => {
    resetTicketStore();
    await setMockSession(page, 'loggedIn');
    await page.goto(TAB);
    const layer = await openQr(page, NEW_APPROVED_ORDER_UUID);
    // 전체 페이지 캡처는 화면 높이를 잠깐 바꿔 층의 캐러셀을 밀어낸다 — 층이 열린 단계는 보이는 화면만 찍는다
    const inLayer = { fullPage: false };
    await step(
      '(1/3) QR · 티켓 번호 · "입장 QR을 찍어주세요", 선물 버튼',
      async () => {
        await expect(layer.getByText('(1/3)')).toBeVisible();
        await expect(layer.getByTestId('qr-value')).toHaveAttribute(
          'data-value',
          TICKET_UUID.approved,
        );
        await expect(layer.getByRole('button', { name: '선물하기' })).toBeEnabled();
        // 승인 대기 주문이 있어 "Notice · 티켓 주문이 완료되었습니다!"(GUI 2301:70290, #483 — 🤖 판정)
        await expect(page.getByTestId('notice-default')).toHaveAttribute('data-notice', 'PENDING');
        await expect(page.getByTestId('notice-default')).toContainText(
          'Notice 티켓 주문이 완료되었습니다!',
        );
      },
      inLayer,
    );
    await step(
      '다음 티켓으로 넘기면 (2/3) 선물중인 티켓 · [선물 취소]',
      async () => {
        await toLayerTicket(layer, 2);
        await expect(layer.getByText('(2/3)')).toBeVisible();
        await expect(layer.getByTestId('qr-notice')).toHaveText('선물중인 티켓');
        // 티켓 번호 자리는 'GIFT SENT'(GUI 2301:72336, #474)
        await expect(layer.getByText('GIFT SENT')).toBeVisible();
        await expect(layer.getByRole('button', { name: '선물 취소' })).toBeVisible();
      },
      inLayer,
    );
    await step(
      '(3/3) 선물완료 티켓 — GIFT ACCEPTED, 꺼진 [선물 취소](흰 바탕)',
      async () => {
        await toLayerTicket(layer, 3);
        await expect(layer.getByText('(3/3)')).toBeVisible();
        await expect(layer.getByTestId('qr-notice')).toHaveText('선물완료 티켓');
        // 티켓 번호 자리는 'GIFT ACCEPTED'(GUI 2569:20190, #685)
        await expect(layer.getByText('GIFT ACCEPTED')).toBeVisible();
        const giftButton = layer.getByRole('button', { name: '선물 취소' });
        await expect(giftButton).toBeDisabled();
        await expect(giftButton).toHaveCSS('background-color', 'rgb(255, 255, 255)');
        // 아이콘 옆에 글자를 붙이지 않는다(#684)
        await expect(giftButton).toHaveText('');
      },
      inLayer,
    );
    await step(
      '바깥(공연명 아래 빈 곳)을 누르면 층이 닫히고, 카드 칩은 마지막에 본 티켓(선물완료) 하나',
      async () => {
        await page.mouse.click(10, 10);
        await expect(page.getByRole('dialog', { name: '입장 QR' })).toHaveCount(0);
        const chip = page
          .locator(`[id="group-${NEW_APPROVED_ORDER_UUID}"]`)
          .getByTestId('state-chip');
        await expect(chip).toHaveCount(1);
        await expect(chip).toHaveText('선물완료');
        const details = mockApi
          .calls()
          .filter((c) => /^\/api\/v2\/me\/tickets\/(?!new-approved)/.test(c.path))
          .map((c) => c.path);
        expect(details).toContain(`/api/v2/me/tickets/${TICKET_UUID.approved}`);
      },
    );
  },
);

scenario(
  'TIX-5',
  '선물중 티켓의 [선물 취소] → 확인 시트 → 취소 완료 화면 → 티켓탭에서 QR이 돌아온다',
  {
    kind: '정상',
    summary:
      'GUI 2301:72442 확인 시트(DS BottomSheet로 구현 — Figma 코멘트) → 2301:72564 선물 취소 완료(P8b-V). DG-2 성공 → T-2 다시 읽어 QR.',
    basis: ['GUI 2301:72336 · 2301:72442 · 2301:72564', 'plan P8b L 범위 회수(DG-2)'],
    viewports: ['mobile'],
  },
  async ({ page, step }) => {
    resetTicketStore();
    await setMockSession(page, 'loggedIn');
    await page.goto(TAB);
    const layer = await openQr(page, NEW_APPROVED_ORDER_UUID);
    await toLayerTicket(layer, 2);
    await expect(layer.getByText('(2/3)')).toBeVisible();
    await step('[선물 취소]를 누르면 "선물을 취소할까요?" 시트', async () => {
      await layer.getByRole('button', { name: '선물 취소' }).click();
      const sheet = page.getByRole('dialog', { name: '선물을 취소할까요?' });
      await expect(sheet).toBeVisible();
      // GUI 2301:72552(#475) — 버튼은 [선물 취소하기] 하나(옛 [아니요] 없음) · [선물 링크 다시 보기](이슈 #106 §1)
      await expect(sheet.getByText('확인을 누르시면 해당 티켓 선물이 취소돼요.')).toBeVisible();
      await expect(sheet.getByRole('button', { name: '아니요' })).toHaveCount(0);
      await expect(sheet.getByRole('button', { name: '선물 링크 다시 보기' })).toBeVisible();
    });
    await step(
      '[선물 취소하기]를 누르면 층이 닫히고 "선물 취소 완료" 화면(알림을 약속하지 않는다)',
      async () => {
        await page.getByRole('button', { name: '선물 취소하기' }).click();
        await expect(page.getByRole('heading', { name: '선물 취소 완료' })).toBeVisible();
        await expect(
          page.getByText('선물 링크는 만료되고, 티켓은 내 티켓으로 돌아와요.'),
        ).toBeVisible();
        await expect(page.getByRole('dialog', { name: '입장 QR' })).toHaveCount(0);
      },
    );
    await step('[티켓 페이지로] → 다시 열면 그 티켓에 QR이 보인다', async () => {
      await page.getByRole('button', { name: '티켓 페이지로' }).click();
      const again = await openQr(page, NEW_APPROVED_ORDER_UUID);
      // 층은 마지막으로 본 칸(2/3)으로 다시 열린다
      await expect(again.getByText('(2/3)')).toBeVisible();
      await expect(page.getByTestId('qr-value')).toHaveAttribute(
        'data-value',
        TICKET_UUID.giftPending,
      );
    });
  },
);

scenario(
  'TIX-4p',
  'PC 입장 QR — 여러 장이면 카드 양옆 [이전 티켓] · [다음 티켓] 원형 버튼으로 넘긴다',
  {
    kind: '정상',
    summary:
      'GUI 2322:89404(#503) — PC는 이웃 카드를 숨기고 DS Button round(이전 Disabled · 다음 Secondary)로 넘긴다. 처음 칸에서는 [이전]이 꺼진다.',
    basis: ['GUI 2322:89142 · 2322:89404'],
    viewports: ['desktop'],
  },
  async ({ page, step }) => {
    resetTicketStore();
    await setMockSession(page, 'loggedIn');
    await page.goto(TAB);
    const layer = await openQr(page, NEW_APPROVED_ORDER_UUID);
    await step('(1/3)에서 [이전 티켓]은 꺼지고 [다음 티켓]은 켜진다', async () => {
      await expect(layer.getByText('(1/3)')).toBeVisible();
      await expect(layer.getByRole('button', { name: '이전 티켓' })).toBeDisabled();
      await expect(layer.getByRole('button', { name: '다음 티켓' })).toBeEnabled();
    });
    await step('[다음 티켓] → (2/3) GIFT SENT, [이전 티켓]이 켜진다', async () => {
      await layer.getByRole('button', { name: '다음 티켓' }).click();
      await expect(layer.getByText('(2/3)')).toBeVisible();
      await expect(layer.getByText('GIFT SENT')).toBeVisible();
      await expect(layer.getByRole('button', { name: '이전 티켓' })).toBeEnabled();
    });
    await step('[이전 티켓] → (1/3)로 돌아온다', async () => {
      await layer.getByRole('button', { name: '이전 티켓' }).click();
      await expect(layer.getByText('(1/3)')).toBeVisible();
    });
  },
);

scenario(
  'TIX-5b',
  '선물중 티켓 — 취소 시트의 [선물 링크 다시 보기]로 링크 화면을 다시 연다 · 뒤로가기로 시트만 닫으면 취소 요청 없음',
  {
    kind: '정상',
    summary:
      '이슈 #106 §1 ⭐ — 링크 생성 화면을 벗어나면 링크를 되찾을 수 없었다. T-2 `gift.linkPath`로 링크 생성 완료(908:13105)를 다시 띄운다(요청 없음).',
    basis: ['이슈 #106 §1', 'GUI 908:13105 · 2301:72552', 'design-requests Q80'],
    viewports: ['mobile'],
  },
  async ({ page, mockApi, step }) => {
    resetTicketStore();
    await setMockSession(page, 'loggedIn');
    await page.goto(TAB);
    const layer = await openQr(page, NEW_APPROVED_ORDER_UUID);
    await toLayerTicket(layer, 2);
    const sheet = page.getByRole('dialog', { name: '선물을 취소할까요?' });
    await step('뒤로가기는 시트만 닫는다(취소 요청 없음 · 층은 그대로 — patterns §6)', async () => {
      await layer.getByRole('button', { name: '선물 취소' }).click();
      await expect(sheet).toBeVisible();
      await page.goBack();
      await expect(sheet).toHaveCount(0);
      await expect(layer).toBeVisible();
      expect(mockApi.calls().filter((c) => c.method === 'DELETE')).toEqual([]);
    });
    await step('[선물 링크 다시 보기] → 링크 생성 완료 화면에 같은 링크', async () => {
      await layer.getByRole('button', { name: '선물 취소' }).click();
      await sheet.getByRole('button', { name: '선물 링크 다시 보기' }).click();
      await expect(page.getByRole('heading', { name: '선물 링크 생성 완료!' })).toBeVisible();
      await expect(page.getByTestId('gift-link')).toHaveAttribute('data-value', /\/gifts\/.+$/);
      expect(mockApi.calls().filter((c) => c.method !== 'GET' && c.path.includes('gift'))).toEqual(
        [],
      );
    });
  },
);

scenario(
  'TIX-6',
  '받은 티켓의 [선물 반환] → 확인 시트 → 반송 완료 화면 → 티켓탭에서 카드가 사라진다',
  {
    kind: '정상',
    summary:
      'GUI 2301:70074 · 2301:75077 → 2301:75256 선물 반송 완료(P8b-V). PG-6 성공 → 층을 닫고 목록 다시 읽기(받은 티켓 묶음이 없어진다).',
    basis: ['GUI 2301:70074 · 2301:75077 · 2301:75256', 'plan P8b L 범위 반환(PG-6)'],
    viewports: ['mobile'],
  },
  async ({ page, step }) => {
    resetTicketStore();
    await setMockSession(page, 'loggedIn');
    await page.goto(TAB);
    const received = listMyTickets().groups.find((g) => g.orderUuid === null)!;
    const layer = await openQr(page, received.groupKey);
    await step('(1/1) QR과 [선물 반환] 버튼', async () => {
      await expect(layer.getByText('(1/1)')).toBeVisible();
      await expect(layer.getByTestId('qr-value')).toBeVisible();
      await layer.getByRole('button', { name: '선물 반환' }).click();
      await expect(page.getByRole('dialog', { name: '선물을 돌려주시겠어요?' })).toBeVisible();
    });
    await step('[선물 돌려주기]를 누르면 층이 닫히고 "선물 반송 완료" 화면', async () => {
      await page.getByRole('button', { name: '선물 돌려주기' }).click();
      await expect(page.getByRole('dialog', { name: '입장 QR' })).toHaveCount(0);
      await expect(page.getByRole('heading', { name: '선물 반송 완료' })).toBeVisible();
      await expect(page.getByRole('link', { name: '다른 공연 둘러보기' })).toHaveAttribute(
        'href',
        '/',
      );
    });
    await step('[티켓 페이지로]를 누르면 받은 티켓 카드가 없다', async () => {
      await page.getByRole('button', { name: '티켓 페이지로' }).click();
      await expect(page.locator(`[id="group-${received.groupKey}"]`)).toHaveCount(0);
    });
  },
);

scenario(
  'TIX-7',
  '티켓이 없으면 TIP 공지 바 · "이용 가능한 티켓이 없어요" · [공연 둘러보기]',
  {
    kind: '빈 상태',
    summary: 'GUI 2301:69913. [공연 둘러보기]는 공연홈(/)으로.',
    basis: ['GUI 2301:69913', 'plan P8 와이어 696:15456'],
    mocks: myTicketHandlers.empty,
  },
  async ({ page, step }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto(TAB);
    await step('빈 화면과 [공연 둘러보기]가 보인다', async () => {
      await expect(page.getByTestId('notice-default')).toContainText(
        'TIP 두둥에서 다양한 공연을 예매해보세요',
      );
      await expect(page.getByText('이용 가능한 티켓이 없어요')).toBeVisible();
      await expect(
        page.getByRole('main').getByRole('link', { name: '공연 둘러보기' }),
      ).toHaveAttribute('href', '/');
    });
  },
);

/** 지난 공연(90) 묶음과, 공연이 삭제된 묶음만 있는 목록 */
const onlyPastList = http.get('*/api/v2/me/tickets', () => {
  const { groups } = listMyTickets();
  return HttpResponse.json(
    envelope.ok({
      groups: [
        ...groups.filter((g) => g.event?.displayStatus === 'PAST'),
        ...groups
          .filter((g) => g.groupKey === NEW_APPROVED_ORDER_UUID)
          .map((g) => ({ ...g, event: null })),
      ],
    }),
  );
});

scenario(
  'TIX-7a',
  '지난 공연 티켓은 캐러셀에 없다 — 다가오는 공연 묶음만',
  {
    kind: '정상',
    summary:
      '공연 당일 자정이 지난 티켓은 보이지 않는다(디자이너 답 2026-12-26). 지난 티켓은 주문내역 → 주문상세에서 본다.',
    basis: ['design-requests Q64', 'Figma 코멘트 2059110716'],
    viewports: ['mobile'],
  },
  async ({ page, step }) => {
    resetTicketStore();
    await setMockSession(page, 'loggedIn');
    await page.goto(TAB);
    await step('서버 목록에는 있는 지난 공연 묶음이 화면에는 없다', async () => {
      const { groups } = listMyTickets();
      const past = groups.filter((g) => g.event?.displayStatus === 'PAST');
      expect(past.length).toBeGreaterThan(0);
      await expect(page.getByTestId('ticket-group')).toHaveCount(groups.length - past.length);
      for (const g of past) await expect(page.locator(`[id="group-${g.groupKey}"]`)).toHaveCount(0);
    });
  },
);

scenario(
  'TIX-7b',
  '지난 공연 · 삭제된 공연 티켓뿐이면 빈 화면',
  {
    kind: '빈 상태',
    summary: '숨길 묶음만 남으면 티켓이 없을 때와 같은 화면(GUI 2301:69913).',
    basis: ['design-requests Q64', 'GUI 2301:69913'],
    mocks: [onlyPastList],
  },
  async ({ page, step }) => {
    resetTicketStore();
    await setMockSession(page, 'loggedIn');
    await page.goto(TAB);
    await step('"이용 가능한 티켓이 없어요"가 보이고 카드가 없다', async () => {
      await expect(page.getByText('이용 가능한 티켓이 없어요')).toBeVisible();
      await expect(page.getByTestId('ticket-group')).toHaveCount(0);
    });
  },
);

scenario(
  'TIX-8',
  '목록을 못 읽으면 에러 화면과 [다시 시도]',
  {
    kind: '에러',
    summary: 'T-1 5xx → 화면 경계(AsyncBoundary)의 다시 시도.',
    basis: ['patterns §24 P8', 'patterns §11'],
    viewports: ['mobile'],
    mocks: myTicketHandlers.listServerError,
  },
  async ({ page, step }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto(TAB);
    await step('에러 안내와 [다시 시도]가 보인다', async () => {
      await expect(page.getByRole('button', { name: /다시 시도/ })).toBeVisible();
    });
  },
);

scenario(
  'TIX-9',
  'PC(1280)에서도 모바일 배치가 가운데에 — 카드를 누르면 입장 QR 층',
  {
    kind: '반응형',
    summary: 'PC GUI 없음(Figma 코멘트) — 공지 바 390 가운데, 캐러셀은 화면 폭 전체.',
    basis: ['gui-screens §3 1024부터 PC', 'implementation-log P8-V 결정'],
    viewports: ['desktop'],
  },
  async ({ page, step }) => {
    resetTicketStore();
    await setMockSession(page, 'loggedIn');
    await page.goto(TAB);
    await step('공지 바와 첫 카드가 가운데에 보인다', async () => {
      await expect(page.getByRole('status')).toBeVisible();
      await expect(page.getByTestId('ticket-group').first()).toHaveAttribute('data-active', 'true');
    });
    await step('승인 주문 카드를 누르면 입장 QR 층', async () => {
      const layer = await openQr(page, NEW_APPROVED_ORDER_UUID);
      await expect(layer.getByTestId('qr-value')).toBeVisible();
    });
  },
);

scenario(
  'TIX-9t',
  'PC(1440)는 맨 위에 페이지 제목 "티켓 페이지", 모바일은 제목이 보이지 않는다',
  {
    kind: '반응형',
    summary:
      'GUI 2322:88643 · 2322:88448 · 2322:88725(#537~#539) — 제목 24 · 700 가운데, 위 40 · 공지 바까지 16. 모바일 Ready에는 제목이 없어 읽기 전용(h1).',
    basis: ['GUI 2371:43664 제목', 'Design Sync #537 · #538 · #539'],
  },
  async ({ page, step, testInfo }) => {
    resetTicketStore();
    await setMockSession(page, 'loggedIn');
    if (testInfo.project.name === 'desktop')
      await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(TAB);
    const title = page.getByRole('heading', { level: 1, name: '티켓 페이지' });
    await expect(title).toBeAttached();
    if (testInfo.project.name !== 'desktop') {
      await step('모바일은 제목이 화면에 없다(읽기 프로그램에만)', async () => {
        expect((await title.boundingBox())?.height ?? 0).toBeLessThanOrEqual(1);
      });
      return;
    }
    await step('제목이 공지 바 위 가운데에 24 · 700으로 보이고, 공지 바까지 16', async () => {
      await expect(title).toBeVisible();
      await expect(title).toHaveCSS('font-size', '24px');
      await expect(title).toHaveCSS('font-weight', '700');
      // 로딩 스피너도 status라 공지 바(data-notice)를 기다린다
      const noticeBar = page.locator('[data-notice]');
      await expect(noticeBar).toBeVisible();
      const t = await title.boundingBox();
      const bar = await noticeBar.boundingBox();
      // 제목 상자 = 위 40 + 글자 + 아래 8, 공지 바 영역 위 8
      expect(Math.round((bar?.y ?? 0) - ((t?.y ?? 0) + (t?.height ?? 0)))).toBe(8);
    });
  },
);

scenario.manual('TIX-10', '실제 폰에서 카드 스와이프 · QR 판독 · 화면 밝기', {
  kind: '반응형',
  basis: ['plan P8 V 범위', 'P13b QR-8(실기기 판독)'],
  how: 'D2 스테이징 뒤 iPhone Safari · Android Chrome에서 티켓탭 카드를 손가락으로 넘기고, 입장 QR을 호스트 스캐너(/hosting/events/:id/qr)로 찍어 입장 처리되는지 본다.',
});

// ─── 공지 바 변형(Q55 — 백엔드 #905 §2-2) ─────────────────────────

scenario(
  'TIX-11',
  '거절 공지 바 — "티켓 주문이 거절·취소되었습니다." + [티켓보기]는 주문 상세(O-3)로, 열면 풀린다',
  {
    kind: '정상',
    summary:
      'T-3 `refusedOrderUuids`(2.5.4)가 있으면 승인 공지보다 먼저 거절 바. [티켓보기] → /orders/{uuid}. 그 상세를 열면 서버가 풀어 다음 T-3에서 빠지고, 남은 승인 공지가 보인다.',
    basis: [
      'GUI 2301:70229 승인거절',
      'backend #905 §2-2 · V2NewApprovedResponse(#908)',
      'design-requests Q55 — 우선순위 🤖 거절 > 승인 > 공연 중 > 기본',
    ],
  },
  async ({ page, step }) => {
    resetTicketStore();
    setUnreadRefused([P9_ORDER.refusedDeposit]);
    await setMockSession(page, 'loggedIn');
    await page.goto(TAB);
    const bar = page.getByRole('status');
    await step('승인 공지가 있어도 거절 바가 먼저 보인다', async () => {
      await expect(bar).toContainText('NEW 티켓 주문이 거절·취소되었습니다.');
      // 390에서 [티켓보기 →]와 겹치지 않고 한 줄에 들어간다
      const text = await bar.getByText('티켓 주문이 거절·취소되었습니다.').boundingBox();
      const link = await bar.getByRole('link', { name: '티켓보기 →' }).boundingBox();
      expect(text!.x + text!.width).toBeLessThanOrEqual(link!.x);
      await expect(bar.getByRole('link', { name: '티켓보기 →' })).toHaveAttribute(
        'href',
        `/orders/${P9_ORDER.refusedDeposit}`,
      );
    });
    await step('[티켓보기]를 누르면 그 주문 상세(거절)가 열린다', async () => {
      await bar.getByRole('link', { name: '티켓보기 →' }).click();
      await expect(page).toHaveURL(new RegExp(`/orders/${P9_ORDER.refusedDeposit}$`));
      await expect(page.getByRole('main')).toContainText('거절');
    });
    await step('티켓탭으로 돌아오면 거절 바가 풀리고 승인 바가 보인다', async () => {
      await page.goto(TAB);
      await expect(page.getByRole('status')).toContainText('NEW 티켓 주문이 승인되었습니다!');
    });
  },
);

/** 첫 묶음(승인 주문 a)의 공연을 진행 중으로 — 서버 `displayStatus`가 요청 시점에 시작 ≤ 지금 < 종료로 정한다 */
const ongoingList = http.get('*/api/v2/me/tickets', () => {
  const { groups } = listMyTickets();
  return HttpResponse.json(
    envelope.ok({
      groups: groups.map((g) =>
        g.groupKey === NEW_APPROVED_ORDER_UUID && g.event
          ? { ...g, event: { ...g.event, displayStatus: 'ONGOING' } }
          : g,
      ),
    }),
  );
});

scenario(
  'TIX-12',
  '공연 중 공지 바 — 새 소식이 없고 내 티켓의 공연이 진행 중이면 "공연이 시작되었습니다!"',
  {
    kind: '정상',
    summary:
      '서버 값이 없다(#905 §2-2) — T-1 `event.displayStatus === ONGOING`인 묶음(티켓 있음)이 있으면. 승인 공지가 있으면 승인이 먼저.',
    basis: ['GUI 2301:70352 공연중', 'backend #905 §2-2', 'design-requests Q55'],
    mocks: [ongoingList],
  },
  async ({ page, step }) => {
    resetTicketStore();
    await setMockSession(page, 'loggedIn');
    await page.goto(TAB);
    await step('승인 공지가 남아 있으면 승인 바가 먼저', async () => {
      await expect(page.getByRole('status')).toContainText('NEW 티켓 주문이 승인되었습니다!');
    });
    await step(
      '진행 중 공연 카드는 승인완료 칩 대신 "공연중 ON AIR" 하나(2301:70352)',
      async () => {
        // 칩은 가운데 카드에만 있다(GUI 2301:69515)
        const group = await center(page, NEW_APPROVED_ORDER_UUID);
        const chip = group.getByTestId('state-chip');
        await expect(chip).toHaveCount(1);
        await expect(chip).toHaveText('공연중 ON AIR');
      },
    );
    await step('승인 공지가 풀리면(T-2를 열면) 공연 중 바', async () => {
      readMyTicket(TICKET_UUID.approved);
      await page.reload();
      const bar = page.getByRole('status');
      await expect(bar).toContainText('NEW 공연이 시작되었습니다!');
      await expect(bar.getByRole('link')).toHaveCount(0);
    });
  },
);

scenario(
  'TIX-13',
  '운영 2.5.3 — T-3에 refusedOrderUuids 키가 없어도 승인 공지 바가 그대로',
  {
    kind: '에러',
    summary: '2.5.4 전용 필드는 운영에 없다 — 빈 배열로 읽고 기존 동작(승인 바).',
    basis: ['backend #905 머리(2.5.4는 스테이징에만)', 'api-contract G11/T-3'],
    viewports: ['mobile'],
    mocks: myTicketHandlers.noticeWithoutRefused,
  },
  async ({ page, step }) => {
    resetTicketStore();
    await setMockSession(page, 'loggedIn');
    await page.goto(TAB);
    await step('승인 바와 [티켓보기 →]', async () => {
      const bar = page.getByRole('status');
      await expect(bar).toContainText('NEW 티켓 주문이 승인되었습니다!');
      await expect(bar.getByRole('link', { name: '티켓보기 →' })).toBeVisible();
    });
  },
);

scenario(
  'TIX-14',
  '취소된 티켓은 정상 티켓 뒤에 — 어두운 카드 · "취소티켓", 누르면 회색 그림 · "주문이 취소된 티켓"',
  {
    kind: '정상',
    summary:
      'Design Sync #697 · #698. 티켓이 모두 취소된 묶음(취소 · 환불 요청 · 환불 완료)은 맨 뒤로. 정상 티켓이 섞인 묶음은 그대로. PC는 시안이 없어 같은 모양(🤖).',
    basis: ['GUI 2569:28871 · 2569:28930', 'design-requests Q336'],
  },
  async ({ page, step }) => {
    resetTicketStore();
    addCanceledTickets();
    await setMockSession(page, 'loggedIn');
    await page.goto(TAB);
    const { canceled, refunded, mixed } = CANCELED_ORDER_UUID;
    await step('취소된 묶음 셋이 맨 뒤, 섞인 묶음은 앞에 남는다', async () => {
      const groups = page.getByTestId('ticket-group');
      await expect(groups.first()).toBeVisible();
      const ids = await groups.evaluateAll((els) => els.map((el) => el.id));
      expect(new Set(ids.slice(-3))).toEqual(
        new Set([canceled, refunded, 'mock-order-tickets-e'].map((key) => `group-${key}`)),
      );
      expect(ids.slice(0, -3)).toContain(`group-${mixed}`);
    });
    const group = await center(page, canceled);
    await step('취소 카드 — 칩 "취소티켓" · 안내 문구 없음 · [주문상세]', async () => {
      await expect(group.getByTestId('state-chip')).toHaveText('취소티켓');
      await expect(page.getByText('탭하여 입장 QR 보기')).toHaveCount(0);
      await expect(
        page.getByTestId('ticket-info').getByRole('link', { name: '주문상세' }),
      ).toBeVisible();
    });
    await step(
      '누르면 (1/1) · 회색 티켓번호 · "주문이 취소된 티켓" · 꺼진 선물 버튼',
      async () => {
        const layer = await openQr(page, canceled, / 티켓/);
        await expect(layer.getByText('(1/1)')).toBeVisible();
        await expect(layer.getByTestId('qr-notice')).toHaveText('주문이 취소된 티켓');
        await expect(layer.getByTestId('qr-value')).toHaveCount(0);
        await expect(layer.getByRole('button', { name: '선물하기' })).toBeDisabled();
        await expect(layer.getByText('바깥을 탭하여 QR 끄기')).toBeVisible();
      },
      { fullPage: false },
    );
    resetTicketStore();
  },
);
