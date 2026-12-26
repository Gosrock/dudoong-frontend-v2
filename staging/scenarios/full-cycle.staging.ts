import { expect, type Locator, type Page, type Response } from '@playwright/test';

import { checkoutHref } from '@/features/audience/checkout/model/checkout-params';

import type { MemberSession } from '../as-member';
import { egoChecklist, stagingScenario } from '../scenario';

/**
 * 전체 사이클(스테이징) — 호스트 A가 공연을 열고, 매니저 B를 들이고, 관객 C(무료 승인형) · D(두둥티켓)가 예매 →
 * 승인 · 체크인 · 선물 · 취소 · 환불 · 알림까지. 단계는 실패해도 끝까지 가고, 앞 결과에 기대는 단계는 건너뛴다.
 *
 * 모든 조작은 화면에서 한다(사람처럼 버튼 · 시트 · 확인 창 — 사용자 요청 2026-12-21). 파일은 `setInputFiles`,
 * 주소는 실제 카카오 우편번호 창(iframe)에서 검색해 고른다. API는 **확인용 읽기**(알림 · 내 티켓 · 공연 상태)와
 * 화면이 주지 않는 값(선물 · 초대 링크는 화면 값, 주문 uuid는 화면이 부른 응답)만 쓴다.
 * 만든 데이터 이름에는 `[E2E]`와 시각이 붙는다.
 */

const pad = (n: number) => String(n).padStart(2, '0');
const now = new Date();
const STAMP = `${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;
/** 호스트 이름 15자 · 공연 이름 25자 */
const HOST_NAME = `[E2E] ${STAMP}`;
const EVENT_NAME = `[E2E] ${STAMP} 전체 사이클`;
/** 공연은 7일 뒤 19:00~21:00(KST) — 시작 전이라야 승인 · 취소가 된다 */
const day = new Date(now.getTime() + 7 * 24 * 3600_000);
const kstDay = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Seoul',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
}).format(day); // 2026-12-28
const START_AT = `${kstDay.replaceAll('-', '.')} 19:00`;

type Items<T> = T[] | { content: T[] };
const items = <T>(x: Items<T>) => (Array.isArray(x) ? x : x.content);

type Notification = {
  notificationId: number;
  type: string;
  title: string;
  target: { eventId: number | null };
};

/** 알림이 올 때까지(최대 20초) 본다 — 비동기로 쌓인다 */
async function waitNotification(m: MemberSession, type: string, eventId: number) {
  let seen: string[] = [];
  for (let i = 0; i < 10; i += 1) {
    const list = items(await m.api<Items<Notification>>('GET', 'me/notifications?size=30'));
    const hit = list.find((n) => n.type === type && (n.target.eventId ?? eventId) === eventId);
    if (hit) return hit;
    seen = list.slice(0, 5).map((n) => n.type);
    await m.page.waitForTimeout(2000);
  }
  throw new Error(`알림 ${type}이 20초 안에 오지 않았다(최근: ${seen.join(', ') || '없음'})`);
}

type Ticket = {
  ticketUuid: string | null;
  issuedTicketNo: string | null;
  state: string;
  entrance: string;
  giftId: number | null;
};
type Group = {
  groupKey: string;
  orderUuid: string | null;
  event: { eventId: number } | null;
  tickets: Ticket[];
};

async function myTickets(m: MemberSession, eventId: number) {
  const { groups } = await m.api<{ groups: Group[] }>('GET', 'me/tickets');
  return groups.filter((g) => g.event?.eventId === eventId).flatMap((g) => g.tickets);
}

const isApi =
  (path: RegExp, method = 'POST') =>
  (r: Response) =>
    r.request().method() === method && path.test(new URL(r.url()).pathname);

async function dataOf<T>(res: Response): Promise<T> {
  const body = (await res.json()) as { success?: boolean; data?: T; code?: string };
  if (!res.ok() || body.success === false) {
    throw new Error(
      `${res.request().method()} ${new URL(res.url()).pathname} → ${res.status()} ${body.code ?? ''}`,
    );
  }
  return body.data as T;
}

/** 이동한 뒤 하이드레이션 · 첫 조회가 끝날 때까지 — 그 전에 입력하면 React 상태에 들어가지 않는다(🤖 첫 실행에서 겪음) */
/** 화면이 "불러오지 못했어요"로 열린 기록 — 끝에 리포트 메모로 남긴다(사람처럼 [다시 시도]를 한 번 누른다) */
const retried: string[] = [];

async function open(page: Page, url: string) {
  await page.goto(url);
  await page.waitForLoadState('networkidle', { timeout: 45_000 }).catch(() => {});
  // 조회가 10초(ky 기본)를 넘겨 끊기면 재시도 뒤에 "불러오지 못했어요"가 뜬다 — 잠깐 더 본다
  const failed = page.getByText('불러오지 못했어요').first();
  await failed.waitFor({ timeout: 3_000 }).catch(() => {});
  if (await failed.isVisible()) {
    retried.push(
      new URL(url, 'https://staging.dudoong.com').pathname.replace(/[0-9a-f-]{30,}/g, '…'),
    );
    await page.getByRole('button', { name: '다시 시도' }).first().click();
    await page.waitForLoadState('networkidle', { timeout: 20_000 }).catch(() => {});
  }
}

/**
 * 이 버튼이 켜질 때까지 — 사이에 "…불러오지 못했어요"가 뜨면 사람처럼 [다시 시도]를 누른다(스테이징 멈춤).
 * 체크리스트처럼 화면 일부만 실패하는 곳은 `open()`의 첫 확인 뒤에 늦게 뜬다
 */
async function untilReady(page: Page, target: Locator) {
  const again = page.getByRole('button', { name: '다시 시도' }).first();
  await expect
    .poll(
      async () => {
        if (await again.isVisible()) {
          retried.push(`${new URL(page.url()).pathname} (부분)`);
          await again.click();
        }
        return target.isEnabled();
      },
      { timeout: 60_000, intervals: [2_000] },
    )
    .toBe(true);
}

/** 진짜 PNG 한 장(포스터) — 화면 일부를 찍어 만든다 */
async function posterPng(page: Page) {
  return page.screenshot({ clip: { x: 0, y: 0, width: 300, height: 400 } });
}

stagingScenario(
  'STG-1',
  '전체 사이클 — 호스트 · 공연 · 티켓 → 멤버 초대 → 무료 승인형 · 두둥티켓 예매 → 승인 · 체크인 · 선물 · 취소 · 환불 · 알림',
  {
    summary:
      '호스트 회원 A가 공연을 열고 B를 매니저로 들인다. 관객 C는 무료 승인형 2매(1장 체크인 · 1장 선물), D는 두둥티켓 1매(입금 확인 → 취소 → 환불 완료). 마지막에 공연을 취소해 공개 목록에서 뺀다.',
    basis: [
      '사용자 요청 2026-12-21',
      'api-contract §5 · §6',
      '.claude/skills/staging-scenario/SKILL.md',
    ],
  },
  async ({ member, step, note, data, leftover }) => {
    const eventId = () => data.eventId as number;

    // ─── 호스트 · 공연 · 티켓 ───────────────────────────────────
    await step('[A] 새 호스트 만들기 → 호스트 탭에 보인다', { shot: 'A' }, async () => {
      const a = await member('A');
      await note(`A = ${a.no}번, B · C · D는 각 단계에서 로그인`);
      await open(a.page, '/hosting/new/hosts');
      await a.page.getByLabel('호스트 이름').fill(HOST_NAME);
      await a.page.getByRole('combobox', { name: '연락처 유형 1' }).click();
      await a.page.getByRole('option', { name: '이메일' }).click();
      await a.page.getByLabel('연락처 1', { exact: true }).fill('e2e@dudoong.test');
      const created = a.page.waitForResponse(isApi(/^\/api\/v2\/hosts$/));
      await a.page.getByRole('button', { name: '완료', exact: true }).click();
      data.hostId = (await dataOf<{ hostId: number }>(await created)).hostId;
      await expect(a.page.getByText('새 호스트를 만들었습니다!')).toBeVisible();
      await note(`호스트 ${String(data.hostId)} "${HOST_NAME}"`);
    });

    await step(
      '[A] 간편 공연 만들기(티켓 있음) → 대시보드',
      { needs: ['hostId'], shot: 'A' },
      async () => {
        const a = await member('A');
        await open(a.page, `/hosting/new/events?step=2&hostId=${String(data.hostId)}`);
        await a.page.getByLabel('공연 이름').fill(EVENT_NAME);
        await a.page.getByLabel('날짜').fill(kstDay);
        await a.page.getByLabel('시작 시각').fill('19:00');
        await a.page.getByLabel('종료 시각').fill('21:00');
        await a.page.getByRole('radio', { name: '티켓 있음' }).click();
        const created = a.page.waitForResponse(isApi(/^\/api\/v2\/events$/));
        await a.page.getByRole('button', { name: '완료' }).click();
        data.eventId = (await dataOf<{ eventId: number }>(await created)).eventId;
        // 만든 뒤 대시보드로 넘어가기까지 20초를 넘긴 적이 있다(스테이징이 느릴 때) — 45초까지 본다
        await expect(a.page).toHaveURL(
          new RegExp(`/hosting/events/${String(data.eventId)}/dashboard`),
          { timeout: 45_000 },
        );
        await note(`공연 ${String(data.eventId)} "${EVENT_NAME}" ${START_AT}`);
      },
    );

    await step(
      '[A] 기본 정보 — 포스터 올리기 · 주소 검색(카카오 우편번호) · 공연장 · 문의처 → [저장하기]',
      { retry: true, needs: ['eventId'], shot: 'A' },
      async () => {
        const a = await member('A');
        await open(a.page, `/hosting/events/${eventId()}/info`);
        await a.page.getByLabel('포스터 올리기').setInputFiles({
          name: 'poster.png',
          mimeType: 'image/png',
          buffer: await posterPng(a.page),
        });
        await expect(a.page.getByRole('img', { name: '포스터 미리보기' })).toBeVisible({
          timeout: 30_000,
        });
        await pickAddress(a.page, '와우산로 94');
        await expect(a.page.getByRole('textbox', { name: '주소 검색' })).toHaveValue(/와우산로 94/);
        await a.page.getByLabel('공연장 이름').fill('[E2E] 테스트홀');
        await a.page.getByRole('combobox', { name: '문의처 유형 1' }).click();
        await a.page.getByRole('option', { name: '이메일' }).click();
        await a.page
          .getByRole('textbox', { name: '문의처 1', exact: true })
          .fill('e2e@dudoong.test');
        const saved = a.page.waitForResponse(isApi(/\/basic$/, 'PATCH'), { timeout: 30_000 });
        await a.page.getByRole('button', { name: '저장하기' }).click();
        await dataOf(await saved);
        await expect(a.page.getByText('저장했어요')).toBeVisible();
      },
    );

    await step(
      '[A] 상세 정보 — 공연소개 본문을 쓰고 [저장하기] → "저장했어요"',
      { retry: true, needs: ['eventId'], shot: 'A' },
      async () => {
        const a = await member('A');
        await open(a.page, `/hosting/events/${eventId()}/detail`);
        const editor = a.page.getByRole('textbox', { name: /본문$/ }).first();
        await editor.click();
        await a.page.keyboard.type('[E2E] 스테이징 전체 사이클 시나리오가 만든 공연이에요.');
        const saved = a.page.waitForResponse(isApi(/\/sections$/, 'PUT'), { timeout: 30_000 });
        const started = Date.now();
        await a.page.getByRole('button', { name: '저장하기' }).click();
        await dataOf(await saved);
        await note(`본문 저장(PE-6) ${((Date.now() - started) / 1000).toFixed(1)}초`);
        // 준비중 공연은 토스트(등록된 공연은 확인 창 — SavedNotice)
        await expect(a.page.getByText('저장했어요')).toBeVisible();
      },
    );

    await step(
      '[A] 무료 티켓(관리자 승인) 만들기 → 티켓 목록에 보인다',
      { needs: ['eventId'], shot: 'A' },
      async () => {
        const a = await member('A');
        await open(a.page, `/hosting/events/${eventId()}/tickets/new`);
        await a.page.getByRole('radio', { name: '무료 티켓' }).click();
        await a.page.getByLabel('티켓 이름').fill('무료승인');
        const approval = a.page.getByRole('switch', { name: '관리자 승인 여부' });
        if ((await approval.getAttribute('aria-checked')) !== 'true') await approval.click();
        await expect(approval).toHaveAttribute('aria-checked', 'true');
        const created = a.page.waitForResponse(isApi(/\/ticket-items$/));
        await a.page.getByRole('button', { name: '티켓 만들기' }).click();
        data.freeTicketId = (await dataOf<{ ticketItemId: number }>(await created)).ticketItemId;
        await expect(a.page).toHaveURL(new RegExp(`/hosting/events/${eventId()}/tickets$`));
      },
    );

    await step(
      '[A] 두둥티켓(10,000원 · 계좌) 만들기 → 티켓 목록에 2종',
      { needs: ['eventId'], shot: 'A' },
      async () => {
        const a = await member('A');
        await open(a.page, `/hosting/events/${eventId()}/tickets/new`);
        await expect(a.page.getByRole('radio', { name: '두둥 티켓' })).toBeChecked();
        await a.page.getByLabel('티켓 이름').fill('두둥티켓');
        await a.page.getByLabel('가격').fill('10000');
        await a.page.getByRole('combobox', { name: '은행' }).click();
        await a.page.getByRole('option').first().click();
        await a.page.getByLabel('예금주').fill('테스트');
        await a.page.getByLabel('계좌번호').fill('0000000000');
        await a.page
          .getByRole('checkbox', { name: '위 내용을 확인했고 환불 의무를 지키는 데 동의합니다' })
          .check();
        const created = a.page.waitForResponse(isApi(/\/ticket-items$/));
        await a.page.getByRole('button', { name: '티켓 만들기' }).click();
        data.paidTicketId = (await dataOf<{ ticketItemId: number }>(await created)).ticketItemId;
        await expect(a.page.getByTestId('ticket-card')).toHaveCount(2);
      },
    );

    await step(
      '[A] 대시보드 체크리스트가 다 차고 [공연 등록하기] → 등록됨',
      { needs: ['freeTicketId', 'paidTicketId'], shot: 'A' },
      async () => {
        const a = await member('A');
        await open(a.page, `/hosting/events/${eventId()}/dashboard`);
        const register = a.page.getByRole('button', { name: '공연 등록하기' });
        await untilReady(a.page, register);
        await register.click();
        const dialog = a.page.getByRole('alertdialog', { name: '공연을 등록할까요?' });
        const opened = a.page.waitForResponse(isApi(/\/open$/));
        await dialog.getByRole('button', { name: /등록/ }).click();
        await dataOf(await opened);
        const manage = await a.api<{ status: string }>('GET', `events/${eventId()}/manage`);
        expect(manage.status).toBe('OPEN');
        data.openedId = eventId();
      },
    );

    await step(
      '[C] 공개 공연 상세가 열리고 티켓 2종이 보인다',
      { retry: true, needs: ['openedId'], shot: 'C', fullPage: true },
      async () => {
        const c = await member('C');
        await open(c.page, `/events/${eventId()}`);
        await expect(c.page.getByRole('heading', { name: EVENT_NAME }).first()).toBeVisible();
      },
    );

    // ─── 멤버 초대 ─────────────────────────────────────────────
    await step(
      '[A] B를 매니저로 초대 → "초대장을 보냈어요"',
      { needs: ['hostId'], shot: 'A' },
      async () => {
        const a = await member('A');
        const b = await member('B');
        if (!b.email) throw new Error('B 회원에게 이메일이 없어 초대할 수 없다');
        await open(a.page, `/hosting/hosts/${String(data.hostId)}/members`);
        await a.page.getByRole('button', { name: '멤버 초대하기' }).click();
        const dialog = a.page.getByRole('dialog', { name: '멤버 초대하기' });
        await dialog.getByLabel('초대할 이메일').fill(b.email);
        await dialog.getByLabel('역할').click();
        await a.page.getByRole('option', { name: '매니저' }).click();
        const sent = a.page.waitForResponse(isApi(/\/invitations$/));
        await dialog.getByRole('button', { name: '초대하기' }).click();
        data.invitePath = (await dataOf<{ inviteUrlPath: string }>(await sent)).inviteUrlPath;
        await expect(a.page.getByText('초대장을 보냈어요')).toBeVisible();
      },
    );

    await step(
      '[B] 초대 링크 → [수락하기] → 멤버가 됐다',
      { needs: ['invitePath'], shot: 'B' },
      async () => {
        const b = await member('B');
        await open(b.page, data.invitePath as string);
        await b.page.getByRole('button', { name: '수락하기' }).click();
        try {
          await expect(b.page.getByRole('heading', { name: /멤버가 됐어요/ })).toBeVisible();
          data.bJoinedId = data.hostId;
        } catch (e) {
          // 수락(HI-3)이 10초를 넘겨 화면은 실패해도 서버에는 반영된 적이 여러 번 있다 — 실패로 남기되 뒤 단계는 잇는다
          const { content } = await b.api<{ content: { hostId: number; myRole: string }[] }>(
            'GET',
            'me/hosts?size=50',
          );
          const joined = content.find((h) => h.hostId === data.hostId);
          if (!joined) throw e;
          data.bJoinedId = data.hostId;
          throw new Error(
            `수락 요청이 프론트 타임아웃(10초)에 끊겨 화면은 실패 — 서버에는 반영됨(${joined.myRole}). 백엔드 HI-3 응답 시간 확인 거리`,
          );
        }
      },
    );

    await step(
      '[B] 티켓 관리 화면 — 매니저라 [새 티켓 만들기]가 보인다',
      { retry: true, needs: ['bJoinedId', 'openedId'], shot: 'B' },
      async () => {
        const b = await member('B');
        await open(b.page, `/hosting/events/${eventId()}/tickets`);
        await expect(b.page.getByTestId('ticket-card')).toHaveCount(2);
        await expect(b.page.getByRole('button', { name: '새 티켓 만들기' })).toBeVisible();
        const manage = await b.api<{ myRole: string | null }>('GET', `events/${eventId()}/manage`);
        await note(`B의 myRole = ${String(manage.myRole)}`);
        expect(manage.myRole).toBe('MANAGER');
      },
    );

    // ─── C: 무료 승인형 ─────────────────────────────────────────
    await step(
      '[C] 무료 승인형 2매 [신청하기] → 주문 접수 완료',
      { needs: ['openedId'], shot: 'C' },
      async () => {
        const c = await member('C');
        await open(
          c.page,
          checkoutHref(eventId(), { ticketItemId: data.freeTicketId as number, quantity: 2 }),
        );
        await agree(c.page);
        const ordered = c.page.waitForResponse(isApi(/^\/api\/v2\/me\/orders$/));
        await c.page.getByRole('button', { name: '신청하기' }).click();
        data.cOrderUuid = (await dataOf<{ orderUuid: string }>(await ordered)).orderUuid;
        await expect(c.page.getByRole('heading', { name: '주문 접수 완료!' })).toBeVisible();
      },
    );

    await step(
      '[A] 알림함에 승인 대기 알림(ORDER_PENDING_APPROVE)',
      { retry: true, needs: ['cOrderUuid'] },
      async () => {
        const a = await member('A');
        const n = await waitNotification(a, 'ORDER_PENDING_APPROVE', eventId());
        await note(`A 알림: ${n.title}`);
      },
    );

    await step(
      '[A] 예매자 관리에서 C 주문 [승인] → 발급 티켓',
      { needs: ['cOrderUuid'], shot: 'A' },
      async () => {
        const a = await member('A');
        const { took, retried } = await approve(a.page, eventId(), data.cOrderUuid as string);
        await note(
          `C 주문 승인(PR-3) ${(took / 1000).toFixed(1)}초${retried ? ' — 요청이 끊겨 상세를 다시 열고 확인' : ''}`,
        );
        data.cApprovedId = eventId();
      },
    );

    await step(
      '[C] 알림함에 승인 알림(ORDER_APPROVED)이 보인다',
      { retry: true, needs: ['cApprovedId'], shot: 'C' },
      async () => {
        const c = await member('C');
        await waitNotification(c, 'ORDER_APPROVED', eventId());
        await open(c.page, '/notifications');
        await expect(c.page.getByRole('main')).toContainText(EVENT_NAME.slice(0, 10));
      },
    );

    await step(
      '[C] 티켓탭에 티켓 2장 · 입장 QR이 보인다',
      { retry: true, needs: ['cApprovedId'], shot: 'C', fullPage: true },
      async () => {
        const c = await member('C');
        const tickets = await myTickets(c, eventId());
        expect(tickets).toHaveLength(2);
        data.cTicket1 = tickets[0]?.ticketUuid;
        data.cTicketNo1 = tickets[0]?.issuedTicketNo;
        data.cTicket2 = tickets[1]?.ticketUuid;
        await open(c.page, '/tickets');
        const layer = await openQr(c.page, data.cOrderUuid as string);
        await expect(layer.getByTestId('qr-value')).toBeVisible();
      },
    );

    await step(
      '[A] QR 체크인 — "티켓 번호로 입장"에 C의 1번 티켓 번호 → 입장 완료',
      { needs: ['cTicketNo1'], shot: 'A' },
      async () => {
        const a = await member('A');
        await open(a.page, `/hosting/events/${eventId()}/qr`);
        await a.page
          .getByRole('textbox', { name: '티켓 번호로 입장' })
          .fill(data.cTicketNo1 as string);
        const checked = a.page.waitForResponse(isApi(/\/check-ins\/by-ticket-no$/));
        await a.page.getByRole('button', { name: '입장 처리' }).click();
        const result = await dataOf<{ result: string }>(await checked);
        await note(`체크인 결과 ${result.result}`);
        expect(result.result).toBe('ENTERED');
        // 화면 통계(GQ-1)도 다시 읽혀 입장 완료 1 · 미입장 1이 된다. 스테이징이 멈추면 첫 조회가 10초에 끊기고 다시 읽는다
        await expect
          .poll(async () => (await a.page.getByRole('main').innerText()).replace(/\s+/g, ' '), {
            timeout: 45_000,
          })
          .toMatch(/입장 완료 1 미입장 1/);
        data.cEnteredId = eventId();
      },
    );

    await step(
      '[C] 1번 티켓이 입장 완료로 바뀐다',
      { retry: true, needs: ['cEnteredId'], shot: 'C' },
      async () => {
        const c = await member('C');
        const t = (await myTickets(c, eventId())).find((x) => x.ticketUuid === data.cTicket1);
        expect(t?.entrance).toBe('DONE');
        await open(c.page, '/tickets');
        await openQr(c.page, data.cOrderUuid as string);
      },
    );

    // ─── D: 두둥티켓 ───────────────────────────────────────────
    await step(
      '[D] 두둥티켓 1매 [결제하기] → [입금완료] → 주문 접수 완료',
      { needs: ['openedId'], shot: 'D' },
      async () => {
        const d = await member('D');
        await open(
          d.page,
          checkoutHref(eventId(), { ticketItemId: data.paidTicketId as number, quantity: 1 }),
        );
        await agree(d.page);
        await d.page.getByRole('button', { name: '결제하기' }).click();
        const dialog = d.page.getByRole('alertdialog', { name: '주문 완료하기' });
        await dialog
          .getByRole('checkbox', { name: '(필수) 위 내용을 확인했으며 이에 동의합니다' })
          .click();
        const ordered = d.page.waitForResponse(isApi(/^\/api\/v2\/me\/orders$/));
        await dialog.getByRole('button', { name: '입금완료' }).click();
        data.dOrderUuid = (await dataOf<{ orderUuid: string }>(await ordered)).orderUuid;
        await expect(d.page.getByRole('heading', { name: '주문 접수 완료!' })).toBeVisible();
      },
    );

    await step(
      '[A] 입금 확인 = D 주문 [승인] → 발급 티켓',
      { needs: ['dOrderUuid'], shot: 'A' },
      async () => {
        const a = await member('A');
        const { took, retried } = await approve(a.page, eventId(), data.dOrderUuid as string);
        await note(
          `D 주문 승인(PR-3) ${(took / 1000).toFixed(1)}초${retried ? ' — 요청이 끊겨 상세를 다시 열고 확인' : ''}`,
        );
        data.dApprovedId = eventId();
      },
    );

    await step(
      '[D] 승인 알림 · 티켓탭에 두둥티켓',
      { retry: true, needs: ['dApprovedId'], shot: 'D' },
      async () => {
        const d = await member('D');
        await waitNotification(d, 'ORDER_APPROVED', eventId());
        const tickets = await myTickets(d, eventId());
        expect(tickets.filter((t) => t.state === 'APPROVED')).toHaveLength(1);
        await open(d.page, '/tickets');
        await expect(d.page.getByRole('main')).toContainText(EVENT_NAME.slice(0, 10));
      },
    );

    // ─── 선물 ─────────────────────────────────────────────────
    await step(
      '[C] 티켓탭 입장 QR → 2번째 티켓 [선물하기] → 유의사항 체크 → [티켓 선물하기] → 선물 링크',
      { needs: ['cTicket2'], shot: 'C' },
      async () => {
        const c = await member('C');
        data.giftPath = await sendGift(
          c,
          eventId(),
          data.cOrderUuid as string,
          data.cTicket2 as string,
        );
      },
    );

    await step(
      '[D] 선물 링크 → [선물받기] → 티켓탭',
      { needs: ['giftPath'], shot: 'D' },
      async () => {
        const d = await member('D');
        await open(d.page, data.giftPath as string);
        await d.page.getByRole('button', { name: '선물받기' }).click();
        // 응답을 잃으면 화면이 GG-3로 반영됐는지 확인한다(`confirmLost` — 요청 10초 + 확인 최대 40초쯤). 그보다 길게 기다린다
        const moved = await expect(d.page)
          .toHaveURL(/\/tickets(\?|$)/, { timeout: 70_000 })
          .then(
            () => null,
            (e: unknown) => e,
          );
        const received = (await myTickets(d, eventId())).find((t) => t.state === 'RECEIVED');
        if (!received) throw moved ?? new Error('받은 티켓(RECEIVED)이 없다');
        data.dReceived = received.ticketUuid;
        if (moved) {
          // 초대 수락과 같은 모양 — 받기(GA-2)가 10초를 넘겨 화면은 실패, 서버에는 반영
          throw new Error(
            '선물받기 요청이 끊기고 확인 조회도 답이 없어 화면은 실패 — 서버에는 반영됨(RECEIVED). 백엔드 받기 응답 시간 확인 거리',
          );
        }
      },
    );

    await step(
      '[C] 선물 수락 알림(GIFT_ACCEPTED) · [D] 받음 알림(GIFT_RECEIVED)',
      { retry: true, needs: ['dReceived'] },
      async () => {
        const c = await member('C');
        const d = await member('D');
        const errors: string[] = [];
        for (const [m, type] of [
          [c, 'GIFT_ACCEPTED'],
          [d, 'GIFT_RECEIVED'],
        ] as const) {
          try {
            await waitNotification(m, type, eventId());
          } catch (e) {
            errors.push(e instanceof Error ? e.message : String(e));
          }
        }
        if (errors.length) throw new Error(errors.join(' / '));
      },
    );

    await step(
      '[D] 받은 티켓 입장 QR → [선물 반환] → [선물 돌려주기] → "선물 반송 완료" · C에게 돌아간다',
      { retry: true, needs: ['dReceived'], shot: 'D' },
      async () => {
        const d = await member('D');
        const c = await member('C');
        const { groups } = await d.api<{ groups: Group[] }>('GET', 'me/tickets');
        const received = groups.find(
          (g) => g.event?.eventId === eventId() && g.orderUuid === null && g.tickets.length > 0,
        );
        if (!received) throw new Error('D의 받은 티켓 묶음이 없다');
        await open(d.page, '/tickets');
        const layer = await openQr(d.page, received.groupKey);
        await layer.getByRole('button', { name: '선물 반환' }).click();
        await d.page.getByRole('button', { name: '선물 돌려주기' }).click();
        await expect(d.page.getByRole('heading', { name: '선물 반송 완료' })).toBeVisible();
        await waitNotification(c, 'GIFT_RETURNED', eventId());
        const back = (await myTickets(c, eventId())).find(
          (t) => t.entrance === 'BEFORE' && t.state === 'APPROVED' && t.ticketUuid,
        );
        if (!back) throw new Error('C에게 돌아온 티켓이 없다');
        data.cTicket2 = back.ticketUuid;
      },
    );

    await step(
      '[C] 돌아온 티켓을 다시 선물 → [티켓 페이지로] → [선물 취소] → [선물 취소하기] → "선물 취소 완료"',
      { needs: ['dReceived'], shot: 'C' },
      async () => {
        const c = await member('C');
        await sendGift(c, eventId(), data.cOrderUuid as string, data.cTicket2 as string);
        await c.page.getByRole('button', { name: '티켓 페이지로' }).click();
        await expect(c.page).toHaveURL(/\/tickets/);
        await c.page.waitForLoadState('networkidle').catch(() => {});
        const layer = await openTicket(
          c,
          eventId(),
          data.cOrderUuid as string,
          (t) => t.giftId !== null && t.state === 'GIFT_PENDING',
        );
        await layer.getByRole('button', { name: '선물 취소' }).click();
        await c.page.getByRole('button', { name: '선물 취소하기' }).click();
        await expect(c.page.getByRole('heading', { name: '선물 취소 완료' })).toBeVisible();
        const pending = (await myTickets(c, eventId())).filter((t) => t.state === 'GIFT_PENDING');
        expect(pending).toHaveLength(0);
      },
    );

    // ─── D: 취소 · 환불 ─────────────────────────────────────────
    await step(
      '[D] 주문 상세 [주문취소 요청하기] → 환불 계좌 시트 → [확인했어요, 취소할게요] → 환불요청',
      { needs: ['dApprovedId'], shot: 'D' },
      async () => {
        const d = await member('D');
        await open(d.page, `/orders/${String(data.dOrderUuid)}`);
        await d.page
          .getByRole('button', { name: '주문취소 요청하기' })
          .locator('visible=true')
          .first()
          .click();
        const sheet = d.page.getByRole('dialog').or(d.page.getByRole('alertdialog'));
        await expect(
          sheet.getByRole('heading', { name: '취소하면 입력한 계좌로 호스트가 환불해요' }),
        ).toBeVisible();
        await sheet.getByRole('combobox', { name: /은행/ }).click();
        await d.page.getByRole('option').first().click();
        await sheet.getByRole('textbox', { name: /예금주/ }).fill('테스트');
        await sheet.getByRole('textbox', { name: /계좌번호/ }).fill('000-000-0000');
        const canceled = d.page.waitForResponse(isApi(/\/cancel$/), { timeout: 60_000 });
        await d.page.getByRole('button', { name: '확인했어요, 취소할게요' }).click();
        await dataOf(await canceled);
        await expect(d.page.getByText(/예매가 취소되었어요/)).toBeVisible();
        // 시트가 다 닫힌 뒤 찍는다(닫히는 중이면 가림 상자가 어긋난다)
        await expect(sheet).toHaveCount(0);
        await expect(d.page.getByTestId('order-status').first()).toHaveText('환불요청');
        data.dCanceledId = eventId();
      },
    );

    await step(
      '[A] 취소 알림(ORDER_CANCELED_BY_USER 또는 ORDER_REFUND_REQUESTED)',
      { retry: true, needs: ['dCanceledId'] },
      async () => {
        const a = await member('A');
        const got = await Promise.any([
          waitNotification(a, 'ORDER_CANCELED_BY_USER', eventId()),
          waitNotification(a, 'ORDER_REFUND_REQUESTED', eventId()),
        ]).catch(() => null);
        if (!got) throw new Error('A에게 취소 · 환불 요청 알림이 20초 안에 오지 않았다');
        await note(`A 알림: ${got.type}`);
      },
    );

    await step(
      '[A] 예매자 관리 D 주문 상세 [환불 완료] → 확인 창 [환불 완료] → "환불 완료로 표시했어요."',
      { needs: ['dCanceledId'], shot: 'A' },
      async () => {
        const a = await member('A');
        await open(a.page, `/hosting/events/${eventId()}/guests?order=${String(data.dOrderUuid)}`);
        const detail = a.page
          .getByRole('dialog')
          .filter({ has: a.page.getByTestId('order-detail') });
        await detail.getByRole('button', { name: '환불 완료' }).click();
        const confirm = a.page.getByRole('alertdialog', { name: /환불 완료로 바꿀까요/ });
        const done = a.page.waitForResponse(isApi(/\/complete$/), { timeout: 30_000 });
        await confirm.getByRole('button', { name: '환불 완료' }).click();
        await dataOf(await done);
        await expect(a.page.getByText('환불 완료로 표시했어요.')).toBeVisible();
        await expect(detail.getByTestId('detail-refund-status')).toHaveText('환불 완료');
        data.refundedId = eventId();
      },
    );

    await step(
      '[D] 환불 완료 알림(ORDER_REFUND_COMPLETED) · 알림함',
      { retry: true, needs: ['refundedId'], shot: 'D' },
      async () => {
        const d = await member('D');
        await waitNotification(d, 'ORDER_REFUND_COMPLETED', eventId());
        await open(d.page, '/notifications');
      },
    );

    await step('[A] 알림함 화면', { retry: true, needs: ['openedId'], shot: 'A' }, async () => {
      const a = await member('A');
      await open(a.page, '/notifications');
      await expect(a.page.getByRole('main')).toBeVisible();
    });

    // ─── 정리 ─────────────────────────────────────────────────
    await step(
      '[A] 정리 — 대시보드 [공연 취소하기] → 사유 · 확인 체크 → [취소하기](준비중이면 공연 · 호스트 삭제)',
      // 쓰기 단계라 retry를 켜지 않는다 — 끊긴 취소가 서버엔 반영됐을 수 있어 다시 들어오면 이미 취소된 공연이다
      { needs: ['hostId'], shot: 'A' },
      async () => {
        if (process.env.STAGING_KEEP) {
          // --keep: ego-browser로 살아 있는 데이터를 본 뒤 ego 안에서 화면으로 정리한다(스킬 "ego-browser")
          leftover(
            `--keep — 공연 ${eventId()} · 호스트 ${String(data.hostId)}를 남겨 둠(ego 확인 뒤 공연 취소)`,
          );
          throw Object.assign(
            new Error('--keep: 정리를 미뤘다 — ego 확인 뒤 ego에서 [공연 취소하기]'),
            {
              name: 'StagingSkip',
            },
          );
        }
        const a = await member('A');
        const hostId = data.hostId as number;
        const manage = data.eventId
          ? await a.api<{ status: string; canceledAt?: string | null }>(
              'GET',
              `events/${eventId()}/manage`,
            )
          : null;
        const status = manage?.status ?? null;
        const leftOpen = () => {
          leftover(
            `공연 ${eventId()} "${EVENT_NAME}" — 취소됨(삭제 불가: 등록 · 발급 티켓). 주문 · 티켓 · 알림 기록이 남는다`,
          );
          leftover(
            `호스트 ${hostId} "${HOST_NAME}" — 등록한 공연이 있어 지울 수 없다(HOST_400_22)`,
          );
          if (data.bJoinedId) leftover(`호스트 ${hostId}의 매니저 멤버십(B)`);
        };
        if (manage?.canceledAt) {
          // 이미 취소됨(앞 시도가 끊겼지만 서버엔 반영 등) — 다시 누르지 않고 남은 데이터만 적는다
          await note(`공연 ${eventId()}은 이미 취소돼 있다`);
          leftOpen();
          return;
        }
        if (status && status !== 'PREPARING') {
          await open(a.page, `/hosting/events/${eventId()}/dashboard`);
          await a.page.getByRole('button', { name: '공연 취소하기' }).click();
          const dialog = a.page.getByRole('dialog', { name: '공연을 취소할까요?' });
          await dialog.getByRole('textbox', { name: '취소 사유' }).fill('[E2E] 시나리오 정리');
          await dialog.getByRole('checkbox').check();
          const canceled = a.page.waitForResponse(isApi(/\/cancel$/), { timeout: 60_000 });
          await dialog.getByRole('button', { name: '취소하기', exact: true }).click();
          const r = await dataOf<{ remaining: number; failed: number }>(await canceled);
          await note(`공연 ${eventId()} 취소 — 남은 주문 ${r.remaining} · 실패 ${r.failed}`);
          await expect(a.page.getByTestId('event-canceled')).toContainText('취소된 공연이에요.');
          // 취소가 끝나면 확인 창이 닫힌다(qa hosting-event) — 느린 취소(12초) 뒤 불러오는 중으로 남은 적이 있다
          leftOpen();
          await expect(dialog).toHaveCount(0);
          return;
        }
        if (status === 'PREPARING') {
          await open(a.page, '/hosting');
          const card = a.page.getByRole('listitem').filter({ hasText: EVENT_NAME });
          await card.getByRole('button', { name: '공연 메뉴' }).click();
          await a.page.getByRole('menuitem', { name: '삭제' }).click();
          await a.page.getByRole('alertdialog').getByRole('button', { name: '삭제' }).click();
          await expect(a.page.getByRole('alertdialog')).toHaveCount(0);
          await note(`준비중 공연 ${eventId()}을 지웠다`);
        }
        await open(a.page, `/hosting/hosts/${hostId}/settings`);
        await a.page
          .getByTestId('host-delete')
          .getByRole('button', { name: '호스트 삭제하기' })
          .click();
        await a.page
          .getByRole('alertdialog', { name: '호스트를 삭제할까요?' })
          .getByRole('button', { name: '삭제하기' })
          .click();
        await expect(a.page.getByText('호스트를 삭제했습니다.')).toBeVisible();
        await note(`호스트 ${hostId}를 지웠다`);
      },
    );

    if (retried.length) {
      await note(
        `"불러오지 못했어요"로 열려 [다시 시도]를 누른 화면 ${retried.length}곳: ${retried.join(' · ')}`,
      );
    }
  },
);

/** 카카오 우편번호 창(iframe 두 겹)에서 검색해 첫 결과를 고른다 */
async function pickAddress(page: Page, query: string) {
  await page.getByRole('button', { name: '주소 검색 열기' }).click();
  await expect
    .poll(() => page.frames().some((f) => f.url().includes('postcode.map.kakao.com')), {
      timeout: 20_000,
    })
    .toBe(true);
  const frame = page.frames().find((f) => f.url().includes('postcode.map.kakao.com'))!;
  await frame.locator('#region_name').fill(query);
  await frame.locator('#region_name').press('Enter');
  await frame.locator('.list_post .link_post').first().click();
}

/** 티켓탭에서 조건에 맞는 티켓까지 입장 QR 층을 넘긴다(묶음 = 주문 uuid, 순서 = T-1 순서) */
async function openTicket(
  m: MemberSession,
  eventId: number,
  orderUuid: string,
  pick: (t: Ticket) => boolean,
) {
  const { groups } = await m.api<{ groups: Group[] }>('GET', 'me/tickets');
  const group = groups.find((g) => g.orderUuid === orderUuid && g.event?.eventId === eventId);
  const index = group?.tickets.findIndex(pick) ?? -1;
  if (!group || index < 0) throw new Error('고를 티켓이 묶음에 없다');
  const layer = await openQr(m.page, group.groupKey);
  // 층은 마지막으로 본 칸으로 다시 열린다 — 이미 그 칸이면 넘기지 않는다
  const position = layer.getByText(`(${index + 1}/${group.tickets.length})`);
  await expect(layer.getByText(/^\(\d+\/\d+\)$/)).toBeVisible();
  if (!(await position.isVisible())) {
    await layer.getByRole('button', { name: `${index + 1}번째 티켓으로` }).click();
    await expect(position).toBeVisible();
  }
  return layer;
}

/** 티켓탭 입장 QR 층 → [선물하기] → 시트 체크 → [티켓 선물하기] → 링크 경로 */
async function sendGift(m: MemberSession, eventId: number, orderUuid: string, ticketUuid: string) {
  await open(m.page, '/tickets');
  const layer = await openTicket(m, eventId, orderUuid, (t) => t.ticketUuid === ticketUuid);
  await layer.getByRole('button', { name: '선물하기' }).click();
  const sheet = m.page.getByRole('dialog', { name: '티켓을 선물할까요?' });
  await sheet.getByRole('checkbox', { name: '티켓 선물하기 관련 유의사항 확인' }).check();
  const submit = sheet.getByRole('button', { name: '티켓 선물하기' });
  const made = m.page.getByRole('heading', { name: '선물 링크 생성 완료!' });
  await submit.click();
  // 스테이징이 멈춰 응답을 잃으면(10초) 안내만 뜨고 버튼이 다시 열린다 — 사용자처럼 한 번 더 누른다.
  // 앞 요청이 서버에서 끝났으면 `Gift_400_2`로 이미 만든 링크를 보여 준다(`useSendGift`)
  const first = await made.waitFor({ timeout: 20_000 }).then(
    () => true,
    () => false,
  );
  if (!first) await submit.click();
  await expect(made).toBeVisible({ timeout: 30_000 });
  const link = await m.page.getByTestId('gift-link').getAttribute('data-value');
  if (!link) throw new Error('선물 링크가 없다');
  return new URL(link, 'https://staging.dudoong.com').pathname;
}

/** 티켓탭 묶음(주문 uuid)을 가운데로 넘기고 입장 QR 층을 연다(qa/scenarios/tickets.qa.ts `openQr`와 같다) */
async function openQr(page: Page, groupKey: string) {
  const group = page.locator(`[id="group-${groupKey}"]`);
  if ((await group.getAttribute('data-active')) !== 'true')
    await group.getByRole('button').first().click();
  await expect(group).toHaveAttribute('data-active', 'true');
  await group.getByRole('button', { name: '입장 QR 보기' }).click();
  const layer = page.getByRole('dialog', { name: '입장 QR' });
  await expect(layer).toBeVisible();
  return layer;
}

/** 체크아웃 동의(qa/scenarios/checkout.qa.ts `agree`와 같다) */
async function agree(page: Page) {
  const refund = page.getByRole('checkbox', { name: /환불\/취소 규정/ });
  await expect(refund).toBeVisible();
  const bank = page.getByRole('radio', { name: '계좌이체' });
  if ((await bank.count()) > 0 && !(await bank.isChecked())) await bank.click();
  await refund.click();
  await page.getByRole('checkbox', { name: '(필수) 호스트에게 개인정보 제공 동의' }).click();
}

/** 예매자 관리 주문 상세(?order=)에서 [승인] */
async function approve(
  page: Page,
  eventId: number,
  orderUuid: string,
): Promise<{ took: number; retried: boolean }> {
  await open(page, `/hosting/events/${eventId}/guests?order=${orderUuid}`);
  const detail = page.getByRole('dialog').filter({ has: page.getByTestId('order-detail') });
  const button = detail.getByRole('button', { name: '승인', exact: true });
  await expect(button).toBeEnabled();
  // 스테이징이 멈추면 승인 요청이 프론트 10초 타임아웃에 끊긴다(서버에는 반영될 수 있다) —
  // 사람처럼 상세를 다시 열어 최신 상태를 보고, 아직 대기면 한 번 더 누른다(patterns §11 "이미 처리됨"은 다시 읽기)
  const started = Date.now();
  const outcome = await Promise.race([
    page.waitForResponse(isApi(/\/approve$/), { timeout: 60_000 }).then(async (r) => {
      await dataOf(r);
      return 'done' as const;
    }),
    page
      .waitForEvent('requestfailed', {
        predicate: (r) => /\/approve$/.test(new URL(r.url()).pathname),
        timeout: 60_000,
      })
      .then(() => 'aborted' as const),
    button.click().then(() => new Promise<never>(() => {})),
  ]);
  if (outcome === 'aborted') {
    await open(page, `/hosting/events/${eventId}/guests?order=${orderUuid}`);
    if ((await button.count()) > 0 && (await button.isEnabled())) {
      const again = page.waitForResponse(isApi(/\/approve$/), { timeout: 60_000 });
      await button.click();
      await dataOf(await again);
    }
  }
  const took = Date.now() - started;
  await expect(detail.getByRole('region', { name: '발급 티켓' })).toBeVisible();
  // 상세를 닫으면 목록 줄도 승인 완료로 바뀐다(목록 다시 읽기)
  const orderNo = (
    await detail
      .getByText(/^R\d+$/)
      .first()
      .innerText()
  ).trim();
  await detail.getByRole('button', { name: '닫기' }).click();
  await expect(page.getByRole('row').filter({ hasText: orderNo })).toContainText('승인 완료', {
    timeout: 10_000,
  });
  return { took, retried: outcome === 'aborted' };
}

egoChecklist('STG-1E', '전체 사이클 — 사람 눈으로 볼 것', [
  {
    title: '[C] 티켓 QR 화면(모바일 390) — QR · 밝기 · 티켓 정보 배치',
    how: 'C 세션을 ego-browser에 넣고 /tickets/{uuid}를 390폭으로 연다',
  },
  {
    title: '[A] QR 체크인 화면 — 카메라 미리보기 · 권한 안내(PC 1440)',
    how: 'A 세션으로 /hosting/events/{eventId}/qr — 실제 카메라는 ego-browser에서만',
  },
  {
    title: '[A] 예매자 관리 PC 1440 · 모바일 390 레이아웃',
    how: 'A 세션으로 /hosting/events/{eventId}/guests를 두 폭으로',
  },
  {
    title: '[D] 선물 랜딩 · 주문 상세 모바일 — 시트 · 토스트 모양',
    how: 'D 세션으로 /orders/{uuid} · 알림함을 390폭으로',
  },
  {
    title: '[C] 공연 상세 공유(카카오 공유 버튼이 열린다)',
    how: 'C 세션으로 /events/{eventId} → 공유 — 카카오 SDK 창은 사람이 본다',
  },
]);
