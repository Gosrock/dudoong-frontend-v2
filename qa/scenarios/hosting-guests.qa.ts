import type { Locator, Page, TestInfo } from '@playwright/test';

import { setMockSession } from '../../e2e/support/auth';
import { saveStoredEvent, storedEvent } from '../../src/api/__mocks__/event-store';
import { resetTicketStore as resetMyTicketStore } from '../../src/api/__mocks__/fixtures/my-ticket';
import { CHECKOUT_TICKET } from '../../src/api/__mocks__/fixtures/order';
import {
  GUEST_ORDER,
  patchGuestOrder,
  setBuyerInfoExpiredScenario,
  storedGuestOrder,
} from '../../src/api/__mocks__/guest-store';
import { resetHostMockState } from '../../src/api/__mocks__/host.handlers';
import { actAsRole } from '../../src/api/__mocks__/host-store';
import { resetHostingStore } from '../../src/api/__mocks__/hosting.handlers';
import { resetOrderStore } from '../../src/api/__mocks__/order.handlers';
import { checkoutHref } from '../../src/features/audience/checkout/model/checkout-params';
import { envelope, expect, scenario } from '../scenario';

/**
 * P13a-V 등록 후 대시보드 · 예매자 관리(plan P13a 완료 기준 V).
 * - 대시보드 등록 후 — **GUI** Ready `669:2787`(모바일) · `680:672`(1133) · `669:2972`(1280) · `712:1646`(1440) · `669:2350`(1920) ·
 *   `745:32726`(1440 판매 0). PC 캡처는 Figma 프레임 폭으로 찍는다(HG-3).
 * - 예매자 관리 — **GUI** Ready(2026-11-01, #110~#125): 주문 `980:24267`(1440) · `980:24474`(모바일) · 상태 `1029:4569`·`1029:4849`·
 *   `1029:5135` · 여러 개 선택 `1029:5422`·`989:693` · 주문 상세 `1029:6719`·`1029:7309`·`1029:7706`·`1029:6920`·`1029:7509`·`1029:7907`·
 *   `1029:8117`·`1029:8733` · 발급된 티켓 `1030:8054`·`1030:8955` · 환불 `1031:9189`·`1031:9567`·`1031:9948`. PC 캡처는 1440.
 *
 * 범주 검토
 * - 크롤러: 해당 없음 — 호스팅 센터(로그인 게이트 안, 서버 조회 없음)
 * - 에러: 코드별 분기(patterns §24 P13a)는 L 훅 테스트 · e2e `hosting-guests.spec`이 본다. 여기서는 목록 조회 실패 · 없는 주문(?order=)
 * - 반응형: 모든 시나리오 mobile · desktop(1440). 대시보드 PC 폭 4개는 HG-3
 */

const reset = () => {
  resetHostMockState();
  resetHostingStore();
  resetOrderStore();
  resetMyTicketStore();
};

const isDesktop = (testInfo: TestInfo) => testInfo.project.name === 'desktop';

async function setUp(page: Page, testInfo: TestInfo) {
  reset();
  if (isDesktop(testInfo)) await page.setViewportSize({ width: 1440, height: 1024 });
  await setMockSession(page, 'loggedIn');
}

const GUESTS = '/hosting/events/101/guests';
const detail = (page: Page) =>
  page.getByRole('dialog').filter({ has: page.getByTestId('order-detail') });

scenario(
  'HG-1',
  '등록 후 대시보드 — 통계 카드 4개 · 티켓 판매 정보(도넛) · 입장 현황 · 일정 패널',
  {
    kind: '정상',
    summary:
      '주문 건수(승인 대기 2 · 승인 완료 2 · 승인 거절 3 · 환불 요청 3), 도넛 가운데 총 판매 매수 · 범례 N장 · 총액, 입장 1/3(분모 = 발급 수, 왼쪽 — Ready 그대로, Q278 기본안). PC는 우측 일정 패널 v2(오늘 · 단계 타임라인).',
    basis: [
      'plan P13a 완료 기준 V(주문·티켓·판매금액)',
      'GUI 669:2787 · 712:1646 · 1905:3535 · 1868:2240(Design Sync #321 · #327 · #335)',
      'gui-screens §2 · §3 대시보드 PC 본문',
    ],
  },
  async ({ page, step, testInfo }) => {
    await setUp(page, testInfo);
    await step('등록된 공연의 대시보드를 열면 통계 카드 4개가 보인다', async () => {
      await page.goto('/hosting/events/101/dashboard');
      await expect(page.getByTestId('stat-pendingApprove')).toContainText('2건');
      await expect(page.getByTestId('stat-approved')).toContainText('2건');
      await expect(page.getByTestId('stat-refused')).toContainText('3건');
      await expect(page.getByTestId('stat-refundRequested')).toContainText('3건');
    });
    await step('티켓 판매 정보에 티켓별 범례(N장) · 총액, 입장 현황에 1/3이 보인다', async () => {
      const sales = page.getByTestId('sales');
      await expect(sales.getByRole('list', { name: '티켓별 판매' })).toBeVisible();
      await expect(sales.getByRole('list', { name: '티켓별 판매' })).toContainText(/\d+장/);
      await expect(sales).toContainText('총액');
      await expect(page.getByTestId('entrance')).toContainText('1/3');
      // 입장 숫자는 왼쪽(Ready 669:2787 · 712:1646 — Ready 전수조사 2026-12-06, Q278 기본안)
      const entranceBox = await page.getByTestId('entrance').boundingBox();
      const countBox = await page.getByTestId('entrance').getByText('1/3').boundingBox();
      expect(Math.round((countBox?.x ?? 0) - (entranceBox?.x ?? 0))).toBe(24);
      // 패딩 — 판매 위 24 · 아래 16(#402), 입장 위 24 · 아래 8(#403)
      await expect(sales).toHaveCSS('padding-top', '24px');
      await expect(sales).toHaveCSS('padding-bottom', '16px');
      await expect(page.getByTestId('entrance')).toHaveCSS('padding-top', '24px');
      await expect(page.getByTestId('entrance')).toHaveCSS('padding-bottom', '8px');
      await expect(page.getByRole('link', { name: 'QR 체크인 열기' })).toHaveAttribute(
        'href',
        '/hosting/events/101/qr',
      );
    });
    await step(
      '글자 크기 — PC는 한 단계 작게(Design Sync #408), 모바일은 그대로(669:2787)',
      async () => {
        const pc = isDesktop(testInfo);
        const sales = page.getByTestId('sales');
        const entrance = page.getByTestId('entrance');
        const fs = (pcV: string, mV: string) => (pc ? pcV : mV);
        // 제목 — PC Heading/sm-emph 16 · 모바일 Heading/md2-emph 18
        await expect(sales.getByRole('heading', { name: '티켓 판매 정보' })).toHaveCSS(
          'font-size',
          fs('16px', '18px'),
        );
        await expect(entrance.getByRole('heading', { name: '입장 현황' })).toHaveCSS(
          'font-size',
          fs('16px', '18px'),
        );
        // 입장 숫자 — PC 18 · 모바일 24, "QR 체크인 열기" — PC 14 · 모바일 16
        await expect(entrance.getByText('1/3')).toHaveCSS('font-size', fs('18px', '24px'));
        await expect(entrance.getByText('QR 체크인 열기')).toHaveCSS(
          'font-size',
          fs('14px', '16px'),
        );
        // 총액 — PC Label/md 14/500 · 모바일 Body/md 14/400
        await expect(sales.getByText('총액')).toHaveCSS('font-weight', fs('500', '400'));
        // 통계 숫자 — 모두 18(PC는 20 → 18), 아이콘 PC 28 · 모바일 32
        const stat = page.getByTestId('stat-pendingApprove');
        await expect(stat.getByText('2건')).toHaveCSS('font-size', '18px');
        expect((await stat.locator('img').boundingBox())?.width).toBe(pc ? 28 : 32);
        if (pc) {
          // 사이드바 메뉴(DS 사이드바 메뉴 2026-11-29) — 16 · 선택 700
          const nav = page.getByRole('navigation', { name: '공연 메뉴' });
          await expect(nav.getByRole('link', { name: '대시보드' })).toHaveCSS('font-size', '16px');
          await expect(nav.getByRole('link', { name: '대시보드' })).toHaveCSS('font-weight', '700');
          // 사이드바 공연명 `Heading/sm - emphasized` 16/700(712:1646 — Ready 전수조사 2026-12-06)
          await expect(
            page.getByTestId('event-card').getByText('고스락 제37회 정기공연'),
          ).toHaveCSS('font-size', '16px');
          await expect(page.locator('dl dt').first()).toHaveCSS('font-size', '14px');
        }
      },
    );
    if (isDesktop(testInfo)) {
      await step(
        'PC 우측 일정 패널에 "오늘 · M월 D일"과 단계가 있다(등록일 없음 → 등록 칸 없음, Q43)',
        async () => {
          const panel = page.getByRole('complementary', { name: '공연 일정' });
          await expect(panel).toContainText(/오늘 · \d+월 \d+일/);
          await expect(panel.getByText('진행 중')).toBeVisible();
          // 글자 크기(Design Sync #893) — 제목 18 · 오늘 14 · 단계 16 / 14
          await expect(panel.getByRole('heading', { name: '공연 일정' })).toHaveCSS(
            'font-size',
            '18px',
          );
          await expect(panel.getByText(/오늘 · /)).toHaveCSS('font-size', '14px');
          await expect(panel.getByText('공연 홍보 · 티켓 판매')).toHaveCSS('font-size', '16px');
          await expect(page.getByTestId('timeline-registered')).toHaveCount(0);
          await expect(page.getByTestId('timeline-promotion')).toHaveAttribute(
            'data-state',
            'current',
          );
          await expect(page.getByTestId('timeline-done')).toHaveAttribute('data-state', 'upcoming');
        },
      );
    }
    await step('환불 요청 카드를 누르면 예매자 관리 환불 탭으로 간다', async () => {
      await page.getByTestId('stat-refundRequested').click();
      await expect(page).toHaveURL(`${GUESTS}?tab=refunds`);
      await expect(page.getByTestId('refund-row')).toHaveCount(4);
    });
  },
);

scenario(
  'HG-2',
  '판매된 티켓이 없는 공연 — "아직 판매된 티켓이 없어요!" · 입장 0/0',
  {
    kind: '빈 상태',
    summary: '티켓 판매 정보 `판매 전` 변형, 입장 현황 분모(발급 수) 0이면 0/0과 빈 막대.',
    basis: ['plan P13a GUI(판매 0 `745:32726`)', 'plan P13a L 범위(발급 0이면 0/0)'],
  },
  async ({ page, step, testInfo }) => {
    await setUp(page, testInfo);
    await step('판매 0인 공연의 대시보드에 판매 전 문구와 0/0이 보인다', async () => {
      await page.goto('/hosting/events/103/dashboard');
      await expect(page.getByText('아직 판매된 티켓이 없어요!')).toBeVisible();
      await expect(page.getByTestId('entrance')).toContainText('0/0');
      await expect(page.getByTestId('stat-pendingApprove')).toContainText('0건');
    });
    if (isDesktop(testInfo)) {
      await step(
        'PC 판매 전 카드 높이 159 근처(745:32726 — Ready 전수조사 2026-12-06)',
        async () => {
          const h = (await page.getByTestId('sales').boundingBox())?.height ?? 0;
          expect(Math.abs(h - 159)).toBeLessThanOrEqual(2);
        },
      );
    }
  },
);

scenario(
  'HG-3',
  '대시보드 PC 폭 — 1133 · 1280 · 1920에서 3단 그대로, 우측 패널 286 · 335 · 388',
  {
    kind: '반응형',
    summary:
      'Figma 프레임 폭마다 캡처. 1024~1279도 3단(우측 패널을 내리지 않는다), 패널 폭만 바뀐다.',
    basis: ['gui-screens §3 실제 프레임에서 잰 폭', 'GUI 680:672 · 669:2972 · 669:2350'],
    viewports: ['desktop'],
  },
  async ({ page, step, testInfo }) => {
    await setUp(page, testInfo);
    await page.goto('/hosting/events/101/dashboard');
    await expect(page.getByTestId('stat-pendingApprove')).toBeVisible();
    for (const [width, height, panel] of [
      [1133, 744, 286],
      [1280, 832, 335],
      [1920, 1024, 388],
    ] as const) {
      await step(`${width} 폭에서 우측 일정 패널이 ${panel}px로 보인다`, async () => {
        await page.setViewportSize({ width, height });
        const box = await page.getByRole('complementary', { name: '공연 일정' }).boundingBox();
        expect(Math.round(box?.width ?? 0)).toBe(panel);
        // 머리 포스터 — 1024~1279는 120, 1280~ 176(680:672 — Ready 전수조사 2026-12-06)
        const poster = await page
          .locator('section[aria-labelledby="dashboard-title"] img')
          .first()
          .boundingBox();
        expect(Math.round(poster?.width ?? 0)).toBe(width < 1280 ? 120 : 176);
      });
    }
  },
);

scenario(
  'HG-4',
  '주문 탭 — 상태 칩 · 검색 · 표 → 행을 누르면 주문 상세(?order=), 환불 계좌와 수정일(updatedAt)',
  {
    kind: '정상',
    summary:
      'GUI 표(PC 주문 번호 · 주문자 · 티켓 수 · 결제 금액 · 주문 일시 · 상태 ›, 모바일 주문자 · 티켓 수 · 상태 ›). 승인 대기 행은 체크박스 + [거절][승인]. 매니저는 환불 정보(은행 · 계좌번호 · 예금주 · 수정일)를 본다.',
    basis: [
      'plan P13a 완료 기준 V(환불 계좌 updatedAt)',
      'GUI 980:24267 · 980:24474 · 1029:8522',
      'patterns §6 ?order=',
    ],
  },
  async ({ page, step, testInfo }) => {
    await setUp(page, testInfo);
    await step('예매자 관리를 열면 주문 9건과 상태 칩 건수가 보인다', async () => {
      await page.goto(GUESTS);
      await expect(page.getByTestId('order-row')).toHaveCount(10);
      await expect(page.getByTestId('status-ALL')).toHaveText('전체 10');
      await expect(page.getByTestId('status-PENDING_APPROVE')).toHaveText('승인 대기 2');
    });
    await step('승인 대기 칩을 누르면 승인 대기 주문만 남는다', async () => {
      await page.getByTestId('status-PENDING_APPROVE').click();
      await expect(page.getByTestId('order-row')).toHaveCount(2);
      await page.getByTestId('status-ALL').click();
      await expect(page.getByTestId('order-row')).toHaveCount(10);
    });
    await step(
      '환불 요청 주문 행을 누르면 상세가 열리고 환불 계좌 · 계좌 수정일이 보인다',
      async () => {
        await page.getByTestId('order-row').filter({ hasText: '윤나리' }).click();
        await expect(page).toHaveURL(new RegExp(`${GUESTS}\\?order=`));
        await expect(detail(page).getByTestId('detail-status')).toHaveText('주문 취소');
        await expect(detail(page).getByTestId('detail-refund-status')).toHaveText('환불 요청');
        await expect(detail(page).getByTestId('refund-account')).toBeVisible();
        await expect(detail(page).getByTestId('refund-account-updated')).not.toHaveText('—');
        await expect(detail(page).getByRole('button', { name: '환불 완료' })).toBeVisible();
      },
    );
    await step('뒤로가기를 누르면 상세만 닫힌다', async () => {
      await page.goBack();
      await expect(page).toHaveURL(GUESTS);
      await expect(detail(page)).toHaveCount(0);
    });
  },
);

scenario(
  'HG-5',
  '승인 대기 주문 거절 — 거절 사유(기타 - 직접 입력) · 두둥 주문 직접 환불 안내',
  {
    kind: '정상',
    summary:
      '[거절] → ‹ 거절 사유를 선택해 주세요. — 사유 4종 라디오(GUI 1029:6920), 기타는 100자 입력(#921), 두둥 주문이면 legal-copy C-3 노란 안내. [거절] → 승인 거절.',
    basis: ['plan P13a L(거절 PR-4 사유 4종)', 'GUI 1029:6920 · 1029:7114', 'legal-copy C-3'],
  },
  async ({ page, step, testInfo }) => {
    await setUp(page, testInfo);
    await step('토스 송금 승인 대기 주문을 열고 [거절]을 누르면 사유 단계가 보인다', async () => {
      await page.goto(`${GUESTS}?order=${GUEST_ORDER.pendingToss}`);
      await detail(page).getByRole('button', { name: '거절', exact: true }).click();
      await expect(detail(page).getByRole('radiogroup', { name: '거절 사유' })).toBeVisible();
      await expect(detail(page).getByTestId('refuse-dudoong-notice')).toBeVisible();
      await expect(detail(page).getByRole('button', { name: '거절', exact: true })).toBeDisabled();
    });
    await step('기타 - 직접 입력에 문구를 쓰고 [거절]을 누르면 승인 거절이 된다', async () => {
      await detail(page).getByRole('radio', { name: '기타 - 직접 입력' }).click();
      await detail(page).getByLabel('기타 사유').fill('중복 주문');
      await detail(page).getByRole('button', { name: '거절', exact: true }).click();
      await expect(detail(page).getByTestId('detail-status')).toHaveText('승인 거절');
      await expect(detail(page)).toContainText('중복 주문');
    });
  },
);

scenario(
  'HG-6',
  '승인 → 승인 후 취소(사유) → 환불 탭에 환불 요청',
  {
    kind: '정상',
    summary:
      '승인 대기 주문 [승인] → 발급 티켓이 보인다. 승인 완료 주문 [주문 취소] → ‹ 주문 취소 사유(라디오 4개, GUI 1029:7509) → 주문 취소, 유료면 환불 탭에 환불 요청.',
    basis: [
      'plan P13a 완료 기준 L(승인 후 취소 → 환불 탭 REQUESTED)',
      'GUI 1029:7309 · 1029:7509 · 1029:8522',
      'legal-copy C-4',
    ],
  },
  async ({ page, step, testInfo }) => {
    await setUp(page, testInfo);
    await step('승인 대기 주문을 [승인]하면 승인 완료와 발급 티켓이 보인다', async () => {
      await page.goto(`${GUESTS}?order=${GUEST_ORDER.pendingTransfer}`);
      await detail(page).getByRole('button', { name: '승인' }).click();
      await expect(detail(page).getByTestId('detail-status')).toHaveText('승인 완료');
      await expect(detail(page).getByRole('region', { name: '발급 티켓' })).toBeVisible();
    });
    await step('[주문 취소]를 누르면 사유 라디오와 직접 환불 안내가 보인다', async () => {
      await detail(page).getByRole('button', { name: '주문 취소' }).click();
      await expect(detail(page).getByRole('radiogroup', { name: '취소 사유' })).toBeVisible();
      await expect(detail(page).getByTestId('cancel-dudoong-notice')).toBeVisible();
      await expect(detail(page).getByRole('button', { name: '주문 취소' })).toBeDisabled();
    });
    await step('사유를 고르고 [주문 취소]를 누르면 주문 취소 · 환불 요청이 된다', async () => {
      await detail(page).getByRole('radio', { name: '공연 일정 변경' }).click();
      await detail(page).getByRole('button', { name: '주문 취소' }).click();
      await expect(detail(page).getByTestId('detail-status')).toHaveText('주문 취소');
      await expect(detail(page).getByTestId('detail-refund-status')).toHaveText('환불 요청');
    });
    await step('환불 탭에 그 주문이 환불 요청으로 나타난다', async () => {
      await detail(page).getByRole('button', { name: '닫기' }).click();
      await page.getByRole('tab', { name: '환불' }).click();
      await expect(page.getByTestId('refund-row')).toHaveCount(5);
    });
  },
);

scenario(
  'HG-7',
  '발급된 티켓 탭 — 입장 칩 · 행 [입장 처리], 티켓 상세 [입장 처리] · [입장 취소]',
  {
    kind: '정상',
    summary:
      'GUI 표(PC 티켓 번호 · 티켓 · 주문자 · 주문 번호 · 발급 일시 · 체크인 ›, 모바일 주문자 · 티켓 · 체크인 ›). 입장 전은 [입장 처리](GUI대로 확인 없이 → "입장 처리했어요."), 입장 완료는 초록 칩. 행 → 티켓 상세. 입장 완료 상세의 [입장 취소] → 확인 → 상세가 닫히고 목록 위에 "입장 처리를 취소했어요." 토스트, 행은 입장 전(Q-3, 매니저 이상 · GUI #161 `1228:10719` · `1228:10669`).',
    basis: [
      'GUI 1030:8054 · 1030:8448 · 1030:8955 · 1030:9136 · 1030:9318 · 1228:10719 · 1228:10669(#161 입장 취소 완료)',
      '백엔드 #929 B37(Q-3 입장 취소 — 수동 입장 확인 팝업은 GUI대로 뺀다)',
    ],
  },
  async ({ page, step, testInfo }) => {
    await setUp(page, testInfo);
    await step('발급된 티켓 탭에 티켓 3장과 입장 칩이 보인다', async () => {
      await page.goto(`${GUESTS}?tab=tickets`);
      await expect(page.getByTestId('ticket-row')).toHaveCount(3);
      await expect(page.getByTestId('entrance-ALL')).toHaveText('전체 3');
      await expect(page.getByTestId('ticket-entrance')).toHaveText('입장 완료');
    });
    await step(
      '입장 전 행의 [입장 처리]를 누르면 확인 없이 "입장 처리했어요."와 입장 완료 칩',
      async () => {
        const row = page.getByTestId('ticket-row').filter({ hasText: 'T2000002' });
        await row.getByRole('button', { name: '입장 처리' }).click();
        await expect(page.getByText('입장 처리했어요.')).toBeVisible();
        await expect(page.getByRole('alertdialog')).toHaveCount(0);
        await expect(row.getByTestId('ticket-entrance')).toHaveText('입장 완료');
        await expect(page.getByTestId('entrance-DONE')).toHaveText('입장 완료 2');
      },
    );
    await step(
      '입장 전 티켓 행을 누르면 티켓 상세(티켓 정보 · 옵션 응답 · [입장 처리])',
      async () => {
        await page.getByTestId('ticket-row').filter({ hasText: 'T2000003' }).click();
        const detail = page.getByRole('dialog');
        await expect(page.getByTestId('ticket-detail')).toBeVisible();
        await expect(detail).toContainText('T2000003');
        await expect(detail.getByTestId('ticket-detail-entrance')).toHaveText('입장 전');
        await expect(detail.getByRole('region', { name: '티켓 정보' })).toBeVisible();
        await expect(detail.getByRole('button', { name: '입장 처리' })).toBeVisible();
      },
    );
    await step('상세의 [입장 처리]를 누르면 입장 완료로 바뀌고 [입장 취소]가 보인다', async () => {
      const detail = page.getByRole('dialog');
      await detail.getByRole('button', { name: '입장 처리' }).click();
      await expect(detail.getByTestId('ticket-detail-entrance')).toHaveText('입장 완료');
      await expect(detail.getByRole('button', { name: '입장 처리' })).toHaveCount(0);
      await expect(detail.getByRole('button', { name: '입장 취소' })).toBeVisible();
      await expect(page.getByTestId('entrance-DONE')).toHaveText('입장 완료 3');
    });
    await step(
      '[입장 취소] → "입장 처리를 취소할까요?" 확인 → 상세가 닫히고 토스트, 행은 [입장 처리]로 돌아간다',
      async () => {
        const detail = page.getByRole('dialog', { name: /T2000003/ });
        await detail.getByRole('button', { name: '입장 취소' }).click();
        const confirm = page.getByRole('alertdialog', { name: '입장 처리를 취소할까요?' });
        await expect(confirm).toContainText(
          '입장 인원에서 빠지고, 다시 입장할 수 있는 상태가 돼요.',
        );
        await confirm.getByRole('button', { name: '입장 취소' }).click();
        await expect(page.getByText('입장 처리를 취소했어요.')).toBeVisible();
        await expect(page.getByRole('dialog')).toHaveCount(0);
        const row = page.getByTestId('ticket-row').filter({ hasText: 'T2000003' });
        await expect(row.getByRole('button', { name: '입장 처리' })).toBeVisible();
        await expect(page.getByTestId('entrance-DONE')).toHaveText('입장 완료 2');
      },
    );
  },
);

scenario(
  'HG-17',
  '발급된 티켓 탭 — 선물 상태 아이콘(선물 대기 · 선물 받음), 선물 대기 티켓도 [입장 처리]',
  {
    kind: '정상',
    summary:
      'GUI #160 — 표 티켓 이름 옆 선물 아이콘(대기 회색 · 받음 진한 색). 선물 대기(수락 전) 티켓도 서버 PQ-2가 입장시키고 그 선물을 취소한다(2.5.28 — GUI의 비활성 버튼과 다르게 [입장 처리]를 연다 🤖). 상세 티켓 정보는 "선물한 사람"(주문자), 선물 받음이면 받는 분 · 받는 분 연락처 · 수락 일시(#581). 선물 대기의 받는 분(Q173)은 서버 값이 없어 그리지 않는다.',
    basis: [
      '이슈 #582 1번 · 백엔드 #1064(선물 대기 티켓도 ENTERED)',
      'GUI 1182:9802 · 1182:9618 · 1182:10514 · 1182:10057 · 1182:10899 · 1182:10284(#160)',
      'integration REG-2(#129 회귀)',
    ],
  },
  async ({ page, step, testInfo }) => {
    await setUp(page, testInfo);
    // 무료 주문(T2000003)의 티켓을 선물 대기로 — 선물 링크를 보낸 뒤 수락 전(관객 흐름은 integration REG-2)
    const free = storedGuestOrder(GUEST_ORDER.approvedFree)!;
    patchGuestOrder(GUEST_ORDER.approvedFree, {
      issuedTickets: free.issuedTickets.map((t) => ({ ...t, giftState: 'PENDING' as const })),
    });
    const row = (no: string) => page.getByTestId('ticket-row').filter({ hasText: no });
    const gift = (scope: Locator) => scope.getByTestId('ticket-gift');
    await step('선물 대기 행 — 티켓 이름 옆 선물 대기 아이콘과 [입장 처리]', async () => {
      await page.goto(`${GUESTS}?tab=tickets`);
      await expect(gift(row('T2000003'))).toHaveAttribute('aria-label', '선물 대기');
      await expect(gift(row('T2000003'))).toHaveAttribute('data-gift-state', 'PENDING');
      await expect(row('T2000003').getByRole('button', { name: '입장 처리' })).toBeVisible();
      await expect(gift(row('T2000001'))).toHaveCount(0);
    });
    await step('선물 받음 행 — 선물 받음 아이콘과 [입장 처리]', async () => {
      await expect(gift(row('T2000002'))).toHaveAttribute('aria-label', '선물 받음');
      await expect(row('T2000002').getByRole('button', { name: '입장 처리' })).toBeVisible();
    });
    await step('선물 대기 티켓 상세 — 제목 아이콘 · 선물한 사람 · [입장 처리]', async () => {
      await row('T2000003').click();
      const detail = page.getByRole('dialog');
      await expect(page.getByTestId('ticket-detail')).toBeVisible();
      await expect(gift(detail)).toHaveAttribute('aria-label', '선물 대기');
      const info = detail.getByRole('region', { name: '티켓 정보' });
      await expect(info).toContainText('선물한 사람');
      await expect(info).not.toContainText('주문자');
      await expect(info).not.toContainText('받는 분');
      await expect(detail.getByRole('button', { name: '입장 처리' })).toBeEnabled();
    });
    await step(
      '선물 받음 티켓 상세 — 받는 분 · 받는 분 연락처 · 수락 일시, [입장 처리]',
      async () => {
        await page.keyboard.press('Escape');
        await expect(page.getByRole('dialog')).toHaveCount(0);
        await row('T2000002').click();
        const detail = page.getByRole('dialog');
        await expect(gift(detail)).toHaveAttribute('aria-label', '선물 받음');
        const info = detail.getByRole('region', { name: '티켓 정보' });
        await expect(info).toContainText('선물한 사람박지훈');
        await expect(info).toContainText('받는 분최유진');
        await expect(info).toContainText('받는 분 연락처');
        await expect(info).toContainText(/수락 일시2026\.10\.15 .*14:20/);
        await expect(detail.getByRole('button', { name: '입장 처리' })).toBeEnabled();
      },
    );
    const confirm = page.getByRole('alertdialog', { name: '선물 대기 중인 티켓이에요' });
    await step(
      '선물 대기 티켓 [입장 처리] — 선물이 취소된다는 확인 창, [취소]면 그대로',
      async () => {
        await page.keyboard.press('Escape');
        await expect(page.getByRole('dialog')).toHaveCount(0);
        await row('T2000003').getByRole('button', { name: '입장 처리' }).click();
        await expect(confirm).toContainText(
          '입장 처리하면 보낸 선물이 취소돼요. 입장을 취소해도 선물은 되돌릴 수 없어요.',
        );
      },
    );
    await step('확인하면 입장 완료, 선물 아이콘이 사라진다', async () => {
      await confirm.getByRole('button', { name: '취소', exact: true }).click();
      await expect(confirm).toHaveCount(0);
      await expect(gift(row('T2000003'))).toHaveCount(1);
      await row('T2000003').getByRole('button', { name: '입장 처리' }).click();
      await confirm.getByRole('button', { name: '입장 처리' }).click();
      await expect(row('T2000003').getByTestId('ticket-entrance')).toHaveText('입장 완료');
      await expect(gift(row('T2000003'))).toHaveCount(0);
    });
  },
);

scenario(
  'HG-8',
  '환불 탭 — 노란 안내 · 상태 칩(건수) · 검색 · 주문 일시 · 엑셀 → 상세에서 [환불 완료]',
  {
    kind: '정상',
    summary:
      'GUI 1031:9189 — 안내 "예매자 계좌로 직접 보낸 뒤 [환불 완료]를 눌러주세요", 상태 칩 건수(GF-1b) · 검색(GF-1 searchType · keyword) · 주문 일시 칸 · [엑셀로 다운로드](GF-3, 매니저 이상), 행을 누르면 주문 상세(환불 정보 · 계좌 없으면 버튼 비활성), [환불 완료] → 확인 → "환불 완료로 표시했어요.".',
    basis: [
      'GUI 1031:9189 · 1031:9567 · 1029:8117 · 1029:8733',
      'plan P13a L(환불 탭 GF-1 · PF-2)',
      '백엔드 #929 B36(GF-1 검색 · orderedAt · GF-1b · GF-3)',
    ],
  },
  async ({ page, step, testInfo }) => {
    await setUp(page, testInfo);
    await step('환불 탭에 안내와 환불 4건, 상태 칩이 보인다', async () => {
      await page.goto(`${GUESTS}?tab=refunds`);
      await expect(
        page.getByText('예매자 계좌로 직접 보낸 뒤 [환불 완료]를 눌러주세요'),
      ).toBeVisible();
      await expect(page.getByTestId('refund-row')).toHaveCount(4);
      await expect(page.getByTestId('refund-filter-ALL')).toHaveText('전체 4');
      await expect(page.getByTestId('refund-filter-REQUESTED')).toHaveText('환불 요청 3');
      await expect(
        page.getByTestId('refund-row').filter({ hasText: '강지우' }).getByTestId('refund-status'),
      ).toHaveText('계좌 입력 전');
      if (isDesktop(testInfo)) {
        await expect(page.getByRole('columnheader', { name: '주문 일시' })).toBeVisible();
      }
      await expect(page.getByRole('button', { name: '환불 엑셀로 다운로드' })).toBeEnabled();
    });
    await step('이름으로 검색하면 그 주문만 남고 칩 건수도 검색 결과로 바뀐다', async () => {
      const box = page.getByRole('searchbox', { name: '환불 검색어' });
      await box.fill('오세훈');
      await box.press('Enter');
      await expect(page.getByTestId('refund-row')).toHaveCount(1);
      await expect(page.getByTestId('refund-filter-ALL')).toHaveText('전체 1');
      await box.fill('');
      await box.press('Enter');
      await expect(page.getByTestId('refund-row')).toHaveCount(4);
    });
    await step('[엑셀로 다운로드]를 누르면 refunds-101.xlsx를 받는다', async () => {
      const download = page.waitForEvent('download');
      await page.getByRole('button', { name: '환불 엑셀로 다운로드' }).click();
      expect((await download).suggestedFilename()).toBe('refunds-101.xlsx');
    });
    await step('계좌 입력 전 주문 상세는 안내 문구와 비활성 [환불 완료]', async () => {
      await page.getByTestId('refund-row').filter({ hasText: '강지우' }).click();
      await expect(detail(page).getByTestId('refund-no-account')).toHaveText(
        '예매자가 아직 환불 계좌를 입력하지 않았어요.',
      );
      await expect(detail(page).getByRole('button', { name: '환불 완료' })).toBeDisabled();
      await page.goBack();
      await expect(detail(page)).toHaveCount(0);
    });
    await step('v1 주문은 계좌가 없어도 [환불 완료]를 누를 수 있다(#802)', async () => {
      patchGuestOrder(GUEST_ORDER.refusedNoAccount, { paymentChannel: null });
      await page.goto(`${GUESTS}?tab=refunds&order=${GUEST_ORDER.refusedNoAccount}`);
      await expect(detail(page).getByTestId('refund-no-account')).toHaveText(
        '이전 버전에서 주문해 환불 계좌가 없어요. 예매자에게 직접 확인해 주세요.',
      );
      await detail(page).getByRole('button', { name: '환불 완료' }).click();
      const dialog = page.getByRole('alertdialog', { name: /환불 완료로 바꿀까요/ });
      await expect(dialog).toContainText('환불 계좌가 없는 주문이에요');
      await page.keyboard.press('Escape');
      await expect(dialog).toHaveCount(0);
      patchGuestOrder(GUEST_ORDER.refusedNoAccount, { paymentChannel: 'BANK_TRANSFER' });
      await page.goto(`${GUESTS}?tab=refunds`);
    });
    await step(
      '환불 요청 주문 상세의 [환불 완료] → 확인하면 환불 완료 · 환불 완료일, 행도 환불 완료',
      async () => {
        await page.getByTestId('refund-row').filter({ hasText: '윤나리' }).click();
        await detail(page).getByRole('button', { name: '환불 완료' }).click();
        const dialog = page.getByRole('alertdialog', { name: /환불 완료로 바꿀까요/ });
        await expect(dialog).toContainText('되돌릴 수 없어요');
        await dialog.getByRole('button', { name: '환불 완료' }).click();
        await expect(page.getByText('환불 완료로 표시했어요.')).toBeVisible();
        await expect(detail(page).getByTestId('detail-refund-status')).toHaveText('환불 완료');
        await expect(detail(page).getByTestId('refund-completed-at')).not.toHaveText('—');
        await page.goBack();
        await expect(
          page.getByTestId('refund-row').filter({ hasText: '윤나리' }).getByTestId('refund-status'),
        ).toHaveText('환불 완료');
      },
    );
  },
);

scenario(
  'HG-9',
  '일반 멤버 — 엑셀 버튼 · 처리 버튼 · 환불 계좌 없음, 가린 연락처, 검색 칸 완전 일치 안내',
  {
    kind: '권한',
    summary:
      '`can(role, …)`로만 판정. 일반 멤버는 연락처·입금자명 검색이 완전 일치(#846) — 안내 줄.',
    basis: ['plan P13a L(일반 멤버 개인정보 · 엑셀 매니저 이상)', 'patterns §22'],
  },
  async ({ page, step, testInfo }) => {
    await setUp(page, testInfo);
    actAsRole(11, 'GUEST');
    await step('일반 멤버로 열면 엑셀 버튼 · 체크박스 · 행 [승인]이 없다', async () => {
      await page.goto(GUESTS);
      await expect(page.getByTestId('order-row')).toHaveCount(10);
      await expect(page.getByRole('button', { name: '주문 엑셀로 다운로드' })).toHaveCount(0);
      await expect(page.getByRole('checkbox', { name: /주문 선택/ })).toHaveCount(0);
      await expect(page.getByRole('button', { name: '승인', exact: true })).toHaveCount(0);
    });
    await step('검색 기준을 연락처로 바꾸면 완전 일치 안내가 보인다', async () => {
      await page.getByRole('combobox', { name: '검색 기준' }).click();
      await page.getByRole('option', { name: '연락처' }).click();
      await expect(page.getByTestId('search-hint')).toBeVisible();
    });
    await step('연락처 일부만 넣으면 결과가 없고 전체 값을 넣으라는 안내가 보인다', async () => {
      await page.getByRole('searchbox', { name: '주문 검색어' }).fill('6789');
      await page.getByRole('searchbox', { name: '주문 검색어' }).press('Enter');
      await expect(page.getByTestId('list-empty')).toHaveText(
        '검색 결과가 없어요. 연락처, 입금자명은 전체 값을 입력해 주세요.',
      );
    });
    await step('승인 대기 주문 상세에 가린 연락처 · 처리 버튼 없음', async () => {
      await page.goto(`${GUESTS}?order=${GUEST_ORDER.pendingTransfer}`);
      await expect(detail(page).getByTestId('detail-status')).toHaveText('승인 대기');
      await expect(detail(page).getByTestId('detail-phone')).toHaveText('010-****-6789');
      await expect(detail(page).getByRole('button', { name: '승인' })).toHaveCount(0);
    });
  },
);

scenario(
  'HG-10',
  '매니저 — [엑셀로 다운로드]가 지금 필터의 xlsx를 내려받는다',
  {
    kind: '권한',
    summary:
      'GUI "엑셀로 다운로드"(DS Button Secondary small, 페이지 줄 오른쪽). 래퍼 없는 xlsx, 파일 이름 orders-101.xlsx.',
    basis: ['plan P13a 완료 기준 L(엑셀)', 'GUI 980:24267'],
  },
  async ({ page, step, testInfo }) => {
    await setUp(page, testInfo);
    await step('[엑셀로 다운로드]를 누르면 orders-101.xlsx를 받는다', async () => {
      await page.goto(GUESTS);
      await expect(page.getByTestId('order-row')).toHaveCount(10);
      const download = page.waitForEvent('download');
      await page.getByRole('button', { name: '주문 엑셀로 다운로드' }).click();
      expect((await download).suggestedFilename()).toBe('orders-101.xlsx');
    });
  },
);

scenario(
  'HG-11',
  '검색 결과 없음 · 목록 조회 실패 · 없는 주문',
  {
    kind: '에러',
    summary:
      '검색 결과가 없으면 표 안에 "검색 결과가 없어요"(GUI 1029:4849), 목록 실패는 표 안 "주문을 불러오지 못했어요." + [다시 시도](1029:5135) — 엑셀 비활성. 실패해도 칩 숫자는 직전 값 그대로, 모바일은 빈 칸 240 · 머리 체크박스 숨김(987:790, Ready 전수조사 2026-12-06 ⑤⑥). 없는 ?order=는 닫고 안내(공용 404 아님).',
    basis: [
      'patterns §24 P13a(Order_404_1)',
      'plan P13a L',
      'GUI 1029:4849 · 1029:5135 · 987:790 · 987:596',
    ],
  },
  async ({ page, step, testInfo }) => {
    await setUp(page, testInfo);
    await step('없는 이름으로 검색하면 "검색 결과가 없어요"가 보인다', async () => {
      await page.goto(GUESTS);
      await page.getByRole('searchbox', { name: '주문 검색어' }).fill('없는사람');
      await page.getByRole('searchbox', { name: '주문 검색어' }).press('Enter');
      await expect(page.getByTestId('list-empty')).toHaveText('검색 결과가 없어요');
      await expect(page.getByRole('button', { name: '주문 엑셀로 다운로드' })).toBeDisabled();
    });
    await step('없는 주문 주소로 들어오면 상세가 닫히고 안내가 보인다', async () => {
      await page.goto(`${GUESTS}?order=no-such-order`);
      await expect(page.getByText('주문을 찾을 수 없어요. 목록을 다시 불러왔어요')).toBeVisible();
      await expect(page).toHaveURL(GUESTS);
    });
    await step(
      '주문 목록 조회가 실패하면 [다시 시도]가 보이고 칩 숫자는 그대로다(모바일은 머리 체크박스 숨김)',
      async () => {
        await page.goto(`${GUESTS}?tab=orders`);
        await expect(page.getByTestId('status-ALL')).toHaveText('전체 10');
        await page.route(/\/api\/v2\/events\/101\/orders(\?|$)/, (r) =>
          r.fulfill({ status: 500, json: envelope.error(500, 'GLOBAL_500_1') }),
        );
        await page.getByTestId('status-PENDING_APPROVE').click();
        await expect(page.getByText('주문을 불러오지 못했어요.')).toBeVisible({ timeout: 15_000 });
        await expect(page.getByRole('button', { name: '다시 시도' })).toBeVisible();
        await expect(page.getByTestId('status-ALL')).toHaveText('전체 10');
        const selectAll = page.getByRole('checkbox', { name: '승인 대기 주문 모두 선택' });
        if (isDesktop(testInfo)) await expect(selectAll).toBeVisible();
        else await expect(selectAll).toBeHidden();
      },
    );
  },
);

scenario(
  'HG-14',
  '여러 개 선택 — 승인 대기 주문을 골라 한 번에 승인',
  {
    kind: '정상',
    summary:
      '승인 대기 행만 체크박스(머리 칸 = 모두 선택). 고르면 선택 바 "n개 선택 됨" [거절][승인](PC 가운데 떠 있음 · 모바일 하단). 일괄 API가 없어 차례로 부른다(B34) → "n건을 승인했어요.". 행 [거절] → 사유 고르기 → 거절.',
    basis: [
      'GUI 1029:5422 · 1029:5720 · 989:693 · 989:916',
      '#113 · #120',
      'backend-questions B34',
    ],
  },
  async ({ page, step, testInfo }) => {
    await setUp(page, testInfo);
    await step('승인 대기 2건만 체크박스가 있고, 모두 선택하면 선택 바가 보인다', async () => {
      await page.goto(GUESTS);
      await expect(page.getByRole('checkbox', { name: /주문 선택/ })).toHaveCount(2);
      await page.getByRole('checkbox', { name: '승인 대기 주문 모두 선택' }).click();
      await expect(page.getByTestId('selection-bar')).toContainText('2개 선택 됨');
    });
    await step('선택 바 [승인] → "2건을 승인했어요."와 승인 대기 칩 숫자가 사라진다', async () => {
      await page.getByTestId('selection-bar').getByRole('button', { name: '승인' }).click();
      await expect(page.getByText('2건을 승인했어요.')).toBeVisible();
      await expect(page.getByTestId('status-PENDING_APPROVE')).toHaveText('승인 대기');
      await expect(page.getByTestId('status-APPROVED')).toHaveText('승인 완료 4');
      await expect(page.getByTestId('selection-bar')).toHaveCount(0);
    });
  },
);

/**
 * 선택 바 [승인] 응답에서 고른 주문 중 `failUuids`만 실패로 바꾼다(재고 부족 `Ticket_Item_400_1`) — 나머지는 가짜 백엔드가 실제로 승인한다
 */
async function failBulkApprove(
  page: Page,
  failUuids: readonly string[],
  error = { errorCode: 'Ticket_Item_400_1', reason: '지금 예매할 수 있는 티켓이 부족해요.' },
) {
  await page.route(/\/api\/v2\/events\/101\/orders\/approve$/, async (route) => {
    const { orderUuids } = route.request().postDataJSON() as { orderUuids: string[] };
    const okUuids = orderUuids.filter((u) => !failUuids.includes(u));
    const failed = orderUuids
      .filter((u) => failUuids.includes(u))
      .map((orderUuid) => ({
        orderUuid,
        success: false,
        ...error,
      }));
    if (okUuids.length === 0) {
      await route.fulfill({
        json: envelope.ok({ succeeded: 0, failed: failed.length, results: failed }),
      });
      return;
    }
    const res = await route.fetch({ postData: JSON.stringify({ orderUuids: okUuids }) });
    const body = await res.json();
    body.data.results.push(...failed);
    body.data.failed += failed.length;
    await route.fulfill({ response: res, json: body });
  });
}

scenario(
  'HG-21',
  '여러 개 선택 승인 — 일부 · 전부 실패',
  {
    kind: '에러',
    summary:
      '선택 바 [승인]에서 일부가 실패하면 토스트 "1건을 승인했어요. 1건은 승인하지 못했어요." + 표 위 노란 안내 "1건을 승인하지 못했어요. 재고 부족 1건. 주문은 승인 대기로 남아 있어요. 거절로 정리해 주세요."(× 닫기), 실패한 주문은 선택된 채 남는다. 전부 실패면 "2건 모두 승인하지 못했어요.". 시작된 공연은 이유 이름까지만, 연결이 끊기면 안내 전체가 확인 문구이고 토스트가 없다(#619 · 디자이너 답 2026-12-25)',
    basis: [
      'GUI 1268:11182 · 1268:11544 · 1268:11906 · 1268:12128 · 가이드 2510:11553',
      '#175 · #619',
    ],
  },
  async ({ page, step, testInfo }) => {
    // 끊긴 요청을 확인하는 시간(14초쯤)이 든다
    testInfo.setTimeout(60_000);
    await setUp(page, testInfo);
    await step('2건 중 1건이 재고 부족이면 안내가 보이고 그 주문은 선택된 채 남는다', async () => {
      await failBulkApprove(page, [GUEST_ORDER.pendingToss]);
      await page.goto(GUESTS);
      await page.getByRole('checkbox', { name: '승인 대기 주문 모두 선택' }).click();
      await page.getByTestId('selection-bar').getByRole('button', { name: '승인' }).click();
      await expect(page.getByText('1건을 승인했어요. 1건은 승인하지 못했어요.')).toBeVisible();
      await expect(page.getByTestId('bulk-failure-notice')).toHaveText(
        '1건을 승인하지 못했어요. 재고 부족 1건. 주문은 승인 대기로 남아 있어요. 거절로 정리해 주세요.',
      );
      await expect(page.getByTestId('selection-bar')).toContainText('1개 선택 됨');
      await expect(page.getByTestId('status-APPROVED')).toHaveText('승인 완료 3');
    });
    await step('× 를 누르면 안내가 닫힌다', async () => {
      await page.getByRole('button', { name: '안내 닫기' }).click();
      await expect(page.getByTestId('bulk-failure-notice')).toHaveCount(0);
    });
    await step('2건 모두 실패하면 "2건 모두 승인하지 못했어요."', async () => {
      await page.unrouteAll({ behavior: 'ignoreErrors' });
      reset();
      await failBulkApprove(page, [GUEST_ORDER.pendingTransfer, GUEST_ORDER.pendingToss]);
      await page.goto(GUESTS);
      await page.getByRole('checkbox', { name: '승인 대기 주문 모두 선택' }).click();
      await page.getByTestId('selection-bar').getByRole('button', { name: '승인' }).click();
      await expect(page.getByText('2건 모두 승인하지 못했어요.', { exact: true })).toBeVisible();
      await expect(page.getByTestId('bulk-failure-notice')).toHaveText(
        '2건 모두 승인하지 못했어요. 재고 부족 2건. 주문은 승인 대기로 남아 있어요. 거절로 정리해 주세요.',
      );
      await expect(page.getByTestId('selection-bar')).toContainText('2개 선택 됨');
    });
    await step('시작된 공연이라 실패하면 이유 이름에서 끝난다(뒤 문장 없음)', async () => {
      await page.unrouteAll({ behavior: 'ignoreErrors' });
      reset();
      await failBulkApprove(page, [GUEST_ORDER.pendingToss], {
        errorCode: 'Event_400_6',
        reason: '공연 시작 시각이 지나 처리할 수 없어요.',
      });
      await page.goto(GUESTS);
      await page.getByRole('checkbox', { name: '승인 대기 주문 모두 선택' }).click();
      await page.getByTestId('selection-bar').getByRole('button', { name: '승인' }).click();
      await expect(page.getByTestId('bulk-failure-notice')).toHaveText(
        '1건을 승인하지 못했어요. 시작된 공연 1건.',
      );
    });
    await step(
      '연결이 끊기면 이유를 세지 않고 안내 전체가 확인 문구 — 결과 토스트는 없다',
      async () => {
        await page.unrouteAll({ behavior: 'ignoreErrors' });
        reset();
        await page.route(/\/api\/v2\/events\/101\/orders\/approve$/, (route) => route.abort());
        await page.goto(GUESTS);
        await page.getByRole('checkbox', { name: '승인 대기 주문 모두 선택' }).click();
        await page.getByTestId('selection-bar').getByRole('button', { name: '승인' }).click();
        // 끊긴 요청은 반영됐는지 14초쯤 확인한 뒤 실패로 정한다(`confirmLost`)
        await expect(page.getByTestId('bulk-failure-notice')).toHaveText(
          '처리 결과를 확인하지 못했어요. 반영됐는지 확인한 뒤 다시 시도해 주세요.',
          { timeout: 25_000 },
        );
        await expect(page.getByText(/모두 승인하지 못했어요/)).toHaveCount(0);
      },
    );
  },
);

scenario(
  'HG-15',
  '행 [거절] — 사유를 골라 표에서 바로 거절',
  {
    kind: '정상',
    summary:
      '승인 대기 행의 [거절] → "거절 사유를 선택해 주세요." 오버레이(상세와 같은 라디오, 입금 미확인이면 환불 요청이 생기지 않는다는 안내) → [거절](일괄 API R-8) → "1건을 거절했어요.", 행이 승인 거절 칩.',
    basis: [
      'GUI 980:24267(행 [거절][승인]) · 1029:6920 · 1029:7114 · 1000:2640(#616)',
      '#113',
      '백엔드 #929 B34 · B35',
    ],
  },
  async ({ page, step, testInfo }) => {
    await setUp(page, testInfo);
    await step('행 [거절]을 누르면 거절 사유 오버레이가 열린다', async () => {
      await page.goto(GUESTS);
      const row = page.getByTestId('order-row').filter({ hasText: 'R2001001' });
      await row.getByRole('button', { name: '거절' }).click();
      await expect(page.getByTestId('refuse-overlay')).toBeVisible();
    });
    await step('입금 미확인을 고르고 [거절]하면 그 행이 승인 거절이 된다', async () => {
      const overlay = page.getByRole('dialog').filter({ has: page.getByTestId('refuse-overlay') });
      await overlay.getByRole('radio', { name: '입금 미확인' }).click();
      // 입금 미확인 거절은 환불 요청이 생기지 않고 되돌릴 수 없다(#929 B35) — 꼭 보인다
      await expect(overlay.getByTestId('refuse-deposit-note')).toHaveText(
        '입금 미확인으로 거절하면 환불 요청이 생기지 않고 되돌릴 수 없어요.',
      );
      await overlay.getByRole('button', { name: '거절', exact: true }).click();
      await expect(page.getByText('1건을 거절했어요.')).toBeVisible();
      await expect(
        page.getByTestId('order-row').filter({ hasText: 'R2001001' }).getByTestId('order-status'),
      ).toHaveText('승인 거절');
    });
  },
);

scenario(
  'HG-16',
  '취소 불가 — 입장했거나 선물한 티켓이 있는 승인 완료 주문은 [주문 취소] 비활성 + 안내, 취소한 사람',
  {
    kind: '정상',
    summary:
      '발급 티켓 카드(입장 완료 칩 · 선물 아이콘(GUI #160과 같은 아이콘)) 아래 "입장했거나 선물한 티켓이 있어 주문을 취소할 수 없어요." + 비활성 [주문 취소]. 판정은 entrance == DONE 또는 giftState != NONE(GR-2), 서버도 Order_400_30. 취소된 주문은 "취소한 사람: 호스트/예매자", 거절된 주문은 그 줄이 없다(Q284).',
    basis: ['GUI 1029:7706 · 1000:1793 · 1029:8522', '#112', '백엔드 #929 B35'],
  },
  async ({ page, step, testInfo }) => {
    await setUp(page, testInfo);
    await step('입장 티켓이 있는 승인 완료 주문 상세를 열면 취소가 막혀 있다', async () => {
      await page.goto(`${GUESTS}?order=${GUEST_ORDER.approved}`);
      await expect(detail(page).getByTestId('detail-status')).toHaveText('승인 완료');
      await expect(detail(page).getByRole('region', { name: '발급 티켓' })).toContainText(
        '입장 완료',
      );
      await expect(detail(page).getByTestId('blocked')).toHaveText(
        '입장했거나 선물한 티켓이 있어 주문을 취소할 수 없어요.',
      );
      await expect(detail(page).getByRole('button', { name: '주문 취소' })).toBeDisabled();
    });
    await step(
      '선물만 한(입장 전) 무료 주문도 취소가 막히고 카드에 선물 대기 아이콘이 보인다',
      async () => {
        const free = storedGuestOrder(GUEST_ORDER.approvedFree)!;
        patchGuestOrder(GUEST_ORDER.approvedFree, {
          issuedTickets: free.issuedTickets.map((t) => ({ ...t, giftState: 'PENDING' as const })),
        });
        await page.goto(`${GUESTS}?order=${GUEST_ORDER.approvedFree}`);
        await expect(detail(page).getByTestId('ticket-gift')).toHaveAttribute(
          'aria-label',
          '선물 대기',
        );
        await expect(detail(page).getByTestId('blocked')).toHaveText(
          '입장했거나 선물한 티켓이 있어 주문을 취소할 수 없어요.',
        );
        await expect(detail(page).getByRole('button', { name: '주문 취소' })).toBeDisabled();
      },
    );
    await step('취소된 주문 상세에 "취소한 사람"이 보인다', async () => {
      await page.goto(`${GUESTS}?order=${GUEST_ORDER.hostCanceled}`);
      await expect(detail(page).getByTestId('detail-canceled-by')).toHaveText('호스트');
      await page.goto(`${GUESTS}?order=${GUEST_ORDER.userRefunded}`);
      await expect(detail(page).getByTestId('detail-canceled-by')).toHaveText('예매자');
    });
    await step('거절된 주문 상세에는 "취소한 사람"이 없다', async () => {
      await page.goto(`${GUESTS}?order=${GUEST_ORDER.refusedEtc}`);
      await expect(detail(page).getByText('거절 사유')).toBeVisible();
      await expect(detail(page).getByTestId('detail-canceled-by')).toHaveCount(0);
    });
  },
);

scenario(
  'HG-20',
  '승인 거절 상세 — 입금 미확인 거절은 환불 없음, 환불 완료는 계좌 · 환불 완료일',
  {
    kind: '정상',
    summary:
      '입금 미확인 거절(GUI 1029:8322)은 받은 돈이 없어 환불 요청이 생기지 않는다(B35) — 상세에 환불 칩 · 환불 정보가 없고 환불 탭에도 없다. 환불 완료(1029:8733)는 구매자가 넣은 계좌로 보낸 뒤라 계좌와 환불 완료일이 보이고 "계좌 입력 전" 안내가 없다(mock 101-e · 101-f, I-h7).',
    basis: [
      'GUI 1029:8322 · 1029:8733 · 1029:8117',
      '백엔드 #929 B35',
      'figma-audit 호스팅 후보 ⑧',
    ],
  },
  async ({ page, step, testInfo }) => {
    await setUp(page, testInfo);
    await step('입금 미확인 거절 상세에는 환불 칩 · 환불 정보가 없다', async () => {
      await page.goto(`${GUESTS}?order=${GUEST_ORDER.refusedDeposit}`);
      await expect(detail(page).getByTestId('detail-status')).toHaveText('승인 거절');
      await expect(detail(page)).toContainText('입금 미확인');
      await expect(detail(page).getByTestId('detail-refund-status')).toHaveCount(0);
      await expect(detail(page).getByTestId('refund-account')).toHaveCount(0);
      await expect(detail(page).getByRole('button', { name: '환불 완료' })).toHaveCount(0);
    });
    await step('환불 완료 주문 상세에는 계좌와 환불 완료일이 보이고 계좌 안내가 없다', async () => {
      await page.goto(`${GUESTS}?order=${GUEST_ORDER.refusedEtc}`);
      await expect(detail(page).getByTestId('detail-refund-status')).toHaveText('환불 완료');
      await expect(detail(page).getByTestId('refund-account')).toContainText('우리은행');
      await expect(detail(page).getByTestId('refund-completed-at')).not.toHaveText('—');
      await expect(detail(page).getByTestId('refund-no-account')).toHaveCount(0);
    });
    await step('환불 탭에는 입금 미확인 거절 주문(한도윤)이 없다', async () => {
      await page.goto(`${GUESTS}?tab=refunds`);
      await expect(page.getByTestId('refund-row')).toHaveCount(4);
      await expect(page.getByTestId('refund-row').filter({ hasText: '한도윤' })).toHaveCount(0);
    });
  },
);

scenario(
  'HG-19',
  '검색 기준 — 주문 번호(주문 탭) · 티켓 번호(발급된 티켓 탭)',
  {
    kind: '정상',
    summary:
      'GUI 검색 기준 드롭다운: 주문 "이름 · 주문 번호 · 연락처 · 입금자명"(1029:6014), 티켓 "이름 · 주문 번호 · 연락처 · 입금자명 · 티켓 번호"(1030:8703). 번호는 부분 일치(숫자만 넣어도 된다).',
    basis: ['GUI 1029:6014 · 1030:8703', '백엔드 #929 B36'],
  },
  async ({ page, step, testInfo }) => {
    await setUp(page, testInfo);
    await step('주문 탭에서 주문 번호로 찾으면 그 주문만 남는다', async () => {
      await page.goto(GUESTS);
      await page.getByRole('combobox', { name: '검색 기준' }).click();
      await page.getByRole('option', { name: '주문 번호' }).click();
      await page.getByRole('searchbox', { name: '주문 검색어' }).fill('2001003');
      await page.getByRole('searchbox', { name: '주문 검색어' }).press('Enter');
      await expect(page.getByTestId('order-row')).toHaveCount(1);
      await expect(page.getByTestId('order-row')).toContainText('박지훈');
    });
    await step('발급된 티켓 탭에서 티켓 번호(숫자만)로 찾으면 그 티켓만 남는다', async () => {
      await page.goto(`${GUESTS}?tab=tickets`);
      await page.getByRole('combobox', { name: '검색 기준' }).click();
      await expect(page.getByRole('option')).toHaveText([
        '이름',
        '주문 번호',
        '연락처',
        '입금자명',
        '티켓 번호',
      ]);
      await page.getByRole('option', { name: '티켓 번호' }).click();
      await page.getByRole('searchbox', { name: '티켓 검색어' }).fill('2000002');
      await page.getByRole('searchbox', { name: '티켓 검색어' }).press('Enter');
      await expect(page.getByTestId('ticket-row')).toHaveCount(1);
      await expect(page.getByTestId('ticket-row')).toContainText('T2000002');
    });
  },
);

scenario(
  'HG-12',
  '크리티컬 패스 — 체크아웃 → 주문 → 호스트 승인 → 관객 티켓탭에 발급',
  {
    kind: '정상',
    summary:
      '관객이 두둥 티켓을 주문하면 예매자 관리에 승인 대기로 오고, 호스트가 승인하면 관객 티켓탭에 티켓이 생긴다.',
    basis: ['plan P13a 완료 기준 V(크리티컬 패스 화면 흐름)', 'storyboard 크리티컬 패스'],
  },
  async ({ page, step, testInfo }) => {
    await setUp(page, testInfo);
    let orderUuid = '';
    await step('관객이 체크아웃에서 결제(송금 완료)하면 주문 완료 화면으로 간다', async () => {
      await page.goto(
        checkoutHref(101, { ticketItemId: CHECKOUT_TICKET.paidNoOptions, quantity: 1 }),
      );
      await page.getByRole('radio', { name: '계좌이체' }).click();
      await page.getByRole('checkbox', { name: /환불\/취소 규정/ }).click();
      await page.getByRole('checkbox', { name: '(필수) 호스트에게 개인정보 제공 동의' }).click();
      await page.getByRole('button', { name: '결제하기' }).click();
      await page
        .getByRole('alertdialog', { name: '주문 완료하기' })
        .getByRole('button', { name: '입금완료' })
        .click();
      await expect(page).toHaveURL(/\/orders\/mock-order-[^/?]+\?created=1$/);
      orderUuid = new URL(page.url()).pathname.split('/').at(-1)!;
    });
    await step('호스트 예매자 관리에서 그 주문이 승인 대기로 열린다', async () => {
      await page.goto(`${GUESTS}?order=${orderUuid}`);
      await expect(detail(page).getByTestId('detail-status')).toHaveText('승인 대기');
    });
    await step('[승인]하면 승인 완료가 된다', async () => {
      await detail(page).getByRole('button', { name: '승인' }).click();
      await expect(detail(page).getByTestId('detail-status')).toHaveText('승인 완료');
    });
    await step('관객 티켓탭에 발급된 티켓이 보인다', async () => {
      await page.goto('/tickets');
      await expect(page.locator(`#group-${orderUuid}`)).toBeVisible();
    });
  },
);

scenario.manual('HG-13', '스테이징에서 크리티컬 패스 실제 왕복 1회', {
  kind: '정상',
  basis: ['plan P13a 완료 기준 L(크리티컬 패스 — 스테이징 agent-browser 왕복, D2 뒤)'],
  how: 'D2 스테이징 첫 배포 뒤: 관객 계정으로 두둥 티켓 주문 → 호스트 계정으로 예매자 관리에서 승인 → 관객 티켓탭에 발급 확인(agent-browser).',
});

scenario(
  'HG-22',
  '대시보드 통계 불러오는 중 · 실패 — 통계 카드 수치와 판매 · 입장 카드 스켈레톤, 실패면 문구 + [다시 시도]',
  {
    kind: '에러',
    summary:
      'GD-1을 기다리는 동안 통계 카드 4개는 이름 · 아이콘 그대로 수치만 스켈레톤(48×22), 판매 · 입장 카드는 제목만 글자이고 나머지는 스켈레톤([QR 체크인 열기] 없음). 실패하면 카드 자리에 "통계를 불러오지 못했어요." + [다시 시도].',
    basis: [
      'GUI 1887:2127 · 1901:34559 불러오는 중 · 1887:2382 · 1913:36842 실패(Design Sync #323 · #324 · #329 · #330 · #629)',
      'patterns §9 InlineError',
    ],
  },
  async ({ page, step, testInfo }) => {
    await setUp(page, testInfo);
    await step('GD-1이 오기 전 — 카드 이름과 스켈레톤', async () => {
      await page.route(/\/api\/v2\/events\/101\/dashboard(\?|$)/, () => {
        // 응답하지 않는다(불러오는 중 그대로)
      });
      await page.goto('/hosting/events/101/dashboard');
      await expect(page.getByTestId('stat-pendingApprove')).toContainText('승인 대기');
      await expect(page.getByTestId('stat-pendingApprove-loading')).toBeVisible();
      const sales = page.getByTestId('sales');
      const entrance = page.getByTestId('entrance');
      await expect(sales).toHaveAttribute('aria-busy', 'true');
      await expect(sales).toHaveText('티켓 판매 정보');
      await expect(page.getByTestId('sales-loading')).toBeVisible();
      await expect(entrance).toHaveAttribute('aria-busy', 'true');
      await expect(entrance).toHaveText('입장 현황');
      await expect(page.getByTestId('entrance-loading')).toBeVisible();
    });
    await step('실패하면 문구 + [다시 시도]', async () => {
      await page.unroute(/\/api\/v2\/events\/101\/dashboard(\?|$)/);
      await page.route(/\/api\/v2\/events\/101\/dashboard(\?|$)/, (r) =>
        r.fulfill({ status: 500, json: envelope.error(500, 'GLOBAL_500_1') }),
      );
      await page.goto('/hosting/events/101/dashboard');
      const alert = page.getByRole('alert').filter({ hasText: '통계를 불러오지 못했어요.' });
      await expect(alert.getByRole('button', { name: '다시 시도' })).toBeVisible({
        timeout: 15_000,
      });
      await expect(page.getByTestId('sales')).toHaveCount(0);
      await expect(page.getByTestId('event-cancel')).toBeVisible();
    });
  },
);

scenario(
  'HG-23',
  '티켓 판매 도넛 · 범례 규칙 — 8종이면 상위 5개 + 「기타 (3종)」, 판매 0은 흐리게',
  {
    kind: '정상',
    summary:
      '판매량 많은 순서로 색 1~5, 나머지는 회색 「기타 (n종)」로 묶는다. 7종 미만이면 판매 0장 티켓은 범례 맨 아래 흐리게.',
    basis: ['GUI 1904:2952 티켓 판매 정보_색·범례 가이드(Design Sync #331)'],
  },
  async ({ page, step, testInfo }) => {
    await setUp(page, testInfo);
    await step('8종 공연 — 범례 6줄(상위 5 + 기타 3종)', async () => {
      await page.route(/\/api\/v2\/events\/101\/dashboard(\?|$)/, async (r) => {
        const res = await r.fetch();
        const body = await res.json();
        const counts = [32, 24, 18, 12, 8, 2, 1, 0];
        body.data.tickets.items = counts.map((soldCount, i) => ({
          ticketItemId: 900 + i,
          name: `티켓 ${i + 1}`,
          payType: 'DUDOONG',
          soldCount,
          supplyCount: 100,
          pendingApproveCount: 0,
        }));
        body.data.tickets.totalSoldCount = 97;
        await r.fulfill({ response: res, json: body });
      });
      await page.goto('/hosting/events/101/dashboard');
      const legend = page.getByTestId('sales').getByRole('list', { name: '티켓별 판매' });
      await expect(legend.locator('li')).toHaveCount(6);
      await expect(legend.locator('li').first()).toContainText('티켓 1');
      await expect(legend.locator('li').last()).toContainText('기타 (3종)');
      await expect(legend.locator('li').last()).toContainText('3장');
      await expect(page.getByTestId('sales')).toContainText('97');
    });
  },
);

scenario(
  'HG-24',
  '연락처 검색 — 뒤 4자리 또는 전체 번호(매니저 이상)',
  {
    kind: '정상',
    summary:
      '백엔드 #1047(휴대전화번호 암호화)로 연락처 검색이 "숫자 정확히 4개 = 뒤 4자리, 그 밖 = 전체 번호"로 바뀐다(#485). 연락처 기준이면 placeholder · 안내 줄을 바꾼다(GUI `2507:11283` · `987:500`, #613 · #752). 번호 가운데 일부는 0건 + 안내.',
    basis: ['프론트 #485 · 백엔드 #1047 `ContactSearch.phone`', 'api-contract §6 예매자 관리'],
  },
  async ({ page, step, testInfo }) => {
    await setUp(page, testInfo);
    await step('연락처 기준을 고르면 placeholder · 안내가 바뀐다', async () => {
      await page.goto(GUESTS);
      await expect(page.getByTestId('order-row')).toHaveCount(10);
      await page.getByRole('combobox', { name: '검색 기준' }).click();
      await page.getByRole('option', { name: '연락처' }).click();
      await expect(page.getByRole('searchbox', { name: '주문 검색어' })).toHaveAttribute(
        'placeholder',
        '휴대전화 뒤 4자리 또는 전체',
      );
      await expect(page.getByTestId('search-hint')).toHaveText(
        '휴대전화번호는 뒤 4자리 또는 전체 번호로만 찾을 수 있어요.',
      );
    });
    await step('뒤 4자리(2345)로 찾으면 그 번호만 — 가운데가 2345인 번호는 아님', async () => {
      const search = page.getByRole('searchbox', { name: '주문 검색어' });
      await search.fill('2345');
      await search.press('Enter');
      await expect(page.getByTestId('order-row')).toHaveCount(1);
      await expect(page.getByTestId('order-row')).toContainText('오세훈');
    });
    await step('가운데 일부(23456789)는 0건 + 뒤 4자리 · 전체 번호 안내', async () => {
      const search = page.getByRole('searchbox', { name: '주문 검색어' });
      await search.fill('23456789');
      await search.press('Enter');
      await expect(page.getByTestId('list-empty')).toHaveText(
        '검색 결과가 없어요. 휴대전화번호는 뒤 4자리 또는 전체 번호로 찾아 주세요.',
      );
    });
  },
);

scenario(
  'HG-25',
  '가림 기간이 지난 공연 — 제목 아래 안내 · 가린 값 · 계좌 [복사] 없음 · 만료 응답 회색',
  {
    kind: '정상',
    summary:
      '공연 종료 1주 뒤(취소 공연은 취소 1주 뒤) 서버가 매니저 이상에게도 이름 · 연락처 · 이메일 · 입금자명 · 환불 계좌(`********`)를 가리고 추가 질문 응답을 "기간 만료로 가려짐"으로 준다(#447 · 백엔드 #1013 · #1029 · #1028). 가린 값이 보이면 제목 아래 노란 안내 상자(끝난 공연 안내와 한 상자, 취소된 공연은 다른 문구 — GUI `2507:11653`, #614), 이름까지 완전 일치 안내(`2507:11686`, #618), 가린 계좌는 [복사] 없음(`2507:12021`, #612), 만료 응답은 회색 "응답 기간이 지나 가려졌어요" + 발급 티켓 제목 아래 한 줄(`2503:11005`, #611). 환불 요청 중 유료 주문은 원본.',
    basis: ['프론트 #447 · 백엔드 #1018 · #1033 · #1034', 'api-contract §2 권한 표'],
  },
  async ({ page, step, testInfo }) => {
    await setUp(page, testInfo);
    setBuyerInfoExpiredScenario([101]);
    await step('주문 탭 — 가린 이름과 제목 아래 안내, 연락처 검색도 완전 일치 안내', async () => {
      await page.goto(GUESTS);
      await expect(page.getByTestId('order-row')).toHaveCount(10);
      await expect(page.getByTestId('guests-notice')).toHaveText(
        '끝난 공연은 수정할 수 없어요. 공연이 끝나고 1주가 지나 구매자 정보를 가려서 보여요.',
      );
      await page.getByRole('combobox', { name: '검색 기준' }).click();
      await page.getByRole('option', { name: '연락처' }).click();
      await expect(page.getByTestId('search-hint')).toHaveText(
        '이름, 연락처, 입금자명은 전체를 정확히 입력해야 찾을 수 있어요.',
      );
    });
    await step(
      '가린 주문 상세 — 연락처 · 이메일 · 계좌 가림, [복사] 없음, 응답 "응답 기간이 지나 가려졌어요"',
      async () => {
        await page.goto(`${GUESTS}?order=${GUEST_ORDER.refusedEtc}`);
        const d = detail(page);
        await expect(d.getByTestId('detail-phone')).toHaveText('010-****-7890');
        await expect(d.getByTestId('refund-account')).toContainText('********');
        await expect(d.getByRole('button', { name: '계좌번호 복사' })).toHaveCount(0);
        await expect(d.getByText('응답 기간이 지나 가려졌어요').first()).toBeVisible();
      },
    );
    await step('발급된 티켓이 있는 주문 — "발급 티켓" 제목 아래 응답 가림 안내 한 줄', async () => {
      await page.goto(`${GUESTS}?order=${GUEST_ORDER.approved}`);
      await expect(detail(page).getByTestId('expired-answers-notice')).toHaveText(
        '공연이 끝나고 1주가 지나 추가 질문 응답을 가렸어요.',
      );
    });
    await step('환불 요청 중 유료 주문 — 이름 · 계좌 원본, [복사] 있음', async () => {
      await page.goto(`${GUESTS}?order=${GUEST_ORDER.hostCanceled}`);
      await expect(detail(page).getByRole('button', { name: '계좌번호 복사' })).toBeVisible();
    });
    await step('발급된 티켓 탭에도 같은 안내', async () => {
      await page.goto(`${GUESTS}?tab=tickets`);
      await expect(page.getByTestId('ticket-row').first()).toBeVisible();
      await expect(page.getByTestId('guests-notice')).toBeVisible();
    });
    await step('취소된 공연이면 취소 문구', async () => {
      saveStoredEvent({ ...storedEvent(101)!, canceledAt: '2026.10.01 12:00' });
      await page.goto(GUESTS);
      await expect(page.getByTestId('guests-notice')).toHaveText(
        '취소된 공연은 수정할 수 없어요. 공연이 취소되고 1주가 지나 구매자 정보를 가려서 보여요.',
      );
      await page.goto(`${GUESTS}?order=${GUEST_ORDER.approved}`);
      await expect(detail(page).getByTestId('expired-answers-notice')).toHaveText(
        '공연이 취소되고 1주가 지나 추가 질문 응답을 가렸어요.',
      );
    });
    await step('끝나고 1주 안(가리기 전)이면 끝난 공연 안내만', async () => {
      await page.goto('/hosting/events/90/guests');
      await expect(page.getByTestId('guests-notice')).toHaveText('끝난 공연은 수정할 수 없어요.');
      await expect(page.getByTestId('read-only')).toHaveCount(0);
    });
  },
);
