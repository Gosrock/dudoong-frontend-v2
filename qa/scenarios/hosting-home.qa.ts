import { setMockSession } from '../../e2e/support/auth';
import { saveStoredEvent, storedEvent } from '../../src/api/__mocks__/event-store';
import { hostingSets, resetHostingStore } from '../../src/api/__mocks__/hosting.handlers';
import { hostingEventSets } from '../../src/api/__mocks__/hosting-event.handlers';
import { envelope, expect, http, HttpResponse, scenario } from '../scenario';

/**
 * 공연준비 홈 `/hosting` · 호스트 만들기 `/hosting/new/hosts` · 비멤버 403(plan P10a 완료 기준 V).
 * 근거: 모바일은 **GUI**(2026-12-07 Ready — Design Sync #426 · #427) — 공연있음 `2257:51614` · 호스트있음 `39:1503` · 공연없음 `2260:55771` ·
 * 호스트없음 `37:758` · 새 호스트 만들기 `61:3484`. PC · 검색 · 만든 뒤 토스트는 Ready가 없어 **와이어** — 공연 탭 `424:11664`·`529:35358`,
 * 검색 `529:35512`·`531:12320`·`531:12470`, 만든 뒤 `495:14931`.
 *
 * 범주 검토
 * - 크롤러: 해당 없음 — 보호 화면(로그인 게이트 안, 서버 조회 없음)
 * - 권한: 비로그인 → 로그인은 e2e `hosting.spec.ts`(P10a-L). 여기서는 역할별 배지·⋮(일반 멤버에게 없음)·비멤버 403
 * - 반응형: 모든 시나리오가 mobile · desktop — 모바일은 오른쪽 아래 보라 [+](DS round Primary) ↔ PC는 탭 줄 오른쪽 [+ 새 … 만들기](CSS로 하나만 보인다)
 */

scenario(
  'HM-1',
  '공연 탭 — 카드에 상태 칩·정보 줄, 준비중 공연에만 ⋮',
  {
    kind: '정상',
    summary:
      '기본 탭은 공연. 카드(DS Card list — 바탕 없음)는 포스터 + 상태 칩 + 공연명 + 호스트 · 날짜 · 시각 · 장소(접두어 없음). ⋮는 준비중 + 매니저 이상만. 새 공연 만들기는 모바일 오른쪽 아래 [+], PC는 탭 줄 오른쪽.',
    basis: [
      'plan P10a V 범위 · GUI 카드 문구',
      'gui-screens §2 공연준비 홈',
      'GUI 2257:51614(모바일) · 와이어 424:11664(PC)',
      'api-contract GE-1 sort=SCHEDULE(B32 · 백엔드 #930, 2.5.7)',
    ],
  },
  async ({ page, step }) => {
    resetHostingStore();
    await setMockSession(page, 'loggedIn');
    await step('공연준비 홈에 들어가면 공연 탭에 공연 카드 4개가 보인다', async () => {
      await page.goto('/hosting');
      await expect(page.getByRole('tab', { name: '공연' })).toHaveAttribute(
        'aria-selected',
        'true',
      );
      await expect(page.getByTestId('my-event')).toHaveCount(4);
    });
    await step('일정순(GE-1 sort=SCHEDULE, B32) — 지난 공연 카드가 맨 아래', async () => {
      await expect(page.getByTestId('my-event').last()).toContainText('지난 공연');
    });
    await step(
      '공연이 진행 중이면 칩이 보라 채움 "공연중 ON AIR"(칩 정의 GUI 2440:41630)',
      async () => {
        saveStoredEvent({ ...storedEvent(101)!, displayStatus: 'ONGOING' });
        await page.reload();
        const chip = page.getByTestId('my-event').getByText('공연중 ON AIR', { exact: true });
        await expect(chip).toBeVisible();
      },
    );
    await step('준비중 카드에는 "준비중" 칩과 ⋮가 있고, 지난 공연 카드에는 ⋮가 없다', async () => {
      resetHostingStore();
      await page.reload();
      const prep = page
        .getByTestId('my-event')
        .filter({ hasText: '고스락 신입 환영 공연(준비중)' });
      await expect(prep.getByText('준비중', { exact: true })).toBeVisible();
      await expect(prep.getByRole('button', { name: '공연 메뉴' })).toBeVisible();
      const past = page.getByTestId('my-event').filter({ hasText: '지난 공연' });
      await expect(past.getByRole('button', { name: '공연 메뉴' })).toHaveCount(0);
    });
    await step('[+ 새 공연 만들기]는 간편 공연 만들기로 간다', async () => {
      // 모바일 [+] · PC 탭 줄 버튼 — 폭마다 하나만 보인다
      await expect(page.getByRole('link', { name: '새 공연 만들기' })).toHaveAttribute(
        'href',
        '/hosting/new/events',
      );
    });
  },
);

scenario(
  'HM-2',
  '호스트 탭 — 카드마다 내 역할 배지(마스터 · 일반)',
  {
    kind: '권한',
    summary: '호스트별 myRole이 다르면 배지도 다르다. 일반 멤버(GUEST)는 "일반".',
    basis: [
      'plan P10a 완료 기준 V "카드에 호스트별 myRole 배지"',
      '와이어 424:9715',
      'design-system §3 옛 Tag → tag_v2',
    ],
    mocks: [...hostingSets.mixedRoles],
  },
  async ({ page, step }) => {
    resetHostingStore();
    await setMockSession(page, 'loggedIn');
    await step('호스트 탭을 누르면 주소에 ?tab=hosts가 남고 호스트 카드가 보인다', async () => {
      await page.goto('/hosting');
      await page.getByRole('tab', { name: '호스트' }).click();
      await expect(page).toHaveURL('/hosting?tab=hosts');
      await expect(page.getByTestId('my-host')).toHaveCount(2);
    });
    await step('카드마다 역할 배지가 "마스터" · "일반"으로 다르다', async () => {
      await expect(page.getByTestId('my-role')).toHaveText(['마스터', '일반']);
      await expect(page.getByTestId('my-host').first().getByText('등록된 공연')).toBeVisible();
    });
  },
);

scenario(
  'HM-3',
  '소속 호스트가 없으면 두 탭 모두 빈 상태 + 만들기 버튼',
  {
    kind: '빈 상태',
    summary:
      '호스트 탭 "호스트가 없어요" + 보라 [+ 새 호스트 만들기](GUI 37:758), 공연 탭 "공연이 없어요" + [+ 새 공연 만들기](GUI 2260:55771 — 문구는 🤖 공연으로). 빈 상태에서는 [+]를 감춘다.',
    basis: ['와이어 487:15360 · 487:15070', 'design-requests Q50'],
    mocks: [...hostingSets.noMembership],
  },
  async ({ page, step }) => {
    resetHostingStore();
    await setMockSession(page, 'loggedIn');
    await step('호스트 탭이 빈 상태와 [새 호스트 만들기] 하나만 보인다', async () => {
      await page.goto('/hosting?tab=hosts');
      const empty = page.getByTestId('hosting-empty');
      await expect(empty).toContainText('호스트가 없어요');
      await expect(page.getByRole('link', { name: '새 호스트 만들기' })).toHaveCount(1);
    });
    await step('공연 탭도 빈 상태와 [새 공연 만들기] 하나만 보인다', async () => {
      await page.getByRole('tab', { name: '공연' }).click();
      await expect(page.getByTestId('hosting-empty')).toContainText('공연이 없어요');
      await expect(page.getByRole('link', { name: '새 공연 만들기' })).toHaveCount(1);
    });
  },
);

scenario(
  'HM-4',
  '검색 — 지금 탭을 찾아 검색어를 보라로 강조하고, 없으면 "해당 … 찾을 수 없어요"',
  {
    kind: '빈 상태',
    summary:
      '돋보기를 누르면 검색칸 + ✕가 탭 위에 열리고 돋보기는 사라진다(GUI 2318:2564, Design Sync #491 · #492). 맞는 부분은 보라 글자(#509). 결과 없음은 탭마다 "해당 … 찾을 수 없어요." + [+ 새 … 만들기](#508 2331:61047 · 2331:61206).',
    basis: [
      'GUI 2318:2564 · 2331:61047 · 2331:61206 · 2331:61300 · 2331:61417',
      'Design Sync #491 · #492 · #508 · #509',
    ],
  },
  async ({ page, step }) => {
    resetHostingStore();
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting');
    await expect(page.getByTestId('my-event')).toHaveCount(4);
    await step(
      '돋보기를 누르면 검색칸 "공연·호스트 검색" + ✕가 열리고 돋보기는 사라진다',
      async () => {
        await page.getByRole('button', { name: '검색 열기' }).click();
        await expect(page.getByRole('searchbox', { name: '검색' })).toHaveAttribute(
          'placeholder',
          '공연·호스트 검색',
        );
        await expect(page.getByRole('button', { name: '검색 열기' })).toHaveCount(0);
        await expect(page.getByRole('button', { name: '검색 닫기' })).toBeVisible();
      },
    );
    await step('"정기공연"을 치면 공연 2개만 남고 맞는 부분이 보라로 강조된다', async () => {
      await page.getByRole('searchbox', { name: '검색' }).fill('정기공연');
      await expect(page.getByTestId('my-event')).toHaveCount(2);
      const marks = page.getByTestId('my-event').locator('mark');
      await expect(marks).toHaveCount(2);
      await expect(marks.first()).toHaveText('정기공연');
      await expect(marks.first()).toHaveCSS('color', 'rgb(99, 62, 231)');
    });
    await step('없는 말을 치면 "해당 공연을 찾을 수 없어요." + [+ 새 공연 만들기]', async () => {
      await page.getByRole('searchbox', { name: '검색' }).fill('없는 공연');
      const empty = page.getByTestId('hosting-empty');
      await expect(empty).toContainText('해당 공연을 찾을 수 없어요.');
      await expect(empty.getByRole('link', { name: '새 공연 만들기' })).toBeVisible();
    });
    await step(
      '호스트 탭으로 바꿔도 검색어가 남고 "해당 호스트를 찾을 수 없어요." + [+ 새 호스트 만들기]',
      async () => {
        await page.getByRole('tab', { name: '호스트' }).click();
        const empty = page.getByTestId('hosting-empty');
        await expect(empty).toContainText('해당 호스트를 찾을 수 없어요.');
        await expect(empty.getByRole('link', { name: '새 호스트 만들기' })).toBeVisible();
      },
    );
    await step('호스트 이름 일부("고스")를 치면 그 부분이 강조된다', async () => {
      await page.getByRole('searchbox', { name: '검색' }).fill('고스');
      await expect(page.getByTestId('my-host').locator('mark')).toHaveText('고스');
    });
    await step('✕를 누르면 검색칸이 닫히고 전체 목록으로 돌아온다', async () => {
      await page.getByRole('button', { name: '검색 닫기' }).click();
      await expect(page.getByRole('searchbox', { name: '검색' })).toHaveCount(0);
      await expect(page.getByTestId('my-host')).toHaveCount(1);
    });
  },
);

scenario(
  'HM-5',
  '다음 페이지를 못 읽으면 기존 카드를 두고 하단에서 다시 시도',
  {
    kind: '에러',
    summary:
      '호스트 24개(10개씩). 2쪽이 5xx면 1쪽 카드는 남고 목록 아래 [다시 시도]. 전역 토스트 없음.',
    basis: ['patterns §12 무한 스크롤', 'plan P10a L 무한 스크롤'],
    mocks: [...hostingSets.nextPageError, ...hostingSets.manyHosts],
  },
  async ({ page, step }) => {
    resetHostingStore();
    await setMockSession(page, 'loggedIn');
    await step('호스트 탭 첫 10개가 보인다', async () => {
      await page.goto('/hosting?tab=hosts');
      await expect(page.getByTestId('my-host')).toHaveCount(10);
    });
    await step('맨 아래로 내리면 "더 불러오지 못했어요." + [다시 시도]', async () => {
      await page.getByTestId('my-host').last().scrollIntoViewIfNeeded();
      await page.mouse.wheel(0, 2000);
      await expect(page.getByText('더 불러오지 못했어요.')).toBeVisible();
      await expect(page.getByTestId('my-host')).toHaveCount(10);
    });
  },
);

scenario(
  'HM-6',
  '준비중 공연을 ⋮ → 삭제 → 확인하면 목록에서 사라진다',
  {
    kind: '정상',
    summary: 'DE-9. 확인 팝업 뒤에만 지운다(디자인 없음 — Figma 코멘트로 물음).',
    basis: ['plan P10a GUI ⋮ 규칙', 'plan P11 DE-9', 'patterns §6 오버레이'],
  },
  async ({ page, mockApi, step }) => {
    resetHostingStore();
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting');
    const prep = page.getByTestId('my-event').filter({ hasText: '고스락 신입 환영 공연(준비중)' });
    await step('⋮를 누르면 [삭제] 메뉴가 열린다', async () => {
      await prep.getByRole('button', { name: '공연 메뉴' }).click();
      await expect(page.getByRole('menuitem', { name: '삭제' })).toBeVisible();
    });
    await step('[삭제]를 누르면 확인 팝업이 뜬다', async () => {
      await page.getByRole('menuitem', { name: '삭제' }).click();
      await expect(page.getByRole('alertdialog')).toContainText('공연을 삭제할까요?');
    });
    await step('확인하면 카드가 사라지고 DE-9를 한 번 보낸다', async () => {
      await page.getByRole('alertdialog').getByRole('button', { name: '삭제' }).click();
      await expect(prep).toHaveCount(0);
      expect(
        mockApi
          .calls()
          .filter((c) => c.method === 'DELETE')
          .map((c) => c.path),
      ).toEqual(['/api/v2/events/140']);
    });
  },
);

scenario(
  'HM-6b',
  '삭제 확인 사이 공연이 등록됨(Event_400_19) — 확인 창이 닫히고 토스트',
  {
    kind: '에러',
    summary:
      'DE-9가 Event_400_19면 목록(GE-1)을 다시 읽고 확인 창을 닫는다 — 다시 읽은 목록이 답, 서버 문구는 토스트(patterns §6, useDeleteHost와 같다). 창이 열린 채면 같은 400을 반복한다(라우트 tap-review 2026-12-12).',
    basis: ['plan P11 DE-9', 'patterns §6 확인 창 계약', 'error-codes Event_400_19'],
  },
  async ({ page, mockApi, step }) => {
    resetHostingStore();
    await setMockSession(page, 'loggedIn');
    mockApi.use(...hostingEventSets.deleteFails(140, 'Event_400_19'));
    await page.goto('/hosting');
    const prep = page.getByTestId('my-event').filter({ hasText: '고스락 신입 환영 공연(준비중)' });
    await step(
      '⋮ → [삭제] → 확인하면 창이 닫히고 토스트 "준비 중인 공연만 삭제할 수 있어요."',
      async () => {
        await prep.getByRole('button', { name: '공연 메뉴' }).click();
        await page.getByRole('menuitem', { name: '삭제' }).click();
        await page.getByRole('alertdialog').getByRole('button', { name: '삭제' }).click();
        await expect(page.getByRole('alertdialog')).toHaveCount(0);
        await expect(page.getByText('준비 중인 공연만 삭제할 수 있어요.')).toBeVisible();
      },
    );
  },
);

scenario(
  'HM-7',
  '호스트 만들기 — 연락처 유형 6종과 유형별 placeholder, 만들면 호스트 탭 + 토스트',
  {
    kind: '정상',
    summary:
      '유형 6종(유튜브 포함, Q8) — 모바일은 바텀시트(#825), PC는 드롭다운. 유형 고르기 전 값 칸 "du@dudoong.com"(GUI 467:3325), 고른 뒤: 전화 "-없이 입력해 주세요" · 이메일 "du@dudoong.com"(Q49) · 인스타 "@dudoong" · 오픈채팅 "URL" · 유튜브 "URL" · 기타 "URL 혹은 텍스트 입력". 이름 · 소개글 글자 수 0/15 · 0/255, [+ 문의처 추가]로 줄이 늘고 ✕가 생긴다(Design Sync #494 · #495). [완료] 뒤 공연준비 홈 호스트 탭 + "새 호스트를 만들었습니다!"(와이어 495:14931).',
    basis: [
      'plan P10a 완료 기준 V "연락처 유형 6종 · placeholder"',
      '와이어 495:14815 · 495:14931',
      'design-requests Q8 · Q19 · Q49',
      'GUI 61:3484 · 2769:100857 · 2783:110000 · 2314:47440 · PC 2331:55316 · 2332:4048 (Design Sync #494 · #495 · #513 · #825 · #841)',
    ],
  },
  async ({ page, mockApi, step }) => {
    resetHostingStore();
    await setMockSession(page, 'loggedIn');
    const type = page.getByRole('combobox', { name: '연락처 유형 1' });
    const value = page.getByLabel('연락처 1', { exact: true });
    await step('호스트 만들기에 들어가면 이름 · 소개글 · 대표 연락처 칸이 보인다', async () => {
      await page.goto('/hosting/new/hosts');
      await expect(page.getByRole('heading', { name: '새 호스트 만들기' })).toBeVisible();
      await expect(page.getByLabel('호스트 이름')).toBeVisible();
    });
    await step('글자 수 0/15 · 0/255, 유형 고르기 전 값 칸은 "du@dudoong.com"', async () => {
      await expect(page.getByText('0/15')).toBeVisible();
      await expect(page.getByText('0/255')).toBeVisible();
      await expect(value).toHaveAttribute('placeholder', 'du@dudoong.com');
    });
    await step('이름 칸은 모바일 · PC 모두 아래 밑줄만 있고 글자 20이다(#841)', async () => {
      const name = page.getByLabel('호스트 이름');
      await expect(name).toHaveCSS('font-size', '20px');
      const box = name.locator('..');
      await expect(box).toHaveCSS('border-top-width', '0px');
      await expect(box).not.toHaveCSS('border-bottom-width', '0px');
    });
    await step('[+ 문의처 추가]를 누르면 줄이 하나 늘고 줄마다 ✕가 생긴다', async () => {
      await expect(page.getByRole('button', { name: /삭제/ })).toHaveCount(0);
      await page.getByRole('button', { name: '문의처 추가' }).click();
      await expect(page.getByLabel('연락처 2', { exact: true })).toBeVisible();
      await expect(page.getByRole('button', { name: /삭제/ })).toHaveCount(2);
      await page.getByRole('button', { name: /삭제/ }).last().click();
      await expect(page.getByLabel('연락처 2', { exact: true })).toHaveCount(0);
    });
    await step('유형 드롭다운을 열면 6종이 서버 순서로 보인다', async () => {
      await type.click();
      await expect(page.getByRole('option')).toHaveText([
        '전화번호',
        '이메일',
        '인스타그램',
        '오픈채팅방',
        '유튜브',
        '기타',
      ]);
      await page.keyboard.press('Escape');
    });
    await step('모바일은 유형을 바텀시트로 고르고 PC는 칸 옆 목록으로 고른다', async () => {
      const sheet = page.getByRole('dialog', { name: '연락처 유형을 선택해 주세요.' });
      await type.click();
      const mobile = page.viewportSize()!.width < 1024;
      if (mobile) {
        await expect(sheet).toBeVisible();
        // 키보드 — 탭으로 목록에 들어가 화살표로 옮긴다
        await sheet.getByRole('option', { name: '전화번호' }).focus();
        await page.keyboard.press('ArrowDown');
        await expect(sheet.getByRole('option', { name: '이메일' })).toBeFocused();
        await page.keyboard.press('End');
        await expect(sheet.getByRole('option', { name: '기타' })).toBeFocused();
      } else await expect(page.getByRole('option')).toHaveCount(6);
      await page.keyboard.press('Escape');
      await expect(sheet).toHaveCount(0);
    });
    await step('유형을 고를 때마다 입력칸 placeholder가 바뀐다', async () => {
      const cases: [string, string][] = [
        ['전화번호', '-없이 입력해 주세요'],
        ['이메일', 'du@dudoong.com'],
        ['인스타그램', '@dudoong'],
        ['오픈채팅방', 'URL'],
        ['기타', 'URL 혹은 텍스트 입력'],
        ['유튜브', 'URL'],
      ];
      for (const [label, placeholder] of cases) {
        await type.click();
        await page.getByRole('option', { name: label }).click();
        await expect(value).toHaveAttribute('placeholder', placeholder);
      }
    });
    await step('채우고 [완료]를 누르면 호스트 탭으로 가고 토스트가 뜬다', async () => {
      await page.getByLabel('호스트 이름').fill('새 밴드');
      await value.fill('https://youtube.com/@newband');
      await page.getByRole('button', { name: '완료', exact: true }).click();
      await expect(page).toHaveURL('/hosting?tab=hosts');
      await expect(page.getByText('새 호스트를 만들었습니다!')).toBeVisible();
      await expect(page.getByTestId('my-host').first()).toContainText('새 밴드');
      expect(
        mockApi
          .calls()
          .filter((c) => c.method === 'POST')
          .map((c) => c.path),
      ).toEqual(['/api/v2/hosts']);
    });
  },
);

scenario(
  'HM-8',
  '호스트 만들기 — 필수 칸이 비면 [완료] Disabled, 틀린 칸은 요청 없이 칸 아래 오류, 연락처 형식 오류(HOST_400_16)는 연락처 영역',
  {
    kind: '에러',
    summary:
      '이름 · 연락처 값이 비면 [완료] Disabled(GUI 61:3484, 글자 Design Sync #494). 누른 뒤부터 칸 오류를 보인다. 서버 HOST_400_16은 어느 줄인지 몰라 연락처 영역 전체 오류, 이동·토스트 없음.',
    basis: ['patterns §24 P10a', 'error-codes HOST_400_16', 'plan P10a L'],
    mocks: [
      http.post('*/api/v2/hosts', () =>
        HttpResponse.json(envelope.error(400, 'HOST_400_16', '연락처 형식을 다시 확인해 주세요.'), {
          status: 400,
        }),
      ),
    ],
  },
  async ({ page, mockApi, step }) => {
    resetHostingStore();
    await setMockSession(page, 'loggedIn');
    await page.goto('/hosting/new/hosts');
    await step('빈 폼은 [완료]가 Disabled다', async () => {
      await expect(page.getByRole('button', { name: '완료', exact: true })).toBeDisabled();
    });
    await step(
      '이름 · 연락처 값만 채우고(유형 없음) 누르면 요청 없이 유형 오류가 보인다',
      async () => {
        await page.getByLabel('호스트 이름').fill('새 밴드');
        await page.getByLabel('연락처 1', { exact: true }).fill('010');
        await page.getByRole('button', { name: '완료', exact: true }).click();
        await expect(page.getByText('연락처 유형을 골라 주세요')).toBeVisible();
        expect(mockApi.calls().filter((c) => c.method === 'POST')).toEqual([]);
      },
    );
    await step(
      '인스타그램에 주소도 @아이디도 아닌 글을 적으면 요청 없이 그 칸 아래 오류, @아이디로 고치면 사라진다(Q242)',
      async () => {
        await page.getByRole('combobox', { name: '연락처 유형 1' }).click();
        await page.getByRole('option', { name: '인스타그램' }).click();
        const value = page.getByLabel('연락처 1', { exact: true });
        const error = page.getByText('인스타그램 주소나 @아이디를 입력해 주세요');
        await value.fill('두둥 검색');
        await page.getByRole('button', { name: '완료', exact: true }).click();
        await expect(error).toBeVisible();
        expect(mockApi.calls().filter((c) => c.method === 'POST')).toEqual([]);
        await value.fill('@dudoong');
        await expect(error).toHaveCount(0);
      },
    );
    await step(
      '전화 · 이메일도 형식이 틀리면 요청 없이 그 칸 아래 오류, 고치면 사라진다(#864)',
      async () => {
        const value = page.getByLabel('연락처 1', { exact: true });
        for (const [type, wrong, message] of [
          ['전화번호', '문자 주세요', '전화번호를 확인해 주세요'],
          ['이메일', 'band at example', '이메일 주소를 확인해 주세요'],
        ] as const) {
          await page.getByRole('combobox', { name: '연락처 유형 1' }).click();
          await page.getByRole('option', { name: type }).click();
          await value.fill(wrong);
          await page.getByRole('button', { name: '완료', exact: true }).click();
          await expect(page.getByText(message)).toBeVisible();
          expect(mockApi.calls().filter((c) => c.method === 'POST')).toEqual([]);
        }
        await value.fill('band@example.com');
        await expect(page.getByText('이메일 주소를 확인해 주세요')).toHaveCount(0);
      },
    );
    await step(
      '채워서 보냈는데 서버가 HOST_400_16이면 연락처 영역 오류가 보이고 머문다',
      async () => {
        await page.getByLabel('호스트 이름').fill('새 밴드');
        await page.getByRole('combobox', { name: '연락처 유형 1' }).click();
        await page.getByRole('option', { name: '전화번호' }).click();
        await page.getByLabel('연락처 1', { exact: true }).fill('0101234');
        await page.getByRole('button', { name: '완료', exact: true }).click();
        await expect(page.getByRole('alert').filter({ hasText: '연락처' }).last()).toBeVisible();
        await expect(page).toHaveURL('/hosting/new/hosts');
      },
    );
  },
);

scenario(
  'HM-9',
  '비멤버가 호스트 관리 화면에 들어오면 403 안내 + 공연준비 홈으로',
  {
    kind: '권한',
    summary:
      'GH-6 403(HOST_400_2) → 공용 403 안내(P2 ForbiddenView + 호스팅 문구). 403 화면 디자인은 없다.',
    basis: ['plan P10a 완료 기준 V "비멤버 403 안내 화면"', 'patterns §11', 'api-contract §1 403'],
  },
  async ({ page, step }) => {
    resetHostingStore();
    await setMockSession(page, 'loggedIn');
    await step(
      '남의 호스트 멤버 화면을 열면 "권한이 없어요"와 [공연준비 홈으로]가 보인다',
      async () => {
        await page.goto('/hosting/hosts/12/members');
        const view = page.getByTestId('hosting-forbidden');
        await expect(view).toContainText('권한이 없어요');
        await expect(view.getByRole('link', { name: '공연준비 홈으로' })).toHaveAttribute(
          'href',
          '/hosting',
        );
      },
    );
  },
);

scenario(
  'HM-11',
  '새 호스트를 쓰다 나가면 "저장하지 않고 이동할까요?" — 안 썼으면 묻지 않는다',
  {
    kind: '정상',
    summary:
      '빈 폼은 바로 나간다. 하나라도 쓰면 ←(모바일) · 상단 바 메뉴(PC)에서 확인 창 — [계속 작성]은 쓴 값 그대로, [이동하기]는 나간다. 만든 뒤 이동은 묻지 않는다(HM-7).',
    basis: ['이슈 #784-2', 'design-requests Q219'],
  },
  async ({ page, step }) => {
    resetHostingStore();
    await setMockSession(page, 'loggedIn');
    const desktop = (page.viewportSize()?.width ?? 0) >= 1024;
    const leave = () =>
      desktop
        ? page.getByRole('link', { name: '공연 둘러보기' }).locator('visible=true').click()
        : page.getByRole('link', { name: '공연준비 홈으로' }).click();
    const dialog = page.getByRole('alertdialog', { name: '저장하지 않고 이동할까요?' });
    const form = '/hosting/new/hosts';
    await step('빈 폼이면 묻지 않고 나간다', async () => {
      await page.goto(form);
      await expect(page.getByLabel('호스트 이름')).toBeVisible();
      await leave();
      await expect(page).not.toHaveURL(form);
      await expect(dialog).toHaveCount(0);
    });
    await step('이름을 쓰고 나가려 하면 확인 창이 뜬다', async () => {
      await page.goto(form);
      await page.getByLabel('호스트 이름').fill('새 밴드');
      await leave();
      await expect(dialog).toBeVisible();
    });
    await step('[계속 작성]이면 쓴 값이 그대로다', async () => {
      await dialog.getByRole('button', { name: '계속 작성' }).click();
      await expect(dialog).toHaveCount(0);
      await expect(page).toHaveURL(form);
      await expect(page.getByLabel('호스트 이름')).toHaveValue('새 밴드');
    });
    await step('[이동하기]면 나간다', async () => {
      await leave();
      await dialog.getByRole('button', { name: '이동하기' }).click();
      await expect(page).not.toHaveURL(form);
    });
  },
);
