import type { Page } from '@playwright/test';

import { setMockSession } from '../../e2e/support/auth';
import { checkInHandlers } from '../../src/api/__mocks__/check-in.handlers';
import {
  CHECK_IN_TOKEN,
  hostCheckIn,
  listMyTickets,
  markTicketCanceled,
  resetTicketStore,
  TICKET_UUID,
} from '../../src/api/__mocks__/fixtures/my-ticket';
import type { CheckInResponse, CheckInTicket } from '../../src/api/check-in/schema';
import { envelope, expect, scenario } from '../scenario';

/**
 * 관객 셀프 체크인 `/check-in?token=…`(plan P8c 완료 기준 V — `result` 분기 전부 렌더, 여러 장이면 고르기).
 * 근거: GUI Ready `2488:6920`~`2488:7439`(#604) · `2497:7246` · `2497:7344`(#608) · `2498:7331`~`2498:7449`(#609), 모두 모바일.
 *
 * 범주 검토
 * - 빈 상태: 입장할 티켓이 없으면 이유 화면(CHK-11)
 * - 크롤러: 해당 없음 — 보호 화면(브라우저 조회)
 * - 권한: 비로그인 → 로그인 → `/check-in` 복귀(CHK-7). 화면 안 역할 분기 없음
 * - 반응형: PC 프레임 없음 — 모바일 한 열을 가운데 최대 480폭으로, 버튼은 본문 바로 아래(기본 두 뷰포트)
 */

const SELF = '**/api/v2/check-ins/self';
const PREVIEW = '**/api/v2/check-ins/self/preview';

const ticket = (over: Partial<CheckInTicket> = {}): CheckInTicket => ({
  ticketUuid: 'qa-ticket-1',
  issuedTicketNo: 'T1000001',
  ticketName: '일반 예매',
  buyerName: '두둥이',
  ownerName: '두둥이',
  entrance: 'BEFORE',
  enteredAt: null,
  ...over,
});

/**
 * 브라우저의 PQ-5 응답을 순서대로 바꾼다(마지막 응답이 이어진다). 미리보기(PQ-5b)는 없는 서버(404)로 둔다 — 공연 정보 없는 확인 단계에서
 * 토큰만 보내는 길이라 `result` 분기를 응답 하나로 볼 수 있다
 */
async function answerSelf(page: Page, ...answers: Array<{ status: number; body: unknown }>) {
  await page.route(PREVIEW, (route) => route.fulfill({ status: 404, json: {} }));
  let i = 0;
  await page.route(SELF, (route) => {
    const a = answers[Math.min(i++, answers.length - 1)]!;
    return route.fulfill({ status: a.status, json: a.body });
  });
}
const okBody = (res: CheckInResponse) => ({ status: 200, body: envelope.ok(res) });

const resultRegion = (page: Page) => page.getByRole('region', { name: '체크인 결과' });
/** 확인 단계(이슈 #106 §6) — 열면 [입장하기]를 눌러야 PQ-5를 보낸다 */
const enter = (page: Page) =>
  page.getByRole('region', { name: '입장 확인' }).getByRole('button', { name: '입장하기' }).click();
/** 여러 장 고르는 화면 */
const picker = (page: Page) => page.getByRole('region', { name: '티켓 고르기' });
const failRegion = (page: Page) => page.getByRole('region', { name: '체크인 실패' });

scenario(
  'CHK-1',
  '내 티켓이 한 장이면 [입장하기]를 누르면 입장 완료',
  {
    kind: '정상',
    summary:
      'QR로 열린 주소는 먼저 미리보기(PQ-5b, 읽기만)로 공연 포스터 · 이름 · 일시와 내 티켓을 보인다 — [입장하기]를 눌러야 PQ-5를 한 번 보낸다.',
    basis: ['GUI 2488:6920 · 2488:7055', 'api-contract PQ-5 · PQ-5b', 'design-requests Q326'],
  },
  async ({ page, mockApi, step }) => {
    resetTicketStore();
    await setMockSession(page, 'loggedIn');
    await step(
      '셀프 체크인 주소를 열면 공연 · 내 티켓과 확인 단계 — 아직 입장 요청이 없다',
      async () => {
        await page.goto(`/check-in?token=${CHECK_IN_TOKEN.single}`);
        await expect(page.getByRole('heading', { name: '공연장에 입장할까요?' })).toBeVisible();
        await expect(page.getByTestId('check-in-poster')).toBeVisible();
        await expect(page.getByTestId('check-in-ticket')).toContainText('두둥이');
        expect(mockApi.calls().filter((c) => c.path === '/api/v2/check-ins/self')).toEqual([]);
      },
    );
    await step('[입장하기]를 누르면 입장 완료와 내 티켓 정보가 보인다', async () => {
      await enter(page);
      await expect(resultRegion(page)).toHaveAttribute('data-result', 'ENTERED');
      await expect(page.getByRole('heading', { name: '입장이 완료됐어요' })).toBeVisible();
      await expect(page.getByTestId('check-in-ticket')).toContainText('티켓 번호');
      await expect(page.getByRole('link', { name: '티켓탭으로' })).toHaveAttribute(
        'href',
        '/tickets',
      );
      const calls = mockApi.calls().filter((c) => c.path === '/api/v2/check-ins/self');
      expect(calls).toHaveLength(1);
    });
  },
);

scenario(
  'CHK-2',
  '여러 장을 골라 확인 창 없이 한 번에 입장',
  {
    kind: '정상',
    summary:
      '미리보기에서 입장할 티켓이 여러 장이면 바로 체크박스 목록(입장 요청 없음).  [N장 입장하기]를 누르면 바로 티켓마다 `{token, ticketUuid}`를 차례로 보내고 결과를 모은다(#608).',
    basis: ['GUI 2488:6985 · 2497:7246', 'Design Sync #608', 'useSelfCheckIn enter'],
  },
  async ({ page, mockApi, step }) => {
    resetTicketStore();
    await setMockSession(page, 'loggedIn');
    const selfCalls = () => mockApi.calls().filter((c) => c.path === '/api/v2/check-ins/self');
    await step('열면 입장할 티켓을 고르는 화면이 보이고 버튼은 비활성', async () => {
      await page.goto(`/check-in?token=${CHECK_IN_TOKEN.multi}`);
      await expect(picker(page).getByRole('checkbox')).toHaveCount(2);
      await expect(picker(page).getByRole('button', { name: '입장하기' })).toBeDisabled();
    });
    await step('두 장을 고르면 "2장 입장하기" — 아직 입장 요청이 없다', async () => {
      await picker(page).getByRole('checkbox').first().click();
      await picker(page).getByRole('checkbox').last().click();
      await expect(picker(page).getByRole('button', { name: '2장 입장하기' })).toBeEnabled();
      expect(selfCalls()).toEqual([]);
    });
    await step('누르면 확인 창 없이 "2장 모두 입장했어요"', async () => {
      await picker(page).getByRole('button', { name: '2장 입장하기' }).click();
      await expect(resultRegion(page)).toHaveAttribute('data-result', 'ALL_ENTERED');
      await expect(page.getByRole('heading', { name: '2장 모두 입장했어요' })).toBeVisible();
      await expect(resultRegion(page).getByText('입장 완료')).toHaveCount(2);
      expect(selfCalls()).toHaveLength(2);
    });
  },
);

scenario(
  'CHK-3',
  '`result` 분기 — 이미 입장 · 이 공연 티켓 없음 · 취소 · 선물 대기 · 모르는 값',
  {
    kind: '정상',
    summary:
      'PQ-5는 실패도 200 + `result`다. 결과마다 아이콘 톤 · 제목 · 설명, 티켓 정보는 OTHER_EVENT·UNKNOWN에서 숨긴다.',
    basis: ['plan P8c 완료 기준 V', 'patterns §19', 'checkin-result COPY(self)'],
  },
  async ({ page, step }) => {
    await setMockSession(page, 'loggedIn');
    const cases = [
      {
        result: 'ALREADY_ENTERED',
        res: {
          result: 'ALREADY_ENTERED',
          ticket: ticket({ entrance: 'DONE', enteredAt: '2026.05.16 17:42' }),
          candidates: [],
        },
        title: '이미 입장한 티켓이에요',
        text: '2026.05.16 17:42에 입장했어요.',
        showsTicket: true,
      },
      {
        result: 'OTHER_EVENT',
        res: { result: 'OTHER_EVENT', ticket: null, candidates: [] },
        title: '이 공연 티켓이 없어요',
        text: '다른 계정으로 예매했다면',
        showsTicket: false,
      },
      {
        result: 'CANCELED',
        res: { result: 'CANCELED', ticket: ticket({ entrance: 'CANCELED' }), candidates: [] },
        title: '취소된 티켓이에요',
        text: '취소된 티켓으로는 입장할 수 없어요.',
        showsTicket: true,
      },
      {
        result: 'GIFT_PENDING',
        res: { result: 'GIFT_PENDING', ticket: ticket(), candidates: [] },
        title: '선물 대기 중인 티켓이에요',
        text: '선물을 취소하거나 호스트에게 입장 처리를 요청해 주세요.',
        showsTicket: true,
      },
      {
        result: 'UNKNOWN',
        res: { result: 'SOMETHING_NEW', ticket: ticket(), candidates: [] },
        title: '체크인 결과를 확인할 수 없어요',
        text: '호스트에게 티켓 QR을 보여 주세요',
        showsTicket: false,
      },
    ] as const;
    for (const c of cases) {
      await step(`${c.result} → "${c.title}"`, async () => {
        await page.unroute(SELF);
        await answerSelf(page, okBody(c.res as unknown as CheckInResponse));
        await page.goto(`/check-in?token=qa-${c.result.toLowerCase()}`);
        await enter(page);
        await expect(resultRegion(page)).toHaveAttribute('data-result', c.result);
        await expect(page.getByRole('heading', { name: c.title })).toBeVisible();
        await expect(resultRegion(page)).toContainText(c.text);
        await expect(page.getByTestId('check-in-ticket')).toHaveCount(c.showsTicket ? 1 : 0);
      });
    }
  },
);

scenario(
  'CHK-4',
  '에러 — 잘못된 QR · 셀프 체크인이 안 되는 공연',
  {
    kind: '에러',
    summary:
      '`Event_400_26`·토큰 없음/모양 틀림은 같은 "잘못된 QR" 화면(토큰이 틀리면 요청도 없다), `Event_400_5`는 준비 중이거나 끝난 공연이라는 안내.',
    basis: ['patterns §24 P8c 행', 'self-check-in-errors', 'plan P8c L 범위'],
  },
  async ({ page, mockApi, step }) => {
    resetTicketStore();
    await setMockSession(page, 'loggedIn');
    const selfCalls = () => mockApi.calls().filter((c) => c.path === '/api/v2/check-ins/self');
    await step('없는 토큰이면 잘못된 체크인 QR 안내', async () => {
      await page.goto('/check-in?token=invalid-token');
      await expect(failRegion(page)).toHaveAttribute('data-error', 'INVALID_QR');
      await expect(page.getByRole('heading', { name: '잘못된 체크인 QR이에요' })).toBeVisible();
      expect(selfCalls()).toEqual([]);
    });
    await step('토큰이 없으면 요청 없이 같은 안내', async () => {
      await page.goto('/check-in');
      await expect(failRegion(page)).toHaveAttribute('data-error', 'INVALID_QR');
      expect(selfCalls()).toEqual([]);
    });
    await step('끝난 공연이면 입장할 수 없다는 안내와 [티켓탭으로]', async () => {
      await page.goto(`/check-in?token=${CHECK_IN_TOKEN.ended}`);
      await expect(failRegion(page)).toHaveAttribute('data-error', 'EVENT_NOT_OPEN');
      await expect(failRegion(page)).toContainText('준비 중이거나 이미 끝난 공연이에요');
      await expect(page.getByRole('button', { name: '다시 시도' })).toHaveCount(0);
      await expect(page.getByRole('link', { name: '티켓탭으로' })).toBeVisible();
    });
  },
);

scenario(
  'CHK-5',
  '에러 — 서버 실패면 [다시 시도]로 처음부터',
  {
    kind: '에러',
    summary: '5xx·모르는 400은 `FAILED` — [다시 시도]가 토큰만으로 다시 보낸다.',
    basis: ['patterns §24 P8c 행', 'useSelfCheckIn retry'],
    mocks: checkInHandlers.serverError,
  },
  async ({ page, step }) => {
    await setMockSession(page, 'loggedIn');
    await step('서버가 실패하면 입장 처리를 하지 못했다는 안내와 [다시 시도]', async () => {
      await page.goto(`/check-in?token=${CHECK_IN_TOKEN.single}`);
      await enter(page);
      await expect(failRegion(page)).toHaveAttribute('data-error', 'FAILED');
      await expect(page.getByRole('button', { name: '다시 시도' })).toBeVisible();
    });
    await step('[다시 시도]를 눌러 성공하면 입장 완료', async () => {
      await answerSelf(page, okBody({ result: 'ENTERED', ticket: ticket(), candidates: [] }));
      await page.getByRole('button', { name: '다시 시도' }).click();
      await expect(resultRegion(page)).toHaveAttribute('data-result', 'ENTERED');
    });
  },
);

const twoCandidates = okBody({
  result: 'SELECT_TICKET',
  ticket: null,
  candidates: [
    ticket(),
    ticket({ ticketUuid: 'qa-ticket-2', issuedTicketNo: 'T1000002', ticketName: '얼리버드' }),
  ],
});

scenario(
  'CHK-6',
  '에러 — 고른 티켓이 내 것이 아니면 안내 뒤 다시 고르기',
  {
    kind: '에러',
    summary:
      '`IssuedTicket_400_1` — "내 티켓이 아니에요" 화면. [티켓 다시 고르기]로 목록에 돌아간다.',
    basis: ['GUI 2498:7449', 'Design Sync #609', 'patterns §24 P8c 행'],
  },
  async ({ page, step }) => {
    await setMockSession(page, 'loggedIn');
    await answerSelf(page, twoCandidates, {
      status: 400,
      body: envelope.error(400, 'IssuedTicket_400_1'),
    });
    await step('한 장을 골라 입장을 누르면 내 티켓이 아니라는 안내', async () => {
      await page.goto('/check-in?token=qa-not-mine');
      await enter(page);
      await picker(page)
        .getByRole('checkbox', { name: /얼리버드/ })
        .click();
      await picker(page).getByRole('button', { name: '1장 입장하기' }).click();
      await expect(failRegion(page)).toHaveAttribute('data-error', 'NOT_MY_TICKET');
      await expect(page.getByRole('heading', { name: '내 티켓이 아니에요' })).toBeVisible();
    });
    await step('[티켓 다시 고르기]를 누르면 고르는 화면', async () => {
      await page.getByRole('button', { name: '티켓 다시 고르기' }).click();
      await expect(picker(page).getByRole('checkbox')).toHaveCount(2);
    });
  },
);

scenario(
  'CHK-9',
  '여러 장 중 일부만 입장 → [다시 시도]는 실패한 티켓만',
  {
    kind: '에러',
    summary:
      '두 장 중 하나가 실패하면 줄마다 결과를 보여 주고, [다시 시도]가 실패한 티켓만 다시 보낸다.',
    basis: ['GUI 2497:7344', 'Design Sync #608 디자이너 답(2026-12-25)'],
  },
  async ({ page, step }) => {
    await setMockSession(page, 'loggedIn');
    const sent: (string | undefined)[] = [];
    page.on('request', (r) => {
      if (r.method() !== 'POST' || !r.url().endsWith('/api/v2/check-ins/self')) return;
      sent.push((r.postDataJSON() as { ticketUuid?: string }).ticketUuid);
    });
    const entered = okBody({ result: 'ENTERED', ticket: ticket(), candidates: [] });
    await answerSelf(
      page,
      twoCandidates,
      entered,
      { status: 500, body: envelope.error(500, 'GLOBAL_500_1') },
      entered,
    );
    await step('두 장을 골라 입장하면 "2장 중 1장만 입장했어요"', async () => {
      await page.goto('/check-in?token=qa-partly');
      await enter(page);
      await picker(page).getByRole('checkbox').first().click();
      await picker(page).getByRole('checkbox').last().click();
      await picker(page).getByRole('button', { name: '2장 입장하기' }).click();
      await expect(resultRegion(page)).toHaveAttribute('data-result', 'PARTLY_ENTERED');
      await expect(page.getByRole('heading', { name: '2장 중 1장만 입장했어요' })).toBeVisible();
      await expect(resultRegion(page).getByText('입장 실패')).toHaveCount(1);
    });
    await step('[다시 시도]를 누르면 실패한 티켓만 보내 모두 입장', async () => {
      await page.getByRole('button', { name: '다시 시도' }).click();
      await expect(page.getByRole('heading', { name: '2장 모두 입장했어요' })).toBeVisible();
      expect(sent).toEqual([undefined, 'qa-ticket-1', 'qa-ticket-2', 'qa-ticket-2']);
    });
  },
);

scenario(
  'CHK-10',
  '결과를 확인할 수 없으면 [내 티켓 QR 보기]로 그 티켓의 입장 QR',
  {
    kind: '정상',
    summary:
      '모르는 `result`면 노란 안내. 버튼이 티켓탭에서 그 티켓의 QR 층을 바로 연다(주소에는 티켓 번호만, 열면 지운다).',
    basis: ['GUI 2498:7399', 'Design Sync #609 디자이너 답(2026-12-25)'],
  },
  async ({ page, step }) => {
    resetTicketStore();
    await setMockSession(page, 'loggedIn');
    const mine = listMyTickets()
      .groups.flatMap((g) => g.tickets)
      .find((t) => t.ticketUuid === TICKET_UUID.received)!;
    await answerSelf(
      page,
      okBody({
        result: 'SOMETHING_NEW',
        ticket: ticket({ issuedTicketNo: mine.issuedTicketNo }),
        candidates: [],
      } as unknown as CheckInResponse),
    );
    await step('결과를 확인할 수 없다는 안내', async () => {
      await page.goto('/check-in?token=qa-unknown');
      await enter(page);
      await expect(resultRegion(page)).toHaveAttribute('data-result', 'UNKNOWN');
    });
    await step('[내 티켓 QR 보기]를 누르면 그 티켓의 입장 QR', async () => {
      await page.getByRole('link', { name: '내 티켓 QR 보기' }).click();
      await expect(page.getByTestId('qr-layer').getByTestId('qr-value')).toHaveAttribute(
        'data-value',
        TICKET_UUID.received,
      );
      await expect(page).toHaveURL('/tickets');
    });
  },
);

scenario(
  'CHK-11',
  '입장할 티켓이 없으면 입장 요청 없이 이유를 보인다 — 티켓 없음 · 이미 입장 · 선물 대기 · 취소',
  {
    kind: '빈 상태',
    summary:
      '미리보기에 입장할 수 있는 티켓이 하나도 없으면 [입장하기] 없이 기존 결과 화면. 상태가 섞이면 입장할 수 있는 티켓만 보인다.',
    basis: ['api-contract PQ-5b', 'self-check-in-preview previewStep', 'design-requests Q326'],
  },
  async ({ page, mockApi, step }) => {
    resetTicketStore();
    await setMockSession(page, 'loggedIn');
    await step('내 티켓이 없는 공연이면 "이 공연 티켓이 없어요"', async () => {
      await page.goto(`/check-in?token=${CHECK_IN_TOKEN.none}`);
      await expect(resultRegion(page)).toHaveAttribute('data-result', 'OTHER_EVENT');
    });
    await step('이미 입장한 티켓뿐이면 "이미 입장한 티켓이에요"', async () => {
      hostCheckIn(103, TICKET_UUID.single);
      await page.goto(`/check-in?token=${CHECK_IN_TOKEN.single}`);
      await expect(resultRegion(page)).toHaveAttribute('data-result', 'ALREADY_ENTERED');
    });
    await step('취소된 티켓뿐이면 "취소된 티켓이에요"', async () => {
      markTicketCanceled(TICKET_UUID.single);
      await page.goto(`/check-in?token=${CHECK_IN_TOKEN.single}`);
      await expect(resultRegion(page)).toHaveAttribute('data-result', 'CANCELED');
    });
    await step('세 장 중 한 장만 입장할 수 있으면 그 티켓만 확인 단계에', async () => {
      hostCheckIn(101, TICKET_UUID.approved);
      await page.goto(`/check-in?token=${CHECK_IN_TOKEN.multi}`);
      await expect(page.getByRole('heading', { name: '공연장에 입장할까요?' })).toBeVisible();
      await expect(page.getByTestId('check-in-ticket')).toContainText('T1000011');
    });
    await step('남은 것이 선물 대기면 "선물 대기 중인 티켓이에요"', async () => {
      hostCheckIn(101, TICKET_UUID.received);
      await page.goto(`/check-in?token=${CHECK_IN_TOKEN.multi}`);
      await expect(resultRegion(page)).toHaveAttribute('data-result', 'GIFT_PENDING');
    });
    expect(mockApi.calls().filter((c) => c.path === '/api/v2/check-ins/self')).toEqual([]);
  },
);

scenario(
  'CHK-12',
  '미리보기를 못 받아도 공연 정보 없이 입장할 수 있다',
  {
    kind: '에러',
    summary:
      '망 끊김 · 5xx · 옛 서버 404면 다시 시도를 시키지 않고 QR 아이콘 확인 단계로 이어 간다. 여러 장이면 PQ-5의 `SELECT_TICKET`으로 고른다.',
    basis: ['useSelfCheckIn 미리보기 실패(🤖)', 'design-requests Q326'],
    mocks: checkInHandlers.previewServerError,
  },
  async ({ page, step }) => {
    resetTicketStore();
    await setMockSession(page, 'loggedIn');
    await step('공연 정보 없는 확인 단계', async () => {
      await page.goto(`/check-in?token=${CHECK_IN_TOKEN.multi}`);
      await expect(page.getByRole('heading', { name: '공연장에 입장할까요?' })).toBeVisible();
      await expect(page.getByTestId('check-in-poster')).toHaveCount(0);
    });
    await step('[입장하기]를 누르면 고르는 화면', async () => {
      await enter(page);
      await expect(picker(page).getByRole('checkbox')).toHaveCount(2);
    });
  },
);

scenario(
  'CHK-7',
  '비로그인으로 QR을 열면 로그인 뒤 체크인으로 돌아와 이어서 한다',
  {
    kind: '권한',
    summary:
      '보호 화면 — 주소에서 토큰을 지운 뒤 `/login?redirect=/check-in`으로 보내고(보안 전수 검토 L7), 로그인 뒤 돌아와 PQ-5를 보낸다.',
    basis: ['plan P8c 완료 기준 L "비로그인 → 로그인 → 같은 URL 복귀"', 'P4a/P4b 게이트'],
  },
  async ({ page, step }) => {
    resetTicketStore();
    await setMockSession(page, 'anonymous');
    await step('비로그인으로 열면 로그인 화면(돌아올 주소에 토큰 없음)', async () => {
      await page.goto(`/check-in?token=${CHECK_IN_TOKEN.single}`);
      await expect(page).toHaveURL('/login?redirect=%2Fcheck-in');
    });
    await step('로그인하면 체크인으로 돌아와 [입장하기] → 입장 완료', async () => {
      await page.getByRole('button', { name: '카카오 로그인' }).click();
      await page.getByRole('link', { name: '기존 사용자로 로그인', exact: true }).click();
      await expect(page).toHaveURL('/check-in');
      await enter(page);
      await expect(resultRegion(page)).toHaveAttribute('data-result', 'ENTERED');
    });
  },
);

scenario.manual('CHK-8', '실제 폰으로 호스트의 [관객이 스캔] QR을 찍어 입장', {
  kind: '정상',
  basis: ['plan P8c 범위 밖(D2 스테이징)', 'P13b-V 셀프 체크인 QR'],
  how: '스테이징에서 호스트 QR 체크인 화면을 [관객이 스캔]으로 두고, 관객 폰 카메라로 찍어 /check-in이 열리고 [입장하기] 뒤 입장 완료가 뜨는지, 호스트 통계가 늘어나는지 본다.',
});
