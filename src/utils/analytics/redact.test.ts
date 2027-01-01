import { describe, expect, it } from 'vitest';

import { redactHit, redactLocation, redactReferrer } from './redact';

const ORIGIN = 'https://dudoong.com';

describe('redactLocation', () => {
  it.each([
    ['/kakao/callback?code=C0DE&state=ST4TE', '/kakao/callback'],
    ['/check-in?token=tok-1', '/check-in'],
    ['/login?redirect=%2Forders%2Fuuid-1', '/login'],
    ['/hosting/events/1/guests?order=uuid-1&keyword=kim', '/hosting/events/1/guests'],
    ['/events?keyword=kim#frag', '/events'],
    [
      '/events/1?utm_source=insta&utm_campaign=open&x=1',
      '/events/1?utm_source=insta&utm_campaign=open',
    ],
    ['/gifts/tok-1?utm_source=kakao', '/gifts?utm_source=kakao'],
    ['/?utm_source=a%40b.com&utm_content=010-1234-5678&utm_medium=sms', '/?utm_medium=sms'],
  ])('%s → %s', (raw, expected) => {
    expect(redactLocation(`${ORIGIN}${raw}`, ORIGIN)).toBe(ORIGIN + expected);
  });

  it('남의 주소는 출처만, http가 아니면 빈 값', () => {
    expect(redactLocation('https://x.com/me?a=1', ORIGIN)).toBe('https://x.com/');
    expect(redactLocation('blob:https://dudoong.com/1', ORIGIN)).toBe('');
  });
});

describe('redactReferrer', () => {
  it.each([
    ['', ''],
    [`${ORIGIN}/orders/uuid-1?created=1`, `${ORIGIN}/orders/detail`],
    [`${ORIGIN}/?utm_source=insta`, `${ORIGIN}/`],
    ['https://search.naver.com/search?query=kim', 'https://search.naver.com/'],
    ['https://kauth.kakao.com/oauth/authorize?state=1', ''],
    ['https://accounts.kakao.com/', ''],
  ])('%s → %s', (raw, expected) => {
    expect(redactReferrer(raw, ORIGIN)).toBe(expected);
  });
});

describe('redactHit', () => {
  const url = (params: Record<string, string>) =>
    `https://www.google-analytics.com/g/collect?${new URLSearchParams(params)}`;

  it('주소 줄의 dl · dr을 가리고 나머지는 그대로 둔다', () => {
    const hit = redactHit(
      {
        url: url({
          v: '2',
          tid: 'G-1',
          dl: `${ORIGIN}/orders/u-1?k=1`,
          dr: `${ORIGIN}/gifts/t-1`,
          en: 'page_view',
        }),
        body: null,
      },
      ORIGIN,
    );
    expect(Object.fromEntries(new URL(hit.url).searchParams)).toEqual({
      v: '2',
      tid: 'G-1',
      dl: `${ORIGIN}/orders/detail`,
      dr: `${ORIGIN}/gifts`,
      en: 'page_view',
    });
    expect(hit.body).toBeNull();
  });

  it('묶인 본문의 줄마다 자동 이벤트 값을 가린다', () => {
    const line = (params: Record<string, string>) => new URLSearchParams(params).toString();
    const hit = redactHit(
      {
        url: url({ v: '2', uid: '42', em: 'hash' }),
        body: [
          line({ en: 'view_search_results', 'ep.search_term': 'kim' }),
          line({ en: 'form_start', 'ep.form_destination': `${ORIGIN}/gifts/t-1?x=1` }),
          line({
            en: 'click',
            'ep.link_url': 'https://instagram.com/someone?igsh=1',
            'ep.outbound': 'true',
          }),
          line({ en: 'file_download', 'ep.link_text': '명단', 'ep.file_name': '/kim.xlsx' }),
        ].join('\r\n'),
      },
      ORIGIN,
    );
    expect(hit.url).toBe('https://www.google-analytics.com/g/collect?v=2');
    expect(hit.body!.split('\r\n').map((l) => Object.fromEntries(new URLSearchParams(l)))).toEqual([
      { en: 'view_search_results' },
      { en: 'form_start', 'ep.form_destination': `${ORIGIN}/gifts` },
      { en: 'click', 'ep.link_url': 'https://instagram.com/', 'ep.outbound': 'true' },
      { en: 'file_download' },
    ]);
  });

  it.each([
    'supertoss://send?bank=%EC%8B%A0%ED%95%9C&accountNo=110123456789&amount=36000',
    'tel:010-1234-5678',
    'mailto:kim@example.com',
    'sms:?body=hi',
  ])('웹 주소가 아닌 링크(%s)는 통째로 뺀다', (link) => {
    const hit = redactHit(
      { url: url({ en: 'click', 'ep.link_url': link, 'ep.outbound': 'true' }), body: null },
      ORIGIN,
    );
    expect(Object.fromEntries(new URL(hit.url).searchParams)).toEqual({
      en: 'click',
      'ep.outbound': 'true',
    });
  });

  it('브라우저 제목(dt)은 그 화면 이름으로 바꾸고, 어느 화면인지 모르면 뺀다', () => {
    const dt = (params: Record<string, string>) =>
      new URL(redactHit({ url: url(params), body: null }, ORIGIN).url).searchParams.get('dt');
    expect(dt({ dl: `${ORIGIN}/gifts/t-1`, dt: '김두둥님이 보낸 선물 | 두둥' })).toBe('선물 받기');
    expect(dt({ dl: `${ORIGIN}/events/1`, dt: '공연 상세' })).toBe('공연 상세');
    expect(dt({ dt: '김두둥님이 보낸 선물' })).toBeNull();
    const body = new URLSearchParams({ en: 'page_view', dt: '김두둥' }).toString();
    expect(redactHit({ url: url({ v: '2' }), body }, ORIGIN).body).toBe('en=page_view');
  });

  it('utm의 날짜 · 광고 번호는 남기고 전화번호는 버린다', () => {
    const utm = (v: string) =>
      redactLocation(`/?utm_campaign=${encodeURIComponent(v)}`, ORIGIN).includes('utm_campaign');
    for (const v of ['20270107', '2027-01-07_open', '120211234567890123']) {
      expect(utm(v), v).toBe(true);
    }
    for (const v of [
      '010-1234-5678',
      '010.1234.5678',
      '01012345678',
      '+82 10 1234 5678',
      'a@b.c',
    ]) {
      expect(utm(v), v).toBe(false);
    }
  });

  it('읽을 수 없는 본문은 던진다(보내지 않는다)', () => {
    expect(() => redactHit({ url: url({ v: '2' }), body: 'CjAOATwcCBgO' }, ORIGIN)).toThrow();
  });
});
