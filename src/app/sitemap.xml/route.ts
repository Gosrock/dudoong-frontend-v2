import { requestOrigin } from '@/api/server/request-origin';
import { sitemapEvents } from '@/api/server/sitemap-source';

/**
 * `/sitemap.xml`(이슈 #8) — 공연홈, 종료 전 공연 상세(`/events/{id}`), 그 공연들의 호스트 홈(`/hosts/{id}`).
 * 공개 호스트 목록 API가 없어 호스트는 종료 전 공연이 있는 호스트만 들어간다. 수정일 필드가 없어 `lastModified`는 넣지 않는다.
 * 주소는 요청 origin(`requestOrigin`, tech-decisions §12) — `headers()`를 읽어 요청마다 만든다(캐시 없음).
 * 공연 목록(GP-2)이 실패하면 throw → 500(빈 sitemap을 내보내지 않는다 — 크롤러가 나중에 다시 읽는다).
 * 호스트를 찾는 GP-3이 일부 실패하면 200으로 내보내고 그 공연의 호스트만 빠진다(경고 로그 `sitemap.host_lookup_failed`).
 * URL은 한 파일 50,000개까지다. 공연 수 상한(`MAX_PAGES` × 50 = 2,000)을 넘기 전에 `generateSitemaps`로 나눈다.
 *
 * 요청 하나가 백엔드를 공연 수만큼 부른다 → 성공한 응답만 nginx · 크롤러가 10분 들고 있게 한다(보안 전수 검토 L12, 사용자별 값 없음).
 * `app/sitemap.ts` 규칙을 쓰지 않는 이유: 응답 헤더를 정할 수 없고, `next.config`의 `headers()`로 붙이면 500에도 붙는다.
 */
export async function GET() {
  const [origin, events] = await Promise.all([requestOrigin(), sitemapEvents()]);
  const hostIds = [...new Set(events.map((e) => e.hostId).filter((id) => id !== null))];
  const urls = [
    `${origin}/`,
    ...events.map((e) => `${origin}/events/${e.eventId}`),
    ...hostIds.map((id) => `${origin}/hosts/${id}`),
  ];
  // 주소는 검사한 origin + 숫자 id라 XML 이스케이프할 글자가 없다
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((url) => `<url><loc>${url}</loc></url>`).join('\n')}
</urlset>
`;
  return new Response(body, {
    headers: { 'Content-Type': 'application/xml', 'Cache-Control': 'public, max-age=600' },
  });
}
