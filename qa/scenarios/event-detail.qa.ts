import { setMockSession } from '../../e2e/support/auth';
import { eventDetailHandlers } from '../../src/api/__mocks__/event-detail.handlers';
import { saveStoredEvent, storedEvent } from '../../src/api/__mocks__/event-store';
import { resetHostingStore } from '../../src/api/__mocks__/hosting.handlers';
import { eventWeek } from '../../src/features/audience/event/model/week-calendar';
import { envelope, expect, scenario } from '../scenario';

/**
 * 공연 상세(plan P5b 완료 기준 V). 모바일 근거는 GUI Ready(2026-11-22) — 공연상세 `759:12772`(#346) · 스크롤 `1948:25129`(#340) ·
 * 호스트 연락처 시트 `759:22611`(#337 · #338). PC는 Ready가 없어 와이어 두 열 `640:1957` · 연락처 모달 `666:14989` 자리(섞임).
 *
 * 범주 검토
 * - 크롤러: 카카오 UA OG·404·5xx·응답 HTML에 재고 없음은 e2e `event-detail.spec`(P5b-L)이 본다 — 여기서는 화면만
 * - 권한: 연락처만 사용자별(익명 가린 값 / 로그인 원문). 관리 버튼은 이 화면에 없다
 * - 에러: GP-3·GE-5 5xx는 e2e(서버 조회 → error.tsx). 브라우저 쪽 GP-5 실패 · 연락처 viewer 실패는 아래
 * - 실기기(카카오톡 공유창·공유 디버거)는 수동
 */

const EVENT = '/events/101';

scenario(
  'EVT-1',
  '공연 상세가 모바일은 한 열 + 하단 고정 바, PC(1440)는 8열 + 4열 예매 패널로 그려진다',
  {
    kind: '정상',
    summary:
      '모바일(GUI `759:12772`): 포스터(머리 아래 고정) 위로 흰 판 — 제목 · 해시태그 · 일시/장소/호스트 · 티켓 카드(누르면 고름, GP-5) · 섹션 탭(스크롤하면 머리 아래 붙음, `1948:25129`). 모바일 하단 [문의][티켓 구매하기]는 PC에서 CSS로 숨고, PC(GUI `1989:28064`, #361)는 왼쪽 8열(포스터 2열 + 요약 표 · 그 아래 중개자 고지) · 오른쪽 4열 예매 패널(주간 달력 + 티켓 옵션 + [문의][티켓 구매하기]).',
    basis: [
      'plan P5b V 범위 · PC',
      'GUI 759:12772 · 1948:25129',
      'GUI 1989:28064 [WEB] 공연상세(Ready 2026-11-22, #361)',
      'patterns §1 같은 DOM',
    ],
  },
  async ({ page, step, note, mockApi, testInfo }) => {
    const desktop = testInfo.project.name === 'desktop';
    if (desktop) await page.setViewportSize({ width: 1440, height: 1024 });
    await step('공연 상세를 열면 제목과 첫 탭 본문이 보인다', async () => {
      await page.goto(EVENT);
      await expect(
        page.getByRole('heading', { level: 1, name: '고스락 제37회 정기공연' }),
      ).toBeVisible();
      await expect(
        page
          .getByRole('navigation', { name: '공연 안내' })
          .getByRole('link', { name: '공연 소개', exact: true }),
      ).toHaveAttribute('aria-current', 'true');
      await expect(page.getByText('홍대 롤링홀').locator('visible=true').first()).toBeVisible();
    });
    await step(
      '장소는 카카오맵 [지도보기] 새 탭 링크 하나 — [길찾기]는 없다(#573 · #673)',
      async () => {
        const info = page.getByRole('region', { name: '공연 정보' });
        const link = info.getByRole('link', { name: '홍대 롤링홀 지도보기' });
        await expect(link).toHaveCount(1); // 숨긴 쪽(모바일 · PC)은 접근성 트리에서 빠진다
        await expect(link).toHaveAttribute(
          'href',
          `https://map.kakao.com/link/map/${encodeURIComponent('홍대 롤링홀')},37.5509,126.9219`,
        );
        await expect(link).toHaveAttribute('target', '_blank');
        await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
        await expect(page.getByText('길찾기')).toHaveCount(0);
      },
    );
    await step('공유 버튼은 흰 바탕(#688) — 모바일 46, PC 32', async () => {
      const share = page.getByRole('button', { name: '공유하기' }).locator('visible=true');
      await expect(share).toHaveCSS('background-color', 'rgb(255, 255, 255)');
      expect((await share.boundingBox())!.width).toBe(desktop ? 32 : 46);
    });
    await step('티켓 옵션에 가격·잔여·매진이 보인다(GP-5는 브라우저만 부른다)', async () => {
      const tickets = page.getByRole('list', { name: '티켓 옵션' }).locator('visible=true');
      await expect(tickets.getByText('15,000 원')).toBeVisible();
      await expect(tickets.getByText('잔여 42매')).toBeVisible();
      await expect(tickets.getByText('매진')).toBeVisible();
      const gp5 = mockApi.calls().filter((c) => c.path.endsWith('/events/101/ticket-items'));
      expect(gp5.length).toBeGreaterThan(0);
      expect(gp5.every((c) => c.from === 'browser')).toBe(true);
    });
    if (desktop) {
      await step(
        'PC는 오른쪽 예매 패널(411)에 주간 달력(공연일 강조 · 아래 연회색 선) · [문의] · (고르기 전에도 활성인) [티켓 구매하기]가 있고 하단 바는 없다',
        async () => {
          const aside = page.getByRole('complementary', { name: '예매' });
          // 달력 머리 = mock 공연 101 시작 일시의 연 · 월(mock 날짜는 실제 시각 기준이라 달마다 바뀐다 — 고정 문자열 대신 계산)
          const week = eventWeek(storedEvent(101)!.startAt)!;
          await expect(
            aside.getByText(`${week.year}년 ${week.month}월`, { exact: true }),
          ).toBeVisible();
          // 12열 중 4열 — 1440에서 본문 1280 → 411(GUI `1989:28118`), 공유 버튼은 PC GUI에 없다
          expect(Math.round((await aside.boundingBox())!.width)).toBe(411);
          await expect(aside.getByRole('button', { name: '문의하기' })).toBeVisible();
          await expect(aside.getByRole('button', { name: '공유하기' })).toHaveCount(0);
          // 중개자 고지(legal-copy A-1)는 요약 표 아래(GUI "예매 안내 문구" 자리 `1989:28333`) — 탭보다 위
          const notice = page.getByText(/두둥은 통신판매중개자로서/).locator('visible=true');
          const tabs = page.getByRole('navigation', { name: '공연 안내' });
          expect((await notice.boundingBox())!.y).toBeLessThan((await tabs.boundingBox())!.y);
          // 달력 아래 구분선은 연회색 #dddcda(GUI `1989:28146` — Ready 전수조사 2026-12-06)
          // 선은 높이를 차지하지 않는다 — 달력 묶음 121(GUI `1989:28119`)
          const weekBox = await aside.evaluate((el) => ({
            line: getComputedStyle(el.firstElementChild!).boxShadow,
            height: el.firstElementChild!.getBoundingClientRect().height,
          }));
          expect(weekBox.line).toBe('rgb(221, 220, 218) 0px -1px 0px 0px inset');
          expect(Math.abs(weekBox.height - 121)).toBeLessThanOrEqual(1);
          // 고르기 전에도 활성(GUI `1989:28064` 보라) — 누르면 안내 토스트. 고르기·구매는 QA ticket-select TKS-3
          await expect(aside.getByRole('button', { name: '티켓 구매하기' })).toBeEnabled();
          // 하단 바 버튼은 DOM에 있고 CSS로 숨는다(접근성 트리에서도 빠진다)
          const buy = page.locator('button', { hasText: '티켓 구매하기' });
          await expect(buy).toHaveCount(2);
          await expect(buy.nth(1)).toBeHidden();
        },
      );
    } else {
      await step(
        '모바일은 하단 고정 바 [문의][티켓 구매하기]가 보이고 오른쪽 카드는 없다',
        async () => {
          await expect(page.getByRole('button', { name: '문의하기' })).toBeVisible();
          await expect(page.getByRole('complementary', { name: '예매' })).toBeHidden();
          await page.mouse.wheel(0, 600);
        },
      );
      await step(
        '탭 줄은 스크롤하면 머리(64) + 공지 배너 아래에 붙고(#340 — sticky, 배너 고정 2026-12-20), 아래에 회색 선이 있다(`759:13060`)',
        async () => {
          const style = await page.evaluate(() => {
            const cs = getComputedStyle(document.querySelector('nav[aria-label="공연 안내"]')!);
            return { position: cs.position, top: cs.top, line: cs.boxShadow };
          });
          const banner = await page.getByTestId('notice-banner').boundingBox();
          await note(`탭 줄 top ${style.top} · 배너 높이 ${banner?.height ?? 0}`);
          expect(style).toEqual({
            position: 'sticky',
            top: `${64 + (banner?.height ?? 0)}px`,
            line: 'rgb(221, 220, 218) 0px -1px 0px 0px inset',
          });
        },
      );
      await step('티켓 카드의 "잔여 n매" 칩은 12(`808:36120` tag_v2 small)', async () => {
        const chip = page
          .getByRole('list', { name: '티켓 옵션' })
          .locator('visible=true')
          .getByText('잔여 42매');
        expect(await chip.evaluate((el) => getComputedStyle(el).fontSize)).toBe('12px');
      });
    }
  },
);

scenario(
  'EVT-2',
  'v1 실데이터 본문(HTML·MARKDOWN)이 섹션마다 정상 렌더된다 — 탭을 누르면 그 섹션으로 간다',
  {
    kind: '정상',
    summary:
      '운영 v1 본문 샘플을 돌려 쓴 섹션 10개(HTML·MARKDOWN 번갈아). 체크리스트·글자색·인용·링크·이미지가 서식대로 보이고 스크립트는 없다.',
    basis: ['plan P5b 완료 기준 V', 'patterns §14 섹션 뷰어', 'fixtures/v1-sections'],
    mocks: [...eventDetailHandlers.tenSections(101)],
  },
  async ({ page, step }) => {
    await page.goto(EVENT);
    const nav = page.getByRole('navigation', { name: '공연 안내' });
    // 섹션 10 + 고정 마지막 판매정보(사용자 요청 2026-12-20)
    await expect(nav.getByRole('link')).toHaveCount(11);
    for (const i of [1, 2, 3, 4]) {
      await step(`섹션 ${i} 탭을 누르면 그 섹션으로 가고 탭이 골라진다`, async () => {
        const link = nav.getByRole('link', { name: `섹션 ${i}`, exact: true });
        await link.click();
        const panel = page.getByRole('region', { name: `섹션 ${i}`, exact: true });
        await expect(link).toHaveAttribute('aria-current', 'true');
        await expect(panel).toBeInViewport();
        await expect(panel).not.toBeEmpty();
        expect(await panel.innerHTML()).not.toMatch(/<script|onerror=/i);
      });
    }
    await step('직접 스크롤하면 그 자리 섹션의 탭으로 바뀐다(scroll-spy)', async () => {
      await page
        .getByRole('region', { name: '섹션 7', exact: true })
        .evaluate((el) => el.scrollIntoView({ block: 'start' }));
      await expect(nav.getByRole('link', { name: '섹션 7', exact: true })).toHaveAttribute(
        'aria-current',
        'true',
      );
    });
    await step('끝까지 내리면 마지막 탭 판매정보가 골라진다', async () => {
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await expect(nav.getByRole('link', { name: '판매정보' })).toHaveAttribute(
        'aria-current',
        'true',
      );
    });
  },
);

const contactDialog = (page: import('@playwright/test').Page) =>
  page.getByRole('dialog', { name: '호스트 연락처' });

scenario(
  'EVT-3',
  '비로그인이 문의를 열면 호스트 사진 · 이름 · 소개 · 연락처 아이콘 + 호스트 홈, 가린 전화는 "로그인이 필요해요"',
  {
    kind: '권한',
    summary:
      '익명은 요청 없이 공개(가린) 값을 쓴다(A안). 모바일 바텀시트(GUI `759:22611` — DS `Bottom sheet - profile`, #455), PC는 모달. 인스타그램은 연락처 팝업 [인스타그램 바로가기](새 탭, `2083:51767` #457), 가린 전화 아이콘은 호스트 홈과 같이 "로그인이 필요해요" 창(`1484:8106`). 맨 끝 호스트 홈 아이콘.',
    basis: ['plan P5b 연락처 A안', 'GUI 759:22611 · 2083:51767', '호스트 홈 연락처 1484:8106'],
  },
  async ({ page, step, mockApi }) => {
    await setMockSession(page, 'anonymous');
    await page.goto(EVENT);
    await step('[문의하기]를 누르면 연락처 시트에 호스트 · 소개 · 아이콘 줄이 보인다', async () => {
      await page.getByRole('button', { name: '문의하기' }).locator('visible=true').click();
      const dialog = contactDialog(page);
      await expect(dialog.getByText('고스락', { exact: true })).toBeVisible();
      await expect(dialog.getByRole('link', { name: '호스트 홈' })).toHaveAttribute(
        'href',
        /\/hosts\/\d+$/,
      );
      await page.waitForTimeout(600);
    });
    await step(
      '인스타그램 아이콘을 누르면 값 · [인스타그램 바로가기](새 탭) 팝업이 뜬다(#457)',
      async () => {
        await contactDialog(page).getByRole('button', { name: '연락처 보기 — 인스타그램' }).click();
        const popup = page.getByRole('dialog', { name: '인스타그램' });
        await expect(popup.getByText('@gosrock_official')).toBeVisible();
        const go = popup.getByRole('link', { name: '인스타그램 바로가기' });
        await expect(go).toHaveAttribute('href', /instagram\.com\/gosrock_official/);
        await expect(go).toHaveAttribute('target', '_blank');
        await page.waitForTimeout(600);
        await page.keyboard.press('Escape');
        await expect(popup).toBeHidden();
      },
    );
    await step('가린 전화 아이콘을 누르면 "로그인이 필요해요" 창이 뜬다', async () => {
      await contactDialog(page).getByRole('button', { name: '연락처 보기 — 전화' }).click();
      await expect(page.getByRole('alertdialog', { name: '로그인이 필요해요' })).toBeVisible();
      await page.waitForTimeout(600);
    });
    await step(
      '익명은 연락처를 위해 다시 조회하지 않는다',
      async () => {
        const gp3 = mockApi.calls().filter((c) => c.path === '/api/v2/events/101');
        expect(gp3.every((c) => c.from === 'server')).toBe(true);
      },
      { capture: false },
    );
  },
);

scenario(
  'EVT-4',
  '로그인 사용자가 문의를 열면 그때 원문을 읽고, 전화 아이콘은 값 · [전화 걸기] 팝업을 연다',
  {
    kind: '권한',
    summary:
      '시트를 열 때만 GP-3을 쿠키와 함께 한 번 더 읽는다(viewer). 전화 아이콘 → 연락처 팝업(`1529:13695` — 값 + 복사 + [전화 걸기] tel:).',
    basis: ['plan P5b 연락처 A안', 'implementation-log 연락처 마스킹 대응', 'GUI 1529:13695'],
  },
  async ({ page, step, mockApi }) => {
    await setMockSession(page, 'loggedIn');
    await page.goto(EVENT);
    await step(
      '열기 전에는 viewer 조회가 없다',
      async () => {
        await expect(
          page.getByRole('heading', { level: 1, name: '고스락 제37회 정기공연' }),
        ).toBeVisible();
        const browserGp3 = mockApi
          .calls()
          .filter((c) => c.path === '/api/v2/events/101' && c.from === 'browser');
        expect(browserGp3).toHaveLength(0);
      },
      { capture: false },
    );
    await step('[문의하기] → 전화 아이콘을 누르면 원문 번호와 [전화 걸기]가 보인다', async () => {
      await page.getByRole('button', { name: '문의하기' }).locator('visible=true').click();
      const phone = contactDialog(page).getByRole('button', { name: '연락처 보기 — 전화' });
      await expect(phone).toBeEnabled();
      await phone.click();
      const popup = page.getByRole('dialog', { name: '전화번호' });
      await expect(popup.getByText('010-1234-5678')).toBeVisible();
      await expect(popup.getByRole('link', { name: '전화 걸기' })).toHaveAttribute(
        'href',
        'tel:01012345678',
      );
      await page.waitForTimeout(600);
    });
  },
);

scenario(
  'EVT-5',
  '연락처를 다시 읽다 실패하면 [다시 시도]가 보이고 누르면 아이콘 줄이 보인다',
  {
    kind: '에러',
    summary:
      'viewer 조회 5xx → 아이콘 줄 자리에 "연락처를 불러오지 못했어요." + [다시 시도](디자인 없음 — 코멘트 2026-11-22).',
    basis: ['patterns §24 P5b', 'useEventContacts retry'],
  },
  async ({ page, step, testInfo }) => {
    // viewer 5xx는 재시도(백오프) 뒤에 실패가 된다
    testInfo.setTimeout(90_000);
    await setMockSession(page, 'loggedIn');
    let fail = true;
    await page.route('**/api/v2/events/101', async (route) => {
      if (fail) {
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify(envelope.error(500, 'SERVER_500')),
        });
      } else await route.fallback();
    });
    await page.goto(EVENT);
    await step('[문의하기]를 누르면 실패 안내와 [다시 시도]가 보인다', async () => {
      await page.getByRole('button', { name: '문의하기' }).locator('visible=true').click();
      await expect(contactDialog(page).getByText('연락처를 불러오지 못했어요.')).toBeVisible({
        timeout: 45_000,
      });
      await page.waitForTimeout(600);
    });
    await step('[다시 시도]를 누르면 연락처 아이콘이 보인다', async () => {
      fail = false;
      const dialog = contactDialog(page);
      // 데스크탑은 캡처(전체 페이지) 뒤 포커스 재조회로 먼저 풀릴 수 있다 — 버튼이 남아 있을 때만 누른다
      const retry = dialog.getByRole('button', { name: '다시 시도' });
      if (await retry.isVisible()) await retry.click();
      await expect(dialog.getByRole('button', { name: '연락처 보기 — 전화' })).toBeEnabled();
    });
  },
);

scenario(
  'EVT-6',
  '섹션·티켓·연락처가 없는 공연은 기본 4탭 빈 상태, "판매 중인 티켓이 없어요", 비활성 [티켓 구매하기]',
  {
    kind: '빈 상태',
    summary:
      '서버 섹션이 없으면 기본 4탭(공연소개·예매안내·세트리스트·유의사항) + "아직 등록된 내용이 없어요". 연락처가 없으면 [문의하기]가 없다.',
    basis: ['plan P5b 섹션 탭 규칙', 'patterns §14', 'fixtures event 103'],
  },
  async ({ page, step }) => {
    await page.goto('/events/103');
    await step('기본 4탭과 빈 본문 문구가 보인다', async () => {
      await expect(
        page.getByRole('navigation', { name: '공연 안내' }).getByRole('link'),
      ).toHaveText(['공연소개', '예매안내', '세트리스트', '유의사항', '판매정보']);
      await expect(
        page.getByRole('region', { name: '공연소개' }).getByText('아직 등록된 내용이 없어요'),
      ).toBeVisible();
    });
    await step('티켓이 없으면 안내 문구와 비활성 [티켓 구매하기], [문의하기]는 없다', async () => {
      await expect(page.getByText('판매 중인 티켓이 없어요').locator('visible=true')).toBeVisible();
      await expect(
        page.getByRole('button', { name: '티켓 구매하기' }).locator('visible=true'),
      ).toBeDisabled();
      await expect(page.getByRole('button', { name: '문의하기' })).toHaveCount(0);
    });
  },
);

scenario(
  'EVT-7',
  '판매 중단 티켓은 흐리게 "판매 중단", 티켓을 불러오지 못하면 [다시 시도]',
  {
    kind: '에러',
    summary:
      'GP-5는 브라우저에서만 읽는다 — 실패하면 카드 안에 [다시 시도]. 판매 중단은 딤드(Q33).',
    basis: ['patterns §15', 'ticket-state SUSPENDED', 'design-requests Q33'],
  },
  async ({ page, step }) => {
    let mode: 'suspended' | 'fail' = 'suspended';
    await page.route('**/api/v2/events/101/ticket-items', async (route) => {
      if (mode === 'fail') {
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify(envelope.error(500, 'SERVER_500')),
        });
        return;
      }
      const res = await route.fetch();
      const json = await res.json();
      json.data[0] = { ...json.data[0], isSuspended: true, isPurchasable: false };
      await route.fulfill({ response: res, json });
    });
    await step('판매 중단 티켓에 "판매 중단" 칩이 보인다', async () => {
      await page.goto(EVENT);
      await expect(page.getByText('판매 중단').locator('visible=true')).toBeVisible();
    });
    await step('GP-5가 실패하면 안내와 [다시 시도]가 보인다', async () => {
      mode = 'fail';
      await page.reload();
      await expect(
        page.getByText('티켓 정보를 불러오지 못했어요.').locator('visible=true'),
      ).toBeVisible({ timeout: 15_000 });
    });
  },
);

scenario(
  'EVT-8',
  '공유 고르기 — [카카오톡] · [링크 복사], 카카오 SDK를 못 불러오면 주소 복사',
  {
    kind: '에러',
    summary:
      '공유(모바일 포스터 위 — Q22 기본안. PC는 GUI `1989:28153`에 자리가 없어 뺐다, 2026-11-22 🤖 · Figma 코멘트)는 고르는 시트(이슈 #106 §7): [카카오톡](실패하면 주소 복사 + 토스트) · [링크 복사] · [다른 앱으로 공유](`navigator.share`가 있을 때만).',
    basis: ['patterns §14 카카오 공유', 'design-requests Q22 · Q83', '이슈 #106 §7'],
    viewports: ['mobile'],
  },
  async ({ page, step }) => {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.route('https://t1.kakaocdn.net/**', (route) => route.abort());
    await page.goto(EVENT);
    const sheet = page.getByRole('dialog', { name: '공유하기' });
    await step('[공유하기]를 누르면 공유 방법을 고르는 시트가 뜬다', async () => {
      await page.getByRole('button', { name: '공유하기' }).locator('visible=true').click();
      await expect(sheet.getByRole('button', { name: '카카오톡' })).toBeVisible();
      await expect(sheet.getByRole('button', { name: '링크 복사' })).toBeVisible();
    });
    await step('[링크 복사]는 공연 주소를 복사하고 시트를 닫는다', async () => {
      await sheet.getByRole('button', { name: '링크 복사' }).click();
      await expect(page.getByText('공연 주소를 복사했어요')).toBeVisible();
      await expect(sheet).toHaveCount(0);
      expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/\/events\/\d+$/);
    });
    await step('[카카오톡] — SDK를 못 불러오면 "공연 주소를 복사했어요" 토스트', async () => {
      await page.getByRole('button', { name: '공유하기' }).locator('visible=true').click();
      await sheet.getByRole('button', { name: '카카오톡' }).click();
      await expect(page.getByText('공연 주소를 복사했어요').first()).toBeVisible();
    });
  },
);

scenario(
  'EVT-9',
  '정보만 공개하는 공연(티켓 없음)은 티켓 카드와 [티켓 구매하기]가 없다',
  {
    kind: '빈 상태',
    summary: 'GP-3 `hasTicket: false` — 이름 없는 공연은 "두둥 공연", 호스트 이름 없음은 "호스트".',
    basis: ['api-contract GP-3 hasTicket', 'event-summary UNTITLED_EVENT', 'fixtures event 104'],
  },
  async ({ page, step }) => {
    await step('티켓 영역이 없다', async () => {
      await page.goto('/events/104');
      await expect(page.getByRole('heading', { level: 1, name: '두둥 공연' })).toBeVisible();
      await expect(page.getByRole('button', { name: '티켓 구매하기' })).toHaveCount(0);
      await expect(page.getByText('티켓 옵션')).toHaveCount(0);
    });
  },
);

scenario.manual('EVT-10', '실기기에서 카카오톡 공유창이 열리고 미리보기가 맞다', {
  kind: '크롤러',
  basis: ['plan P5b 완료 기준 L 카카오 공유 디버거(D2 뒤)', 'patterns §14'],
  how: 'D2 스테이징에서 공연 상세 [공유하기] → [카카오톡]을 눌러 카카오톡 공유창이 뜨는지, [다른 앱으로 공유]가 기본 공유 시트를 여는지, 카카오 공유 디버거에 공개 URL을 넣어 제목·이미지를 본다.',
});

scenario(
  'EVT-10',
  '호스트가 취소한 공연(E-11) — 취소 안내 · 사유, 티켓 옵션 · [티켓 구매하기] 없음',
  {
    kind: '빈 상태',
    summary:
      'GP-3 `canceledAt` · `cancelReason`(Api 2.5.8)이 있으면 제목 아래 회색 상자 "호스트가 취소한 공연이에요" + 사유. 티켓 카드 · 구매 버튼을 그리지 않는다(문의는 남는다). 디자인 없음 — design-requests Q125.',
    basis: ['이슈 #136 §7', '백엔드 #932 V2EventDetailResponse', 'design-requests Q125'],
  },
  async ({ page, step }) => {
    resetHostingStore();
    const e = storedEvent(101)!;
    saveStoredEvent({
      ...e,
      canceledAt: '2026.11.07 14:30',
      cancelReason: '공연장 사정으로 공연을 취소합니다',
    });
    try {
      await step('취소 안내와 사유가 보이고 구매 버튼 · 티켓 옵션이 없다', async () => {
        await page.goto(EVENT);
        const notice = page.getByTestId('event-canceled');
        await expect(notice).toContainText('호스트가 취소한 공연이에요');
        await expect(notice).toContainText('취소 사유: 공연장 사정으로 공연을 취소합니다');
        await expect(page.getByRole('button', { name: '티켓 구매하기' })).toHaveCount(0);
        await expect(page.getByRole('heading', { name: '티켓 옵션' })).toHaveCount(0);
      });
    } finally {
      resetHostingStore();
    }
  },
);

scenario(
  'EVT-11',
  '판매정보 — 항상 마지막 탭 · 섹션, 늘 펼쳐 티켓 종류 · 수령 · 환불 안내(굵은 문단 · 청약철회 제한)',
  {
    kind: '정상',
    summary:
      '약관 제19조③(호스트 환불 기준 우선 굵은 문단) · 제27조②(청약철회 제한). ⑤는 B18 확정본(2026-11-07 시행), 굵은 문단 끝 · ③ · 티켓탭은 B60 확정본, 유료(PG) 항목 없음. 2026-12-20 사용자 요청으로 접이식 → 고정 마지막 섹션. 2026-12-26 GUI `2543:3922`(#676 · #761): 옅은 회색 상자, 모바일은 상자 안 끝에 중개자 고지(A-1).',
    basis: [
      'legal-copy A-2 · B18 · B60 확정 문구',
      'v1-additions C-4 · C-5',
      'GUI `2543:3922`(#676)',
    ],
  },
  async ({ page, step, testInfo }) => {
    await page.goto('/events/101');
    const region = page.getByRole('region', { name: '판매정보' });
    await step('마지막 탭 [판매정보]를 누르면 판매정보 섹션으로 간다(접는 버튼 없음)', async () => {
      const nav = page.getByRole('navigation', { name: '공연 안내' });
      await expect(nav.getByRole('link').last()).toHaveText('판매정보');
      await nav.getByRole('link', { name: '판매정보' }).click();
      await expect(region).toBeInViewport();
      await expect(region.getByRole('button', { name: '판매정보' })).toHaveCount(0);
    });
    await step('소제목 세 개 · 굵은 문단 · ⑤ 승인 전 취소 안내', async () => {
      for (const h of ['두둥 서비스 티켓 종류 안내', '티켓 수령 안내', '티켓 환불 안내']) {
        await expect(region.getByRole('heading', { name: h })).toBeVisible();
      }
      await expect(region.locator('strong').first()).toContainText(
        '그 기준이 아래 내용보다 우선합니다.',
      );
      await expect(region).toContainText('두둥티켓은 입금한 뒤 호스트가 승인하기 전에도');
      await expect(region).not.toContainText('두둥이 제공하는 결제 서비스로 결제');
    });
    await step('B60 확정 문구 — 두둥티켓 기준 · 환불 계좌 · 티켓탭 링크', async () => {
      await expect(region).toContainText('무료티켓과 두둥티켓은 아래 기준대로 취소·환불됩니다.');
      await expect(region).toContainText('취소할 때 입력한 환불 계좌로 호스트가 환불합니다.');
      await expect(region.getByRole('link', { name: '티켓탭' })).toHaveAttribute(
        'href',
        '/tickets',
      );
      await expect(region).not.toContainText('내 예매내역');
    });
    await step(
      '옅은 회색 상자(#676 · #761) — 중개자 고지는 모바일만 상자 안, PC는 요약 표 아래',
      async () => {
        const card = region.getByTestId('sale-info').locator('..');
        await expect(card).toHaveCSS('background-color', 'rgb(247, 247, 246)');
        await expect(card).toHaveCSS('padding', '16px');
        await expect(card).toHaveCSS('border-radius', '16px');
        await expect(
          page.getByText(/두둥은 통신판매중개자로서/).locator('visible=true'),
        ).toHaveCount(1);
        const inCard = card.getByText(/두둥은 통신판매중개자로서/);
        if (testInfo.project.name === 'desktop') await expect(inCard).toBeHidden();
        else await expect(inCard).toBeVisible();
      },
    );
  },
);
