import type { Page } from '@playwright/test';

import { eventBrowseSets } from '../../src/api/__mocks__/event.handlers';
import { liveListedEvents } from '../../src/api/__mocks__/fixtures/event';
import { formatKstDateTime } from '../../src/api/shared/date';
import { expect, scenario } from '../scenario';

/**
 * 공연 리스트 `/events`(P5a-V) — GUI `759:7895` 예매하기 · `2170:3574` 태그선택(#394, 옛 `759:11869`) · `2168:5298` 선택 칩(#395) ·
 * `2168:5503` 태그선택된 상태(#396)(모바일 390), PC는 GUI `1979:2257`(1024 · 4열) ·
 * `1970:1939`(1440 · 6열, Design Sync #359 · #360 · #368).
 * 근거: plan P5a(V 범위 · 완료 기준 V), gui-screens §0·§1, patterns §12·§13, api-contract GP-2·GE-11.
 * 권한: 공개 화면이라 로그인 여부로 다른 것이 없다(헤더 오른쪽만 셸 몫 — shell 시나리오). 크롤러: `(app)` 화면이라 서버 조회가 없다(e2e `event-list.spec`).
 */

const tagPanel = (page: Page) => page.getByRole('dialog', { name: '태그 고르기' });
const tagChip = (page: Page, name: string) =>
  tagPanel(page).getByRole('button', { name, exact: true });
const here = (page: Page) => decodeURIComponent(new URL(page.url()).search);
/** 지난 공연 뺀 목록 전체 장수 — 가짜 GP-2는 요청 시각으로 지난 공연을 가른다(`liveDisplayStatus`) */
const LISTED = liveListedEvents(formatKstDateTime(new Date())).length;
const cards = (page: Page) => page.getByRole('region', { name: '공연 목록' }).getByRole('link');

/** 하이드레이션 경고를 모은다(완료 기준 V "하이드레이션 경고 0") */
function watchHydration(page: Page) {
  const messages: string[] = [];
  page.on('console', (m) => {
    if (/hydrat/i.test(m.text())) messages.push(m.text());
  });
  return messages;
}

scenario(
  'EVL-1',
  '공연 리스트가 Figma 배치대로 보인다(하이드레이션 경고 없음)',
  {
    kind: '정상',
    summary:
      '검색칸 → [태그 ▾] · 지난공연보기 · 공연임박순 → 카드 격자(모바일 2열 · 1024~ 4열 · 1440~ 6열). 헤더에는 검색 아이콘이 없다(GUI basic title (no search)). PC는 위 일러스트 + 가운데 검색칸(격자 가운데 열 폭 — 1440에서 6열 중 4열).',
    basis: [
      'plan P5a 완료 기준 V',
      'GUI 759:7895',
      'GUI 1970:1939 · 1979:2257(#359 · #368)',
      'gui-screens §3',
    ],
  },
  async ({ page, step, note, testInfo }) => {
    const desktop = testInfo.project.name === 'desktop';
    if (desktop) await page.setViewportSize({ width: 1440, height: 1024 });
    const hydration = watchHydration(page);
    await step(
      '공연 리스트에 들어가면 카드가 보인다',
      async () => {
        await page.goto('/events');
        await expect(cards(page).first()).toBeVisible();
        await expect(
          page.getByRole('searchbox', { name: '공연명, 호스트, 공연장으로 검색' }),
        ).toBeVisible();
        await expect(page.getByRole('button', { name: /^태그(\s*,|$)/ })).toBeVisible();
        await expect(page.getByRole('switch', { name: '지난공연보기' })).not.toBeChecked();
        await expect(page.getByRole('button', { name: '정렬: 공연임박순' })).toBeVisible();
      },
      { fullPage: false },
    );
    await step(
      '헤더에 검색 아이콘이 없고, 카드가 한 줄에 모바일 2장 · PC(1440) 6장',
      async () => {
        await expect(page.getByRole('link', { name: '공연 검색' })).toBeHidden();
        const tops = await cards(page).evaluateAll((els) =>
          els.slice(0, 7).map((e) => Math.round(e.getBoundingClientRect().top)),
        );
        const perRow = tops.filter((t) => t === tops[0]).length;
        await note(`첫 줄 카드 수 ${perRow}`);
        expect(perRow).toBe(desktop ? 6 : 2);
      },
      { capture: false },
    );
    await step(
      '지난공연보기 토글 크기 — 모바일 34×18(DS Toggle Size=18, #390 · #391) · PC 45×24(Size=24)',
      async () => {
        const box = await page.getByRole('switch', { name: '지난공연보기' }).boundingBox();
        const size = [Math.round(box?.width ?? 0), Math.round(box?.height ?? 0)];
        await note(`토글 ${size.join('×')}`);
        expect(size).toEqual(desktop ? [45, 24] : [34, 18]);
      },
      { capture: false },
    );
    await step(
      '하이드레이션 경고가 없다',
      async () => {
        await note(`하이드레이션 메시지 ${hydration.length}건`);
        expect(hydration).toEqual([]);
      },
      { capture: false },
    );
  },
);

scenario(
  'EVL-2',
  '[태그 ▾]로 패널을 열고 태그를 고르면 숫자 배지 · 주소 · 목록이 바뀐다',
  {
    kind: '정상',
    summary:
      '패널은 GE-11 응답 순서대로 분류(공연구분 · 장르 · 장소 · 팀)와 태그를 그린다. 고른 태그는 진한 글자, 칩에는 고른 수 배지. 고르면 패널 맨 위에 고른 태그 칩(✕) + [초기화](#395) — 안 고르면 [초기화]가 없다(#394). 주소에 바로 반영되고 기록은 쌓이지 않는다.',
    basis: ['plan P5a', 'GUI 2170:3574', 'GUI 2168:5298', 'patterns §13'],
  },
  async ({ page, step, mockApi }) => {
    await step(
      '[태그 ▾]를 누르면 분류 4개가 있는 패널이 열린다',
      async () => {
        await page.goto('/events');
        await page.getByRole('button', { name: /^태그(\s*,|$)/ }).click();
        await expect(tagPanel(page)).toBeVisible();
        for (const g of ['공연구분', '장르', '장소', '팀']) {
          await expect(tagPanel(page).getByRole('group', { name: g })).toBeVisible();
        }
        // #394 — 고른 태그가 없으면 [초기화]도 고른 태그 줄도 없다
        await expect(tagPanel(page).getByRole('button', { name: '태그 선택 초기화' })).toHaveCount(
          0,
        );
        await expect(tagPanel(page).getByRole('list', { name: '고른 태그' })).toHaveCount(0);
        // 판 폭은 GUI 306(안 274) — 긴 태그("어쿠스틱·포크")가 있는 분류만 그만큼(+1) 넓어지고 Popover 최대 320까지 늘지 않는다
        // (Ready 전수조사 2026-12-06 — 옛 319)
        // 열림 애니메이션(확대) 중에도 같은 값이 나오게 변형이 없는 offsetWidth로 잰다
        const width = await tagPanel(page).evaluate((el) => (el as HTMLElement).offsetWidth);
        expect(width).toBeGreaterThanOrEqual(306);
        expect(width).toBeLessThanOrEqual(308);
      },
      { fullPage: false },
    );
    await step(
      '정기공연 · 락밴드를 고르면 배지 2 · 주소 ?tagIds=1,2 · 그 조건으로 다시 읽는다',
      async () => {
        await tagChip(page, '정기공연').click();
        await tagChip(page, '락밴드').click();
        await expect.poll(() => here(page)).toBe('?tagIds=1,2');
        await expect(tagChip(page, '정기공연')).toHaveAttribute('aria-pressed', 'true');
        // 판이 열린 동안 바깥은 화면 읽기에서 빠진다(`modal`) — 보이기는 한다
        await expect(
          page.getByRole('button', { name: /^태그.*2개 선택됨/, includeHidden: true }),
        ).toBeVisible();
        // #395 — 패널 맨 위에 고른 태그 칩(패널 순서)
        await expect(
          tagPanel(page).getByRole('list', { name: '고른 태그' }).getByRole('button'),
        ).toHaveText(['정기공연', '락밴드']);
        expect(mockApi.calls().some((c) => decodeURIComponent(c.path).includes('tagIds=1,2'))).toBe(
          true,
        );
      },
      { fullPage: false },
    );
    await step(
      '패널 위 칩 ✕로 하나를 빼고, [초기화]를 누르면 태그가 모두 풀리고 주소에서 빠진다',
      async () => {
        await tagPanel(page).getByRole('button', { name: '락밴드 태그 빼기' }).click();
        await expect.poll(() => here(page)).toBe('?tagIds=1');
        await expect(tagChip(page, '락밴드')).toHaveAttribute('aria-pressed', 'false');
        await tagPanel(page).getByRole('button', { name: '태그 선택 초기화' }).click();
        await expect.poll(() => here(page)).toBe('');
        await expect(tagChip(page, '정기공연')).toHaveAttribute('aria-pressed', 'false');
        await expect(tagPanel(page).getByRole('button', { name: '태그 선택 초기화' })).toHaveCount(
          0,
        );
      },
      { fullPage: false },
    );
    await step(
      'Esc를 누르면 패널이 닫힌다',
      async () => {
        await page.keyboard.press('Escape');
        await expect(tagPanel(page)).toBeHidden();
      },
      { fullPage: false },
    );
  },
);

scenario(
  'EVL-2b',
  '태그를 고른 채 닫으면 목록 위에 고른 태그 줄 — 많으면 가로 스크롤, ✕ · [초기화]로 뺀다',
  {
    kind: '정상',
    summary:
      'GUI `2168:5503`(#396): 필터 줄 아래 고른 태그 칩(DS tag_v2 grey round + ✕, 패널 순서) + 오른쪽 [초기화]. 칩이 많으면 가로로 스크롤되고 오른쪽 끝이 흐려진다. 칩 ✕는 그 태그만, [초기화]는 태그만 모두 뺀다(검색어 · 지난공연은 그대로). 안 고르면 줄이 없다.',
    basis: ['GUI 2168:5503', 'plan P5a', 'patterns §13'],
  },
  async ({ page, step }) => {
    const bar = () => page.getByRole('list', { name: '고른 태그' });
    await step(
      '태그 없이 열면 고른 태그 줄이 없다',
      async () => {
        await page.goto('/events');
        await expect(page.getByRole('button', { name: /^태그(\s*,|$)/ })).toBeVisible();
        await expect(bar()).toHaveCount(0);
      },
      { fullPage: false },
    );
    await step(
      '태그를 여럿 고른 주소로 열면 목록 위에 칩이 나열되고 넘치면 가로 스크롤',
      async () => {
        await page.goto('/events?keyword=고스락&tagIds=1,2,3,4,5,6,7,8');
        await expect(bar().getByRole('button')).toHaveCount(8);
        // 모바일 폭에서는 8개가 넘쳐 가로로 스크롤된다(PC는 한 줄에 다 들어간다)
        if ((page.viewportSize()?.width ?? 0) < 1024) {
          const overflow = await bar().evaluate((el) => el.scrollWidth > el.clientWidth);
          expect(overflow).toBe(true);
        }
        await expect(page.getByRole('button', { name: '태그 선택 초기화' })).toBeVisible();
      },
      { fullPage: false },
    );
    await step(
      '태그 패널을 열면 목록 위 줄은 숨고(같은 칩이 패널 안에 있다), 닫으면 다시 보인다(GUI 2168:5298)',
      async () => {
        const trigger = page.getByRole('button', { name: /^태그(\s*,|$)/ });
        await trigger.click();
        await expect(tagPanel(page).getByRole('list', { name: '고른 태그' })).toBeVisible();
        await expect(
          page.getByRole('list', { name: '고른 태그', includeHidden: true }),
        ).toHaveCount(1);
        await page.keyboard.press('Escape');
        await expect(tagPanel(page)).toHaveCount(0);
        await expect(bar()).toHaveCount(1);
        await expect(trigger).toBeFocused();
      },
      { fullPage: false },
    );
    await step(
      '칩 ✕는 그 태그만 뺀다',
      async () => {
        const first = bar().getByRole('button').first();
        const name = (await first.textContent()) ?? '';
        await first.click();
        await expect(bar().getByRole('button')).toHaveCount(7);
        await expect(bar().getByRole('button', { name: `${name} 태그 빼기` })).toHaveCount(0);
        await expect.poll(() => here(page)).toContain('keyword=');
      },
      { fullPage: false },
    );
    await step(
      '[초기화]는 태그만 모두 빼고 줄이 사라진다(검색어는 남음)',
      async () => {
        await page.getByRole('button', { name: '태그 선택 초기화' }).click();
        await expect(bar()).toHaveCount(0);
        await expect.poll(() => here(page)).toBe('?keyword=고스락');
      },
      { fullPage: false },
    );
  },
);

scenario(
  'EVL-3',
  '지난공연보기를 켜고 검색어를 넣으면 주소와 조회 조건이 바뀐다',
  {
    kind: '정상',
    summary:
      '토글은 바로, 검색어는 입력 뒤 잠시 기다렸다 주소에 반영된다(L 300ms). 지우기 버튼으로 바로 비운다.',
    basis: ['plan P5a', 'patterns §13', 'api-contract §4 검색어 50자'],
  },
  async ({ page, step }) => {
    await step(
      '지난공연보기를 켜면 ?includePast=true',
      async () => {
        await page.goto('/events');
        await page.getByRole('switch', { name: '지난공연보기' }).click();
        await expect.poll(() => here(page)).toBe('?includePast=true');
      },
      { fullPage: false },
    );
    await step(
      '"고스락"을 입력하면 그 공연만 남는다',
      async () => {
        await page.getByRole('searchbox').fill('고스락');
        await expect.poll(() => here(page)).toBe('?keyword=고스락&includePast=true');
        await expect(page.getByRole('link', { name: /고스락 제37회 정기공연/ })).toBeVisible();
        await expect(page.getByRole('link', { name: /어쿠스틱 나이트/ })).toHaveCount(0);
      },
      { fullPage: false },
    );
    await step(
      '지우기 버튼을 누르면 검색어가 바로 빠진다',
      async () => {
        await page.getByRole('button', { name: '검색어 지우기' }).click();
        await expect.poll(() => here(page)).toBe('?includePast=true');
      },
      { fullPage: false },
    );
  },
);

scenario(
  'EVL-3b',
  '정렬 메뉴에서 최근등록순을 고르면 목록 순서와 주소가 바뀌고 필터는 남는다',
  {
    kind: '정상',
    summary:
      'GUI `2168:5503`(#672): 정렬 버튼 아래 8 · 오른쪽 끝 맞춤 메뉴에 공연임박순(✓) · 최근등록순. 고르면 `?sort=RECENT`로 다시 읽는다(백엔드 #1126). 기본(공연임박순)은 주소에 쓰지 않는다.',
    basis: ['GUI 2168:5503', 'patterns §13', 'api-contract GP-2'],
  },
  async ({ page, step }) => {
    const sortButton = (label: string) => page.getByRole('button', { name: `정렬: ${label}` });
    const firstTitle = () => cards(page).first().textContent();
    let before: string | null = null;
    await step(
      '정렬 버튼을 누르면 두 줄 메뉴가 열리고 공연임박순이 골라져 있다',
      async () => {
        await page.goto('/events?tagIds=2');
        await expect(cards(page).first()).toBeVisible();
        before = await firstTitle();
        await sortButton('공연임박순').click();
        await expect(page.getByRole('menuitem')).toHaveText(['공연임박순', '최근등록순']);
        await expect(page.getByRole('menuitem', { name: '공연임박순' })).toHaveAttribute(
          'data-selected',
          'true',
        );
      },
      { fullPage: false },
    );
    await step(
      '최근등록순을 고르면 주소에 sort=RECENT가 붙고 태그는 남은 채 순서가 바뀐다',
      async () => {
        await page.getByRole('menuitem', { name: '최근등록순' }).click();
        await expect.poll(() => here(page)).toBe('?tagIds=2&sort=RECENT');
        await expect(sortButton('최근등록순')).toBeVisible();
        await expect(cards(page).first()).toBeVisible();
        await expect.poll(firstTitle).not.toBe(before);
      },
      { fullPage: false },
    );
    await step(
      '태그를 [초기화]해도 정렬은 남는다',
      async () => {
        await page.getByRole('button', { name: '태그 선택 초기화' }).click();
        await expect.poll(() => here(page)).toBe('?sort=RECENT');
      },
      { fullPage: false },
    );
  },
);

scenario(
  'EVL-4',
  '아래로 내리면 다음 페이지를 읽고, 맨 위로 버튼으로 돌아간다',
  {
    kind: '정상',
    summary: '무한 스크롤(GP-2 10개씩). ↑(GUI 759:12102)를 누르면 맨 위로.',
    basis: ['plan P5a', 'patterns §12', 'GUI 759:12102'],
  },
  async ({ page, step, mockApi }) => {
    await step(
      '첫 페이지 10장이 보인다',
      async () => {
        await page.goto('/events');
        await expect(cards(page)).toHaveCount(10);
      },
      { fullPage: false },
    );
    await step(
      `끝까지 내리면 두 번째 페이지까지 ${LISTED}장`,
      async () => {
        await page.mouse.wheel(0, 20000);
        await expect(cards(page)).toHaveCount(LISTED);
        expect(mockApi.calls().some((c) => c.path.includes('page=1'))).toBe(true);
      },
      { fullPage: false },
    );
    await step(
      '↑를 누르면 맨 위로 돌아간다',
      async () => {
        await page.getByRole('button', { name: '맨 위로' }).click();
        await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
      },
      { fullPage: false },
    );
  },
);

scenario(
  'EVL-5',
  '검색 결과가 없으면 "검색된 공연이 없습니다.", 조건 없이 0건이면 잠정 빈 화면',
  {
    kind: '빈 상태',
    summary:
      '검색어가 있는데 0건 → GUI `1184:33829`(#158) 그림 + "검색된 공연이 없습니다." + "다른 검색어를 입력해보세요."([검색 조건 지우기] 없음). 태그를 고른 채 0건 → GUI `1270:36348`(#200) 문구 하나 + [필터 초기화](태그만 지움). 추천도 0건이면 "이런 공연은 어때요?"를 숨긴다. 조건 없이 0건은 디자인이 없어 잠정(Figma 코멘트 759:7993) "조건에 맞는 공연이 없어요."',
    basis: ['GUI 1184:33829', 'GUI 1270:36348', 'design-requests Q91', 'Figma 코멘트 1184:33998'],
    mocks: eventBrowseSets.listEmpty,
  },
  async ({ page, step }) => {
    await step(
      '검색어로 0건이면 "검색된 공연이 없습니다."',
      async () => {
        await page.goto('/events?keyword=없는공연');
        await expect(page.getByText('검색된 공연이 없습니다.')).toBeVisible();
        await expect(page.getByText('다른 검색어를 입력해보세요.')).toBeVisible();
        await expect(page.getByRole('button', { name: '검색 조건 지우기' })).toHaveCount(0);
        await expect(page.getByText('이런 공연은 어때요?')).toHaveCount(0);
      },
      { fullPage: false },
    );
    await step(
      '태그를 고른 채 0건이면 GUI `1270:36348`(#200) — 문구 하나 + [필터 초기화]',
      async () => {
        await page.goto('/events?tagIds=1');
        await expect(page.getByText('검색된 공연이 없습니다.')).toBeVisible();
        await expect(page.getByText('다른 검색어를 입력해보세요.')).toHaveCount(0);
        await expect(page.getByRole('button', { name: '필터 초기화' })).toBeVisible();
      },
      { fullPage: false },
    );
    await step(
      '[필터 초기화]를 누르면 태그만 지운다(주소 ?tagIds 없어짐)',
      async () => {
        await page.getByRole('button', { name: '필터 초기화' }).click();
        await expect.poll(() => new URL(page.url()).search).toBe('');
        await expect(page.getByRole('button', { name: '필터 초기화' })).toHaveCount(0);
      },
      { fullPage: false },
    );
    await step(
      '조건 없이 0건이면 "조건에 맞는 공연이 없어요."',
      async () => {
        await page.goto('/events');
        await expect(page.getByText('조건에 맞는 공연이 없어요.')).toBeVisible();
        await expect(page.getByText('검색된 공연이 없습니다.')).toHaveCount(0);
      },
      { fullPage: false },
    );
  },
);

scenario(
  'EVL-6',
  '목록을 못 읽으면 다시 시도, 다음 페이지 실패는 기존 카드를 두고 하단 재시도',
  {
    kind: '에러',
    summary:
      'GP-2 첫 페이지 5xx → "공연 목록을 불러오지 못했어요." + [다시 시도]. 다음 페이지 5xx → 기존 카드 유지 + 하단 재시도(patterns §12).',
    basis: ['patterns §11·§12', 'api-contract GP-2'],
    mocks: eventBrowseSets.listNextPageError,
  },
  async ({ page, step }) => {
    await step(
      '다음 페이지가 실패하면 10장은 그대로, 아래에 [다시 시도]',
      async () => {
        await page.goto('/events');
        await expect(cards(page)).toHaveCount(10);
        await page.mouse.wheel(0, 20000);
        await expect(page.getByText('더 불러오지 못했어요.')).toBeVisible();
        await expect(cards(page)).toHaveCount(10);
      },
      { fullPage: false },
    );
  },
);

scenario(
  'EVL-7',
  '첫 페이지가 5xx면 목록 자리에 다시 시도',
  {
    kind: '에러',
    summary: '빈 화면이 아니라 실패 안내 + [다시 시도]. 검색·태그는 그대로 쓸 수 있다.',
    basis: ['patterns §11', 'api-contract GP-2'],
    mocks: eventBrowseSets.listServerError,
  },
  async ({ page, step }) => {
    await step(
      '실패 안내와 [다시 시도]가 보인다',
      async () => {
        await page.goto('/events');
        await expect(page.getByText('공연 목록을 불러오지 못했어요.')).toBeVisible();
        await expect(page.getByRole('button', { name: '다시 시도' })).toBeVisible();
      },
      { fullPage: false },
    );
  },
);

scenario(
  'EVL-8',
  '태그 목록(GE-11)을 못 읽으면 패널 안에서 다시 시도',
  {
    kind: '에러',
    summary:
      '목록은 그대로 보이고, 태그 패널만 실패 안내 + [다시 시도](디자인 없음 — Figma 코멘트 759:12054).',
    basis: ['plan P5a', 'api-contract GE-11'],
    mocks: eventBrowseSets.tagsServerError,
  },
  async ({ page, step }) => {
    await step(
      '패널을 열면 "태그를 불러오지 못했어요." + [다시 시도]',
      async () => {
        await page.goto('/events');
        await expect(cards(page).first()).toBeVisible();
        await page.getByRole('button', { name: /^태그(\s*,|$)/ }).click();
        await expect(tagPanel(page).getByText('태그를 불러오지 못했어요.')).toBeVisible();
        await expect(tagPanel(page).getByRole('button', { name: '다시 시도' })).toBeVisible();
      },
      { fullPage: false },
    );
    await step(
      '태그가 걸린 주소면 이름을 몰라도 목록 위에 [초기화]만 남아 필터를 풀 수 있다(#396 · tap-review)',
      async () => {
        await page.goto('/events?tagIds=1');
        await expect(page.getByRole('list', { name: '고른 태그' })).toHaveCount(0);
        await page.getByRole('button', { name: '태그 선택 초기화' }).click();
        await expect.poll(() => here(page)).toBe('');
        await expect(page.getByRole('button', { name: '태그 선택 초기화' })).toHaveCount(0);
      },
      { fullPage: false },
    );
  },
);

scenario(
  'EVL-9',
  '600~1023 폭에서는 3열',
  {
    kind: '반응형',
    summary: 'plan P5a "모바일 2열, 600 이상 3열, PC 4열". 1024 미만이라 모바일 헤더다.',
    basis: ['plan P5a PC', 'gui-screens §3'],
    viewports: ['desktop'],
  },
  async ({ page, step, note }) => {
    await step(
      '700 폭에서 첫 줄 카드 3장',
      async () => {
        await page.setViewportSize({ width: 700, height: 1000 });
        await page.goto('/events');
        await expect(cards(page).first()).toBeVisible();
        const tops = await cards(page).evaluateAll((els) =>
          els.slice(0, 4).map((e) => Math.round(e.getBoundingClientRect().top)),
        );
        const perRow = tops.filter((t) => t === tops[0]).length;
        await note(`첫 줄 카드 수 ${perRow}`);
        expect(perRow).toBe(3);
      },
      { fullPage: false },
    );
  },
);

scenario(
  'EVL-9b',
  '1024 폭에서는 4열 · 검색칸은 가운데 2열 폭',
  {
    kind: '반응형',
    summary:
      'GUI `1979:2257`(#368) — 1024 ~ 1439는 한 줄 4장(사이 폭은 🤖 — 4열), 검색칸 460(4열 중 가운데 2열), 좌우 40.',
    basis: ['GUI 1979:2257 [WEB] 공연 둘러보기 - 기본 (1024 · 4개)'],
    viewports: ['desktop'],
  },
  async ({ page, step, note }) => {
    await step(
      '1024 폭에서 첫 줄 카드 4장, 검색칸은 카드 두 장 + 사이 폭',
      async () => {
        await page.setViewportSize({ width: 1024, height: 1000 });
        await page.goto('/events');
        await expect(cards(page).first()).toBeVisible();
        const boxes = await cards(page).evaluateAll((els) =>
          els.slice(0, 5).map((e) => {
            const r = e.getBoundingClientRect();
            return { top: Math.round(r.top), width: r.width };
          }),
        );
        const first = boxes[0]!;
        const perRow = boxes.filter((b) => b.top === first.top).length;
        await note(`첫 줄 카드 수 ${perRow}`);
        expect(perRow).toBe(4);
        const search = await page.getByRole('search').boundingBox();
        expect(Math.round(search!.width)).toBe(Math.round(first.width * 2 + 24));
        // 좌우 40(Ready `1979:2259` — space[7]이 PC 48이라 32 + 8, 작업 #8)
        const firstLeft = await cards(page)
          .first()
          .evaluate((e) => Math.round(e.getBoundingClientRect().left));
        expect(firstLeft).toBe(40);
      },
      { fullPage: false },
    );
    await step(
      '1440 폭에서 좌우 80 · 카드 193 · 검색칸 846(Ready `1970:1939`)',
      async () => {
        await page.setViewportSize({ width: 1440, height: 1000 });
        await page.goto('/events');
        await expect(cards(page).first()).toBeVisible();
        const box = (await cards(page).first().boundingBox())!;
        expect(Math.round(box.x)).toBe(80);
        expect(Math.round(box.width)).toBe(193);
        const search = (await page.getByRole('search').boundingBox())!;
        expect(Math.abs(search.width - 846)).toBeLessThanOrEqual(1);
      },
      { fullPage: false },
    );
  },
);

scenario(
  'EVL-10',
  '카드를 누르면 공연 상세로 간다',
  {
    kind: '정상',
    summary:
      '카드 전체가 링크다. 이동을 기다리는 동안 날짜 줄 끝에 작은 스피너(LinkProgress — (public)에 loading.tsx 없음).',
    basis: ['plan P5a V 범위(링크 이동 진행 표시)', 'patterns §6'],
  },
  async ({ page, step }) => {
    await step(
      '고스락 카드를 누르면 /events/101',
      async () => {
        await page.goto('/events');
        await page.getByRole('link', { name: /고스락 제37회 정기공연/ }).click();
        await expect(page).toHaveURL(/\/events\/101$/);
      },
      { fullPage: false },
    );
  },
);

scenario(
  'EVL-11',
  '검색 결과가 없으면 아래에 "이런 공연은 어때요?" 추천 카드',
  {
    kind: '빈 상태',
    summary:
      'GUI `1184:33829`(#158). 추천은 조건 없는 공연임박순 앞 6개(서버 추천 API 없음 — Q91 🤖), 모바일 2열 3줄 · PC 1440은 6열 한 줄 6장(1024 ~ 1439는 앞 4장). 카드를 누르면 공연 상세.',
    basis: ['GUI 1184:33829', 'GUI 1270:36348', 'design-requests Q91', 'Figma 코멘트 1184:33998'],
  },
  async ({ page, step, testInfo }) => {
    const desktop = testInfo.project.name === 'desktop';
    if (desktop) await page.setViewportSize({ width: 1440, height: 1024 });
    const recommended = page.getByRole('region', { name: '이런 공연은 어때요?' });
    await step('없는 검색어면 결과 없음 + 추천', async () => {
      await page.goto('/events?keyword=zzzz');
      await expect(page.getByText('검색된 공연이 없습니다.')).toBeVisible();
      // 6장을 받는다 — 1440은 6열이라 한 줄에 6장 모두(#359). 1024 ~ 1439 4열이면 앞 4장만(숨긴 칸은 접근성 트리에서도 빠진다)
      await expect(recommended.getByRole('listitem', { includeHidden: true })).toHaveCount(6);
      await expect(recommended.getByRole('link')).toHaveCount(6);
      await expect(cards(page)).toHaveCount(0);
    });
    await step(
      '추천 카드를 누르면 공연 상세',
      async () => {
        await recommended.getByRole('link').first().click();
        await expect(page).toHaveURL(/\/events\/\d+$/);
      },
      { fullPage: false },
    );
  },
);

scenario(
  'EVL-12',
  '지난공연보기를 켜면 지난 공연 카드는 흐리고 "공연종료" 칩',
  {
    kind: '정상',
    summary:
      'GUI `939:34039` 예매하기(2줄)(#159): 지난 공연(displayStatus PAST)은 포스터 흐림 + 왼쪽 위 DS tag_v2 grey round "공연종료", 날짜 tertiary · 제목 secondary. 가격 줄은 어느 카드에도 없다(GUI `759:7895` · `939:34039` 사용자 지정 근거 2026-11-08 — 날짜 + 제목만). 제목은 2줄 말줄임. 정렬 "공연임박순" 옆 ▾(DS SortButton).',
    basis: ['GUI 939:34039', 'design-requests Q93', 'api-contract GP-2 displayStatus'],
  },
  async ({ page, step }) => {
    await step('지난공연을 켜고 끝까지 내리면 "공연종료" 카드', async () => {
      await page.goto('/events?includePast=true');
      await expect(cards(page).first()).toBeVisible();
      const ended = cards(page).filter({ hasText: '공연종료' });
      // 다가오는 공연 뒤에 붙는다 — 다음 페이지가 붙을 때까지 내린다
      await expect(async () => {
        await page.mouse.wheel(0, 20000);
        await expect(ended.first()).toBeAttached({ timeout: 1000 });
      }).toPass();
      await expect(ended.first()).toHaveAttribute('data-ended', 'true');
      await expect(page.getByTestId('card-price')).toHaveCount(0);
      await ended.first().scrollIntoViewIfNeeded();
    });
    await step(
      '지난공연을 끄면 "공연종료" 카드가 없다',
      async () => {
        await page.goto('/events');
        await expect(cards(page).first()).toBeVisible();
        await expect(async () => {
          await page.mouse.wheel(0, 20000);
          await expect(page.getByText('더 불러오지 못했어요.')).toHaveCount(0);
          await expect(cards(page)).toHaveCount(LISTED, { timeout: 1000 });
        }).toPass();
        await expect(cards(page).filter({ hasText: '공연종료' })).toHaveCount(0);
      },
      { fullPage: false },
    );
  },
);
