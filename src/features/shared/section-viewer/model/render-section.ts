import { Marked } from 'marked';

import type { EventSection } from '@/api/event/schema';

import { sanitizeSectionHtml } from './sanitize-section-html';

/**
 * 섹션 본문 → 화면에 넣을 HTML(patterns §14). `contentFormat`으로 렌더러를 고르고 결과는 언제나 같은 sanitize를 거친다.
 *
 * - `HTML`(v2 에디터): 그대로 sanitize.
 * - `MARKDOWN`(v1 이관분): `marked` → HTML → sanitize. 운영의 v1 본문은 toast-ui가 저장한 HTML 한 줄이라
 *   `marked`가 HTML 블록으로 그대로 넘긴다(블록 태그로 시작할 때). 마크다운 문법은 GFM + 줄바꿈 = `<br>`.
 * - 모르는 형식(`UNKNOWN`): 마크다운 경로. HTML도 글자도 그대로 보이는 쪽이 안전하다.
 *
 * 변환은 강조 기호 수의 제곱만큼 걸리고(20,000자에 2초), 인용이 깊으면 예외를 낸다(보안 전수 검토 L11). 상한을 넘거나 예외가 나면
 * 변환 없이 sanitize만 한다 — v1 본문은 대부분 이미 HTML이라 결과가 같고, 마크다운 글은 기호가 글자로 남는다.
 *
 * 보여 줄 내용이 없으면(`null`·공백·sanitize 뒤 빈 문자열) `null` — 화면은 빈 상태를 그린다.
 */

// 전역 `marked` 설정을 바꾸지 않게 인스턴스를 따로 둔다
const markdown = new Marked({
  gfm: true,
  breaks: true,
  async: false,
  hooks: {
    // 화면은 문단 사이를 띄우지 않으므로(줄바꿈 = 문단인 에디터 HTML 기준, GUI `759:13067`) 문단과 문단 사이의 빈 줄만
    // 빈 문단으로 남긴다. 제목 · 목록 · 표 · 구분선은 자기 여백이 있어 더하지 않는다
    processAllTokens: (tokens) =>
      tokens.map((token, i) =>
        token.type === 'space' &&
        tokens[i - 1]?.type === 'paragraph' &&
        tokens[i + 1]?.type === 'paragraph'
          ? { type: 'html', raw: token.raw, text: '<p></p>', block: true, pre: false }
          : token,
      ),
  },
});

const MARKDOWN_MAX_LENGTH = 10_000;
const MARKDOWN_MAX_MARKS = 1_000;
const BLOCK_HTML = /<(?:p|div|br|h[1-6]|ul|ol|table|blockquote|img)\b/i;

function markdownToHtml(content: string): string {
  const tooHeavy =
    content.length > MARKDOWN_MAX_LENGTH ||
    (content.match(/[*_~]/g)?.length ?? 0) > MARKDOWN_MAX_MARKS;
  if (!tooHeavy) {
    try {
      return markdown.parse(content, { async: false });
    } catch {
      // 아래 — 변환 없이
    }
  }
  return BLOCK_HTML.test(content) ? content : content.replace(/\r?\n/g, '<br />');
}

export type SectionContentInput = Pick<EventSection, 'content' | 'contentFormat'>;

export function renderSectionHtml({ content, contentFormat }: SectionContentInput): string | null {
  if (content === null || content.trim() === '') return null;
  const html = contentFormat === 'HTML' ? content : markdownToHtml(content);
  const safe = sanitizeSectionHtml(html).trim();
  return safe === '' ? null : safe;
}
